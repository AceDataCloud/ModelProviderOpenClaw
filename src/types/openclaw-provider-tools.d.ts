// OpenClaw 2026.9.8 publishes this runtime SDK entry without a declaration file.
declare module "openclaw/plugin-sdk/provider-tools" {
  import type { ProviderPlugin } from "openclaw/plugin-sdk/plugin-entry";
  export function buildProviderToolCompatFamilyHooks(family: "openai"):
    Pick<ProviderPlugin, "normalizeToolSchemas" | "inspectToolSchemas">;
}
