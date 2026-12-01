// settings.js — one dialog with tabs; it replaces the old right-hand icons (view mode, theme, translation, surah list, reciters)
const MUSIC=`<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2.5"/><circle cx="17" cy="16" r="2.5"/></svg>`;
const MOON=`<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>`;
const TABS=[["appearance","assets/icons/theme.png","appearance"],["translation","assets/icons/language.png","translation"],["tafsir","assets/icons/tafsir.png","tafsir"],
            ["surahs","assets/icons/mushaf.png","surahs"],["reciters",null,"reciter"],["general","assets/icons/settings.png","general"]];
const TAF_ED=TAF_BASE+"/editions.json";   // free, no login, no rate limit (MIT)
let showTip=LS("showTip",false);
const SIZES=[12,13,14,15,16,17,18,20,22,24,26,28,30,32];
/** <option>s for the Translation / Tafsir drop-downs: uploaded files + whatever is ticked; "⋯" opens the tab for more */
const srcOptions=kind=>{ const sel=kind==="tr"?selTr:selTaf, ids=[...new Set([...USRC.filter(u=>u.kind===kind).map(u=>u.id),...sel])];
  return `<option value="">${t("none")}</option>`+(sel.length>1?`<option value="__multi__" selected>${t("several")} (${sel.length})</option>`:"")
    +ids.map(id=>`<option value="${esc0(id)}"${sel.length===1&&sel[0]===id?" selected":""}>${esc0(srcName(kind,id))}</option>`).join("")+`<option value="__more__">⋯ ${t("online")}</option>`; };
let setTab="appearance";

function openSettings(tab){
  if(tab) setTab=tab;
  const box=modal(`<nav class="tabs">${TABS.map(([k,ic,lb])=>`<button class="tab${k===setTab?" sel":""}" data-k="${k}">${ic?`<img src="${ic}" alt="">`:MUSIC}<span>${t(lb)}</span></button>`).join("")}</nav><section class="tbody" id="tbody"></section>`,"set");
  box.querySelector(".tabs").onclick=e=>{ const k=e.target.closest(".tab")?.dataset.k; if(k) showTab(k); };
  showTab(setTab);
}
function showTab(k){
  setTab=k; document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("sel",b.dataset.k===k));
  const body=$("#tbody"); body.innerHTML=""; body.scrollTop=0; ({appearance:tabAppearance,translation:b=>tabSources(b,"tr"),tafsir:b=>tabSources(b,"taf"),surahs:tabSurahs,reciters:tabReciters,general:tabGeneral})[k](body);
}

