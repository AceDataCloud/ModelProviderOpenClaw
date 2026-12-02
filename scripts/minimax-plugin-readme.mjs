export function renderMiniMaxDocs({ def, app, pricing, listing }) {
  const english = `# MiniMax H3 by Ace Data Cloud for OpenClaw

Generate MiniMax H3 video through Ace Data Cloud with the independent \`${def.id}\` video provider. Five optional tools cover generation, task listing, deletion and single or batch retrieval. This integration is maintained by Ace Data Cloud and is not an official MiniMax plugin; it does not replace your chat provider.

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw models auth login --provider ${def.id} --method api-key
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

Copy an application API key with MiniMax access from [Ace Data Cloud Applications](${app}). Use the provider prompt, \`${def.envVar}\`, or a SecretRef at \`plugins.entries.${def.id}.config.apiKey\`. Existing selected media models are not replaced.

The native video provider uses \`MiniMax-H3\` and accepts text plus supported image, video or audio references. Do not mix first/last frames with reference media; text-only video requires a non-adaptive aspect ratio. The optional \`ace_service_minimax_generate_video\` tool submits once; \`ace_service_minimax_task_retrieve\` and \`ace_service_minimax_tasks_retrieve_batch\` query existing IDs. Listing and deletion are separate tools; deletion requires explicit confirmation. The Beta prompt-enhancement and video-regeneration APIs are not exposed by this release.

Prompts and reference media are sent to \`api.acedata.cloud\`. Confirm the user's model and [current price](${pricing}) before a billable generation. Preserve the original task ID after a timeout and query it instead of submitting again. A pending task is not a completed video. Use only media you are authorized to process.

[ClawHub listing](${listing}) · [MiniMax API](https://platform.acedata.cloud/api/v1/services/minimax/?lang=en)
`;
  const chinese = `# MiniMax H3 by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 的独立 \`${def.id}\` 视频 Provider 生成 MiniMax H3 视频。五个可选工具支持生成、任务列表、删除及单项或批量查询。此集成由 Ace Data Cloud 维护，不是 MiniMax 官方插件，也不会替换当前聊天 Provider。

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw models auth login --provider ${def.id} --method api-key
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

在 [Ace Data Cloud 应用页](${app}) 复制有 MiniMax 权限的应用 Key，可使用 Provider 提示框、环境变量 \`${def.envVar}\`，或 \`plugins.entries.${def.id}.config.apiKey\` 的 SecretRef。现有已选择的媒体模型不会被替换。

原生视频入口使用 \`MiniMax-H3\`，支持文本及符合接口要求的图片、视频或音频参考。首尾帧不能与参考素材混用；纯文生视频须使用非 adaptive 比例。可选工具 \`ace_service_minimax_generate_video\` 只提交一次；用 \`ace_service_minimax_task_retrieve\` 或 \`ace_service_minimax_tasks_retrieve_batch\` 查询原任务。列表与删除为独立工具，删除需要明确确认。本版本尚未提供 Beta 的提示词增强和视频重生成接口。

提示词与参考素材会发往 \`api.acedata.cloud\`。生成可能消耗 Credits，提交前确认用户选择的模型和[当前价格](${pricing})。超时后保留并查询原任务 ID，不重复提交；等待中的任务不代表视频已完成。仅使用获授权处理的素材。

[ClawHub 条目](${listing}) · [MiniMax API](https://platform.acedata.cloud/api/v1/services/minimax/?lang=zh-CN)
`;
  const skill = `---
name: ${def.id}
description: Generate MiniMax H3 video through Ace Data Cloud and retrieve the original task.
---

# MiniMax H3 via Ace Data Cloud

Use the native video provider or an operator-enabled \`ace_service_minimax_*\` tool. Confirm the user's inputs, model and budget before a billable request. Use only authorized reference media; do not mix first/last frames with references or use an adaptive ratio for text-only video.

Save the returned task ID and query it with \`ace_service_minimax_task_retrieve\` or \`ace_service_minimax_tasks_retrieve_batch\`; do not resubmit after an uncertain timeout. Deletion requires explicit confirmation. Report success only when a terminal task contains usable media.

The Beta prompt-enhancement and video-regeneration APIs are not available through this plugin version. Configure the application key through the provider auth profile, SecretRef or \`${def.envVar}\`.
`;
  return { english, chinese, skill };
}
