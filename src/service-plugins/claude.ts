import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { createProviderApiKeyAuthMethod } from "openclaw/plugin-sdk/provider-auth";
import { buildProviderReplayFamilyHooks } from "openclaw/plugin-sdk/provider-model-shared";
import type {
  OpenClawConfig,
  ProviderResolveDynamicModelContext,
  ProviderRuntimeModel,
  ProviderWrapStreamFnContext,
} from "openclaw/plugin-sdk/plugin-entry";
import { GENERATED_CHAT_MODELS } from "../chat/generated-catalog.js";
import { projectClaudeModel } from "../chat/claude-catalog.js";
import { buildAcedataChatProvider } from "../chat/provider-catalog.js";
import { prepareAcedataRuntimeAuth, resolveAcedataThinkingProfile, wrapAcedataStream } from "../chat/runtime.js";

const PROVIDER = "ace-claude";
const DEFAULT_MODEL = `${PROVIDER}/claude-sonnet-4-6`;
const CLAUDE_MODELS = GENERATED_CHAT_MODELS.filter((model) => model.id.startsWith("claude-")).map(projectClaudeModel);
const openaiReplay = buildProviderReplayFamilyHooks({ family: "openai-compatible", dropReasoningFromHistory: false });
const anthropicReplay = buildProviderReplayFamilyHooks({ family: "native-anthropic-by-model" });
type ModelProviderConfig = NonNullable<NonNullable<OpenClawConfig["models"]>["providers"]>[string];

function bareClaudeId(id: string): string {
  return id.replace(/^ace-claude\//, "");
}

export function wrapClaudeStream(ctx: ProviderWrapStreamFnContext): ProviderWrapStreamFnContext["streamFn"] {
  const modelId = bareClaudeId(ctx.modelId);
  const entry = CLAUDE_MODELS.find((model) => model.id === modelId);
  if (entry?.api === "openai-completions" && ["xhigh", "max", "ultra"].includes(ctx.thinkingLevel ?? "")) {
    throw new Error("Claude Chat Completions supports reasoning effort up to high; choose a supported level.");
  }
  const wrapped = wrapAcedataStream({ ...ctx, modelId });
  if (!wrapped) return undefined;
  return (model, context, options) => wrapped({ ...model, id: bareClaudeId(model.id) }, context, options);
}

export function buildClaudeProvider(): ModelProviderConfig {
  return {
    ...buildAcedataChatProvider(),
    baseUrl: "https://api.acedata.cloud/claude",
    models: CLAUDE_MODELS.map(({ reasoningEfforts, thinkingToggle, ...model }) => model),
  };
}

export function resolveClaudeModel(ctx: ProviderResolveDynamicModelContext): ProviderRuntimeModel | undefined {
  const found = CLAUDE_MODELS.find((model) => model.id === bareClaudeId(ctx.modelId));
  if (!found) return undefined;
  const { reasoningEfforts, thinkingToggle, ...model } = found;
  return { ...model, provider: PROVIDER };
}

export function applyClaudeConfig(cfg: OpenClawConfig): OpenClawConfig {
  const defaults = cfg.agents?.defaults;
  const models = { ...defaults?.models };
  models[DEFAULT_MODEL] = { ...models[DEFAULT_MODEL], alias: models[DEFAULT_MODEL]?.alias ?? "Claude by Ace Data Cloud" };
  return { ...cfg, agents: { ...cfg.agents, defaults: { ...defaults, models, ...(defaults?.model ? {} : { model: { primary: DEFAULT_MODEL } }) } } };
}

export default definePluginEntry({
  id: PROVIDER,
  name: "Claude by Ace Data Cloud",
  description: "Use the Claude chat model family through Ace Data Cloud.",
  register(api) {
    api.registerProvider({
      id: PROVIDER,
      label: "Claude by Ace Data Cloud",
      docsPath: "https://clawhub.ai/acedatacloud/plugins/claude-openclaw",
      envVars: ["ACEDATA_CLAUDE_API_KEY"],
      auth: [createProviderApiKeyAuthMethod({
        providerId: PROVIDER, methodId: "api-key", label: "Claude Ace Data Cloud API key",
        hint: "Use an Ace Data Cloud application API key with Claude access.", optionKey: "claudeAceApiKey",
        flagName: "--claude-ace-api-key", envVar: "ACEDATA_CLAUDE_API_KEY",
        promptMessage: "Enter your Ace Data Cloud API key for Claude", defaultModel: DEFAULT_MODEL,
        expectedProviders: [PROVIDER], applyConfig: applyClaudeConfig,
        wizard: { choiceId: `${PROVIDER}-api-key`, choiceLabel: "Claude by Ace Data Cloud", groupId: PROVIDER,
          groupLabel: "Claude by Ace Data Cloud", groupHint: "Claude text inference", onboardingScopes: ["text-inference"] },
      })],
      catalog: { order: "simple", run: async (ctx) => {
        const apiKey = ctx.resolveProviderApiKey(PROVIDER).apiKey;
        return apiKey ? { provider: { ...buildClaudeProvider(), apiKey } } : null;
      } },
      staticCatalog: { order: "simple", run: async () => ({ provider: buildClaudeProvider() }) },
      resolveDynamicModel: resolveClaudeModel,
      resolveThinkingProfile: (ctx) => {
        const id = bareClaudeId(ctx.modelId);
        const model = CLAUDE_MODELS.find((entry) => entry.id === id);
        const profile = resolveAcedataThinkingProfile({ ...ctx, modelId: id });
        if (!profile || model?.api !== "openai-completions") return profile;
        const levels = profile.levels.filter((level) => !["xhigh", "max", "ultra"].includes(level.id));
        return { ...profile, levels, defaultLevel: levels.some((level) => level.id === profile.defaultLevel) ? profile.defaultLevel : levels[0]?.id };
      },
      buildReplayPolicy: (ctx) => ctx.modelApi === "anthropic-messages"
        ? anthropicReplay.buildReplayPolicy?.(ctx) : openaiReplay.buildReplayPolicy?.(ctx),
      wrapStreamFn: wrapClaudeStream,
      wrapSimpleCompletionStreamFn: wrapClaudeStream,
      prepareRuntimeAuth: prepareAcedataRuntimeAuth,
    });
    api.registerModelCatalogProvider({ provider: PROVIDER, kinds: ["text"], staticCatalog: () => CLAUDE_MODELS.map((model) => ({
      kind: "text", provider: PROVIDER, model: model.id, label: model.name, source: "static",
    })) });
  },
});
