---
name: ace-flux
description: Generate or edit FLUX images and create FLUX 3 videos through Ace Data Cloud; retrieve the original task ID.
---

# FLUX via Ace Data Cloud

Use the native image or video provider, or enable the corresponding `ace_service_flux_*` tool. Confirm the user's model, inputs and budget before submitting a billable request. The video model is `flux-3`; the image models are listed in the plugin README.

Save the returned `task_id`. Query the same ID with `ace_service_flux_task_retrieve` or multiple existing IDs with `ace_service_flux_tasks_retrieve_batch`. Report success only for a terminal task with usable media.

Prompts and reference media go to `api.acedata.cloud`. Configure the application key through the provider auth profile, SecretRef or `ACEDATA_FLUX_API_KEY`.
