// OpenClaw 2026.9.8 publishes this runtime SDK entry without a declaration file.
declare module "openclaw/plugin-sdk/provider-model-shared" {
  import type { ProviderPlugin } from "openclaw/plugin-sdk/plugin-entry";
  export function buildProviderReplayFamilyHooks(options:
    | { family: "openai-compatible"; dropReasoningFromHistory?: boolean }
    | { family: "native-anthropic-by-model" }
  ): Pick<ProviderPlugin, "buildReplayPolicy">;
}
