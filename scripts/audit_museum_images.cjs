// Run from the repository root before publishing the museum.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const app=fs.readFileSync('alpha/app.js','utf8');
const window={};
for(const file of ['alpha/classic-media.js','covers.js'])vm.runInNewContext(fs.readFileSync(file,'utf8'),{window});
const rows=JSON.parse(app.split('const classicRows=')[1].split(';\nfor(const [id,title')[0]);
const advance=JSON.parse(app.split('const GBA_CATALOGUE = ')[1].split('].map(([id,title')[0]+']');
const seen=new Set();
for(const [id,title] of rows){
 const m=window.classicMedia[id],b=m?.boxes||{};
 const file=b.EU||b.NA||b.JP||m?.reference||m?.titleScreen;
 assert(file?.endsWith('.png')&&m.backup&&Object.keys(m.backup).length,title);
 const key=id.split('-')[0]+'/'+file;
 assert(!seen.has(key),'Illustration partagée à vérifier : '+title);
 seen.add(key);
}
for(const [id,title] of advance){
 const m=window.GBA_COVERS[id];
 assert(m?.imageId||m?.file,title);
}
console.log(rows.length+' GB/GBC + '+advance.length+' GBA avec illustration référencée');
