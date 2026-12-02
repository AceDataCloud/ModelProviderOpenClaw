import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { createProviderApiKeyAuthMethod } from "openclaw/plugin-sdk/provider-auth";
import type {
  OpenClawConfig,
  ProviderResolveDynamicModelContext,
  ProviderRuntimeModel,
} from "openclaw/plugin-sdk/plugin-entry";
import { GENERATED_CHAT_MODELS } from "../chat/generated-catalog.js";
import { buildAcedataChatProvider } from "../chat/provider-catalog.js";
import { resolveAcedataThinkingProfile, wrapAcedataStream } from "../chat/runtime.js";

const PROVIDER = "ace-glm";
const DEFAULT_MODEL = `${PROVIDER}/glm-5.3`;
const GLM_MODELS = GENERATED_CHAT_MODELS.filter((model) => model.id.startsWith("glm-"));
type ModelProviderConfig = NonNullable<NonNullable<OpenClawConfig["models"]>["providers"]>[string];

export function buildGlmProvider(): ModelProviderConfig {
  return {
    ...buildAcedataChatProvider(),
    baseUrl: "https://api.acedata.cloud/glm",
    models: GLM_MODELS.map(({ reasoningEfforts, thinkingToggle, ...model }) => model),
  };
}

export function resolveGlmModel(ctx: ProviderResolveDynamicModelContext): ProviderRuntimeModel | undefined {
  const id = ctx.modelId.replace(/^ace-glm\//, "");
  const found = GLM_MODELS.find((model) => model.id === id);
  if (!found) return undefined;
  const { reasoningEfforts, thinkingToggle, ...model } = found;
  return { ...model, provider: PROVIDER };
}

export function applyGlmConfig(cfg: OpenClawConfig): OpenClawConfig {
  const defaults = cfg.agents?.defaults;
  const models = { ...defaults?.models };
  models[DEFAULT_MODEL] = { ...models[DEFAULT_MODEL], alias: models[DEFAULT_MODEL]?.alias ?? "GLM by Ace Data Cloud" };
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
  name: "GLM by Ace Data Cloud",
  description: "Use the GLM chat model family through Ace Data Cloud.",
  register(api) {
    api.registerProvider({
      id: PROVIDER,
      label: "GLM by Ace Data Cloud",
      docsPath: "https://clawhub.ai/acedatacloud/plugins/glm-openclaw",
      envVars: ["ACEDATA_GLM_API_KEY"],
      auth: [createProviderApiKeyAuthMethod({
        providerId: PROVIDER,
        methodId: "api-key",
        label: "GLM Ace Data Cloud API key",
        hint: "Use an Ace Data Cloud application API key with GLM access.",
        optionKey: "glmAceApiKey",
        flagName: "--glm-ace-api-key",
        envVar: "ACEDATA_GLM_API_KEY",
        promptMessage: "Enter your Ace Data Cloud API key for GLM",
        defaultModel: DEFAULT_MODEL,
        expectedProviders: [PROVIDER],
        applyConfig: applyGlmConfig,
        wizard: {
          choiceId: `${PROVIDER}-api-key`, choiceLabel: "GLM by Ace Data Cloud",
          groupId: PROVIDER, groupLabel: "GLM by Ace Data Cloud", groupHint: "GLM text inference",
          onboardingScopes: ["text-inference"],
        },
      })],
      catalog: {
        order: "simple",
        run: async (ctx) => {
          const apiKey = ctx.resolveProviderApiKey(PROVIDER).apiKey;
          return apiKey ? { provider: { ...buildGlmProvider(), apiKey } } : null;
        },
      },
      staticCatalog: { order: "simple", run: async () => ({ provider: buildGlmProvider() }) },
      resolveDynamicModel: resolveGlmModel,
      resolveThinkingProfile: resolveAcedataThinkingProfile,
      wrapStreamFn: wrapAcedataStream,
      wrapSimpleCompletionStreamFn: wrapAcedataStream,
    });
    api.registerModelCatalogProvider({
      provider: PROVIDER,
      kinds: ["text"],
      staticCatalog: () => GLM_MODELS.map((model) => ({
        kind: "text", provider: PROVIDER, model: model.id, label: model.name, source: "static",
      })),
    });
  },
});
