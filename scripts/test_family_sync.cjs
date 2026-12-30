// Run from the repository root with Node 20+. No network or production data.
const assert=require('node:assert/strict'),fs=require('node:fs');
const src=fs.readFileSync('sync.js','utf8');
const part=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
let row=null;
function device(){
 const store=new Map(),session={user:{id:'fixture'}};
 const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 const client={from(table){
  assert.equal(table,'museum_sync');
  let action='read',entry,filters={};
  return {select(){return this},eq(k,v){filters[k]=v;return this},
   insert(e){action='insert';entry=e;return this},update(e){action='update';entry=e;return this},
   async maybeSingle(){
    if(action==='insert'&&row)return {error:{code:'23505'}};
    if(Object.entries(filters).some(([k,v])=>row?.[k]!==v))return {data:null};
    if(entry)row=structuredClone(entry);
    return {data:structuredClone(row)};
   }};
 }};
 let stopped=false,localHash,meta;
 const location={reload(){}},clearConflict=()=>{},showConflict=()=>{throw Error('conflict')};
 return eval(part('const KEYS=', 'const VERIFIED=')+part('function snapshot()', 'function exportData(')+part('async function readRow()', 'async function sync(')+';({snapshot,readRow,writeRow,applyRemote,validate})');
}
(async()=>{
 const a=device(),b=device(),p=a.snapshot();
 const ids=['gb-bbc80c2ce9f53b','gbc-3fca14555316d1','eu-554','nes-9ed622f39df35f','snes-57d96f829f4d29f374e','fds-22bd88b2a40395'];
 p['gbaMuseum.games.v2']=Object.fromEntries(ids.map((catalogueId,i)=>[i,{catalogueId}]));
 p['gbaMuseum.ratingsMarket.v1']={wishlist:ids,ratings:{[ids[0]]:9},market:{[ids[1]+':EU']:{pc:[{date:'2026-01-01',avg:21}]}}};
 assert(await a.writeRow(p,null));
 const version=await b.readRow();
 await b.applyRemote(version,b.snapshot());
 assert.deepEqual(b.snapshot(),p);
 assert(await a.writeRow(p,version));
 assert.equal(await b.writeRow(p,version),null);
 assert.throws(()=>b.validate({}));
 console.log('Six catalogues, restore, incomplete payload and stale revision: OK');
})().catch(e=>{console.error(e);process.exitCode=1});
