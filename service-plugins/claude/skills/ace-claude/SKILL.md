---
name: ace-claude
description: Use Claude chat models through the separately configured Ace Data Cloud provider.
---

# Claude via Ace Data Cloud

Select a model under `ace-claude/` only when the user requests it. The Claude API is Beta and requests may consume Credits. Credentials belong in the host provider configuration or `ACEDATA_CLAUDE_API_KEY`, never in prompts. Prompts, images and tool messages are sent to Ace Data Cloud. Preserve a failed request's response and usage evidence before considering a retry; do not silently substitute models.
