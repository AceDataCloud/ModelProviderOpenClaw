import { readFileSync } from "node:fs";
import { describe, it, expect, vi } from "vitest";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import modelProvider from "../index.js";
import { registerServiceTools } from "../src/services/tools.js";
import { SERVICE_PLUGINS } from "../src/service-plugins/definitions.js";
import { createServicePlugin, applyServiceConfig, resolveStandaloneKey } from "../src/service-plugins/entry.js";
import serp from "../src/service-plugins/google-search.js";
import midjourney from "../src/service-plugins/midjourney.js";
import qwenImage from "../src/service-plugins/qwen-image.js";
import flux from "../src/service-plugins/flux.js";
import kling from "../src/service-plugins/kling.js";
import grok from "../src/service-plugins/grok.js";
import minimax from "../src/service-plugins/minimax.js";
import fishAudio from "../src/service-plugins/fish-audio.js";
import tripo from "../src/service-plugins/tripo.js";
import shorturl from "../src/service-plugins/shorturl.js";
import localization from "../src/service-plugins/localization.js";
import webextrator from "../src/service-plugins/webextrator.js";
import glm from "../src/service-plugins/glm.js";
import kimi from "../src/service-plugins/kimi.js";
import deepseek from "../src/service-plugins/deepseek.js";
import claude from "../src/service-plugins/claude.js";
import openai from "../src/service-plugins/openai.js";
import { serviceById } from "../src/services/catalog.js";
import { mapImageRequest, mapVideoRequest, operationModels } from "../src/services/media.js";

function registry() {
  const rows = { provider: [] as any[], image: [] as any[], video: [] as any[], music: [] as any[], speech: [] as any[], search: [] as any[], tools: [] as any[], catalogs: [] as any[] };
  const resolve = vi.fn().mockResolvedValue({ apiKey: "test-scoped-key" });
  const api = new Proxy({
    runtime: { modelAuth: { resolveApiKeyForProvider: resolve } },
    registerProvider: (x: any) => rows.provider.push(x), registerImageGenerationProvider: (x: any) => rows.image.push(x),
    registerVideoGenerationProvider: (x: any) => rows.video.push(x), registerMusicGenerationProvider: (x: any) => rows.music.push(x),
    registerSpeechProvider: (x: any) => rows.speech.push(x), registerWebSearchProvider: (x: any) => rows.search.push(x),
    registerTool: (factory: any, options: any) => rows.tools.push({ factory, ...options }),
    registerModelCatalogProvider: (x: any) => rows.catalogs.push(x),
  }, { get: (target, key) => (target as any)[key] ?? (() => {}) });
  return { rows, api: api as unknown as OpenClawPluginApi, resolve };
}
describe("independent service plugins", () => {
  const localPlugins = SERVICE_PLUGINS.filter(def => def.service !== "suno");
  for (const def of localPlugins) {
    if (def.kind === "search" || def.kind === "tools" || def.kind === "text") continue;
    it(`${def.label} registers exactly its native capability and owned optional tools`, () => {
      const { rows, api } = registry(); const plugin = createServicePlugin(def); plugin.register!(api);
      const manifest = JSON.parse(readFileSync(new URL(`./fixtures/legacy-services/${def.service}/openclaw.plugin.json`, import.meta.url), "utf8"));
      expect(rows.provider.map(x => x.id)).toEqual([def.id]);
      expect([...rows.image, ...rows.video, ...rows.music, ...rows.speech].map(x => x.id)).toEqual(["midjourney", "flux"].includes(def.service) ? [def.id, def.id] : [def.id]);
      expect(rows.video.map(x => x.id)).toEqual(["midjourney", "flux"].includes(def.service) || def.kind === "video" ? [def.id] : []);
      expect(rows[def.kind]).toHaveLength(1); expect(rows.speech).toHaveLength(def.kind === "speech" ? 1 : 0); expect(rows.search).toHaveLength(0);
      expect(rows.tools.map(x => x.name)).toEqual(manifest.contracts.tools);
      expect(rows.tools.every(x => x.optional)).toBe(true);
      const names = Object.keys(serviceById(def.service).endpoints).filter(name => !name.includes(":"));
      expect(rows.tools.map(x => x.name)).toEqual(names.map(name => `ace_service_${name}`));
      expect(manifest.name).toBe(`${def.label} by Ace Data Cloud`);
      expect(rows.catalogs.flatMap(x => x.staticCatalog()).every((x: any) => x.provider === def.id && x.authEnvVars.includes(def.envVar))).toBe(true);
      expect(manifest.providerAuthChoices[0].optionKey).toBe(manifest.providerAuthChoices[0].cliFlag.slice(2).replace(/-([a-z])/g, (_m: string, c: string) => c.toUpperCase()));
      if (def.kind === "speech") {
        const config = { tts: { provider: "other-speech" } };
        expect(applyServiceConfig(def, config)).toBe(config);
        expect(applyServiceConfig(def, {})).toEqual({});
      } else {
        const config = { agents: { defaults: { model: { primary: "other/chat" }, mediaModels: { [def.kind]: { primary: "other/media" } } } } };
        expect(applyServiceConfig(def, config)).toBe(config);
        expect(applyServiceConfig(def, {}).agents?.defaults?.mediaModels?.[def.kind]).toEqual({primary:`${def.id}/${def.model}`});
      }
      expect(operationModels(serviceById(def.service).endpoints[def.action])).toContain(def.model);
    });
    it(`${def.label} resolves only its scoped key/profile and fails closed for unresolved overrides`, async () => {
      const { api, resolve } = registry();
      expect(await resolveStandaloneKey(def, api, {plugins:{entries:{[def.id]:{config:{apiKey:"own-key"}}}}})).toBe("own-key");
      expect(resolve).not.toHaveBeenCalled();
      expect(await resolveStandaloneKey(def, api, {})).toBe("test-scoped-key");
      expect(resolve).toHaveBeenCalledWith({ provider: def.id, cfg: {} });
      await expect(resolveStandaloneKey(def, api, {plugins:{entries:{[def.id]:{config:{apiKey:""}}}}})).rejects.toThrow("unresolved or empty");
    });
  }
  it("coexists with the collection and all standalone service packages", () => {
    const { rows, api } = registry(); modelProvider.register!(api);
    expect(rows.provider.map(provider => provider.id)).toEqual(["acedatacloud"]);
    for (const capabilities of [rows.image, rows.video, rows.music, rows.speech, rows.search, rows.tools]) expect(capabilities).toHaveLength(0);
    for (const def of localPlugins) {
      (def.service === "glm" ? glm : def.service === "kimi" ? kimi : def.service === "deepseek" ? deepseek : def.kind === "search" ? serp : def.service === "tripo" ? tripo : def.service === "shorturl" ? shorturl : def.service === "localization" ? localization : def.service === "webextrator" ? webextrator : createServicePlugin(def)).register!(api);
    }
    claude.register!(api);
    openai.register!(api);
    for (const list of [rows.provider, rows.image, rows.video, rows.music, rows.speech, rows.search, rows.tools.map(x => ({id:x.name}))]) {
      expect(new Set(list.map(x => x.id)).size).toBe(list.length);
    }
  });
  it("retrieval from an independent tool queries the same task once using its own key", async () => {
    const def = localPlugins.find(plugin => plugin.service === "seedance")!; const { rows, api } = registry(); createServicePlugin(def).register!(api);
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "old-task", finished_at: 1700000010, response: { success:true,data:[{video_url:"https://example.org/video.mp4"}] } })));
    vi.stubGlobal("fetch",fetchMock);
    try {
      const tool = rows.tools.find(x=>x.name==="ace_service_seedance_task_retrieve").factory({config:{},resolveApiKeyForProvider:vi.fn(()=>{throw new Error("must not use collection auth");})});
      const result = await tool.execute("call",{task_id:"old-task",wait_seconds:0});
      expect(result.details.success).toBe(true);expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({action:"retrieve",id:"old-task"});
      expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer test-scoped-key");
    } finally { vi.unstubAllGlobals(); }
  });
});

