// Mushaf viewer (QCF v1): two-page / single-page+translation, dark mode, ayah player, in-app data download
const $ = s => document.querySelector(s);
const ar = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const pad = (n,w=3)=>String(n).padStart(w,"0");
const LS = (k,d)=> localStorage[k]===undefined ? d : JSON.parse(localStorage[k]);
const TAURI = window.__TAURI__ && window.__TAURI__.core;
const SV = (k,v)=>{ localStorage[k]=JSON.stringify(v); if(TAURI) TAURI.invoke("set_setting",{key:k,value:JSON.stringify(v)}).catch(()=>{}); };
const API = "https://api.quran.com/api/v4";
const FONT_CDN = p => `https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p${p}.woff2`;
const ED_LIST = "https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions.json";
const TZ_LIST="https://tanzil.net/trans/", TZ_URLS=id=>[`https://tanzil.net/trans/${id}`,`https://tanzil.net/trans/?transID=${id}&type=txt-2`];
const ED_URL = (ed,s) => `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/${ed}/${s}.json`;

let lang = LS("lang","ar");
const t = k => (I18N[lang]&&I18N[lang][k]) || I18N.en[k] || k;
function applyLang(){
  document.documentElement.lang = lang.replace("kmr","ku").replace("ckb","ckb");
  document.body.classList.toggle("uiltr", !RTL_LANGS.includes(lang));
  document.querySelectorAll("[data-t]").forEach(e=>e.title=t(e.dataset.t));
  buildTransBar();
}
const DL_ICON = `<svg viewBox="0 0 24 24"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14"/></svg>`;
let mode = LS("mode","spread");           // "spread" | "single"
let page = LS("page",1);                // spread: right (odd) page; single: current page
let dark = LS("dark",false), fscale = LS("fscale",100);
// translation / tafsir sources the user ticked (ids: "u:…" = own uploaded file, "tz:…" = Tanzil, anything else = jsDelivr lists)
let USRC=LS("usrc",[]), selTr=LS("selTr",null), selTaf=LS("selTaf",null), SRCNAME=LS("srcname",{}), trFont=LS("trFont","vazirmatn");
if(selTr===null){ const e=LS("edition",null); selTr=e?[e]:[]; SV("selTr",selTr); }          // migrate the old single choice
if(selTaf===null){ const e=LS("tafsir",null); selTaf=e?[e]:[]; SV("selTaf",selTaf); }
let showTrBox=LS("showTrBox",true), showTafBox=LS("showTafBox",true), trSize=LS("trSize",16), lastTransD=null;
const TAF_BASE="https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir";
if(LS("ver",0)<7){ page=1; fscale=100; SV("page",1); SV("fscale",100); }   // new design: start from al-Fatiha
if(LS("ver",0)<8){ SV("hl","#0f7a4f"); SV("ver",8); }                       // highlight is now a text colour
let RECITERS=RECITERS_DATA, rIdx = LS("reciter",0);
let cur={s:1,a:1}, repeat=false, speeds=[1,1.25,1.5,.75], si=0, audio=new Audio();
if(rIdx>=RECITERS.length) rIdx=0;

