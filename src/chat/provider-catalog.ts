import type { OpenClawConfig } from "openclaw/plugin-sdk/config-contracts";
import { ACEDATA_BASE_URL } from "../constants.js";
import { modelInput } from "./image-input.js";
import { GENERATED_CHAT_MODELS } from "./generated-catalog.js";

type ModelProviderConfig = NonNullable<
  NonNullable<OpenClawConfig["models"]>["providers"]
>[string];
type ModelDefinitionConfig = ModelProviderConfig["models"][number];

export function listAcedataChatModels(inputs?: ReadonlyMap<string, boolean>): ModelDefinitionConfig[] {
  return GENERATED_CHAT_MODELS.map(
    ({ reasoningEfforts, thinkingToggle, ...model }) => ({
      ...model,
      input: modelInput(model, inputs),
    }),
  );
}

export function buildAcedataChatProvider(inputs?: ReadonlyMap<string, boolean>): ModelProviderConfig {
  return {
    baseUrl: ACEDATA_BASE_URL,
    api: "openai-completions",
    authHeader: true,
    models: listAcedataChatModels(inputs),
  };
}