it("standalone Tripo exposes all nine optional tools with a scoped key and recovers the original task", async () => {
  const { rows, api, resolve } = registry();
  tripo.register!(api);
  const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-services/tripo/openclaw.plugin.json", import.meta.url), "utf8"));
  expect(rows.provider).toHaveLength(0);
  expect([...rows.image, ...rows.video, ...rows.music, ...rows.speech, ...rows.search]).toHaveLength(0);
  expect(rows.tools.map(row => row.name)).toEqual(manifest.contracts.tools);
  expect(rows.tools).toHaveLength(9);
  expect(rows.tools.every(row => row.optional)).toBe(true);
  expect(Object.values(manifest.toolMetadata).every((metadata: any) => !metadata.configSignals && !metadata.authProviders)).toBe(true);
  const fetchMock = vi.fn().mockImplementation(async () => Response.json({id:"40000000-0000-4000-8000-000000000001", finished_at:10, response:{success:true, data:[{model_url:"https://cdn.example.org/model.glb"}]}}));
  vi.stubGlobal("fetch", fetchMock);
  try {
    const tool = rows.tools.find(row => row.name === "ace_service_tripo_retrieve").factory({config:{plugins:{entries:{"ace-tripo":{config:{apiKey:"tripo-key"}}}}}});
    const result = await tool.execute("call", {id:"40000000-0000-4000-8000-000000000001"});
    expect(result.details.media_urls).toEqual(["https://cdn.example.org/model.glb"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0].pathname).toBe("/tripo/tasks");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({action:"retrieve", id:"40000000-0000-4000-8000-000000000001"});
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer tripo-key");
    expect(resolve).not.toHaveBeenCalled();
    vi.stubEnv("ACEDATA_TRIPO_API_KEY", "env-tripo-key");
    const envTool = rows.tools.find(row => row.name === "ace_service_tripo_retrieve").factory({config:{}});
    await envTool.execute("call", {id:"40000000-0000-4000-8000-000000000001"});
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe("Bearer env-tripo-key");
    vi.stubEnv("ACEDATA_TRIPO_API_KEY", "");
    const missing = rows.tools.find(row => row.name === "ace_service_tripo_retrieve").factory({config:{}});
    await expect(missing.execute("call", {id:"40000000-0000-4000-8000-000000000001"})).rejects.toThrow("Configure ACEDATA_TRIPO_API_KEY");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});

it("standalone Fish Audio uses its own TTS settings and retains the original task after lookup failure", async () => {
  const { rows, api, resolve } = registry();
  fishAudio.register!(api);
  const speech = rows.speech[0];
  expect(speech.id).toBe("ace-fish-audio");
  expect(speech.models).toEqual(["s1", "s2-pro", "s2.1-pro"]);
  expect(rows.tools.map(row => row.name)).toEqual([
    "ace_service_fish_generate_audio", "ace_service_fish_search_voices", "ace_service_fish_get_voice",
    "ace_service_fish_create_model", "ace_service_fish_create_voice", "ace_service_fish_task_retrieve",
    "ace_service_fish_tasks_retrieve_batch",
  ]);
  const settings = speech.resolveConfig({ rawConfig: { providers: {
    "acedatacloud-fish-audio": { model: "s1", speakerVoiceId: "collection-voice" },
    "ace-fish-audio": { model: "s2.1-pro", speakerVoiceId: "own-voice" },
  } } });
  expect(settings).toMatchObject({ model: "s2.1-pro", speakerVoiceId: "own-voice" });
  const cfg = { plugins: { entries: {
    acedatacloud: { config: { apiKey: "collection-key" } },
    "ace-fish-audio": { config: { apiKey: "fish-scoped-key" } },
  } } };
  const tool = (name: string) => rows.tools.find(row => row.name === `ace_service_fish_${name}`).factory({ config: cfg });
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ task_id: "original-native-fish" }))
    .mockResolvedValueOnce(Response.json({}, { status: 429 }))
    .mockResolvedValueOnce(Response.json({ task_id: "original-tool-fish" }))
    .mockResolvedValueOnce(Response.json({ id: "original-tool-fish", finished_at: null, response: { success: false } }))
    .mockResolvedValueOnce(Response.json({ id: "original-tool-fish", finished_at: "now", response: { success: true, data: [{ audio_url: "https://example.test/result.mp3" }] } }));
  vi.stubGlobal("fetch", fetchMock);
  try {
    await expect(speech.synthesize({ cfg, text: "fixture", providerConfig: settings, providerOverrides: { voice: "one-off-voice" }, timeoutMs: 6000 }))
      .rejects.toThrow(/original-native-fish.*HTTP 429.*Retrieve this task/);
    const submission = await tool("generate_audio").execute("start", { text: "fixture", model: "s1", reference_id: "own-voice" });
    expect(submission.details).toMatchObject({ status: "pending", task_id: "original-tool-fish" });
    const pending = await tool("task_retrieve").execute("pending", { task_id: submission.details.task_id, wait_seconds: 0 });
    const done = await tool("task_retrieve").execute("done", { task_id: submission.details.task_id, wait_seconds: 0 });
    expect(pending.details).toMatchObject({ status: "pending", task_id: "original-tool-fish" });
    expect(done.details).toMatchObject({ status: "succeeded", task_id: "original-tool-fish", media_urls: ["https://example.test/result.mp3"] });
    await expect(tool("generate_audio").execute("invalid", { text: "fixture", reference_id: "voice", references: [{ audio: "https://example.test/ref.mp3", text: "words" }] }))
      .rejects.toThrow("either reference_id");
    await expect(tool("generate_audio").execute("invalid", { text: "fixture", references: [{ audio: "http://example.test/ref.mp3", text: "words" }] }))
      .rejects.toThrow("HTTPS URL");
    expect(resolve).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(5);
    const calls = fetchMock.mock.calls as [URL, RequestInit][];
    expect(calls.map(([url]) => url.pathname)).toEqual(["/fish/tts", "/fish/tasks", "/fish/tts", "/fish/tasks", "/fish/tasks"]);
    expect(new Headers(calls[0][1].headers).get("model")).toBe("s2.1-pro");
    expect(JSON.parse(calls[0][1].body as string)).toMatchObject({ text: "fixture", reference_id: "one-off-voice", format: "mp3", async: true });
    expect(JSON.parse(calls[0][1].body as string)).not.toHaveProperty("model");
    expect(new Headers(calls[2][1].headers).get("model")).toBe("s1");
    expect(JSON.parse(calls[1][1].body as string)).toEqual({ action: "retrieve", id: "original-native-fish" });
    expect(JSON.parse(calls[3][1].body as string)).toEqual({ action: "retrieve", id: "original-tool-fish" });
    for (const [url, options] of calls) {
      expect(url.origin).toBe("https://api.acedata.cloud");
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer fish-scoped-key");
      expect(options.redirect).toBe("error");
    }
  } finally { vi.unstubAllGlobals(); }
}, 10_000);

