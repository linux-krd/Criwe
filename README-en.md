# Quran (Ubuntu .deb) — Tauri 2 + Rust + SQLite

## Build the .deb (on Ubuntu)
    sudo apt install -y build-essential curl wget file libwebkit2gtk-4.1-dev libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
    curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
    cargo install tauri-cli --version "^2"
    cargo tauri build --bundles deb
    sudo apt install ./src-tauri/target/release/bundle/deb/Quran_0.1.0_amd64.deb

## Where the data comes from (and why "download failed" happened)
| What | Source | Needs login? |
|---|---|---|
| QCF-V1 page fonts | `https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/pN.woff2` | no |
| Per-ayah audio | `https://everyayah.com/data/<reciter>/SSSAAA.mp3` | no |
| Translations | fawazahmed0/quran-api via jsDelivr | no |
| Tafsir | spa5k/tafsir_api via jsDelivr (`…/tafsir/<slug>/<surah>/<ayah>.json`) | no |
| **Page layout + glyph codes** | the old `api.quran.com/api/v4` is being retired; the official `apis.quran.foundation` needs a client id + token | **yes** |

The page data was the part that failed. Pick one:

**A. Offline, recommended (no API at all)** – download two free exports from QUL
(<https://qul.tarteel.ai/resources/quran-script> → "QPC V1 Glyphs - Word by Word" → json,
and the QPC V1 15-line *mushaf layout* → sqlite), then, before `cargo tauri build`:

    python3 tools/fetch_data.py pages --words qpc-v1-glyph-codes-wbw.json --layout qpc-v1-15-lines.db
    # optional, adds the exact hizb number: --ayahs <QUL "QPC V1 Glyph codes - Ayah by Ayah" json>
    python3 tools/fetch_data.py fonts          # optional: bundle the 604 fonts too (otherwise downloaded on demand)

This writes `dist/data/pages/*.json` (with the printed layout: surah banners, basmalah lines, centred lines) and
the app uses it first, with no network.

**B. Quran Foundation API credentials** – `python3 tools/fetch_data.py pages --legacy --base https://apis.quran.foundation/content/api/v4 --token … --client …`

## Translations and tafsir (Tanzil)
Translations and Arabic tafsir (Al-Muyassar, Al-Jalalayn) are read from **tanzil.net** (`https://tanzil.net/trans/<id>`, e.g. `fa.makarem`, `ku.asan`, `en.sahih`):
one small text file per translation, so "download" is a single request and works where jsDelivr may be blocked.
jsDelivr lists (fawazahmed0 translations, spa5k tafsir) are shown as a second source when reachable.
Tanzil terms: non-commercial, link back to tanzil.net (the credit is shown in Settings → General).

## Your own translation / tafsir files
Settings → **Translation** and **Tafsir** tabs: *Upload JSON file* (several at once). Accepted: JSON as `{"1":{"1":"text",…}}`, a list of
`{surah, ayah, text}` (also `sura/chapter/verse/aya/translation/tafsir` names), keys like `"1:1"`, fawazahmed0 files (`{"quran":[{chapter,verse,text}]}`),
alquran.cloud style (`data.surahs[].ayahs[]`), a list of 114 arrays, or text lines `surah|ayah|text`. The file is normalised and stored in the SQLite cache
(not re-downloaded, works offline). Tick any number of sources: all ticked translations are shown (single-page panel and hover card), tafsirs as well.
The × button removes an uploaded file.

## Side content (Settings → Appearance)
Like the reference: *Font family*, *Size*, *Translation*, *Tafsir* drop-downs. Translation/Tafsir drop-downs pick ONE source quickly (uploaded files and ticked ones);
tick several in the Translation / Tafsir tabs. In single-page mode the panel has two checkboxes (Translation, Tafsir) to show/hide each; the Quran page and the
panel are equal-width columns 20 px apart. Text blocks that are Persian / Kurdish / Arabic (any Arabic-script text) run right-to-left, others left-to-right.

## Fonts for translation text
Settings → Appearance → *Translation & tooltip font*: **Vazirmatn**, **IBM Plex Sans Arabic**, **Lateef**, **Amiri**, **Scheherazade New**, **Noto Naskh Arabic** or System (Lateef/Amiri/Scheherazade/Naskh URLs are the Fontsource npm paths and are untested). The fonts are downloaded once from jsDelivr/Fontsource
(`tools/get_fonts.py` bundles them into `dist/fonts/` so no download is needed). Both are SIL OFL 1.1.

## Book-style page turning (turn.js)
Settings → Appearance → *Page turning*: **Normal** (built-in) or **Book** (turn.js).
`dist/lib/` already contains `jquery.min.js` (MIT) and `turn.min.js` = **turn.js r3** from the author's repository (github.com/blasten/turn.js,
"non-commercial BSD licence", see turnjs.com/license.txt – keep it for non-commercial use). To use the newer turn.js 4 instead, download `turnjs4.zip`
from <http://www.turnjs.com/> (check its licence) and run `python3 tools/get_libs.py turnjs4.zip`, then rebuild.
Book mode builds the mushaf in reverse (turn page = 606 − mushaf page) so it works with turn.js 3 and 4 without the `rtl` option;
forward in the Quran is turn.js "previous". The blank end pages (turn page 1 and 606) can never be opened.

## If a download still fails
Settings (gear) → General → **Test connection** shows ✓/✗ for every source with the real error text
(DNS, TLS, HTTP status). "Download all" now keeps going when one source fails, shows the first error,
and never lets a page-data problem block the fonts.
The app stores everything in `~/.local/share/org.linuxkrd.quran/quran.db` (SQLite).

## Layout
`dist/` web UI · `src-tauri/src/main.rs` Rust backend (SQLite cache, HTTP with retries) · `tools/fetch_data.py` offline data builder
