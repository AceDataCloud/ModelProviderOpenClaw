import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi, ProviderWrapStreamFnContext } from "openclaw/plugin-sdk/plugin-entry";
import gemini, { applyGeminiConfig, buildGeminiProvider, resolveGeminiModel, wrapGeminiStream } from "../src/service-plugins/gemini.js";
import { GENERATED_CHAT_MODELS } from "../src/chat/generated-catalog.js";

// Snapshot of the public Gemini Chat Completions model enum, 2026-12-04.
const ids = [
  "gemini-4-carbon", "gemini-4-neon", "gemini-4-hydrogen", "gemini-4-argon",
  "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash",
  "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.1-pro-preview",
  "gemini-3-flash-preview", "gemini-2.5-pro", "gemini-2.5-flash", "gemini-2.5-flash-lite",
].sort();

describe("independent Gemini provider", () => {
  it("projects the public model enum into both the standalone and collection with route-specific controls", () => {
    const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-chat/gemini/openclaw.plugin.json", import.meta.url), "utf8"));
    const collection = JSON.parse(readFileSync(new URL("../openclaw.plugin.json", import.meta.url), "utf8"));
    const provider = buildGeminiProvider();
    expect(provider.models.map((model) => model.id).sort()).toEqual(ids);
    expect(manifest.modelCatalog.providers["ace-gemini"].models).toEqual(provider.models);
    expect(collection.modelCatalog.providers.acedatacloud.models.filter((model: any) => model.id.startsWith("gemini-"))).toEqual(provider.models);
    expect(provider).toMatchObject({ baseUrl: "https://api.acedata.cloud/gemini", api: "openai-completions", authHeader: true });
    expect(provider.models.every((model) => model.baseUrl === "https://api.acedata.cloud/gemini" && model.api === "openai-completions" && model.input.includes("image"))).toBe(true);
    for (const id of ["gemini-4-carbon", "gemini-4-hydrogen", "gemini-4-argon"]) {
      const model = provider.models.find((row) => row.id === id)!;
      expect(model).toMatchObject({ reasoning: true, contextWindow: 1048576, maxTokens: 65536, compat: { supportsTools: true, supportedReasoningEfforts: ["low", "medium", "high"] } });
      expect(model.compat?.supportedReasoningEfforts).not.toContain("xhigh");
    }
    expect(provider.models.find((model) => model.id === "gemini-4-carbon")?.cost).toEqual({ input: 1.47173145, output: 7.35865725, cacheRead: 0.073586625, cacheWrite: 0 });
    expect(provider.models.find((model) => model.id === "gemini-4-hydrogen")?.cost).toEqual({ input: 0.55189925, output: 2.759496425, cacheRead: 0.02759505, cacheWrite: 0 });
    expect(GENERATED_CHAT_MODELS.filter((model) => model.id.startsWith("gemini-")).map((model) => model.id).sort()).toEqual(ids);
  });

  it("registers only its own provider and credential identity without changing an existing default", async () => {
    const providers: any[] = [], catalogs: any[] = [], tools: any[] = [];
    const api = new Proxy({
      registerProvider: (value: any) => providers.push(value),
      registerModelCatalogProvider: (value: any) => catalogs.push(value),
      registerTool: (value: any) => tools.push(value),
    }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as unknown as OpenClawPluginApi;
    gemini.register!(api);
    expect(providers.map((provider) => provider.id)).toEqual(["ace-gemini"]);
    expect(catalogs.flatMap((catalog) => catalog.staticCatalog()).map((model: any) => model.model).sort()).toEqual(ids);
    expect(tools).toEqual([]);
    const resolveProviderApiKey = vi.fn().mockReturnValue({ apiKey: "gemini-key" });
    const result = await providers[0].catalog.run({ resolveProviderApiKey });
    expect(resolveProviderApiKey).toHaveBeenCalledWith("ace-gemini");
    expect(result.provider.apiKey).toBe("gemini-key");
    expect(await providers[0].catalog.run({ resolveProviderApiKey: () => ({}) })).toBeNull();
    expect(resolveGeminiModel({ modelId: "ace-gemini/gemini-4-carbon" } as any)).toMatchObject({ id: "gemini-4-carbon", provider: "ace-gemini", baseUrl: "https://api.acedata.cloud/gemini" });
    expect(resolveGeminiModel({ modelId: "ace-gemini/not-a-model" } as any)).toBeUndefined();
    const current = { agents: { defaults: { model: { primary: "other/model" }, models: { "other/model": { alias: "Existing" } } } } };
    expect(applyGeminiConfig(current).agents?.defaults?.model).toEqual({ primary: "other/model" });
    expect(applyGeminiConfig(current).agents?.defaults?.models?.["other/model"]).toEqual({ alias: "Existing" });
    expect(applyGeminiConfig({}).agents?.defaults?.model).toEqual({ primary: "ace-gemini/gemini-4-neon" });
    expect(providers[0].resolveThinkingProfile({ provider: "ace-gemini", modelId: "ace-gemini/gemini-4-hydrogen" })?.levels.map((level: any) => level.id)).toEqual(["low", "medium", "high"]);
    expect(providers[0].resolveThinkingProfile({ provider: "ace-gemini", modelId: "ace-gemini/gemini-2.5-flash-lite" })).toBeNull();
  });

  it("normalizes the standalone prefix before delegating the stream and retains the caller's payload hook", async () => {
    type Stream = NonNullable<ProviderWrapStreamFnContext["streamFn"]>;
    let capturedModel: Parameters<Stream>[0] | undefined;
    let capturedOptions: Parameters<Stream>[2];
    const stream: Stream = (model, _context, options) => { capturedModel = model; capturedOptions = options; return {} as ReturnType<Stream>; };
    const wrapped = wrapGeminiStream({ streamFn: stream, provider: "ace-gemini", modelId: "ace-gemini/gemini-4-neon" })!;
    const model = resolveGeminiModel({ modelId: "gemini-4-neon" } as any)!;
    const onPayload = vi.fn((payload) => payload);
    wrapped({ ...model, id: "ace-gemini/gemini-4-neon" }, { messages: [] }, { onPayload });
    expect(capturedModel?.id).toBe("gemini-4-neon");
    expect(capturedOptions!.onPayload).toBe(onPayload);
  });

  it("packages the reviewed Gemini product image instead of the collection icon", () => {
    const root = new URL("./fixtures/legacy-chat/gemini/assets/", import.meta.url);
    const icon = readFileSync(new URL("icon.png", root));
    const source = JSON.parse(readFileSync(new URL("product-icon-source.json", root), "utf8"));
    expect(createHash("sha256").update(icon).digest("hex")).toBe(source.sha256);
    expect(icon.equals(readFileSync(new URL("../assets/icon.png", import.meta.url)))).toBe(false);
  });
});