it("standalone Midjourney preserves service denials and a failed original task", async () => {
  const { rows, api, resolve } = registry();
  midjourney.register!(api);
  const cfg = { plugins: { entries: { "ace-midjourney": { config: { apiKey: "scoped-midjourney-key" } } } } };
  const tool = (name: string) => rows.tools.find(row => row.name === `ace_service_midjourney_${name}`).factory({ config: cfg });
  const taskId = "original-midjourney";
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ error: "private access-denial detail" }, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ error: "private access-denial detail" }, { status: 403 }))
    .mockResolvedValueOnce(Response.json({ task_id: taskId }))
    .mockResolvedValueOnce(Response.json({ id: taskId, finished_at: "now", response: { success: false, state: "failed" } }));
  vi.stubGlobal("fetch", fetchMock);
  try {
    await expect(rows.image[0].generateImage({ provider: "ace-midjourney", model: "midjourney", prompt: "fixture", cfg }))
      .rejects.toThrow(/^Ace Data Cloud HTTP 403\.$/);
    await expect(rows.video[0].generateVideo({ provider: "ace-midjourney", model: "midjourney-video", prompt: "fixture", inputImages: [{ url: "https://example.test/fixture.png" }], cfg }))
      .rejects.toThrow(/^Ace Data Cloud HTTP 403\.$/);
    const submitted = await tool("imagine").execute("start", { prompt: "fixture", async: true });
    expect(submitted.details).toMatchObject({ status: "pending", task_id: taskId, media_urls: [] });
    await expect(tool("task_retrieve").execute("retrieve", { task_id: submitted.details.task_id, wait_seconds: 0 }))
      .rejects.toThrow(`Ace Data Cloud task failed (${taskId})`);
    expect(resolve).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(fetchMock.mock.calls.map(([url]) => url.pathname)).toEqual([
      "/midjourney/imagine", "/midjourney/videos", "/midjourney/imagine", "/midjourney/tasks",
    ]);
    expect(JSON.parse(fetchMock.mock.calls[3][1].body)).toEqual({ action: "retrieve", id: taskId });
    for (const [url, options] of fetchMock.mock.calls) {
      expect(url.origin).toBe("https://api.acedata.cloud");
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer scoped-midjourney-key");
      expect(options.redirect).toBe("error");
    }
  } finally { vi.unstubAllGlobals(); }
});

