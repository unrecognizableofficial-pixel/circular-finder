import type { DemoCapability } from "@/lib/roles";

export const roleRouteAccess = {
  "/feed": {
    label: "Community",
    capabilities: ["social.grow", "social.publish", "social.moderate"]
  },
  "/profiles": {
    label: "Profile discovery",
    capabilities: ["profiles.manage", "social.moderate"]
  },
  "/suppliers": {
    label: "Supplier network",
    capabilities: ["supplier.view"]
  }
} satisfies Record<string, { label: string; capabilities: DemoCapability[] }>;

export function canAccessAny(
  canAccess: (capability: DemoCapability) => boolean,
  capabilities: DemoCapability[]
) {
  return capabilities.some(canAccess);
}
