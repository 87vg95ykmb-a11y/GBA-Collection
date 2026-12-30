const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const window={};
const env=vm.createContext({window});
for(const f of ['tv-info','fr-nes','fr-snes','fr-fds','fr'])vm.runInContext(fs.readFileSync('tv/'+f+'.js','utf8'),env);
let count=0;
for(const [id,m] of Object.entries(window.tvInfo)){
 if(!m.summary)continue;
 const local=env.localizedRecord(id,m);
 if(!local.french){console.warn('Source à retraduire',id);continue}
 assert(!/▁|<unk>|machines? à sous de sauvegarde|sauvegarder la princesse/i.test(local.french),id);
 assert(!env.localizedRecord(id,{summary:m.summary+' changed'}).french);
 count++;
}
const samples=[
 ['Three game saving slots','emplacements de sauvegarde'],
 ['rejoin a saved game','reprenez une partie sauvegardée'],
 ['which character will have to be saved','secourir'],
 ['save your team\'s stats','statistiques'],
 ['unbelievable save','sauver une balle']
];
for(const [src,expected] of samples){
 const record=Object.entries(window.tvInfo).find(([,v])=>v.summary?.includes(src));
 if(record) assert(env.localizedRecord(...record).french.includes(expected),src);
}
assert(count>0);
console.log(count,'synopsis localisés');