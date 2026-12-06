# Ace Data Cloud model provider for OpenClaw

One OpenClaw provider for OpenAI, Claude, Gemini, DeepSeek, Kimi, GLM and Grok chat models. It handles API key authentication, model selection, streaming and model tool calls through the selected model's Chat Completions, Responses or Messages endpoint. [Model catalog](docs/model-catalog.md) · [ClawHub listing](https://clawhub.ai/acedatacloud/plugins/openclaw-provider)

## Install the LLM preview and select a model

```sh
openclaw plugins install clawhub:@acedatacloud/openclaw-provider@2026.12.6-llm.1
openclaw onboard --auth-choice acedatacloud-api-key
openclaw models list --provider acedatacloud --all
openclaw models set acedatacloud/gpt-4.1-mini
```

Create an application key with access to your chosen model, then enter it at the onboarding prompt. You can also provide `ACEDATA_API_KEY` or `ACEDATACLOUD_API_KEY` in the OpenClaw environment. Check the model's supported capabilities and current price before your first call. [Get an application key](https://platform.acedata.cloud/console/applications?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen) · [Model pricing](https://platform.acedata.cloud/models?utm_source=opensource&utm_medium=referral&utm_campaign=evergreen)

![Copy an application API key or open Manage Keys](https://raw.githubusercontent.com/AceDataCloud/NanoBananaDify/2522b2f57210597af2db866445319334a1677a23/_assets/tutorial/get-api-key-en.png)

## Existing installations

The package name is `@acedatacloud/openclaw-provider`, and model references use `acedatacloud/<model-id>`. The unified catalog includes the model IDs of all six legacy family packages. Migrate each workflow with its own model, settings and credential scope. [Six-package migration guide](docs/cookbook.md#migrate-an-existing-chat-package)

The LLM-only build in this repository registers one chat provider. The earlier public combined version `2026.12.7` also provided media, speech, search and service tools. Users of those capabilities can pin that version while validating standalone replacements. [Existing media or search workflows](docs/cookbook.md#existing-media-or-search-workflows) · [GitHub releases](https://github.com/AceDataCloud/ModelProviderOpenClaw/releases)

## Development

Use Node 24.16+ and pnpm 9.15.4. The OpenClaw SDK is pinned as a development dependency.

```sh
pnpm install --frozen-lockfile
pnpm sync-catalog:check
pnpm sync-services:check
pnpm typecheck
pnpm test
pnpm build
pnpm pack
```

Develop and release the standalone Suno plugin in [AceDataCloud/Skills](https://github.com/AceDataCloud/Skills/tree/main/platforms/openclaw/suno). Its ClawHub package is `@acedatacloud/suno-openclaw` and its OpenClaw ID is `ace-suno`. [Suno listing](https://clawhub.ai/acedatacloud/plugins/suno-openclaw)

The remaining service packages under `service-plugins/` retain their original install identities during migration to Skills. The model provider archive includes its chat entry point, catalog and configuration guide. [Source and issues](https://github.com/AceDataCloud/ModelProviderOpenClaw) · [Ace Data Cloud Skills](https://github.com/AceDataCloud/Skills)
