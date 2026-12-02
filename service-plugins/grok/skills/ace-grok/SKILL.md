---
name: ace-grok
description: Generate Grok videos or use Grok Chat Completions through Ace Data Cloud and retrieve the original video task ID.
---

# Grok via Ace Data Cloud

Use the native video provider or an operator-enabled `ace_service_grok_*` tool. Confirm the user's model, authorized inputs and budget before submitting a billable request. Chat Completions is an optional tool, not a native chat provider.

Save the returned `task_id`. Query the same ID with `ace_service_grok_task_retrieve` or multiple existing IDs with `ace_service_grok_tasks_retrieve_batch`. Report success only for a terminal task with usable media.

Prompts and reference media go to `api.acedata.cloud`. Configure the application key through the provider auth profile, SecretRef or `ACEDATA_GROK_API_KEY`.
