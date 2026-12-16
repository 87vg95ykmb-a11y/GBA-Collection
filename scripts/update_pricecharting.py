#!/usr/bin/env python3
"""Optional official PriceCharting API collector. Never scrape or choose fuzzy matches."""
from datetime import datetime
from zoneinfo import ZoneInfo
from pathlib import Path
import json, os, re, sys, time, unicodedata
from urllib.request import urlopen
from urllib.parse import urlencode

ROOT=Path(__file__).resolve().parents[1]
GAMES=ROOT/'games.js'
PRICES=ROOT/'pricecharting.js'
BASE='https://www.pricecharting.com/api/'
def read_js(path,prefix):
    s=path.read_text(encoding="utf-8").strip()
    if not s.startswith(prefix):raise ValueError("Format invalide")
    return json.loads(s[len(prefix):].rstrip(";"))
def norm(s):
    return ''.join(c for c in unicodedata.normalize("NFKD",str(s).lower()) if c.isalnum())
def matching(product,game):
    return norm(product.get("console-name",""))==norm(game.get("pcConsole","")) and norm(product.get("product-name",""))==norm(game.get("pcTitle",""))
def fetch(endpoint,token,**params):
    # Avoid logging URLs/exceptions that may expose the secret token.
    with urlopen(BASE+endpoint+'?'+urlencode({"t":token,**params}),timeout=35) as response:
        payload=json.load(response)
    if payload.get("status")!="success":raise ValueError("Réponse API non valide")
    return payload
def select(game,token):
    if not game.get("pcConsole") or not game.get("pcTitle"):return None
    if game.get("pcId"):
        item=fetch("product",token,id=game["pcId"])
        return item if matching(item,game) else None
    result=fetch("products",token,q=game["pcConsole"]+" "+game["pcTitle"])
    items=[x for x in result.get("products",[]) if matching(x,game)]
    if len(items)!=1:
        # Search again with the exact title if platform-prefixed query did not yield a unique result.
        time.sleep(1.1)
        result=fetch("products",token,q=game["pcTitle"])
        items=[x for x in result.get("products",[]) if matching(x,game)]
    if len(items)!=1:return None
    item=items[0]
    if "loose-price" in item:return item
    if item.get("id"):
        time.sleep(1.1)
        item=fetch("product",token,id=item["id"])
    return item if matching(item,game) else None
def dollars(product):
    v=product.get("loose-price")
    return round(v/100,2) if isinstance(v,int) and not isinstance(v,bool) and v>0 else None
def main():
    token=os.environ.get("PRICECHARTING_TOKEN")
    if os.environ.get("PRICECHARTING_ENABLED")!="yes" or not token:
        print("PriceCharting non activé : aucun relevé.");return
    games=read_js(GAMES,"const games = ")
    data=read_js(PRICES,"window.GBA_PC_DATA = ")
    today=datetime.now(ZoneInfo("Europe/Paris")).date().isoformat()
    status=data.setdefault("status",{})
    series=data.setdefault("series",{})
    for game in games:
        ident=game["id"]
        try:
            item=select(game,token)
            avg=dollars(item) if item else None
            if avg is None:
                status[ident]={"date":today,"state":"unmatched"}
                print(ident,"aucun résultat exact ou cote indisponible")
            else:
                point={"date":today,"avg":avg,"source":"api"}
                if game.get("pcUrl"):point["url"]=game["pcUrl"]
                series[ident]=sorted([p for p in series.get(ident,[]) if p.get("date")!=today]+[point],key=lambda p:p["date"])
                status[ident]={"date":today,"state":"ok"}
                print(ident,"relevé en USD")
        except Exception as exc:
            status[ident]={"date":today,"state":"error"}
            print(ident,"erreur API",type(exc).__name__)
        time.sleep(1.1)
    data["updatedAt"]=today
    temp=PRICES.with_suffix(".tmp")
    temp.write_text("window.GBA_PC_DATA = "+json.dumps(data,ensure_ascii=False,indent=2)+";\n",encoding="utf-8")
    temp.replace(PRICES)
if __name__=="__main__":main()
