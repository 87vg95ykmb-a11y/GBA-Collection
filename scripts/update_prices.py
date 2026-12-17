#!/usr/bin/env python3
"""Refresh the collection's dated aggregate eBay asking-price observations.
Requires eBay production API access AND approval for this specific use.
Does not scrape pages; stores no sellers, item identifiers or individual listings.
"""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import base64, json, os, re, sys, time, unicodedata
import urllib.request, urllib.parse, urllib.error

ROOT = Path(__file__).resolve().parents[1]
GAMES = ROOT / "games.js"
PRICES = ROOT / "prices.js"
API = "https://api.ebay.com"
# Official Browse API defaults to Best Match; EUR, used, fixed-price listings.
FILTER = "buyingOptions:{FIXED_PRICE},conditionIds:{3000|4000|5000|6000},priceCurrency:EUR,deliveryCountry:FR"
# Title checks are conservative heuristics, not authentication.
BLOCK = r"\b(?:lot|lots|bundle|pack|repro|reproduction|replica|replicas|bootleg|fake|counterfeit|copie|contrefacon|pirate|cib|complet|complete|komplett|ovp|boxed|neuf|sealed|blister|notice seule|manual only|box only|boite seule|boite vide|empty box|sans jeu|no game|etiquette seule|label only|choose|au choix|selection|cartridge shell|coque seule|replacement|flashcart)\b"
REGION_MARKERS = {
    "France": r"\b(?:fr|fra|france|francais|french|version fr|pal fr)\b",
    "Europe": r"\b(?:pal|eur|europe|europeen|european|fr|fra|france|francais|french|ukv|esp|ita|noe)\b",
    "Japon": r"\b(?:jap|jpn|jp|japan|japanese|japon|ntsc j)\b|[\u3040-\u30ff\u4e00-\u9fff]",
    "USA": r"\b(?:usa|us|ntsc u|ntsc us|american|americaine)\b",
}
OPPOSITE = {
    "France": ("Japon", "USA"),
    "Europe": ("Japon", "USA"),
    "Japon": ("Europe", "USA"),
    "USA": ("Europe", "Japon"),
}

def normalized(text):
    text = ''.join(c for c in unicodedata.normalize("NFKD", text.lower()) if not unicodedata.combining(c))
    return ' '.join(re.sub(r"[^\w]+"," ",text).split())

def matches(text, term):
    term=normalized(term)
    if not term:return False
    if re.search(r"[\u3040-\u30ff\u4e00-\u9fff]",term):return term in text
    return bool(re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)",text))

def relevant(item, game):
    title=normalized(item.get("title",""))
    raw=item.get("title","")
    if not title or re.search(BLOCK,title):return False
    # Reject variations that clearly include other regional releases.
    region=game.get("region")
    if region in REGION_MARKERS:
        if not re.search(REGION_MARKERS[region],title):return False
        for other in OPPOSITE[region]:
            # Japanese characters alone in multilingual listings cannot certify edition.
            if re.search(REGION_MARKERS[other],title):return False
    if not re.search(r"\b(?:gba|game boy advance|gameboy advance)\b",title) and not re.search(r"ゲームボーイアドバンス",raw):return False
    # Require explicit loose/cart-only indication; otherwise condition/packaging uncertain.
    if not re.search(r"\b(?:loose|cartouche seule|cartouche uniquement|cartridge only|cart only|game only|jeu seul|sans boite|ohne ovp|only cartridge|loose cartridge|cartouche|cartridge)\b",title) and not re.search(r"ソフトのみ",raw):return False
    if re.search(r"\b(?:avec boite|avec notice|with box|with manual|box and manual|boite et notice|in box)\b",title):return False
    required=game.get("ebayRequired","")
    if required:
        for group in required.split(";"):
            if not any(matches(title,t) for t in group.split("|") if t):return False
    else:
        # New titles are intentionally conservative until the owner configures aliases.
        if not matches(title,game.get("ebayQuery") or game.get("title","")):return False
    if any(matches(title,t) for t in game.get("ebayExclude","").split("|") if t):return False
    if "FIXED_PRICE" not in item.get("buyingOptions",["FIXED_PRICE"]):return False
    return True

