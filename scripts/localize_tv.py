"""Update French catalogue copy only when the corresponding IGDB text changes."""
import json,re,sys,os
from pathlib import Path
root=Path(__file__).resolve().parents[1]
tv=root/'tv'
d=json.loads((tv/'tv-info.js').read_text().removeprefix('window.tvInfo=').strip().rstrip(';'))
edits=json.loads((root/'scripts/fr-edits.json').read_text())
def prep(s):
 for a,b in [(r"\b(?:shoot[\s-]*['’]?em[\s-]*up|shmup)s?\b","shooting game"),(r"\bbeat[\s-]*['’]?em[\s-]*up\b","street fighting game"),(r"\bside[- ]scroller\b","horizontally scrolling game"),(r"\bplatformer\b","platform game"),(r"\b(?:a |the )?player character\b","the playable character"),(r"\bgame mechanics\b","gameplay mechanics"),(r"\bgameplay\b","gameplay"),(r"\b(?:end.of.level|end.of.stage) boss\b","boss of the level"),(r"\b(?:game |save )?saving slots\b","save slots"),(r"\bgame cartridge\b","video game cartridge")]:
  s=re.sub(a,b,s,flags=re.I)
 if re.search(r'\b(level|enemies|enemy|jump|boss|stages|player|obstacle|defeat|fight|complete|scrolling)\b',s,re.I) and not re.search(r'theater|theatre|concert|performance|stage of|development|show|music|band',s,re.I):s=re.sub(r'\bstage(s?)\b',r'level\1',s,flags=re.I)
 if re.search(r'\b(space|interstellar|galaxy|alien|galactic|planet)\b',s,re.I):s=re.sub(r'\bship(s?)\b',r'spaceship\1',s,flags=re.I)
 for a,b in [(r'rejoin a saved game','resume a previously saved game'),(r'\bpower[- ]?ups?\b','bonus items'),(r'\bhit points?\b','health points'),(r'\bside[- ]scrolling\b','horizontally scrolling'),(r'\brun.and.gun\b','action shooting'),(r'\bshoot.em.up\b','shooting game'),(r'\bbeat.em.up\b','street fighting game'),(r'\bextra life\b','additional life'),(r'\bthe final boss\b','the final enemy boss'),(r'\bgame over\b','end of the game'),(r'\bD-pad\b','directional pad'),(r'\bhigh score\b','best score'),(r'\bthe player controls\b','the player takes control of'),(r'\b1[- ]up\b','extra life')]:
  s=re.sub(a,b,s,flags=re.I)
 return s
def split(s):
 for line in s.splitlines():
  for sent in seg.segment(line):
   words=sent.strip().split()
   while words:
    ix=min(len(words),72)
    if ix<len(words):ix=next((i for i in range(ix, 30,-1) if words[i-1][-1] in ',;.!?'),ix)
    yield ' '.join(words[:ix]);words=words[ix:]
def clean(src,txt,context):
 if src in edits:return edits[src]
 def sub(p,r):
  nonlocal txt
  txt=re.sub(p,r,txt,flags=re.I)
 txt=txt.replace("▁"," ").strip()
 if re.search(r'\bboss(?:es)?\b',src,re.I) and not re.search(r'(?:crime|mob|mafia|gang|office) boss',src,re.I):
  sub(r'\b(?:dernier chef ennemi|dernier patron|patron final|patron ennemi final)\b','boss final')
  sub(r"\b(?:patrons?|chef ennemi)\b",'boss')
  sub(r'\bbatailles? (?:des|de) boss\b','combats de boss')
 if re.search(r'\bitems?\b|power[- ]?ups?',src,re.I):sub(r'\barticles?\b',lambda m:'objets' if m[0].endswith('s') else 'objet')
 if re.search(r'\bmechanic(s)?\b',src,re.I):
  sub(r'un mécanicien','une mécanique')
  sub(r'mécaniciens?','mécaniques')
 if re.search(r'\bshooter\b',src,re.I) and not re.search(r'sniper|sharpshooter',src,re.I):
  sub(r"un tireur(?: d['’]élite)?", "un jeu de tir")
  sub('jeu de tir de défilement','jeu de tir à défilement')
 if re.search(r'\bports?\b',src,re.I) and not re.search('port city|harbou?r|seaport|spaceport|airport|port of call|controller port',src,re.I):
  sub(r'\ble port (?:de la |de |sur |pour la )?(NES|SNES|Famicom|Game Boy)\b',r'le portage sur \1')
 if re.search(r'\b(?:space|starship|spaceship|galaxy|interstellar)\b',context,re.I):
  sub(r'\bnavires?\b',lambda m:'vaisseaux' if m[0].endswith('s') else 'vaisseau')
 if re.search(r'\b(?:golf|golfer|18-hole)\b',context,re.I):sub(r'\bcours\b(?= (?:de golf|de championnat|préréglés|de 18 trous))','parcours')
 if re.search(r'\b(?:football|nfl|quarterback|touchdown)\b',context,re.I) and not re.search('soccer',context,re.I) and re.search(r'NFL|quarterback|touchdown',context,re.I):
  sub(r'\bfootball\b(?! américain)','football américain')
 if re.search('controller',src,re.I):sub(r'le contrôleur','la manette')
 if 'extra life' in src.lower():sub('vie additionnelle','vie supplémentaire')
 if re.search(r'\bhit points?\b',src,re.I):sub('points de santé','points de vie')
 if re.search(r'\b(?:stages?|levels?)\b',src,re.I) and not re.search('theater|concert|performance|development|show|music|band|stage of',src,re.I):
  sub('chaque scène','chaque niveau')
  sub(r'la scène (?:à jouer|suivante)','le niveau suivant' if 'next' in src.lower() else 'le niveau à jouer')
 for a,b in [('jeu de plate-forme','jeu de plateformes'),('jeu de plateforme','jeu de plateformes'),('jeu de puzzle','jeu de réflexion'),('défilement latéral','défilement horizontal'),('jeu de tir de défilement','jeu de tir à défilement'),('personnage de joueur','personnage jouable'),('des points de succès','des points de vie'),('meilleur pointage','meilleur score'),('endroits de sauvegarde','emplacements de sauvegarde'),('joueur unique','joueur seul'),('jeu de rôle de jeu','jeu de rôle'),('système de divertissement Nintendo','Nintendo Entertainment System'),('système de divertissement Super Nintendo','Super Nintendo'),('plateformess','plateformes')]:
  txt=txt.replace(a,b)
 txt=re.sub(r"\s+([,.)])",r'\1',txt)
 txt=re.sub(r"(?<=\w)'(?=\w)",'’',txt)
 txt=re.sub(r'\s+',' ',txt).strip()
 return txt[:1].upper()+txt[1:] if txt else ''
