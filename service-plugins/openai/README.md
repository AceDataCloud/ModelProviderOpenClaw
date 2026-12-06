# OpenAI Chat by Ace Data Cloud for OpenClaw

Use the OpenAI chat and Responses APIs through an independently installable Ace Data Cloud provider. This integration is maintained by Ace Data Cloud; it is not an OpenAI endorsement. Account or regional access restrictions may apply.

Before installing, verify that [ClawHub](https://clawhub.ai/acedatacloud/plugins/openai-openclaw) shows publisher **acedatacloud** and a published version:

```sh
openclaw plugins install clawhub:@acedatacloud/openai-openclaw@0.1.0
openclaw plugins inspect ace-openai --runtime --json
```

1. Sign in at [Ace Data Cloud Applications](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) and open an application with OpenAI access.
2. Copy its **API Key**, or choose **Manage Keys → Create**. Check **Allowed APIs**, expiration and usage limits. Use the raw key without a `Bearer ` prefix; a platform-management token is not an application API key.
3. Configure `ACEDATA_OPENAI_API_KEY` for the OpenClaw process, or use the provider's API-key login:

```sh
openclaw models auth login --provider ace-openai --method api-key
openclaw models list --provider ace-openai --all --json
```

The provider can coexist with the Ace collection and other providers. Login preserves an existing default model; to choose OpenAI, select `ace-openai/gpt-4.1-mini`. The catalog contains 42 text IDs: 36 token-priced public catalog entries and six documented free-tier aliases: `gpt-4`, `gpt-4.1`, `gpt-4.1-mini`, `gpt-4.1-nano`, `gpt-4o`, `gpt-4o-mini`, `gpt-5`, `gpt-5-mini`, `gpt-5-nano`, `gpt-5-pro`, `gpt-5.1`, `gpt-5.2`, `gpt-5.4`, `gpt-5.4-mini`, `gpt-5.4-nano`, `gpt-5.4-pro`, `gpt-5.5`, `gpt-5.5-pro`, `gpt-5.6-luna`, `gpt-5.6-sol`, `gpt-5.6-sol-fast`, `gpt-5.6-terra`, `gpt-6-astra`, `gpt-6-luna`, `gpt-6-sol`, `gpt-6.1-sol`, `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-5.5:free`, `gpt-5:free`, `gpt-4.1:free`, `gpt-4o:free`, `gpt-4o-mini:free`, `gpt-oss:free`, `o1`, `o1-mini`, `o1-pro`, `o3`, `o3-mini`, `o3-pro`, `o4-mini`.

The Responses protocol is used for `gpt-5-pro`, `gpt-5.4-pro`, `gpt-5.5-pro`, `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `o1-pro`, `o3-pro`; the other IDs use Chat Completions. The selected model is never replaced with another model. The six free aliases use conservative 32768-token context and 4096-token output client limits, text input and no tools; their account quotas and capabilities may differ. The Chat Completions schema does not list `reasoning_effort=none`, so this provider does not send it. Model-specific tool and reasoning behavior depends on the selected model and account.

Four catalog IDs with per-request image pricing (`gpt-4o-all`, `gpt-4o-image`, `gpt-5-all`, `gpt-5.1-all`) are not exposed as token-priced chat models here. GPT Image has its own independent plugin; these four IDs, embeddings, speech and realtime APIs require separate integration and validation.

Prompts, image inputs and tool messages are sent to `api.acedata.cloud`. Inference may consume Ace Credits; check [current prices and balance](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) before use. The host's USD token-cost metadata is an estimate based on the 40 Credits / $7 package, including documented context tiers where available. Your package, discount, cache behavior and usage can differ. Free aliases have zero API cost under the current rule but remain subject to availability and quotas. Installation or model listing is not proof of completed or billed inference.

Keep API keys out of prompts and screenshots. If a request fails, inspect the original response and usage history before retrying; the plugin does not add a separate retry or model fallback.

[ClawHub listing](https://clawhub.ai/acedatacloud/plugins/openai-openclaw) · [OpenAI API](https://platform.acedata.cloud/api/v1/services/openai/?lang=en) · [Source](https://github.com/AceDataCloud/ModelProviderOpenClaw)

## 中文指南

# OpenAI Chat by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 在 OpenClaw 中使用独立的 OpenAI Chat 和 Responses provider。本集成由 Ace Data Cloud 维护，不表示 OpenAI 官方背书；账户或地区可能有访问限制。

安装前在 [ClawHub](https://clawhub.ai/acedatacloud/plugins/openai-openclaw) 确认发布者为 **acedatacloud** 且已有公开版本：

```sh
openclaw plugins install clawhub:@acedatacloud/openai-openclaw@0.1.0
openclaw plugins inspect ace-openai --runtime --json
```

1. 登录 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)，打开具有 OpenAI 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 `Bearer ` 前缀的原始密钥，平台管理令牌不能替代应用密钥。
3. 将 `ACEDATA_OPENAI_API_KEY` 设置到 OpenClaw 进程环境，或使用该 provider 的 API Key 登录：

```sh
openclaw models auth login --provider ace-openai --method api-key
openclaw models list --provider ace-openai --all --json
```

独立 provider 可与 Ace 合集及其他 provider 共存。登录会保留已有默认模型；如需使用 OpenAI，可选择 `ace-openai/gpt-4.1-mini`。目录包含 42 个文本 ID：36 个公开目录的 token 计费型号和六个 API 已记录的免费别名：`gpt-4`, `gpt-4.1`, `gpt-4.1-mini`, `gpt-4.1-nano`, `gpt-4o`, `gpt-4o-mini`, `gpt-5`, `gpt-5-mini`, `gpt-5-nano`, `gpt-5-pro`, `gpt-5.1`, `gpt-5.2`, `gpt-5.4`, `gpt-5.4-mini`, `gpt-5.4-nano`, `gpt-5.4-pro`, `gpt-5.5`, `gpt-5.5-pro`, `gpt-5.6-luna`, `gpt-5.6-sol`, `gpt-5.6-sol-fast`, `gpt-5.6-terra`, `gpt-6-astra`, `gpt-6-luna`, `gpt-6-sol`, `gpt-6.1-sol`, `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `gpt-5.5:free`, `gpt-5:free`, `gpt-4.1:free`, `gpt-4o:free`, `gpt-4o-mini:free`, `gpt-oss:free`, `o1`, `o1-mini`, `o1-pro`, `o3`, `o3-mini`, `o3-pro`, `o4-mini`。

`gpt-5-pro`, `gpt-5.4-pro`, `gpt-5.5-pro`, `gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6.1-terra`, `o1-pro`, `o3-pro` 使用 Responses，其余使用 Chat Completions；不会替换所选型号。六个免费别名采用保守的 32768 token 上下文和 4096 token 输出客户端上限，仅声明文本输入、不启用工具；实际配额和能力以账户为准。Chat Completions 当前合同未列出 `reasoning_effort=none`，本插件不会发送该值。具体工具及思考行为取决于型号和账户。

公开目录中四个按请求计费的图片型号（`gpt-4o-all`、`gpt-4o-image`、`gpt-5-all`、`gpt-5.1-all`）不在此处作为 token 计费聊天模型展示。GPT Image 有独立插件；这四个 ID、Embeddings、语音及实时接口需单独接入和验证。

提示词、图片输入和工具消息会发送至 `api.acedata.cloud`。推理可能消耗 Ace Credits，使用前请核对[当前价格与余额](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。宿主的美元 token 成本按 40 Credits / 7 美元套餐估算，并在有合同依据时包含上下文分档；实际套餐、折扣、缓存行为和用量可能不同。免费别名按当前规则 API 成本为零，但仍受可用性和配额限制。安装或模型列表不能证明真实推理与扣费成功。

不要在提示词或截图中放入密钥。请求失败时先检查原始响应及用量记录再决定是否重试；插件不另加自动重试或模型替代。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/openai-openclaw) · [OpenAI API](https://platform.acedata.cloud/api/v1/services/openai/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
