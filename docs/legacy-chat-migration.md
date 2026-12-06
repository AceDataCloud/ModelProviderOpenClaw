# Legacy OpenClaw chat packages

New chat installations use the unified Ace Data Cloud provider. Install `clawhub:@acedatacloud/openclaw-provider`, then configure the Ace application key intended for the model. The six older plugin releases remain downloadable for rollback. The table maps their runtime IDs to the current model namespace.

| Legacy runtime | Unified model example | Check during migration |
| --- | --- | --- |
| `ace-openai` | `acedatacloud/gpt-4.1-mini` | OpenAI GPT reasoning effort and model-specific Responses or Chat Completions behavior. |
| `ace-claude` | `acedatacloud/claude-sonnet-4-6` | Reasoning effort and configured route, including tool history replay. |
| `ace-gemini` | `acedatacloud/gemini-4-neon` | Stream and multimodal inputs used by the workflow. |
| `ace-deepseek` | `acedatacloud/deepseek-v4-flash` | Context and output limits, thinking and tool calls. |
| `ace-glm` | `acedatacloud/glm-5.3` | Thinking behavior and tool calls. |
| `ace-kimi` | `acedatacloud/kimi-k3.1-pro` | Thinking behavior and tool result continuation. |

All 100 published legacy model IDs are in the unified provider release 2026.12.8. A public metadata comparison identified reasoning effort differences for 12 OpenAI and eight Claude models, and limits or compatibility differences for three DeepSeek models. Move existing workflows in a separate profile and confirm their required capabilities before switching the live configuration. Copy the intended key into the unified provider configuration and update model references and allowlists explicitly.

- [Unified provider](https://clawhub.ai/acedatacloud/plugins/openclaw-provider)
- [OpenClaw configuration and migration guide](cookbook.md#migrate-an-existing-chat-package)
- [Tagged historical releases](https://github.com/AceDataCloud/ModelProviderOpenClaw/releases)
