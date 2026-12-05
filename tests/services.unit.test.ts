import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { SERVICES, serviceById } from "../src/services/catalog.js";
import { ServiceClient, cleanResult, normalize, prepare } from "../src/services/client.js";
import { IMAGE_OPERATIONS, VIDEO_OPERATIONS, mapImageRequest, mapVideoRequest, operationModels } from "../src/services/media.js";
import { toolSchema } from "../src/services/tools.js";

type Example = { service: string; name: string; tool: string; inputs: Record<string, unknown>; method?: string; path?: string; body?: Record<string, unknown>; query?: Record<string, unknown>; headers?: Record<string, string>; read_only?: boolean; error?: string; body_absent?: string[] };
const examples: Example[] = JSON.parse(readFileSync(new URL("./service-contract-examples.json", import.meta.url), "utf8"));
describe("service contracts and documented safety corrections", () => {
  for (const example of examples) it(`${example.service}: ${example.name}`, () => {
    const run = () => prepare(serviceById(example.service), example.tool, example.inputs);
    if (example.error) { expect(run).toThrow(); return; }
    const req = run();
    if (example.method) expect(req.method).toBe(example.method);
    if (example.path) expect(req.path).toBe(example.path);
    if (example.body) expect(req.body).toMatchObject(example.body);
    if (example.query) expect(req.query).toMatchObject(example.query);
    if (example.headers) expect(req.headers).toMatchObject(example.headers);
    if (example.read_only !== undefined) expect(req.readOnly).toBe(example.read_only);
    for (const key of example.body_absent ?? []) expect(req.body).not.toHaveProperty(key);
  });
  it("keeps 20 services, 119 named optional tools and native capability ownership discoverable", () => {
    const manifest = JSON.parse(readFileSync(new URL("../openclaw.plugin.json", import.meta.url), "utf8"));
    expect(SERVICES.filter(s => !s.standaloneOnly)).toHaveLength(20);
    const names = SERVICES.filter(s => !s.standaloneOnly).flatMap(s => Object.keys(s.endpoints).filter(k => !k.includes(":"))).map(n => `acedata_${n}`);
    expect(names).toHaveLength(119); expect(new Set(names).size).toBe(119);
    expect(manifest.contracts.tools).toEqual(names);
    for (const name of names) expect(manifest.toolMetadata[name].optional).toBe(true);
    expect(manifest.contracts.imageGenerationProviders).toHaveLength(6);
    expect(manifest.contracts.videoGenerationProviders).toHaveLength(9);
    for (const service of SERVICES) for (const endpoint of Object.values(service.endpoints)) expect(toolSchema(endpoint).type).toBe("object");
  });
});
describe("task settlement and transport", () => {
  it("does not confuse an accepted task or unfinished thumbnail with completion", () => {
    expect(normalize({ task_id: "owned" }, "", false, false).status).toBe("pending");
    expect(normalize({ id: "owned", finished_at: null, response: { data: [{ image_url: "https://example.org/preview.png" }] } }, "owned", true).status).toBe("pending");
    expect(normalize({ finished_at: "now", response: { success: true, data: [{ image_url: "https://example.org/final.png" }] } }, "owned", true).success).toBe(true);
    expect(() => normalize({ task_id: "owned", status: "failed" }, "", false, false)).toThrow("owned");
  });
  it("removes secrets and internal route data recursively", () => {
    expect(cleanResult({ request: { authorization: "secret" }, data: { upstream_model: "hidden", url: "https://example.org/image.png" } })).toEqual({ data: { url: "https://example.org/image.png" } });
  });
  it("does not retry a chargeable creation request on transport failure", async () => {
    const fetchFn = vi.fn().mockRejectedValue(new Error("private response"));
    await expect(new ServiceClient("test-key", fetchFn).invoke(serviceById("nano-banana"), "nano_banana_generate_image", { prompt: "test" })).rejects.toThrow("Inspect task/request history");
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
  it("uses the same task when polling and never leaks auth through a redirect", async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response(JSON.stringify({ id: "owned", finished_at: 1700000010, response: { data: [{ image_url: "https://example.org/result.png" }] } })));
    const result = await new ServiceClient("test-key", fetchFn).invoke(serviceById("nano-banana"), "nano_banana_task_retrieve", { task_id: "owned" });
    expect(result.success).toBe(true);
    expect(fetchFn.mock.calls[0][1].redirect).toBe("error");
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ action: "retrieve", id: "owned" });
  });
});
describe("native media request mapping", () => {
  for (const [id, [op]] of Object.entries(IMAGE_OPERATIONS)) it(`validates native ${id} generation without losing host options`, () => {
    const endpoint = serviceById(id).endpoints[op];
    const model = String(endpoint.defaults?.model ?? operationModels(endpoint)[0]);
    const request = mapImageRequest(id, { provider: `acedatacloud-${id}`, model, cfg: {}, prompt: "test", count: 1 });
    expect(prepare(serviceById(id), request.tool, request.params).path).toBe(endpoint.path);
  });
  for (const [id, op] of Object.entries(VIDEO_OPERATIONS)) it(`validates native ${id} text generation`, () => {
    const endpoint = serviceById(id).endpoints[op];
    const model = String(endpoint.defaults?.model ?? operationModels(endpoint).find(m => m.endsWith("-t2v")) ?? operationModels(endpoint)[0]);
    const request = mapVideoRequest(id, { provider: `acedatacloud-${id}`, model, cfg: {}, prompt: "test", ...(id === "midjourney" ? { inputImages: [{ url: "https://example.org/image.png" }] } : {}) });
    expect(prepare(serviceById(id), request.tool, request.params).path).toBe(endpoint.path);
  });
  it("rejects incompatible native modes without changing the selected model", () => {
    expect(() => mapVideoRequest("veo", { provider: "acedatacloud-veo", model: "veo31-fast-ingredients", cfg: {}, prompt: "test" })).toThrow("reference images");
    expect(() => mapVideoRequest("wan", { provider: "acedatacloud-wan", model: "wan2.6-i2v", cfg: {}, prompt: "test" })).toThrow("input image");
    expect(() => prepare(serviceById("veo"), "veo_generate_video", { prompt: "test", unsupported: true })).toThrow("Unsupported parameter");
  });
  it("keeps Wan 3 reference media and native boolean options", () => {
    const request = mapVideoRequest("wan", { provider: "acedatacloud-wan", model: "wan3.0-video", cfg: {}, prompt: "test", audio: false, inputImages: [{url:"https://example.org/ref.png",role:"reference_image"}], inputVideos:[{url:"https://example.org/ref.mp4"}] });
    const body = prepare(serviceById("wan"), request.tool, request.params).body;
    expect(body.audio).toBe(false);
    expect(body.media).toEqual([{type:"reference_image",url:"https://example.org/ref.png"},{type:"reference_video",url:"https://example.org/ref.mp4"}]);
  });
  it("keeps Nano Banana edit inputs and the exact selected model", () => {
    const req = mapImageRequest("nano-banana", { provider: "acedatacloud-nano-banana", model: "nano-banana-2.1", cfg: {}, prompt: "edit", inputImages: [{ buffer: Buffer.from("image"), mimeType: "image/png" }] });
    const prepared = prepare(serviceById("nano-banana"), req.tool, req.params);
    expect(prepared.body).toMatchObject({ action: "edit", model: "nano-banana-2.1", image_urls: ["data:image/png;base64,aW1hZ2U="] });
  });
  it("maps Seedance typed reference roles to the API content array", () => {
    const req = mapVideoRequest("seedance", { provider: "acedatacloud-seedance", model: "doubao-seedance-2-0-mini-260615", prompt: "animate", cfg: {}, inputImages: [{ url: "https://example.org/image.png", role: "first_frame" }] });
    expect(prepare(serviceById("seedance"), req.tool, req.params).body.content).toEqual([{ type: "text", text: "animate" }, { type: "image_url", role: "first_frame", image_url: { url: "https://example.org/image.png" } }]);
  });
});

