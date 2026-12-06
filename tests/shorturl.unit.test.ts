import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/plugin-entry";
import { registerServiceTools } from "../src/services/tools.js";
import shorturl from "../src/service-plugins/shorturl.js";
import { serviceById } from "../src/services/catalog.js";
import { ServiceClient, prepare } from "../src/services/client.js";
import { toolSchema } from "../src/services/tools.js";

const service = serviceById("shorturl");
const operation = "shorturl_create";
const good = { content: "https://example.test/article?q=public", confirm: true };

describe("Short URL request contract", () => {
  it("creates one synchronous request with only the documented API field", () => {
    expect(prepare(service, operation, { ...good, content: `  ${good.content}  ` })).toMatchObject({
      method: "POST", path: "/shorturl", asynchronous: false, readOnly: false,
      body: { content: good.content },
    });
    expect(prepare(service, operation, good).body).toEqual({ content: good.content });
    expect(toolSchema(service.endpoints[operation])).toMatchObject({ required: ["content", "confirm"] });
  });

  it.each([
    { content: "https://example.test", confirm: false },
    { content: "https://example.test" },
    { content: "javascript:alert(1)", confirm: true },
    { content: "https://user:password@example.test", confirm: true },
    { content: "https://@example.test", confirm: true },
    { content: "https://example.test:0", confirm: true },
    { content: "https://example.test/bad link", confirm: true },
    { content: "https://example.test\\@other.test", confirm: true },
    { content: "https://example.test", confirm: true, slug: "custom" },
  ])("rejects unsafe, unconfirmed or unsupported input before writing", async input => {
    const fetchFn = vi.fn();
    await expect(new ServiceClient("test-key", fetchFn).invoke(service, operation, input)).rejects.toThrow();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("makes only one write and rejects missing or invalid short-link responses", async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(Response.json({ success: true, data: { url: "https://suro.id/test", api_key: "private" } }))
      .mockResolvedValueOnce(Response.json({ success: true, data: {} }))
      .mockResolvedValueOnce(Response.json({ success: true, data: { url: "javascript:bad" } }))
      .mockResolvedValueOnce(Response.json({ success: false }))
      .mockRejectedValueOnce(new Error("network timeout"))
      .mockResolvedValueOnce(Response.json({ error: "private upstream detail" }, { status: 429 }));
    const client = new ServiceClient("test-key", fetchFn);
    const result = await client.invoke(service, operation, good);
    expect(result).toMatchObject({ status: "succeeded", success: true, data: { url: "https://suro.id/test" }, media_urls: [] });
    expect(JSON.stringify(result)).not.toContain("private");
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(new Headers(fetchFn.mock.calls[0][1].headers).get("authorization")).toBe("Bearer test-key");
    expect(fetchFn.mock.calls[0][1].redirect).toBe("error");
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toEqual({ content: good.content });
    for (let count = 2; count <= 4; count++) {
      await expect(client.invoke(service, operation, good)).rejects.toThrow("Check request history before retrying");
      expect(fetchFn).toHaveBeenCalledTimes(count);
    }
    await expect(client.invoke(service, operation, good)).rejects.toThrow("Inspect task/request history");
    expect(fetchFn).toHaveBeenCalledTimes(5);
    await expect(client.invoke(service, operation, good)).rejects.toThrow(/^Ace Data Cloud HTTP 429\.$/);
    expect(fetchFn).toHaveBeenCalledTimes(6);
  });
});

it("keeps standalone and collection tools separate and uses the scoped key", async () => {
  const rows: Array<{ name: string; factory: (ctx: any) => any; optional: boolean }> = [];
  const resolve = vi.fn().mockResolvedValue({ apiKey: "collection-key" });
  const api = new Proxy({
    runtime: { modelAuth: { resolveApiKeyForProvider: resolve } },
    registerTool: (factory: any, options: any) => rows.push({ factory, ...options }),
  }, { get: (target, key) => (target as any)[key] ?? (() => {}) }) as unknown as OpenClawPluginApi;
  registerServiceTools(api);
  shorturl.register!(api);
  const dedicated = rows.find(row => row.name === "ace_service_shorturl_create")!;
  const collection = rows.find(row => row.name === "acedata_shorturl_create")!;
  expect(dedicated.optional && collection.optional).toBe(true);
  const manifest = JSON.parse(readFileSync(new URL("./fixtures/legacy-services/shorturl/openclaw.plugin.json", import.meta.url), "utf8"));
  expect(manifest.contracts.tools).toEqual([dedicated.name]);
  expect(manifest.toolMetadata[dedicated.name]).toEqual({ optional: true, replaySafe: false, sideEffecting: true });
  const fetchFn = vi.fn().mockImplementation(async () => Response.json({ success: true, data: { url: "https://suro.id/test" } }));
  vi.stubGlobal("fetch", fetchFn);
  vi.stubEnv("ACEDATA_SHORTURL_API_KEY", "scoped-env-key");
  try {
    const tool = dedicated.factory({ config: {} });
    await tool.execute("env", good);
    expect(new Headers(fetchFn.mock.calls[0][1].headers).get("authorization")).toBe("Bearer scoped-env-key");
    const config = { plugins: { entries: { "ace-shorturl": { config: { apiKey: "scoped-config-key" } } } } };
    await dedicated.factory({ config }).execute("config", good);
    expect(new Headers(fetchFn.mock.calls[1][1].headers).get("authorization")).toBe("Bearer scoped-config-key");
    await collection.factory({ config: {} }).execute("collection", good);
    expect(new Headers(fetchFn.mock.calls[2][1].headers).get("authorization")).toBe("Bearer collection-key");
    expect(resolve).toHaveBeenCalledTimes(1);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    for (const [url, options] of fetchFn.mock.calls) {
      expect(String(url)).toBe("https://api.acedata.cloud/shorturl");
      expect(JSON.parse(options.body)).toEqual({ content: good.content });
    }
    vi.stubEnv("ACEDATA_SHORTURL_API_KEY", "");
    vi.stubEnv("ACEDATA_API_KEY", "collection-env-key");
    await expect(dedicated.factory({ config: {} }).execute("missing", good)).rejects.toThrow("ACEDATA_SHORTURL_API_KEY");
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(resolve).toHaveBeenCalledTimes(1);
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});
