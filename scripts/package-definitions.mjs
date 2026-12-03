// Package-only definitions stay out of the runtime registry shipped in older
// standalone archives, whose released version bytes must remain reproducible.
import { SERVICE_PLUGINS, servicePluginContracts } from "../src/service-plugins/definitions.ts";
import { OPENAI_MODEL_IDS } from "../src/chat/openai-catalog.ts";

export { servicePluginContracts };
export const PACKAGE_SERVICE_PLUGINS = [
  // Publication stays disabled until WebExtrator's task-safety prerequisites
  // are complete. Runtime behavior remains available for isolated testing.
  ...SERVICE_PLUGINS.map((def) => def.service === "webextrator" ? { ...def, private: true } : def),
  { service: "claude", version: "0.1.0", label: "Claude", id: "ace-claude", packageName: "@acedatacloud/claude-openclaw", envVar: "ACEDATA_CLAUDE_API_KEY", kind: "text", model: "claude-sonnet-4-6", searchTerms: ["claude", "anthropic", "chat", "reasoning"] },
  { service: "openai", version: "0.1.0", label: "OpenAI", id: "ace-openai", packageName: "@acedatacloud/openai-openclaw", envVar: "ACEDATA_OPENAI_API_KEY", kind: "text", model: "gpt-4.1-mini", modelIds: OPENAI_MODEL_IDS, searchTerms: ["openai", "gpt", "chatgpt", "responses"] },
  { service: "gemini", version: "0.1.0", label: "Gemini", id: "ace-gemini", packageName: "@acedatacloud/gemini-openclaw", envVar: "ACEDATA_GEMINI_API_KEY", kind: "text", model: "gemini-4-neon", searchTerms: ["gemini", "google", "chat", "vision", "reasoning"] },
  { service: "maestro", version: "0.1.0", label: "Maestro", id: "ace-maestro", packageName: "@acedatacloud/maestro-openclaw", envVar: "ACEDATA_MAESTRO_API_KEY", kind: "video", model: "maestro", action: "maestro_video", searchTerms: ["maestro", "video", "video production", "editing"] },
];
