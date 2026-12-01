---
name: ace-qwen-image
description: Generate or edit Qwen Image images through Ace Data Cloud and retrieve the original task ID.
---

# Qwen Image via Ace Data Cloud

Use the native image provider or operator-enabled `ace_service_qwen_image` for generation and editing. Confirm the user's model, output count, and budget before submitting a billable request. The supported models are `qwen-image-3.0` and `qwen-image-3.0-pro`. Each request allows up to six outputs and three reference images.

Save the returned `task_id` and check that same ID with `ace_service_qwen_image_task_retrieve` until terminal. Use `ace_service_qwen_image_tasks_retrieve_batch` for multiple existing IDs. Only report success for a terminal task with an image result.

Prompts and reference images go to `api.acedata.cloud`. Configure the application API key in the provider auth profile, SecretRef, or `ACEDATA_QWEN_IMAGE_API_KEY`.
