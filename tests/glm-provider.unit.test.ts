import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi, ProviderWrapStreamFnContext } from "openclaw/plugin-sdk/plugin-entry";
import glm, { applyGlmConfig, buildGlmProvider, resolveGlmModel } from "../src/service-plugins/glm.js";
import { GENERATED_CHAT_MODELS } from "../src/chat/generated-catalog.js";
import { resolveAcedataThinkingProfile, wrapAcedataStream } from "../src/chat/runtime.js";

const ids = ["glm-3-turbo", "glm-4.5", "glm-4.5v", "glm-4.6", "glm-4.7", "glm-5", "glm-5-turbo", "glm-5.1", "glm-5.2", "glm-5.3"].sort();

describe("independent GLM text provider", () => {
  it("publishes the complete reviewed GLM catalog with correct route, prices and image input", () => {
    const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-chat/glm/openclaw.plugin.json", import.meta.url), "utf8"));
    const provider = buildGlmProvider();
    expect(provider.models.map((model) => model.id).sort()).toEqual(ids);
    expect(manifest.modelCatalog.providers["ace-glm"].models).toEqual(provider.models);
    expect(provider).toMatchObject({ baseUrl: "https://api.acedata.cloud/glm", api: "openai-completions", authHeader: true });
    expect(provider.models.every((model) => model.baseUrl === "https://api.acedata.cloud/glm" && model.api === "openai-completions")).toBe(true);
    expect(provider.models.find((model) => model.id === "glm-4.5v")?.input).toEqual(["text", "image"]);
    expect(provider.models.find((model) => model.id === "glm-3-turbo")).toMatchObject({ reasoning: false, contextWindow: 128000, maxTokens: 4096 });
    expect(provider.models.find((model) => model.id === "glm-4.5")?.cost).toEqual({ input: 0.85855, output: 1.103725, cacheRead: 0, cacheWrite: 0 });
    expect(provider.models.find((model) => model.id === "glm-4.5v")?.cost).toEqual({ input: 0.85855, output: 0.827925, cacheRead: 0, cacheWrite: 0 });
    expect(provider.models.find((model) => model.id === "glm-3-turbo")?.cost).toEqual({ input: 0.429275, output: 0.1379, cacheRead: 0, cacheWrite: 0 });
    expect(GENERATED_CHAT_MODELS.filter((model) => model.id.startsWith("glm-")).map((model) => model.id).sort()).toEqual(ids);
  });

  it("registers only its provider, uses its own auth identity, and resolves known models", async () => {
    const providers: any[] = [], catalogs: any[] = [], tools: any[] = [];
    const api = new Proxy({
      registerProvider: (value: any) => providers.push(value),
      registerModelCatalogProvider: (value: any) => catalogs.push(value),
      registerTool: (value: any) => tools.push(value),
    }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as unknown as OpenClawPluginApi;
    glm.register!(api);
    expect(providers.map((provider) => provider.id)).toEqual(["ace-glm"]);
    expect(catalogs.flatMap((catalog) => catalog.staticCatalog()).map((model: any) => model.model).sort()).toEqual(ids);
    expect(tools).toEqual([]);
    const resolveProviderApiKey = vi.fn().mockReturnValue({ apiKey: "glm-key" });
    const result = await providers[0].catalog.run({ resolveProviderApiKey });
    expect(resolveProviderApiKey).toHaveBeenCalledWith("ace-glm");
    expect(result.provider.apiKey).toBe("glm-key");
    expect(result.provider.models.map((model: any) => model.id).sort()).toEqual(ids);
    expect(await providers[0].catalog.run({ resolveProviderApiKey: () => ({}) })).toBeNull();
    expect(resolveGlmModel({ modelId: "ace-glm/glm-5.3" } as any)).toMatchObject({ id: "glm-5.3", provider: "ace-glm", baseUrl: "https://api.acedata.cloud/glm" });
    expect(resolveGlmModel({ modelId: "ace-glm/other-model" } as any)).toBeUndefined();
  });

  it("does not replace an existing default model on login", () => {
    const current = { agents: { defaults: { model: { primary: "other/model" }, models: { "other/model": { alias: "Existing" } } } } };
    expect(applyGlmConfig(current).agents?.defaults?.model).toEqual({ primary: "other/model" });
    expect(applyGlmConfig(current).agents?.defaults?.models?.["other/model"]).toEqual({ alias: "Existing" });
    expect(applyGlmConfig({}).agents?.defaults?.model).toEqual({ primary: "ace-glm/glm-5.3" });
  });

  it("uses supported GLM thinking levels and strips unsupported effort for toggle-only models", async () => {
    expect(resolveAcedataThinkingProfile({ provider: "ace-glm", modelId: "ace-glm/glm-5.3" })?.levels.map((level) => level.id)).toEqual(["low", "high", "max"]);
    expect(resolveAcedataThinkingProfile({ provider: "ace-glm", modelId: "ace-glm/glm-3-turbo" })).toBeNull();
    type Stream = NonNullable<ProviderWrapStreamFnContext["streamFn"]>;
    let options: Parameters<Stream>[2];
    const stream: Stream = (_model, _context, value) => { options = value; return {} as ReturnType<Stream>; };
    const wrapped = wrapAcedataStream({ streamFn: stream, provider: "ace-glm", modelId: "ace-glm/glm-4.5" })!;
    const model = resolveGlmModel({ modelId: "glm-4.5" } as any)!;
    wrapped({ ...model, id: "ace-glm/glm-4.5" }, { messages: [] }, {});
    const payload = await options!.onPayload!({ thinking: { type: "enabled" }, reasoning_effort: "low" }, model);
    expect(payload).toEqual({ thinking: { type: "enabled" } });
    const off = wrapAcedataStream({ streamFn: stream, provider: "ace-glm", modelId: "ace-glm/glm-4.5", thinkingLevel: "off" })!;
    off(model, { messages: [] }, {});
    expect(await options!.onPayload!({ reasoning_effort: "low" }, model)).toEqual({ thinking: { type: "disabled" } });
  });
});
