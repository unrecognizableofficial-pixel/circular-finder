import {
  BadRequestException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Prisma, SettingScope } from "@prisma/client";
import { PrismaService } from "@/prisma/prisma.service";
import { EncryptionLayerService } from "@/security/encryption-layer.service";
import { ConnectIntegrationDto } from "@/modules/enterprise/dto/connect-integration.dto";

export type ManagedIntegrationId = "stripe" | "supabase";
type StoredCredentials = { secretKey: string; publishableKey?: string } | { url: string; serviceRoleKey: string };

type IntegrationRuntime = {
  connected: boolean;
  credentialSource: "environment" | "managed" | null;
  publishableKeyConfigured?: boolean;
  endpoint?: string;
};

const INTEGRATION_SCOPE_ID = "global";
const INTEGRATION_SETTING_PREFIX = "integration.connection.";

const integrationDetails: Record<ManagedIntegrationId, { name: string; description: string }> = {
  stripe: {
    name: "Stripe",
    description: "Platform billing and subscription configuration."
  },
  supabase: {
    name: "Supabase",
    description: "Platform data service connection for Supabase deployments."
  }
};

@Injectable()
export class IntegrationManagementService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly encryption: EncryptionLayerService
  ) {}

  async listStatuses() {
    return Promise.all(
      (Object.keys(integrationDetails) as ManagedIntegrationId[]).map(async (id) => {
        const runtime = await this.runtime(id);
        const setting = await this.getSetting(id);
        const override = this.readSetting(setting?.value);
        const canDisconnect = runtime.connected || override?.enabled === true;
        const state = runtime.connected
          ? "connected"
          : override?.enabled === false
            ? "disconnected"
            : override?.enabled === true || !this.encryption.isConfigured()
              ? "unavailable"
              : "disconnected";

        return {
          id,
          ...integrationDetails[id],
          state,
          credentialSource: runtime.credentialSource,
          canConnect: this.encryption.isConfigured(),
          canDisconnect,
          publishableKeyConfigured: runtime.publishableKeyConfigured,
          endpoint: runtime.endpoint,
          message: this.runtimeMessage(id, runtime, override)
        };
      })
    );
  }

  parseId(value: string): ManagedIntegrationId {
    if (value === "stripe" || value === "supabase") return value;
    throw new NotFoundException("Integration not found.");
  }

  async runtime(id: ManagedIntegrationId): Promise<IntegrationRuntime> {
    const setting = await this.getSetting(id);
    const override = this.readSetting(setting?.value);

    if (override?.enabled === false) {
      return { connected: false, credentialSource: null };
    }

    if (override?.enabled === true && override.ciphertext) {
      if (!this.encryption.isConfigured()) {
        return { connected: false, credentialSource: null };
      }

      try {
        const credentials = JSON.parse(this.encryption.decrypt(override.ciphertext)) as StoredCredentials;
        return id === "stripe"
          ? { connected: true, credentialSource: "managed", publishableKeyConfigured: Boolean((credentials as { publishableKey?: string }).publishableKey) }
          : { connected: true, credentialSource: "managed", endpoint: new URL((credentials as { url: string }).url).host };
      } catch {
        return { connected: false, credentialSource: null };
      }
    }

    if (id === "stripe") {
      const secretConfigured = Boolean(this.configService.get<string>("integrations.stripeSecretKey"));
      return {
        connected: secretConfigured,
        credentialSource: secretConfigured ? "environment" : null,
        publishableKeyConfigured: Boolean(this.configService.get<string>("integrations.stripePublishableKey"))
      };
    }

    const url = this.configService.get<string>("integrations.supabaseUrl") ?? "";
    const key = this.configService.get<string>("integrations.supabaseServiceRoleKey") ?? "";
    return {
      connected: Boolean(url && key),
      credentialSource: url && key ? "environment" : null,
      endpoint: url ? this.safeEndpoint(url) : undefined
    };
  }

  async connect(id: ManagedIntegrationId, dto: ConnectIntegrationDto) {
    if (!this.encryption.isConfigured()) {
      throw new ServiceUnavailableException("Integration credential encryption is not configured for this deployment.");
    }

    const credentials = id === "stripe" ? await this.verifyStripe(dto) : await this.verifySupabase(dto);
    const ciphertext = this.encryption.encrypt(JSON.stringify(credentials));
    await this.saveSetting(id, { enabled: true, ciphertext });
    return this.listStatuses();
  }

  async disconnect(id: ManagedIntegrationId) {
    await this.saveSetting(id, { enabled: false });
    return this.listStatuses();
  }

  private async verifyStripe(dto: ConnectIntegrationDto): Promise<StoredCredentials> {
    const secretKey = dto.secretKey?.trim() ?? "";
    const publishableKey = dto.publishableKey?.trim() ?? "";
    const secretMatch = secretKey.match(/^sk_(test|live)_[A-Za-z0-9]{12,}$/);

    if (!secretMatch) {
      throw new BadRequestException("Enter a valid Stripe secret key.");
    }
    if (publishableKey && !new RegExp(`^pk_${secretMatch[1]}_[A-Za-z0-9]{12,}$`).test(publishableKey)) {
      throw new BadRequestException("The Stripe publishable key must match the secret key mode.");
    }

    await this.verifyProvider("https://api.stripe.com/v1/account", {
      Authorization: `Bearer ${secretKey}`
    }, "Stripe");

    return { secretKey, ...(publishableKey ? { publishableKey } : {}) };
  }

  private async verifySupabase(dto: ConnectIntegrationDto): Promise<StoredCredentials> {
    const url = this.validateSupabaseUrl(dto.url ?? "");
    const serviceRoleKey = dto.serviceRoleKey?.trim() ?? "";
    const validKey = /^sb_secret_[A-Za-z0-9_-]{20,}$/.test(serviceRoleKey) || /^eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(serviceRoleKey);

    if (!validKey) {
      throw new BadRequestException("Enter a valid Supabase service role key.");
    }

    await this.verifyProvider(`${url}/rest/v1/`, {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`
    }, "Supabase");

    return { url, serviceRoleKey };
  }

  private async verifyProvider(url: string, headers: Record<string, string>, provider: string) {
    try {
      const response = await fetch(url, { method: "GET", headers, signal: AbortSignal.timeout(8_000) });
      if (!response.ok) {
        throw new BadRequestException(`${provider} did not accept these credentials.`);
      }
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      throw new ServiceUnavailableException(`${provider} could not be reached to verify the credentials.`);
    }
  }

  private validateSupabaseUrl(value: string) {
    try {
      const parsed = new URL(value.trim());
      if (parsed.protocol !== "https:" || !parsed.hostname.endsWith(".supabase.co") || parsed.port || parsed.username || parsed.password) {
        throw new Error("Invalid Supabase host.");
      }
      return parsed.origin;
    } catch {
      throw new BadRequestException("Use the HTTPS project URL ending in .supabase.co.");
    }
  }

  private safeEndpoint(value: string) {
    try {
      const parsed = new URL(value);
      return parsed.protocol === "https:" && parsed.hostname.endsWith(".supabase.co") ? parsed.host : undefined;
    } catch {
      return undefined;
    }
  }

  private runtimeMessage(
    id: ManagedIntegrationId,
    runtime: IntegrationRuntime,
    override: { enabled: boolean; ciphertext?: string } | null
  ) {
    if (override?.enabled === true && !runtime.connected) {
      return "Stored credentials cannot be decrypted with the current deployment key. Disconnect and reconnect to restore access.";
    }
    if (!runtime.connected && !this.encryption.isConfigured()) {
      return "Credential encryption is not configured, so this provider cannot be connected safely.";
    }
    if (override?.enabled === false) {
      return "Disconnected by an authorized administrator.";
    }
    if (runtime.credentialSource === "environment") {
      return "Connected using deployment-managed credentials.";
    }
    if (runtime.credentialSource === "managed") {
      return `Connected using encrypted ${id === "stripe" ? "Stripe" : "Supabase"} credentials.`;
    }
    return "No credentials are configured.";
  }

  private async getSetting(id: ManagedIntegrationId) {
    return this.prisma.setting.findUnique({
      where: {
        scope_scopeId_key: {
          scope: SettingScope.PLATFORM,
          scopeId: INTEGRATION_SCOPE_ID,
          key: `${INTEGRATION_SETTING_PREFIX}${id}`
        }
      }
    });
  }

  private readSetting(value: Prisma.JsonValue | undefined) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const record = value as Record<string, Prisma.JsonValue>;
    if (typeof record.enabled !== "boolean") return null;
    return {
      enabled: record.enabled,
      ciphertext: typeof record.ciphertext === "string" ? record.ciphertext : undefined
    };
  }

  private saveSetting(id: ManagedIntegrationId, value: { enabled: boolean; ciphertext?: string }) {
    const key = `${INTEGRATION_SETTING_PREFIX}${id}`;
    const json = value as Prisma.InputJsonValue;
    return this.prisma.setting.upsert({
      where: {
        scope_scopeId_key: {
          scope: SettingScope.PLATFORM,
          scopeId: INTEGRATION_SCOPE_ID,
          key
        }
      },
      update: { value: json },
      create: {
        scope: SettingScope.PLATFORM,
        scopeId: INTEGRATION_SCOPE_ID,
        key,
        value: json
      }
    });
  }
}
