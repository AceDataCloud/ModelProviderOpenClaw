import type { GeneratedCatalogEntry } from "./generated-catalog.js";

// The current Claude Chat Completions schema accepts these efforts. Native
// Messages has its own model-specific effort controls and is left unchanged.
const CHAT_EFFORTS = new Set(["minimal", "low", "medium", "high"]);

export function projectClaudeModel(model: GeneratedCatalogEntry): GeneratedCatalogEntry {
  if (model.api !== "openai-completions") return model;
  const efforts = model.reasoningEfforts.filter((effort) => CHAT_EFFORTS.has(effort));
  const compat = model.compat?.supportedReasoningEfforts
    ? { ...model.compat, supportedReasoningEfforts: model.compat.supportedReasoningEfforts.filter((effort) => CHAT_EFFORTS.has(effort)) }
    : model.compat;
  const thinkingLevelMap = model.thinkingLevelMap
    ? Object.fromEntries(Object.entries(model.thinkingLevelMap).filter(([level, value]) => CHAT_EFFORTS.has(level) && typeof value === "string" && CHAT_EFFORTS.has(value)))
    : undefined;
  return { ...model, reasoningEfforts: efforts, ...(compat ? { compat } : {}), ...(thinkingLevelMap ? { thinkingLevelMap } : {}) };
}
