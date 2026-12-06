# Gemini by Ace Data Cloud · OpenClaw

通过 Ace Data Cloud 在 OpenClaw 中使用独立的 Gemini 聊天模型 provider。本集成由 Ace Data Cloud 维护，不表示 Google 官方背书；Gemini Chat Completions API 处于 Beta，中国大陆不可用。

安装前在 [ClawHub](https://clawhub.ai/acedatacloud/plugins/gemini-openclaw) 确认发布者为 **acedatacloud** 且已有公开版本：

```sh
openclaw plugins install clawhub:@acedatacloud/gemini-openclaw@0.1.0
openclaw plugins inspect ace-gemini --runtime --json
```

1. 注册或登录 [Ace Data Cloud 应用页](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)，打开具有 Gemini 权限的应用。
2. 复制 **API Key**，或选择 **Manage Keys → Create** 创建单独密钥。检查 **Allowed APIs**、有效期和使用限制；复制不带 `Bearer ` 前缀的原始密钥，平台管理令牌不能替代应用密钥。
3. 将 `ACEDATA_GEMINI_API_KEY` 设置到 OpenClaw 进程环境，或使用该 provider 的 API Key 登录：

```sh
openclaw models auth login --provider ace-gemini --method api-key
openclaw models list --provider ace-gemini --all --json
```

独立 provider 可与 Ace 合集及其他 provider 共存。登录会保留已有默认模型；如需使用 Gemini，可在 OpenClaw 中选择 `ace-gemini/gemini-4-neon`。

## 型号与接口范围

本版本按公开 Gemini Chat Completions 合同列出 15 个 Gemini 型号，通过应用密钥调用 `https://api.acedata.cloud/gemini/chat/completions`。支持文本、合同中的图片输入及函数工具，宿主和具体型号可能另有限制。不包含独立的 Generate Content、视频或 Interactions 接口。

| 型号 ID | 此客户端的输入 | 可选择的思考档位 |
| --- | --- | --- |
| `gemini-2.5-flash` | text, image | low, medium, high |
| `gemini-2.5-flash-lite` | text, image | not selectable |
| `gemini-2.5-pro` | text, image | low, medium, high |
| `gemini-3-flash-preview` | text, image | minimal, low, medium, high |
| `gemini-3.1-flash-lite` | text, image | minimal, low, medium, high |
| `gemini-3.1-pro-preview` | text, image | low, medium, high |
| `gemini-3.5-flash` | text, image | minimal, low, medium, high |
| `gemini-3.5-flash-lite` | text, image | not selectable |
| `gemini-3.6-flash` | text, image | minimal, low, medium, high |
| `gemini-3.7-flash` | text, image | low, medium, high |
| `gemini-3.8-flash` | text, image | low, medium, high |
| `gemini-4-neon` | text, image | low, medium, high |
| `gemini-4-carbon` | text, image | low, medium, high |
| `gemini-4-hydrogen` | text, image | low, medium, high |
| `gemini-4-argon` | text, image | low, medium, high |

两个不可选择思考档位的 Flash Lite 项在此客户端使用保守的 128,000 token 上下文和 8,192 token 输出预算；原生模型容量可能不同。聊天接口公开的档位为 `minimal`、`low`、`medium`、`high`，本插件只暴露接口和型号文档的交集，Hydrogen 原生的 `xhigh` 不在此聊天接口暴露。目录可见不代表真实推理成功。

提示词和支持的图片输入会发送至 `api.acedata.cloud`。推理可能消耗 Ace Credits，使用前请核对[当前价格与余额](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。宿主展示的美元成本是按 40 Credits / 7 美元套餐估算；实际套餐和折扣可能不同。不要在提示词或截图中放入密钥。请求失败时先检查原始响应及用量记录再决定是否重试；插件不另加自动重试或模型替代。

[ClawHub 条目](https://clawhub.ai/acedatacloud/plugins/gemini-openclaw) · [Gemini API](https://platform.acedata.cloud/api/v1/services/gemini/?lang=en) · [源码](https://github.com/AceDataCloud/ModelProviderOpenClaw)
