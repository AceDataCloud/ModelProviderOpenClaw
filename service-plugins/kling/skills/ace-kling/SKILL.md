---
name: ace-kling
description: Generate Kling videos or use Kling media tools through Ace Data Cloud and retrieve the original task ID.
---

# Kling via Ace Data Cloud

Use the native video provider or an operator-enabled `ace_service_kling_*` tool. Confirm the user's model, authorized inputs and budget before submitting a billable request. Use the specialized tools for motion control, lip sync and other operations beyond native text/image-to-video.

Save the returned `task_id`. Query the same ID with `ace_service_kling_task_retrieve` or multiple existing IDs with `ace_service_kling_tasks_retrieve_batch`. Report success only for a terminal task with usable media.

Prompts and reference media go to `api.acedata.cloud`. Configure the application key through the provider auth profile, SecretRef or `ACEDATA_KLING_API_KEY`.
