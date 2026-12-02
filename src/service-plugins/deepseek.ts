import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { createProviderApiKeyAuthMethod } from "openclaw/plugin-sdk/provider-auth";
import type {
  OpenClawConfig,
  ProviderResolveDynamicModelContext,
  ProviderRuntimeModel,
  ProviderWrapStreamFnContext,
} from "openclaw/plugin-sdk/plugin-entry";
import { GENERATED_CHAT_MODELS } from "../chat/generated-catalog.js";
import { buildAcedataChatProvider } from "../chat/provider-catalog.js";
import { SERVICE_PLUGINS } from "./definitions.js";

const PROVIDER = "ace-deepseek";
const DEFAULT_MODEL = `${PROVIDER}/deepseek-v4-flash`;
const def = SERVICE_PLUGINS.find((plugin) => plugin.service === "deepseek")!;
const supported = new Set<string>(def.modelIds);
const toolsSupported = new Set<string>(def.toolModelIds);
const DEEPSEEK_MODELS = GENERATED_CHAT_MODELS.filter((model) => supported.has(model.id)).map((model) => {
  const { thinkingLevelMap, ...base } = model;
  return { ...base, ...def.modelOverrides, input: [...def.modelOverrides.input], reasoningEfforts: [...def.modelOverrides.reasoningEfforts], compat: { ...def.modelOverrides.compat, supportsTools: toolsSupported.has(model.id) } };
});
type ModelProviderConfig = NonNullable<NonNullable<OpenClawConfig["models"]>["providers"]>[string];

function bareDeepseekId(id: string): string {
  return id.replace(/^ace-deepseek\//, "");
}

export function wrapDeepseekStream(ctx: ProviderWrapStreamFnContext): ProviderWrapStreamFnContext["streamFn"] {
  const stream = ctx.streamFn;
  if (!stream) return undefined;
  return (model, context, options) => {
    const id = bareDeepseekId(model.id);
    const onPayload = options?.onPayload;
    return stream({ ...model, id }, context, {
      ...options,
      onPayload: async (payload, requestModel) => {
        const next = (await onPayload?.(payload, requestModel)) ?? payload;
        if (!next || typeof next !== "object" || Array.isArray(next) || !supported.has(id)) return next;
        const { thinking, reasoning_effort, ...rest } = next as Record<string, unknown>;
        return rest;
      },
    });
  };
}

export function buildDeepseekProvider(): ModelProviderConfig {
  return {
    ...buildAcedataChatProvider(),
    baseUrl: "https://api.acedata.cloud/deepseek",
    models: DEEPSEEK_MODELS.map(({ reasoningEfforts, thinkingToggle, ...model }) => model),
  };
}

export function resolveDeepseekModel(ctx: ProviderResolveDynamicModelContext): ProviderRuntimeModel | undefined {
  const id = bareDeepseekId(ctx.modelId);
  const found = DEEPSEEK_MODELS.find((model) => model.id === id);
  if (!found) return undefined;
  const { reasoningEfforts, thinkingToggle, ...model } = found;
  return { ...model, provider: PROVIDER };
}

export function applyDeepseekConfig(cfg: OpenClawConfig): OpenClawConfig {
  const defaults = cfg.agents?.defaults;
  const models = { ...defaults?.models };
  models[DEFAULT_MODEL] = { ...models[DEFAULT_MODEL], alias: models[DEFAULT_MODEL]?.alias ?? "DeepSeek by Ace Data Cloud" };
  return {
    ...cfg,
    agents: { ...cfg.agents, defaults: {
      ...defaults,
      models,
      ...(defaults?.model ? {} : { model: { primary: DEFAULT_MODEL } }),
    } },
  };
}

export default definePluginEntry({
  id: PROVIDER,
  name: "DeepSeek by Ace Data Cloud",
  description: "Use the DeepSeek chat model family through Ace Data Cloud.",
  register(api) {
    api.registerProvider({
      id: PROVIDER,
      label: "DeepSeek by Ace Data Cloud",
      docsPath: "https://clawhub.ai/acedatacloud/plugins/deepseek-openclaw",
      envVars: ["ACEDATA_DEEPSEEK_API_KEY"],
      auth: [createProviderApiKeyAuthMethod({
        providerId: PROVIDER,
        methodId: "api-key",
        label: "DeepSeek Ace Data Cloud API key",
        hint: "Use an Ace Data Cloud application API key with DeepSeek access.",
        optionKey: "deepseekAceApiKey",
        flagName: "--deepseek-ace-api-key",
        envVar: "ACEDATA_DEEPSEEK_API_KEY",
        promptMessage: "Enter your Ace Data Cloud API key for DeepSeek",
        defaultModel: DEFAULT_MODEL,
        expectedProviders: [PROVIDER],
        applyConfig: applyDeepseekConfig,
        wizard: {
          choiceId: `${PROVIDER}-api-key`, choiceLabel: "DeepSeek by Ace Data Cloud",
          groupId: PROVIDER, groupLabel: "DeepSeek by Ace Data Cloud", groupHint: "DeepSeek text inference",
          onboardingScopes: ["text-inference"],
        },
      })],
      catalog: {
        order: "simple",
        run: async (ctx) => {
          const apiKey = ctx.resolveProviderApiKey(PROVIDER).apiKey;
          return apiKey ? { provider: { ...buildDeepseekProvider(), apiKey } } : null;
        },
      },
      staticCatalog: { order: "simple", run: async () => ({ provider: buildDeepseekProvider() }) },
      resolveDynamicModel: resolveDeepseekModel,
      // Keep returned reasoning blocks through tool continuations using a single
      // automatic runtime profile. The public catalog does not advertise thinking
      // controls, and the stream wrapper removes unsupported request controls.
      normalizeResolvedModel: ({ model, modelId }) => toolsSupported.has(bareDeepseekId(modelId)) ? { ...model, reasoning: true } : undefined,
      resolveThinkingProfile: ({ modelId }) => toolsSupported.has(bareDeepseekId(modelId))
        ? { levels: [{ id: "low", label: "automatic" }], defaultLevel: "low", preserveWhenCatalogReasoningFalse: true }
        : null,
      wrapStreamFn: wrapDeepseekStream,
      wrapSimpleCompletionStreamFn: wrapDeepseekStream,
    });
    api.registerModelCatalogProvider({
      provider: PROVIDER,
      kinds: ["text"],
      staticCatalog: () => DEEPSEEK_MODELS.map((model) => ({
        kind: "text", provider: PROVIDER, model: model.id, label: model.name, source: "static",
      })),
    });
  },
});
