# Claude by Ace Data Cloud for OpenClaw

Use the Claude chat API through an independently installable Ace Data Cloud provider. This integration is maintained by Ace Data Cloud; it is not an Anthropic endorsement. The Claude API is Beta and account or regional access restrictions may apply.

Before installing, verify that [ClawHub](https://clawhub.ai/acedatacloud/plugins/claude-openclaw) shows publisher **acedatacloud** and a published version:

```sh
openclaw plugins install clawhub:@acedatacloud/claude-openclaw@0.1.0
openclaw plugins inspect ace-claude --runtime --json
``

1. Sign in at [Ace Data Cloud Applications](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) and open an application with Claude access.
2. Copy its **API Key**, or choose **Manage Keys → Create**. Check **Allowed APIs**, expiration and usage limits. Use the raw key without a `Bearer ` prefix; a platform-management token is not an application API key.
3. Configure `ACEDATA_CLAUDE_API_KEY` for the OpenClaw process, or use the provider's API-key login:

```sh
openclaw models auth login --provider ace-claude --method api-key
openclaw models list --provider ace-claude --all --json
``

The provider can coexist with the Ace collection and other providers. Login preserves an existing default model; to choose Claude, select `ace-claude/claude-sonnet-4-6`. The catalog contains 23 Claude model IDs: `claude-3-5-haiku-20241022`, `claude-3-5-sonnet-20240620`, `claude-3-5-sonnet-20241022`, `claude-3-7-sonnet-20250219`, `claude-3-haiku-20240307`, `claude-3-sonnet-20240229`, `claude-fable-5`, `claude-fable-5-1`, `claude-fable-5-2`, `claude-haiku-4-5-20251001`, `claude-opus-4-1-20250805`, `claude-opus-4-20250514`, `claude-opus-4-5-20251101`, `claude-opus-4-6`, `claude-opus-4-7`, `claude-opus-4-8`, `claude-opus-5`, `claude-opus-5-5`, `claude-sonnet-4-20250514`, `claude-sonnet-4-5-20250929`, `claude-sonnet-4-6`, `claude-sonnet-5`, `claude-sonnet-5-5`.

`claude-opus-5-5`, `claude-sonnet-5-5` and `claude-fable-5-2` use the Messages protocol; the other entries use Claude Chat Completions. The selected model is never replaced with another model. The API accepts tool definitions and streaming; model-specific behavior depends on the selected model and account. Chat Completions exposes reasoning levels at most `high`; unsupported `xhigh` and `max` requests are rejected. Messages reasoning levels differ by model; Fable 5.2 uses `high`.

Prompts, image inputs and tool messages are sent to `api.acedata.cloud`. Inference may consume Ace Credits; check [current prices and balance](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) before use. The host's USD model-cost metadata is an estimate based on the 40 Credits / $7 package and five-minute cache creation. Your package, discount, cache duration and usage can differ. A successful installation or model listing is not proof of completed or billed inference.

Keep API keys out of prompts and screenshots. If a request fails, inspect the original response and usage history before retrying; the plugin does not add a separate retry or model fallback.

[ClawHub listing](https://clawhub.ai/acedatacloud/plugins/claude-openclaw) · [Claude API](https://platform.acedata.cloud/api/v1/services/claude/?lang=en) · [Source](https://github.com/AceDataCloud/ModelProviderOpenClaw)

## 中文指南

# Claude by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 在 OpenClaw 中使用独立的 Claude 聊天 provider。本集成由 Ace Data Cloud 维护，不表示 Anthropic 官方背书；Claude API 处于 Beta，账户或地区可能有访问限制。

安装前在 [ClawHub](https://clawhub.ai/acedatacloud/plugins/claude-openclaw) 确认发布者为 **acedatacloud** 且已有公开版本：

```sh
openclaw plugins install clawhub:@acedatacloud/claude-openclaw@0.1.0
openclaw plugins inspect ace-claude --runtime --json
``

1. 登录 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)，打开具有 Claude 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 `Bearer ` 前缀的原始密钥，平台管理令牌不能替代应用密钥。
3. 将 `ACEDATA_CLAUDE_API_KEY` 设置到 OpenClaw 进程环境，或使用该 provider 的 API Key 登录：

```sh
openclaw models auth login --provider ace-claude --method api-key
openclaw models list --provider ace-claude --all --json
``

独立 provider 可与 Ace 合集及其他 provider 共存。登录会保留已有默认模型；如需使用 Claude，可选择 `ace-claude/claude-sonnet-4-6`。目录包含 23 个 Claude 型号 ID：`claude-3-5-haiku-20241022`, `claude-3-5-sonnet-20240620`, `claude-3-5-sonnet-20241022`, `claude-3-7-sonnet-20250219`, `claude-3-haiku-20240307`, `claude-3-sonnet-20240229`, `claude-fable-5`, `claude-fable-5-1`, `claude-fable-5-2`, `claude-haiku-4-5-20251001`, `claude-opus-4-1-20250805`, `claude-opus-4-20250514`, `claude-opus-4-5-20251101`, `claude-opus-4-6`, `claude-opus-4-7`, `claude-opus-4-8`, `claude-opus-5`, `claude-opus-5-5`, `claude-sonnet-4-20250514`, `claude-sonnet-4-5-20250929`, `claude-sonnet-4-6`, `claude-sonnet-5`, `claude-sonnet-5-5`。

`claude-opus-5-5`、`claude-sonnet-5-5`、`claude-fable-5-2` 使用 Messages 协议，其余型号使用 Claude Chat Completions；不会替换所选型号。API 接受工具定义和流式请求，具体行为取决于型号和账户。Chat Completions 的思考档位最高为 `high`，会拒绝不支持的 `xhigh` 和 `max`；Messages 的档位按型号区分，Fable 5.2 使用 `high`。

提示词、图片输入和工具消息会发送至 `api.acedata.cloud`。推理可能消耗 Ace Credits，使用前请核对[当前价格与余额](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。宿主展示的美元成本按 40 Credits / 7 美元套餐和五分钟缓存写入估算；实际套餐、折扣、缓存时长和用量可能不同。安装或模型列表不能证明真实推理与扣费成功。

不要在提示词或截图中放入密钥。请求失败时先检查原始响应及用量记录再决定是否重试；插件不另加自动重试或模型替代。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/claude-openclaw) · [Claude API](https://platform.acedata.cloud/api/v1/services/claude/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
