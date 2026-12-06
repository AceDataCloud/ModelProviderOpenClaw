import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi, ProviderWrapStreamFnContext } from "openclaw/plugin-sdk/plugin-entry";
import kimi, { applyKimiConfig, buildKimiProvider, resolveKimiModel, wrapKimiStream } from "../src/service-plugins/kimi.js";
import { resolveAcedataThinkingProfile } from "../src/chat/runtime.js";

const ids = ["kimi-k2.6", "kimi-k2.7-code", "kimi-k3", "kimi-k3.1-pro"].sort();

describe("independent Kimi text provider", () => {
  it("publishes the four current API models with their own route and billing metadata", () => {
    const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-chat/kimi/openclaw.plugin.json", import.meta.url), "utf8"));
    const provider = buildKimiProvider();
    expect(provider.models.map((model) => model.id).sort()).toEqual(ids);
    expect(manifest.modelCatalog.providers["ace-kimi"].models).toEqual(provider.models);
    expect(provider).toMatchObject({ baseUrl: "https://api.acedata.cloud/kimi", api: "openai-completions", authHeader: true });
    expect(provider.models.every((model) => model.baseUrl === "https://api.acedata.cloud/kimi" && model.input.join(",") === "text,image")).toBe(true);
    expect(provider.models.find((model) => model.id === "kimi-k2.7-code")?.cost).toEqual({ input: 0.5460875, output: 2.2685425, cacheRead: 0.0924175, cacheWrite: 0 });
    expect(provider.models.find((model) => model.id === "kimi-k3.1-pro")?.cost).toEqual({ input: 3.675, output: 18.375, cacheRead: 0.3675, cacheWrite: 0 });
    expect(provider.models.find((model) => model.id === "kimi-k3.1-pro")).toMatchObject({ contextWindow: 1048576, maxTokens: 131072 });
  });

  it("registers only its provider, uses its own credential, and resolves known models", async () => {
    const providers: any[] = [], catalogs: any[] = [], tools: any[] = [];
    const api = new Proxy({
      registerProvider: (value: any) => providers.push(value),
      registerModelCatalogProvider: (value: any) => catalogs.push(value),
      registerTool: (value: any) => tools.push(value),
    }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as unknown as OpenClawPluginApi;
    kimi.register!(api);
    expect(providers.map((provider) => provider.id)).toEqual(["ace-kimi"]);
    expect(catalogs.flatMap((catalog) => catalog.staticCatalog()).map((model: any) => model.model).sort()).toEqual(ids);
    expect(tools).toEqual([]);
    const resolveProviderApiKey = vi.fn().mockReturnValue({ apiKey: "kimi-key" });
    const result = await providers[0].catalog.run({ resolveProviderApiKey });
    expect(resolveProviderApiKey).toHaveBeenCalledWith("ace-kimi");
    expect(result.provider.apiKey).toBe("kimi-key");
    expect(result.provider.models.map((model: any) => model.id).sort()).toEqual(ids);
    expect(await providers[0].catalog.run({ resolveProviderApiKey: () => ({}) })).toBeNull();
    expect(resolveKimiModel({ modelId: "ace-kimi/kimi-k3" } as any)).toMatchObject({ id: "kimi-k3", provider: "ace-kimi", baseUrl: "https://api.acedata.cloud/kimi" });
    expect(resolveKimiModel({ modelId: "ace-kimi/kimi-k2.5" } as any)).toBeUndefined();
  });

  it("preserves an existing default model on login", () => {
    const current = { agents: { defaults: { model: { primary: "other/model" }, models: { "other/model": { alias: "Existing" } } } } };
    expect(applyKimiConfig(current).agents?.defaults?.model).toEqual({ primary: "other/model" });
    expect(applyKimiConfig(current).agents?.defaults?.models?.["other/model"]).toEqual({ alias: "Existing" });
    expect(applyKimiConfig({}).agents?.defaults?.model).toEqual({ primary: "ace-kimi/kimi-k3.1-pro" });
  });

  it("keeps each model's thinking controls within the public API contract", async () => {
    type Stream = NonNullable<ProviderWrapStreamFnContext["streamFn"]>;
    let options: Parameters<Stream>[2];
    let passedId = "";
    const stream: Stream = (model, _context, value) => { passedId = model.id; options = value; return {} as ReturnType<Stream>; };
    const probe = async (id: string, thinkingLevel?: ProviderWrapStreamFnContext["thinkingLevel"]) => {
      const model = resolveKimiModel({ modelId: `ace-kimi/${id}` } as any)!;
      const wrapped = wrapKimiStream({ streamFn: stream, provider: "ace-kimi", modelId: `ace-kimi/${id}`, thinkingLevel })!;
      wrapped({ ...model, id: `ace-kimi/${id}` }, { messages: [] }, {
        onPayload: async (payload) => ({ ...(payload as object), preserved: true }),
      });
      expect(passedId).toBe(id);
      return options!.onPayload!({ thinking: { type: "enabled" }, reasoning_effort: "high", messages: [] }, model);
    };
    expect(await probe("kimi-k2.6", "off")).toEqual({ thinking: { type: "disabled" }, messages: [], preserved: true });
    expect(await probe("kimi-k2.6", "low")).toEqual({ thinking: { type: "enabled" }, messages: [], preserved: true });
    expect(await probe("kimi-k2.7-code", "high")).toEqual({ messages: [], preserved: true });
    for (const id of ["kimi-k3", "kimi-k3.1-pro"]) {
      expect(await probe(id, "high")).toEqual({ reasoning_effort: "high", messages: [], preserved: true });
      expect(resolveAcedataThinkingProfile({ provider: "ace-kimi", modelId: id })?.levels.map((level) => level.id)).toEqual(["low", "high", "max"]);
    }
  });
});