function tabAppearance(b){
  b.innerHTML=`<h3>${t("appearance")}</h3>
   <label>${t("view")}</label>
   <div class="seg" id="sView"><button data-m="spread" class="${mode==="spread"?"sel":""}"><img src="assets/icons/mushaf.png" alt=""><span>${t("spread")}</span></button>
     <button data-m="single" class="${mode==="single"?"sel":""}"><img src="assets/icons/tafsir.png" alt=""><span>${t("single")}</span></button></div>
   <label>${t("theme")}</label>
   <div class="seg" id="sTheme"><button data-d="0" class="${dark?"":"sel"}"><img src="assets/icons/theme.png" alt=""><span>${t("light")}</span></button>
     <button data-d="1" class="${dark?"sel":""}">${MOON}<span>${t("dark")}</span></button></div>
   <label>${t("flip")}</label>
   <div class="seg" id="sFlip"><button data-f="normal" class="${FLIP_WANTED?"":"sel"}">${t("flipNormal")}</button><button data-f="book" class="${FLIP_WANTED?"sel":""}">${t("flipBook")}</button></div>
   <small class="err" id="sFlipMsg"></small>
   <fieldset class="sidecfg"><legend>${t("sideContent")}</legend>
     <div class="row"><label>${t("fontFamily")}</label><select id="sdFont">${FONT_ORDER.map(k=>`<option value="${k}"${trFont===k?" selected":""}>${k==="system"?t("system"):UIFONTS[k].label}</option>`).join("")}</select>
       <label>${t("size")}</label><select id="sdSize" class="narrow">${SIZES.map(n=>`<option${n===trSize?" selected":""}>${n}</option>`).join("")}</select></div>
     <div class="row"><label>${t("translation")}</label><select id="sdTr">${srcOptions("tr")}</select></div>
     <div class="row"><label>${t("tafsir")}</label><select id="sdTaf">${srcOptions("taf")}</select></div>
     <div class="row checks"><label><input type="checkbox" id="sdShowTr"${showTrBox?" checked":""}> ${t("translation")}</label><label><input type="checkbox" id="sdShowTaf"${showTafBox?" checked":""}> ${t("tafsir")}</label></div>
     <div class="fprev" id="fPrev" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ — به نام خداوند بخشنده مهربان · In the name of God</div><small class="err" id="fMsg"></small>
   </fieldset>
   <label>${t("fsize")}: <b id="sFv">${fscale}%</b></label><input type="range" id="sFs" min="70" max="170" step="5" value="${fscale}">
   <label>${t("hl")}</label><div class="sw">${HL.map(c=>`<i data-c="${c}" style="background:${c}"${c===hl?' class="sel"':""}></i>`).join("")}</div>`;
  $("#sView").onclick=e=>{ const m=e.target.closest("button")?.dataset.m; if(!m) return; mode=m; render();
    document.querySelectorAll("#sView button").forEach(x=>x.classList.toggle("sel",x.dataset.m===m)); };
  $("#sTheme").onclick=e=>{ const d=e.target.closest("button")?.dataset.d; if(d===undefined) return; dark=d==="1"; SV("dark",dark); render();
    document.querySelectorAll("#sTheme button").forEach(x=>x.classList.toggle("sel",(x.dataset.d==="1")===dark)); };
  $("#sFlip").onclick=e=>{ const f=e.target.closest("button")?.dataset.f; if(!f) return;
    if(f==="book"&&!TURN_OK){ $("#sFlipMsg").textContent=t("flipMissing"); return; }
    SV("flip",f); setTimeout(()=>location.reload(),300); };                // the page structure changes, so restart the view
  if(TURN_MISSING) $("#sFlipMsg").textContent=t("flipMissing");
  const showFont=async()=>{ $("#fPrev").style.fontFamily=trFont==="system"?"system-ui":`"${UIFONTS[trFont].family}",system-ui`; $("#fPrev").style.fontSize=trSize+"px"; $("#fMsg").textContent="";
    if(trFont!=="system"){ const r=await loadUiFont(trFont); if(!r.ok&&$("#fMsg")) $("#fMsg").textContent=t("fontFail")+"\n"+r.err; } };
  $("#sdFont").onchange=e=>{ trFont=e.target.value; SV("trFont",trFont); applyTrFont(); showFont(); };
  $("#sdSize").onchange=e=>{ trSize=+e.target.value; SV("trSize",trSize); applyTrFont(); showFont(); };
  const onSrc=kind=>e=>{ const v=e.target.value; if(v==="__more__"){ openSettings(kind==="tr"?"translation":"tafsir"); return; } if(v==="__multi__") return;
    if(kind==="tr"){ selTr=v?[v]:[]; SV("selTr",selTr); } else { selTaf=v?[v]:[]; SV("selTaf",selTaf); } refreshTrans(); };
  $("#sdTr").onchange=onSrc("tr"); $("#sdTaf").onchange=onSrc("taf");
  $("#sdShowTr").onchange=e=>{ showTrBox=e.target.checked; SV("showTrBox",showTrBox); buildTransBar(); refreshTrans(); };
  $("#sdShowTaf").onchange=e=>{ showTafBox=e.target.checked; SV("showTafBox",showTafBox); buildTransBar(); refreshTrans(); };
  showFont();
  $("#sFs").oninput=e=>{ fscale=+e.target.value; SV("fscale",fscale); $("#sFv").textContent=fscale+"%"; applyScale(); fitStage(); };
  b.querySelector(".sw").onclick=e=>{ const c=e.target.dataset.c; if(!c) return; hl=c; SV("hl",hl); setHl(); document.querySelectorAll(".sw i").forEach(i=>i.classList.toggle("sel",i.dataset.c===c)); };
}