// ---------- cached fetch (Cache Storage = offline) ----------
const HAS_CACHE = typeof caches!=="undefined";
async function cpeek(url){            // cached copy only (no network)
  if(TAURI){ const b=await TAURI.invoke("cache_get",{url}); return b.byteLength? new Response(b):null; }
  return HAS_CACHE ? (await caches.open("quran-v1")).match(url) : null;
}
const errText=e=>String((e&&e.message)||e);
async function cfetch(url, local){
  if(TAURI){ return new Response(await TAURI.invoke("fetch_cached",{url})); }   // Rust: SQLite cache, else download+store (rejects with a readable message)
  const c = HAS_CACHE ? await caches.open("quran-v1") : null;
  let r = c && await c.match(url); if(r) return r;
  if(local){ try{ const l = await fetch(local); if(l.ok) return l; }catch(e){} }
  try{ r = await fetch(url); }catch(e){ throw new Error(`${url}: ${errText(e)} (a plain browser blocks cross-site downloads; use the desktop app)`); }
  if(!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  if(c) c.put(url, r.clone()); return r;
}
// ---------- page data ----------
let chapters=null;
async function loadChapters(){
  if(!chapters){ try{ const j=await (await cfetch(API+"/chapters?language=ar")).json(); chapters=Object.fromEntries(j.chapters.map(c=>[c.id,{n:c.name_arabic,v:c.verses_count}])); }catch(e){chapters={}} }
  return chapters;
}
async function chapName(id){ return (await loadChapters())[id]?.n||""; }
let pageErr="";
async function loadPage(p){
  try{ const l = await fetch(`data/pages/${p}.json`); if(l.ok) return await l.json(); }catch(e){}
  try{
    const j = await (await cfetch(`${API}/verses/by_page/${p}?words=true&word_fields=code_v1,line_number&per_page=50&mushaf=2`)).json();
    const lines={}, ss=[];
    for(const v of j.verses){ const [s,a]=v.verse_key.split(":").map(Number); if(!ss.includes(s)) ss.push(s);
      for(const w of v.words) (lines[w.line_number] ||= []).push({s,a,c:w.code_v1}); }
    const v0=j.verses[0];
    return {page:p, surah:"سورة "+await chapName(ss[0]), juz:v0.juz_number, juzName:ar(v0.juz_number), hizb:v0.hizb_number, rub:(v0.rub_el_hizb_number-1)%4+1, lines};
  }catch(e){ pageErr=errText(e); console.error("page data",p,e); return null; }
}
const fonts=new Set();
async function ensureFont(p){
  if(fonts.has(p)) return;
  for(const ext of ["woff2","woff","ttf","TTF"]){
    try{ const f=new FontFace("QCF"+p,`url(data/fonts/p${p}.${ext})`); await f.load(); document.fonts.add(f); fonts.add(p); return; }catch(e){}
  }
  try{ const r=await cfetch(FONT_CDN(p)); const f=new FontFace("QCF"+p, await r.arrayBuffer()); await f.load(); document.fonts.add(f); fonts.add(p); }catch(e){}
}
// ---------- translation ----------
const trCache={};
const tzMem={};
async function cdel(url){ try{ if(TAURI) await TAURI.invoke("cache_delete",{prefix:url}); else if(HAS_CACHE) await (await caches.open("quran-v1")).delete(url); }catch(e){} }
/** Tanzil text files are "surah|ayah|text" lines (+ a licence footer starting with #). */
async function tzLoad(id){
  if(tzMem[id]) return tzMem[id];
  let lastErr="";
  for(const url of TZ_URLS(id)){
    try{
      const txt=await (await cfetch(url)).text(), m={}, n=0;
      for(const line of txt.split(/\r?\n/)){ const x=/^(\d+)\|(\d+)\|(.*)$/.exec(line); if(x) (m[x[1]] ||= {})[x[2]]=x[3]; }
      if(Object.keys(m).length>100) return tzMem[id]=m;
      await cdel(url); lastErr=url+": not a Tanzil text file";            // never keep an HTML error page in the cache
    }catch(e){ lastErr=errText(e); }
  }
  throw new Error(lastErr);
}
const stripHtml=h=>new DOMParser().parseFromString(String(h||""),"text/html").body.textContent.trim();
const userMem={}, userKey=id=>`https://user.local/${id}`;
async function cput(key,text){                                   // store a text blob in the SQLite cache (browser: Cache Storage / localStorage)
  if(TAURI) return TAURI.invoke("cache_put",{url:key,text});
  if(HAS_CACHE) return (await caches.open("quran-v1")).put(key,new Response(text));
  localStorage["usrc_"+key]=text;
}
async function userLoad(id){
  if(userMem[id]) return userMem[id];
  const r=await cpeek(userKey(id)); let txt=r?await r.text():(typeof localStorage!=="undefined"?localStorage["usrc_"+userKey(id)]:null);
  if(!txt) throw new Error("uploaded file not found in storage");
  return userMem[id]=JSON.parse(txt);
}
async function srcText(kind,id,s,a){
  let txt="";
  if(id.startsWith("u:")) txt=((await userLoad(id))[s]||{})[a]||"";
  else if(id.startsWith("tz:")) txt=((await tzLoad(id.slice(3)))[s]||{})[a]||"";
  else if(kind==="tr"){ const k=id+s; if(!trCache[k]) try{ trCache[k]=(await (await cfetch(ED_URL(id,s))).json()).chapter; }catch(e){ trCache[k]=[]; }
    const v=trCache[k].find(x=>x.verse===a); txt=v?v.text:""; }
  else { const j=await (await cfetch(`${TAF_BASE}/${id}/${s}/${a}.json`)).json(); txt=j.text ?? (j.ayahs&&j.ayahs[0]&&j.ayahs[0].text) ?? (j.tafsir&&j.tafsir.text) ?? ""; }
  return /<[a-z][\s\S]*>/i.test(txt)?stripHtml(txt):String(txt);
}
const srcName=(kind,id)=>(USRC.find(u=>u.id===id)||{}).name||SRCNAME[kind+":"+id]||id;
/** the text of one ayah from every ticked source: [{id,name,text,err?}] */
async function srcAll(kind,s,a){
  return Promise.all((kind==="tr"?selTr:selTaf).map(async id=>{
    try{ return {id,name:srcName(kind,id),text:await srcText(kind,id,s,a)}; }
    catch(e){ return {id,name:srcName(kind,id),text:"",err:errText(e)}; } }));
}
const isRtl=s=>{ const str=String(s||""), L=(str.match(/\p{L}/gu)||[]).length||1, A=(str.match(/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g)||[]).length; return A/L>.3; };   // Persian / Kurdish / Arabic / Urdu text runs right-to-left
const srcHtml=(rs,cls="")=>rs.map(r=>`<div class="ts ${cls}" dir="${r.err?"ltr":(isRtl(r.text)?"rtl":"ltr")}">${rs.length>1?`<small class="tn">${esc0(r.name)}</small>`:""}${r.err?`<span class="err">${esc0(r.err)}</span>`:esc0(r.text||"—")}</div>`).join("");

/** Reads a user's file: JSON as {surah:{ayah:text}} / [{surah,ayah,text}] / {"1:1":text} / nested lists, or text lines "surah|ayah|text". */
function parseSource(raw){
  const out={}; let n=0;
  const put=(s,a,t)=>{ s=+s; a=+a; if(!(s>=1&&s<=114&&a>=1&&a<=286)||t===undefined||t===null||typeof t==="object") return;
    t=String(t).trim(); if(!t) return; (out[s]||(out[s]={}))[a]=t; n++; };
  let j=null; try{ j=JSON.parse(raw); }catch(e){}
  if(j===null){ for(const line of raw.split(/\r?\n/)){ const m=/^\s*(\d+)\s*[|:\t,]\s*(\d+)\s*[|:\t,]\s*(.+)$/.exec(line); if(m) put(m[1],m[2],m[3]); } return {map:out,n}; }
  const F={s:["surah","sura","sora","chapter","chapter_id","chapterid","surah_number","surahnumber","surah_id","sura_no","suranumber"],
           a:["ayah","aya","ayat","verse","verse_id","verseid","verse_number","ayah_number","ayahnumber","ayah_id","aya_no","verse_no","numberinsurah"],
           t:["text","translation","tafsir","content","body","value","ayah_text","verse_text","tafseer"]};
  const pick=(o,keys)=>{ for(const k of Object.keys(o)) if(keys.includes(k.toLowerCase())) return o[k]; return undefined; };
  const walk=(node,ctx)=>{
    if(Array.isArray(node)){
      node.forEach((x,i)=>{
        if(typeof x==="string"||typeof x==="number"){ if(ctx.s) put(ctx.s,i+1,x); return; }
        if(Array.isArray(x)){ walk(x,{s:ctx.s??(i+1)}); return; }
        if(!x||typeof x!=="object") return;
        const s=pick(x,F.s)??ctx.s, a=pick(x,F.a), t=pick(x,F.t), key=x.verse_key||x.key||x.location;
        if(typeof key==="string"&&/^\d+[:|_.-]\d+/.test(key)&&t!==undefined){ const m=key.split(/[:|_.-]/); put(m[0],m[1],t); return; }
        if(t!==undefined&&typeof t!=="object"&&s!==undefined&&a!==undefined){ put(s,a,t); return; }
        if(t!==undefined&&typeof t!=="object"&&ctx.s&&a===undefined){ put(ctx.s,i+1,t); return; }
        const kids=Object.values(x).find(v=>Array.isArray(v)&&v.length);
        if(kids) walk(kids,{s:s??pick(x,["number","index","id"])??(i+1)});
      });
      return;
    }
    if(node&&typeof node==="object"){
      for(const [k,v] of Object.entries(node)){
        if(/^\d+[:|_.-]\d+$/.test(k)&&typeof v!=="object"){ const m=k.split(/[:|_.-]/); put(m[0],m[1],v); continue; }
        if(/^\d+$/.test(k)){
          if(typeof v==="string"||typeof v==="number"){ if(ctx.s) put(ctx.s,k,v); continue; }
          if(Array.isArray(v)){ walk(v,{s:ctx.s??+k}); continue; }
          if(v&&typeof v==="object"){ if(ctx.s){ const t=pick(v,F.t); if(t!==undefined) put(ctx.s,k,t); } else walk(v,{s:+k}); continue; }
        } else if(v&&typeof v==="object") walk(v,ctx);
      }
    }
  };
  walk(j,{});
  return {map:out,n};
}
async function importSourceFiles(files,kind){            // returns a list of error strings (empty = all good)
  const bad=[];
  for(const f of files){
    try{
      const {map,n}=parseSource(await f.text()); if(n<10) throw new Error(t("uploadBad")+" ("+n+")");
      const id="u:"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
      await cput(userKey(id),JSON.stringify(map)); userMem[id]=map;
      USRC.push({id,name:f.name.replace(/\.(json|txt)$/i,""),kind,n}); SV("usrc",USRC);
      if(kind==="tr"){ selTr.push(id); SV("selTr",selTr); } else { selTaf.push(id); SV("selTaf",selTaf); }
    }catch(e){ bad.push(`${f.name}: ${errText(e)}`); }
  }
  return bad;
}
async function removeUserSource(id){
  USRC=USRC.filter(u=>u.id!==id); SV("usrc",USRC); selTr=selTr.filter(x=>x!==id); selTaf=selTaf.filter(x=>x!==id); SV("selTr",selTr); SV("selTaf",selTaf);
  delete userMem[id]; await cdel(userKey(id)); try{ delete localStorage["usrc_"+userKey(id)]; }catch(e){}
}

// ---------- fonts for translation / tafsir text (single-page panel and the hover card) ----------
const FB="https://cdn.jsdelivr.net/fontsource/fonts/";
const UIFONT_RANGE={ar:"U+0600-06FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FEFF",
  la:"U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212,U+FEFF"};
const plexFace=(w,sub)=>({w,r:sub==="arabic"?"ar":"la",urls:[`fonts/ibm-plex-sans-arabic-${sub}-${w}-normal.woff2`,`${FB}ibm-plex-sans-arabic@5.3.0/${sub}-${w}-normal.woff2`,
  `https://cdn.jsdelivr.net/npm/@ibm/plex-sans-arabic@1.1.0/fonts/complete/woff2/IBMPlexSansArabic-${w===400?"Regular":"Bold"}.woff2`]});
const UIFONTS={
  vazirmatn:{family:"Vazirmatn",label:"Vazirmatn · وزیرمتن",faces:["arabic","latin"].map(sub=>({w:"100 900",r:sub==="arabic"?"ar":"la",
    urls:[`fonts/vazirmatn-${sub}-wght-normal.woff2`,`${FB}vazirmatn:vf@5.3.0/${sub}-wght-normal.woff2`,"https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/fonts/webfonts/Vazirmatn-Regular.woff2"]}))},
  plex:{family:"IBM Plex Sans Arabic",label:"IBM Plex Sans Arabic",faces:[plexFace(400,"arabic"),plexFace(400,"latin"),plexFace(700,"arabic"),plexFace(700,"latin")]}
};
const npmFace=(id,w,sub)=>({w,r:sub==="arabic"?"ar":"la",urls:[`fonts/${id}-${sub}-${w}-normal.woff2`,`https://cdn.jsdelivr.net/npm/@fontsource/${id}/files/${id}-${sub}-${w}-normal.woff2`]});
const npmFont=(id,family,label)=>({family,label,faces:[400,700].flatMap(w=>["arabic","latin"].map(sub=>npmFace(id,w,sub)))});
Object.assign(UIFONTS,{lateef:npmFont("lateef","Lateef","Lateef"),amiri:npmFont("amiri","Amiri","Amiri"),
  scheherazade:npmFont("scheherazade-new","Scheherazade New","Scheherazade New"),naskh:npmFont("noto-naskh-arabic","Noto Naskh Arabic","Noto Naskh Arabic")});
const FONT_ORDER=["vazirmatn","plex","lateef","amiri","scheherazade","naskh","system"];
const uiLoaded={};
function loadUiFont(key){
  const f=UIFONTS[key]; if(!f) return Promise.resolve({ok:1,err:""});
  return uiLoaded[key] ||= (async()=>{ let ok=0,err="";
    for(const face of f.faces) for(const url of face.urls){
      try{ const buf=url.startsWith("fonts/")?await (async()=>{ const r=await fetch(url); if(!r.ok) throw new Error(url+": HTTP "+r.status); return r.arrayBuffer(); })():await (await cfetch(url)).arrayBuffer();
        const ff=new FontFace(f.family,buf,{weight:String(face.w),unicodeRange:UIFONT_RANGE[face.r]}); await ff.load(); document.fonts.add(ff); ok++; break; }
      catch(e){ err=errText(e); }
    }
    return {ok,err}; })();
}
function applyTrFont(){
  if(trFont!=="system"&&!UIFONTS[trFont]) trFont="vazirmatn";
  document.documentElement.style.setProperty("--tr-size",trSize+"px");
  document.documentElement.style.setProperty("--tr-font",trFont==="system"?'system-ui,"Noto Sans Arabic",sans-serif':`"${UIFONTS[trFont].family}",system-ui,sans-serif`);
  if(trFont!=="system") loadUiFont(trFont);
}

// ---------- rendering ----------
// every page is 650 x 670 px (see style.css); choose one font size so the widest line just fits
const JUZ="الأول الثاني الثالث الرابع الخامس السادس السابع الثامن التاسع العاشر|الحادي عشر|الثاني عشر|الثالث عشر|الرابع عشر|الخامس عشر|السادس عشر|السابع عشر|الثامن عشر|التاسع عشر|العشرون|الحادي والعشرون|الثاني والعشرون|الثالث والعشرون|الرابع والعشرون|الخامس والعشرون|السادس والعشرون|السابع والعشرون|الثامن والعشرون|التاسع والعشرون|الثلاثون".split("|").flatMap((x,i)=>i?[x]:x.split(" "));
const juzWord=d=>{ const n=d.juz||+String(d.juzName||"").replace(/[٠-٩]/g,x=>"٠١٢٣٤٥٦٧٨٩".indexOf(x)); return JUZ[n-1]||ar(n); };
const BASM="بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";
// lines that carry no words in the QCF data are surah banners / basmalah (or blank, e.g. on pages 1-2)
function extraKinds(d){
  const k={};
  for(let l=1;l<=15;l++){ if(d.lines[l]) continue;
    let n=l+1; while(n<=15&&!d.lines[n]) n++;
    const w=d.lines[n]&&d.lines[n][0]; if(!w||w.a!==1) continue;
    const bas=(w.s!==1&&w.s!==9);
    if(n-1===l) k[l]=bas?{t:"bas"}:{t:"ban",s:w.s}; else if(n-2===l&&bas) k[l]={t:"ban",s:w.s};
  }
  return k;
}
// choose ONE font size so the fullest line fits the page width; short lines are centred like in the printed mushaf
function fitLines(el){
  const lines=[...el.querySelectorAll(".line.tx")]; if(!lines.length) return;
  const box=el.querySelector(".lines"), W=box.clientWidth; let fs=60;
  if(el.classList.contains("leaf")) fs=Math.min(fs,Math.max(12,(box.clientHeight-14*16)/15/1.25));   // book leaves cannot scroll: all 15 lines + 1rem gaps must fit
  const set=()=>box.style.setProperty("--fs",fs+"px");
  const nat=l=>[...l.children].reduce((s,c)=>s+c.offsetWidth,0)+(l.children.length-1)*fs*.2;   // offsetWidth ignores the 3D flip transform that was making the text huge
  set(); while(fs>12&&lines.some(l=>nat(l)>W)){ fs-=.5; set(); }
  const cen=box.dataset.centered?JSON.parse(box.dataset.centered):null;
  lines.forEach((l,i)=>l.classList.toggle("center",cen?cen.includes(+l.dataset.n):nat(l)<W*.8));
}
const esc0=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
function applyScale(){ document.documentElement.style.setProperty("--k",fscale/100); }
let _rt; function fitStage(){ clearTimeout(_rt); _rt=setTimeout(()=>document.querySelectorAll(".rpage,.leaf").forEach(fitLines),60); }
addEventListener("resize",fitStage);
/** builds everything one mushaf page needs; used by renderPage (normal view) and by the turn.js leaves */
async function pageParts(p){
  const [d]=await Promise.all([loadPage(p), ensureFont(p)]);
  const kinds=d?(d.kinds||extraKinds(d)):{}; let body="";
  for(let l=1;l<=15;l++){
    const ws=d&&d.lines[l];
    if(ws) body+=`<div class="line tx" data-n="${l}" style="font-family:QCF${p},serif">`+ws.map(w=>`<span class="w" data-s="${w.s}" data-a="${w.a}">${w.c}</span>`).join("")+`</div>`;
    else if(!d) body+=`<div class="line sk"><div class="skel"></div></div>`;
    else if(kinds[l]&&kinds[l].t==="ban") body+=`<div class="line ban"><span>سورة ${SURAHS[kinds[l].s-1].n}</span></div>`;
    else if(kinds[l]&&kinds[l].t==="bas") body+=`<div class="line bas">${BASM}</div>`;
    else body+=`<div class="line blank"></div>`;
  }
  const lines=`<div class="lines"${d&&d.centered?` data-centered='${JSON.stringify(d.centered)}'`:""}>${body}</div>`+(!d?`<div class="notice">${t("noData")}<br><small>${esc0(pageErr)}</small></div>`:"");
  const side=(d?`<div class="sinfo"><div>${d.surah}</div><div>الجزء ${juzWord(d)}</div>${d.rub?`<div>الربع ${ar(d.rub)}</div>`:""}${d.hizb?`<div>الحزب ${ar(d.hizb)}</div>`:""}</div>`:"")+`<div class="spn">${ar(p)}</div>`;
  return {d,lines,side};
}
async function renderPage(el,p){
  const sideEl=$("#side"+el.id.slice(-1));            // pageR -> sideR, pageL -> sideL
  if(p<1||p>604){ el.innerHTML=""; sideEl.innerHTML=""; return null; }
  const {d,lines,side}=await pageParts(p);
  el.innerHTML=el.id==="pageR"?lines:lines.replace(/<div class="notice">[\s\S]*$/,"");
  sideEl.innerHTML=side;
  if(d) fitLines(el);
  return d;
}
async function render(){
  SV("page",page); SV("mode",mode);
  document.body.dataset.mode=mode; document.body.classList.toggle("dark",dark);
  if(mode==="spread"){
    if(page%2===0) page--;
    await Promise.all([renderPage($("#pageR"),page), renderPage($("#pageL"),page+1)]); $("#transBody").innerHTML=""; lastTransD=null;
  }else{
    const d=await renderPage($("#pageR"),page); $("#pageL").innerHTML=""; $("#sideL").innerHTML="";
    await renderTrans(d);
  }
  fitStage();
}
function buildTransBar(){                      // single-page panel: tick what should be shown
  const bar=$("#transBar"); if(!bar) return;
  bar.innerHTML=`<label><input type="checkbox" id="cbTr"${showTrBox?" checked":""}> ${t("translation")}</label><label><input type="checkbox" id="cbTaf"${showTafBox?" checked":""}> ${t("tafsir")}</label>`;
  $("#cbTr").onchange=e=>{ showTrBox=e.target.checked; SV("showTrBox",showTrBox); refreshTrans(); };
  $("#cbTaf").onchange=e=>{ showTafBox=e.target.checked; SV("showTafBox",showTafBox); refreshTrans(); };
}
const refreshTrans=()=>{ if(lastTransD) renderTrans(lastTransD); };
async function renderTrans(d){
  const box=$("#transBody"); lastTransD=d; if(!d){ box.innerHTML=""; return; }
  if(!selTr.length&&!selTaf.length){ box.innerHTML=`<div class="hint">${t("pickTr")}</div>`; return; }
  const useTr=showTrBox&&selTr.length, useTaf=showTafBox&&selTaf.length;
  if(!useTr&&!useTaf){ box.innerHTML=`<div class="hint">☐</div>`; return; }
  const seen=[]; for(let l=1;l<=15;l++) for(const w of d.lines[l]||[]){ const k=w.s+":"+w.a; if(!seen.includes(k)) seen.push(k); }
  const rows=await Promise.all(seen.map(async k=>{ const [s,a]=k.split(":").map(Number);
    const [tr,tf]=await Promise.all([useTr?srcAll("tr",s,a):[],useTaf?srcAll("taf",s,a):[]]);
    return `<div class="tv" data-s="${s}" data-a="${a}"><b>${ar(s)}:${ar(a)}</b>${srcHtml(tr)}${tf.length?`<div class="tfh">${t("tafsir")}</div>${srcHtml(tf,"taf")}`:""}</div>`; }));
  if(lastTransD===d) box.innerHTML=rows.join("");
}
function turn(dir){ // dir=+1 next
  const step = mode==="spread"?2:1;
  page=Math.max(1,Math.min(mode==="spread"?603:604,page+dir*step)); render();
}
addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&(e.key==="+"||e.key==="="||e.key==="-")){ e.preventDefault(); fscale=Math.max(70,Math.min(170,fscale+(e.key==="-"?-5:5))); SV("fscale",fscale); applyScale(); fitStage(); return; } if(e.target.tagName==="INPUT"||e.target.tagName==="SELECT") return; if(e.key==="ArrowLeft") turn(1); if(e.key==="ArrowRight") turn(-1); });
document.addEventListener("click",e=>{
  const w=e.target.closest(".w,.tv"); if(w) play(+w.dataset.s,+w.dataset.a);
});