def sample(items,game):
    seen=set()
    accepted=[]
    for item in items:
        ident=item.get("itemId")
        if not ident or ident in seen:continue
        seen.add(ident)
        if not relevant(item,game):continue
        price=item.get("price",{})
        if price.get("currency")!="EUR":continue
        try: v=Decimal(str(price["value"]))
        except (KeyError,InvalidOperation,ValueError):continue
        if not v.is_finite() or v<=0:continue
        accepted.append(v)
        if len(accepted)==10:break
    return accepted

def averaged(prices):
    return float((sum(prices)/len(prices)).quantize(Decimal("0.01"),rounding=ROUND_HALF_UP))

def js_read(path,prefix,default=None):
    if not path.exists():return default
    raw=path.read_text(encoding="utf-8").strip()
    if not raw.startswith(prefix):raise ValueError(f"{path.name}: format inattendu")
    return json.loads(raw[len(prefix):].removesuffix(";"))

def request_json(url,headers,data=None):
    req=urllib.request.Request(url,headers=headers,data=data)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req,timeout=35) as res:return json.load(res)
        except urllib.error.HTTPError as e:
            if e.code not in (429,500,502,503,504) or attempt==2:raise
            time.sleep(2**(attempt+1))
        except (urllib.error.URLError,TimeoutError):
            if attempt==2:raise
            time.sleep(2**(attempt+1))
    raise RuntimeError("Échec réseau")

def token():
    auth=base64.b64encode((os.environ["EBAY_CLIENT_ID"]+":"+os.environ["EBAY_CLIENT_SECRET"]).encode()).decode()
    data=urllib.parse.urlencode({"grant_type":"client_credentials","scope":"https://api.ebay.com/oauth/api_scope"}).encode()
    return request_json(API+"/identity/v1/oauth2/token",{"Authorization":"Basic "+auth,"Content-Type":"application/x-www-form-urlencoded"},data)["access_token"]

def query(game):
    region={"France":"FR","Europe":"PAL","Japon":"JAP","USA":"USA"}.get(game.get("region"),"")
    return " ".join(x for x in [game.get("ebayQuery") or game["title"],"GBA",region] if x)
def search(game,access):
    params=urllib.parse.urlencode({"q":query(game),"category_ids":"139973","filter":FILTER,"limit":100})
    obj=request_json(API+"/buy/browse/v1/item_summary/search?"+params,{"Authorization":"Bearer "+access,"X-EBAY-C-MARKETPLACE-ID":"EBAY_FR","Accept":"application/json"})
    return obj.get("itemSummaries",[])

def catalogue_candidates():
    # Catalogue data is a JSON array at the start of the existing JavaScript declaration.
    raw=(ROOT/"app.js").read_text(encoding="utf-8").split("const GBA_CATALOGUE = ",1)[1]
    rows,_=json.JSONDecoder().raw_decode(raw)
    zones={"EU":"Europe","JP":"Japon","NA":"USA"}
    result=[]
    for row in rows:
        ident,title,original,aliases,year,eu_year,developer,publisher,regions,years,local_titles=row
        for z in zones:
            if z not in regions:continue
            terms=list(dict.fromkeys(t for t in (local_titles.get(z),title,original,*aliases) if t and len(normalized(t))>=4))
            if not terms:continue
            result.append({"id":ident+":"+z,"title":terms[0],"ebayQuery":terms[0],"region":zones[z],
                           "ebayRequired":"|".join(terms),"terms":terms})
    # Omit ambiguous aliases shared across distinct catalogue IDs in a region.
    owners={}
    for game in result:
        for t in game["terms"]:owners.setdefault((game["region"],normalized(t)),set()).add(game["id"])
    safe=[]
    for game in result:
        terms=[t for t in game["terms"] if len(owners[(game["region"],normalized(t))])==1]
        if not terms:continue
        game.update(terms=terms,ebayQuery=terms[0],ebayRequired="|".join(terms))
        safe.append(game)
    result=safe
    # Explicitly disambiguate titles that contain another complete title (sequels etc.).
    for game in result:game["normalizedTerms"]=[normalized(t) for t in game["terms"]]
    for game in result:
        names=[normalized(t) for t in game["terms"]]
        longer=set()
        for other in result:
            if game["id"].split(":")[0]==other["id"].split(":")[0] or game["region"]!=other["region"]:continue
            for t in other["normalizedTerms"]:
                if any(n!=t and (" "+n+" ") in (" "+t+" ") for n in names):
                    longer.add(t)
        game["ebayExclude"]="|".join(sorted(longer))
    return result

