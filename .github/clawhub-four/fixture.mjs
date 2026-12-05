import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
const service=process.env.SERVICE;
const specs={
 'suno':{id:'ace-suno',path:'/suno/tasks',single:'ace_service_suno_task_retrieve',batch:'ace_service_suno_tasks_retrieve_batch',home:'host-suno-2'},
 'gpt-image':{id:'ace-gpt-image',path:'/openai/tasks',single:'ace_service_gpt_image_task_retrieve',batch:'ace_service_gpt_image_tasks_retrieve_batch',home:'host-gpt-image'},
 'nano-banana':{id:'ace-nano-banana',path:'/nano-banana/tasks',single:'ace_service_nano_banana_task_retrieve',batch:'ace_service_nano_banana_tasks_retrieve_batch',home:'host-nano-banana'},
 'seedream':{id:'ace-seedream',path:'/seedream/tasks',single:'ace_service_seedream_task_retrieve',batch:'ace_service_seedream_tasks_retrieve_batch',home:'host-seedream'}
};
const spec=specs[service];if(!spec)throw Error('unknown service');
const config=JSON.parse(await readFile(process.env.OPENCLAW_CONFIG_PATH,'utf8'));
config.plugins.entries[spec.id].config={apiKey:'fixture-key'};
let fixture,calls=0,lastBody;
globalThis.fetch=async (target,init={})=>{
 const u=new URL(String(target));assert.equal(u.origin,'https://api.acedata.cloud');assert.equal(u.pathname,spec.path);assert.equal(new Headers(init.headers).get('authorization'),'Bearer fixture-key');
 assert.equal(init.method,'POST');assert.equal(init.redirect,'error');lastBody=JSON.parse(String(init.body));calls++;return Response.json(fixture);
};
const {loadOpenClawPlugins}=await import(pathToFileURL(join(process.env.OPENCLAW_HOST_ROOT,'dist/plugins/loader.js')).href);
const registry=loadOpenClawPlugins({config,onlyPluginIds:[spec.id],cache:false,activate:false});
assert.equal(registry.plugins.find(p=>p.id===spec.id)?.status,'loaded');
const getTool=name=>{const entry=registry.tools.find(t=>t.names.includes(name));assert(entry,`missing ${name}`);return entry.factory({config});};
const one=getTool(spec.single),batch=getTool(spec.batch);const id='11111111-1111-4111-8111-111111111111',id2='22222222-2222-4222-8222-222222222222';
const task=(taskId,data,extra={})=>({id:taskId,type:'images',created_at:1700000000,finished_at:1700000010,response:{success:true,task_id:taskId,data},...extra});
const cases=[];async function check(name,run){await run();cases.push(name);console.log('PASS',service,name);}
if(service==='suno'){
 await check('unfinished lyric preview stays pending',async()=>{fixture=task(id,[{text:'preview',image_url:'https://example.test/cover.png'}],{type:'lyrics',finished_at:undefined});const r=(await one.execute('call',{task_id:id})).details;assert.equal(r.status,'pending');assert.deepEqual(r.media_urls,[]);assert.deepEqual(r.data,{});});
 await check('completed lyric is returned as text',async()=>{fixture=task(id,[{text:'Finished lyric'}],{type:'lyrics'});const r=(await one.execute('call',{task_id:id})).details;assert.equal(r.status,'succeeded');assert.equal(r.data[0].text,'Finished lyric');});
 await check('completed audio retains its URL',async()=>{fixture=task(id,[{audio_url:'https://example.test/song.mp3'}],{type:'audios'});const r=(await one.execute('call',{task_id:id})).details;assert.equal(r.status,'succeeded');assert.deepEqual(r.media_urls,['https://example.test/song.mp3']);});
 await check('mixed audio batch stays pending',async()=>{fixture={items:[task(id,[{audio_url:'https://example.test/song.mp3'}],{type:'audios'}),task(id2,[{text:'preview'}],{type:'lyrics',finished_at:undefined})]};const r=(await batch.execute('call',{ids:[id,id2]})).details;assert.equal(r.status,'pending');assert.deepEqual(r.data.map(i=>i.status),['succeeded','pending']);assert.deepEqual(lastBody.ids,[id,id2]);});
}else{
 await check('unfinished image preview stays pending',async()=>{fixture=task(id,[{image_url:'https://example.test/preview.png',b64_json:'aW1hZ2U='}],{finished_at:undefined});const r=(await one.execute('call',{task_id:id})).details;assert.equal(r.status,'pending');assert.deepEqual(r.media_urls,[]);assert.deepEqual(r.data,{});});
 await check('finished empty image is rejected',async()=>{fixture=task(id,[]);await assert.rejects(()=>one.execute('call',{task_id:id}),/without an image/i);});
 await check('finished URL image succeeds',async()=>{fixture=task(id,[{image_url:'https://example.test/final.png'}]);const r=(await one.execute('call',{task_id:id})).details;assert.equal(r.status,'succeeded');assert.deepEqual(r.media_urls,['https://example.test/final.png']);});
 await check('finished Base64 image succeeds and is retained',async()=>{fixture=task(id,[{b64_json:'aW1hZ2U='}]);const r=(await one.execute('call',{task_id:id})).details;assert.equal(r.status,'succeeded');assert.equal(r.data[0].b64_json,'aW1hZ2U=');});
 await check('empty image in batch is failed',async()=>{fixture={items:[task(id,[])]};const r=(await batch.execute('call',{ids:[id]})).details;assert.equal(r.status,'failed');assert.equal(r.data[0].status,'failed');});
 await check('mixed URL and Base64 batch succeeds',async()=>{fixture={items:[task(id,[{url:'https://example.test/final.png'}]),task(id2,[{b64_json:'aW1hZ2U='}])]};const r=(await batch.execute('call',{ids:[id,id2]})).details;assert.equal(r.status,'succeeded');assert.equal(r.data[1].data[0].b64_json,'aW1hZ2U=');});
 if(service==='seedream')await check('partial result keeps only successful media URL',async()=>{fixture=task(id,[{image_url:'https://example.test/good.png'},{image_url:'https://example.test/bad.png',error:{code:'fixture'}}]);const r=(await one.execute('call',{task_id:id})).details;assert.equal(r.status,'partial');assert.deepEqual(r.media_urls,['https://example.test/good.png']);});
 if(service==='gpt-image')await check('chat-format task is not treated as an image array',async()=>{fixture={id,type:'chat_completions_image',created_at:1700000000,finished_at:1700000010,response:{success:true,choices:[{message:{content:'Finished chat'}}]}};const r=(await one.execute('call',{task_id:id})).details;assert.equal(r.status,'succeeded');});
}
assert.equal(calls,cases.length);const output={service,host:process.env.OPENCLAW_VERSION,packageVersion:registry.plugins.find(p=>p.id===spec.id)?.version,cases,fixtureCalls:calls,productionCalls:0};
await writeFile('evidence/task-fixture.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({service,passed:cases.length,fixtureCalls:calls,productionCalls:0}));