async function dlTafsir(slug,st){
  let f=0,first=""; for(let n=1;n<=114;n++){ try{ await cfetch(`${TAF_BASE}/${slug}/${n}.json`); }catch(e){ f++; first=first||errText(e); } st.textContent=`${ar(n)}/${ar(114)}`; }
  st.textContent=f?`${t("failed")} ${ar(f)}`:t("done"); if(f){ st.title=first; console.error("tafsir download",first); }
}
// ----- Tanzil (https://tanzil.net/trans/) is the primary source; jsDelivr lists are added when reachable -----
const TZ_LANG={fa:"Persian",ku:"Kurdish",en:"English",ar:"Arabic",tr:"Turkish",ur:"Urdu",az:"Azerbaijani",ru:"Russian",id:"Indonesian",de:"German",fr:"French",es:"Spanish",bn:"Bengali",hi:"Hindi",zh:"Chinese",ms:"Malay",nl:"Dutch",it:"Italian",sv:"Swedish",sq:"Albanian",bs:"Bosnian",ps:"Pashto",sd:"Sindhi",ta:"Tamil",th:"Thai",tg:"Tajik",tt:"Tatar",uz:"Uzbek",ug:"Uyghur",so:"Somali",sw:"Swahili",ha:"Hausa",ml:"Malayalam",ja:"Japanese",ko:"Korean",pt:"Portuguese",pl:"Polish",ro:"Romanian",no:"Norwegian",cs:"Czech",dv:"Divehi",ber:"Berber",ku2:"Kurdish"};
const TZ_FALLBACK=[["fa.makarem","Makarem Shirazi"],["fa.ansarian","Ansarian"],["fa.fooladvand","Fooladvand"],["fa.khorramdel","Khorramdel"],["fa.ayati","Ayati"],["fa.gharaati","Gharaati"],["fa.mojtabavi","Mojtabavi"],["fa.sadeqi","Sadeqi"],["fa.bahrampour","Bahrampour"],["fa.hedayatfar","Hedayatfar"],["fa.safavi","Safavi"],
  ["ku.asan","Kurdish — Asan"],["en.sahih","Saheeh International"],["en.yusufali","Yusuf Ali"],["en.pickthall","Pickthall"],["en.shakir","Shakir"],["en.arberry","Arberry"],["en.hilali","Hilali & Khan"],["en.itani","Talal Itani"],
  ["tr.diyanet","Diyanet İşleri"],["tr.yazir","Elmalılı Hamdi Yazır"],["ur.jalandhry","Jalandhry"],["ur.maududi","Maududi"],["az.mammadaliyev","Mammadaliyev & Bunyadov"],["ar.muyassar","Tafsir Al-Muyassar"],["ar.jalalayn","Tafsir Al-Jalalayn"]];
