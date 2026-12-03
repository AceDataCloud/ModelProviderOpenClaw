import { setTimeout as delay } from "node:timers/promises";
import { definePluginEntry, type AnyAgentTool, type OpenClawConfig, type OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import { createProviderApiKeyAuthMethod, isProviderApiKeyConfigured } from "openclaw/plugin-sdk/provider-auth";
import { normalizeResolvedSecretInputString } from "openclaw/plugin-sdk/secret-input";
import { serviceById, type Schema } from "../services/catalog.js";
import { prepare, record, ServiceClient } from "../services/client.js";

const PROVIDER = "ace-maestro";
const MODEL = "maestro"; // OpenClaw selection ID; Maestro's API has no model parameter.
const KEY_ENV = "ACEDATA_MAESTRO_API_KEY";
const service = serviceById("maestro");
type VideoProvider = Parameters<OpenClawPluginApi["registerVideoGenerationProvider"]>[0];
type VideoRequest = Parameters<VideoProvider["generateVideo"]>[0];
type Values = Record<string, unknown>;
type TaskResult = { status: "pending" | "succeeded" | "failed" | "unresolved"; success: boolean; task_id: string; trace_id: string; media_urls: string[]; progress: unknown };

function configuredKey(cfg?: OpenClawConfig): string | undefined {
  const value = record(cfg?.plugins?.entries?.[PROVIDER]?.config).apiKey;
  if (value !== undefined) {
    const key = normalizeResolvedSecretInputString({ value, path: `plugins.entries.${PROVIDER}.config.apiKey` });
    if (!key?.trim()) throw new Error("The Maestro API key is unresolved or empty.");
    return key;
  }
  return process.env[KEY_ENV]?.trim() || undefined;
}
async function resolveKey(api: OpenClawPluginApi, cfg?: OpenClawConfig): Promise<string> {
  const key = configuredKey(cfg);
  if (key) return key;
  const auth = await api.runtime.modelAuth.resolveApiKeyForProvider({ provider: PROVIDER, cfg });
  if (!auth.apiKey) throw new Error("Configure a Maestro application API key.");
  return auth.apiKey;
}
export function applyMaestroConfig(cfg: OpenClawConfig): OpenClawConfig {
  if (cfg.agents?.defaults?.mediaModels?.video) return cfg;
  return { ...cfg, agents: { ...cfg.agents, defaults: { ...cfg.agents?.defaults,
    mediaModels: { ...cfg.agents?.defaults?.mediaModels, video: { primary: `${PROVIDER}/${MODEL}` } },
  } } };
}
function httpsUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || /[\s\u0000-\u001f\\]/.test(value)) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    return value;
  } catch { return undefined; }
}
function taskId(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.length > 200 || /[\u0000-\u001f]/.test(value)) throw new Error("Provide the original Maestro task ID.");
  return value;
}
export function prepareMaestroVideo(parameters: Values) {
  if (typeof parameters.prompt !== "string" || !parameters.prompt.trim()) throw new Error("Provide a Maestro video brief.");
  const action = parameters.action ?? "generate";
  if (["remix", "edit", "extend"].includes(String(action)) && !(typeof parameters.ref_task_id === "string" && parameters.ref_task_id.trim())) {
    throw new Error(`Maestro ${String(action)} requires the original ref_task_id.`);
  }
  if (parameters.file_urls !== undefined) {
    if (!Array.isArray(parameters.file_urls) || parameters.file_urls.some((url) => !httpsUrl(url))) throw new Error("Reference files must be public HTTPS URLs.");
    const urls = parameters.file_urls as string[];
    const hasExtension = (extensions: string[]) => urls.some((url) => extensions.some((ext) => new URL(url).pathname.toLowerCase().endsWith(ext)));
    if (parameters.scenario === "captions" && !hasExtension([".mp4", ".mov", ".webm"])) throw new Error("Captions require a source video URL.");
    if (parameters.scenario === "avatar" && !hasExtension([".png", ".jpg", ".jpeg", ".webp"])) throw new Error("Avatar requires a portrait image URL.");
  } else if (["captions", "avatar"].includes(String(parameters.scenario))) throw new Error("This scenario requires a reference file URL.");
  return prepare(service, "maestro_video", parameters);
}
export function mapMaestroVideoRequest(req: VideoRequest): Values {
  if (req.model !== MODEL) throw new Error(`Unsupported Maestro selection: ${req.model}`);
  if (req.size !== undefined || req.resolution !== undefined || req.audio !== undefined || req.watermark !== undefined) throw new Error("Maestro does not expose those native video overrides.");
  const options = record(req.providerOptions);
  const allowed = new Set(["action", "ref_task_id", "scenario", "style", "voice", "lang"]);
  for (const key of Object.keys(options)) if (!allowed.has(key)) throw new Error(`Unsupported Maestro option: ${key}`);
  const { lang, ...rest } = options;
  if (lang !== undefined && (typeof lang !== "string" || !lang.trim())) throw new Error("lang must be a non-empty language code.");
  const assets = [...(req.inputImages ?? []), ...(req.inputVideos ?? []), ...(req.inputAudios ?? [])];
  const file_urls = assets.map((asset) => {
    const url = httpsUrl(asset.url);
    if (!url) throw new Error("Maestro native references require public HTTPS URLs; upload local files first.");
    return url;
  });
  return { ...rest, prompt: req.prompt, ...(lang === undefined ? {} : { langs: [lang] }),
    ...(req.aspectRatio === undefined ? {} : { aspect: req.aspectRatio }),
    ...(req.durationSeconds === undefined ? {} : { duration: req.durationSeconds }),
    ...(file_urls.length ? { file_urls } : {}) };
}
export function normalizeMaestroTask(body: unknown, requestedId?: string): TaskResult {
  const row = record(body);
  const id = taskId(row.id);
  if (requestedId && id !== requestedId) throw new Error(`Maestro returned a different task ID for ${requestedId}.`);
  const trace = typeof row.trace_id === "string" ? row.trace_id : "";
  const status = typeof row.status === "string" ? row.status.toLowerCase() : "";
  const percent = record(row.progress).percent;
  const progress = typeof percent === "number" && Number.isFinite(percent) && percent >= 0 && percent <= 100 ? { percent } : {};
  const response = record(row.response);
  const data = record(response.data);
  const variants = Array.isArray(data.variants) ? data.variants : [];
  const urls = [...new Set(variants.map((variant) => httpsUrl(record(variant).output_url)).filter((url): url is string => !!url))];
  if (status === "succeeded" && response.success === true && typeof row.finished_at === "number" && row.finished_at > 0 && urls.length) return { status: "succeeded", success: true, task_id: id, trace_id: trace, media_urls: urls, progress };
  if (["failed", "dead", "cancelled", "canceled"].includes(status)) return { status: "failed", success: false, task_id: id, trace_id: trace, media_urls: [], progress };
  if (["pending", "planning", "producing"].includes(status)) return { status: "pending", success: false, task_id: id, trace_id: trace, media_urls: [], progress };
  return { status: "unresolved", success: false, task_id: id, trace_id: trace, media_urls: [], progress };
}
export async function submitMaestro(client: ServiceClient, params: Values, signal?: AbortSignal): Promise<TaskResult> {
  const response = record(await client.request(prepareMaestroVideo(params), signal));
  if (response.success !== true) throw new Error("Maestro did not confirm submission. Check request history before retrying.");
  let id: string;
  try { id = taskId(response.task_id); }
  catch { throw new Error("Maestro returned no task ID. Check request history before retrying."); }
  return { status: "pending", success: false, task_id: id, trace_id: typeof response.trace_id === "string" ? response.trace_id : "", media_urls: [], progress: {} };
}
export async function retrieveMaestro(client: ServiceClient, id: string, waitSeconds = 0, signal?: AbortSignal): Promise<TaskResult> {
  taskId(id);
  if (!Number.isInteger(waitSeconds) || waitSeconds < 0 || waitSeconds > 240) throw new Error("wait_seconds must be between 0 and 240.");
  const deadline = Date.now() + waitSeconds * 1000;
  for (;;) {
    let body: unknown;
    try { body = await client.request(prepare(service, "maestro_task_retrieve", { id }), signal); }
    catch (error) { throw new Error(`Could not check Maestro task ${id}. Retrieve this task; do not submit again.`, { cause: error }); }
    const result = normalizeMaestroTask(body, id);
    if (result.status !== "pending" || Date.now() >= deadline) return result;
    try { await delay(Math.min(5000, deadline - Date.now()), undefined, { signal }); }
    catch (error) { throw new Error(`Maestro task ${id} is still pending. Retrieve this task; do not submit again.`, { cause: error }); }
  }
}
async function completeMaestro(client: ServiceClient, params: Values, timeoutMs: number): Promise<TaskResult> {
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > 2_147_483_647) throw new Error("Invalid Maestro timeout.");
  const signal = AbortSignal.timeout(timeoutMs);
  const submitted = await submitMaestro(client, params, signal);
  for (;;) {
    let result: TaskResult;
    try { result = await retrieveMaestro(client, submitted.task_id, 0, signal); }
    catch (error) { throw new Error(`Could not complete Maestro task ${submitted.task_id}. Retrieve this task; do not submit again.`, { cause: error }); }
    if (result.status === "succeeded") return result;
    if (result.status !== "pending") throw new Error(`Maestro task ${submitted.task_id} is ${result.status}. Inspect the original task before retrying.`);
    try { await delay(5000, undefined, { signal }); }
    catch (error) { throw new Error(`Maestro task ${submitted.task_id} is still pending. Retrieve this task; do not submit again.`, { cause: error }); }
  }
}
export default definePluginEntry({
  id: PROVIDER, name: "Maestro by Ace Data Cloud", description: "Produce and retrieve Maestro videos through Ace Data Cloud.",
  register(api) {
    api.registerProvider({
      id: PROVIDER, label: "Maestro by Ace Data Cloud", docsPath: "https://clawhub.ai/acedatacloud/plugins/maestro-openclaw", envVars: [KEY_ENV],
      auth: [createProviderApiKeyAuthMethod({ providerId: PROVIDER, methodId: "api-key", label: "Maestro Ace Data Cloud API key",
        hint: "Use an application API key with Maestro access.", optionKey: "maestroAceApiKey", flagName: "--maestro-ace-api-key", envVar: KEY_ENV,
        promptMessage: "Enter your Ace Data Cloud API key for Maestro", expectedProviders: [PROVIDER], applyConfig: applyMaestroConfig,
        wizard: { choiceId: `${PROVIDER}-api-key`, choiceLabel: "Maestro by Ace Data Cloud", groupId: PROVIDER, groupLabel: "Maestro by Ace Data Cloud", groupHint: "Maestro video production", onboardingScopes: [] },
      })],
    });
    const limits = { maxVideos: 1, maxInputAudios: 20, maxDurationSeconds: 300, supportsAspectRatio: true, aspectRatios: ["9:16", "16:9", "1:1"], providerOptions: { action: "string", ref_task_id: "string", scenario: "string", style: "string", voice: "string", lang: "string" } } as const;
    const capabilities = { generate: limits,
      imageToVideo: { ...limits, enabled: true, maxInputImages: 20 }, videoToVideo: { ...limits, enabled: true, maxInputVideos: 20 } } as const;
    const provider: VideoProvider = { id: PROVIDER, label: "Maestro by Ace Data Cloud", models: [MODEL], defaultModel: MODEL, defaultTimeoutMs: 1_800_000,
      capabilities, isConfigured: ({ cfg, agentDir }) => !!configuredKey(cfg) || isProviderApiKeyConfigured({ provider: PROVIDER, agentDir }),
      async generateVideo(req) {
        const result = await completeMaestro(new ServiceClient(await resolveKey(api, req.cfg)), mapMaestroVideoRequest(req), req.timeoutMs ?? 1_800_000);
        return { videos: result.media_urls.slice(0, 1).map((url) => ({ url, mimeType: "video/mp4" })), model: req.model, metadata: { taskId: result.task_id, traceId: result.trace_id } };
      },
    };
    api.registerVideoGenerationProvider(provider);
    api.registerModelCatalogProvider({ provider: PROVIDER, kinds: ["video_generation"], staticCatalog: () => [{ kind: "video_generation", provider: PROVIDER, model: MODEL, label: "Maestro video production", source: "static", capabilities, authEnvVars: [KEY_ENV] }] });
    const register = (name: string, label: string, description: string, schema: Schema, execute: (client: ServiceClient, args: Values, signal?: AbortSignal) => Promise<unknown>) => {
      api.registerTool((ctx) => ({ name, label, description, parameters: schema as AnyAgentTool["parameters"],
        async execute(_id, args, signal) {
          const cfg = ctx.getRuntimeConfig?.() ?? ctx.runtimeConfig ?? ctx.config;
          const result = await execute(new ServiceClient(await resolveKey(api, cfg)), record(args), signal);
          return { content: [{ type: "text" as const, text: JSON.stringify(result) }], details: result };
        },
      }), { name, optional: true });
    };
    const video = service.endpoints.maestro_video;
    const properties = Object.fromEntries(Object.entries(video.properties).filter(([key]) => key !== "callback_url"));
    register("ace_service_maestro_video", "Produce a Maestro video", "Submit one potentially billable Maestro task. Preserve its task_id and retrieve the same task; do not repeat an uncertain submission.", { type: "object", properties, required: ["prompt"], additionalProperties: false }, (client, args, signal) => submitMaestro(client, args, signal));
    register("ace_service_maestro_task_retrieve", "Retrieve a Maestro task", "Read the original task status and completed video URL; pending is not delivery.", { type: "object", properties: { task_id: { type: "string", minLength: 1 }, wait_seconds: { type: "integer", minimum: 0, maximum: 240 } }, required: ["task_id"], additionalProperties: false }, (client, args, signal) => retrieveMaestro(client, taskId(args.task_id), Number(args.wait_seconds ?? 0), signal));
    register("ace_service_maestro_task_list", "List Maestro tasks", "List tasks visible to this application executor without resubmitting them.", { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 100 }, created_at_min: { type: "integer" }, created_at_max: { type: "integer" } }, additionalProperties: false }, async (client, args, signal) => {
      const body = record(await client.request(prepare(service, "maestro_task_list", args), signal));
      if (!Array.isArray(body.items) || typeof body.count !== "number") throw new Error("Maestro returned an invalid task list.");
      return { count: body.count, items: body.items.map((row) => normalizeMaestroTask(row)) };
    });
  },
});