it("standalone Qwen Image exposes its published models and reference limits", async () => {
  const { rows, api } = registry();
  qwenImage.register!(api);
  const native = rows.image[0];
  expect(native.id).toBe("ace-qwen-image");
  expect(native.models).toEqual(["qwen-image-3.0", "qwen-image-3.0-pro"]);
  expect(native.capabilities).toMatchObject({ generate: { maxCount: 6, supportsSize: true }, edit: { enabled: true, maxInputImages: 3 } });
  const image = { buffer: Buffer.from("fixture image"), mimeType: "image/png" };
  const mapped = mapImageRequest("qwen-image", {
    provider: "ace-qwen-image", model: "qwen-image-3.0-pro", prompt: "A paper boat", size: "1024x1024", count: 2, inputImages: [image], cfg: {},
  });
  expect(mapped).toMatchObject({ tool: "qwen_image", params: {
    model: "qwen-image-3.0-pro", size: "1024*1024", n: 2, image_urls: [`data:image/png;base64,${image.buffer.toString("base64")}`],
  } });
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  try {
    await expect(native.generateImage({ provider: "ace-qwen-image", model: "qwen-image-3.0-pro", prompt: "fixture", inputImages: [image, image, image, image], cfg: {} }))
      .rejects.toThrow("maxItems");
    expect(fetchMock).not.toHaveBeenCalled();
  } finally { vi.unstubAllGlobals(); }
});

it("standalone FLUX exposes both native media capabilities and preserves original task identity", async () => {
  const { rows, api, resolve } = registry();
  flux.register!(api);
  expect(rows.image.map(x => x.id)).toEqual(["ace-flux"]);
  expect(rows.video.map(x => x.id)).toEqual(["ace-flux"]);
  expect(rows.image[0].models).toContain("flux-2-pro");
  expect(rows.video[0].models).toEqual(["flux-3"]);
  const video = mapVideoRequest("flux", {
    provider: "ace-flux", model: "flux-3", prompt: "fixture", cfg: {},
    inputImages: [{ url: "https://example.test/frame.png" }],
  });
  expect(video).toMatchObject({ tool: "flux_generate_video", params: { model: "flux-3", mode: "i2v" } });

  const cfg = { plugins: { entries: { "ace-flux": { config: { apiKey: "scoped-flux-key" } } } } };
  const tool = (name: string) => rows.tools.find(row => row.name === `ace_service_flux_${name}`).factory({ config: cfg });
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ task_id: "original-flux" }))
    .mockResolvedValueOnce(Response.json({ id: "original-flux", finished_at: "now", response: { success: true, data: [{ image_url: "https://example.test/result.png" }] } }))
    .mockResolvedValueOnce(Response.json({ error: "private upstream details" }, { status: 429 }));
  vi.stubGlobal("fetch", fetchMock);
  try {
    const submitted = await tool("generate_image").execute("start", { prompt: "fixture", model: "flux-2-pro" });
    expect(submitted.details).toMatchObject({ status: "pending", task_id: "original-flux" });
    const result = await tool("task_retrieve").execute("retrieve", { task_id: submitted.details.task_id, wait_seconds: 0 });
    expect(result.details).toMatchObject({ status: "succeeded", task_id: "original-flux", media_urls: ["https://example.test/result.png"] });
    await expect(tool("generate_image").execute("limited", { prompt: "fixture" })).rejects.toThrow(/^Ace Data Cloud HTTP 429\.$/);
    expect(resolve).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const calls = fetchMock.mock.calls as [URL, RequestInit][];
    expect(calls.map(([url]) => url.pathname)).toEqual(["/flux/images", "/flux/tasks", "/flux/images"]);
    expect(JSON.parse(calls[0][1].body as string)).toMatchObject({ action: "generate", model: "flux-2-pro" });
    expect(JSON.parse(calls[1][1].body as string)).toEqual({ action: "retrieve", id: "original-flux" });
    for (const [url, options] of calls) {
      expect(url.origin).toBe("https://api.acedata.cloud");
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer scoped-flux-key");
      expect(options.redirect).toBe("error");
    }
  } finally { vi.unstubAllGlobals(); }
});