const isTzTafsir=(id,name)=>/^ar\.(muyassar|jalalayn)$/.test(id)||/tafs[ei]r/i.test(name||"");
async function tzEntries(){
  let list=null;
  try{ const html=await (await cfetch(TZ_LIST)).text(), seen={}, out=[]; let m;
    const re=/href="[^"]*?(?:\/trans\/|transID=)([a-z]{2,3}\.[\w-]+)[^"]*"[^>]*>([^<]*)</gi;
    while((m=re.exec(html))) if(!seen[m[1]]){ seen[m[1]]=1; out.push([m[1],m[2].trim()||m[1]]); }
    if(out.length>=10) list=out; else await cdel(TZ_LIST);
  }catch(e){}
  return (list||TZ_FALLBACK).map(([id,name])=>({k:"tz:"+id,name,author:"Tanzil",language:TZ_LANG[id.split(".")[0]]||id.split(".")[0].toUpperCase(),taf:isTzTafsir(id,name)}));
}
/** Translation (kind "tr") and Tafsir (kind "taf") tabs: upload your own JSON files, tick what should be shown, optional online sources below. */
async function tabSources(b,kind){
  const tr=kind==="tr", sel=()=>tr?selTr:selTaf, key=tr?"selTr":"selTaf";
  const save=()=>{ SV(key,sel()); SV("srcname",SRCNAME); render(); };
  b.innerHTML=`<h3>${t(tr?"translation":"tafsir")}</h3>
   <div class="upbar"><button class="pri" id="upBtn">⬆ ${t("upload")}</button><input type="file" id="upIn" accept=".json,.txt,application/json,text/plain" multiple hidden><small>${t("uploadHint")}</small></div>
   <small class="err" id="upErr"></small>
   <label>${t("myFiles")}</label><div id="myList"></div>
   <label>${t("online")}</label><select id="lg"></select><div id="eds" class="list">…</div><small class="err" id="edNote"></small>`;
  const row=(id,name,sub,extra="")=>`<label class="src"><input type="checkbox" class="cb" data-id="${esc0(id)}"${sel().includes(id)?" checked":""}><span class="rl">${esc0(name)} <small>${sub}</small></span>${extra}</label>`;
  const drawMine=()=>{ const mine=USRC.filter(u=>u.kind===kind);
    $("#myList").innerHTML=mine.length?mine.map(u=>row(u.id,u.name,`${ar(u.n)} ${t("ayahs")}`,`<button class="x" data-rm="${u.id}" title="${t("del")}">×</button>`)).join(""):`<div class="hint2">${t("empty")}</div>`; };
  drawMine();
  $("#upBtn").onclick=()=>$("#upIn").click();
  $("#upIn").onchange=async e=>{ const bad=await importSourceFiles([...e.target.files],kind); e.target.value=""; $("#upErr").textContent=bad.join("\n"); drawMine(); render(); };
  const onTick=e=>{ const cb=e.target.closest(".cb"); if(!cb) return; const id=cb.dataset.id, l=sel();
    if(cb.checked){ if(!l.includes(id)) l.push(id); const o=cb.closest(".src").dataset.name; if(o) SRCNAME[kind+":"+id]=o; } else { const i=l.indexOf(id); if(i>=0) l.splice(i,1); }
    save(); };
  $("#myList").onclick=async e=>{ const rm=e.target.closest("[data-rm]"); if(!rm) return; e.preventDefault(); await removeUserSource(rm.dataset.rm); drawMine(); render(); };
  $("#myList").onchange=onTick;

  // ---- online sources (Tanzil first, jsDelivr second) ----
  let eds=(await tzEntries()).filter(e=>e.taf===!tr), note="";
  try{
    if(!tr){ const j=await (await cfetch(TAF_ED)).json(); const arr=Array.isArray(j)?j:(j.editions||Object.values(j));
      eds=eds.concat(arr.map(x=>({k:x.slug,name:x.name||x.slug,author:x.author_name||"",language:(x.language_name||"other").replace(/^./,c=>c.toUpperCase())}))); }
    else { const all=await (await cfetch(ED_LIST)).json(); eds=eds.concat(Object.entries(all).map(([k,v])=>({k,name:v.name||k,author:v.author||"",language:v.language}))); }
  }catch(e){ note="jsDelivr: "+errText(e); }
  if(!$("#eds")) return;
  $("#edNote").textContent=note;
  const pref=["Persian","Kurdish","English","Arabic","Urdu","Turkish","Azerbaijani"];
  const langs=[...new Set(eds.map(e=>e.language))].sort((x,y)=>(pref.indexOf(x)<0?99:pref.indexOf(x))-(pref.indexOf(y)<0?99:pref.indexOf(y)));
  $("#lg").innerHTML=langs.map(l=>`<option>${l}</option>`).join("");
  const first=eds.find(e=>sel().includes(e.k)); if(first) $("#lg").value=first.language;
  const draw=()=>{ const l=$("#lg").value;
    $("#eds").innerHTML=eds.filter(e=>e.language===l).map(e=>row(e.k,e.name,e.author,`<button class="dli" data-dl="${e.k}" title="${t("dl")}">${DL_ICON}</button><small class="st"></small>`).replace('<label class="src"',`<label class="src" data-name="${esc0(e.name)}"`)).join(""); };
  $("#lg").onchange=draw; draw();
  $("#eds").onchange=onTick;
  $("#eds").onclick=e=>{ const d=e.target.closest(".dli"); if(!d) return; e.preventDefault(); const k=d.dataset.dl;
    (tr||k.startsWith("tz:")?dlEdition:dlTafsir)(k,d.parentNode.querySelector(".st")); };
}

