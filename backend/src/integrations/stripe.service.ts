import { Injectable } from "@nestjs/common";
import { IntegrationManagementService } from "@/integrations/integration-management.service";

@Injectable()
export class StripeIntegrationService {
  constructor(private readonly integrations: IntegrationManagementService) {}

  async runtime() {
    const runtime = await this.integrations.runtime("stripe");
    return {
      configured: runtime.connected,
      publishableConfigured: runtime.publishableKeyConfigured ?? false
    };
  }

  async billingSnapshot(plan: string) {
    return {
      plan,
      meter: "enterprise-usage",
      integration: await this.runtime()
    };
  }
}
