import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi, ProviderWrapStreamFnContext } from "openclaw/plugin-sdk/plugin-entry";
import deepseek, { applyDeepseekConfig, buildDeepseekProvider, resolveDeepseekModel, wrapDeepseekStream } from "../src/service-plugins/deepseek.js";

const ids = ["deepseek-flash", "deepseek-v4-pro", "deepseek-v3.2", "deepseek-v4.1-flash", "deepseek-v4.1-flash-1017", "deepseek-v4-flash"].sort();
const toolIds = ["deepseek-v4-flash", "deepseek-v4.1-flash", "deepseek-v4.1-flash-1017"].sort();

describe("independent DeepSeek text provider", () => {
  it("publishes the six current API IDs with conservative capabilities and exact billing metadata", () => {
    const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-chat/deepseek/openclaw.plugin.json", import.meta.url), "utf8"));
    const provider = buildDeepseekProvider();
    expect(provider.models.map((model) => model.id).sort()).toEqual(ids);
    expect(manifest.modelCatalog.providers["ace-deepseek"].models).toEqual(provider.models);
    expect(provider).toMatchObject({ baseUrl: "https://api.acedata.cloud/deepseek", api: "openai-completions", authHeader: true });
    expect(provider.models.every((model) => model.baseUrl === "https://api.acedata.cloud/deepseek" && model.input.join(",") === "text" && model.reasoning === false && model.contextWindow === 32768 && model.maxTokens === 4096)).toBe(true);
    expect(provider.models.filter((model) => model.compat?.supportsTools).map((model) => model.id).sort()).toEqual(toolIds);
    expect(provider.models.every((model) => model.compat?.supportsReasoningEffort === false && !model.compat?.supportedReasoningEfforts && !model.thinkingLevelMap)).toBe(true);
    expect(provider.models.find((model) => model.id === "deepseek-flash")?.cost).toEqual({ input: 0.1618904, output: 0.485671375, cacheRead: 0.005151125, cacheWrite: 0 });
    expect(provider.models.find((model) => model.id === "deepseek-v4-pro")?.cost).toEqual({ input: 0.485671375, output: 1.457014125, cacheRead: 0.016189075, cacheWrite: 0 });
  });

  it("registers only its provider, uses its own credential, and rejects legacy model IDs", async () => {
    const providers: any[] = [], catalogs: any[] = [], tools: any[] = [];
    const api = new Proxy({
      registerProvider: (value: any) => providers.push(value),
      registerModelCatalogProvider: (value: any) => catalogs.push(value),
      registerTool: (value: any) => tools.push(value),
    }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as unknown as OpenClawPluginApi;
    deepseek.register!(api);
    expect(providers.map((provider) => provider.id)).toEqual(["ace-deepseek"]);
    expect(catalogs.flatMap((catalog) => catalog.staticCatalog()).map((model: any) => model.model).sort()).toEqual(ids);
    expect(tools).toEqual([]);
    const resolveProviderApiKey = vi.fn().mockReturnValue({ apiKey: "deepseek-key" });
    const result = await providers[0].catalog.run({ resolveProviderApiKey });
    expect(resolveProviderApiKey).toHaveBeenCalledWith("ace-deepseek");
    expect(result.provider.apiKey).toBe("deepseek-key");
    expect(result.provider.models.map((model: any) => model.id).sort()).toEqual(ids);
    expect(await providers[0].catalog.run({ resolveProviderApiKey: () => ({}) })).toBeNull();
    expect(resolveDeepseekModel({ modelId: "ace-deepseek/deepseek-v3.2" } as any)).toMatchObject({ id: "deepseek-v3.2", provider: "ace-deepseek", baseUrl: "https://api.acedata.cloud/deepseek" });
    expect(resolveDeepseekModel({ modelId: "ace-deepseek/deepseek-r1" } as any)).toBeUndefined();
    const toolModel = resolveDeepseekModel({ modelId: "deepseek-v4-flash" } as any)!;
    expect(providers[0].normalizeResolvedModel({ modelId: toolModel.id, model: toolModel })).toMatchObject({ reasoning: true });
    expect(providers[0].resolveThinkingProfile({ modelId: toolModel.id })).toMatchObject({ levels: [{ id: "low", label: "automatic" }], defaultLevel: "low" });
    expect(providers[0].normalizeResolvedModel({ modelId: "deepseek-v3.2", model: resolveDeepseekModel({ modelId: "deepseek-v3.2" } as any) })).toBeUndefined();
  });

  it("preserves an existing default model on login", () => {
    const current = { agents: { defaults: { model: { primary: "other/model" }, models: { "other/model": { alias: "Existing" } } } } };
    expect(applyDeepseekConfig(current).agents?.defaults?.model).toEqual({ primary: "other/model" });
    expect(applyDeepseekConfig(current).agents?.defaults?.models?.["other/model"]).toEqual({ alias: "Existing" });
    expect(applyDeepseekConfig({}).agents?.defaults?.model).toEqual({ primary: "ace-deepseek/deepseek-v4-flash" });
  });

  it("does not send unverified model-specific thinking controls", async () => {
    type Stream = NonNullable<ProviderWrapStreamFnContext["streamFn"]>;
    let options: Parameters<Stream>[2];
    let passedId = "";
    const stream: Stream = (model, _context, value) => { passedId = model.id; options = value; return {} as ReturnType<Stream>; };
    for (const id of ids) {
      const model = resolveDeepseekModel({ modelId: `ace-deepseek/${id}` } as any)!;
      const wrapped = wrapDeepseekStream({ streamFn: stream, provider: "ace-deepseek", modelId: `ace-deepseek/${id}` })!;
      wrapped({ ...model, id: `ace-deepseek/${id}` }, { messages: [] }, {
        onPayload: async (payload) => ({ ...(payload as object), preserved: true }),
      });
      expect(passedId).toBe(id);
      expect(await options!.onPayload!({ thinking: { type: "enabled" }, reasoning_effort: "max", messages: [] }, model)).toEqual({ messages: [], preserved: true });
    }
  });
});
