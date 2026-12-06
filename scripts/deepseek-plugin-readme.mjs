export function renderDeepseekDocs({ def, app, pricing, listing }) {
  const english = `# DeepSeek by Ace Data Cloud for OpenClaw

Use the DeepSeek chat API through an independently installable Ace Data Cloud provider. This integration is maintained by Ace Data Cloud and is not an official DeepSeek endorsement. The API is Beta.

Before installing, verify that [ClawHub](${listing}) shows publisher **acedatacloud** and a published version:

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

1. Register or sign in at [Ace Data Cloud Applications](${app}) and open an application with DeepSeek access.
2. Copy its **API Key**, or choose **Manage Keys → Create**. Check **Allowed APIs**, expiration and usage limits. Use the raw key without a \`Bearer \` prefix; a platform-management token is not an application API key.
3. Configure \`${def.envVar}\` for the OpenClaw process, or use the provider's API-key login:

\`\`\`sh
openclaw models auth login --provider ${def.id} --method api-key
openclaw models list --provider ${def.id} --all --json
\`\`\`

The provider can coexist with the Ace collection and other providers. Login preserves an existing default model; to choose DeepSeek, select \`${def.id}/${def.model}\`. The catalog contains the six current public DeepSeek API IDs: \`deepseek-flash\`, \`deepseek-v4-pro\`, \`deepseek-v3.2\`, \`deepseek-v4.1-flash\`, \`deepseek-v4.1-flash-1017\` and \`deepseek-v4-flash\`.

This provider configures text input. Function tools are enabled for \`deepseek-v4-flash\`, \`deepseek-v4.1-flash\` and \`deepseek-v4.1-flash-1017\`; tool support for the other three IDs still needs verification. Image input and model-specific thinking controls are not advertised. The plugin uses conservative client limits of 32768 context tokens and 4096 output tokens; these are not a claim about the API's maximum limits.

![Find the application API Key or open Manage Keys](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)

Prompts and tool messages are sent to \`api.acedata.cloud\`. Inference may consume Ace Credits; check [current prices and balance](${pricing}) before use. The host's USD model-cost metadata is an estimate based on the 40 Credits / $7 package; your package and discounts can differ. A successful installation or model listing is not proof of completed or billed inference.

Keep API keys out of prompts and screenshots. If a request fails, inspect the original response and usage history before retrying; the plugin does not add a separate retry or model fallback.

[ClawHub listing](${listing}) · [DeepSeek API](https://platform.acedata.cloud/api/v1/services/deepseek/?lang=en) · [Source](https://github.com/AceDataCloud/ModelProviderOpenClaw)
`;
  const chinese = `# DeepSeek by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 在 OpenClaw 中使用独立的 DeepSeek 聊天 provider。本集成由 Ace Data Cloud 维护，不表示 DeepSeek 官方背书；API 处于 Beta。

安装前在 [ClawHub](${listing}) 确认发布者为 **acedatacloud** 且已有公开版本：

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

1. 注册或登录 [Ace Data Cloud 应用页](${app})，打开具有 DeepSeek 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 \`Bearer \` 前缀的原始密钥，平台管理令牌不能替代应用密钥。
3. 将 \`${def.envVar}\` 设置到 OpenClaw 进程环境，或使用该 provider 的 API Key 登录：

\`\`\`sh
openclaw models auth login --provider ${def.id} --method api-key
openclaw models list --provider ${def.id} --all --json
\`\`\`

独立 provider 可与 Ace 合集及其他 provider 共存。登录会保留已有默认模型；如需使用 DeepSeek，可在 OpenClaw 中选择 \`${def.id}/${def.model}\`。目录包含当前 DeepSeek API 的六个公开 ID：\`deepseek-flash\`、\`deepseek-v4-pro\`、\`deepseek-v3.2\`、\`deepseek-v4.1-flash\`、\`deepseek-v4.1-flash-1017\`、\`deepseek-v4-flash\`。

插件配置为文本输入。函数工具仅对 \`deepseek-v4-flash\`、\`deepseek-v4.1-flash\` 和 \`deepseek-v4.1-flash-1017\` 启用；其他三个 ID 的工具支持仍待验证。图片输入和型号级思考控制暂不声明。插件使用保守的 32768 token 上下文和 4096 token 输出客户端上限，不代表 API 的最大限制。

提示词与工具消息会发送至 \`api.acedata.cloud\`。推理可能消耗 Ace Credits，使用前请核对[当前价格与余额](${pricing})。宿主展示的美元成本是按 40 Credits / 7 美元套餐估算；实际套餐和折扣可能不同。安装或模型列表不能证明真实推理与扣费成功。

不要在提示词或截图中放入密钥。请求失败时先检查原始响应及用量记录再决定是否重试；插件不另加自动重试或模型替代。

[ClawHub 条目](${listing}) · [DeepSeek API](https://platform.acedata.cloud/api/v1/services/deepseek/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
`;
  const skill = `---
name: ${def.id}
description: Use DeepSeek chat models through the separately configured Ace Data Cloud provider.
---

# DeepSeek via Ace Data Cloud

Select a model under \`${def.id}/\` only when the user requests it. The DeepSeek API is Beta and requests may consume Credits. Credentials belong in the host provider configuration or \`${def.envVar}\`, never in prompts. Prompts and tool messages are sent to Ace Data Cloud. Preserve a failed request's response and usage evidence before considering a retry; do not silently substitute models.
`;
  return { english, chinese, skill };
}