// ---------- toolbar ----------
$("#btnFull").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();

// ---------- modal helper ----------
function modal(html,wide){ closeModal(); const m=document.createElement("div"); m.id="modal"; m.innerHTML=`<div class="mb${wide===true?" wide":(wide?" "+wide:"")}">${html}</div>`;
  m.onclick=e=>{ if(e.target===m) closeModal(); }; document.body.appendChild(m); return m.firstChild; }
const closeModal=()=>$("#modal")?.remove();

// list rows with a download icon
const row=(key,label,extra="")=>`<div class="ri" data-k="${key}"><span class="rl">${label}${extra}</span><button class="dli" data-dl="${key}" title="${t("dl")}">${DL_ICON}</button><small class="st"></small></div>`;
async function dlEdition(ed,st){
  if(ed.startsWith("tz:")){ try{ await tzLoad(ed.slice(3)); st.textContent=t("done"); }catch(e){ st.textContent=t("failed"); st.title=errText(e); console.error("tanzil download",errText(e)); } return; }
  let ok=0,f=0,first=""; for(let s=1;s<=114;s++){ try{ await cfetch(ED_URL(ed,s)); ok++; }catch(e){ f++; first=first||errText(e); } st.textContent=`${ar(s)}/${ar(114)}`; }
  st.textContent=f?`${t("failed")} ${ar(f)}`:t("done"); if(f){ st.title=first; console.error("translation download",first); }
}
async function dlReciter(dir,say){   // downloads every ayah of the current surah for this reciter
  const ch=await loadChapters(), n=ch[cur.s]?.v||SURAHS[cur.s-1].v; let f=0,first="";
  for(let a=1;a<=n;a++){ try{ await cfetch("https://everyayah.com/data/"+dir+"/"+pad(cur.s)+pad(a)+".mp3"); }catch(e){ f++; first=first||errText(e); } say(`${ar(a)}/${ar(n)}`); }
  say(f?`${t("failed")} ${ar(f)}`:t("done")); if(f){ console.error("audio download",first); lastDlError=first; } return !f;
}
let lastDlError="";
// ---------- player ----------
const AUDIO=()=>"https://everyayah.com/data/"+RECITERS[rIdx].dir+"/";
async function play(s,a){
  cur={s,a}; const url=AUDIO()+pad(s)+pad(a)+".mp3";
  const hit=await cpeek(url);
  audio.src = hit ? URL.createObjectURL(await hit.blob()) : url; audio.playbackRate=speeds[si]; audio.play();
  $("#pTitle").textContent=`${SURAHS[s-1]?.n||""} · ${ar(s)}:${ar(a)} · ${RECITERS[rIdx].ar}`; showFav();
  document.querySelectorAll(".on").forEach(x=>x.classList.remove("on"));
  document.querySelectorAll(`[data-s="${s}"][data-a="${a}"]`).forEach(x=>x.classList.add("on"));
}
const fmt=t=>isFinite(t)?ar(Math.floor(t/60)+":"+pad(Math.floor(t%60),2)):"٠:٠٠";
$("#pPlay").onclick=()=>audio.paused?(audio.src?audio.play():play(cur.s,cur.a)):audio.pause();
$("#pNext").onclick=()=>play(cur.s,cur.a+1);
$("#pPrev").onclick=()=>play(cur.s,Math.max(1,cur.a-1));
$("#pRepeat").onclick=e=>{ repeat=!repeat; e.currentTarget.classList.toggle("act",repeat); };
$("#pSpeed").onclick=e=>{ si=(si+1)%speeds.length; audio.playbackRate=speeds[si]; e.currentTarget.textContent=speeds[si]+"×"; };
$("#pVol").oninput=e=>audio.volume=+e.target.value; audio.volume=.6;
audio.ontimeupdate=()=>{ $("#tCur").textContent=fmt(audio.currentTime); $("#tDur").textContent=fmt(audio.duration); if(audio.duration) $("#pSeek").value=audio.currentTime/audio.duration*1000; };
$("#pSeek").oninput=e=>{ if(audio.duration) audio.currentTime=e.target.value/1000*audio.duration; };
audio.onended=()=>repeat?audio.play():play(cur.s,cur.a+1);
$("#pDl").onclick=async e=>{ const b=e.currentTarget, ttl=$("#pTitle"), keep=ttl.textContent; b.disabled=true;
  const ok=await dlReciter(RECITERS[rIdx].dir,n=>ttl.textContent=`${t("dl")} · ${n}`);
  b.disabled=false; b.classList.toggle("act",ok); setTimeout(()=>ttl.textContent=keep,1800); };
applyScale(); applyTrFont(); applyLang(); render();

$("#pDel").onclick=async()=>{ const pre=AUDIO()+pad(cur.s);
  if(TAURI) await TAURI.invoke("cache_delete",{prefix:pre}); else { const c=await caches.open("quran-v1"); for(const k of await c.keys()) if(k.url.startsWith(pre)) c.delete(k); } };
let favs=new Set(LS("favs",[]));
if(TAURI) TAURI.invoke("fav_list").then(l=>{ favs=new Set(l.map(([s,a])=>s+":"+a)); showFav(); }).catch(()=>{});
function showFav(){ $("#pFav").classList.toggle("act",favs.has(cur.s+":"+cur.a)); }
$("#pFav").onclick=async()=>{ const k=cur.s+":"+cur.a;
  if(TAURI){ const on=await TAURI.invoke("fav_toggle",{surah:cur.s,ayah:cur.a}); on?favs.add(k):favs.delete(k); }
  else { favs.has(k)?favs.delete(k):favs.add(k); SV("favs",[...favs]); }
  showFav(); };
