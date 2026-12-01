# قورئان (پەکێجی Ubuntu .deb) — Tauri 2 + Rust + SQLite

## دروستکردنی پەکێجی .deb لەسەر Ubuntu

بۆ دامەزراندنی پێداویستییەکان و دروستکردنی پەکێجی `.deb`، ئەم فەرمانانە جێبەجێ بکە:

```bash
sudo apt install -y build-essential curl wget file libwebkit2gtk-4.1-dev libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
cargo install tauri-cli --version "^2"
cargo tauri build --bundles deb
sudo apt install ./src-tauri/target/release/bundle/deb/Quran_0.1.0_amd64.deb
```

## سەرچاوەی داتاکان لە کوێوەیە؟ (و هۆکاری ڕوودانی هەڵەی "download failed")

| داتا | سەرچاوە | پێویستی بە چوونەژوورەوە هەیە؟ |
|---|---|---|
| فۆنتەکانی پەڕەی QCF-V1 | `https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/pN.woff2` | نەخێر |
| دەنگی هەر ئایەتێک | `https://everyayah.com/data/<reciter>/SSSAAA.mp3` | نەخێر |
| وەرگێڕانەکان | fawazahmed0/quran-api لە ڕێگەی jsDelivr | نەخێر |
| تەفسیر | spa5k/tafsir_api لە ڕێگەی jsDelivr (`…/tafsir/<slug>/<surah>/<ayah>.json`) | نەخێر |
| **ڕێکخستنی پەڕە و کۆدەکانی نیشانەکان (Glyph codes)** | API ـی کۆنی `api.quran.com/api/v4` بەردەوام بەکارناهێنرێت؛ API ـی فەرمی `apis.quran.foundation` پێویستی بە Client ID و Token هەیە | **بەڵێ** |

داتای پەڕەکان ئەو بەشە بوو کە کێشەی لە داگرتندا هەبوو. بۆ چارەسەرکردنی ئەم کێشەیە یەکێک لەم دوو ڕێگایە هەڵبژێرە:

### A. ڕێگای ئۆفلاین (پێشنیارکراو — بەبێ هیچ API ـێک)

دوو فایلێکی بەخۆڕایی لە QUL دابگرە:

<https://qul.tarteel.ai/resources/quran-script>

- لە بەشی **QPC V1 Glyphs - Word by Word**، فایلەکە بە فۆرماتی JSON دابگرە.
- داتای **QPC V1 15-line Mushaf Layout** بە فۆرماتی SQLite دابگرە.

پاشان، پێش جێبەجێکردنی `cargo tauri build`، ئەم فەرمانانە جێبەجێ بکە:

```bash
python3 tools/fetch_data.py pages --words qpc-v1-glyph-codes-wbw.json --layout qpc-v1-15-lines.db

# ئارەزوومەندانە: زیادکردنی ژمارەی وردی حیزب
# --ayahs <QUL "QPC V1 Glyph codes - Ayah by Ayah" json>

python3 tools/fetch_data.py fonts
```

فەرمانی کۆتایی ئارەزوومەندانەیە و هەموو 604 فۆنتەکە لەناو ئەپەکەدا دادەنێت؛ ئەگەر ئەمە نەکەیت، فۆنتەکان کاتی پێویست داگیراون.

ئەم پرۆسەیە فایلەکانی `dist/data/pages/*.json` دروست دەکات. ئەم فایلانە ڕێکخستنی تەواوی پەڕەکانی مووسحەف لەخۆ دەگرن، وەک:

- ناونیشانی سوورەتەکان
- دێڕەکانی بەسمەلە
- دێڕە ناوەڕاستکراوەکان

ئەپەکە سەرەتا ئەم داتایە بەکاردەهێنێت و بۆ خوێندنەوەی پێویستی بە ئینتەرنێت نییە.

### B. بەکارهێنانی کلیلەکانی API ـی Quran Foundation

ئەگەر دەتەوێت API ـی فەرمی بەکاربهێنیت، ئەم فەرمانە جێبەجێ بکە:

```bash
python3 tools/fetch_data.py pages --legacy --base https://apis.quran.foundation/content/api/v4 --token … --client …
```

لەبری `…`، Token و Client ID ـی خۆت دابنێ.

## وەرگێڕان و تەفسیر (Tanzil)

وەرگێڕانەکان و تەفسیری عەرەبی (المیسر و الجلالین) لە **tanzil.net** وەردەگیرێن:

`https://tanzil.net/trans/<id>`

بۆ نموونە:

- `fa.makarem` — وەرگێڕانی فارسیی مەکارم
- `ku.asan` — وەرگێڕانی کوردی
- `en.sahih` — وەرگێڕانی ئینگلیزی

هەر وەرگێڕانێک لە فایلێکی دەقی بچووکدا هەڵدەگیرێت؛ بۆیە پرۆسەی داگرتن تەنها بە یەک داواکاری HTTP ئەنجام دەدرێت. ئەمە لەو شوێنانەش کار دەکات کە jsDelivr ڕەنگە بلۆک کرابێت.

سەرچاوەکانی jsDelivr (وەرگێڕانەکانی fawazahmed0 و تەفسیری spa5k) وەک سەرچاوەی دووەم پیشان دەدرێن، ئەگەر بەردەست بن.

**مەرجەکانی بەکارهێنانی Tanzil:**

- بەکارهێنانی بازرگانی ڕێگەپێدراو نییە.
- دەبێت لینکێک بۆ `tanzil.net` دابنێیت.
- زانیاریی سەرچاوە لە Settings → General پیشان دەدرێت.

## فایلەکانی وەرگێڕان و تەفسیرە تایبەتییەکانی خۆت

لە Settings → بەشی **Translation** و **Tafsir** دەتوانیت فایلەکانی JSON باربکەیت. دەتوانیت چەند فایلێک لە یەک کاتدا زیاد بکەیت.

فۆرماتە پشتگیریکراوەکان:

1. فۆرماتی JSON بە شێوەی:

```json
{"1":{"1":"text", "...":"..."}}
```

2. لیستێک لە ئایەتەکان بە شێوەی:

```json
[
  {"surah":1,"ayah":1,"text":"..."}
]
```

هەروەها ناوە جێگرەوەکان وەک `sura`، `chapter`، `verse`، `aya`، `translation` و `tafsir` پشتگیری دەکرێن.

3. کلیلەکان بە شێوەی `"1:1"`.

4. فایلی fawazahmed0:

```json
{"quran":[{"chapter":1,"verse":1,"text":"..."}]}
```

5. فۆرماتی alquran.cloud:

```json
{"data":{"surahs":[{"ayahs":[]}]}}
```

6. لیستێک لە 114 ئارەیە.

7. فایلێکی دەقی بە شێوەی:

```text
surah|ayah|text
```

فایلەکان بە شێوەی ئۆتۆماتیکی یەکدەخرێن و لە SQLite cache هەڵدەگیرێن. بۆیە پێویست ناکات دووبارە دابگیرێنەوە و بەبێ ئینتەرنێتیش کار دەکەن.

دەتوانیت چەند سەرچاوەیەک لە یەک کاتدا هەڵبژێریت:

- هەموو وەرگێڕانە هەڵبژێردراوەکان پیشان دەدرێن.
- هەموو تەفسیرە هەڵبژێردراوەکانیش پیشان دەدرێن.
- لە پانێڵی پەڕەی تاک و کارتی Hover نیشان دەدرێن.

دوگمەی `×` بۆ سڕینەوەی فایلێکی بارکراو بەکاردێت.

## ناوەڕۆکی لاوەکی (Settings → Appearance)

بەپێی وێنەی نموونە، ئەم هەڵبژاردنانە بەردەستن:

- **Font family** — خێزانی فۆنت
- **Size** — قەبارەی نووسین
- **Translation** — وەرگێڕان
- **Tafsir** — تەفسیر

لیستی وەرگێڕان و تەفسیر ڕێگەت پێدەدات بە خێرایی تەنها یەک سەرچاوە هەڵبژێریت (لەوانەش فایلە بارکراوەکان و سەرچاوە هەڵبژێردراوەکان).

بۆ هەڵبژاردنی چەند سەرچاوەیەک، لە بەشەکانی Translation و Tafsir چەند سەرچاوەیەک نیشانە بکە.

لە دۆخی پەڕەی تاکدا، پانێڵەکە دوو خانەی نیشانەکردنی هەیە:

- Translation — بۆ پیشاندان یان شاردنەوەی وەرگێڕان.
- Tafsir — بۆ پیشاندان یان شاردنەوەی تەفسیر.

پەڕەی قورئان و پانێڵەکە بە یەک پانی پیشان دەدرێن و 20 پیکسڵ بۆشایی لە نێوانیاندا هەیە.

نووسینەکانی فارسی، کوردی و عەرەبی (هەر نووسینێک بە پیتی عەرەبی) بە ئاراستەی ڕاست بۆ چەپ (RTL) پیشان دەدرێن. زمانەکانی دیکە بە ئاراستەی چەپ بۆ ڕاست (LTR).