function tabSurahs(b){
  b.innerHTML=`<h3>${t("surahs")}</h3><input id="sq" type="search" placeholder="${t("search")}"><div id="sg" class="grid"></div>`;
  const draw=q=>{ $("#sg").innerHTML=SURAHS.map((s,i)=>({s,i:i+1})).filter(x=>!q||x.s.n.includes(q)||String(x.i)===q).map(({s,i})=>
    `<div class="card${i===cur.s?" sel":""}" data-n="${i}"><span class="num"><b>${ar(i)}</b></span><div class="cn">${s.n}</div><small>${ar(s.v)} ${t("ayahs")}</small></div>`).join(""); };
  draw(""); $("#sq").oninput=e=>draw(e.target.value.trim()); $("#sq").focus();
  $("#sg").onclick=e=>{ const c=e.target.closest(".card"); if(!c) return; const n=+c.dataset.n;
    cur={s:n,a:1}; autoCur=false; hlOn=false; markCur(); closeModal(); go(SURAHS[n-1].p,false); syncNav();
    $("#pTitle").textContent=`${SURAHS[n-1].n} · ${ar(n)}:${ar(1)} · ${RECITERS[rIdx].ar}`; };
}

function tabReciters(b){
  b.innerHTML=`<h3>${t("reciter")}</h3><div id="rcs" class="grid">`+RECITERS.map((r,i)=>`<div class="card${i===rIdx?" sel":""}" data-k="${i}">
      <div class="cn">${r.ar}</div><small>${r.kb?r.kb+" kbps":""}</small>
      <button class="dli" data-dl="${i}" title="${t("dlRec")}">${DL_ICON}</button><small class="st"></small></div>`).join("")+`</div>`;
  $("#rcs").onclick=e=>{
    const d=e.target.closest(".dli"); if(d){ dlReciter(RECITERS[+d.dataset.dl].dir,n=>d.parentNode.querySelector(".st").textContent=n); return; }
    const k=e.target.closest(".card")?.dataset.k; if(k===undefined) return; rIdx=+k; SV("reciter",rIdx); closeModal();
    $("#pTitle").textContent=`${SURAHS[cur.s-1].n} · ${ar(cur.s)}:${ar(cur.a)} · ${RECITERS[rIdx].ar}`; if(!audio.paused) play(cur.s,cur.a); };
}

