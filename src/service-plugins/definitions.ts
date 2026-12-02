export const SERVICE_PLUGINS = [
  { service: "suno", label: "Suno", id: "ace-suno", packageName: "@acedatacloud/suno-openclaw", envVar: "ACEDATA_SUNO_API_KEY", kind: "music", model: "chirp-v6", action: "suno_generate_audios", searchTerms: ["suno", "music", "lyrics"] },
  { service: "seedance", label: "Seedance", id: "ace-seedance", packageName: "@acedatacloud/seedance-openclaw", envVar: "ACEDATA_SEEDANCE_API_KEY", kind: "video", model: "doubao-seedance-2-0-mini-260615", action: "seedance_generate_video", searchTerms: ["seedance", "video", "text-to-video"] },
  { service: "happyhorse", label: "HappyHorse", id: "ace-happyhorse", packageName: "@acedatacloud/happyhorse-openclaw", envVar: "ACEDATA_HAPPYHORSE_API_KEY", kind: "video", model: "happyhorse-1.0-t2v", action: "happyhorse_generate_video", searchTerms: ["happyhorse", "happy horse", "video"] },
  { service: "gpt-image", label: "GPT Image", id: "ace-gpt-image", packageName: "@acedatacloud/gpt-image-openclaw", envVar: "ACEDATA_GPT_IMAGE_API_KEY", kind: "image", model: "gpt-image-2", action: "gpt_image_generate_image", searchTerms: ["gpt image", "gpt-image", "image editing"] },
  { service: "nano-banana", label: "Nano Banana", id: "ace-nano-banana", packageName: "@acedatacloud/nano-banana-openclaw", envVar: "ACEDATA_NANO_BANANA_API_KEY", kind: "image", model: "nano-banana-2-lite", action: "nano_banana_generate_image", searchTerms: ["nano banana", "nano-banana", "image editing"] },
  { service: "acemusic", label: "ACE Music", id: "ace-acemusic", packageName: "@acedatacloud/acemusic-openclaw", envVar: "ACEDATA_ACEMUSIC_API_KEY", kind: "music", model: "acemusic-v1.1", action: "acemusic_generate_music", searchTerms: ["ace music", "acemusic", "music", "lyrics"] },
  { service: "veo", version: "0.1.0", label: "Veo", id: "ace-veo", packageName: "@acedatacloud/veo-openclaw", envVar: "ACEDATA_VEO_API_KEY", kind: "video", model: "veo31-fast", action: "veo_generate_video", searchTerms: ["veo", "video", "image-to-video"] },
  { service: "midjourney", version: "0.1.0", label: "Midjourney", id: "ace-midjourney", packageName: "@acedatacloud/midjourney-openclaw", envVar: "ACEDATA_MIDJOURNEY_API_KEY", kind: "image", model: "midjourney", action: "midjourney_imagine", searchTerms: ["midjourney", "image", "image-to-video"] },
  { service: "google-search", version: "0.1.1", label: "Google Search (SERP)", id: "ace-serp", packageName: "@acedatacloud/serp-openclaw", envVar: "ACEDATA_SERP_API_KEY", kind: "search", action: "serp_google", searchTerms: ["google search", "serp", "web search"] },
  { service: "seedream", version: "0.1.0", label: "Seedream", id: "ace-seedream", packageName: "@acedatacloud/seedream-openclaw", envVar: "ACEDATA_SEEDREAM_API_KEY", kind: "image", model: "doubao-seedream-5-0-lite-260128", action: "seedream_generate_image", searchTerms: ["seedream", "image", "image editing"] },
  { service: "qwen-image", version: "0.1.0", label: "Qwen Image", id: "ace-qwen-image", packageName: "@acedatacloud/qwen-image-openclaw", envVar: "ACEDATA_QWEN_IMAGE_API_KEY", kind: "image", model: "qwen-image-3.0", action: "qwen_image", searchTerms: ["qwen image", "qwen image 3", "image", "image editing"] },
  { service: "flux", version: "0.1.0", label: "FLUX", id: "ace-flux", packageName: "@acedatacloud/flux-openclaw", envVar: "ACEDATA_FLUX_API_KEY", kind: "image", model: "flux-dev", action: "flux_generate_image", searchTerms: ["flux", "flux image", "flux 3 video", "image editing"] },
  { service: "grok", version: "0.1.0", label: "Grok", id: "ace-grok", packageName: "@acedatacloud/grok-openclaw", envVar: "ACEDATA_GROK_API_KEY", kind: "video", model: "grok-imagine-video-1.5-fast:reverse", action: "grok_generate_video", searchTerms: ["grok", "grok video", "grok imagine", "image-to-video"] },
  { service: "minimax", version: "0.1.1", label: "MiniMax H3", id: "ace-minimax", packageName: "@acedatacloud/minimax-openclaw", envVar: "ACEDATA_MINIMAX_API_KEY", kind: "video", model: "MiniMax-H3", action: "minimax_generate_video", searchTerms: ["minimax", "minimax h3", "video", "image-to-video"] },
  { service: "fish-audio", version: "0.1.0", label: "Fish Audio", id: "ace-fish-audio", packageName: "@acedatacloud/fish-audio-openclaw", envVar: "ACEDATA_FISH_AUDIO_API_KEY", kind: "speech", model: "s2-pro", action: "fish_generate_audio", searchTerms: ["fish audio", "fish tts", "text to speech", "voice"] },
  { service: "kling", version: "0.1.0", label: "Kling", id: "ace-kling", packageName: "@acedatacloud/kling-openclaw", envVar: "ACEDATA_KLING_API_KEY", kind: "video", model: "kling-v3-turbo", action: "kling_generate_video", searchTerms: ["kling", "kling video", "image-to-video", "motion control"] },
  { service: "wan", version: "0.1.0", label: "Wan", id: "ace-wan", packageName: "@acedatacloud/wan-openclaw", envVar: "ACEDATA_WAN_API_KEY", kind: "video", model: "wan3.0-video", action: "wan_generate_video", searchTerms: ["wan video", "wan 3.0", "video"] },
  { service: "tripo", version: "0.1.1", label: "Tripo 3D", id: "ace-tripo", packageName: "@acedatacloud/tripo-openclaw", envVar: "ACEDATA_TRIPO_API_KEY", kind: "tools", model: "v3.1-20260211", action: "tripo_generate", searchTerms: ["tripo", "tripo 3d", "3d model", "3d generation"] },
  { service: "shorturl", version: "0.1.0", label: "Short URL", id: "ace-shorturl", packageName: "@acedatacloud/shorturl-openclaw", envVar: "ACEDATA_SHORTURL_API_KEY", kind: "tools", action: "shorturl_create", searchTerms: ["short url", "short link", "url shortener"] },
] as const;
export type ServicePluginDefinition = (typeof SERVICE_PLUGINS)[number];
export type MediaServicePluginDefinition = Exclude<ServicePluginDefinition, { kind: "search" | "tools" }>;

export function servicePluginContracts(def: ServicePluginDefinition): string[] {
  if (def.kind === "search") return ["webSearchProviders"];
  if (def.kind === "tools") return [];
  if (def.kind === "speech") return ["speechProviders"];
  if (def.service === "midjourney" || def.service === "flux") return ["imageGenerationProviders", "videoGenerationProviders"];
  return [`${def.kind}GenerationProviders`];
}
