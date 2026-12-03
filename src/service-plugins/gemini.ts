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
import { resolveAcedataThinkingProfile, wrapAcedataStream } from "../chat/runtime.js";

const PROVIDER = "ace-gemini";
const DEFAULT_MODEL = `${PROVIDER}/gemini-4-neon`;
const GEMINI_MODELS = GENERATED_CHAT_MODELS.filter((model) => model.id.startsWith("gemini-"));
type ModelProviderConfig = NonNullable<NonNullable<OpenClawConfig["models"]>["providers"]>[string];

function bareGeminiId(id: string): string {
  return id.replace(/^ace-gemini\//, "");
}

export function buildGeminiProvider(): ModelProviderConfig {
  return {
    ...buildAcedataChatProvider(),
    baseUrl: "https://api.acedata.cloud/gemini",
    models: GEMINI_MODELS.map(({ reasoningEfforts, thinkingToggle, ...model }) => model),
  };
}

export function resolveGeminiModel(ctx: ProviderResolveDynamicModelContext): ProviderRuntimeModel | undefined {
  const id = bareGeminiId(ctx.modelId);
  const found = GEMINI_MODELS.find((model) => model.id === id);
  if (!found) return undefined;
  const { reasoningEfforts, thinkingToggle, ...model } = found;
  return { ...model, provider: PROVIDER };
}

export function applyGeminiConfig(cfg: OpenClawConfig): OpenClawConfig {
  const defaults = cfg.agents?.defaults;
  const models = { ...defaults?.models };
  models[DEFAULT_MODEL] = { ...models[DEFAULT_MODEL], alias: models[DEFAULT_MODEL]?.alias ?? "Gemini by Ace Data Cloud" };
  return {
    ...cfg,
    agents: { ...cfg.agents, defaults: {
      ...defaults,
      models,
      ...(defaults?.model ? {} : { model: { primary: DEFAULT_MODEL } }),
    } },
  };
}

export function wrapGeminiStream(ctx: ProviderWrapStreamFnContext): ProviderWrapStreamFnContext["streamFn"] {
  const wrapped = wrapAcedataStream({ ...ctx, modelId: bareGeminiId(ctx.modelId) });
  if (!wrapped) return undefined;
  return (model, context, options) => wrapped({ ...model, id: bareGeminiId(model.id) }, context, options);
}

export default definePluginEntry({
  id: PROVIDER,
  name: "Gemini by Ace Data Cloud",
  description: "Use the Gemini chat model family through Ace Data Cloud.",
  register(api) {
    api.registerProvider({
      id: PROVIDER,
      label: "Gemini by Ace Data Cloud",
      docsPath: "https://clawhub.ai/acedatacloud/plugins/gemini-openclaw",
      envVars: ["ACEDATA_GEMINI_API_KEY"],
      auth: [createProviderApiKeyAuthMethod({
        providerId: PROVIDER,
        methodId: "api-key",
        label: "Gemini Ace Data Cloud API key",
        hint: "Use an Ace Data Cloud application API key with Gemini access.",
        optionKey: "geminiAceApiKey",
        flagName: "--gemini-ace-api-key",
        envVar: "ACEDATA_GEMINI_API_KEY",
        promptMessage: "Enter your Ace Data Cloud API key for Gemini",
        defaultModel: DEFAULT_MODEL,
        expectedProviders: [PROVIDER],
        applyConfig: applyGeminiConfig,
        wizard: {
          choiceId: `${PROVIDER}-api-key`, choiceLabel: "Gemini by Ace Data Cloud",
          groupId: PROVIDER, groupLabel: "Gemini by Ace Data Cloud", groupHint: "Gemini text inference",
          onboardingScopes: ["text-inference"],
        },
      })],
      catalog: {
        order: "simple",
        run: async (ctx) => {
          const apiKey = ctx.resolveProviderApiKey(PROVIDER).apiKey;
          return apiKey ? { provider: { ...buildGeminiProvider(), apiKey } } : null;
        },
      },
      staticCatalog: { order: "simple", run: async () => ({ provider: buildGeminiProvider() }) },
      resolveDynamicModel: resolveGeminiModel,
      resolveThinkingProfile: (ctx) => resolveAcedataThinkingProfile({ ...ctx, modelId: bareGeminiId(ctx.modelId) }),
      wrapStreamFn: wrapGeminiStream,
      wrapSimpleCompletionStreamFn: wrapGeminiStream,
    });
    api.registerModelCatalogProvider({
      provider: PROVIDER,
      kinds: ["text"],
      staticCatalog: () => GEMINI_MODELS.map((model) => ({
        kind: "text", provider: PROVIDER, model: model.id, label: model.name, source: "static",
      })),
    });
  },
});
