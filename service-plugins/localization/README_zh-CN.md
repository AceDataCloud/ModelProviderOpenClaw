# Localization by Ace Data Cloud · OpenClaw

通过可选工具 `ace_service_localization_translate` 翻译文本或 JSON 语言文件。Localization API 处于 Beta。独立代码插件由 Ace Data Cloud 维护，可与 Ace 合集共存，不注册聊天 Provider。

安装前在 [ClawHub](https://clawhub.ai/acedatacloud/plugins/localization-openclaw) 确认发布者为 **acedatacloud** 且已有公开版本：

```sh
openclaw plugins install clawhub:@acedatacloud/localization-openclaw@0.1.0
openclaw plugins inspect ace-localization --runtime --json
```

1. 注册或登录 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)，打开具有 Localization 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 `Bearer ` 前缀的原始密钥。平台管理令牌不能替代应用 API Key。
3. 将密钥设为 OpenClaw 进程的 `ACEDATA_LOCALIZATION_API_KEY`。如果 Gateway 读取 `~/.openclaw/.env`，可写入该文件、重启 Gateway 并开启新会话；也可在 `plugins.entries.ace-localization.config.apiKey` 使用宿主支持的 SecretRef。不要把密钥放进提示词、截图或工具参数。
4. 查看[当前价格和余额](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。翻译可能消耗 Ace Credits；输入内容会发至 `https://api.acedata.cloud/localization/translate`。

在 Agent 工具策略中允许 `ace_service_localization_translate`，保留已有允许的工具。用户要求翻译时，传入一段文本或原生 JSON 对象/数组、格式、目标语言和确认：

```json
{"content":{"greeting":"Hello {name}","items":["%s files",2]},"format":"json","locale":"zh-CN","confirm":true}
```

返回的 `data.localized_content` 保留 JSON 结构与非字符串值；文本模式返回字符串。单次输入最多 4096 个 UTF-8 字节，每段文本与路径合计最多 1024 字节。插件检查受支持的花括号和 printf 占位符；翻译语义和其他占位符语法仍需人工检查。可选 `model` 为 `gpt-3.5`（默认）或 `gpt-4`，插件不会替换模型或自动降级。

每次调用最多发送一次翻译请求，不自动重试。超时或返回异常时先检查请求历史，再决定是否重新提交。遇到 401 或 403 时检查密钥与服务权限；遇到 429 时检查频率限制。只有用户授权时才发送敏感内容。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/localization-openclaw) · [Localization API](https://platform.acedata.cloud/api/v1/services/localization/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
