// Contract integration replay: API responses are recorded successful fixtures;
// media delivery uses real public downloads. This never creates a new paid task.
import nanoBanana from "../dist/src/service-plugins/nano-banana.js";
import fishAudio from "../dist/src/service-plugins/fish-audio.js";
import { readFileSync, writeFileSync } from "node:fs";
const fixtures = JSON.parse(readFileSync("tests/completed-media-fixtures.json", "utf8"));
const originalFetch = globalThis.fetch;
const calls = [];
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.origin !== "https://api.acedata.cloud") return originalFetch(input, init);
  const body = JSON.parse(init.body);
  calls.push({ path: url.pathname, model: body.model, text: body.text, voice: body.reference_id });
  const fixture = url.pathname.startsWith("/nano-banana/") ? fixtures.image : url.pathname.startsWith("/fish/") ? fixtures.speech : undefined;
  if (!fixture) throw new Error(`Unexpected mocked API ${url.pathname}`);
  return new Response(JSON.stringify(fixture.response), { headers: {"content-type":"application/json"} });
};
const providers = { images: [], speech: [] };
const api = new Proxy({runtime:{modelAuth:{resolveApiKeyForProvider:async()=>({apiKey:"fixture-key"})}},registerImageGenerationProvider:p=>providers.images.push(p),registerSpeechProvider:p=>providers.speech.push(p)}, {get:(target,key)=>target[key]??(()=>{})});
try {
  for (const plugin of [nanoBanana, fishAudio]) plugin.register(api);
  const image = await providers.images.find(p=>p.id==="ace-nano-banana").generateImage({provider:"ace-nano-banana",model:"nano-banana-2-lite",prompt:"fixture",cfg:{},count:1});
  const speech = providers.speech[0];
  const providerConfig = speech.resolveConfig({cfg:{},rawConfig:{providers:{"ace-fish-audio":{model:"s2-pro"}}},timeoutMs:60000});
  const providerOverrides = speech.resolveTalkOverrides({params:{modelId:"s2-pro",voiceId:"fixture-voice"}});
  const voice = await speech.synthesize({text:"fixture",cfg:{},providerConfig,providerOverrides,target:"audio-file",timeoutMs:60000});
  if (image.images.length!==1 || !voice.audioBuffer.length) throw new Error("Native adapter returned incorrect assets");
  if (calls.length!==2 || calls[1].voice!=="fixture-voice") throw new Error("Native adapter made unexpected API calls or lost voice mapping");
  writeFileSync("media-adapter-proof.json",JSON.stringify({mode:"recorded-api-response replay with real guarded media downloads",newGenerationCalls:0,imageCount:image.images.length,speechBytes:voice.audioBuffer.length,apiRequests:calls},null,2)+"\n");
  console.log("Native image and speech adapters deliver correct assets from recorded completed responses.");
} finally { globalThis.fetch = originalFetch; }
