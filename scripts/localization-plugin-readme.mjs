export function renderLocalizationDocs({ def, app, pricing, listing }) {
  const english = `# Localization by Ace Data Cloud for OpenClaw

Translate text or a JSON locale object with the optional \`ace_service_localization_translate\` tool. The Localization API is Beta. This independent code plugin is maintained by Ace Data Cloud, can coexist with the Ace collection and does not register a chat provider.

Before installing, verify that [ClawHub](${listing}) shows publisher **acedatacloud** and a published version:

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

1. Register or sign in at [Ace Data Cloud Applications](${app}) and open an application with Localization access.
2. Copy its **API Key**, or choose **Manage Keys → Create** to make a separate key. Check **Allowed APIs**, expiration and usage limits. Copy the raw key without a \`Bearer \` prefix; a platform-management token is not an application API key.
3. Set \`${def.envVar}\` in the OpenClaw process environment. If the Gateway reads \`~/.openclaw/.env\`, add it there, restart the Gateway and start a new session. Alternatively use the host's supported SecretRef at \`plugins.entries.${def.id}.config.apiKey\`. Do not put keys in prompts, screenshots or tool arguments.
4. Check [current pricing and balance](${pricing}). Translation can consume Ace Credits; the input content is sent to \`https://api.acedata.cloud/localization/translate\`.

![Find the application API Key or open Manage Keys](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)

Allow \`ace_service_localization_translate\` in your agent tool policy, preserving existing allowed tools. For a user's request, pass one text string or native JSON object/array, its format, a supported locale and confirmation:

\`\`\`json
{"content":{"greeting":"Hello {name}","items":["%s files",2]},"format":"json","locale":"zh-CN","confirm":true}
\`\`\`

The returned \`data.localized_content\` retains the JSON structure and non-string values. Text mode returns a string. Each request accepts at most 4096 UTF-8 bytes and each message plus path at most 1024 bytes. The plugin checks supported brace and printf placeholders; review the translation for meaning and any other placeholder syntax. Optional \`model\` is \`gpt-3.5\` (default) or \`gpt-4\`; the plugin does not change it or add a fallback.

Each invocation sends at most one translation request and never retries automatically. If a timeout or unexpected response makes the result uncertain, inspect request history before deciding whether to submit again. For HTTP 401 or 403, check the key and service access; for 429, check the rate limit. Do not send sensitive content unless the user has authorized it.

[ClawHub listing](${listing}) · [Localization API](https://platform.acedata.cloud/api/v1/services/localization/?lang=en) · [Source](https://github.com/AceDataCloud/ModelProviderOpenClaw)
`;
  const chinese = `# Localization by Ace Data Cloud · OpenClaw

通过可选工具 \`ace_service_localization_translate\` 翻译文本或 JSON 语言文件。Localization API 处于 Beta。独立代码插件由 Ace Data Cloud 维护，可与 Ace 合集共存，不注册聊天 Provider。

安装前在 [ClawHub](${listing}) 确认发布者为 **acedatacloud** 且已有公开版本：

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

1. 注册或登录 [Ace Data Cloud 应用页](${app})，打开具有 Localization 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 \`Bearer \` 前缀的原始密钥。平台管理令牌不能替代应用 API Key。
3. 将密钥设为 OpenClaw 进程的 \`${def.envVar}\`。如果 Gateway 读取 \`~/.openclaw/.env\`，可写入该文件、重启 Gateway 并开启新会话；也可在 \`plugins.entries.${def.id}.config.apiKey\` 使用宿主支持的 SecretRef。不要把密钥放进提示词、截图或工具参数。
4. 查看[当前价格和余额](${pricing})。翻译可能消耗 Ace Credits；输入内容会发至 \`https://api.acedata.cloud/localization/translate\`。

在 Agent 工具策略中允许 \`ace_service_localization_translate\`，保留已有允许的工具。用户要求翻译时，传入一段文本或原生 JSON 对象/数组、格式、目标语言和确认：

\`\`\`json
{"content":{"greeting":"Hello {name}","items":["%s files",2]},"format":"json","locale":"zh-CN","confirm":true}
\`\`\`

返回的 \`data.localized_content\` 保留 JSON 结构与非字符串值；文本模式返回字符串。单次输入最多 4096 个 UTF-8 字节，每段文本与路径合计最多 1024 字节。插件检查受支持的花括号和 printf 占位符；翻译语义和其他占位符语法仍需人工检查。可选 \`model\` 为 \`gpt-3.5\`（默认）或 \`gpt-4\`，插件不会替换模型或自动降级。

每次调用最多发送一次翻译请求，不自动重试。超时或返回异常时先检查请求历史，再决定是否重新提交。遇到 401 或 403 时检查密钥与服务权限；遇到 429 时检查频率限制。只有用户授权时才发送敏感内容。

[ClawHub 条目](${listing}) · [Localization API](https://platform.acedata.cloud/api/v1/services/localization/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
`;
  const skill = `---
name: ${def.id}
description: Translate a user's text or JSON locale content through the Ace Data Cloud Localization API.
---

# Localization via Ace Data Cloud

Use the enabled \`ace_service_localization_translate\` tool only for the user's request. Pass text or a native JSON object/array as \`content\`, choose \`format\` and a supported \`locale\`, and set \`confirm: true\`. Return \`data.localized_content\`. The API is Beta and translation can consume credits. Send content to \`api.acedata.cloud\` only when authorized; use \`${def.envVar}\` or the supported plugin SecretRef, never a tool argument for the key.

The tool checks supported brace and printf placeholders and preserves JSON structure and non-string values. Review meaning and other placeholder syntax. Each call sends at most one request; inspect request history before deciding whether to retry an uncertain result.
`;
  return { english, chinese, skill };
}