it("standalone Grok isolates credentials and preserves the original video task", async () => {
  const { rows, api, resolve } = registry();
  grok.register!(api);
  expect(rows.video.map(x => x.id)).toEqual(["ace-grok"]);
  expect(rows.image).toHaveLength(0);
  expect(rows.tools.map(x => x.name)).toEqual([
    "ace_service_grok_generate_video", "ace_service_grok_chat_completions",
    "ace_service_grok_task_retrieve", "ace_service_grok_tasks_retrieve_batch",
  ]);
  const model = "grok-imagine-video";
  const image = { url: "https://example.test/frame.png" };
  expect(mapVideoRequest("grok", { provider: "ace-grok", model, prompt: "fixture", cfg: {}, inputImages: [image] }))
    .toMatchObject({ tool: "grok_generate_video", params: { model, image_url: image.url } });
  expect(mapVideoRequest("grok", { provider: "ace-grok", model, prompt: "fixture", cfg: {}, inputImages: [image, image] }))
    .toMatchObject({ params: { reference_image_urls: [image.url, image.url] } });

  const cfg = { plugins: { entries: { "ace-grok": { config: { apiKey: "scoped-grok-key" } } } } };
  const tool = (name: string) => rows.tools.find(row => row.name === `ace_service_grok_${name}`).factory({ config: cfg });
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ task_id: "original-grok" }))
    .mockResolvedValueOnce(Response.json({ id: "original-grok", finished_at: null, response: { success: false } }))
    .mockResolvedValueOnce(Response.json({ id: "original-grok", finished_at: "now", response: { success: true, data: [{ video_url: "https://example.test/result.mp4" }] } }))
    .mockResolvedValueOnce(Response.json({ id: "chat-fixture", choices: [{ message: { role: "assistant", content: "hello" } }] }))
    .mockResolvedValueOnce(Response.json({ error: "private upstream details" }, { status: 429 }));
  vi.stubGlobal("fetch", fetchMock);
  try {
    const submitted = await tool("generate_video").execute("start", { prompt: "fixture", model, image_url: image.url });
    expect(submitted.details).toMatchObject({ status: "pending", task_id: "original-grok", media_urls: [] });
    const pending = await tool("task_retrieve").execute("pending", { task_id: submitted.details.task_id, wait_seconds: 0 });
    expect(pending.details).toMatchObject({ status: "pending", task_id: "original-grok", media_urls: [] });
    const completed = await tool("task_retrieve").execute("complete", { task_id: submitted.details.task_id, wait_seconds: 0 });
    expect(completed.details).toMatchObject({ status: "succeeded", task_id: "original-grok", media_urls: ["https://example.test/result.mp4"] });
    const chat = await tool("chat_completions").execute("chat", { model: "grok-4.7", messages: [{ role: "user", content: "hi" }] });
    expect(chat.details).toMatchObject({ status: "succeeded", result: { choices: [{ message: { content: "hello" } }] } });
    await expect(tool("generate_video").execute("limited", { prompt: "fixture", model })).rejects.toThrow(/^Ace Data Cloud HTTP 429\.$/);
    expect(resolve).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(5);
    const calls = fetchMock.mock.calls as [URL, RequestInit][];
    expect(calls.map(([url]) => url.pathname)).toEqual(["/grok/videos", "/grok/tasks", "/grok/tasks", "/grok/chat/completions", "/grok/videos"]);
    expect(JSON.parse(calls[0][1].body as string)).toMatchObject({ model, image_url: image.url, async: true });
    expect(JSON.parse(calls[1][1].body as string)).toEqual({ action: "retrieve", id: "original-grok" });
    expect(JSON.parse(calls[2][1].body as string)).toEqual({ action: "retrieve", id: "original-grok" });
    expect(JSON.parse(calls[3][1].body as string)).toMatchObject({ model: "grok-4.7", stream: false });
    for (const [url, options] of calls) {
      expect(url.origin).toBe("https://api.acedata.cloud");
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer scoped-grok-key");
      expect(options.redirect).toBe("error");
    }
  } finally { vi.unstubAllGlobals(); }
});

