---
name: ace-minimax
description: Generate MiniMax H3 video through Ace Data Cloud and retrieve the original task.
---

# MiniMax H3 via Ace Data Cloud

Use the native video provider or an operator-enabled `ace_service_minimax_*` tool. Confirm the user's inputs, model and budget before a billable request. Use only authorized reference media; do not mix first/last frames with references or use an adaptive ratio for text-only video.

Save the returned task ID and query it with `ace_service_minimax_task_retrieve` or `ace_service_minimax_tasks_retrieve_batch`; do not resubmit after an uncertain timeout. Deletion requires explicit confirmation. Report success only when a terminal task contains usable media.

The Beta prompt-enhancement and video-regeneration APIs are not available through this plugin version. Configure the application key through the provider auth profile, SecretRef or `ACEDATA_MINIMAX_API_KEY`.
