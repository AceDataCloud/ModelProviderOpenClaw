export function renderQwenImageDocs({ def, app, pricing, listing }) {
  const english = `# Qwen Image by Ace Data Cloud for OpenClaw

Generate and edit images with \`qwen-image-3.0\` or \`qwen-image-3.0-pro\` through Ace Data Cloud. The native provider is \`${def.id}\`. It supports up to six outputs and three reference images per request.

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw models auth login --provider ${def.id} --method api-key
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

Copy an application API key with Qwen Image generation and task query access from [Ace Data Cloud Applications](${app}). Paste it into the provider's key prompt. For environment or SecretRef configuration, use \`${def.envVar}\` or \`plugins.entries.${def.id}.config.apiKey\`.

Use the native image provider or enable \`ace_service_qwen_image\` for generation and editing. Save the original \`task_id\`. Read it with \`ace_service_qwen_image_task_retrieve\` or query existing IDs with \`ace_service_qwen_image_tasks_retrieve_batch\`.

Prompts and reference images are sent to \`api.acedata.cloud\`. Generation and editing can spend Ace Credits. Check the user-approved model, output count and reference images against [current pricing](${pricing}) before submitting a request. Query the same task after a timeout.

[ClawHub listing](${listing}) · [Qwen Image API reference](https://docs.acedata.cloud/openapi/qwen-image.json)
`;
  const chinese = `# Qwen Image by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 的 \`qwen-image-3.0\` 和 \`qwen-image-3.0-pro\` 生成或编辑图像。原生图片 Provider 为 \`${def.id}\`，每次最多输出六张图片，最多接收三张参考图。

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw models auth login --provider ${def.id} --method api-key
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

在 [Ace Data Cloud 应用页](${app}) 复制有 Qwen Image 生成和任务查询权限的应用 Key，粘贴到本 Provider 提示框。环境变量为 \`${def.envVar}\`，SecretRef 配置字段为 \`plugins.entries.${def.id}.config.apiKey\`。

使用原生图片 Provider，或启用 \`ace_service_qwen_image\` 执行生成和编辑。保存原 \`task_id\`，用 \`ace_service_qwen_image_task_retrieve\` 查询单条任务，用 \`ace_service_qwen_image_tasks_retrieve_batch\` 查询已有的多个任务 ID。

提示词和参考图会发往 \`api.acedata.cloud\`。生成和编辑可能消耗 Ace Credits，提交前按用户授权选定模型、输出数量和参考图，并核对 [当前价格](${pricing})。超时后查询同一个任务 ID。

[ClawHub 条目](${listing}) · [Qwen Image API 文档](https://docs.acedata.cloud/openapi/qwen-image.json)
`;
  const skill = `---
name: ${def.id}
description: Generate or edit Qwen Image images through Ace Data Cloud and retrieve the original task ID.
---

# Qwen Image via Ace Data Cloud

Use the native image provider or operator-enabled \`ace_service_qwen_image\` for generation and editing. Confirm the user's model, output count, and budget before submitting a billable request. The supported models are \`qwen-image-3.0\` and \`qwen-image-3.0-pro\`. Each request allows up to six outputs and three reference images.

Save the returned \`task_id\` and check that same ID with \`ace_service_qwen_image_task_retrieve\` until terminal. Use \`ace_service_qwen_image_tasks_retrieve_batch\` for multiple existing IDs. Only report success for a terminal task with an image result.

Prompts and reference images go to \`api.acedata.cloud\`. Configure the application API key in the provider auth profile, SecretRef, or \`${def.envVar}\`.
`;
  return { english, chinese, skill };
}
