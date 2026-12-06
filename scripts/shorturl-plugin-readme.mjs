export function renderShortUrlDocs({ def, app, pricing, listing }) {
  const english = `# Short URL by Ace Data Cloud for OpenClaw

Create a shareable short link for a user-supplied web URL. This independent code plugin registers one optional tool, \`ace_service_shorturl_create\`, and can coexist with the Ace collection. It does not register a chat provider.

Before installing, verify that [ClawHub](${listing}) shows the **acedatacloud** publisher and a published version:

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

1. Register or sign in at [Ace Data Cloud Applications](${app}). Open an application with Short URL access.
2. Copy its **API Key**, or choose **Manage Keys → Create** to make a separate key. Check **Allowed APIs**, expiration and usage limits; allow the Short URL API. Copy the raw key without a \`Bearer \` prefix. A platform-management token is not an application API key.
3. Set \`${def.envVar}\` in the OpenClaw process environment. For a Gateway that reads \`~/.openclaw/.env\`, add the key there, restart the Gateway and start a new session. Alternatively, use the host's supported SecretRef at \`plugins.entries.${def.id}.config.apiKey\`.
4. Check [current pricing and balance](${pricing}). The service-specific key is independent of the collection. Do not put it in prompts, tool arguments, shared screenshots or commits.

![Find the application API Key or open Manage Keys](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)

![Create a separately named API Key](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/create-api-key-en.png)

Allow \`ace_service_shorturl_create\` in the agent tool policy, preserving any existing allowed tools. For example, add its name to \`tools.alsoAllow\` in the OpenClaw configuration. When a user asks to shorten a public destination, call the tool with the URL and confirmation of that request, for example:

\`\`\`json
{"content":"https://example.org/article","confirm":true}
\`\`\`

The destination is sent to \`https://api.acedata.cloud/shorturl\`; the returned \`data.url\` is the short link. Send only links suitable for sharing: do not send credentials, private links or confidential query parameters. The API is synchronous; custom slugs and expiration are not exposed by this plugin. Each invocation makes at most one creation request and never retries automatically. If the result is uncertain, inspect request history before deciding whether to create another link. For HTTP 401 or 403, check the key and service access; for 429, check the rate limit before trying again.

[ClawHub listing](${listing}) · [Short URL API](https://platform.acedata.cloud/api/v1/services/shorturl/?lang=en) · [Source](https://github.com/AceDataCloud/ModelProviderOpenClaw)
`;
  const chinese = `# Short URL by Ace Data Cloud · OpenClaw

将用户提供的网页地址转换为便于分享的短链接。独立代码插件提供一个可选工具 \`ace_service_shorturl_create\`，可与 Ace 合集共存，不注册聊天 Provider。

安装前请在 [ClawHub](${listing}) 确认发布者为 **acedatacloud** 且已有公开版本：

\`\`\`sh
openclaw plugins install clawhub:${def.packageName}@${def.version}
openclaw plugins inspect ${def.id} --runtime --json
\`\`\`

1. 注册或登录 [Ace Data Cloud 应用页](${app})，打开具有 Short URL 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制，允许 Short URL API。复制不带 \`Bearer \` 前缀的原始密钥；平台管理令牌不能替代应用 API Key。
3. 将密钥设为 OpenClaw 进程的 \`${def.envVar}\`。如果 Gateway 读取 \`~/.openclaw/.env\`，可将密钥写入该文件、重启 Gateway 并开启新会话；也可在 \`plugins.entries.${def.id}.config.apiKey\` 使用宿主支持的 SecretRef。
4. 查看[当前价格和余额](${pricing})。该密钥独立于合集；不要放入提示词、工具参数、共享截图或提交记录。

![应用 API Key 和 Manage Keys 入口](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/get-api-key-en.png)

![创建独立 API Key](https://raw.githubusercontent.com/AceDataCloud/SunoDify/8d3d03570e73324220f111f7fe343da0792a8071/_assets/tutorial/create-api-key-en.png)

在 OpenClaw 配置的 \`tools.alsoAllow\` 中加入 \`ace_service_shorturl_create\`，保留已有允许的工具。用户要求缩短公开链接时，传入目标地址并确认本次请求，例如：

\`\`\`json
{"content":"https://example.org/article","confirm":true}
\`\`\`

目标地址会发至 \`https://api.acedata.cloud/shorturl\`，返回的 \`data.url\` 是短链接。只发送适合分享的链接，不要发送密钥、私有链接或含机密信息的查询参数。接口同步返回；插件不提供自定义后缀或有效期。每次调用最多发出一次创建请求，不会自动重试。结果不确定时先检查请求历史，再决定是否重新创建。遇到 401 或 403 时检查密钥与服务权限；遇到 429 时先检查频率限制。

[ClawHub 条目](${listing}) · [Short URL API](https://platform.acedata.cloud/api/v1/services/shorturl/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
`;
  const skill = `---
name: ${def.id}
description: Create one Short URL through Ace Data Cloud for a user-supplied public web address.
---

# Short URL via Ace Data Cloud

Use the enabled \`ace_service_shorturl_create\` tool only when the user requests a short link. Pass the supplied HTTP or HTTPS address as \`content\` and \`confirm: true\`; return the resulting \`data.url\`. Do not send private links, credentials or confidential query parameters. The destination goes to \`api.acedata.cloud\`. Use the separate service key in \`${def.envVar}\` or the supported plugin SecretRef; never put the key in tool arguments.

Creation is synchronous and each call writes once. If a call times out or its result is uncertain, inspect request history before deciding whether to submit again. Do not automatically retry.
`;
  return { english, chinese, skill };
}
