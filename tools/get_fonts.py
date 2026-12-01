#!/usr/bin/env python3
"""Optional: bundle the translation fonts so the app never has to download them.
   python3 tools/get_fonts.py      ->  dist/fonts/*.woff2   (Vazirmatn, IBM Plex Sans Arabic, Lateef, Amiri, Scheherazade New, Noto Naskh Arabic - all SIL OFL 1.1)
Without this the app downloads the same files once (jsDelivr / Fontsource) and keeps them in its SQLite cache."""
import os, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, "dist", "fonts"); os.makedirs(OUT, exist_ok=True)
FB = "https://cdn.jsdelivr.net/fontsource/fonts/"
files = {f"vazirmatn-{s}-wght-normal.woff2": f"{FB}vazirmatn:vf@5.3.0/{s}-wght-normal.woff2" for s in ("arabic", "latin")}
for w in (400, 700):
    for s in ("arabic", "latin"):
        files[f"ibm-plex-sans-arabic-{s}-{w}-normal.woff2"] = f"{FB}ibm-plex-sans-arabic@5.3.0/{s}-{w}-normal.woff2"
for fid in ("lateef", "amiri", "scheherazade-new", "noto-naskh-arabic"):      # extra choices in Settings -> Appearance -> Side content
    for w in (400, 700):
        for sub in ("arabic", "latin"):
            files[f"{fid}-{sub}-{w}-normal.woff2"] = f"https://cdn.jsdelivr.net/npm/@fontsource/{fid}/files/{fid}-{sub}-{w}-normal.woff2"
for name, url in files.items():
    dst = os.path.join(OUT, name)
    if os.path.exists(dst): print("have", name); continue
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        open(dst, "wb").write(urllib.request.urlopen(req, timeout=60).read()); print("ok  ", name)
    except Exception as e:
        print("FAIL", name, e)
