# Configure the Ace Data Cloud model provider

Install the LLM preview by its exact version in the OpenClaw instance you use. The stable combined release remains available for existing workflows. Inspect the installed plugin before selecting a model.

```sh
openclaw plugins install clawhub:@acedatacloud/openclaw-provider@2026.12.6-llm.1
openclaw onboard --auth-choice acedatacloud-api-key
openclaw plugins inspect acedatacloud --runtime --json
openclaw models list --provider acedatacloud --all
```

Onboarding accepts an Ace application key with access to your selected model. You can also set `ACEDATA_API_KEY` or `ACEDATACLOUD_API_KEY` in the OpenClaw process environment. The provider keeps an existing explicit model selection. A fresh configuration defaults to `acedatacloud/gpt-4.1-mini`.

```sh
openclaw models set acedatacloud/gpt-4.1-mini
openclaw infer model run --model acedatacloud/gpt-4.1-mini --prompt "Reply with OPENCLAW_OK" --local
```

The second command sends a billable model request. Model input, streaming, tool calling and reasoning settings depend on the selected model and protocol. A tool-capable model can request a tool allowed by your OpenClaw agent. The host executes it and sends the result back to the model. [Model catalog](model-catalog.md)

## Migrate an existing chat package

Keep the old package and its credentials available while testing. Configure the unified provider with an Ace key scoped to the same service. A legacy per-family key environment variable is read by its original package. Register the intended key explicitly with the unified provider, particularly when different families use different applications or billing limits.

| Existing provider | Unified model example | Migration check |
|---|---|---|
| `ace-gemini` | `acedatacloud/gemini-4-neon` | Exercise image input and a streamed tool call on a model that supports them. |
| `ace-glm` | `acedatacloud/glm-5.3` | Verify the model's supported effort settings and the off switch on toggle-only models. |
| `ace-kimi` | `acedatacloud/kimi-k3.1-pro` | Check model-specific thinking controls and continuation of tool results. |
| `ace-openai` | `acedatacloud/gpt-4.1-mini` | Compare the actual Chat Completions or Responses route, tool history and accepted effort. |
| `ace-claude` | `acedatacloud/claude-sonnet-4-6` | Compare Messages versus Chat Completions, authentication, replay and effort limits. |
| `ace-deepseek` | `acedatacloud/deepseek-v4-flash` | Compare context length, output limit, tool support and reasoning history for the chosen model. |

Keep the same bare model ID when moving a workflow. For example, change `ace-glm/glm-5.3` to `acedatacloud/glm-5.3`. Test in a separate profile first. Check the response, a tool call and its follow-up, and the usage record in the intended Ace application. Update explicit model references in agents, defaults and allowlists. Retire the old package after the workflows using it pass. To roll back, select the original provider/model and its original auth profile.

## Existing media or search workflows

The previously published combined release `2026.12.7` includes the `acedata_*` service tools. Pin that version while migrating any workflow that uses those tools, media provider IDs, or service credentials. The LLM-only build registers the chat provider and text catalog. Install the corresponding service plugin separately and verify its runtime ID, tool name, credentials and original-task lookup before upgrading. Face Transform still needs a standalone replacement. [Combined-release cookbook](https://github.com/AceDataCloud/ModelProviderOpenClaw/blob/v2026.12.7/docs/cookbook.md) · [Service packages](https://clawhub.ai/api/v1/packages/search?q=acedatacloud&family=code-plugin&limit=100)

A managed Ace OpenClaw instance can already have a model and instance credential configured by its creation wizard. Install this plugin in that instance only when you want to use its provider. Deployment duration and model usage are billed separately.