it("standalone Kling keeps scoped credentials and queries the original video task", async () => {
  const { rows, api, resolve } = registry();
  kling.register!(api);
  expect(rows.video.map(x => x.id)).toEqual(["ace-kling"]);
  expect(rows.image).toHaveLength(0);
  expect(rows.video[0].models).toContain("kling-v3-turbo");
  expect(rows.tools).toHaveLength(12);
  const video = mapVideoRequest("kling", {
    provider: "ace-kling", model: "kling-v3-turbo", prompt: "fixture", cfg: {},
    inputImages: [{ url: "https://example.test/frame.png" }],
  });
  expect(video).toMatchObject({ tool: "kling_generate_video", params: { model: "kling-v3-turbo", action: "image2video", start_image_url: "https://example.test/frame.png" } });

  const cfg = { plugins: { entries: { "ace-kling": { config: { apiKey: "scoped-kling-key" } } } } };
  const tool = (name: string) => rows.tools.find(row => row.name === `ace_service_kling_${name}`).factory({ config: cfg });
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ task_id: "original-kling" }))
    .mockResolvedValueOnce(Response.json({ id: "original-kling", finished_at: "now", response: { success: true, data: [{ video_url: "https://example.test/result.mp4" }] } }))
    .mockResolvedValueOnce(Response.json({ error: "private upstream details" }, { status: 429 }));
  vi.stubGlobal("fetch", fetchMock);
  try {
    const submitted = await tool("generate_video").execute("start", { prompt: "fixture", model: "kling-v3-turbo" });
    expect(submitted.details).toMatchObject({ status: "pending", task_id: "original-kling" });
    const result = await tool("task_retrieve").execute("retrieve", { task_id: submitted.details.task_id, wait_seconds: 0 });
    expect(result.details).toMatchObject({ status: "succeeded", task_id: "original-kling", media_urls: ["https://example.test/result.mp4"] });
    await expect(tool("generate_video").execute("limited", { prompt: "fixture" })).rejects.toThrow(/^Ace Data Cloud HTTP 429\.$/);
    expect(resolve).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const calls = fetchMock.mock.calls as [URL, RequestInit][];
    expect(calls.map(([url]) => url.pathname)).toEqual(["/kling/videos", "/kling/tasks", "/kling/videos"]);
    expect(JSON.parse(calls[0][1].body as string)).toMatchObject({ action: "text2video", model: "kling-v3-turbo" });
    expect(JSON.parse(calls[1][1].body as string)).toEqual({ action: "retrieve", id: "original-kling" });
    for (const [url, options] of calls) {
      expect(url.origin).toBe("https://api.acedata.cloud");
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer scoped-kling-key");
      expect(options.redirect).toBe("error");
    }
  } finally { vi.unstubAllGlobals(); }
});

it("standalone Qwen Image queries original task IDs and treats only delivered images as success", async () => {
  const { rows, api, resolve } = registry();
  qwenImage.register!(api);
  const cfg = { plugins: { entries: { "ace-qwen-image": { config: { apiKey: "scoped-qwen-key" } } } } };
  const tool = (name: string) => rows.tools.find(row => row.name === `ace_service_${name}`).factory({ config: cfg });
  const output = "https://example.test/generated.png";
  const completed = { id: "original-qwen", finished_at: "now", response: { success: true, data: [{ image_url: output }], api_key: "fixture-secret" } };
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ task_id: "original-qwen" }))
    .mockResolvedValueOnce(Response.json(completed))
    .mockResolvedValueOnce(Response.json({ items: [completed, { id: "pending-qwen" }] }))
    .mockResolvedValueOnce(Response.json({ error: "private upstream details" }, { status: 429 }));
  vi.stubGlobal("fetch", fetchMock);
  try {
    const submission = await tool("qwen_image").execute("start", { model: "qwen-image-3.0-pro", prompt: "A paper boat" });
    expect(submission.details).toMatchObject({ status: "pending", success: false, task_id: "original-qwen", media_urls: [] });
    const retrieved = await tool("qwen_image_task_retrieve").execute("retrieve", { task_id: submission.details.task_id, wait_seconds: 0 });
    expect(retrieved.details).toMatchObject({ status: "succeeded", task_id: "original-qwen", media_urls: [output] });
    expect(JSON.stringify(retrieved)).not.toContain("fixture-secret");
    const batch = await tool("qwen_image_tasks_retrieve_batch").execute("batch", { ids: ["original-qwen", "pending-qwen"] });
    expect(batch.details).toMatchObject({ status: "pending", data: [
      { task_id: "original-qwen", status: "succeeded" }, { task_id: "pending-qwen", status: "pending" },
    ] });
    await expect(tool("qwen_image").execute("limited", { prompt: "fixture" })).rejects.toThrow(/^Ace Data Cloud HTTP 429\.$/);
    expect(resolve).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    const calls = fetchMock.mock.calls as [URL, RequestInit][];
    expect(calls.map(([url]) => url.pathname)).toEqual([
      "/qwen-image/images", "/qwen-image/tasks", "/qwen-image/tasks", "/qwen-image/images",
    ]);
    expect(JSON.parse(calls[0][1].body as string)).toMatchObject({ model: "qwen-image-3.0-pro", async: true, n: 1 });
    expect(JSON.parse(calls[1][1].body as string)).toEqual({ action: "retrieve", id: "original-qwen" });
    expect(JSON.parse(calls[2][1].body as string)).toEqual({ action: "retrieve_batch", ids: ["original-qwen", "pending-qwen"] });
    for (const [url, options] of calls) {
      expect(url.origin).toBe("https://api.acedata.cloud");
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer scoped-qwen-key");
      expect(options.redirect).toBe("error");
    }
  } finally { vi.unstubAllGlobals(); }
});