## فۆنتەکانی دەقی وەرگێڕان

لە Settings → Appearance → **Translation & tooltip font** دەتوانیت یەکێک لەم فۆنتانە هەڵبژێریت:

- Vazirmatn
- IBM Plex Sans Arabic
- Lateef
- Amiri
- Scheherazade New
- Noto Naskh Arabic
- System

تێبینی: لینکەکانی فۆنتەکانی Lateef، Amiri، Scheherazade و Naskh لە Fontsource npm وەرگیراون و هێشتا تاقینەکراونەتەوە.

فۆنتەکان تەنها یەک جار لە jsDelivr/Fontsource داگیراون. فەرمانی `tools/get_fonts.py` فۆنتەکان لە `dist/fonts/` کۆدەکاتەوە، بۆ ئەوەی پێویستی بە داگرتنەوە نەبێت.

هەردوو فۆنتەکە مۆڵەتی **SIL Open Font License 1.1** ـیان هەیە.

## گەڕانەوەی پەڕەکان بە شێوازی کتێب (turn.js)

لە Settings → Appearance → **Page turning** دەتوانیت یەکێک لەم دوو دۆخە هەڵبژێریت:

- **Normal** — گەڕانەوەی ئاسایی (لەناو ئەپەکەدا دروستکراوە).
- **Book** — گەڕانەوە بە شێوازی کتێب (turn.js).

لە `dist/lib/` پێشتر ئەم دوو فایلە هەن:

- `jquery.min.js` — بە مۆڵەتی MIT.
- `turn.min.js` — وەشانی **turn.js r3** لە کۆگای فەرمی نووسەرەکە لە GitHub.

لینکی کۆگا:

<https://github.com/blasten/turn.js>

مۆڵەتی turn.js بە ناوی **Non-commercial BSD licence** ناسراوە. بۆ زانیاری زیاتر:

<https://turnjs.com/license.txt>

تەنها بۆ بەکارهێنانی ناپیشەیی و بازرگانی نەکراو بەکاری بهێنە.

ئەگەر دەتەوێت وەشانی نوێتری turn.js 4 بەکاربهێنیت:

1. فایلەکەی `turnjs4.zip` لە <http://www.turnjs.com/> دابگرە.
2. مۆڵەتی بەکارهێنانی بپشکنە.
3. ئەم فەرمانە جێبەجێ بکە:

```bash
python3 tools/get_libs.py turnjs4.zip
```

4. دووبارە Build ـی ئەپەکە ئەنجام بدە.

لە دۆخی Book، مووسحەف بە پێچەوانەوە ڕێکدەخرێت:

`turn page = 606 − mushaf page`

بەم شێوەیە لەگەڵ turn.js 3 و 4 کار دەکات، بەبێ بەکارهێنانی هەڵبژاردەی `rtl`.

لە قورئاندا گەڕانەوە بۆ پێشەوە لە turn.js بە ناوی `previous` ناسراوە.

پەڕە بەتاڵەکانی کۆتایی (turn page 1 و 606) هەرگیز ناکرێنەوە.

## ئەگەر داگرتنی داتا هێشتا سەرکەوتوو نەبوو

لە Settings (نیشانەی چەرخەدندە) → General → **Test connection** دەتوانیت پەیوەندیی هەر سەرچاوەیەک تاقی بکەیتەوە.

ئەم بەشە نیشانەی ✓ یان ✗ و هەڵەی ڕاستەقینە پیشان دەدات، وەک:

- DNS
- TLS
- HTTP Status

دوگمەی **Download all** ئێستا بەردەوام دەبێت تەنانەت ئەگەر یەکێک لە سەرچاوەکان سەرکەوتوو نەبێت.

هەروەها:

- یەکەم هەڵە پیشان دەدات.
- ڕێگە نادات کێشەی داتای پەڕەکان ڕێگری لە داگرتنی فۆنتەکان بکات.

هەموو داتاکانی ئەپەکە لەم شوێنەدا هەڵدەگیرێن:

```text
~/.local/share/org.linuxkrd.quran/quran.db
```

ئەم فایلە بنکەدراوەی SQLite ـە.

## ڕێکخستنی پڕۆژە (Project Layout)

```text
dist/                  → ڕووکاری وێبی ئەپەکە (Web UI)
src-tauri/src/main.rs  → Backend ـی Rust
                         (SQLite cache و HTTP بەگەڕانەوەی ئۆتۆماتیکی)
tools/fetch_data.py    → ئامرازی دروستکردنی داتای ئۆفلاین
```

---
