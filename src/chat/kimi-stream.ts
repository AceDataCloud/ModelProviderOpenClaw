import type { ProviderWrapStreamFnContext } from "openclaw/plugin-sdk/plugin-entry";
import { wrapAcedataStream } from "./runtime.js";

function bareId(id: string): string {
  return id.replace(/^(?:ace-kimi|acedatacloud)\//, "");
}

export function wrapKimiStream(ctx: ProviderWrapStreamFnContext): ProviderWrapStreamFnContext["streamFn"] {
  const wrapped = wrapAcedataStream({ ...ctx, modelId: bareId(ctx.modelId) });
  if (!wrapped) return undefined;
  return (model, context, options) => {
    const id = bareId(model.id);
    const onPayload = options?.onPayload;
    return wrapped({ ...model, id }, context, {
      ...options,
      onPayload: async (payload, requestModel) => {
        const next = (await onPayload?.(payload, requestModel)) ?? payload;
        if (!next || typeof next !== "object" || Array.isArray(next)) return next;
        const { thinking, reasoning_effort, ...rest } = next as Record<string, unknown>;
        if (id === "kimi-k2.6") {
          const value = ctx.thinkingLevel === undefined
            ? thinking
            : { type: ctx.thinkingLevel === "off" ? "disabled" : "enabled" };
          return { ...rest, ...(value === undefined ? {} : { thinking: value }) };
        }
        if (id === "kimi-k2.7-code") return rest;
        if (id === "kimi-k3" || id === "kimi-k3.1-pro") {
          return { ...rest, ...(reasoning_effort === undefined ? {} : { reasoning_effort }) };
        }
        return next;
      },
    });
  };
}