def assemble(d,parts,cache):
 result={}
 for k,m in d.items():
  src=m.get('summary','')
  if not src or k not in parts:continue
  paragraphs=[]
  for para in parts[k]:
   paragraphs.append(' '.join(clean(t,cache[t],src) for t in para))
  text='\n\n'.join(paragraphs).strip()
  if len(src)>=1395 and src[-1] not in '?.!…”"':
   end=max(text.rfind(t) for t in ('. ','! ','? ','\n'))
   text=text[:end+1].strip() if end>150 else text+'…'
  assert text and '▁' not in text and '<unk>' not in text
  result[k]=[signature(src),text]
 return result
def signature(s):
 h=0
 for c in s:h=(31*h+ord(c))%4294967296
 return h

def save(result):
 for platform in ('nes','snes','fds'):
  subset={k:v for k,v in sorted(result.items()) if k.startswith(platform+'-')}
  (tv/('fr-'+platform+'.js')).write_text('Object.assign(window.tvFrench ||= {},'+json.dumps(subset,ensure_ascii=False,separators=(',',':'))+');\n')
if __name__=='__main__':
 if '--prepared' in sys.argv:
  save(assemble(d,json.load(open('parts.json')),json.load(open('beam.json'))))
  sys.exit()
 result={}
 for p in tv.glob('fr-*.js'):
  if p.name in ['fr-nes.js','fr-snes.js','fr-fds.js']:
   result.update(json.loads(p.read_text().split('{},',1)[1].strip()[:-2]))
 todo={k:v for k,v in d.items() if v.get('summary') and result.get(k,[None])[0]!=signature(v['summary'])}
 if not todo:
  print('Textes français à jour');sys.exit()
 import ctranslate2,sentencepiece,pysbd,zipfile,hashlib,urllib.request,tempfile
 work=tempfile.TemporaryDirectory()
 p=Path(work.name)/'translate-en_fr-1_9'
 archive=Path(work.name)/'opus.zip'
 urllib.request.urlretrieve('https://argos-net.com/v1/translate-en_fr-1_9.argosmodel',archive)
 if hashlib.sha256(archive.read_bytes()).hexdigest()!='3a65ed83364f4e7b06e30f9dd823db1934899ed3ce839e63f46dc7b09dc797b4':raise RuntimeError('Vérifier le modèle de traduction')
 with zipfile.ZipFile(archive) as z:z.extractall(work.name)
 tok=sentencepiece.SentencePieceProcessor(model_file=str(p/'sentencepiece.model'))
 tr=ctranslate2.Translator(str(p/'model'),compute_type='int8',inter_threads=2,intra_threads=1)
 seg=pysbd.Segmenter(language='en',clean=False)
 parts={k:[list(split(line)) for line in re.split(r'\n\s*\n',v['summary']) if line.strip()] for k,v in todo.items()}
 cache={}
 group=list(dict.fromkeys(t for g in parts.values() for para in g for t in para))
 batch=[tok.encode(prep(t),out_type=str) for t in group]
 results=tr.translate_batch(batch,beam_size=3,max_batch_size=16,max_decoding_length=210,no_repeat_ngram_size=4)
 for t,r in zip(group,results):cache[t]=''.join(r.hypotheses[0]).replace('▁',' ').strip()

 result.update(assemble(todo,parts,cache))
 save(result)
 print(len(todo),'synopsis mis à jour')
