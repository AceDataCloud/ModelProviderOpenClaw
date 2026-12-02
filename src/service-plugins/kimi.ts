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
import { SERVICE_PLUGINS } from "./definitions.js";

const PROVIDER = "ace-kimi";
const DEFAULT_MODEL = `${PROVIDER}/kimi-k3.1-pro`;
const def = SERVICE_PLUGINS.find((plugin) => plugin.service === "kimi")!;
const supported = new Set<string>(def.modelIds);
const KIMI_MODELS = GENERATED_CHAT_MODELS.filter((model) => supported.has(model.id));
type ModelProviderConfig = NonNullable<NonNullable<OpenClawConfig["models"]>["providers"]>[string];

function bareKimiId(id: string): string {
  return id.replace(/^ace-kimi\//, "");
}

export function wrapKimiStream(ctx: ProviderWrapStreamFnContext): ProviderWrapStreamFnContext["streamFn"] {
  const wrapped = wrapAcedataStream({ ...ctx, modelId: bareKimiId(ctx.modelId) });
  if (!wrapped) return undefined;
  return (model, context, options) => {
    const id = bareKimiId(model.id);
    const onPayload = options?.onPayload;
    return wrapped({ ...model, id }, context, {
      ...options,
      onPayload: async (payload, requestModel) => {
        const next = (await onPayload?.(payload, requestModel)) ?? payload;
        if (!next || typeof next !== "object" || Array.isArray(next) || !supported.has(id)) return next;
        const { thinking, reasoning_effort, ...rest } = next as Record<string, unknown>;
        if (id === "kimi-k2.6") {
          const value = ctx.thinkingLevel === undefined
            ? thinking
            : { type: ctx.thinkingLevel === "off" ? "disabled" : "enabled" };
          return { ...rest, ...(value === undefined ? {} : { thinking: value }) };
        }
        if (id === "kimi-k2.7-code") return rest;
        return { ...rest, ...(reasoning_effort === undefined ? {} : { reasoning_effort }) };
      },
    });
  };
}

export function buildKimiProvider(): ModelProviderConfig {
  return {
    ...buildAcedataChatProvider(),
    baseUrl: "https://api.acedata.cloud/kimi",
    models: KIMI_MODELS.map(({ reasoningEfforts, thinkingToggle, ...model }) => model),
  };
}

export function resolveKimiModel(ctx: ProviderResolveDynamicModelContext): ProviderRuntimeModel | undefined {
  const id = bareKimiId(ctx.modelId);
  const found = KIMI_MODELS.find((model) => model.id === id);
  if (!found) return undefined;
  const { reasoningEfforts, thinkingToggle, ...model } = found;
  return { ...model, provider: PROVIDER };
}

export function applyKimiConfig(cfg: OpenClawConfig): OpenClawConfig {
  const defaults = cfg.agents?.defaults;
  const models = { ...defaults?.models };
  models[DEFAULT_MODEL] = { ...models[DEFAULT_MODEL], alias: models[DEFAULT_MODEL]?.alias ?? "Kimi by Ace Data Cloud" };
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
  name: "Kimi by Ace Data Cloud",
  description: "Use the Kimi chat model family through Ace Data Cloud.",
  register(api) {
    api.registerProvider({
      id: PROVIDER,
      label: "Kimi by Ace Data Cloud",
      docsPath: "https://clawhub.ai/acedatacloud/plugins/kimi-openclaw",
      envVars: ["ACEDATA_KIMI_API_KEY"],
      auth: [createProviderApiKeyAuthMethod({
        providerId: PROVIDER,
        methodId: "api-key",
        label: "Kimi Ace Data Cloud API key",
        hint: "Use an Ace Data Cloud application API key with Kimi access.",
        optionKey: "kimiAceApiKey",
        flagName: "--kimi-ace-api-key",
        envVar: "ACEDATA_KIMI_API_KEY",
        promptMessage: "Enter your Ace Data Cloud API key for Kimi",
        defaultModel: DEFAULT_MODEL,
        expectedProviders: [PROVIDER],
        applyConfig: applyKimiConfig,
        wizard: {
          choiceId: `${PROVIDER}-api-key`, choiceLabel: "Kimi by Ace Data Cloud",
          groupId: PROVIDER, groupLabel: "Kimi by Ace Data Cloud", groupHint: "Kimi text inference",
          onboardingScopes: ["text-inference"],
        },
      })],
      catalog: {
        order: "simple",
        run: async (ctx) => {
          const apiKey = ctx.resolveProviderApiKey(PROVIDER).apiKey;
          return apiKey ? { provider: { ...buildKimiProvider(), apiKey } } : null;
        },
      },
      staticCatalog: { order: "simple", run: async () => ({ provider: buildKimiProvider() }) },
      resolveDynamicModel: resolveKimiModel,
      resolveThinkingProfile: (ctx) => resolveAcedataThinkingProfile({ ...ctx, modelId: bareKimiId(ctx.modelId) }),
      wrapStreamFn: wrapKimiStream,
      wrapSimpleCompletionStreamFn: wrapKimiStream,
    });
    api.registerModelCatalogProvider({
      provider: PROVIDER,
      kinds: ["text"],
      staticCatalog: () => KIMI_MODELS.map((model) => ({
        kind: "text", provider: PROVIDER, model: model.id, label: model.name, source: "static",
      })),
    });
  },
});
