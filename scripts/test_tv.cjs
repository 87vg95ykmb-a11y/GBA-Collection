const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};
for(const name of ['tv-games','tv-art','tv-info'])vm.runInNewContext(fs.readFileSync('tv/'+name+'.js','utf8'),{window});
const ids=new Set(), totals={nes:0,snes:0,fds:0};
for(const [id,title,aliases,dev,pub,years] of window.tvRows){
 const system=id.split('-')[0];
 assert(!ids.has(id)&&Object.hasOwn(totals,system)&&title&&Object.keys(years).length,id);
 const art=window.tvArt[0][id];
 assert(art&&(art.reference||art.titleScreen||Object.keys(art.boxes||{}).length),title);
 assert(('https://87vg95ykmb-a11y.github.io/GBA-Collection/tv/?titre='+id).length<=84);
 ids.add(id);totals[system]++;
}
assert.deepEqual(totals,{nes:1370,snes:1749,fds:200});
console.log(totals);