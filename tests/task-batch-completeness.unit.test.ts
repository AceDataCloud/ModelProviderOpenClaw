import { describe, expect, it, vi } from "vitest";
import { serviceById } from "../src/services/catalog.js";
import { ServiceClient } from "../src/services/client.js";

const first = "11111111-1111-4111-8111-111111111111";
const second = "22222222-2222-4222-8222-222222222222";
const done = (id: string) => ({ id, finished_at: "2026-12-05T00:00:00Z", response: { success: true, data: [{ url: "https://example.test/result.png" }] } });
const pending = (id: string) => ({ id, finished_at: null, response: null });
const operations = [
  ["suno", "suno_tasks_retrieve_batch"],
  ["nano-banana", "nano_banana_tasks_retrieve_batch"],
  ["seedream", "seedream_tasks_retrieve_batch"],
  ["gpt-image", "gpt_image_tasks_retrieve_batch"],
] as const;

describe("batch task completeness", () => {
  it.each(operations)("%s rejects a missing requested task and an empty response", async (service, operation) => {
    for (const data of [[done(first)], []]) {
      const fetchFn = vi.fn().mockResolvedValue(Response.json({ data }));
      await expect(new ServiceClient("fixture-key", fetchFn).invoke(serviceById(service), operation, { ids: [first, second] })).rejects.toThrow("omitted requested task");
      expect(fetchFn).toHaveBeenCalledTimes(1);
    }
  });

  it.each(operations)("%s retains complete out-of-order and pending results", async (service, operation) => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ data: [pending(second), done(first)] }));
    const result = await new ServiceClient("fixture-key", fetchFn).invoke(serviceById(service), operation, { ids: [first, second] });
    expect(result).toMatchObject({ status: "pending", success: false, data: [{ task_id: second, status: "pending" }, { task_id: first, status: "succeeded" }] });
    expect(JSON.parse(fetchFn.mock.calls[0][1].body)).toMatchObject({ action: "retrieve_batch", ids: [first, second] });
  });

  it("rejects duplicate IDs before making a request", async () => {
    const fetchFn = vi.fn();
    await expect(new ServiceClient("fixture-key", fetchFn).invoke(serviceById("suno"), "suno_tasks_retrieve_batch", { ids: [first, first] })).rejects.toThrow("Duplicate task IDs");
    expect(fetchFn).not.toHaveBeenCalled();
    await expect(new ServiceClient("fixture-key", fetchFn).invoke(serviceById("suno"), "suno_tasks_retrieve_batch", { ids: ["  "] })).rejects.toThrow("nonempty");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("compares UUIDs case-insensitively without conflating other identifiers", async () => {
    const uuid = "abcdef01-2222-4222-8222-222222222222";
    const fetchFn = vi.fn().mockResolvedValueOnce(Response.json({ data: [done(uuid.toUpperCase())] })).mockResolvedValueOnce(Response.json({ data: [done("CaseSensitive")] }));
    const client = new ServiceClient("fixture-key", fetchFn);
    expect((await client.invoke(serviceById("nano-banana"), "nano_banana_tasks_retrieve_batch", { ids: [uuid] })).success).toBe(true);
    await expect(client.invoke(serviceById("nano-banana"), "nano_banana_tasks_retrieve_batch", { ids: ["casesensitive"] })).rejects.toThrow("omitted requested task");
  });

  it("recognizes the task_id response alias", async () => {
    const fetchFn = vi.fn().mockResolvedValue(Response.json({ data: [{ ...done(first), id: undefined, task_id: first }] }));
    const result = await new ServiceClient("fixture-key", fetchFn).invoke(serviceById("seedream"), "seedream_tasks_retrieve_batch", { ids: [first] });
    expect(result).toMatchObject({ status: "succeeded", data: [{ task_id: first }] });
  });

  it("rejects unexpected batch records and mismatched single-task responses", async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(Response.json({ data: [done(first), done(second)] }))
      .mockResolvedValueOnce(Response.json(done(second)));
    const client = new ServiceClient("fixture-key", fetchFn);
    await expect(client.invoke(serviceById("suno"), "suno_tasks_retrieve_batch", { ids: [first] })).rejects.toThrow("unexpected task ID");
    await expect(client.invoke(serviceById("suno"), "suno_task_retrieve", { task_id: first })).rejects.toThrow("does not match the requested ID");
  });

  it("rejects a mismatched trace response while accepting matching UUIDs with different case", async () => {
    const uuid = "abcdef01-2222-4222-8222-222222222222";
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(Response.json({ ...done(first), trace_id: "trace-b" }))
      .mockResolvedValueOnce(Response.json(done(uuid.toUpperCase())));
    const client = new ServiceClient("fixture-key", fetchFn);
    await expect(client.invoke(serviceById("gpt-image"), "gpt_image_task_retrieve", { trace_id: "trace-a" })).rejects.toThrow("does not match the requested trace ID");
    expect((await client.invoke(serviceById("suno"), "suno_task_retrieve", { task_id: uuid })).success).toBe(true);
  });

  it("keeps filtered and list-style batch requests working", async () => {
    const fetchFn = vi.fn().mockImplementation(async () => Response.json({ data: [] }));
    const client = new ServiceClient("fixture-key", fetchFn);
    const result = await client.invoke(serviceById("gpt-image"), "gpt_image_tasks_retrieve_batch", { limit: 3 });
    expect(result).toMatchObject({ status: "succeeded", success: true, data: [] });
    const page = await client.invoke(serviceById("gpt-image"), "gpt_image_tasks_retrieve_batch", { ids: [first, second], limit: 1 });
    expect(page).toMatchObject({ status: "succeeded", success: true, data: [] });
  });

  it("checks explicit trace-ID batches against returned trace IDs", async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(Response.json({ data: [{ ...done(first), trace_id: "trace-a" }] })).mockResolvedValueOnce(Response.json({ data: [] }));
    const client = new ServiceClient("fixture-key", fetchFn);
    const result = await client.invoke(serviceById("gpt-image"), "gpt_image_tasks_retrieve_batch", { trace_ids: ["trace-a"] });
    expect(result.success).toBe(true);
    await expect(client.invoke(serviceById("gpt-image"), "gpt_image_tasks_retrieve_batch", { trace_ids: ["trace-a"] })).rejects.toThrow("omitted requested task");
  });
});