def refresh_catalogue(data,access,day):
    # This additional opt-in must cover catalogue aggregation, display and retention of history.
    if os.getenv("EBAY_CATALOGUE_APPROVED")!="yes":return
    games=catalogue_candidates()
    if not games:return
    series=data.setdefault("catalogueSeries",{})
    status=data.setdefault("catalogueStatus",{})
    cursor=int(data.get("catalogueCursor",0))%len(games)
    limit=min(150,len(games)) # bounded manual batches; leave quota for collection
    for _ in range(limit):
        game=games[cursor];ident=game["id"]
        try:
            prices=sample(search(game,access),game)
            if prices:
                obs={"date":day,"avg":averaged(prices),"count":len(prices),"source":"ebay"}
                points=series.setdefault(ident,[])
                points[:]=sorted([p for p in points if p.get("date")!=day]+[obs],key=lambda p:p["date"])[-52:]
                status[ident]={"date":day,"state":"ok","count":len(prices)}
            else:
                status[ident]={"date":day,"state":"insufficient","count":0}
            print(f"{ident} : {len(prices)}/10 comparables")
        except (urllib.error.HTTPError,urllib.error.URLError,TimeoutError,ValueError,KeyError) as e:
            print(f"{ident} : échec API ({getattr(e,'code',type(e).__name__)})",file=sys.stderr)
            # Do not keep retrying authorization or quota failures.
            if isinstance(e,urllib.error.HTTPError) and e.code in (401,403,429):break
        cursor=(cursor+1)%len(games)
        time.sleep(.15)
    data["catalogueCursor"]=cursor

def run():
    if os.getenv("EBAY_PRICE_TRACKING_APPROVED")!="yes":
        print("Collecte inactive : autorisation eBay pour ce suivi non configurée.")
        return
    if not os.getenv("EBAY_CLIENT_ID") or not os.getenv("EBAY_CLIENT_SECRET"):
        raise SystemExit("Configure EBAY_CLIENT_ID et EBAY_CLIENT_SECRET dans les secrets GitHub.")
    games=js_read(GAMES,"const games = ")
    data=js_read(PRICES,"window.GBA_PRICE_DATA = ",{"schema":1,"updatedAt":None,"series":{},"status":{}})
    access=token()  # never print credentials or token
    now=datetime.now(ZoneInfo("Europe/Paris")); day=now.date().isoformat()
    ok=0; errors=0
    for g in games:
        ident=g["id"]
        try:
            prices=sample(search(g,access),g)
            if not prices:
                data["status"][ident]={"date":day,"state":"insufficient","count":0}
                print(f"{ident} : aucun comparable");continue
            observation={"date":day,"avg":averaged(prices),"count":len(prices),"source":"ebay"}
            series=data["series"].setdefault(ident,[])
            series[:]=sorted([p for p in series if p.get("date")!=day]+[observation],key=lambda p:p["date"])
            data["status"][ident]={"date":day,"state":"ok","count":len(prices)}
            print(f"{ident} : {len(prices)}/10 comparables")
            ok+=1
        except (urllib.error.HTTPError,urllib.error.URLError,TimeoutError,ValueError,KeyError) as e:
            errors+=1
            print(f"{ident} : échec API ({getattr(e,'code',type(e).__name__)})",file=sys.stderr)
            # Do not publish a fake zero or overwrite earlier observations.
            if isinstance(e,urllib.error.HTTPError) and e.code in (401,403,429):break
        time.sleep(.15)
    if errors and not ok:raise SystemExit("Aucun relevé exploitable à cause d'erreurs API ; fichier précédent conservé.")
    refresh_catalogue(data,access,day)
    data["updatedAt"]=now.isoformat(timespec="seconds")
    temp=PRICES.with_suffix(".tmp")
    temp.write_text("window.GBA_PRICE_DATA = "+json.dumps(data,ensure_ascii=False,indent=2)+";\n",encoding="utf-8")
    temp.replace(PRICES)
    print(f"{ok} fiches mises à jour ; {errors} erreurs réseau ou API.")

if __name__=="__main__":run()

