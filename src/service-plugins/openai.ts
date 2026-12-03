import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { createProviderApiKeyAuthMethod } from "openclaw/plugin-sdk/provider-auth";
import { buildProviderReplayFamilyHooks } from "openclaw/plugin-sdk/provider-model-shared";
import { buildProviderToolCompatFamilyHooks } from "openclaw/plugin-sdk/provider-tools";
import type {
  OpenClawConfig,
  ProviderDefaultThinkingPolicyContext,
  ProviderResolveDynamicModelContext,
  ProviderRuntimeModel,
  ProviderThinkingProfile,
  ProviderWrapStreamFnContext,
} from "openclaw/plugin-sdk/plugin-entry";
import { GENERATED_CHAT_MODELS } from "../chat/generated-catalog.js";
import { OPENAI_MODEL_IDS, projectOpenAIModel } from "../chat/openai-catalog.js";
import { buildAcedataChatProvider } from "../chat/provider-catalog.js";
import { wrapAcedataStream } from "../chat/runtime.js";

const PROVIDER = "ace-openai";
const DEFAULT_MODEL = `${PROVIDER}/gpt-4.1-mini`;
const supported = new Set<string>(OPENAI_MODEL_IDS);
const OPENAI_MODELS = GENERATED_CHAT_MODELS.filter((model) => supported.has(model.id)).map(projectOpenAIModel);
const replay = buildProviderReplayFamilyHooks({ family: "openai-compatible", dropReasoningFromHistory: false });
type ModelProviderConfig = NonNullable<NonNullable<OpenClawConfig["models"]>["providers"]>[string];

function bareOpenAIId(id: string): string {
  return id.replace(/^ace-openai\//, "");
}

export function resolveOpenAIThinkingProfile(ctx: ProviderDefaultThinkingPolicyContext): ProviderThinkingProfile | null {
  const model = OPENAI_MODELS.find((entry) => entry.id === bareOpenAIId(ctx.modelId));
  if (!model?.reasoning) return null;
  type Level = ProviderThinkingProfile["levels"][number]["id"];
  const accepted = new Set<Level>(["off", "minimal", "low", "medium", "high", "xhigh", "max"]);
  const levels = model.reasoningEfforts.map((value) => value === "none" ? "off" : value)
    .filter((value): value is Level => accepted.has(value as Level));
  if (!levels.length) return null;
  return { levels: levels.map((id) => ({ id })), defaultLevel: levels.find((id) => id !== "off") ?? "off" };
}

export function wrapOpenAIStream(ctx: ProviderWrapStreamFnContext): ProviderWrapStreamFnContext["streamFn"] {
  const id = bareOpenAIId(ctx.modelId);
  const entry = OPENAI_MODELS.find((model) => model.id === id);
  const wrapped = wrapAcedataStream({ ...ctx, modelId: id });
  if (!wrapped) return undefined;
  return (model, context, options) => {
    const onPayload = options?.onPayload;
    return wrapped({ ...model, id: bareOpenAIId(model.id) }, context, {
      ...options,
      onPayload: async (payload, requestModel) => {
        const next = (await onPayload?.(payload, requestModel)) ?? payload;
        if (entry?.api === "openai-completions" && next && typeof next === "object" && !Array.isArray(next)
          && (next as Record<string, unknown>).reasoning_effort === "none") {
          throw new Error("OpenAI Chat Completions does not list reasoning_effort=none; choose a supported level.");
        }
        return next;
      },
    });
  };
}

export function buildOpenAIProvider(): ModelProviderConfig {
  return { ...buildAcedataChatProvider(), baseUrl: "https://api.acedata.cloud/openai",
    models: OPENAI_MODELS.map(({ reasoningEfforts, thinkingToggle, ...model }) => model) };
}

export function resolveOpenAIModel(ctx: ProviderResolveDynamicModelContext): ProviderRuntimeModel | undefined {
  const found = OPENAI_MODELS.find((model) => model.id === bareOpenAIId(ctx.modelId));
  if (!found) return undefined;
  const { reasoningEfforts, thinkingToggle, ...model } = found;
  return { ...model, provider: PROVIDER };
}

export function applyOpenAIConfig(cfg: OpenClawConfig): OpenClawConfig {
  const defaults = cfg.agents?.defaults;
  const models = { ...defaults?.models };
  models[DEFAULT_MODEL] = { ...models[DEFAULT_MODEL], alias: models[DEFAULT_MODEL]?.alias ?? "OpenAI by Ace Data Cloud" };
  return { ...cfg, agents: { ...cfg.agents, defaults: { ...defaults, models, ...(defaults?.model ? {} : { model: { primary: DEFAULT_MODEL } }) } } };
}

export default definePluginEntry({
  id: PROVIDER,
  name: "OpenAI by Ace Data Cloud",
  description: "Use OpenAI chat and Responses models through Ace Data Cloud.",
  register(api) {
    api.registerProvider({
      id: PROVIDER, label: "OpenAI by Ace Data Cloud",
      ...buildProviderToolCompatFamilyHooks("openai"),
      docsPath: "https://clawhub.ai/acedatacloud/plugins/openai-openclaw",
      envVars: ["ACEDATA_OPENAI_API_KEY"],
      auth: [createProviderApiKeyAuthMethod({
        providerId: PROVIDER, methodId: "api-key", label: "OpenAI Ace Data Cloud API key",
        hint: "Use an Ace Data Cloud application API key with OpenAI access.", optionKey: "openaiAceApiKey",
        flagName: "--openai-ace-api-key", envVar: "ACEDATA_OPENAI_API_KEY",
        promptMessage: "Enter your Ace Data Cloud API key for OpenAI", defaultModel: DEFAULT_MODEL,
        expectedProviders: [PROVIDER], applyConfig: applyOpenAIConfig,
        wizard: { choiceId: `${PROVIDER}-api-key`, choiceLabel: "OpenAI by Ace Data Cloud", groupId: PROVIDER,
          groupLabel: "OpenAI by Ace Data Cloud", groupHint: "OpenAI text inference", onboardingScopes: ["text-inference"] },
      })],
      catalog: { order: "simple", run: async (ctx) => {
        const apiKey = ctx.resolveProviderApiKey(PROVIDER).apiKey;
        return apiKey ? { provider: { ...buildOpenAIProvider(), apiKey } } : null;
      } },
      staticCatalog: { order: "simple", run: async () => ({ provider: buildOpenAIProvider() }) },
      resolveDynamicModel: resolveOpenAIModel,
      resolveThinkingProfile: resolveOpenAIThinkingProfile,
      buildReplayPolicy: replay.buildReplayPolicy,
      wrapStreamFn: wrapOpenAIStream,
      wrapSimpleCompletionStreamFn: wrapOpenAIStream,
    });
    api.registerModelCatalogProvider({ provider: PROVIDER, kinds: ["text"], staticCatalog: () => OPENAI_MODELS.map((model) => ({
      kind: "text", provider: PROVIDER, model: model.id, label: model.name, source: "static",
    })) });
  },
});