const pool=async(items,n,fn)=>{ let i=0; await Promise.all(Array.from({length:n},async()=>{ while(i<items.length) await fn(items[i++]); })); };
async function diag(url){
  try{ if(TAURI) return await TAURI.invoke("net_diag",{url});
       const r=await fetch(url); return `HTTP ${r.status}`; }
  catch(e){ return errText(e)+(TAURI?"":" — browser (CORS/network)"); }
}
const PAGE_URL=p=>`${API}/verses/by_page/${p}?words=true&word_fields=code_v1,line_number&per_page=50&mushaf=2`;
async function downloadAll(say){
  const pages=[...Array(604).keys()].map(i=>i+1); let fOk=0,fBad=0,pOk=0,pBad=0,fErr="",pErr="",dead=false;
  const show=()=>say(`${t("fonts")}: ${ar(fOk)}/${ar(604)}${fBad?` (${t("failed")} ${ar(fBad)})`:""}  ·  ${t("pages")}: ${ar(pOk)}/${ar(604)}${pBad?` (${t("failed")} ${ar(pBad)})`:""}`,(fOk+fBad+pOk+pBad)/12.08,fErr||pErr);
  await pool(pages,6,async p=>{ try{ await cfetch(FONT_CDN(p)); fOk++; }catch(e){ fBad++; fErr=fErr||errText(e); } show(); });   // fonts never depend on the page data
  let streak=0;
  for(const p of pages){
    try{ const l=await fetch(`data/pages/${p}.json`); if(l.ok){ pOk++; show(); continue; } }catch(e){}
    try{ await cfetch(PAGE_URL(p)); pOk++; streak=0; }catch(e){ pBad++; pErr=pErr||errText(e); if(++streak>=3&&pOk===0){ dead=true; break; } }
    show(); await sleep(120);
  }
  say(`${t("fonts")}: ${ar(fOk)}/${ar(604)}${fBad?` (${t("failed")} ${ar(fBad)})`:""}  ·  ${t("pages")}: ${ar(pOk)}/${ar(604)}${pBad?` (${t("failed")} ${ar(pBad)})`:""}`,100,(dead?t("noData")+"\n":"")+(fErr||pErr));
}
function tabGeneral(b){
  b.innerHTML=`<h3>${t("general")}</h3>
   <label>${t("lang")}</label><div class="chips" id="sLang">${Object.entries(LANGS).map(([k,v])=>`<button class="chip${k===lang?" sel":""}" data-k="${k}">${v}</button>`).join("")}</div>
   <label>${t("offline")}</label><button class="pri" id="sDl" style="align-self:flex-start">${t("dlAll")}</button><div id="sPg" class="prog"><i></i></div><small id="sTx"></small><pre id="sEr" class="err"></pre>
   <small class="cr">Translations &amp; tafsir: <b>Tanzil.net</b> (non-commercial, CC&nbsp;BY&nbsp;3.0) · Quran fonts: Quran Foundation · audio: EveryAyah.com</small>
   <label>${t("diag")}</label><button class="chip" id="sDiag" style="align-self:flex-start">${t("diag")}</button><div id="sDo" class="diag"></div>`;
  $("#sLang").onclick=e=>{ const k=e.target.dataset.k; if(!k) return; lang=k; SV("lang",lang); applyLang(); openSettings("general"); };
  $("#sDl").onclick=async e=>{ e.currentTarget.disabled=true;
    await downloadAll((txt,pct,err)=>{ if(!$("#sTx")) return; $("#sTx").textContent=txt; $("#sPg i").style.width=Math.min(100,pct)+"%"; $("#sEr").textContent=err||""; });
    const bt=$("#sDl"); if(bt) bt.disabled=false; };
  $("#sDiag").onclick=async()=>{
    const tests=[["everyayah (audio)","https://everyayah.com/data/MaherAlMuaiqly128kbps/001001.mp3"],["QCF fonts",FONT_CDN(1)],["Tanzil (translations)",TZ_URLS("en.sahih")[0]],["translations (jsDelivr)",ED_LIST],["tafsir",TAF_ED],["page data (quran.com v4)",PAGE_URL(1)]];
    $("#sDo").innerHTML=tests.map(([n])=>`<div>… ${n}</div>`).join("");
    const out=[]; for(const [n,u] of tests){ const r=await diag(u); out.push(`<div class="${/^(OK|HTTP 2)/.test(r)?"ok":"bad"}"><b>${/^(OK|HTTP 2)/.test(r)?"✓":"✗"} ${n}</b><br><small>${esc0(r)}</small></div>`); $("#sDo").innerHTML=out.join(""); } };
}

$("#btnSettings").onclick=()=>openSettings();
$("#pReciter").onclick=()=>openSettings("reciters");
$("#pTitle").onclick=()=>openSettings("surahs");
applyLang();
