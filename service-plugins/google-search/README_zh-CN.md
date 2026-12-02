# Google Search (SERP) by Ace Data Cloud · OpenClaw 接入指南

通过 Ace Data Cloud 搜索 Google 网页、图片、新闻、视频、地图和地点。插件提供 OpenClaw 原生搜索 Provider `ace-serp` 与可选工具 `ace_service_serp_google`，后者支持按图片尺寸筛选。

确认 [ClawHub 页面](https://clawhub.ai/acedatacloud/plugins/serp-openclaw) 的发布者为 **acedatacloud**，并安装 0.1.1 或更新版本。0.1.1 修复了使用环境变量密钥时可选工具无法发现的问题。

```sh
openclaw plugins install clawhub:@acedatacloud/serp-openclaw
openclaw plugins inspect ace-serp --runtime --json
```

在 [Ace Data Cloud 应用管理](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) 中复制一个允许调用 Google SERP 的应用 API Key。将它设为 OpenClaw 进程的环境变量 `ACEDATA_SERP_API_KEY`，或在 `plugins.entries.ace-serp.config.apiKey` 下引用 SecretRef。密钥请勿放入提示词或工具参数。

选择该搜索 Provider 后即可查询。

```sh
openclaw config set tools.web.search.provider ace-serp
openclaw infer web search --query "OpenClaw plugin documentation" --json
```

搜索词发送至 `https://api.acedata.cloud/serp/google`，每次查询可能消耗 Ace Credits。请查看[当前价格与余额](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)。如需由 Agent 直接设置搜索参数，请在工具策略中启用 `ace_service_serp_google`。搜索结果来自公开网页，应视为不可信内容。