describe("ACE Music contracts and task recovery", () => {
  it("uses the asset resource for paid imports, free reads and optional paired idea input", () => {
    const service = serviceById("acemusic");
    const id = "9a178886-cdec-42d2-b94d-3d25e461e904";
    expect(prepare(service,"acemusic_upload_asset",{type:"midi",url:"https://example.org/owned.mid"})).toMatchObject({path:"/acemusic/assets",readOnly:false,body:{action:"upload",async:true}});
    expect(prepare(service,"acemusic_get_asset",{id})).toMatchObject({path:"/acemusic/assets",readOnly:true,body:{action:"retrieve",id}});
    expect(prepare(service,"acemusic_list_assets",{page:2,type:"image"}).body).toEqual({action:"retrieve",page:2,type:"image"});
    expect(prepare(service,"acemusic_generate_music",{prompt:"A song",asset_id:id,asset_type:"video"}).body.asset_id).toBe(id);
    expect(() => prepare(service,"acemusic_generate_music",{prompt:"A song",asset_id:id})).toThrow();
  });

  const service = serviceById("acemusic");

  it("preserves required custom fields and rejects unsupported reference options before submission", () => {
    expect(prepare(service, "acemusic_generate_custom_music", {
      title: "Home", lyric: "Verse", style: "folk", model: "acemusic-v1",
    }).body).toEqual({ action: "generate", custom: true, async: true, title: "Home", lyric: "Verse", style: "folk", model: "acemusic-v1" });
    expect(() => prepare(service, "acemusic_generate_custom_music", { title: "Home", lyric: "Verse" })).toThrow();
    expect(() => prepare(service, "acemusic_generate_music", { prompt: "Home", instrumental: true })).toThrow();
    expect(() => prepare(service, "acemusic_upload_audio", { audio_url: "http://example.org/file" })).toThrow();
    expect(() => prepare(service, "acemusic_cover_audio", { model: "acemusic-v1", audio_id: "own", style: "folk", lyric: "verse" })).toThrow();
    expect(() => prepare(service, "acemusic_mashup_audio", { mashup_audio_ids: ["own", "own"], style: "folk", lyric: "verse" })).toThrow();
    expect(prepare(service, "acemusic_task_list", { page: 2, page_size: 10 }).body).toEqual({ action: "list", page: 2, page_size: 10 });
  });

  it("keeps in-progress results pending and returns only successful audio from a partially failed group", async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(Response.json({ task_id: "same", success: false, state: "submitting" }))
      .mockResolvedValueOnce(Response.json({ id: "same", state: "storing", response: { success: false, data: [{ audio_url: "https://cdn.example/preview" }] } }))
      .mockResolvedValueOnce(Response.json({ id: "same", state: "submission_unknown", response: { success: false } }))
      .mockResolvedValueOnce(Response.json({ id: "same", state: "partial_failed", response: { success: false, data: [
        { id: "one", state: "succeeded", audio_url: "https://cdn.example/one", image_url: "https://cdn.example/cover.png" },
        { id: "two", state: "failed", audio_url: "https://cdn.example/bad" },
      ] } }));
    const client = new ServiceClient("fixture", fetchFn);
    const started = await client.invoke(service, "acemusic_generate_music", { prompt: "folk" });
    expect(started).toMatchObject({ status: "pending", task_id: "same", media_urls: [] });
    const lookup = () => client.invoke(service, "acemusic_task_retrieve", { task_id: started.task_id });
    expect(await lookup()).toMatchObject({ status: "pending", media_urls: [] });
    expect(await lookup()).toMatchObject({ status: "pending", result: { state: "submission_unknown" } });
    expect(await lookup()).toMatchObject({ status: "partial", success: false, task_id: "same", media_urls: ["https://cdn.example/one"] });
    for (const [, options] of fetchFn.mock.calls.slice(1)) {
      expect(JSON.parse(options.body)).toEqual({ action: "retrieve", id: "same" });
    }
  });

  it("distinguishes a synchronous lyrics result from an accepted lyrics task", async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(Response.json({ task_id: "a", success: true, data: [{ title: "Home", text: "Verse" }] }))
      .mockResolvedValueOnce(Response.json({ task_id: "b", success: true }, { status: 202 }));
    const client = new ServiceClient("fixture", fetchFn);
    expect(await client.invoke(service, "acemusic_generate_lyrics", { prompt: "Home" })).toMatchObject({ status: "succeeded", data: [{ title: "Home", text: "Verse" }] });
    expect(await client.invoke(service, "acemusic_generate_lyrics", { prompt: "Home" })).toMatchObject({ status: "pending", task_id: "b" });
  });
});
