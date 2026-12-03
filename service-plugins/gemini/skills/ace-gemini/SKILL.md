---
name: ace-gemini
description: Use Gemini chat models through the separately configured Ace Data Cloud provider.
---

# Gemini via Ace Data Cloud

Select a model under `ace-gemini/` only when the user requests it. Gemini Chat Completions is Beta and unavailable in mainland China; requests may consume Credits. Credentials belong in the host provider configuration or `ACEDATA_GEMINI_API_KEY`, never in prompts. Prompts and supported image inputs are sent to Ace Data Cloud. This provider uses Chat Completions, not the native Generate Content API. Preserve a failed request's response and usage evidence before considering a retry; do not silently substitute models.
