const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={},ctx=vm.createContext({window});
const run=name=>vm.runInContext(fs.readFileSync('tv/'+name+'.js','utf8'),ctx);
['tv-info','tv-games','fr-nes','fr-snes','fr-fds','notices-nes','notices-snes','notices-fds','fr'].forEach(run);
const read=id=>ctx.localizedRecord(id,window.tvInfo[id]||{});
const old=new Map(window.tvRows.map(([id])=>[id,read(id)]));
run('revisions-fr');
let edited=0,automatic=0,spacing=0;
for(const [id,b] of old){
 const m=read(id);
 assert(m.intro.trim(),id);
 if(!m.corrected){assert.equal(b.intro,m.intro);continue}
 assert(!b.reviewed&&!b.adapted,id);
 if(m.editorial)edited++;
 else if(b.intro.replace(/\s*([!?])/g,'$1')===m.intro.replace(/\s*([!?])/g,'$1'))spacing++;
 else automatic++;
 assert(!/jeu de jeu |Crapaud qui|Simulateur de réservoir|l’Indiana Borgnine/.test(m.intro),id);
 assert(!ctx.localizedRecord(id,{summary:'Changed',intro:'Nouvelle notice'}).corrected);
}
console.log({catalogue:old.size,edited,automatic,spacing});
