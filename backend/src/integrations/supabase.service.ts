import { Injectable } from "@nestjs/common";
import { IntegrationManagementService } from "@/integrations/integration-management.service";

@Injectable()
export class SupabaseIntegrationService {
  constructor(private readonly integrations: IntegrationManagementService) {}

  async runtime() {
    const runtime = await this.integrations.runtime("supabase");
    return {
      configured: runtime.connected,
      url: runtime.endpoint ? `https://${runtime.endpoint}` : ""
    };
  }
}
