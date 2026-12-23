/* Local translation; no OCR text is sent to any service. */
import {pipeline,env} from './translation-assets/transformers/transformers.min.js';
env.allowLocalModels=false;
env.useBrowserCache=false;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.proxy=false;
env.backends.onnx.wasm.wasmPaths=new URL('./translation-assets/transformers/',self.location.href).href;
const names={en:'Xenova/opus-mt-en-fr',ja:'Xenova/opus-mt-ja-en'};
const models=new Map();
async function get(k){
 if(!models.has(k)){
  const model=await pipeline('translation',names[k],{quantized:true,progress_callback:p=>self.postMessage({kind:'progress',model:k,status:p.status,file:p.file||'',progress:p.progress})});
  models.set(k,model);
 }
 return models.get(k);
}
async function one(k,text){const m=await get(k);const r=await m(text,{max_new_tokens:128,num_beams:1});const result=r?.[0]?.translation_text;if(typeof result!=='string'||!result.trim())throw Error('Le moteur n’a renvoyé aucune traduction.');return result.trim()}
async function translate(lang,text){
 text=text.trim();if(!text)return '';
 // Keep each generation short; split on paragraphs and sentence punctuation.
 const chunks=[];for(const p of text.split(/\n+/)){const sentences=p.match(/[^。！？.!?]+[。！？.!?]*|[。！？.!?]+/gu)||[p];let buf='';for(const sentence of sentences){if(buf&&buf.length+sentence.length>240){chunks.push(buf.trim());buf=''}if(sentence.length>240){for(let i=0;i<sentence.length;i+=200)chunks.push(sentence.slice(i,i+200));}else buf+=sentence}if(buf.trim())chunks.push(buf.trim())}
 const result=[];for(const chunk of chunks.slice(0,12)){const english=lang==='ja'?await one('ja',chunk):chunk;result.push(await one('en',english))}
 return result.join('\n');
}
async function cached(lang){
 if(!self.caches)return false;
 const cache=await caches.open('gba-museum-translation-models-v1');
 const files=['config.json','tokenizer.json','tokenizer_config.json','generation_config.json','onnx/encoder_model_quantized.onnx','onnx/decoder_model_merged_quantized.onnx'];
 for(const key of (lang==='ja'?['ja','en']:['en']))for(const file of files)if(!await cache.match('https://huggingface.co/'+names[key]+'/resolve/main/'+file))return false;
 return true;
}
let queue=Promise.resolve();
self.onmessage=e=>{const {id,kind,lang,text}=e.data;queue=queue.then(async()=>{try{
 if(!['en','ja'].includes(lang))throw Error('Langue non prise en charge.');
 if(kind==='check'){self.postMessage({id,ok:true,cached:await cached(lang)});return}
 if(kind==='prepare'){const sample=lang==='ja'?'こんにちは。冒険を始めよう。':'Hello! Let us begin our adventure.';const result=await translate(lang,sample);self.postMessage({id,ok:true,result,cached:await cached(lang)});return}
 const result=await translate(lang,String(text||'').slice(0,1800));self.postMessage({id,ok:true,result});
 }catch(err){self.postMessage({id,ok:false,error:String(err?.message||err)})}})};
