import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import aggregate from "../index.js";
import localization from "../src/service-plugins/localization.js";
import { serviceById } from "../src/services/catalog.js";
import { ServiceClient } from "../src/services/client.js";
import { toolSchema } from "../src/services/tools.js";

const service = serviceById("localization");
const action = "localization_translate";
const text = { content: "Hello {name}, %s files", format: "text", locale: "zh-CN", confirm: true };

describe("Localization contract", () => {
  it("uses one documented request and returns validated translated text", async () => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ locale: "zh-CN", data: { "/text": "你好 {name}，%s 个文件" }, api_key: "private" }));
    const result = await new ServiceClient("key", fetchFn).invoke(service, action, text);
    expect(result).toMatchObject({ status: "succeeded", data: { locale: "zh-CN", localized_content: "你好 {name}，%s 个文件" }, media_urls: [] });
    expect(JSON.stringify(result)).not.toContain("private");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, options] = fetchFn.mock.calls[0];
    expect(String(url)).toBe("https://api.acedata.cloud/localization/translate");
    expect(options.method).toBe("POST");
    expect(options.redirect).toBe("error");
    expect(new Headers(options.headers).get("authorization")).toBe("Bearer key");
    expect(JSON.parse(options.body)).toEqual({ input: { "/text": text.content }, locale: "zh-CN", extension: "json", model: "gpt-3.5" });
  });

  it("preserves JSON paths, structure, non-string values and an explicitly selected model", async () => {
    const input = { "a/b": "Hi {{ user }}", nested: ["%s files", 2, false, ""], untouched: null };
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ locale: "fr", data: { "/a~1b": "Salut {{ user }}", "/nested/0": "%s fichiers" } }));
    const result = await new ServiceClient("key", fetchFn).invoke(service, action, { content: input, format: "json", locale: "fr", model: "gpt-4", confirm: true });
    expect(result.data).toEqual({ locale: "fr", localized_content: { "a/b": "Salut {{ user }}", nested: ["%s fichiers", 2, false, ""], untouched: null } });
    expect(input["a/b"]).toBe("Hi {{ user }}");
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ input: { "/a~1b": "Hi {{ user }}", "/nested/0": "%s files" }, locale: "fr", extension: "json", model: "gpt-4" });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it.each([
    { ...text, confirm: false },
    { ...text, locale: "xx" },
    { ...text, model: "unlisted" },
    { ...text, content: " " },
    { ...text, content: "x".repeat(4097) },
    { ...text, content: "x".repeat(1024) },
    { ...text, content: "\ud800" },
    { ...text, format: "json", content: { value: Number.NaN } },
    { ...text, format: "json", content: { value: 7 } },
    { ...text, extra: true },
  ])("rejects invalid or unconfirmed input before a request", async input => {
    const fetchFn = vi.fn();
    await expect(new ServiceClient("key", fetchFn).invoke(service, action, input)).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it.each([
    { locale: "fr", data: { "/text": "Hello {name}, %s files" } },
    { locale: "zh-CN", data: {} },
    { locale: "zh-CN", data: { "/text": "你好 {other}，%s 个文件" } },
    { locale: "zh-CN", data: { "/text": "你好 {name}，%d 个文件" } },
    { locale: "zh-CN", data: { "/text": " " } },
    { locale: "zh-CN", success: false, data: { "/text": "你好 {name}，%s 个文件" } },
  ])("rejects incomplete or altered output without retrying", async response => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json(response));
    await expect(new ServiceClient("key", fetchFn).invoke(service, action, text)).rejects.toThrow();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("does not retry transport errors or rate limits", async () => {
    const fetchFn = vi.fn().mockRejectedValueOnce(new Error("timeout")).mockResolvedValueOnce(Response.json({ error: "private" }, { status: 429 }));
    const client = new ServiceClient("key", fetchFn);
    await expect(client.invoke(service, action, text)).rejects.toThrow("Inspect task/request history");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    await expect(client.invoke(service, action, text)).rejects.toThrow(/^Ace Data Cloud HTTP 429\.$/);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
});

it("keeps the independent optional tool separate from the published collection", async () => {
  const rows: Array<{ name: string; factory: (ctx: any) => any; optional: boolean }> = [];
  const api = new Proxy({ registerTool: (factory: any, options: any) => rows.push({ factory, ...options }) }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as unknown as OpenClawPluginApi;
  aggregate.register!(api);
  expect(rows.some(row => row.name === "acedata_localization_translate")).toBe(false);
  localization.register!(api);
  const tool = rows.find(row => row.name === "ace_service_localization_translate")!;
  const manifest = JSON.parse(readFileSync(new URL("../service-plugins/localization/openclaw.plugin.json", import.meta.url), "utf8"));
  expect(manifest.contracts.tools).toEqual([tool.name]);
  expect(manifest.toolMetadata[tool.name]).toEqual({ optional: true, replaySafe: false, sideEffecting: true });
  expect(tool.optional).toBe(true);
  expect(toolSchema(service.endpoints[action])).toMatchObject({ required: ["content", "format", "locale", "confirm"] });
  const fetchFn = vi.fn().mockImplementation(async () => Response.json({ locale: "zh-CN", data: { "/text": "你好 {name}，%s 个文件" } }));
  vi.stubGlobal("fetch", fetchFn);
  vi.stubEnv("ACEDATA_LOCALIZATION_API_KEY", "scoped-env-key");
  try {
    const result = await tool.factory({ config: {} }).execute("fixture", text);
    expect(result.details.data.localized_content).toBe("你好 {name}，%s 个文件");
    expect(new Headers(fetchFn.mock.calls[0][1].headers).get("authorization")).toBe("Bearer scoped-env-key");
    const config = { plugins: { entries: { "ace-localization": { config: { apiKey: "scoped-config-key" } } } } };
    await tool.factory({ config }).execute("configured", text);
    expect(new Headers(fetchFn.mock.calls[1][1].headers).get("authorization")).toBe("Bearer scoped-config-key");
    vi.stubEnv("ACEDATA_LOCALIZATION_API_KEY", "");
    vi.stubEnv("ACEDATA_API_KEY", "collection-key");
    await expect(tool.factory({ config: {} }).execute("missing", text)).rejects.toThrow("ACEDATA_LOCALIZATION_API_KEY");
    expect(fetchFn).toHaveBeenCalledTimes(2);
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});