it("standalone SERP uses its own key and fixed origin for both search entry points", async () => {
  const { rows, api, resolve } = registry();
  serp.register!(api);
  const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-services/google-search/openclaw.plugin.json", import.meta.url), "utf8"));
  const provider = rows.search[0];
  expect(rows.search.map(x => x.id)).toEqual(manifest.contracts.webSearchProviders);
  expect(rows.tools.map(x => x.name)).toEqual(manifest.contracts.tools);
  expect(manifest.toolMetadata.ace_service_serp_google).toMatchObject({ optional: true });
  expect(manifest.toolMetadata.ace_service_serp_google.configSignals).toBeUndefined();
  expect(manifest.toolMetadata.ace_service_serp_google.authProviders).toBeUndefined();
  expect(rows.provider).toHaveLength(0);
  expect(provider.credentialPath).toBe("plugins.entries.ace-serp.config.apiKey");

  const cfg = { plugins: { entries: { acedatacloud: { config: {
    webSearch: { apiKey: "aggregate-key", baseUrl: "https://directory.example" },
  } } } } };
  const fetchMock = vi.fn(async () => Response.json({
    organic: [{ title: "OpenClaw", link: "https://openclaw.ai" }],
  }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("ACEDATA_API_KEY", "aggregate-env");
  vi.stubEnv("ACEDATA_SERP_API_KEY", "");
  try {
    const native = provider.createTool({ config: cfg });
    const optional = rows.tools[0].factory({ config: cfg });
    await expect(native.execute({ query: "OpenClaw" })).rejects.toThrow("ACEDATA_SERP_API_KEY");
    await expect(optional.execute("call", { query: "OpenClaw" })).rejects.toThrow("ACEDATA_SERP_API_KEY");
    expect(fetchMock).not.toHaveBeenCalled();

    provider.setConfiguredCredentialValue(cfg, "scoped-search-key");
    expect(provider.getConfiguredCredentialValue(cfg)).toBe("scoped-search-key");
    await expect(native.execute({ query: "OpenClaw", count: 2 })).resolves.toMatchObject({
      organic_results: [{ title: "OpenClaw", link: "https://openclaw.ai" }],
    });
    await optional.execute("call", { query: "OpenClaw", type: "images", image_size: "large" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const calls = fetchMock.mock.calls as unknown as [string | URL, RequestInit][];
    for (const [url, options] of calls) {
      expect(String(url)).toBe("https://api.acedata.cloud/serp/google");
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer scoped-search-key");
      expect(options.redirect).toBe("error");
    }
    expect(JSON.parse(calls[0][1].body as string)).toMatchObject({ number: 2 });
    expect(JSON.parse(calls[1][1].body as string)).toMatchObject({ image_size: "large" });

    vi.stubEnv("ACEDATA_SERP_API_KEY", "env-search-key");
    const envNative = provider.createTool({ config: {} });
    const envOptional = rows.tools[0].factory({ config: {} });
    await envNative.execute({ query: "Environment native" });
    await envOptional.execute("call", { query: "Environment tool" });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    for (const [, options] of (fetchMock.mock.calls as unknown as [string | URL, RequestInit][]).slice(2)) {
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer env-search-key");
    }
    await rows.tools[0].factory({ config: cfg }).execute("call", { query: "Configured key wins" });
    expect(new Headers((fetchMock.mock.calls as unknown as [string | URL, RequestInit][])[4][1].headers).get("authorization"))
      .toBe("Bearer scoped-search-key");
    expect(resolve).not.toHaveBeenCalled();
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});

it("standalone MiniMax uses its scoped key, preserves task IDs and guards deletion", async () => {
  const { rows, api, resolve } = registry();
  minimax.register!(api);
  const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-services/minimax/openclaw.plugin.json", import.meta.url), "utf8"));
  expect(rows.video.map(x => x.id)).toEqual(["ace-minimax"]);
  expect(rows.video[0].models).toEqual(["MiniMax-H3"]);
  expect(rows.tools.map(x => x.name)).toEqual(manifest.contracts.tools);
  expect(rows.tools).toHaveLength(5);
  expect(rows.tools.every(x => x.optional)).toBe(true);
  const tool = (name: string) => rows.tools.find(row => row.name === `ace_service_${name}`).factory({ config: {} });
  const contentSchema = tool("minimax_generate_video").parameters.properties.content;
  expect(contentSchema).not.toHaveProperty("contains");
  expect(contentSchema.description).toContain("non-empty text");
  const fetchMock = vi.fn()
    .mockResolvedValueOnce(Response.json({ task_id: "task-1", status: "succeeded", data: [{ url: "https://example.test/video.mp4" }] }))
    .mockResolvedValueOnce(Response.json({ task_id: "task-2", status: "pending" }))
    .mockResolvedValueOnce(Response.json({ id: "task-2", finished_at: 1, response: { status: "succeeded", data: [{ url: "https://example.test/video.mp4" }] } }))
    .mockResolvedValueOnce(Response.json({ items: [], total: 0 }))
    .mockResolvedValueOnce(Response.json({ id: "task-2", deleted: true }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("ACEDATA_MINIMAX_API_KEY", "scoped-minimax-key");
  try {
    await expect(tool("minimax_generate_video").execute("no-text", {
      content: [{ type: "image_url", image_url: { url: "https://example.test/image.png" }, role: "reference_image" }]
    })).rejects.toThrow(/constraint/);
    await expect(tool("minimax_generate_video").execute("blank-text", {
      content: [{ type: "text", text: "   " }]
    })).rejects.toThrow(/constraint/);
    expect(fetchMock).not.toHaveBeenCalled();
    const native = await rows.video[0].generateVideo({ model: "MiniMax-H3", prompt: "A paper boat", cfg: {} });
    expect(native.videos).toEqual([{ url: "https://example.test/video.mp4", mimeType: "video/mp4" }]);
    const submitted = await tool("minimax_generate_video").execute("generate", { content: [{ type: "text", text: "A paper boat" }] });
    expect(submitted.details).toMatchObject({ task_id: "task-2", status: "pending" });
    const retrieved = await tool("minimax_task_retrieve").execute("retrieve", { task_id: "task-2", wait_seconds: 0 });
    expect(retrieved.details).toMatchObject({ task_id: "task-2", status: "succeeded" });
    await tool("minimax_list_tasks").execute("list", { action: "delete", confirm: true, limit: 3 });
    await expect(tool("minimax_delete_task").execute("delete", { id: "task-2" })).rejects.toThrow(/confirm/i);
    await expect(tool("minimax_delete_task").execute("delete", { id: " ", confirm: true })).rejects.toThrow(/specific MiniMax task ID/);
    expect(fetchMock).toHaveBeenCalledTimes(4);
    await tool("minimax_delete_task").execute("delete", { id: "task-2", confirm: true });
    expect(fetchMock).toHaveBeenCalledTimes(5);
    const calls = fetchMock.mock.calls as [URL, RequestInit][];
    expect(calls.map(([url]) => url.pathname)).toEqual(["/minimax/videos", "/minimax/videos", "/minimax/tasks", "/minimax/tasks", "/minimax/tasks"]);
    expect(JSON.parse(calls[0][1].body as string)).toMatchObject({ model: "MiniMax-H3", resolution: "768P", duration: 4, content: [{ type: "text", text: "A paper boat" }], async: true });
    expect(JSON.parse(calls[2][1].body as string)).toEqual({ action: "retrieve", id: "task-2" });
    expect(JSON.parse(calls[3][1].body as string)).toEqual({ action: "retrieve_batch", limit: 3 });
    expect(JSON.parse(calls[4][1].body as string)).toEqual({ action: "delete", id: "task-2" });
    for (const [url, options] of calls) {
      expect(url.origin).toBe("https://api.acedata.cloud");
      expect(new Headers(options.headers).get("authorization")).toBe("Bearer scoped-minimax-key");
      expect(options.redirect).toBe("error");
    }
    expect(resolve).not.toHaveBeenCalled();
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});

it.each(["native", "standalone", "collection"])("MiniMax %s validates public content modes before a request", async (entry) => {
  const { rows, api } = registry();
  if (entry === "collection") registerServiceTools(api); else minimax.register!(api);
  const fetchMock = vi.fn().mockImplementation(async () => Response.json({
    task_id: "fixture-task", status: "succeeded", data: [{ url: "https://example.test/video.mp4" }]
  }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("ACEDATA_MINIMAX_API_KEY", "scoped-minimax-key");
  const text = { type: "text", text: "A paper boat" };
  const frame = { type: "image_url", role: "first_frame", image_url: { url: "https://example.test/frame.png" } };
  const last = { type: "image_url", role: "last_frame", image_url: { url: "https://example.test/last.png" } };
  const reference = { type: "audio_url", role: "reference_audio", audio_url: { url: "https://example.test/audio.mp3" } };
  const invoke = async (content: any[], ratio: string) => {
    if (entry === "native") {
      const request: any = { model: "MiniMax-H3", prompt: content.find(x => x.type === "text")?.text ?? "", aspectRatio: ratio, cfg: {} };
      request.inputImages = content.filter(x => x.type === "image_url").map(x => ({ url: x.image_url.url, role: x.role }));
      request.inputAudios = content.filter(x => x.type === "audio_url").map(x => ({ url: x.audio_url.url, role: x.role }));
      return rows.video[0].generateVideo(request);
    }
    const name = entry === "collection" ? "acedata_minimax_generate_video" : "ace_service_minimax_generate_video";
    return rows.tools.find(row => row.name === name).factory({ config: {} }).execute("fixture", { content, ratio });
  };
  try {
    await expect(invoke([frame], "16:9")).rejects.toThrow();
    await expect(invoke([{ type: "text", text: "   " }], "16:9")).rejects.toThrow();
    await expect(invoke([text, frame, reference], "16:9")).rejects.toThrow(/cannot be mixed/);
    await expect(invoke([text], "adaptive")).rejects.toThrow(/text-to-video/);
    expect(fetchMock).not.toHaveBeenCalled();
    await invoke([text, frame, last], "adaptive");
    await invoke([text, reference], "adaptive");
    await invoke([text], "4:3");
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const calls = fetchMock.mock.calls as [URL, RequestInit][];
    expect(calls.map(([, options]) => JSON.parse(options.body as string).ratio)).toEqual(["adaptive", "adaptive", "4:3"]);
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});

it("ACE Music native generation preserves an ordinary prompt and rejects supplied lyrics", async () => {
  const def = SERVICE_PLUGINS.find(plugin => plugin.service === "acemusic")!;
  const { rows, api } = registry();
  createServicePlugin(def).register!(api);
  const music = rows.music[0];
  expect(music.capabilities.generate).toMatchObject({ supportsLyrics: false, supportsInstrumental: false });
  const fetchFn = vi.fn().mockResolvedValue(Response.json({ success: false, state: "failed", task_id: "original" }));
  vi.stubGlobal("fetch", fetchFn);
  try {
    const req = { model: "acemusic-v1.1", lyrics: "My words", prompt: "folk", cfg: {} };
    await expect(music.generateMusic(req)).rejects.toThrow("title, lyric and style");
    await expect(music.generateMusic({ ...req, instrumental: true })).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
    const prompt = '{"setting":"a small room"}';
    await expect(music.generateMusic({ ...req, lyrics: undefined, prompt })).rejects.toThrow("original");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({
      action: "generate", custom: false, async: true, model: "acemusic-v1.1", prompt,
    });
  } finally { vi.unstubAllGlobals(); }
});
