import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import maestro, { applyMaestroConfig, mapMaestroVideoRequest, normalizeMaestroTask, prepareMaestroVideo, retrieveMaestro, submitMaestro } from "../src/service-plugins/maestro.js";
import { ServiceClient } from "../src/services/client.js";

const id = "61c4bd05-272e-4ef2-9ec7-986f9c2e774b";
const output = "https://cdn.example.com/video.mp4?signature=a%2Bb";
const success = { id, trace_id: "trace-fixture", status: "succeeded", finished_at: 100, progress: { percent: 100, activity: "private detail" }, response: { success: true, data: { variants: [{ output_url: output, image_url: "https://cdn.example.com/preview.png" }] } } };
const pending = { id, status: "producing", finished_at: null, response: { success: true, data: { variants: [{ output_url: output }] } } };
const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json" } });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("Maestro standalone contract", () => {
  it("maps the host selection to the public API without inventing a model parameter", () => {
    const request = mapMaestroVideoRequest({ model: "maestro", prompt: "A brief", cfg: {}, durationSeconds: 5, aspectRatio: "16:9", inputImages: [{ url: "https://cdn.example.com/picture.png" }], providerOptions: { lang: "en", scenario: "avatar", action: "edit", ref_task_id: id } } as any);
    expect(request).toEqual({ prompt: "A brief", duration: 5, aspect: "16:9", langs: ["en"], file_urls: ["https://cdn.example.com/picture.png"], action: "edit", ref_task_id: id, scenario: "avatar" });
    const prepared = prepareMaestroVideo(request);
    expect(prepared.path).toBe("/maestro/videos");
    expect(prepared.body).toEqual(request);
    expect(prepared.body).not.toHaveProperty("model");
    expect(JSON.stringify(prepared.endpoint.schema)).not.toContain("Fish `reference_id`");
    expect(() => prepareMaestroVideo({ prompt: " ", action: "generate" })).toThrow(/brief/);
    expect(() => prepareMaestroVideo({ prompt: "x", action: "edit" })).toThrow(/ref_task_id/);
    expect(() => prepareMaestroVideo({ prompt: "x", duration: 301 })).toThrow();
    expect(() => prepareMaestroVideo({ prompt: "x", langs: ["en", "zh-cn"] })).toThrow();
    expect(() => prepareMaestroVideo({ prompt: "x", scenario: "captions", file_urls: ["https://cdn.example.com/a.png"] })).toThrow(/video/);
    expect(() => prepareMaestroVideo({ prompt: "x", file_urls: ["http://example.com/a.mp4"] })).toThrow(/HTTPS/);
    expect(() => mapMaestroVideoRequest({ model: "maestro", prompt: "x", cfg: {}, inputImages: [{ buffer: Buffer.from("x") }] } as any)).toThrow(/HTTPS URLs/);
  });

  it("requires matching identity, terminal status, success, finished time and actual video output", () => {
    expect(normalizeMaestroTask(pending, id)).toMatchObject({ status: "pending", success: false, task_id: id, media_urls: [] });
    expect(normalizeMaestroTask(success, id)).toMatchObject({ status: "succeeded", success: true, task_id: id, media_urls: [output], progress: { percent: 100 } });
    expect(JSON.stringify(normalizeMaestroTask(success, id))).not.toContain("private detail");
    expect(normalizeMaestroTask({ ...success, response: { success: true, data: { variants: [{ image_url: "https://cdn.example.com/a.png" }] } } }, id).status).toBe("unresolved");
    expect(normalizeMaestroTask({ ...success, finished_at: null }, id).status).toBe("unresolved");
    expect(normalizeMaestroTask({ ...success, response: { success: false, data: success.response.data } }, id).status).toBe("unresolved");
    expect(normalizeMaestroTask({ ...success, status: "failed" }, id)).toMatchObject({ status: "failed", media_urls: [] });
    expect(normalizeMaestroTask({ ...success, status: "dead" }, id).status).toBe("failed");
    expect(normalizeMaestroTask({ ...success, status: "unexpected" }, id).status).toBe("unresolved");
    expect(() => normalizeMaestroTask({ ...success, id: "different" }, id)).toThrow(/different task ID/);
    expect(() => normalizeMaestroTask({ ...success, id: undefined }, id)).toThrow(/original Maestro task ID/);
  });

  it("submits once and retrieves only the original task with a scoped Bearer key", async () => {
    const fetchFn = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const path = new URL(String(url)).pathname;
      expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer fixture-key");
      if (path === "/maestro/videos") {
        expect(JSON.parse(String(init?.body))).toEqual({ prompt: "A brief", duration: 5 });
        return json({ success: true, task_id: id, trace_id: "trace-fixture" }, 201);
      }
      expect(path).toBe("/maestro/tasks");
      expect(JSON.parse(String(init?.body))).toEqual({ id, action: "retrieve" });
      return json(success);
    });
    const client = new ServiceClient("fixture-key", fetchFn as typeof fetch);
    const created = await submitMaestro(client, { prompt: "A brief", duration: 5 });
    expect(created).toMatchObject({ status: "pending", task_id: id, media_urls: [] });
    const retrieved = await retrieveMaestro(client, created.task_id);
    expect(retrieved).toMatchObject({ status: "succeeded", task_id: id, media_urls: [output] });
    expect(fetchFn).toHaveBeenCalledTimes(2);
    await expect(submitMaestro(new ServiceClient("fixture", vi.fn().mockResolvedValue(json({ success: true }, 201)) as typeof fetch), { prompt: "x" })).rejects.toThrow(/request history before retrying/);
  });

  it("preserves existing defaults and registers exactly its native provider and three optional tools", async () => {
    const existing = { agents: { defaults: { mediaModels: { video: { primary: "other/video" } } } } };
    expect(applyMaestroConfig(existing)).toEqual(existing);
    expect(applyMaestroConfig({}).agents?.defaults?.mediaModels?.video).toEqual({ primary: "ace-maestro/maestro" });
    const providers: any[] = [], videos: any[] = [], tools: any[] = [], catalogs: any[] = [];
    const api = { registerProvider: (x: any) => providers.push(x), registerVideoGenerationProvider: (x: any) => videos.push(x), registerModelCatalogProvider: (x: any) => catalogs.push(x), registerTool: (factory: any, meta: any) => tools.push({ factory, meta }), runtime: { modelAuth: { resolveApiKeyForProvider: vi.fn() } } } as unknown as OpenClawPluginApi;
    maestro.register!(api);
    expect(providers.map((x) => x.id)).toEqual(["ace-maestro"]);
    expect(videos.map((x) => x.id)).toEqual(["ace-maestro"]);
    expect(tools.map((x) => x.meta.name).sort()).toEqual(["ace_service_maestro_task_list", "ace_service_maestro_task_retrieve", "ace_service_maestro_video"]);
    const manifest = JSON.parse(readFileSync(new URL("../service-plugins/maestro/openclaw.plugin.json", import.meta.url), "utf8"));
    expect(manifest.contracts.videoGenerationProviders).toEqual(["ace-maestro"]);
    expect(manifest.contracts.tools.sort()).toEqual(tools.map((x) => x.meta.name).sort());
    expect(manifest.toolMetadata.ace_service_maestro_video.authProviders).toEqual(["ace-maestro"]);
    expect(manifest.toolMetadata.ace_service_maestro_task_retrieve.replaySafe).toBe(true);
    expect(catalogs[0].staticCatalog().map((x: any) => x.model)).toEqual(["maestro"]);
    vi.stubEnv("ACEDATA_MAESTRO_API_KEY", "fixture-key");
    const mocked = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const path = new URL(String(url)).pathname;
      if (path === "/maestro/videos") return json({ success: true, task_id: id }, 201);
      expect(JSON.parse(String(init?.body))).toEqual({ id, action: "retrieve" });
      return json(success);
    });
    vi.stubGlobal("fetch", mocked);
    const result = await videos[0].generateVideo({ model: "maestro", prompt: "A brief", cfg: {}, durationSeconds: 5 });
    expect(result.videos).toEqual([{ url: output, mimeType: "video/mp4" }]);
    expect(result.metadata.taskId).toBe(id);
    expect(mocked).toHaveBeenCalledTimes(2);
  });

  it("lists only sanitized task results with the documented history action", async () => {
    const tools: any[] = [];
    const api = { registerProvider: vi.fn(), registerVideoGenerationProvider: vi.fn(), registerModelCatalogProvider: vi.fn(), registerTool: (factory: any, meta: any) => tools.push({ factory, meta }), runtime: { modelAuth: { resolveApiKeyForProvider: vi.fn() } } } as unknown as OpenClawPluginApi;
    maestro.register!(api);
    vi.stubEnv("ACEDATA_MAESTRO_API_KEY", "fixture-key");
    const mocked = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      expect(JSON.parse(String(init?.body))).toEqual({ action: "retrieve_batch", limit: 2 });
      return json({ count: 1, items: [{ ...success, request: { prompt: "private prompt" }, user_id: "private user", agent: { details: "private" } }] });
    });
    vi.stubGlobal("fetch", mocked);
    const list = tools.find((x) => x.meta.name === "ace_service_maestro_task_list").factory({ config: {} });
    const result = await list.execute("fixture", { limit: 2 });
    expect(result.details).toMatchObject({ count: 1, items: [{ task_id: id, status: "succeeded", media_urls: [output] }] });
    expect(JSON.stringify(result)).not.toContain("private prompt");
    expect(JSON.stringify(result)).not.toContain("private user");
    expect(mocked).toHaveBeenCalledTimes(1);
  });
});
