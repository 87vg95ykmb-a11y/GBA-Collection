const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={},ctx=vm.createContext({window});
const run=name=>vm.runInContext(fs.readFileSync('tv/'+name+'.js','utf8'),ctx);
['tv-info','fr','fr-nes','fr-snes','fr-fds','tv-games'].forEach(run);
const record=id=>ctx.localizedRecord(id,window.tvInfo[id]||{});
const before=new Map(window.tvRows.map(([id])=>[id,record(id).intro]));
['nes','snes','fds'].forEach(s=>run('notices-'+s));
const seen=new Set();
let manual=0;
for(const [id,old] of before){
 const m=record(id);
 assert(m.intro.trim(),id);
 if(old)assert.equal(m.intro,old,id);
 if(!m.notice)continue;
 assert(!seen.has(m.intro),id);
 seen.add(m.intro);
 assert(/^(v?\d+|https:\/\/\S+)$/.test(m.notice[2]),id);
 manual+=m.notice[3];
}
for(const id in window.tvNotices)assert(before.has(id),id);
console.log({total:before.size,added:seen.size,manual});
