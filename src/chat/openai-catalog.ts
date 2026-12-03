import type { GeneratedCatalogEntry } from "./generated-catalog.js";

// Public token-priced OpenAI chat catalog plus documented free-tier aliases.
export const OPENAI_MODEL_IDS = [
  "gpt-4",
  "gpt-4.1",
  "gpt-4.1-mini",
  "gpt-4.1-nano",
  "gpt-4o",
  "gpt-4o-mini",
  "gpt-5",
  "gpt-5-mini",
  "gpt-5-nano",
  "gpt-5-pro",
  "gpt-5.1",
  "gpt-5.2",
  "gpt-5.4",
  "gpt-5.4-mini",
  "gpt-5.4-nano",
  "gpt-5.4-pro",
  "gpt-5.5",
  "gpt-5.5-pro",
  "gpt-5.6-luna",
  "gpt-5.6-sol",
  "gpt-5.6-sol-fast",
  "gpt-5.6-terra",
  "gpt-6-astra",
  "gpt-6-luna",
  "gpt-6-sol",
  "gpt-6.1-sol",
  "gpt-6.2-astra",
  "gpt-6.2-sol",
  "gpt-6.1-terra",
  "gpt-5.5:free",
  "gpt-5:free",
  "gpt-4.1:free",
  "gpt-4o:free",
  "gpt-4o-mini:free",
  "gpt-oss:free",
  "o1",
  "o1-mini",
  "o1-pro",
  "o3",
  "o3-mini",
  "o3-pro",
  "o4-mini"
] as const;

// The current Chat Completions schema does not list "none". Responses
// retains each model's separately documented reasoning controls.
const CHAT_EFFORTS = new Set(["minimal", "low", "medium", "high", "xhigh", "max"]);
export function projectOpenAIModel(model: GeneratedCatalogEntry): GeneratedCatalogEntry {
  if (model.api !== "openai-completions") return model;
  const efforts = model.reasoningEfforts.filter((effort) => CHAT_EFFORTS.has(effort));
  const compat = model.compat?.supportedReasoningEfforts
    ? { ...model.compat, supportedReasoningEfforts: model.compat.supportedReasoningEfforts.filter((effort) => CHAT_EFFORTS.has(effort)) }
    : model.compat;
  const thinkingLevelMap = model.thinkingLevelMap
    ? Object.fromEntries(Object.entries(model.thinkingLevelMap).filter(([, value]) => typeof value === "string" && CHAT_EFFORTS.has(value)))
    : undefined;
  return { ...model, reasoningEfforts: efforts, ...(compat ? { compat } : {}), ...(thinkingLevelMap ? { thinkingLevelMap } : {}) };
}
