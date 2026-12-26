
const D = window.__D;if(window.__LITE_TAG){(function(){var U="data/full-"+window.__LITE_TAG+".json",LD=null,SI=searchIndex;window.__LITE=true;
function full(){if(!LD){LD=fetch(U).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(F){for(var k in F.packs)D.packs[k]=F.packs[k];["timeline","timelineUK","journey","profiles","checklistSeed"].forEach(function(k){if(!F[k])return;if(k==="journey"&&D[k]&&typeof D[k]==="object"&&!Array.isArray(D[k])&&typeof F[k]==="object"&&!Array.isArray(F[k])){Object.keys(D[k]).forEach(function(x){delete D[k][x]});Object.assign(D[k],F[k]);}else D[k]=F[k];});window.__LITE=false;SI.v=null;var q=document.getElementById("q");if(q&&q.value)q.dispatchEvent(new Event("input",{bubbles:true}));}).catch(function(){LD=null;});}return LD||Promise.reject();}
window.__fullData=full;
searchIndex=function(){if(window.__LITE){full();return[];}return SI();};
var NV=navigate;navigate=function(r){if(window.__LITE&&r&&r.page!=="home"){var a=document.getElementById("app");if(a&&!a.firstChild)a.innerHTML='<p style="text-align:center;padding:30vh 0;color:#888">Loading…</p>';var p=full();if(p&&p.then)p.then(function(){NV(r)},function(){location.reload()});return;}NV(r);};
document.addEventListener("focusin",function(e){if(e.target&&e.target.id==="q"&&window.__LITE)full();});})();}
const PACKS = D.packs;
const ORDER = ["buffett", "munger", "lynch"];
const SOON = [];
const DAY = 86400000;
const QWORD = {buffett:"Buffett", munger:"Munger", lynch:"Lynch"};

/* ---------------- state ---------------- */
function todayISO(){ return new Date().toISOString().slice(0,10); }
const DEFAULT = () => ({
  progress:{start:todayISO(), weeks:{}, letters:{}, path:{}, packs:{}},
  notes:{}, bookmarks:{}, cards:{},
  rules:D.checklistSeed.map((t,i)=>({id:"r"+(i+1),text:t,src:"Starter rule",on:false})),
});
const DOCS = ["progress","notes","bookmarks","cards","rules"];
let S = DEFAULT();
let store = {db:null, uid:null, mode:"local"};
function lsGet(){ try{ const v=localStorage.getItem("bls-state"); return v?JSON.parse(v):null; }catch(e){ return null; } }
function lsSet(){ try{ localStorage.setItem("bls-state", JSON.stringify(S)); }catch(e){} }
function normalise(){ const p=S.progress; p.weeks=p.weeks||{}; p.letters=p.letters||{}; p.path=p.path||{}; p.packs=p.packs||{}; S.notes=S.notes||{}; S.bookmarks=S.bookmarks||{}; S.cards=S.cards||{}; S.rules=S.rules||[]; }
const local = lsGet(); if(local) S = Object.assign(DEFAULT(), local); normalise();

let UI = {scale:1, theme:"auto", welcomed:false};
try{ const u=localStorage.getItem("bls-ui"); if(u) UI=Object.assign(UI, JSON.parse(u)); }catch(e){}
function saveUI(){ try{ localStorage.setItem("bls-ui", JSON.stringify(UI)); }catch(e){} }
function applyUI(){
  document.documentElement.style.setProperty("--scale", UI.scale);
  if(UI.theme==="auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", UI.theme);
  
}
applyUI();

const pending = {}, writing = {};
function touch(doc){ lsSet(); setSave("Saving…"); clearTimeout(pending[doc]); pending[doc]=setTimeout(()=>flush(doc), 1200); }
async function flush(doc){
  if(!store.db || !store.uid){ setSave("Saved on this device"); return; }
  if(writing[doc]){ pending[doc]=setTimeout(()=>flush(doc), 600); return; }
  writing[doc]=true;
  try{ await store.db.doc("data/users/"+store.uid+"/"+doc).set({v:JSON.stringify(S[doc]), at:Date.now()}); setSave("Saved to your account"); }
  catch(e){
    if(e && e.code==="unavailable") setTimeout(()=>flush(doc), 1500);
    else if(e && e.code==="quota_exceeded") setSave("Account storage full — saved on this device only");
    else { store.db=null; setSave("Saved on this device"); }
  } finally { writing[doc]=false; }
}
function setSave(t){ const el=document.getElementById("saveState"); if(el) el.textContent=t; }
async function connect(){
  try{
    if(!window.claude || !window.claude.use) return;
    const db = await window.claude.use("db"); const user = await window.claude.use("user");
    if(!db || !user) return;
    const uid = await user.id(); if(!uid) return;
    store = {db, uid, mode:"account"};
    let found=false;
    for(const doc of DOCS){
      const snap = await db.doc("data/users/"+uid+"/"+doc).get();
      if(snap.exists){ found=true; try{ S[doc]=JSON.parse(snap.data().v); }catch(e){} }
    }
    normalise();
    if(!found){ for(const doc of DOCS) await flush(doc); }
    lsSet(); setSave(store.db?"Saved to your account":"Saved on this device"); render();
  }catch(e){ setSave("Saved on this device"); }
}

/* ---------------- pack context ---------------- */
let CUR = "buffett";
const P = () => PACKS[CUR];
function PR(){ if(CUR==="buffett") return S.progress; return S.progress.packs[CUR] || (S.progress.packs[CUR]={start:todayISO(), weeks:{}, letters:{}, path:{}}); }
function NK(k){ return CUR==="buffett" ? k : CUR+":"+k; }
function BK(id){ return CUR==="buffett" ? id : CUR+":"+id; }
function CK(id){ return CUR==="buffett" ? "c-"+id : CUR+":c-"+id; }
function inPack(cardId){ return CUR==="buffett" ? cardId.startsWith("c-") : cardId.startsWith(CUR+":"); }
function R(view){ return "#" + (CUR==="buffett" ? "" : CUR+"-") + view; }
function unitHref(key){ return R(P().unitRoute+"-"+key); }
function themeHref(num){ return R("theme-"+num); }
const IDX = {};
function idx(){ if(IDX[CUR]) return IDX[CUR]; const p=P();
  const o = {theme:Object.fromEntries(p.themes.map(t=>[t.id,t])), quote:Object.fromEntries(p.quotes.map(q=>[q.id,q])),
    mist:Object.fromEntries(p.mistakes.map(m=>[m.id,m])), unit:Object.fromEntries(p.units.map(u=>[u.key,u]))};
  return IDX[CUR]=o; }

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
function esc(s){ return String(s).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
function strip(s){ return String(s).replace(/<[^>]*>/g,""); }
function toast(t){ const el=$("#toast"); el.textContent=t; el.classList.add("show"); clearTimeout(toast.t); toast.t=setTimeout(()=>el.classList.remove("show"),1800); }
function weekNow(){ const s=new Date(PR().start+"T00:00:00"); const d=Math.floor((Date.now()-s)/DAY); return Math.min(12, Math.max(1, Math.floor(d/7)+1)); }
function synTag(){ return '<span class="tag syn" title="Written in our own words">Summary</span>'; }
function wordTag(pid){ return `<span class="tag wb">${QWORD[pid||CUR]}</span>`; }
function unitChip(key){ const u=idx().unit[key]; return u?u.chip:key; }
function unitLinks(n){ return n.units.length ? n.units.map(k=>`<a class="chip" href="${unitHref(k)}">${esc(unitChip(k))}</a>`).join("") : `<span class="chip">${esc(n.tags)}</span>`; }
function hrefFor(pid, view){ return "#" + (pid==="buffett" ? "" : pid+"-") + view; }
function today(){ const d=new Date(); d.setHours(0,0,0,0); return d.getTime(); }
function sentences(t){ return String(t).replace(/([.!?])\s+(?=[A-Z“"])/g,"$1\u0001").split("\u0001").filter(Boolean); }
function bl(items, cls="bl"){ return `<ul class="${cls}">${items.map(i=>`<li>${i}</li>`).join("")}</ul>`; }

/* one idea, as a bullet with its source chips and two actions */
function ideaItem(id){ const n=P().nuggets[id]; if(!n) return ""; const bm=!!S.bookmarks[BK(id)];
  return `<li class="idea"><div class="itx"><b>${esc(n.lead)}</b> ${esc(n.text)}</div>
  <div class="imeta"><span class="src">${unitLinks(n)}</span><span class="iact"><button class="ab ${bm?"on":""}" data-bm="${id}" aria-pressed="${bm}">${bm?"★ Saved":"☆ Save"}</button><button class="ab" data-addrule="${id}">＋ Rule</button></span></div></li>`; }
function ideas(ids){ return ids.length ? `<ul class="ideas">${ids.map(ideaItem).join("")}</ul>` : ""; }

function quoteBlock(qid){ const q=idx().quote[qid]; if(!q) return ""; const bm=!!S.bookmarks[BK(qid)]; const th=idx().theme[q.theme];
  return `<blockquote class="q"><span class="qt">“${esc(q.text)}”</span><cite>${wordTag()} <span>${esc(q.label)}</span> <a href="${themeHref(th.num)}">Ch. ${th.num}</a> <button class="ab ${bm?"on":""}" data-bm="${qid}" aria-pressed="${bm}">${bm?"★ Saved":"☆ Save"}</button></cite></blockquote>`; }

/* tables: 3+ columns stack into labelled cards on phones */
function tbl(head, rows, opt={}){ const stack = opt.stack ?? head.length>=3;
  return `<div class="tw"><table class="t${stack?" stack":""}${opt.cls?" "+opt.cls:""}">${opt.nohead?"":`<thead><tr>${head.map(h=>`<th>${h}</th>`).join("")}</tr></thead>`}<tbody>${
    rows.map(r=>`<tr${r.cls?` class="${r.cls}"`:""}>${(r.cells||r).map((c,i)=>`<td data-label="${esc(strip(head[i]||""))}"${i===0&&opt.lead?' class="lead"':""}>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`; }
function kv(rows){ return `<div class="tw"><table class="t kv"><tbody>${rows.map(([a,b])=>`<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join("")}</tbody></table></div>`; }

/* note boxes: collapsed until you tap "Write", open when they hold text */
const OPEN = new Set(); let FOCUSNEXT = null;
function noteBox(key,label,ph){ const k=NK(key), v=S.notes[k]||"", has=!!v.trim(), open=has||OPEN.has(k);
  return `<details class="nb" data-nk="${esc(k)}" ${open?"open":""}><summary><span class="nbq">${esc(label)}</span><span class="nbh">${has?"✎ Edit":"✎ Write"}</span></summary><textarea id="n-${esc(k)}" data-note="${esc(k)}" placeholder="${esc(ph||"Your answer")}">${esc(v)}</textarea></details>`; }
function askBox(title, items){ return `<div class="ask"><div class="box-h">${esc(title)}</div>${items.join("")}</div>`; }
function mineBox(title, items){ return `<div class="minebox"><div class="box-h"><span class="tag mine">Mine</span> ${esc(title)}</div>${items.join("")}</div>`; }
function legend(){ return `<div class="legend">${synTag()}<span>our words</span>${wordTag()}<span>his exact words</span><span class="tag mine">Mine</span><span>your notes</span></div>`; }
function pager(prev, next){ if(!prev && !next) return ""; return `<nav class="pager">${prev?`<a href="${prev[0]}"><small>Previous</small>${esc(prev[1])}</a>`:"<span></span>"}${next?`<a class="nx" href="${next[0]}"><small>Next</small>${esc(next[1])}</a>`:"<span></span>"}</nav>`; }
function sec(n, title, body){ return `<section class="sec"><div class="sec-h"><span class="sn">${n}</span>${esc(title)}</div>${body}</section>`; }

/* ---------------- diagrams ---------------- */
function svg(h, body){ return `<svg viewBox="0 0 400 ${h}" role="img" aria-hidden="true">${body}</svg>`; }
function T(x,y,t,cls="",anchor="start",extra=""){ return `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}" ${extra}>${esc(t)}</text>`; }
function delay(i,step=.12){ return `style="animation-delay:${(i*step).toFixed(2)}s"`; }
const DIAG = {
  savings(){ const cols=[["GREAT","See's Candies",18,70],["GOOD","FlightSafety",62,40],["GRUESOME","Airlines",70,8]]; let b="";
    cols.forEach(([lab,ex,cap,ret],i)=>{ const x0=i*133+67, base=138;
      b+=`<line x1="${x0-58}" y1="${base}" x2="${x0+58}" y2="${base}" class="lr"/>`;
      b+=`<rect x="${x0-34}" y="${base-cap*1.4}" width="30" height="${cap*1.4}" class="ol gy" ${delay(i)}/>`;
      b+=`<rect x="${x0+4}" y="${base-ret*1.4}" width="30" height="${Math.max(ret*1.4,2)}" class="acc gy" ${delay(i+.5)}/>`;
      b+=T(x0,16,lab,"b a","middle")+T(x0-19,155,"capital","s","middle")+T(x0+19,155,"return","s","middle")+T(x0,180,ex,"dsp","middle"); });
    return svg(188,b); },
  aesop(){ let b=""; const qs=["How sure are the birds in the bush?","When will they come, and how many?","What does a safe bond pay meanwhile?"];
    qs.forEach((q,i)=>{ const y=i*36; b+=`<rect x="0" y="${y}" width="400" height="28" rx="6" class="soft fd" ${delay(i)}/>`+T(200,y+19,q,"","middle"); });
    b+=`<line x1="6" y1="146" x2="394" y2="146" class="lr"/><rect x="170" y="138" width="170" height="16" rx="3" class="acc gx" style="animation-delay:.4s"/>`;
    b+=T(255,132,"value: an honest range","b a","middle")+`<circle cx="70" cy="146" r="6" class="ink pp" style="animation-delay:.8s"/>`+T(70,132,"price","b","middle");
    b+=`<line x1="78" y1="170" x2="166" y2="170" class="ln" stroke-dasharray="4 3"/>`+T(122,192,"margin of safety","dsp","middle");
    return svg(198,b); },
  drops(){ const d=[["1973–75",59.1],["Oct 1987",37.1],["1998–2000",48.9],["2008–09",50.7]]; let b=`<line x1="0" y1="32" x2="400" y2="32" class="ln"/>`;
    d.forEach(([l,v],i)=>{ const x=i*100+50, h=v*2.1; b+=`<rect x="${x-32}" y="32" width="64" height="${h}" class="acc gyt" ${delay(i)}/>`+T(x,32+h-10,"−"+v.toFixed(1)+"%","b w","middle")+T(x,20,l,"s b","middle"); });
    return svg(162,b); },
  friction(){ const d=[["S&P 500 index fund",8.5,1],["Fund-of-funds C",6.5],["Fund-of-funds B",3.6],["Fund-of-funds E",2.4],["Fund-of-funds A",2.0],["Fund-of-funds D",0.3]]; let b="";
    d.forEach(([l,v,hi],i)=>{ const y=i*38, w=v*36; b+=T(0,y+13,l,hi?"b":"");
      b+= `<rect x="0" y="${y+19}" width="${Math.max(w,2)}" height="13" class="${hi?"acc":"ol"} gx" ${delay(i)}/>`+T(Math.max(w,2)+8,y+31,v.toFixed(1)+"%",hi?"b a":"b"); });
    return svg(230,b); },
  zero(){ const parts=["1.20","×","1.35","×","1.15","×","1.40","×","0","=","0"]; const W=p=>p==="0"?36:p.length>1?42:18;
    let x=(400-parts.reduce((s,p)=>s+W(p)+4,0)+4)/2, b="";
    parts.forEach((p,i)=>{ const w=W(p); if(p==="0"){ b+=`<circle cx="${x+18}" cy="34" r="17" class="acc pp" ${delay(i,.09)}/>`+T(x+18,41,"0","dsp b w","middle"); }
      else b+=`<text x="${x+w/2}" y="41" class="dsp fd" text-anchor="middle" ${delay(i,.09)}>${p}</text>`; x+=w+4; });
    return svg(70,b); },
  circle(){ const cx=78, cy=88; let b=`<circle cx="${cx}" cy="${cy}" r="76" class="ol pp"/><circle cx="${cx}" cy="${cy}" r="52" class="soft pp" style="animation-delay:.12s"/><circle cx="${cx}" cy="${cy}" r="26" class="acc pp" style="animation-delay:.24s"/>`;
    const rows=[[cy-40,cx+34,"What I half-know","Most damage is done here."],[cy,cx+20,"What I can value","Act here, in size."],[cy+62,cx+50,"Everything else","Passing costs nothing."]];
    rows.forEach(([y,x0,a,c])=>{ b+=`<line x1="${x0}" y1="${y}" x2="168" y2="${y}" class="lr" stroke-dasharray="3 3"/>`+T(174,y-3,a,"b a")+T(174,y+15,c,"s"); });
    return svg(172,b); },
  ladder(){ const st=[["1","Reinvest in the business"],["2","Buy other businesses"],["3","Buy back shares below value"],["4","Pay a dividend"]]; let b="";
    st.forEach(([n,a],i)=>{ const y=i*44; b+=`<rect x="0" y="${y}" width="400" height="32" rx="6" class="${i?"soft":"acc"} fd" ${delay(i)}/>`+T(14,y+21,n,"b "+(i?"a":"w"))+T(38,y+21,a,i?"":"w b");
      if(i<3) b+=`<path d="M194 ${y+34} l6 7 l6 -7" class="ln"/>`; });
    return svg(164,b); },
  gold(){ const full=290; const g=full*4200/606811; let b="";
    b+=T(0,14,"Index fund, dividends reinvested","b")+`<rect x="0" y="22" width="${full}" height="22" class="acc gx"/>`+T(full+8,38,"$606,811","b a");
    b+=T(0,72,"Gold","b")+`<rect x="0" y="80" width="${Math.max(g,2)}" height="22" class="ink gx" style="animation-delay:.3s"/>`+T(Math.max(g,2)+8,96,"about $4,200","b");
    return svg(108,b); },
  lattice(){ const names=["Mathematics","Physics","Engineering","Biology","Psychology","Economics","Accounting","History"]; const cx=200, cy=100;
    const pos=names.map((n,i)=>{ const a=(-90+i*45)*Math.PI/180; return [cx+150*Math.cos(a), cy+82*Math.sin(a)]; }); let b="";
    pos.forEach((a,i)=>pos.slice(i+1).forEach(c=>{ b+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${c[0].toFixed(1)}" y2="${c[1].toFixed(1)}" class="lr dr" pathLength="1000"/>`; }));
    names.forEach((n,i)=>{ const [x,y]=pos[i]; const w=n.length*7.4+18; b+=`<rect x="${(x-w/2).toFixed(1)}" y="${(y-12).toFixed(1)}" width="${w.toFixed(1)}" height="24" rx="12" class="${i===4?"acc":"card"} pp" ${delay(i,.07)} stroke="var(--accent)"/>`+T(x.toFixed(1),(y+4.5).toFixed(1),n,"s b "+(i===4?"w":"a"),"middle"); });
    return svg(200,b); },
  invert(){ let b=`<path d="M6 36 H392" class="ln dr" pathLength="1000"/><path d="M382 30 l12 6 l-12 6" class="ln"/>`+T(6,20,"FORWARD","s b")+T(200,62,"How do I succeed?","dsp","middle");
    b+=`<path d="M394 106 H8" class="la dr" pathLength="1000" style="animation-delay:.5s"/><path d="M18 100 l-12 6 l12 6" class="la"/>`+T(394,90,"BACKWARD","s b a","end")+T(200,132,"What would make this fail? Avoid that.","dsp a","middle");
    return svg(142,b); },
  lolla(){ const L=["Social proof","Authority","Incentives","Stress","Contrast"]; const cx=300, cy=84; let b="";
    L.forEach((l,i)=>{ const y=12+i*36; b+=T(104,y+5,l,"","end")+`<circle cx="114" cy="${y}" r="3" class="ink"/><path d="M114 ${y} L${cx-36} ${cy}" class="ln dr" pathLength="1000" ${delay(i,.1)}/>`; });
    b+=`<circle cx="${cx}" cy="${cy}" r="36" class="acc pp" style="animation-delay:.7s"/>`+T(cx,cy+5,"EXTREME","s b w","middle")+T(cx,cy+60,"Lollapalooza:","b a","middle")+T(cx,cy+78,"forces combine","s","middle");
    return svg(170,b); },
  web(){ const cx=90, cy=74, r=58; const pts=[...Array(6)].map((_,k)=>[cx+r*Math.cos((90+k*60)*Math.PI/180), cy+r*Math.sin((90+k*60)*Math.PI/180)]); let b="";
    pts.forEach((a,i)=>pts.slice(i+1).forEach(c=>{ b+=`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${c[0].toFixed(1)}" y2="${c[1].toFixed(1)}" class="la dr" pathLength="1000" style="stroke-width:1.2"/>`; }));
    pts.forEach(([x,y],i)=>{ b+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" class="card pp" stroke="var(--accent)" stroke-width="2" ${delay(i,.08)}/>`; });
    b+=T(cx,160,"Deserved trust","b a","middle")+T(cx,178,"few rules, strong ties","s","middle");
    for(let k=0;k<6;k++) b+=`<rect x="240" y="${22+k*19}" width="120" height="13" class="ol fd" ${delay(k,.1)}/>`;
    b+=T(300,160,"Thick procedure","b","middle")+T(300,178,"the costly substitute","s","middle");
    return svg(184,b); },
  wiser(){ const n=60, g=1.06, top=Math.pow(g,n)-1; let d="M8 150";
    for(let i=1;i<=n;i++){ d+=` L${(8+i*6.4).toFixed(1)} ${(150-(Math.pow(g,i)-1)/top*118).toFixed(1)}`; }
    let b=`<line x1="8" y1="150" x2="394" y2="150" class="lr"/><path d="${d}" class="la dr" pathLength="1000"/>`;
    b+=T(8,22,"A little wiser each day","b a")+T(8,42,"Small steps, kept up for years, add up.","s")+T(394,168,"years →","s","end");
    return svg(174,b); },
  punch(){ let b=`<rect x="2" y="2" width="396" height="100" rx="8" class="ol"/>`+T(16,22,"LIFETIME INVESTMENT TICKET","s b a"); const used=[2,9,13];
    for(let i=0;i<20;i++){ const r=Math.floor(i/10), k=i%10; const x=38+k*36, y=46+r*34; b+=`<circle cx="${x}" cy="${y}" r="11" class="${used.includes(i)?"acc pp":"card"}" stroke="var(--ink)" stroke-width="1.2" ${used.includes(i)?delay(used.indexOf(i)+1,.25):""}/>`; }
    b+=T(200,128,"Twenty slots, for life.","dsp b","middle")+T(200,148,"Each used with care, each big enough to matter.","s","middle");
    return svg(156,b); },
  coke(){ const st=[["2.92 trillion","servings a year","by 2034"],["× about 4¢","profit per","serving"],["≈ $117 billion","profit","a year"]]; let b="";
    st.forEach(([a,c,e],i)=>{ const x=i*138, hi=i===2; b+=`<rect x="${x}" y="0" width="124" height="80" rx="6" class="${hi?"acc":"soft"} fd" ${delay(i,.25)}/>`+T(x+62,32,a,"b "+(hi?"w":""),"middle")+T(x+62,54,c,"s "+(hi?"w":""),"middle")+T(x+62,70,e,"s "+(hi?"w":""),"middle"); });
    return svg(82,b); },
  drag(){ const rows=[["Real return before costs",5],["All-in costs",-3],["Annual spending",-5],["Change in real value",-3]]; const z=200, sc=26; let b=`<line x1="${z}" y1="0" x2="${z}" y2="176" class="lr"/>`;
    rows.forEach(([l,v],i)=>{ const y=i*44; b+=T(v>=0?z+4:z-4,y+13,l,i===3?"b":"",v>=0?"start":"end");
      const cls=i===0?"acc":(i===3?"bad":"ink");
      if(v>=0) b+=`<rect x="${z}" y="${y+19}" width="${v*sc}" height="16" class="${cls} gx" ${delay(i)}/>`+T(z+v*sc+6,y+32,"+"+v+"%","b");
      else b+=`<rect x="${z+v*sc}" y="${y+19}" width="${-v*sc}" height="16" class="${cls} gxr" ${delay(i)}/>`+T(z+v*sc-6,y+32,"−"+(-v)+"%","b","end"); });
    return svg(178,b); },
  dollops(){ let b=""; const n=10; for(let i=0;i<n;i++){ const h=(i+1)*10; b+=`<rect x="${i*31}" y="${144-h}" width="25" height="${h}" class="${i===n-1?"acc":"soft"} gy" ${delay(i,.07)}/>`; }
    b+=T(0,18,"Each step looks too small to matter.","dsp")+T(322,96,"Together:","b a")+T(322,114,"a large","s")+T(322,130,"deception","s");
    return svg(150,b); },
  setback(){ const p=[0,10,6,22,30,-4,12,26,34,20,40,52,46,60,72]; const X=i=>8+i*27, Y=v=>146-(v+4)*1.6; let d=`M${X(0)} ${Y(p[0])}`; p.slice(1).forEach((v,i)=>d+=` L${X(i+1)} ${Y(v)}`);
    let b=`<line x1="4" y1="${Y(0)}" x2="396" y2="${Y(0)}" class="lr"/><path d="${d}" class="la dr" pathLength="1000"/>`;
    [[5,"an unfair blow",18],[9,"another",20]].forEach(([i,l,o])=>{ b+=`<circle cx="${X(i)}" cy="${Y(p[i])}" r="5" class="card pp" stroke="var(--ink)" style="animation-delay:1s"/>`+T(X(i),Y(p[i])+o,l,"s b","middle"); });
    return svg(172,b); },
  hub(){ const cx=200, cy=88, rx=168, ry=72; let b="";
    for(let i=0;i<12;i++){ const a=(i*30+15)*Math.PI/180, x=cx+rx*Math.cos(a), y=cy+ry*Math.sin(a); b+=`<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="lr dr" pathLength="1000"/><rect x="${(x-15).toFixed(1)}" y="${(y-9).toFixed(1)}" width="30" height="18" rx="3" class="ol pp" ${delay(i,.05)}/>`; }
    b+=`<rect x="${cx-26}" y="${cy-14}" width="52" height="28" rx="4" class="acc"/>`+T(cx,cy+5,"HQ","b w","middle");
    return svg(178,b); },
};
function diagram(t){ if(!t.diagram || !DIAG[t.diagram]) return ""; return `<figure class="dg">${DIAG[t.diagram]()}<figcaption>${esc(t.caption)}</figcaption></figure>`; }


/* ---------------- About me: lesson cards (Dec 2026: lessons only, no record) ---------------- */
const J = D.journey;
const KIND = {kept:["✓","Kept the rule"], broke:["✗","Broke the rule"], risk:["!","Risk I carry now"]};
const JF = {kind:"all", open:null};
function lessonCard(L, focus){ const [ic,lab]=KIND[L.kind]; const r=L.rule;
  const q = r.quote ? (()=>{ const pk=PACKS[r.pack]; const qq=pk.quotes.find(x=>x.id===r.quote); return qq?`<p class="jq">“${esc(qq.text)}” <span class="small muted">${esc(pk.short)}, ${esc(qq.label)}</span></p>`:""; })() : "";
  const link = r.pack ? `<a class="chip" href="${hrefFor(r.pack,"theme-"+PACKS[r.pack].themes.find(t=>t.id===r.theme).num)}">${esc(PACKS[r.pack].short)} · Ch. ${PACKS[r.pack].themes.find(t=>t.id===r.theme).num}: ${esc(PACKS[r.pack].themes.find(t=>t.id===r.theme).title)}</a>` : "";
  return `<article class="jl ${L.kind}${focus?" focus":""}" id="jl-${L.id}">
    <div class="jl-top"><span class="jk">${ic}</span><span class="small"><b>${esc(lab)}</b> · ${L.y[0]===L.y[1]?L.y[0]:L.y[0]+" to "+L.y[1]}</span></div>
    <h3>${esc(L.title)}</h3>${bl(L.facts.map(esc))}
    <div class="jr"><div class="box-h">The rule · ${esc(r.who)}</div><p>${synTag()} ${esc(r.text)}</p>${q}${link}</div>
    <p class="jnow"><b>What I do now:</b> ${esc(L.now)}</p></article>`; }

/* ---------------- Peter Lynch: the hands-on stock picker ---------------- */
const LY = () => PACKS.lynch;
const LT = {sorter:{i:0,pick:null,right:0,n:0,order:null}, perfect:{t:new Set(), a:new Set()}, peg:{pe:20,g:20,y:1}, tenbag:{ten:1,dbl:2,zero:3},
  cocktail:0, silly:{i:0,pick:null,right:0,n:0,order:null}, drillKind:"fast", drillT:null, drillLeft:120};
const TOOLS = [
  ["sorter","Six kinds game","Sort twelve invented companies into his six kinds","t4","▦"],
  ["perfect","Perfect-stock checklist","Tick his 13 traits and 5 warning signs","t5","✓"],
  ["peg","Quick price check","The P/E against growth, his rule of thumb","t7","⚖"],
  ["drill","Two-minute drill","Make your case for a company, against the clock","t9","⏱"],
  ["tenbag","Ten-bagger maths","See how a few winners carry many losers","t10","★"],
  ["cocktail","Cocktail-party gauge","His half-joking four stages of a market","t11","☕"],
  ["silly","Silly or sensible?","Spot the dangerous things people say about stocks","t12","?"],
];
function shuffle(n){ const a=[...Array(n).keys()]; for(let i=n-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function toolCard(id, inner){ const t=TOOLS.find(x=>x[0]===id); return `<div class="ltool" id="tool-${id}"><div class="ltool-h"><span class="lic">${t[4]}</span><span><b>${esc(t[1])}</b><span class="small muted d">${esc(t[2])}</span></span></div>${inner}</div>`; }
function toolHTML(id){ const f={sorter:tSorter,perfect:tPerfect,peg:tPeg,drill:tDrill,tenbag:tTenbag,cocktail:tCocktail,silly:tSilly}[id]; return f?toolCard(id, f()):""; }

/* six kinds game */
function tSorter(){ const p=LY(), S_=LT.sorter; if(!S_.order) S_.order=shuffle(p.scenarios.length);
  if(S_.i>=S_.order.length) return `<div class="lscore"><b>${S_.right} of ${S_.n}</b> sorted the way he would.</div><p class="small">Real companies are rarely this tidy, and they move between kinds over time. The point is to know what you own before you buy.</p><button class="btn" data-ls="restart">Play again</button>`;
  const sc=p.scenarios[S_.order[S_.i]], done=S_.pick!==null, K=id=>p.kinds.find(k=>k.id===id);
  return `<div class="lprog"><span>Company ${S_.i+1} of ${S_.order.length}</span><span>Score ${S_.right}/${S_.n}</span></div>
  <p class="lcase">${esc(sc.text)}</p>
  <div class="lopts">${p.kinds.map(k=>{ let c=""; if(done){ if(k.id===sc.ans) c="right"; else if(k.id===S_.pick) c="wrong"; } return `<button data-lk="${k.id}" class="${c}" ${done?"disabled":""}>${esc(k.name)}</button>`; }).join("")}</div>
  ${done?`<div class="lfb ${S_.pick===sc.ans?"ok":"no"}"><b>${S_.pick===sc.ans?"✓ Right:":"Not quite: it's"} ${esc(K(sc.ans).name)}.</b> ${esc(sc.why)}
    <div class="small"><b>Expect:</b> ${esc(K(sc.ans).expect)}. <b>He'd think of selling:</b> ${esc(K(sc.ans).sell.toLowerCase())}.</div></div>
    <button class="btn" data-ls="next">Next company</button>`:`<p class="note">Invented companies; tap the kind you think fits.</p>`}`; }
/* perfect-stock checklist */
function tPerfect(){ const p=LY(), P_=LT.perfect, n=P_.t.size, w=P_.a.size;
  const verdict = n===0&&w===0 ? "Think of one company and tick everything that is true of it."
    : w>=2 ? "Several of the warning signs he steered clear of. He would probably walk away."
    : w===1 ? "One warning sign. Find out whether it is a deal-breaker before going further."
    : n>=7 ? "Plenty of what he liked and no warning signs. Now check the earnings, the numbers and the balance sheet."
    : n>=4 ? "Some of his favourite traits. Keep digging."
    : "Few of his traits so far. That doesn't rule it out, but it isn't his kind of stock yet.";
  return `<div class="box-h">His 13 traits</div><div class="lchecks">${p.traits.map((t,i)=>`<button data-lt="${i}" class="${P_.t.has(i)?"on":""}" aria-pressed="${P_.t.has(i)}"><span class="lck">${P_.t.has(i)?"✓":i+1}</span>${esc(t)}</button>`).join("")}</div>
  <div class="box-h" style="margin-top:10px">Warning signs he avoided</div><div class="lchecks bad">${p.avoid.map((t,i)=>`<button data-la="${i}" class="${P_.a.has(i)?"on":""}" aria-pressed="${P_.a.has(i)}"><span class="lck">${P_.a.has(i)?"!":"·"}</span>${esc(t)}</button>`).join("")}</div>
  <div class="lmeter"><div><b>${n}</b>/13 traits<div class="bar"><i style="width:${n/13*100}%"></i></div></div><div><b class="${w?"warn":""}">${w}</b>/5 warnings<div class="bar warnbar"><i style="width:${w/5*100}%"></i></div></div></div>
  <p class="verdict">${esc(verdict)}</p>${n||w?`<button class="btn ghost" data-lclear="perfect">Clear</button>`:""}`; }
/* quick price check */
function pegOut(){ const {pe,g,y}=LT.peg; if(!(pe>0)||!(g>0)) return `<p class="note">Enter a P/E and a growth rate above zero.</p>`;
  const peg=pe/g, lr=(g+y)/pe; const pv = peg<=0.5?"very attractive by his rule":peg<=1?"fair or better":peg<2?"getting expensive":"very unattractive by his rule";
  const lv = lr<1?"poor":lr<1.5?"below okay":lr<2?"okay":"what he was looking for";
  const pos=Math.min(3,lr)/3*100;
  return `<div class="lpeg"><div class="stat"><b>${peg.toFixed(2)}</b><span>P/E ÷ growth: ${pv}</span></div><div class="stat"><b>${lr.toFixed(2)}</b><span>(growth + yield) ÷ P/E: ${lv}</span></div></div>
  <div class="lgauge"><div class="lgz"><i class="z1"></i><i class="z2"></i><i class="z3"></i></div><span class="lneedle" style="left:${pos}%"></span><div class="lgl"><span>0</span><span>1 poor</span><span>1.5 okay</span><span>2+ good</span><span>3</span></div></div>`; }
function tPeg(){ const {pe,g,y}=LT.peg; const f=(id,l,v,step)=>`<label class="lnum"><span>${l}</span><span class="lstep"><button data-lp="${id}" data-d="-${step}" aria-label="Less">−</button><input type="number" inputmode="decimal" id="peg-${id}" value="${v}" step="${step}" min="0"><button data-lp="${id}" data-d="${step}" aria-label="More">+</button></span></label>`;
  return `<div class="lnums">${f("pe","P/E ratio",pe,1)}${f("g","Earnings growth, % a year",g,1)}${f("y","Dividend yield, %",y,0.5)}</div><div id="pegOut">${pegOut()}</div>
  <p class="note">A first screen only. Growth rates are guesses about the future, and he used these numbers alongside the story and the balance sheet, never alone.</p>`; }
/* two-minute drill */
const DRILL_HINT = {slow:"Is the dividend safe and rising? How long has it been raised? Is the P/E low?", stalwart:"What is the P/E compared with its usual range? Has it already risen a lot? What could speed up growth?",
  fast:"Where can it still expand? Is growth speeding up or slowing? Can it repeat its success in new places?", cyclical:"Where are we in the cycle? Are stocks of goods and demand rising or falling?",
  turnaround:"How is it fixing itself: cutting costs, selling divisions, paying down debt? Can it survive while it does?", asset:"What are the hidden assets, what are they worth, and is debt eating into them?"};
function tDrill(){ const p=LY(), m=Math.floor(LT.drillLeft/60), s=String(LT.drillLeft%60).padStart(2,"0");
  const box=(k,l,ph)=>{ const key=NK("drill-"+k); return `<label class="lbl" for="d-${k}">${l}</label><textarea id="d-${k}" data-note="${esc(key)}" rows="3" placeholder="${esc(ph)}">${esc(S.notes[key]||"")}</textarea>`; };
  return `<label class="lbl" for="drillKind">Which kind of stock is it?</label><select id="drillKind">${p.kinds.map(k=>`<option value="${k.id}" ${k.id===LT.drillKind?"selected":""}>${esc(k.name)}</option>`).join("")}</select>
  <p class="lhint"><b>Ask yourself:</b> ${esc(DRILL_HINT[LT.drillKind])} <span class="muted small">(Prompts in our words, based on his examples.)</span></p>
  ${box("why","1. Why I'm interested","The reasons, in plain words")}${box("need","2. What has to happen for it to succeed","The one or two things that must go right")}${box("risk","3. What could go wrong","The pitfalls in its path")}
  <div class="lclock"><span id="drillClock" class="${LT.drillT?"run":""}">${m}:${s}</span><button class="btn" data-ld="${LT.drillT?"stop":"start"}">${LT.drillT?"Stop":"Start the 2-minute clock"}</button><button class="btn ghost" data-ld="reset">Reset</button></div>
  <p class="note">Say it out loud, to yourself or someone else, before the clock runs out. Your words are saved privately with your notes.</p>`; }
function drillTick(){ LT.drillLeft=Math.max(0,LT.drillLeft-1); const el=document.getElementById("drillClock"); if(el) el.textContent=Math.floor(LT.drillLeft/60)+":"+String(LT.drillLeft%60).padStart(2,"0");
  if(LT.drillLeft===0){ clearInterval(LT.drillT); LT.drillT=null; toast("Time! Could you explain it?"); render(); } }
/* ten-bagger maths */
function tTenbag(){ const T_=LT.tenbag, flat=10-T_.ten-T_.dbl-T_.zero, mult=(T_.ten*10+T_.dbl*2+flat)/10, ann=(Math.pow(mult,1/10)-1)*100;
  const slots=[...Array(T_.ten).fill("ten"),...Array(T_.dbl).fill("dbl"),...Array(Math.max(0,flat)).fill("flat"),...Array(T_.zero).fill("zero")];
  const lab={ten:"10×",dbl:"2×",flat:"1×",zero:"0"};
  const st=(id,l,v,max)=>`<div class="lnum"><span>${l}</span><span class="lstep"><button data-lb="${id}" data-d="-1" aria-label="Fewer" ${v<=0?"disabled":""}>−</button><b class="lval">${v}</b><button data-lb="${id}" data-d="1" aria-label="More" ${flat<=0||v>=max?"disabled":""}>+</button></span></div>`;
  return `<p class="small" style="margin-top:0">Ten stocks, held ten years. Choose what happens to them; the rest go nowhere.</p>
  <div class="lnums">${st("ten","Ten-baggers (10×)",T_.ten,5)}${st("dbl","Doubles (2×)",T_.dbl,8)}${st("zero","Total losses (go to zero)",T_.zero,9)}</div>
  <div class="lslots">${slots.map((s,i)=>`<span class="ls ${s}" style="animation-delay:${i*0.04}s">${lab[s]}</span>`).join("")}</div>
  <div class="lpeg"><div class="stat"><b>${mult.toFixed(2)}×</b><span>the whole portfolio after ten years</span></div><div class="stat"><b>${ann>=0?"+":""}${ann.toFixed(1)}%</b><span>a year</span></div></div>
  <p class="verdict">${T_.ten&&T_.zero>=T_.ten?`${T_.zero} total loss${T_.zero>1?"es":""}, and still ${mult>=1?"ahead":"behind"}: one ten-bagger can carry a lot of mistakes.`:T_.ten?"A few ten-baggers do most of the work, which is why he let them run.":"No ten-baggers: everything rests on avoiding losses."}</p>
  <p class="note">Simple illustration of his point. Real results also depend on what you paid, when you bought and how much you put in each stock.</p>`; }
/* cocktail-party gauge */
function tCocktail(){ const p=LY(), k=LT.cocktail, st=p.cocktail[k];
  const R=[150,118,62,58][k], guests=8; let g="";
  for(let i=0;i<guests;i++){ const a=(i/guests)*Math.PI*2+0.3, x=200+R*Math.cos(a), y=95+R*0.52*Math.sin(a);
    g+=`<g class="lguest" style="transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)"><circle r="9" class="${k>=2?"acc":"soft"}"/>${k===3&&i%2===0?`<text y="-14" class="s b" text-anchor="middle">tip!</text>`:k===2&&i%3===0?`<text y="-14" class="s b" text-anchor="middle">?</text>`:""}</g>`; }
  const svg_=`<svg viewBox="0 0 400 190" role="img" aria-label="${esc(st[0])}">${g}<circle cx="200" cy="95" r="16" class="ink"/><text x="200" y="100" class="s b w" text-anchor="middle">PL</text></svg>`;
  return `<div class="chips">${p.cocktail.map((c,i)=>`<button data-lc="${i}" class="${i===k?"on":""}">${esc(c[0])}</button>`).join("")}</div>
  <figure class="dg lparty">${svg_}</figure>
  <div class="lstagebox"><div class="lprog"><span><b>${esc(st[0])}</b></span><span>Market since stage one: <b>${esc(st[1])}</b></span></div><p>${esc(st[2])}</p><p class="small muted">${esc(st[3])}</p></div>
  <p class="note">He told this as a joke and said he did not use it to predict the market. He kept buying good companies at sensible prices whatever the party talk.</p>`; }
/* silly or sensible */
function tSilly(){ const p=LY(), Q=LT.silly; if(!Q.order) Q.order=shuffle(p.silly.length);
  if(Q.i>=Q.order.length) return `<div class="lscore"><b>${Q.right} of ${Q.n}</b> spotted.</div><button class="btn" data-lq="restart">Play again</button>`;
  const it=p.silly[Q.order[Q.i]], done=Q.pick!==null, ok=done && (Q.pick==="sense")===it.ok;
  return `<div class="lprog"><span>Saying ${Q.i+1} of ${Q.order.length}</span><span>Score ${Q.right}/${Q.n}</span></div>
  <p class="lsay">“${esc(it.text)}”</p>
  <div class="lopts two"><button data-lq="silly" class="${done?(!it.ok?"right":Q.pick==="silly"?"wrong":""):""}" ${done?"disabled":""}>Silly</button><button data-lq="sense" class="${done?(it.ok?"right":Q.pick==="sense"?"wrong":""):""}" ${done?"disabled":""}>Sensible</button></div>
  ${done?`<div class="lfb ${ok?"ok":"no"}"><b>${ok?"✓ Right.":"Not quite."} ${it.ok?"Sensible.":"Silly."}</b> ${esc(it.why)}</div><button class="btn" data-lq="next">Next saying</button>`:`<p class="note">The silly ones are from his list of the silliest things people say about stock prices, reworded slightly.</p>`}`; }

/* views */
function lyStageOf(t){ return LY().stages.findIndex(s=>s.id===t.stage); }
function lyPathCrumb(t){ const st=LY().stages, i=lyStageOf(t); return `<div class="lcrumb">${st.map((s,k)=>`<a href="#lynch-themes" class="${k===i?"on":k<i?"past":""}" title="${esc(s.name)}"><i>${k+1}</i><span>${esc(s.name)}</span></a>`).join("")}</div>`; }
function vLynchThemes(){ const p=LY(); const th=n=>p.themes.find(t=>t.num===n);
  return `<span class="eyebrow">Peter Lynch · his method</span><h2>The stock-picker's path</h2><p class="lede">Five steps, in the order he worked: get ready, find it, check it, tell it, own it. Each step has its chapters and a tool to try.</p>
  <div class="lpath">${p.stages.map((s,i)=>`<section class="lstage" style="animation-delay:${i*0.08}s"><div class="lnode">${i+1}</div><div class="lbody"><span class="eyebrow">Step ${i+1} · ${esc(s.verb)}</span><h3>${esc(s.name)}</h3><p class="small muted">${esc(s.blurb)}</p>
    ${s.themes.map(n=>{ const t=th(n); return `<a class="tcard" href="${themeHref(n)}"><span class="num">${n}</span><span><b>${esc(t.title)}</b><span class="small muted d">${esc(t.idea)}</span></span></a>`; }).join("")}
    <div class="ltools">${TOOLS.filter(x=>s.themes.includes(+x[3].slice(1))).map(x=>`<a class="chip" href="#lynch-tool-${x[0]}">${x[4]} ${esc(x[1])}</a>`).join("")}</div></div></section>`).join("")}</div>
  <h3>His life in dates</h3>${tbl(["Year","What happened"], p.big.timeline.map(([y,l])=>[`<b>${y}</b>`,esc(l)]), {stack:false, cls:"tl"})}
  <h3>His books</h3><div class="card">${bl(p.big.reading.map(esc))}</div>`; }
function vToolkit(){ return `<span class="eyebrow">Peter Lynch · hands on</span><h2>His toolkit</h2><p class="lede">He learned by doing, so this section lets you do. Each tool is built from one of his rules of thumb.</p>
  <div class="tiles ltiles">${TOOLS.map((t,i)=>`<a class="tile t${i%6+1}" href="#lynch-tool-${t[0]}"><span class="ic">${t[4]}</span><span><b>${esc(t[1])}</b><span class="small d">${esc(t[2])}</span></span></a>`).join("")}<a class="tile t6" href="#lynch-cards"><span class="ic">▣</span><span><b>Flashcards</b><span class="small d">${allCards().length} cards, including his six kinds and 13 traits</span></span></a></div>
  <p class="note">Teaching aids, not valuation models. Nothing here is advice; see About for the full disclaimer.</p>`; }
function vTool(id){ const t=TOOLS.find(x=>x[0]===id); if(!t) return vToolkit(); const th=LY().themes.find(x=>x.id===t[3]);
  return `<a href="#lynch-toolkit" class="back">← All tools</a><span class="eyebrow">Peter Lynch · toolkit</span><h2>${esc(t[1])}</h2>${toolHTML(id)}
  <div class="card grey small">From <a href="${themeHref(th.num)}">Chapter ${th.num}: ${esc(th.title)}</a>. Read the chapter for the ideas behind this tool.</div>`; }
function lyStories(t){ return t.stories&&t.stories.length ? `<h3>From his notebook</h3><div class="lnotes">${t.stories.map((s,i)=>`<div class="lnote" style="--r:${i%2?1.2:-1}deg"><b>${esc(s.t)}</b><p>${esc(s.x)}</p><span class="small muted">${esc(s.src)}</span></div>`).join("")}</div>` : ""; }
function lyStartExtra(){ const p=LY(); return `<div class="lrecord">${p.record.map(([a,b],i)=>`<div class="stat"><b ${i===1?'data-count="29.2" data-suf="%"':i===3?'data-count="28000" data-pre="$1,000 → $" data-fmt="k"':""}>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}</div>
  <figure class="dg">${DIAG.magellan()}<figcaption>Magellan's size under Lynch, on a log scale. The growth came from returns and from new money pouring in.</figcaption></figure>`; }
function countUp(){ if(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll("[data-count]").forEach(el=>{ const to=+el.dataset.count, pre=el.dataset.pre||"", suf=el.dataset.suf||"", k=el.dataset.fmt==="k", t0=performance.now(), d=900;
    const step=now=>{ const f=Math.min(1,(now-t0)/d), v=to*(1-Math.pow(1-f,3)); el.textContent=pre+(k?Math.round(v).toLocaleString("en-US"):v.toFixed(1))+suf; if(f<1) requestAnimationFrame(step); }; requestAnimationFrame(step); }); }

/* Lynch diagrams */
Object.assign(DIAG, {
  lag(){ const rows=[["You and other customers",0],["Staff and suppliers",40],["Local news, small funds",120],["Wall Street analysts",200],["Big institutions",265]]; let b="";
    rows.forEach(([l,x],i)=>{ const y=i*34; b+=T(x,y+12,l,"s b")+`<rect x="${x}" y="${y+16}" width="${392-x}" height="10" rx="5" class="${i===0?"acc":"soft"} gx" ${delay(i,.15)}/>`; });
    b+=`<path d="M0 178 H390" class="ln"/><path d="M382 173 l8 5 l-8 5" class="ln"/>`+T(0,194,"time →","s");
    return svg(198,b); },
  declines(){ let b=""; for(let i=0;i<53;i++){ const r=Math.floor(i/11), c=i%11, big=i<15; b+=`<circle cx="${18+c*33}" cy="${16+r*28}" r="${big?10:8}" class="${big?"acc":"soft"} pp" ${delay(i,.02)}/>`; }
    b+=T(0,166,"53 falls of 10% or more","b")+T(0,184,"15 of them 25% or more (darker)","s");
    return svg(190,b); },
  backyard(){ const pts=[["Home",70,34],["Work",330,34],["Shops",70,124],["Hobbies",330,124]]; let b="";
    pts.forEach(([l,x,y],i)=>{ b+=`<line x1="${x}" y1="${y}" x2="200" y2="79" class="ln dr" pathLength="1000" ${delay(i,.1)}/><rect x="${x-46}" y="${y-15}" width="92" height="30" rx="15" class="soft pp" ${delay(i,.1)}/>`+T(x,y+5,l,"b","middle"); });
    b+=`<circle cx="200" cy="79" r="30" class="acc pp" style="animation-delay:.5s"/>`+T(200,84,"Ideas","b w","middle");
    b+=`<path d="M200 110 V146" class="ln"/><path d="M194 140 l6 7 l6 -7" class="ln"/><rect x="60" y="150" width="280" height="30" rx="8" class="ol fd" style="animation-delay:.8s"/>`+T(200,170,"Then homework: earnings, debt, price","b","middle");
    return svg(186,b); },
  kinds(){ const sc=9; let b=`<line x1="110" y1="4" x2="110" y2="104" class="lr"/>`; const rows=[["Slow grower",2,4],["Stalwart",10,12],["Fast grower",20,25]];
    rows.forEach(([l,a,z],i)=>{ const y=10+i*32; b+=T(102,y+13,l,"b","end")+`<rect x="110" y="${y}" width="${a*sc}" height="18" class="soft gx" ${delay(i)}/><rect x="${110+a*sc}" y="${y}" width="${(z-a)*sc}" height="18" class="acc gx" ${delay(i+.4)}/>`+T(116+z*sc,y+14,a+"–"+z+"%","s b"); });
    b+=T(110,118,"earnings growth a year","s");
    const ic=[["Cyclical","M10 18 Q30 -6 50 18 T90 18"],["Turnaround","M10 2 L50 30 L90 4"],["Asset play","M20 4 H80 V32 H20 Z"]];
    ic.forEach(([l,d],i)=>{ const x=i*134; b+=`<g transform="translate(${x+18},136)"><path d="${d}" class="la dr" pathLength="1000" ${delay(i+2)}/>${l==="Asset play"?`<circle cx="50" cy="18" r="6" class="acc"/>`:""}</g>`+T(x+68,190,l,"b","middle"); });
    return svg(196,b); },
  earnings(){ let e="M10 150", p="M10 158", ey=150; for(let i=1;i<=38;i++){ const x=10+i*10; ey=150-i*3.1; e+=` L${x} ${ey.toFixed(1)}`; p+=` L${x} ${(ey+Math.sin(i*0.9)*16+Math.cos(i*0.37)*10).toFixed(1)}`; }
    const b=`<line x1="10" y1="160" x2="392" y2="160" class="lr"/><path d="${p}" class="ln dr" pathLength="1000" style="stroke-width:1.6"/><path d="${e}" class="la dr" pathLength="1000" style="animation-delay:.3s"/>`+T(14,20,"Earnings","b a")+T(14,38,"Share price","s")+`<line x1="80" y1="16" x2="104" y2="16" class="la"/><line x1="80" y1="34" x2="104" y2="34" class="ln"/>`;
    return svg(166,b); },
  peg(){ const X=v=>10+v/3*380; let b=`<rect x="${X(0)}" y="40" width="${X(.5)-X(0)}" height="22" class="acc gx"/><rect x="${X(.5)}" y="40" width="${X(1)-X(.5)}" height="22" class="soft gx" style="animation-delay:.15s"/><rect x="${X(1)}" y="40" width="${X(2)-X(1)}" height="22" class="ol gx" style="animation-delay:.3s"/><rect x="${X(2)}" y="40" width="${X(3)-X(2)}" height="22" class="bad gx" style="animation-delay:.45s"/>`;
    [[0.5,"half"],[1,"equal"],[2,"double"]].forEach(([v,l])=>{ b+=`<line x1="${X(v)}" y1="34" x2="${X(v)}" y2="68" class="ln"/>`+T(X(v),28,l,"s b","middle"); });
    b+=T(X(.25),86,"very attractive","s","middle")+T(X(.75),86,"fair","s","middle")+T(X(1.5),86,"getting dear","s","middle")+T(X(2.5),86,"very unattractive","s","middle")+T(10,108,"P/E compared with the growth rate","s b");
    return svg(114,b); },
  debtcash(){ let b=`<line x1="10" y1="80" x2="390" y2="80" class="lr"/>`;
    b+=`<rect x="70" y="80" width="80" height="60" class="bad gyt"/>`+T(110,160,"Company A","b","middle")+T(110,176,"$300M of debt","s","middle");
    b+=`<rect x="250" y="${80-40}" width="80" height="40" class="acc gy" style="animation-delay:.3s"/>`+T(290,30,"$200M cash, no debt","s b","middle")+T(290,100,"Company B","b","middle");
    b+=T(200,16,"Both are losing money","b","middle");
    return svg(182,b); },
  clock(){ const cx=200, cy=92, r=70; const arc=(a0,a1)=>{ const p=a=>[cx+r*Math.sin(a*Math.PI/180), cy-r*Math.cos(a*Math.PI/180)]; const [x0,y0]=p(a0), [x1,y1]=p(a1); return `M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`; };
    let b=`<path d="${arc(0,120)}" class="acc pp"/><path d="${arc(120,240)}" class="soft pp" style="animation-delay:.15s"/><path d="${arc(240,360)}" class="ol pp" style="animation-delay:.3s"/><circle cx="${cx}" cy="${cy}" r="24" class="card"/>`+T(cx,cy+5,"2:00","b","middle");
    b+=T(cx+82,48,"1. Why I'm","s b")+T(cx+82,62,"interested","s b")+T(cx+30,182,"2. What has to happen","s b","middle")+T(cx-82,48,"3. What could","s b","end")+T(cx-82,62,"go wrong","s b","end");
    return svg(190,b); },
  asym(){ const z=60, sc=0.36; let b=`<line x1="${z}" y1="4" x2="${z}" y2="96" class="lr"/>`;
    b+=T(z+4,18,"Worst case, any stock","s b")+`<rect x="${z-100*sc*0.15}" y="24" width="${100*sc*0.15}" height="18" class="bad gxr"/>`+T(z+8,38,"−100%","b");
    b+=T(z+4,64,"A ten-bagger","s b")+`<rect x="${z}" y="70" width="${900*sc}" height="18" class="acc gx" style="animation-delay:.3s"/>`+T(z+900*sc-6,84,"+900%","b w","end");
    return svg(100,b); },
  highlow(){ const sc=27; let b=""; [["Every year at the high",10.6,"soft"],["Every year at the low",11.7,"acc"]].forEach(([l,v,c],i)=>{ const y=i*46; b+=T(0,y+13,l,"s b")+`<rect x="0" y="${y+18}" width="${v*sc}" height="18" class="${c} gx" ${delay(i,.3)}/>`+T(v*sc+6,y+32,v+"% a year","b"); }); return svg(92,b); },
  stages(){ const d="M10 160 C 120 158, 150 30, 250 30 S 380 28, 392 28"; let b=`<path d="${d}" class="la dr" pathLength="1000"/>`;
    [["Start-up",30,150],["Fast growth",165,90],["Maturity",270,22],["Saturation",345,22]].forEach(([l,x,y],i)=>{ b+=`<circle cx="${x}" cy="${i===0?156:i===1?96:30}" r="5" class="card pp" stroke="var(--accent)" stroke-width="2" ${delay(i+2,.15)}/>`+T(x,y-(i>1?0:8)+(i>1?-8:0),l,"s b","middle"); });
    b+=T(10,186,"Which stage is your company in now?","s");
    return svg(192,b); },
  magellan(){ const pts=LY().magellan, X=y=>64+(y-1977)/13*320, Y=v=>150-(Math.log10(v*1000)-1)/(Math.log10(14000)-1)*126;
    let b=""; [[0.1,"$100M"],[1,"$1B"],[10,"$10B"]].forEach(([v,l])=>{ b+=`<line x1="62" y1="${Y(v).toFixed(1)}" x2="392" y2="${Y(v).toFixed(1)}" class="lr"/>`+T(56,Y(v)+4,l,"s","end"); });
    const d=pts.map((p,i)=>(i?"L":"M")+X(p[0]).toFixed(1)+" "+Y(p[1]).toFixed(1)).join(" ");
    b+=`<path d="${d}" class="la dr" pathLength="1000" style="stroke-width:3"/>`;
    const lab=[[10,12,"start"],[10,20,"start"],[-12,-10,"end"]], val=["$18–20M","$1B","$14B"];
    pts.forEach((p,i)=>{ const x=X(p[0]), y=Y(p[1]); b+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" class="acc pp" ${delay(i+2,.25)}/>`+T((x+lab[i][0]).toFixed(1),(y+lab[i][1]).toFixed(1),p[2].split(":")[0]+" · "+val[i],"s b",lab[i][2]); });
    return svg(160,b); },
});

/* ================= TIMELINE: Intersection of Lives ================= */
let TL = D.timeline;
const TLO = ["M","B","L"];   /* three slots; each country's timeline puts its own three people in them */
let TLP = {}; TL.people.forEach(p=>{ TLP[p.id]=p; });
/* switch between the USA and UK timelines */
function tlUse(k){ const T = k==="uk" && D.timelineUK ? D.timelineUK : D.timeline; document.documentElement.dataset.tl=T.labels.country; if(TL===T) return;
  TL=T; TLP={}; TL.people.forEach(p=>{ TLP[p.id]=p; }); SKYC=null; tiv.c=null;
  TLS.t=TL.labels.skyT; TLS.lastY=null; TLS.q={order:null,i:0,pick:null,right:0,n:0}; TLS.pop=null;
  TIS.v=TL.invest[0].k; TIS.y0=TL.invest[0].s; TIS.mode="setup"; TIS.path=null; TIS.log=[]; TIS.played=false; }
const tlDeathAge = p => p.died[0]-p.by-((p.died[1]<p.bm||(p.died[1]===p.bm&&p.died[2]<p.bd))?1:0);
function tlLegend(extra){ return TLO.map(id=>`<span class="lg"><i class="d${id}"></i>${esc(TLP[id].short)}</span>`).join("")+(extra?`<span class="lg">${extra}</span>`:""); }
const TLS = {t:D.timeline.labels.skyT, lastY:null, playing:false, raf:0, last:0, acc:0, age:33, pop:null, q:{order:null,i:0,pick:null,right:0,n:0}};
const TKIND = {mkt:"Markets", pol:"Politics", cul:"Culture", tech:"Science & tech", world:"World"};
const TLRM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const IC_T = {
  sky:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.8"/><ellipse cx="12" cy="12" rx="9.6" ry="4.3" transform="rotate(-24 12 12)"/><circle cx="19.4" cy="8.4" r="1.3"/></svg>',
  years:'<svg viewBox="0 0 24 24"><path d="M6 4v16M6 7h12M6 12h8M6 17h11"/></svg>',
  lives:'<svg viewBox="0 0 24 24"><path d="M6 3v18M12 5v16M18 9v12"/><path d="M6 8q3 2 6 0M12 15q3 2 6 0"/></svg>',
  age:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="1.6"/><path d="M12 6.5a5.5 5.5 0 1 1-5.5 5.5M12 3a9 9 0 0 1 9 9"/></svg>',
  storms:'<svg viewBox="0 0 24 24"><path d="M13.5 3 5.5 13.5h5.5L10 21l8.5-11h-5.6z"/></svg>',
};
const tlH = v => "#timeline"+(TL.labels.country==="uk"?"-uk":"")+(v?"-"+v:"");
const tlAge = (id,y) => y - TLP[id].by;
const tlBorn = (id,y) => y >= TLP[id].by;
const tlGone = (id,y) => !!TLP[id].died && y > TLP[id].died[0];
const tlPct = v => (v>0?"+":v<0?"−":"")+Math.abs(v).toFixed(1)+"%";
function tlStage(id,y){ const a=TL.stages[id]; for(let i=a.length-1;i>=0;i--){ if(y>=a[i].a && y<=a[i].b) return a[i]; } return null; }
function tlTerm(list,y){ return list.filter(x=>x.a[0]<=y && (x.b[0]>y || (x.b[0]===y && x.b[1]>1))).map(x=>x.n); }
function tlEra(y){ return TL.eras.find(e=>y>=e.a && y<=e.b) || TL.eras[TL.eras.length-1]; }
function tlT0(id){ const p=TLP[id]; return p.by + (p.bm-1)/12 + (p.bd-1)/365; }
function tlT1(id){ const p=TLP[id]; return p.died ? p.died[0]+(p.died[1]-1)/12+(p.died[2]-1)/365 : TL.end + 10.6/12; }
function tlRange(a,b){ const o=[]; for(let y=a;y<=b;y++) o.push(y); return o; }

/* ---------- small building blocks ---------- */
function tlItem(e){ return `<li class="${e.b?"big":""}">${e.m?`<span class="tm">${esc(e.m)}</span>`:""}${e.k?`<span class="tk k-${e.k}">${TKIND[e.k]}</span>`:""}<span class="tx">${esc(e.t)}</span></li>`; }
function tlAges(y, cls){ return `<div class="tages ${cls||""}">${TLO.map(id=>{ const p=TLP[id]; let v;
    if(!tlBorn(id,y)) v='<i>not born</i>'; else if(tlGone(id,y)) v=`<i>${p.by}–${p.died[0]}</i>`; else { const a=tlAge(id,y); v = a===0 ? '<b>born</b>' : `<b>${a}</b>`; }
    return `<span class="ta a${id}"><span class="tn">${esc(p.short)}</span>${v}</span>`; }).join("")}</div>`; }
function tlLane(id,y,full){ const p=TLP[id];
  if(!tlBorn(id,y)) return "";
  const ev=TL.years[y][id]||[], gone=tlGone(id,y); if(gone && !ev.length) return "";
  const st=gone?null:tlStage(id,y), a=tlAge(id,y), who=gone?`died ${p.died[0]}, remembered`:`${a===0?"born":"age "+a}${st?" · "+esc(st.l):""}`;
  if(!full && !ev.length) return `<div class="lane l${id} quiet"><span class="dot"></span><b>${esc(p.short)}</b><span class="lw">${who}</span></div>`;
  return `<div class="lane l${id}"><div class="lh"><span class="dot"></span><b>${esc(p.short)}</b><span class="lw">${who}</span></div>${ev.length?`<ul class="tev">${ev.map(tlItem).join("")}</ul>`:(full&&st?`<p class="small muted">${esc(st.d)}</p>`:"")}</div>`; }
function tlLaneW(y){ const ev=TL.years[y].W||[]; return ev.length ? `<div class="lane lW"><div class="lh"><span class="dot"></span><b>${esc(TL.labels.world)}</b></div><ul class="tev">${ev.map(tlItem).join("")}</ul></div>` : ""; }
function tlMkt(y){ const o=[], s=TL.mkt[y], c=v=>v>=0?"up":"dn";
  if(s!==undefined) o.push(`<span class="mk">${esc(TL.labels.mkt)} <b class="${c(s)}">${tlPct(s)}</b></span>`); else if(y===TL.end && TL.labels.country==="usa") o.push(`<span class="mk">S&amp;P 500 <b class="up">≈ +10% so far</b></span>`);
  TL.funds.forEach(f=>{ const d=f.data[y]; if(d) o.push(`<span class="mk m${f.c}">${esc(f.chip)} <b class="${c(d[0])}">${tlPct(d[0])}</b></span>`); });
  return o.length ? `<div class="mkts">${o.join("")}</div>` : ""; }
function tlPulse(y){ const rows=[], s=TL.mkt[y], L=TL.labels;
  if(s!==undefined) rows.push([esc(L.mktLong), s, null, "W"]);
  TL.funds.forEach(f=>{ const d=f.data[y]; if(d) rows.push([esc(f.row), d[0], [esc(f.bench), d[1]], f.c]); });
  const head=`<div class="box-h">Market pulse, ${y}</div>`;
  if(!rows.length) return `<div class="pulse">${head}<p class="small">${y===TL.end?esc(TL.mktNow):esc(L.mktStart)}</p></div>`;
  const mx=Math.max(40, ...rows.map(r=>Math.abs(r[1])), ...rows.filter(r=>r[2]).map(r=>Math.abs(r[2][1])));
  const bar=(v,c)=>`<span class="pbar"><i class="${v>=0?"up":"dn"} c${c}" style="${v>=0?"left:50%":"right:50%"};width:${(Math.abs(v)/mx*50).toFixed(1)}%"></i></span>`;
  return `<div class="pulse">${head}${rows.map(([l,v,cmp,c])=>`<div class="pr"><div class="pl"><span>${l}</span><b class="${v>=0?"up":"dn"}">${tlPct(v)}</b></div>${bar(v,c)}${cmp?`<div class="small muted">${cmp[0]}: ${tlPct(cmp[1])}</div>`:""}</div>`).join("")}
    <p class="note">${esc(L.pulseNote)}</p></div>`; }
function tlSrc(years){ const keys=new Set(); years.forEach(y=>TLO.forEach(id=>(TL.years[y][id]||[]).forEach(e=>{ if(e.s) keys.add(e.s); })));
  if(!keys.size) return "";
  return `<div class="tsrc"><div class="box-h">Sources</div>${Array.from(keys).map(k=>{ const s=TL.sources[k]; return s.u?`<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.l)}</a>`:`<span>${esc(s.l)}</span>`; }).join("")}<span class="note">${esc(TL.labels.worldShort||"World")} and world events: the standard historical record.</span></div>`; }
function tlCard(y){ const th=TL.threads[y];
  return `<article class="ycard" id="y${y}"><a class="yh" href="${tlH("y-"+y)}"><span class="yn">${y}</span><span class="yo">Open ›</span></a>${tlAges(y,"sm")}
  ${th?`<p class="thread">${esc(th)}</p>`:""}<div class="lanes">${TLO.map(id=>tlLane(id,y,false)).join("")}${tlLaneW(y)}</div>${tlMkt(y)}</article>`; }
function tlSpark(years, big){ const n=years.length, w=big?360:120, h=big?54:30, bw=w/n, mid=h/2, mx=55;
  const bars=years.map((y,i)=>{ const v=TL.mkt[y]; if(v===undefined) return ""; const bh=Math.max(1, Math.min(mx,Math.abs(v))/mx*(mid-2)); return `<rect x="${(i*bw+bw*.15).toFixed(1)}" y="${(v>=0?mid-bh:mid).toFixed(1)}" width="${(bw*.7).toFixed(1)}" height="${bh.toFixed(1)}" class="${v>=0?"up":"dn"}"/>`; }).join("");
  return `<svg class="spark${big?" big":""}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><line x1="0" x2="${w}" y1="${mid}" y2="${mid}" class="mid"/>${bars}</svg>${big?`<p class="note">Bars: ${esc(TL.labels.mktLong)}, in each year of the chapter.</p>`:""}`; }

/* ---------- the time machine (sky) ---------- */
const SKY = {c:200, r0:24, k:1.66};
function skyXY(t,age){ const th=((t-1920)*36-90)*Math.PI/180, r=SKY.r0+age*SKY.k; return [SKY.c+r*Math.cos(th), SKY.c+r*Math.sin(th), th]; }
let SKYC = null;
function skyCache(){ if(SKYC) return SKYC; SKYC={};
  TLO.forEach(id=>{ const b=tlT0(id), e=tlT1(id), pts=[], cum=[0]; let L=0;
    for(let t=b; t<=e+1e-9; t+=0.1){ const p=skyXY(t,t-b); if(pts.length){ const q=pts[pts.length-1]; L+=Math.hypot(p[0]-q[0],p[1]-q[1]); cum.push(L); } pts.push(p); }
    SKYC[id]={b,e,cum,L,d:"M"+pts.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join("L")}; });
  return SKYC; }
const SKYOFF = {M:6, B:-6, L:6};
function skyPlanet(id,t){ const C=skyCache()[id], [x,y,th]=skyXY(t,t-C.b), o=SKYOFF[id]; return [x - Math.sin(th)*o, y + Math.cos(th)*o]; }
function tlSkySVG(){ const C=skyCache(), t=TLS.t;
  let s=`<svg viewBox="0 0 400 400" class="sky" role="img" aria-label="Time machine: three lives spiralling out from the sun as the years pass">
  <defs><radialGradient id="sunG"><stop offset="0" stop-color="#fff7dc"/><stop offset=".55" stop-color="#f6c45f"/><stop offset="1" stop-color="#de7f37"/></radialGradient>
  <radialGradient id="glowG"><stop offset="0" stop-color="#f6c45f" stop-opacity=".55"/><stop offset="1" stop-color="#f6c45f" stop-opacity="0"/></radialGradient>
  <radialGradient id="discG"><stop offset="0" stop-color="#1b2150" stop-opacity=".85"/><stop offset="1" stop-color="#070a1f" stop-opacity="0"/></radialGradient>
  <linearGradient id="handG" gradientUnits="userSpaceOnUse" x1="200" y1="200" x2="200" y2="4"><stop offset="0" stop-color="#ffe7a8" stop-opacity=".95"/><stop offset="1" stop-color="#ffe7a8" stop-opacity=".05"/></linearGradient>
  <linearGradient id="cometG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8a7a" stop-opacity="0"/><stop offset="1" stop-color="#ffd2c8" stop-opacity=".95"/></linearGradient></defs>
  <circle cx="200" cy="200" r="199" fill="url(#discG)"/>`;
  [25,50,75,100].forEach(a=>{ const r=SKY.r0+a*SKY.k; s+=`<circle cx="200" cy="200" r="${r.toFixed(1)}" class="ring"/><text x="${(200+r*0.707+3).toFixed(1)}" y="${(200+r*0.707+3).toFixed(1)}" class="rl">${a}</text>`; });
  for(let i=0;i<10;i++){ const th=(i*36-90)*Math.PI/180; s+=`<line x1="${(200+186*Math.cos(th)).toFixed(1)}" y1="${(200+186*Math.sin(th)).toFixed(1)}" x2="${(200+194*Math.cos(th)).toFixed(1)}" y2="${(200+194*Math.sin(th)).toFixed(1)}" class="tick"/>`; }
  TLO.forEach(id=>{ s+=`<path d="${C[id].d}" class="trf t${id}"/>`; });
  TLO.forEach(id=>{ s+=`<path id="tr${id}" d="${C[id].d}" class="trl t${id}" stroke-dasharray="0 ${Math.ceil(C[id].L+10)}"/>`; });
  const [mx,my]=skyXY(C.M.e, C.M.e-C.M.b);
  s+=`<g id="memM" class="mem" style="opacity:0"><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="9" class="mh"/><path d="M${mx.toFixed(1)} ${(my-6).toFixed(1)}l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6z" class="ms"/></g>`;
  s+=`<line id="tlHand" x1="200" y1="200" x2="200" y2="6" class="hand"/>`;
  s+=`<circle cx="200" cy="200" r="38" fill="url(#glowG)" class="sunglow"/><circle cx="200" cy="200" r="21" fill="url(#sunG)"/><text id="tlSunY" x="200" y="204" class="suny">${Math.floor(t)}</text>`;
  TLO.forEach(id=>{ s+=`<g id="pl${id}" class="pl p${id}" style="opacity:0"><circle class="flash" r="8"/><circle class="halo" r="12"/><circle class="core" r="7"/><text class="pi" y="2.8">${esc(TLP[id].ini||id)}</text></g>`; });
  s+=`<g id="tlComet" class="comet"><path d="M392 18 L262 148" class="ctail"/><circle cx="262" cy="148" r="3.2" class="chead"/></g><text id="tlCometL" x="8" y="392" class="cl"></text>`;
  return s+`</svg>`; }
function tlSkyUpdate(){ const svg=document.querySelector("svg.sky"); if(!svg) return; const C=skyCache(), t=TLS.t, y=Math.floor(t);
  const th=((t-1920)*36-90)*Math.PI/180, hand=document.getElementById("tlHand");
  hand.setAttribute("x2",(200+192*Math.cos(th)).toFixed(1)); hand.setAttribute("y2",(200+192*Math.sin(th)).toFixed(1));
  document.getElementById("tlSunY").textContent=y;
  TLO.forEach(id=>{ const c=C[id], g=document.getElementById("pl"+id), tr=document.getElementById("tr"+id);
    if(t<c.b){ g.style.opacity=0; tr.setAttribute("stroke-dasharray","0 "+Math.ceil(c.L+10)); return; }
    const i=Math.min(c.cum.length-1, Math.max(0, Math.round((Math.min(t,c.e)-c.b)/0.1)));
    tr.setAttribute("stroke-dasharray", c.cum[i].toFixed(1)+" "+Math.ceil(c.L+10));
    if(t>c.e){ g.style.opacity=0; return; }
    const [px,py]=skyPlanet(id,t); g.setAttribute("transform",`translate(${px.toFixed(1)} ${py.toFixed(1)})`); g.style.opacity=1;
    g.classList.toggle("born", y===TLP[id].by); });
  document.getElementById("memM").style.opacity = t>C.M.e ? 1 : 0;
  const st=TL.storms.find(s=>y>=s.years[0] && y<=s.years[1]), cm=document.getElementById("tlComet");
  cm.classList.toggle("on", !!st); document.getElementById("tlCometL").textContent = st ? "☄ "+st.name : "";
  if(y!==TLS.lastY){ TLS.lastY=y; const n=document.getElementById("tlNow"); if(n) n.innerHTML=tlNowCard(y); const r=document.getElementById("tlRange"); if(r && +r.value!==y) r.value=y; } }
function tlNowCard(y){ const era=tlEra(y);
  const row=id=>{ const p=TLP[id]; let body;
    if(!tlBorn(id,y)) body=`<span class="muted">Not born yet (born ${p.by}).</span>`;
    else if(tlGone(id,y)) body=`<span class="muted">Died in ${p.died[0]}, aged ${tlDeathAge(p)}.</span>`;
    else { const ev=TL.years[y][id]||[], e=ev.find(x=>x.b)||ev[0], st=tlStage(id,y), a=tlAge(id,y);
      body=`<span class="na">${a===0?"Born this year":"Age "+a}${st?" · "+esc(st.l):""}</span>${e?`<span>${esc(e.t)}</span>`:""}`; }
    return `<div class="nr a${id}"><span class="dot"></span><div><b>${esc(p.short)}</b>${body}</div></div>`; };
  const wv=TL.years[y].W||[], w=wv.find(x=>x.b)||wv[0];
  return `<div class="now"><div class="now-h"><span class="now-y">${y}</span><span class="small">${esc(era.title)}</span></div>
    ${TLO.map(row).join("")}${w?`<div class="nr aW"><span class="dot"></span><div><b>The world</b><span>${esc(w.t)}</span></div></div>`:""}
    <a class="btn" href="${tlH("y-"+y)}">Open ${y} in full</a></div>`; }
function tlSetT(t){ TLS.t=Math.max(TL.start+0.02, Math.min(TL.end+0.88, t)); tlSkyUpdate(); }
function tlPlay(){ if(TLS.playing){ tlStop(); return; }
  if(TLS.t>=TL.end+0.85) TLS.t=TL.start+0.02;
  TLS.playing=true; TLS.last=performance.now(); TLS.acc=0; const b=document.getElementById("tlPlay"); if(b) b.textContent="❚❚ Pause";
  const step=now=>{ if(!TLS.playing) return; const dt=Math.min(0.1,(now-TLS.last)/1000); TLS.last=now;
    if(TLRM){ TLS.acc+=dt; if(TLS.acc>=0.6){ TLS.acc=0; tlSetT(Math.floor(TLS.t)+1.5); } } else tlSetT(TLS.t+dt*1.8);
    if(TLS.t>=TL.end+0.85){ tlStop(); return; } TLS.raf=requestAnimationFrame(step); };
  TLS.raf=requestAnimationFrame(step); }
function tlStop(){ TLS.playing=false; cancelAnimationFrame(TLS.raf); const b=document.getElementById("tlPlay"); if(b) b.textContent="▶ Play"; }
function vTSky(){ const y=Math.floor(TLS.t); TLS.lastY=null;
  const xs=[1959,1972,1989].map(yy=>TL.crossings.find(c=>c.y===yy)).filter(Boolean);
  return `<div class="tl-hero"><span class="eyebrow">Timeline · ${TL.start} to today</span><h2>Intersection of Lives</h2>
    <p class="lede">Three investors, one century. Press play or drag the years: the bright hand is the year, and each life spirals out from the sun as it ages.</p></div>
  <figure class="tl-sky">${tlSkySVG()}
    <figcaption><span class="lg"><i class="dM"></i>Munger</span><span class="lg"><i class="dB"></i>Buffett</span><span class="lg"><i class="dL"></i>Lynch</span><span class="lg">Rings: age 25, 50, 75, 100</span></figcaption></figure>
  <div class="tl-ctrl"><button class="ab" data-tlstep="-1" aria-label="One year back">◀ 1 yr</button><button class="btn" id="tlPlay">${TLS.playing?"❚❚ Pause":"▶ Play"}</button><button class="ab" data-tlstep="1" aria-label="One year forward">1 yr ▶</button></div>
  <input type="range" id="tlRange" class="tlrange" min="${TL.start}" max="${TL.end}" step="1" value="${y}" aria-label="Choose a year">
  <div class="chips tjump">${[1924,1930,1944,1959,1965,1977,1987,2008,2023,2026].map(v=>`<button data-tljump="${v}">${v}</button>`).join("")}</div>
  <div id="tlNow">${tlNowCard(y)}</div>
  <h3>Four numbers that frame the century</h3><div class="tstats">${TL.longRun.map(([a,b])=>`<div class="stat"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}</div>
  <h3>Where their lives crossed</h3>${xs.map(c=>`<a class="xcard" href="${tlH("y-"+c.y)}"><span class="xy">${esc(c.lab)}</span><span><b>${esc(c.t)}</b><span class="small muted">${esc(c.d)}</span></span></a>`).join("")}
  <a class="btn ghost" href="${tlH("lives")}">All ${TL.crossings.length} crossings, on the lifelines</a>
  <h3>Explore</h3><div class="tiles ttiles">
    <a class="tile" href="${tlH("eras")}"><span class="ic">${IC_T.years}</span><span>Read the century year by year</span></a>
    <a class="tile" href="${tlH("lives")}"><span class="ic">${IC_T.lives}</span><span>Follow three lifelines</span></a>
    <a class="tile" href="${tlH("age")}"><span class="ic">${IC_T.age}</span><span>Compare them at the same age</span></a>
    <a class="tile" href="${tlH("storms")}"><span class="ic">${IC_T.storms}</span><span>See what each did in every crash</span></a>
    <a class="tile" href="${tlH("invest")}"><span class="ic">$</span><span>Invest with them: could you have held?</span></a>
    <a class="tile" href="${tlH("quiz")}"><span class="ic">?</span><span>Quiz: who, when?</span></a>
    <a class="tile" href="${tlH("about")}"><span class="ic">ⓘ</span><span>How this was checked</span></a></div>
  <h3>How to read it</h3>${bl(["Each colour is one life: Munger (periwinkle), Buffett (green), Lynch (cyan). Gold is America and the world.","Ages are the age each man reaches that year.","Every fact was checked against its source; tap any year for the sources used."])}`; }

/* ---------- years: chapters ---------- */
function tlEraAges(e){ return TLO.map(id=>{ const p=TLP[id], last=p.died?p.died[0]:TL.end; let t;
    if(e.b<p.by) t="not born"; else if(e.a>last) t="–"; else { const a0=e.a-p.by, a1=Math.min(e.b,last)-p.by; t = a0<0 ? `born ${p.by}, to ${a1}` : `${a0} to ${a1}`; }
    return `<span class="ta a${id}"><span class="tn">${esc(p.short)}</span><b>${t}</b></span>`; }).join(""); }
function vTEras(){ return `<span class="eyebrow">Timeline · Years</span><h2>A century in eleven chapters</h2>
  <p class="lede">Open a chapter to read it year by year, or jump straight to any year from ${TL.start} to ${TL.end}.</p>
  <div class="jump"><label class="lbl" for="tlYearSel">Jump to a year</label><select id="tlYearSel"><option value="">Choose a year</option>${tlRange(TL.start,TL.end).reverse().map(y=>`<option value="${y}">${y}</option>`).join("")}</select></div>
  <div class="eras">${TL.eras.map(e=>`<a class="era" href="${tlH("era-"+e.n)}"><span class="en">${e.n}</span><span class="eb"><span class="ey">${e.a}–${e.b}</span><span class="et">${esc(e.title)}</span><span class="small muted">${esc(e.tag)}</span><span class="tages sm">${tlEraAges(e)}</span>${tlSpark(tlRange(e.a,e.b))}</span></a>`).join("")}</div>`; }
function vTEra(n){ const e=TL.eras.find(x=>x.n===n)||TL.eras[0], yrs=tlRange(e.a,e.b);
  const prev=e.n>1?[tlH("era-"+(e.n-1)), TL.eras[e.n-2].title]:null, next=e.n<TL.eras.length?[tlH("era-"+(e.n+1)), TL.eras[e.n].title]:null;
  return `<span class="eyebrow">Chapter ${e.n} of ${TL.eras.length} · ${e.a}–${e.b}</span><h2>${esc(e.title)}</h2><p class="lede">${esc(e.intro)}</p>
  <div class="where">${TLO.map(id=>`<div class="wr a${id}"><span class="dot"></span><b>${esc(TLP[id].short)}</b><span>${esc(e.where[id])}</span></div>`).join("")}</div>
  ${tlSpark(yrs,true)}${yrs.map(tlCard).join("")}${tlSrc(yrs)}${pager(prev,next)}`; }
function tlDecade(y){ const d=Math.floor(y/10)*10, ys=tlRange(Math.max(TL.start,d), Math.min(TL.end,d+9));
  return `<div class="ydec">${d-1>=TL.start?`<a href="${tlH("y-"+(d-1))}" class="yd nav">‹ ${d-10}s</a>`:""}${ys.map(v=>`<a href="${tlH("y-"+v)}" class="yd${v===y?" on":""}">${v}</a>`).join("")}${d+10<=TL.end?`<a href="${tlH("y-"+(d+10))}" class="yd nav">${d+10}s ›</a>`:""}</div>`; }
function vTYear(y){ if(!(y>=TL.start && y<=TL.end)) y=TL.end;
  const era=tlEra(y), pres=tlTerm(TL.presidents,y).join(" → "), fed=tlTerm(TL.fed,y).join(" → "), th=TL.threads[y], cr=TL.crossings.filter(c=>c.y===y);
  const prev=y>TL.start?[tlH("y-"+(y-1)), String(y-1)]:null, next=y<TL.end?[tlH("y-"+(y+1)), String(y+1)]:null;
  return `<div class="tl-yhero"><a class="eyebrow" href="${tlH("era-"+era.n)}">Chapter ${era.n} · ${esc(era.title)}</a><h2 class="ybig">${y}</h2>${tlAges(y)}
    <p class="small ymeta">President: ${esc(pres)}${fed?`<br>Fed chair: ${esc(fed)}`:""}</p></div>
  ${tlDecade(y)}
  ${th?`<p class="thread">${esc(th)}</p>`:""}
  <div class="lanes full">${TLO.map(id=>tlLane(id,y,true)).join("")}${tlLaneW(y)}</div>
  ${cr.map(c=>`<div class="cross"><div class="box-h">Where their lives crossed</div><b>${esc(c.t)}</b><p class="small">${esc(c.d)}</p></div>`).join("")}
  ${tlPulse(y)}${tlSrc([y])}
  <div class="row"><a class="btn" href="${tlH()}" data-tlgo="${y}">See ${y} in the time machine</a><a class="btn ghost" href="${tlH("era-"+era.n)}">The whole chapter</a></div>
  ${pager(prev,next)}`; }

/* ---------- lives: three lifelines ---------- */
const LV = {top:22, k:9, x:{M:96,B:200,L:304}};
const lvY = t => LV.top + (t-TL.start)*LV.k;
function tlSplit(l){ if(l.length<=12) return [l]; const w=l.split(" "); let a="", b=""; w.forEach(x=>{ if(!b && (a+" "+x).trim().length<=12) a=(a+" "+x).trim(); else b=(b+" "+x).trim(); }); return b?[a,b]:[a]; }
function tlLivesSVG(){ const H=Math.ceil(lvY(TL.end+1)+30); let s=`<svg viewBox="0 0 400 ${H}" class="lives" role="img" aria-label="Three lifelines from ${TL.start} to today">`;
  TL.presidents.forEach((p,i)=>{ const a=Math.max(TL.start, p.a[0]+(p.a[1]-1)/12), b=Math.min(TL.end+1, p.b[0]+(p.b[1]-1)/12); if(b<=a) return; const y0=lvY(a), y1=lvY(b);
    s+=`<rect x="30" y="${y0.toFixed(1)}" width="370" height="${(y1-y0).toFixed(1)}" class="pband ${i%2?"o":"e"}"/>`;
    if(y1-y0>20) s+=`<text class="pres" transform="translate(42 ${((y0+y1)/2).toFixed(1)}) rotate(-90)">${esc(p.s)}</text>`; });
  for(let y=Math.ceil((TL.start+1)/10)*10;y<=TL.end-5;y+=10){ s+=`<line x1="30" x2="400" y1="${lvY(y)}" y2="${lvY(y)}" class="grid"/><text x="2" y="${lvY(y)+3}" class="dec">${y}</text>`; }
  s+=`<text x="2" y="${lvY(TL.start)+3}" class="dec">${TL.start}</text>`;
  TLO.forEach(id=>{ const x=LV.x[id], t0=tlT0(id), t1=tlT1(id), st=TL.stages[id];
    s+=`<line x1="${x}" x2="${x}" y1="${lvY(t0).toFixed(1)}" y2="${lvY(t1).toFixed(1)}" class="wl w${id}"/>`;
    st.forEach((g,i)=>{ const a=i===0?t0:g.a, b=i<st.length-1?st[i+1].a:t1, y0=lvY(a), y1=lvY(b), h=y1-y0;
      const lab = h>=20 ? tlSplit(g.l).map((ln,j,arr)=>`<text x="${x+12}" y="${((y0+y1)/2 + (j-(arr.length-1)/2)*11 + 3).toFixed(1)}" class="sl">${esc(ln)}</text>`).join("") : "";
      s+=`<g class="stg" data-tlst="${id}-${i}"><rect x="${x-14}" y="${y0.toFixed(1)}" width="${h>=20?92:28}" height="${Math.max(h,3).toFixed(1)}" class="hit"/><rect x="${x-6}" y="${(y0+0.6).toFixed(1)}" width="12" height="${Math.max(h-1.2,2).toFixed(1)}" rx="6" class="tube t${id} ${i%2?"o":"e"}"/>${lab}</g>`; });
    s+=`<circle cx="${x}" cy="${lvY(t0).toFixed(1)}" r="6" class="born b${id}"/><text x="${x}" y="${(lvY(t0)-9).toFixed(1)}" class="bl">${esc(TLP[id].short)} · ${TLP[id].by}</text>`;
    if(TLP[id].died) s+=`<path d="M${x} ${(lvY(t1)-7).toFixed(1)}l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" class="dstar"/><text x="${x}" y="${(lvY(t1)+17).toFixed(1)}" class="bl">died ${TLP[id].died[0]}</text>`;
    tlRange(TLP[id].by, TLP[id].died?TLP[id].died[0]:TL.end).forEach(y=>{ const ev=(TL.years[y][id]||[]).filter(e=>e.b); if(ev.length) s+=`<a href="${tlH("y-"+y)}" aria-label="${y}"><circle cx="${x}" cy="${lvY(y+0.5).toFixed(1)}" r="3.4" class="node n${id}"/></a>`; }); });
  TL.crossings.forEach((c,i)=>{ const a=c.who[0], b=c.who[1], xa=LV.x[a]+7, xb=LV.x[b]-7, y=lvY(c.y+0.5), xm=(xa+xb)/2;
    s+=`<g class="xing" data-tlcr="${i}"><path d="M${xa} ${y.toFixed(1)} Q${xm} ${(y-12).toFixed(1)} ${xb} ${y.toFixed(1)}" class="xl"/><path d="M${xa} ${y.toFixed(1)} Q${xm} ${(y-12).toFixed(1)} ${xb} ${y.toFixed(1)}" class="xhit"/><circle cx="${xm}" cy="${(y-6).toFixed(1)}" r="3" class="xd"/></g>`; });
  const yt=lvY(TL.end+0.88); s+=`<line x1="30" x2="400" y1="${yt.toFixed(1)}" y2="${yt.toFixed(1)}" class="today"/><text x="398" y="${(yt+13).toFixed(1)}" class="tdl">Today · ${TL.asOf}</text>`;
  return s+`</svg>`; }
function tlPopHTML(){ const P=TLS.pop; if(!P) return "";
  if(P.k==="st"){ const p=TLP[P.id], st=TL.stages[P.id][P.i], a=Math.max(st.a,p.by), b=Math.min(st.b, p.died?p.died[0]:TL.end);
    const adj=p.bm>6?1:0, g0=Math.max(0,a-p.by-adj), g1=b-p.by;
    return `<div class="tlpop" id="tlPop" role="dialog" aria-label="Life chapter"><div class="tp-h"><span class="dot d${P.id}"></span><b>${esc(p.short)}: ${esc(st.l)}</b><button class="ab" data-tlpop="x" aria-label="Close">✕</button></div>
      <div class="small muted">${a===b?a:a+"–"+b} · age ${g0}${g0===g1?"":" to "+g1}</div><p class="small">${esc(st.d)}</p><a class="btn ghost" href="${tlH("y-"+a)}">Open ${a}</a></div>`; }
  const c=TL.crossings[P.i];
  return `<div class="tlpop" id="tlPop" role="dialog" aria-label="Where their lives crossed"><div class="tp-h"><span class="xy">${esc(c.lab)}</span><b>${esc(c.t)}</b><button class="ab" data-tlpop="x" aria-label="Close">✕</button></div><p class="small">${esc(c.d)}</p><a class="btn ghost" href="${tlH("y-"+c.y)}">Open ${c.y}</a></div>`; }
function vTLives(){ return `<span class="eyebrow">Timeline · Lives</span><h2>Three lifelines</h2>
  <p class="lede">Read from top (${TL.start}) to bottom (today). Each glowing line is a life; tap a segment for that chapter of it, or a dot to open the year. The gold arcs are the moments their lives crossed.</p>
  <figure class="tl-lives">${tlLivesSVG()}<figcaption><span class="lg"><i class="dM"></i>Munger</span><span class="lg"><i class="dB"></i>Buffett</span><span class="lg"><i class="dL"></i>Lynch</span><span class="lg">Shaded bands: presidents</span></figcaption></figure>
  <h3>Where their lives crossed</h3>${TL.crossings.map(c=>`<a class="xcard" href="${tlH("y-"+c.y)}"><span class="xy">${esc(c.lab)}</span><span><b>${esc(c.t)}</b> <span class="xw">${c.who.split("").map(w=>TLP[w].short).join(" + ")}</span><span class="small muted">${esc(c.d)}</span></span></a>`).join("")}
  <h3>Their lives in chapters</h3>${TLO.map(id=>`<div class="sec lifeset a${id}"><div class="sec-h"><span class="dot"></span>${esc(TLP[id].name)}</div><p class="small muted">${esc(TLP[id].line)}</p>
    <ol class="stl">${TL.stages[id].map(g=>{ const p=TLP[id], b=Math.min(g.b, p.died?p.died[0]:TL.end); return `<li><span class="sy">${g.a===b?g.a:g.a+"–"+b}</span><span><b>${esc(g.l)}</b> <span class="small muted">${esc(g.d)}</span></span></li>`; }).join("")}</ol></div>`).join("")}
`; }

/* ---------- same age: a three-armed galaxy ---------- */
const GAL = {c:200, r0:16, k:1.72, turn:9}; const GOFF = {M:0, B:120, L:240};
function galXY(id,a){ const th=(GOFF[id]+a*GAL.turn-90)*Math.PI/180, r=GAL.r0+a*GAL.k; return [GAL.c+r*Math.cos(th), GAL.c+r*Math.sin(th)]; }
const tlLife = id => tlT1(id)-tlT0(id);
function tlGalSVG(){ let s=`<svg viewBox="0 0 400 400" class="gal" role="img" aria-label="A three-armed galaxy: each arm is a life, distance from the centre is age">
  <defs><radialGradient id="coreG"><stop offset="0" stop-color="#fff3d0"/><stop offset=".5" stop-color="#f3c969" stop-opacity=".7"/><stop offset="1" stop-color="#f3c969" stop-opacity="0"/></radialGradient></defs>`;
  [25,50,75].forEach(a=>{ const r=GAL.r0+a*GAL.k; s+=`<circle cx="200" cy="200" r="${r.toFixed(1)}" class="ring"/><text x="200" y="${(200-r-3).toFixed(1)}" class="rl" text-anchor="middle">${a}</text>`; });
  s+=`<circle cx="200" cy="200" r="34" fill="url(#coreG)"/>`;
  TLO.forEach(id=>{ const pts=[]; for(let a=0;a<=tlLife(id)+1e-9;a+=0.25) pts.push(galXY(id,a)); const d="M"+pts.map(p=>p[0].toFixed(1)+" "+p[1].toFixed(1)).join("L");
    s+=`<path d="${d}" class="arm-g a${id}"/><path d="${d}" class="arm a${id}"/>`;
    tlRange(TLP[id].by, TLP[id].died?TLP[id].died[0]:TL.end).forEach(y=>{ if((TL.years[y][id]||[]).some(e=>e.b)){ const [x,yy]=galXY(id, y-TLP[id].by+0.5); s+=`<circle cx="${x.toFixed(1)}" cy="${yy.toFixed(1)}" r="2.2" class="gstar s${id}"/>`; } });
    const [ex,ey]=galXY(id,tlLife(id)), o={M:["end",-9,3],B:["start",-4,-10],L:["start",-4,18]}[id], lx=Math.max(4,Math.min(396,ex+o[1])), ly=Math.max(10,Math.min(396,ey+o[2]));
    s+=`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${o[0]}" class="aname n${id}">${esc(TLP[id].short)}</text>`; });
  const r=GAL.r0+TLS.age*GAL.k;
  s+=`<circle id="galRing" cx="200" cy="200" r="${r.toFixed(1)}" class="agering"/>`;
  TLO.forEach(id=>{ s+=`<g id="gp${id}" class="pl p${id}"><circle class="halo" r="12"/><circle class="core" r="7"/><text class="pi" y="2.8">${esc(TLP[id].ini||id)}</text></g>`; });
  return s+`<text id="galAge" x="200" y="205" class="gage">${TLS.age}</text></svg>`; }
function tlAgeUpdate(){ const a=TLS.age, ring=document.getElementById("galRing"); if(!ring) return;
  ring.setAttribute("r",(GAL.r0+a*GAL.k).toFixed(1));
  TLO.forEach(id=>{ const g=document.getElementById("gp"+id); if(a>tlLife(id)){ g.style.opacity=0; return; } const [x,y]=galXY(id,Math.min(a+0.5,tlLife(id))); g.setAttribute("transform",`translate(${x.toFixed(1)} ${y.toFixed(1)})`); g.style.opacity=1; });
  document.getElementById("galAge").textContent=a; const v=document.getElementById("tlAgeVal"); if(v) v.textContent="Age "+a;
  const r=document.getElementById("tlAgeRange"); if(r && +r.value!==a) r.value=a;
  document.querySelectorAll("[data-tlage]").forEach(b=>b.classList.toggle("on", +b.dataset.tlage===a));
  const c=document.getElementById("tlAgeCard"); if(c) c.innerHTML=tlAgeCard(a); }
function tlAgeCard(a){ const pre=TL.agePresets.find(p=>p[0]===a);
  const row=id=>{ const p=TLP[id], y=p.by+a; let body;
    if(p.died && y>p.died[0]) body=`<span class="muted">Died in ${p.died[0]}, aged ${tlDeathAge(p)}.</span>`;
    else if(y>TL.end) body=`<span class="muted">Not ${a} yet: he turns ${a} in ${y}.</span>`;
    else { const ev=TL.years[y][id]||[], st=tlStage(id,y);
      body=`<span class="na"><a href="${tlH("y-"+y)}">${y}</a>${st?" · "+esc(st.l):""}</span>${ev.length?`<ul class="tev">${ev.map(tlItem).join("")}</ul>`:`<span class="small muted">${st?esc(st.d):""}</span>`}`; }
    return `<div class="nr a${id}"><span class="dot"></span><div><b>${esc(p.short)}</b>${body}</div></div>`; };
  return `${pre?`<p class="spot">${esc(pre[1])}</p>`:""}<div class="now agecard">${TLO.map(row).join("")}</div>
  <p class="note">${esc(TL.labels.ageNote)}</p>`; }
function vTAge(){ return `<span class="eyebrow">Timeline · Same age</span><h2>At the same age</h2>
  <p class="lede">Each arm of this galaxy is a life, spiralling out from birth at the centre. The gold ring is one age; where it crosses an arm is where that man was at that age.</p>
  <figure class="tl-gal">${tlGalSVG()}<figcaption>${tlLegend("Small stars: turning points")}</figcaption></figure>
  <div class="tl-ctrl"><button class="ab" data-tlastep="-1" aria-label="One year younger">◀ 1</button><b id="tlAgeVal" class="agev">Age ${TLS.age}</b><button class="ab" data-tlastep="1" aria-label="One year older">1 ▶</button></div>
  <input type="range" id="tlAgeRange" class="tlrange" min="0" max="99" step="1" value="${TLS.age}" aria-label="Choose an age">
  <div class="chips tjump">${TL.agePresets.map(([a])=>`<button data-tlage="${a}" class="${a===TLS.age?"on":""}">${a}</button>`).join("")}</div>
  <div id="tlAgeCard">${tlAgeCard(TLS.age)}</div>`; }

/* ---------- storms ---------- */
function vTStorms(){ return `<span class="eyebrow">Timeline · Storms</span><h2>Every storm, and what each of them did</h2>
  <p class="lede">${TL.storms.length} market storms, and the same question each time: where were ${TLO.map(id=>esc(TLP[id].short)).join(", ")}, and what did they do?</p>
  ${TL.storms.map(st=>{ const yrs=tlRange(st.years[0],st.years[1]);
    return `<article class="storm" id="st${st.id}"><div class="sh"><span class="sy">${st.years[0]===st.years[1]?st.years[0]:st.years[0]+"–"+String(st.years[1]).slice(2)}</span><div><b>${esc(st.name)}</b><div class="small muted">${esc(st.when)}</div></div></div>
    ${st.drop?`<div class="drop"><div class="dl"><span>Peak to bottom${st.index?" · "+esc(st.index):""}</span><b>−${st.drop}%</b></div><div class="db"><i style="width:${Math.min(100,st.drop)}%"></i></div></div>`:""}
    <p class="small">${esc(st.what)}</p>
    <div class="mkts">${yrs.filter(y=>TL.mkt[y]!==undefined).map(y=>`<a href="${tlH("y-"+y)}" class="mk">${y} ${esc(TL.labels.mktChip)} <b class="${TL.mkt[y]>=0?"up":"dn"}">${tlPct(TL.mkt[y])}</b></a>`).join("")}</div>
    <div class="where">${TLO.map(id=>`<div class="wr a${id}"><span class="dot"></span><b>${esc(TLP[id].short)}</b><span>${esc(st[id])}</span></div>`).join("")}</div></article>`; }).join("")}
  <a class="xcard" href="${tlH("invest")}"><span class="xy">$</span><span><b>Could you have held on?</b><span class="small muted">Invest with Buffett, Munger or the market in any year and live through these storms one year at a time.</span></span></a>
  <p class="note">${esc(TL.labels.stormNote)}</p>`; }

/* ---------- quiz ---------- */
function vTQuiz(){ const Q=TLS.q; if(!Q.order) Q.order=TL.quiz.map((_,i)=>i).sort(()=>Math.random()-.5);
  if(Q.i>=Q.order.length) return `<span class="eyebrow">Timeline · Quiz</span><h2>Who, when?</h2><div class="card tq"><p class="tqq">Done: ${Q.right} of ${Q.n} right.</p><p class="small muted">${Q.right>=Q.n-2?"You know this century well.":"Every answer is somewhere in the timeline. Try again after a browse."}</p><button class="btn" id="tlqReset">Play again</button> <button class="btn sharebtn" data-share="score" data-text="I got ${Q.right} of ${Q.n} on the &quot;Who, when?&quot; ${D.timelineUK&&TL===D.timelineUK?"UK ":""}timeline quiz at The Alien’s Guide to Earth">Share your score ↗</button></div>`;
  const q=TL.quiz[Q.order[Q.i]], done=Q.pick!==null;
  return `<span class="eyebrow">Timeline · Quiz</span><h2>Who, when?</h2><p class="small muted">Question ${Q.i+1} of ${Q.order.length} · Score ${Q.right} of ${Q.n}</p>
  <div class="card tq"><p class="tqq">${esc(q.q)}</p><div class="tqo">${q.o.map((o,i)=>{ let c=""; if(done){ if(i===q.a) c="right"; else if(i===Q.pick) c="wrong"; } return `<button data-tlq="${i}" class="${c}" ${done?"disabled":""}>${esc(o)}</button>`; }).join("")}</div>
  ${done?`<p class="small">${Q.pick===q.a?"✓ Right.":"Not quite."} ${esc(q.x)}</p><button class="btn" id="tlqNext">Next question</button>`:`<p class="small muted">Tap an answer.</p>`}</div>`; }

/* ---------- about ---------- */
function vTAbout(){ return `<span class="eyebrow">Timeline · About</span><h2>About this timeline</h2>${bl(TL.about.map(esc))}
  <h3>How it was checked</h3>${bl(TL.method.map(esc))}
  <h3>The long run</h3><div class="tstats">${TL.longRun.map(([a,b])=>`<div class="stat"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}</div>
  <h3>Sources</h3><ul class="bl">${Object.values(TL.sources).map(s=>`<li>${s.u?`<a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.l)}</a>`:esc(s.l)}</li>`).join("")}</ul>
  <h3>Disclaimer</h3><div class="card grey">${TL.disclaimer.map(d=>`<p class="note">${esc(d)}</p>`).join("")}</div>
  <p class="note">Timeline as of ${esc(TL.asOf)}.</p>`; }

/* ---------- a small sky for the library's front door ---------- */
function tlMiniSVG(){ let s=`<svg viewBox="0 0 120 120" class="minisky" aria-hidden="true"><circle cx="60" cy="60" r="7" class="ms-sun"/>`;
  TLO.forEach(id=>{ const pts=[]; for(let a=0;a<=Math.min(tlLife(id),99);a+=1){ const th=(GOFF[id]+a*GAL.turn-90)*Math.PI/180, r=6+a*0.5; pts.push((60+r*Math.cos(th)).toFixed(1)+" "+(60+r*Math.sin(th)).toFixed(1)); } s+=`<path d="M${pts.join("L")}" class="ms-arm a${id}"/>`; });
  return s+`</svg>`; }

/* ---------- events ---------- */
document.addEventListener("click", e=>{
  const sv=e.target.closest("[data-tlst],[data-tlcr],[data-tlpop]");
  if(sv){ if(sv.dataset.tlpop) TLS.pop=null; else if(sv.dataset.tlst){ const [id,i]=sv.dataset.tlst.split("-"); TLS.pop={k:"st",id,i:+i}; } else TLS.pop={k:"cr",i:+sv.dataset.tlcr};
    tlPopShow(); return; }
  const t=e.target.closest("button,a"); if(!t) return;
  if(t.dataset.tlstep){ tlStop(); tlSetT(Math.floor(TLS.t)+(+t.dataset.tlstep)+0.5); return; }
  if(t.id==="tlPlay"){ tlPlay(); return; }
  if(t.dataset.tljump){ tlStop(); tlSetT(+t.dataset.tljump+0.5); return; }
  if(t.dataset.tlgo){ TLS.t=+t.dataset.tlgo+0.5; return; }
  if(t.dataset.tlastep){ TLS.age=Math.max(0,Math.min(99,TLS.age+(+t.dataset.tlastep))); tlAgeUpdate(); return; }
  if(t.dataset.tlage){ TLS.age=+t.dataset.tlage; tlAgeUpdate(); return; }
  if(t.dataset.tlq){ const Q=TLS.q; if(Q.pick===null){ Q.pick=+t.dataset.tlq; Q.n++; if(Q.pick===TL.quiz[Q.order[Q.i]].a) Q.right++; } render(); return; }
  if(t.id==="tlqNext"){ TLS.q.i++; TLS.q.pick=null; render(); return; }
  if(t.id==="tlqReset"){ TLS.q={order:null,i:0,pick:null,right:0,n:0}; render(); return; }
});
document.addEventListener("input", e=>{ const t=e.target;
  if(t.id==="tlRange"){ tlStop(); tlSetT(+t.value+0.5); return; }
  if(t.id==="tlAgeRange"){ TLS.age=+t.value; tlAgeUpdate(); return; } });
document.addEventListener("change", e=>{ const t=e.target; if(t.id==="tlYearSel" && t.value){ location.hash=tlH("y-"+t.value); } });
function tlPopShow(){ const h=document.getElementById("tlPopHost"); if(h) h.innerHTML=tlPopHTML(); }
document.addEventListener("keydown", e=>{ if(e.key==="Escape" && TLS.pop){ TLS.pop=null; tlPopShow(); } });

/* ---------- invest with them: the hold test ---------- */
/* the series you can invest in come from the timeline's own data */
function tiv(){ if(tiv.c) return tiv.c; const o={}; TL.invest.forEach(x=>{ const f=x.fund?TL.funds.find(q=>q.id===x.fund):null;
  o[x.k]={n:x.n, s:x.s, e:x.e, c:x.c, bn:x.bn, who:x.who, note:x.note, roll:x.roll||null,
    r: f ? (y=>f.data[y]&&f.data[y][0]) : (y=>TL.mkt[y]), b: f ? (y=>f.data[y]&&f.data[y][1]) : null}; });
  return tiv.c=o; }
const tiRollD = (V,y,k) => { const f=TL.funds.find(q=>q.id===V.roll.fund); return f.data[y][k]; };
const TIS = {v:"brk", y0:1965, amt:10000, roll:true, mode:"setup", i:0, inMkt:true, path:null, log:[]};
function tiYears(){ const V=tiv()[TIS.v]; let ys=tlRange(TIS.y0, V.e); if(V.roll && TIS.roll) ys=ys.concat(tlRange(V.roll.start,V.roll.end)); return ys; }
function tiRet(y){ const V=tiv()[TIS.v]; return (V.roll && TIS.roll && y>=V.roll.start) ? tiRollD(V,y,0) : V.r(y); }
function tiBench(y){ const V=tiv()[TIS.v]; if(V.roll && TIS.roll && y>=V.roll.start) return tiRollD(V,y,1); return V.b ? V.b(y) : null; }
function tiFmt(v){ const c=TL.labels.cur; if(v>=1e9) return c+(v/1e9).toFixed(v>=1e10?0:1)+" billion"; if(v>=1e6) return c+(v/1e6).toFixed(v>=1e7?0:1)+" million"; return c+Math.round(v).toLocaleString("en-US"); }
function tiCagr(a,b,n){ return n>0 ? (Math.pow(b/a,1/n)-1)*100 : 0; }
function tiBegin(){ TIS.i=0; TIS.inMkt=true; TIS.log=[]; TIS.path=[{y:TIS.y0, held:TIS.amt, you:TIS.amt, bench:TIS.amt, inMkt:true}]; }
function tiAdvance(){ const ys=tiYears(); if(TIS.i>=ys.length) return; const y=ys[TIS.i], r=tiRet(y), b=tiBench(y), p=TIS.path[TIS.path.length-1];
  TIS.path.push({y:y+1, yr:y, r, br:b, held:p.held*(1+r/100), you:p.you*(TIS.inMkt?1+r/100:1), bench:b==null?null:p.bench*(1+b/100), inMkt:TIS.inMkt});
  TIS.i++; if(TIS.i>=ys.length) TIS.mode="done"; }
function tiContext(y){ const st=TL.storms.find(s=>y>=s.years[0] && y<=s.years[1]); if(st) return {t:"☄ "+st.name+". "+st.what, st};
  const w=(TL.years[y]&&TL.years[y].W)||[], e=w.find(x=>x.k==="mkt")||w.find(x=>x.b)||w[0]; return {t:e?e.t:"", st:null}; }
function tiChart(){ const P=TIS.path, W=400, H=210, L=46, R=8, T=10, B=24, vals=[];
  P.forEach(p=>{ vals.push(p.held,p.you); if(p.bench!=null) vals.push(p.bench); });
  const lo=Math.min(...vals)*0.9, hi=Math.max(...vals)*1.1, l0=Math.log10(lo), l1=Math.log10(hi), n=Math.max(1,P.length-1), tot=TIS.mode==="done"?Math.max(1,tiYears().length):Math.min(tiYears().length,Math.max(10,P.length+3));
  const X=i=>L+(W-L-R)*i/tot, Y=v=>T+(H-T-B)*(1-(Math.log10(v)-l0)/((l1-l0)||1));
  const line=(k,cls)=>{ const pts=P.map((p,i)=>p[k]==null?null:X(i).toFixed(1)+" "+Y(p[k]).toFixed(1)).filter(Boolean); return pts.length>1?`<path d="M${pts.join("L")}" class="${cls}"/>`:""; };
  let s=`<svg viewBox="0 0 ${W} ${H}" class="tichart" role="img" aria-label="Growth of the investment, log scale">`;
  for(let k=Math.ceil(l0);k<=Math.floor(l1);k++){ const y=Y(Math.pow(10,k)); s+=`<line x1="${L}" x2="${W-R}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="g"/><text x="${L-4}" y="${(y+3).toFixed(1)}" class="ax" text-anchor="end">${tiFmt(Math.pow(10,k)).replace(" million","M").replace(" billion","B")}</text>`; }
  s+=`<text x="${L}" y="${H-6}" class="ax">${TIS.y0}</text><text x="${W-R}" y="${H-6}" class="ax" text-anchor="end">${TIS.mode==="done"?tiYears().slice(-1)[0]+1:TIS.y0+tot}</text>`;
  s+=line("bench","lb")+line("held","lh")+(TIS.played?line("you","ly"):"");
  TIS.log.forEach(d=>{ const i=P.findIndex(p=>p.y===d.y+1); if(i>=0) s+=`<circle cx="${X(i).toFixed(1)}" cy="${Y(P[i].you).toFixed(1)}" r="4" class="${d.a==="sell"?"ds":"db"}"/>`; });
  return s+`</svg><div class="tilg">${TIS.played?`<span><i class="ly"></i>You</span><span><i class="lh"></i>If you had just held</span>`:`<span><i class="lh"></i>Held all the way</span>`}${P[0].bench!=null&&tiv()[TIS.v].bn?`<span><i class="lb"></i>${tiv()[TIS.v].roll&&TIS.roll?"Market":esc(tiv()[TIS.v].bn)}</span>`:""}<span class="muted">log scale</span></div>`; }
function tiStats(){ const P=TIS.path, last=P[P.length-1], n=P.length-1; return `<div class="tistats">
   ${TIS.played?`<div class="stat you"><span>Your money</span><b>${tiFmt(last.you)}</b><small>${tiCagr(TIS.amt,last.you,n).toFixed(1)}% a year</small></div>`:""}
   <div class="stat${TIS.played?"":" you"}"><span>${TIS.played?"If you had just held":"Held all the way"}</span><b>${tiFmt(last.held)}</b><small>${tiCagr(TIS.amt,last.held,n).toFixed(1)}% a year</small></div>
   ${last.bench!=null&&tiv()[TIS.v].bn?`<div class="stat"><span>${tiv()[TIS.v].roll&&TIS.roll?"Market":esc(tiv()[TIS.v].bn)}</span><b>${tiFmt(last.bench)}</b><small>${tiCagr(TIS.amt,last.bench,n).toFixed(1)}% a year</small></div>`:""}</div>`; }
function vTInvest(){ const V=tiv()[TIS.v], cur=TL.labels.cur;
  const head=`<span class="eyebrow">Timeline · Invest with them</span><h2>Could you have held on?</h2>`;
  if(TIS.mode==="setup") return head+`<p class="lede">${esc(TL.labels.investLede)}</p>
    <div class="box-h">1 · Invest with</div><div class="tiv">${Object.entries(tiv()).map(([k,x])=>`<button data-ti="v:${k}" class="${TIS.v===k?"on":""} c${x.c}"><b>${esc(x.n)}</b><span>${x.s}–${x.e}</span></button>`).join("")}</div>
    ${V.roll?`<label class="tiroll"><input type="checkbox" id="tiRoll" ${TIS.roll?"checked":""}> ${esc(V.roll.label)}</label>`:""}
    <div class="box-h">2 · Starting year</div><select id="tiStart" aria-label="Starting year">${tlRange(V.s,V.e).map(y=>`<option value="${y}" ${y===TIS.y0?"selected":""}>${y}</option>`).join("")}</select>
    <div class="box-h">3 · Amount</div><div class="chips tjump">${[1000,10000,100000].map(a=>`<button data-ti="amt:${a}" class="${TIS.amt===a?"on":""}">${cur}${a.toLocaleString("en-US")}</button>`).join("")}</div>
    <div class="row tirow"><button class="btn" data-ti="start">Take the hold test</button><button class="btn ghost" data-ti="show">Just show me</button></div>
    <p class="note">${esc(V.note)} Annual figures only, so falls within a year were deeper than shown. No taxes, fees or inflation. Past results do not predict future results.</p>`;
  const ys=tiYears(), P=TIS.path, last=P[P.length-1];
  if(TIS.mode==="play"){
    if(TIS.i===0) return head+`<div class="now"><div class="now-h"><span class="now-y">${TIS.y0}</span><span class="small">January</span></div><p>You put ${tiFmt(TIS.amt)} into <b>${esc(V.n)}</b>. ${ys.length} years lie ahead. After each one you decide: stay in, or sell and sit in cash (earning nothing) until you choose to buy back.</p><button class="btn" data-ti="go">Start the clock</button></div>`;
    const y=last.yr, ctx=tiContext(y), who=V.who||(ctx.st?TLO.find(id=>ctx.st[id] && !/^(Not yet born|Died|Retired)/.test(ctx.st[id])):null), act=ctx.st&&who?ctx.st[who]:null;
    return head+`<p class="small muted">Year ${TIS.i} of ${ys.length}</p>${tiStats()}
    <div class="ticard ${last.r<0?"neg":""}"><div class="now-h"><span class="now-y">${y}</span><b class="${last.r>=0?"up":"dn"}">${tlPct(last.r)}</b>${last.br!=null?`<span class="small muted">market ${tlPct(last.br)}</span>`:""}</div>
      ${ctx.t?`<p class="small">${esc(ctx.t)}</p>`:""}${act?`<p class="small"><b>What ${TLP[who].short} did:</b> ${esc(act)}</p>`:""}
      <p class="small muted">${last.inMkt?"You were invested this year.":"You sat in cash this year."}</p></div>
    <div class="tiq">${TIS.mode==="play"?`<p><b>${y+1} is about to start. What do you do?</b></p>`:""}<div class="row">${TIS.inMkt?`<button class="btn" data-ti="stay">Stay invested</button><button class="btn ghost" data-ti="sell">Sell everything</button>`:`<button class="btn ghost" data-ti="stay">Stay in cash</button><button class="btn" data-ti="buy">Buy back in</button>`}</div>
      <button class="ab tiff" data-ti="ff">Skip to the end${TIS.inMkt?" (holding)":" (in cash)"}</button></div>
    ${tiChart()}`; }
  const n=P.length-1, sells=TIS.log.filter(d=>d.a==="sell").length, diff=last.you-last.held;
  let worst=P[1]; P.slice(1).forEach(p=>{ if(p.r<worst.r) worst=p; });
  let peak=P[0].held, dd=0, ddy=null; P.forEach(p=>{ if(p.held>peak) peak=p.held; const d=1-p.held/peak; if(d>dd){ dd=d; ddy=p.yr; } });
  const msg = sells===0 ? (TIS.log.length===0&&TIS.played ? "You held through everything. That is the hard part, and you did it." : "This is what holding did.")
    : diff>=0 ? `You sold ${sells} time${sells>1?"s":""} and still came out ahead of holding, by ${tiFmt(diff)}. Well timed, this once. Doing it again and again is what almost nobody manages.`
    : `You sold ${sells} time${sells>1?"s":""}. Holding would have left you ${tiFmt(-diff)} richer.`;
  return head+`<p class="lede">${esc(V.n)}${V.roll&&TIS.roll?", "+esc(V.roll.after):""}, ${TIS.y0} to ${ys.slice(-1)[0]}: ${n} years.</p>${tiStats()}
    <p class="spot">${esc(msg)}</p>${tiChart()}
    <div class="where tidone">
      <div class="wr aW"><span class="dot"></span><b>Worst year</b><span>${worst.yr}: ${tlPct(worst.r)}</span></div>
      <div class="wr aW"><span class="dot"></span><b>Deepest fall</b><span>${dd>0?`${(dd*100).toFixed(0)}% below the previous peak, by the end of ${ddy}`:"None at year-ends"}</span></div>
      ${TIS.log.length?`<div class="wr aW"><span class="dot"></span><b>Your moves</b><span>${TIS.log.map(d=>`${d.a==="sell"?"sold":"bought back"} going into ${d.y+1}`).join(", ")}</span></div>`:""}</div>
    <div class="row tirow"><button class="btn" data-ti="again">Try another</button><a class="btn ghost" href="${tlH("storms")}">What they did in each crash</a></div>
    <p class="note">${esc(V.note)} Annual figures only, so falls within a year were deeper than shown. No taxes, fees or inflation. Past results do not predict future results. For education only, not advice.</p>`; }
document.addEventListener("click", e=>{ const t=e.target.closest("[data-ti]"); if(!t) return; const [a,v]=t.dataset.ti.split(":");
  if(a==="v"){ TIS.v=v; TIS.y0=tiv()[v].s; }
  else if(a==="amt") TIS.amt=+v;
  else if(a==="start"){ tiBegin(); TIS.mode="play"; TIS.played=true; }
  else if(a==="show"){ tiBegin(); TIS.played=false; TIS.mode="play"; while(TIS.mode!=="done") tiAdvance(); }
  else if(a==="go") tiAdvance();
  else if(a==="stay") tiAdvance();
  else if(a==="sell"){ TIS.inMkt=false; TIS.log.push({y:TIS.path[TIS.path.length-1].yr, a:"sell"}); tiAdvance(); }
  else if(a==="buy"){ TIS.inMkt=true; TIS.log.push({y:TIS.path[TIS.path.length-1].yr, a:"buy"}); tiAdvance(); }
  else if(a==="ff"){ while(TIS.mode!=="done") tiAdvance(); }
  else if(a==="again"){ TIS.mode="setup"; }
  render(); if(a==="start"||a==="show"||a==="again"){ const el=document.getElementById("s-invest"); if(el) el.scrollIntoView({block:"start"}); else window.scrollTo(0,0); } });
document.addEventListener("change", e=>{ const t=e.target; if(t.id==="tiStart"){ TIS.y0=+t.value; } if(t.id==="tiRoll"){ TIS.roll=t.checked; } });

/* generated from people.py by reg.py: do not edit by hand */
const INV = ["buffett", "munger", "lynch", "graham", "fisher", "templeton", "bogle", "marks", "klarman", "schloss", "simpson", "bolton", "smith", "keynes", "lilu", "duan", "qiu", "zhanglei", "sampat", "parikh", "damani", "honda", "takeda", "sawakami", "watsa", "parames", "kostolany", "cundill", "barsi", "gray", "cheah", "lemaire", "ptj", "minervini", "druckenmiller", "oneil", "livermore", "dennis", "seykota", "eckhardt", "raschke", "thorp", "kovner", "marcus", "homma", "jobs", "bezos", "ratantata", "grove", "walton", "nadella", "chouinard", "murthy", "kurien", "inamori", "matsushita", "hhonda", "morita", "musk", "cao", "ibrahim"];
const GLN = 12;
const NEWEST = ["simpson", "lemaire", "homma", "musk", "cao", "ibrahim"];
const UNITS_WORD = {"buffett": "letters", "munger": "talks and letters", "lynch": "books and talks", "graham": "sources", "fisher": "sources", "templeton": "sources", "bogle": "sources", "marks": "sources", "klarman": "sources", "schloss": "sources", "simpson": "sources", "bolton": "sources", "smith": "sources", "keynes": "sources", "lilu": "sources", "duan": "sources", "qiu": "sources", "zhanglei": "sources", "sampat": "sources", "parikh": "sources", "damani": "sources", "honda": "sources", "takeda": "sources", "sawakami": "sources", "watsa": "sources", "parames": "sources", "kostolany": "sources", "cundill": "sources", "barsi": "sources", "gray": "sources", "cheah": "sources", "lemaire": "sources", "ptj": "sources", "minervini": "sources", "druckenmiller": "sources", "oneil": "sources", "livermore": "sources", "dennis": "sources", "seykota": "sources", "eckhardt": "sources", "raschke": "sources", "thorp": "sources", "kovner": "sources", "marcus": "sources", "homma": "sources", "jobs": "sources", "bezos": "sources", "ratantata": "sources", "grove": "sources", "walton": "sources", "nadella": "sources", "chouinard": "sources", "murthy": "sources", "kurien": "sources", "inamori": "sources", "matsushita": "sources", "hhonda": "sources", "morita": "sources", "musk": "sources", "cao": "sources", "ibrahim": "sources"};
const HOOK = {"buffett": "Ran Berkshire Hathaway for sixty years and explained every decision in a yearly letter to its owners.", "munger": "Buffett's partner for over four decades and the master of mental models: ask what would make you fail, then avoid it.", "lynch": "Averaged 29.2% a year at Fidelity's Magellan Fund, about double the S&P 500, then taught ordinary people to find stocks his way.", "graham": "The father of value investing and Buffett's teacher. The 1929 crash nearly wiped him out, so he wrote rules for never being ruined.", "fisher": "Bought Motorola in 1955 and still owned it when he died in 2004: the investor Buffett said made him “15% Fisher”.", "templeton": "Bought 104 shares at $1 or less as war broke out in 1939, and only four became worthless: buying at maximum pessimism.", "bogle": "Critics called his first index fund “Bogle's folly”. Buffett later said he deserved a statue for helping American investors.", "marks": "The Oaktree co-founder whose memos Buffett said he opened first: risk, market cycles and second-level thinking, in plain words.", "klarman": "His book Margin of Safety had a first print of 5,000; used copies later sold for over $1,000. His first rule: avoid losing money.", "schloss": "Beat the market over 47 years with no college degree, no company visits and no inside talk: just cheap shares, about a hundred at a time.", "simpson": "Picked shares for GEICO for 31 years, owned about ten at a time, and for years was the only person besides Buffett investing for Berkshire.", "bolton": "£1,000 in his Fidelity fund grew to about £147,000 over 28 years, by buying good companies the crowd had given up on.", "smith": "Sacked in 1992 for exposing creative accounting, he built Fundsmith on three rules: buy good companies, don't overpay, do nothing.", "keynes": "The 20th century's most famous economist failed at forecasting markets, then picked a few cheap shares and averaged 16% a year to the UK market's 10.4%.", "lilu": "The only outside manager Charlie Munger said he ever invested with: Li Lu reached America in 1989 with little money and less English.", "duan": "Built the companies behind OPPO and vivo, paid $620,100 for lunch with Buffett, and keeps a list of things he will never do.", "qiu": "Three questions run his whole method: why is it cheap, why is it good, why buy now? He built Gaoyi past ¥100 billion on them.", "zhanglei": "Started Hillhouse with $20 million from Yale; by 2020 it had made Yale about $2.4 billion. An early backer of Tencent and JD.com.", "sampat": "India's original value investor: bought Gillette's Indian arm at ₹16, jogged 7 km a day, and taught Parag Parikh and Radhakishan Damani.", "parikh": "India's pioneer of behavioural finance: told clients to sell tech shares in 1999, then launched a fund with one scheme and his own money in it.", "damani": "Dalal Street's famous bear turned patient investor, then built DMart from two stores to 365, owning its shops and paying suppliers fast.", "honda": "Saved a quarter of every pay cheque from age 25 and invested it. The poor farmer's son grew rich, then gave almost all of it away.", "takeda": "Made Japan's favourite baby biscuit, then quietly owned slices of over a hundred companies, tending each like a field.", "sawakami": "Founded Japan's first independent fund company in 1999 and kept preaching patience for decades, when few in Japan would listen.", "watsa": "Called Canada's Warren Buffett: arrived from Hyderabad with almost no money and grew Fairfax's book value about 18.7% a year for 40 years.", "parames": "Taught himself from Peter Lynch and Buffett's letters, then beat Spain's market for 21 years and kept going through his worst ones.", "kostolany": "Rich twice, broke in between: the speculator who taught Germany how crowds move markets.", "cundill": "The Indiana Jones of Canadian money: read Graham on a plane in 1973, then hunted the world for shares selling below their liquidation value.", "barsi": "From shoeshine boy in São Paulo to Brazil's biggest individual investor, built one dividend share at a time.", "gray": "Built South Africa's biggest private fund firm and Orbis, then gave his control to charity. Earlier, his Fidelity fund rose 10% in the 1962 crash.", "cheah": "Asia's Warren Buffett: sold pineapples as a boy in Penang, spent 17 years as a journalist, then built Value Partners from under US$5 million.", "lemaire": "The VOC's biggest early investor, who in 1609 wrote the first known shareholder complaint, bet against its shares, and lost the bet.", "ptj": "The accounts he ran lost 60 to 70% on one cotton trade in 1979. He rebuilt his rules around defence; in the 1987 crash year his flagship fund reported 125.9% after fees.", "minervini": "Went broke in the 1980s, then studied history's biggest winning stocks and won the U.S. Investing Championship twice, in 1997 and 2021.", "druckenmiller": "Came up with the 1992 bet against the pound at Soros's Quantum Fund, then reported about 30% a year at his own fund without a losing year.", "oneil": "Turned $5,000 into $200,000 in 1962 and 1963, then founded Investor's Business Daily to teach his method, CAN SLIM.", "livermore": "Made about $100 million in the 1929 crash, went broke four times, and left rules traders still quote.", "dennis": "Started with $400, built a fortune estimated at $200 million, then bet a friend that trading could be taught and trained 23 beginners: the Turtles.", "seykota": "A pioneer of computer trading: tested ideas on punched cards in 1970 and grew one reported account more than 250,000%.", "eckhardt": "Bet Richard Dennis that great traders are born, not made, and lost. Then ran a fund with a public record since 1991.", "raschke": "The first woman in the Market Wizards books: traded options on the floor from 1981 and published setups such as Turtle Soup.", "thorp": "Beat blackjack by counting cards, built the first wearable computer with Claude Shannon, then took the maths to Wall Street.", "kovner": "A former cab driver who started with $3,000 on a credit card, learned from Michael Marcus, and ran Caxton Associates for 28 years.", "marcus": "Lost everything several times before Ed Seykota taught him, then reputedly turned $30,000 into $80 million and trained Bruce Kovner.", "homma": "An 18th-century rice merchant of Sakata, credited with candlestick charts and a perfect record; the record shows sensible rules about crowds, and a lot of legend.", "jobs": "Fired from Apple at 30, he came back when it was close to collapse, cut it to four products, then made the iMac, iPod and iPhone.", "bezos": "Left Wall Street at 30 to sell books online, wrote to Amazon's owners every year about the long term, and built one of the world's largest companies.", "ratantata": "Started on the Tata Steel shop floor, led the group for 21 years, bought Tetley, Corus and Jaguar Land Rover, and kept charities as its main owner.", "grove": "A refugee from Hungary who was at Intel from day one, moved it from memory chips to microprocessors, and wrote Only the Paranoid Survive.", "walton": "Lost his first store when the landlord took it back. Then he opened the first Walmart in 1962 and built America's biggest retailer on low prices.", "nadella": "Took over Microsoft in 2014 when it looked like a fading giant, made peace with old rivals, wrote off a failed phone business and bet on the cloud and AI.", "chouinard": "Told climbers to stop buying his best seller, built Patagonia almost by accident, and in 2022 gave the company away to fight climate change.", "murthy": "Started Infosys in 1981 with ₹10,000 borrowed from his wife, refused to sell it for $1 million, and shared its shares with his staff.", "kurien": "Posted against his will to a Gujarat creamery in 1949, he stayed to help farmers build Amul and helped India become the world's largest milk producer.", "inamori": "Founded Kyocera at 27 and ran it as small teams that each knew their own profit. At 78, he rescued Japan Airlines without pay.", "matsushita": "Left school at nine, refused to sack anyone in the Depression, and gave the company now called Panasonic a 250-year mission.", "hhonda": "Toyota rejected his first piston rings, and a bomb and an earthquake wrecked his factories. He still built Honda and the Super Cub, the most-produced motor vehicle ever.", "morita": "Turned down an order for 100,000 radios to keep the Sony name, moved his family to New York, and backed the Walkman when colleagues doubted it.", "musk": "Put his PayPal money into rockets and electric cars, came within days of losing both in 2008, then landed the first reusable orbital booster.", "cao": "Left school at 14 to sell tobacco and fruit, then built the world's largest maker of car glass and gave away billions of yuan in shares.", "ibrahim": "Built Celtel across Africa when no bank would lend, banned bribes, sold it for $3.4 billion and set up a prize for leaders who leave office on time."};
const STOOD = {"jobs": ["Focus", "Design"], "bezos": ["Customers", "Long term"], "ratantata": ["Integrity", "Going global"], "grove": ["Vigilance", "Execution"], "walton": ["Low prices", "Thrift"], "nadella": ["Empathy", "Learning"], "chouinard": ["Planet first", "Quality"], "murthy": ["Governance", "People"], "kurien": ["Farmers first", "Cooperation"], "inamori": ["Pure motive", "People first"], "matsushita": ["Society first", "Long view"], "hhonda": ["Fail forward", "Joy of making"], "morita": ["Own brand", "Think global"], "musk": ["First principles", "Bold bets"], "cao": ["Focus", "Giving back"], "ibrahim": ["No bribes", "Good governance"]};
const VSL = {"buffett": [["buffett-vs-munger", "Charlie Munger"], ["graham-vs-buffett", "Benjamin Graham"], ["bogle-vs-buffett", "John Bogle"]], "munger": [["buffett-vs-munger", "Warren Buffett"]], "graham": [["graham-vs-buffett", "Warren Buffett"]], "bogle": [["bogle-vs-buffett", "Warren Buffett"]], "lynch": [["lynch-vs-fisher", "Philip Fisher"]], "fisher": [["lynch-vs-fisher", "Peter Lynch"]], "marks": [["marks-vs-klarman", "Seth Klarman"]], "klarman": [["marks-vs-klarman", "Howard Marks"]], "ratantata": [["ratan-tata-vs-narayana-murthy", "N. R. Narayana Murthy"]], "murthy": [["ratan-tata-vs-narayana-murthy", "Ratan Tata"]], "hhonda": [["honda-vs-morita", "Akio Morita"]], "morita": [["honda-vs-morita", "Soichiro Honda"]], "livermore": [["livermore-vs-paul-tudor-jones", "Paul Tudor Jones"]], "ptj": [["livermore-vs-paul-tudor-jones", "Jesse Livermore"]]};
const FAM = {"buffett": "Value", "munger": "Quality", "lynch": "Growth", "graham": "Value", "fisher": "Quality", "templeton": "Contrarian", "bogle": "Index", "marks": "Contrarian", "klarman": "Value", "schloss": "Value", "simpson": "Quality", "bolton": "Contrarian", "smith": "Quality", "keynes": "Value", "lilu": "Value", "duan": "Quality", "qiu": "Value", "zhanglei": "Growth", "sampat": "Value", "parikh": "Value", "damani": "Value", "honda": "Dividends", "takeda": "Dividends", "sawakami": "Value", "watsa": "Contrarian", "parames": "Value", "kostolany": "Contrarian", "cundill": "Value", "barsi": "Dividends", "gray": "Contrarian", "cheah": "Value", "lemaire": "Contrarian", "ptj": "Macro", "minervini": "Growth", "druckenmiller": "Macro", "oneil": "Growth", "livermore": "Trend", "dennis": "Trend", "seykota": "Trend", "eckhardt": "Trend", "raschke": "Short-term", "thorp": "Quant", "kovner": "Macro", "marcus": "Macro", "homma": "Contrarian", "jobs": "Builder", "bezos": "Builder", "ratantata": "Builder", "grove": "Builder", "walton": "Builder", "nadella": "Builder", "chouinard": "Builder", "murthy": "Builder", "kurien": "Builder", "inamori": "Builder", "matsushita": "Builder", "hhonda": "Builder", "morita": "Builder", "musk": "Builder", "cao": "Builder", "ibrahim": "Builder"};
const SIM = {"buffett": "keynes", "munger": "smith", "lynch": "zhanglei", "graham": "keynes", "fisher": "smith", "templeton": "bolton", "marks": "bolton", "klarman": "keynes", "schloss": "keynes", "simpson": "smith", "bolton": "watsa", "smith": "duan", "keynes": "lilu", "lilu": "sampat", "duan": "munger", "qiu": "sampat", "zhanglei": "minervini", "sampat": "sawakami", "parikh": "sawakami", "damani": "sawakami", "honda": "barsi", "takeda": "barsi", "sawakami": "parames", "watsa": "homma", "parames": "buffett", "kostolany": "homma", "cundill": "buffett", "barsi": "honda", "gray": "homma", "cheah": "buffett", "lemaire": "homma", "ptj": "druckenmiller", "minervini": "lynch", "druckenmiller": "kovner", "oneil": "lynch", "livermore": "seykota", "dennis": "eckhardt", "seykota": "livermore", "eckhardt": "livermore", "kovner": "ptj", "marcus": "ptj", "homma": "templeton", "jobs": "ratantata", "bezos": "grove", "ratantata": "walton", "grove": "nadella", "walton": "chouinard", "nadella": "murthy", "chouinard": "kurien", "murthy": "inamori", "kurien": "matsushita", "inamori": "hhonda", "matsushita": "morita", "hhonda": "musk", "morita": "cao", "musk": "ibrahim", "cao": "jobs", "ibrahim": "jobs"};
const SPECIAL = {"buffett": ["His own mistakes", "Errors he admitted in the letters, and what each one taught him."], "munger": ["Twenty-five ways the mind misleads us", "His checklist of mental traps, with a guard against each."], "lynch": ["Try it yourself", "Seven small tools that turn his rules into practice."], "graham": ["Seven tests and a price check", "Try his seven tests for the defensive investor on a company you know, then check its price against them."], "fisher": ["The fifteen points", "Tick off his fifteen points for a company you know, then see his three reasons to sell and his ten don'ts."], "templeton": ["Where is the mood?", "Tap a stage of the market's mood to see what he did there, then read his 16 rules in brief."], "bogle": ["What fees really cost", "See how a small yearly fee grows into a large share of your savings over decades, then his rules in brief."], "marks": ["Take the temperature", "Pick the side of each pair that describes the market today and see where the pendulum swings."], "klarman": ["Three values, one margin", "Value a business three ways, lean on the most cautious, and see the margin of safety at today's price."], "schloss": ["His one-page note", "His typed 1994 note of 16 factors, in our words, and a quick check in his style."], "simpson": ["25 years against the market", "What $1 became with him and in the S&P 500, every year side by side, and his five principles."], "bolton": ["Before you buy, and when to sell", "His questions before buying, and his three reasons to sell. Tick them off for a company you know."], "smith": ["The quality test", "His numbers for a good company, his ten rules, and the accounting tricks he exposed."], "keynes": ["How he changed", "Forecaster first, stock picker after: the change, his three principles, and an honest note."], "lilu": ["Before you buy: his ideas as questions", "Eight questions to ask of any company, and his six principles. Tick them off for a company you know."], "duan": ["A stop-doing list", "Start your own list, see the rules BBK lived by, and his test before any decision."], "qiu": ["Three questions, one checklist", "Why cheap, why good, why now: tick them off for a company you know, then rank its industry by its moons."], "zhanglei": ["Long-term, and an honest note", "His four signs of a great entrepreneur, what he looks for in people, and a regulatory matter you should know about."], "sampat": ["The Sampat screen", "Run his rules on a company you know: simple, cash-rich, little debt, bought near a multi-year low. Then his four touchstone values."], "parikh": ["Spot the bias", "Six everyday moments from Indian investing. Tap the mistake you see, then read why. Then his four marks of a good business."], "damani": ["The DMart flywheel", "Tap each step to see how low costs become low prices, more shoppers and lower costs again. Then an honest note."], "honda": ["The quarter-rule snowball", "Put in your own pay and see where saving a quarter could take you, then his three steps and his selling rule."], "takeda": ["Would he be its danna?", "Tick his tests for a company you know, then his farmer's year in four steps."], "sawakami": ["Investing or money-rolling?", "Six everyday moments: tap which one each is, then read why. Then an honest note."], "watsa": ["Protection or a bet?", "Fairfax's guiding principles in brief, four examples to sort, then an honest note."], "parames": ["His checklist", "Tick his tests for a company you know, then two ways to see risk."], "kostolany": ["Shaky hands or hard-boiled?", "Five everyday moments: tap which one each is, then the four Gs and an honest note."], "cundill": ["The Cundill screen", "Run his six tests on a company you know, then three trades and their lessons."], "barsi": ["His pension portfolio", "Tick his tests for a company you know, his three nevers, then an honest note."], "gray": ["Crowd or contrarian?", "Four choices, the crowd's side and his, then five lessons he left."], "cheah": ["Buy or wait?", "Four situations: tap what he would do, then an honest note."], "lemaire": ["Myths and facts", "Five things often said about him, checked against the historians, and how a 1609 short sale worked."], "ptj": ["His trademark: five to one", "Test the arithmetic of 5:1 yourself, his rules on one card, defence or offence, then an honest note."], "minervini": ["His trademark: the Trend Template", "Run his eight tests on any stock, the VCP in four steps, leader or laggard, then an honest note."], "druckenmiller": ["His trademark: the pound trade", "Replay Black Wednesday hour by hour, test how much you make when right, Fed or earnings, then an honest note."], "oneil": ["His trademark: the cup with handle", "Build a cup with handle and test it against his rules, tick the CAN SLIM letters, buy or wait, then an honest note."], "livermore": ["His trademark: test, then add", "Test-and-add against averaging down, day by day, his rules from 1940, his rule or his mistake, then an honest note."], "dennis": ["His trademark: the Turtle rules", "Run the Turtle rules day by day, size a position the Turtle way, rule or feeling, the rules on one page, then an honest note."], "seykota": ["His trademark: rules and small bets", "Try a moving-average system, bet small or big on the same trades, his five rules, then an honest note."], "eckhardt": ["His trademark: never fool yourself", "Grow $1,000 with his fund year by year, tune a system until it over-fits, Eckhardt or the crowd, then an honest note."], "raschke": ["Her trademark: read the pattern, lose small", "Step through Turtle Soup against a Turtle trader, guess the setup, five of her patterns, then an honest note."], "thorp": ["His trademark: find an edge, bet the right amount", "Try the Kelly rule, build a convertible hedge, edge or no edge, then an honest note."], "kovner": ["His trademark: imagine other worlds, risk very little", "Try correlation, test his rules, his advice for beginners, then an honest note."], "marcus": ["His trademark: three confirmations, and out when in doubt", "Check three confirmations, read the market's tone, his lessons from Seykota, then an honest note."], "homma": ["Ten claims, graded", "Ten things said about him, graded A to D against the sources, and his rules to try on four situations."], "jobs": ["His trademark: saying no", "Apply his four-box rule to Apple's 1997 tangle, step through the comeback, his three Stanford stories, then an honest note."], "bezos": ["His trademark: Day 1", "Step from a garage to Day 1, sort one-way from two-way doors, check a team against his four Day 1 defences, then an honest note."], "ratantata": ["His trademark: going global", "Step through his big deals, answer four Tata-way questions, then an honest note."], "grove": ["His trademark: walk out the door and come back in", "Try the door test, step from memory to microprocessors, five management ideas, wave or tsunami, then an honest note."], "walton": ["His trademark: cut the price, sell far more", "Try his price lesson, see how he answered rivals, step from one shop to today, his ten rules, would Mr. Sam do it, then an honest note."], "nadella": ["His trademark: hit refresh", "Hit refresh on the old Microsoft, step from fading giant to $4 trillion, five ideas from his book, learn-it-all or know-it-all, then an honest note."], "chouinard": ["His trademark: cause no unnecessary harm", "Count the years you keep a jacket, step from a backyard forge to a company owned for the planet, five ideas from his book, would Yvon do it, then an honest note."], "murthy": ["His trademark: when in doubt, disclose", "Sell for $1 million or hold on, step from ₹10,000 to a global company, five ideas he returns to, would Murthy do it, then an honest note."], "kurien": ["His trademark: let the farmers own it", "See what changed when the farmers took over, step from a sleepy creamery to No. 1 in milk, five ideas from his work, would Kurien do it, then an honest note."], "inamori": ["His trademark: is my motive virtuous or selfish?", "Try his equation, step from a Kyoto workshop to an airline rescue, five ideas from his philosophy, would Inamori do it, then an honest note."], "matsushita": ["His trademark: a company is entrusted to us by society", "Find where we are in his 250-year plan, see his answer to the 1929 slump, step from a socket to Panasonic, would Matsushita do it, then an honest note."], "hhonda": ["His trademark: success is 99% failure", "Flip his failures, step from a blacksmith's son to the Super Cub, five ideas from Honda and Fujisawa, would Honda do it, then an honest note."], "morita": ["His trademark: own your name", "Take the 1955 order or keep your name, step from a burned-out store to the Walkman, five ideas from Morita, would Morita do it, then an honest note."], "musk": ["His trademark: first principles", "Flip five assumptions, step from Pretoria to the largest IPO, five ideas from Musk, would Musk do it, then an honest note."], "cao": ["His trademark: do one thing well", "Flip five hardships, step from a fruit seller to the glass king, five ideas from Cao, would Cao do it, then an honest note."], "ibrahim": ["His trademark: not a single dollar", "Flip five doubts, step from Sudan to Africa's phone pioneer, five ideas from Ibrahim, would Ibrahim do it, then an honest note."]};
const SP_LINK = {"graham": {"3": ["sp-gnum", "Check a price with the Graham number ↓"], "5": [null, "Try the seven tests on a company ↓"]}, "fisher": {"2": [null, "Tick the fifteen points for a company ↓"], "6": ["sp-sell", "See his three reasons to sell ↓"]}, "templeton": {"1": [null, "Tap through the four moods ↓"], "9": ["sp-r16", "See all 16 rules in brief ↓"]}, "bogle": {"2": [null, "Work out what a fee costs you ↓"], "6": ["sp-rules", "See his rules in brief ↓"]}, "marks": {"4": [null, "Take the market's temperature ↓"], "6": [null, "Take the market's temperature ↓"], "10": ["sp-memos", "Four memos to start with ↓"]}, "klarman": {"2": [null, "Try the margin of safety tool ↓"], "5": [null, "Value a business three ways ↓"], "6": ["sp-look", "Where he looks ↓"]}, "schloss": {"1": ["sp-note", "Read his 16 factors ↓"], "2": [null, "Check a share in his style ↓"]}, "simpson": {"1": ["sp-rules", "His five principles ↓"], "9": ["sp-years", "Every year, 1980 to 2004 ↓"]}, "bolton": {"2": [null, "Use his checklist on a company you know ↓"], "8": ["sp-sell", "See his three reasons to sell ↓"]}, "smith": {"2": [null, "See the full table, and check a company ↓"], "5": ["sp-tricks", "See all nine tricks ↓"]}, "keynes": {"2": [null, "Before and after, side by side ↓"], "3": [null, "His three principles on one card ↓"]}, "lilu": {"1": [null, "Check a company against his ideas ↓"]}, "duan": {"3": ["sp-bbk", "See BBK's list, and start your own ↓"]}, "qiu": {"1": [null, "Run the three questions on a company ↓"], "4": ["sp-moons", "Rank an industry by its moons ↓"]}, "zhanglei": {"5": [null, "His four signs on one card ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "sampat": {"4": [null, "Try his screen on a company ↓"], "8": ["sp-touch", "See his four touchstone values ↓"]}, "parikh": {"4": [null, "Spot the bias in six Indian examples ↓"], "6": ["sp-good", "His four marks on one card ↓"]}, "damani": {"6": [null, "Tap through the DMart flywheel ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "honda": {"2": [null, "Try the quarter rule on your pay ↓"], "8": ["sp-sell", "His selling rule on one card ↓"]}, "takeda": {"4": [null, "Would he be this company's danna? ↓"], "5": ["sp-farm", "The farmer's year in four steps ↓"]}, "sawakami": {"2": [null, "Investing or money-rolling? Try six examples ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "watsa": {"4": ["sp-principles", "Fairfax's principles on one card ↓"], "5": ["sp-protect", "Protection or a bet? Try four examples ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "parames": {"5": ["sp-risk", "Two ways to see risk ↓"], "6": [null, "Try his checklist on a company ↓"]}, "kostolany": {"2": ["sp-honest", "Read the honest note ↓"], "7": ["sp-gs", "The four Gs on one card ↓"], "8": [null, "Shaky or hard-boiled? Try five examples ↓"]}, "cundill": {"4": [null, "Run his six tests on a company ↓"], "9": ["sp-trades", "Three trades, three lessons ↓"]}, "barsi": {"5": [null, "Would it fit his pension portfolio? ↓"], "7": ["sp-never", "His three nevers ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "gray": {"4": ["sp-pairs", "Crowd or contrarian? ↓"], "7": ["sp-lessons", "Five lessons he left ↓"]}, "cheah": {"7": ["sp-crowd", "Buy or wait? Try four situations ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "lemaire": {"5": ["sp-short", "How his short sale worked ↓"], "6": ["sp-myths", "Myths and facts ↓"]}, "ptj": {"5": ["sp-def", "Defence or offence? Try four cases ↓"], "6": ["sp-rr", "Try the five-to-one calculator ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "minervini": {"5": ["sp-tt", "Run the Trend Template yourself ↓"], "6": ["sp-vcp", "The VCP in four steps ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "druckenmiller": {"3": ["sp-fed", "Fed or earnings? Try four cases ↓"], "5": ["sp-rr", "Try the right-and-wrong calculator ↓"], "6": ["sp-bw", "Replay Black Wednesday ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "oneil": {"6": ["sp-cup", "Build a cup with handle yourself ↓"], "7": ["sp-buy", "Buy, wait or sell? Try five cases ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "livermore": {"4": ["sp-lv", "His rule or his mistake? Try five cases ↓"], "7": ["sp-pyr", "Test and add, or average down? Step through it ↓"], "9": ["sp-honest", "Read the honest note ↓"], "10": ["sp-rules", "His rules from 1940 ↓"]}, "dennis": {"4": ["sp-turtle", "Run the Turtle rules yourself ↓"], "7": ["sp-unit", "Size a position the Turtle way ↓"], "8": ["sp-rule", "Rule or feeling? Try five cases ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "seykota": {"2": ["sp-ema", "Try a moving-average system ↓"], "5": ["sp-rules", "His five rules ↓"], "6": ["sp-bet", "Bet small or big? Try it ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "eckhardt": {"3": ["sp-grow", "Grow $1,000 year by year ↓"], "4": ["sp-maxim", "Eckhardt or the crowd? Try five ↓"], "7": ["sp-fit", "Tune a system yourself ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "raschke": {"5": ["sp-soup", "Step through Turtle Soup yourself ↓"], "6": ["sp-which", "Which setup is it? Try five ↓"], "8": ["sp-which", "Her rule or not? Try five ↓"], "4": ["sp-honest", "Read the honest note ↓"]}, "thorp": {"3": ["sp-kelly", "Try the Kelly rule yourself ↓"], "5": ["sp-hedge", "Build a hedge yourself ↓"], "7": ["sp-honest", "Read the honest note ↓"], "9": ["sp-edge", "Edge or no edge? Try five ↓"]}, "kovner": {"8": ["sp-corr", "Try correlation yourself ↓"], "6": ["sp-rule", "His rule or not? Try five ↓"], "7": ["sp-novice", "His advice for beginners ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "marcus": {"7": ["sp-confirm", "Check the three confirmations ↓"], "8": ["sp-tone", "What is the market telling you? ↓"], "4": ["sp-seykota", "Lessons from Seykota ↓"], "6": ["sp-honest", "Read the honest note ↓"]}, "homma": {"6": ["sp-try", "Try his rules on four situations ↓"], "8": ["sp-grades", "See the ten claims, graded ↓"]}, "jobs": {"5": ["sp-grid", "Draw his four boxes yourself ↓"], "6": ["sp-story", "Step through the comeback ↓"], "7": ["sp-stan", "His three Stanford stories ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "bezos": {"3": ["sp-story", "Step through Amazon's story ↓"], "7": ["sp-doors", "One-way or two-way? Try five cases ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "ratantata": {"6": ["sp-story", "Step through his deals ↓"], "7": ["sp-way", "The Tata way? Try four cases ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "grove": {"6": ["sp-door", "Try the door test yourself ↓"], "5": ["sp-story", "Step through the switch ↓"], "4": ["sp-hom", "Five ideas from his book ↓"], "7": ["sp-ten", "Wave or tsunami? Try five ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "walton": {"4": ["sp-price", "Try his price lesson ↓"], "5": ["sp-story", "Step through his growth ↓"], "9": ["sp-rules", "His ten rules ↓"], "7": ["sp-mrsam", "Would Mr. Sam do it? Try seven ↓"], "10": ["sp-honest", "Read the honest note ↓"], "11": ["sp-moves", "Their move, his answer: six cards ↓"], "12": ["sp-mrsam", "Would Mr. Sam do it? Try seven ↓"], "14": ["sp-honest", "Read the honest note ↓"], "15": ["sp-story", "Step from one shop to today ↓"]}, "nadella": {"5": ["sp-refresh", "Hit refresh yourself ↓"], "10": ["sp-story", "Step through his moves ↓"], "3": ["sp-ideas", "Five ideas from his book ↓"], "6": ["sp-learn", "Learn-it-all or know-it-all? Try five ↓"], "7": ["sp-honest", "Read the honest note ↓"]}, "chouinard": {"9": ["sp-jacket", "How long will you keep it? Try it ↓"], "10": ["sp-story", "Step through his choices ↓"], "7": ["sp-ideas", "Five ideas from his book ↓"], "4": ["sp-yvon", "Would Yvon do it? Try five ↓"], "6": ["sp-honest", "Read the honest note ↓"]}, "murthy": {"4": ["sp-sell", "Sell or hold on? Try it ↓"], "8": ["sp-story", "Step through his choices ↓"], "7": ["sp-ideas", "Five ideas he returns to ↓"], "6": ["sp-murthy", "Would Murthy do it? Try five ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "kurien": {"2": ["sp-anand", "Before and after: try it ↓"], "7": ["sp-story", "Step through the milestones ↓"], "9": ["sp-ideas", "Five ideas from his work ↓"], "3": ["sp-kurien", "Would Kurien do it? Try five ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "inamori": {"5": ["sp-eq", "Try his equation ↓"], "10": ["sp-story", "Step through his choices ↓"], "4": ["sp-ideas", "Five ideas from his philosophy ↓"], "3": ["sp-inamori", "Would Inamori do it? Try five ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "matsushita": {"5": ["sp-plan", "Where are we in the plan? Try it ↓"], "3": ["sp-1929", "The 1929 slump: try it ↓"], "8": ["sp-story", "Step through his choices ↓"], "9": ["sp-matsushita", "Would Matsushita do it? Try five ↓"], "7": ["sp-honest", "Read the honest note ↓"]}, "hhonda": {"2": ["sp-fail", "Flip his failures ↓"], "7": ["sp-story", "Step through his choices ↓"], "4": ["sp-ideas", "Five ideas from Honda and Fujisawa ↓"], "8": ["sp-hhonda", "Would Honda do it? Try five ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "morita": {"4": ["sp-bulova", "Take the order or keep the name? Try it ↓"], "2": ["sp-story", "Step through his choices ↓"], "8": ["sp-ideas", "Five ideas from Morita ↓"], "6": ["sp-morita", "Would Morita do it? Try five ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "musk": {"4": ["sp-first", "Flip five assumptions ↓"], "5": ["sp-story", "Step through his choices ↓"], "9": ["sp-ideas", "Five ideas from Musk ↓"], "6": ["sp-musk", "Would Musk do it? Try five ↓"], "10": ["sp-honest", "Read the honest note ↓"]}, "cao": {"2": ["sp-hard", "Flip five hardships ↓"], "4": ["sp-story", "Step through his choices ↓"], "7": ["sp-ideas", "Five ideas from Cao ↓"], "6": ["sp-cao", "Would Cao do it? Try five ↓"], "9": ["sp-honest", "Read the honest note ↓"]}, "ibrahim": {"5": ["sp-doubts", "Flip five doubts ↓"], "4": ["sp-story", "Step through his choices ↓"], "10": ["sp-ideas", "Five ideas from Ibrahim ↓"], "6": ["sp-mo", "Would Ibrahim do it? Try five ↓"], "9": ["sp-honest", "Read the honest note ↓"]}};
const COUNTRIES = [{"id": "usa", "name": "USA", "flag": "🇺🇸", "picks": [["#buffett", "WB", "a-buffett", "Warren Buffett", "30 of his letters to Berkshire owners, 1995 to 2024"], ["#munger", "CM", "a-munger", "Charlie Munger", "His talks and letters on thinking clearly, 1982 to 2014"], ["#lynch", "PL", "a-lynch", "Peter Lynch", "His books and talks on finding good stocks yourself"], ["#graham", "BG", "a-graham", "Benjamin Graham", "The father of value investing: Mr Market and the margin of safety"], ["#fisher", "PF", "a-fisher", "Philip Fisher", "Scuttlebutt, fifteen points, and holding great companies"], ["#templeton", "JT", "a-templeton", "John Templeton", "Buying at the point of maximum pessimism, worldwide"], ["#bogle", "JB", "a-bogle", "John Bogle", "Index funds, low costs and staying the course"], ["#marks", "HM", "a-marks", "Howard Marks", "Memos on risk, cycles and second-level thinking"], ["#klarman", "SK", "a-klarman", "Seth Klarman", "Margin of safety: avoid loss first, then wait"], ["#schloss", "WS", "a-schloss", "Walter Schloss", "Cheap shares, simple rules, and a market-beating record over 47 years"], ["#simpson", "LS", "a-simpson", "Lou Simpson", "Buffett's other stock picker: ten great businesses, few decisions, 25 years ahead of the market"], ["#timeline", "✦", "a-timeline", "The Timeline", "Buffett, Munger and Lynch: three lives, one century"]], "start": "New here? Start with <a href=\"#buffett\">Buffett</a>. Then take the <a href=\"#timeline-invest\">could-you-have-held-on test</a>."}, {"id": "uk", "name": "UK", "flag": "🇬🇧", "picks": [["#bolton", "AB", "a-bolton", "Anthony Bolton", "Contrarian stock picking at Fidelity, 1979 to 2007"], ["#smith", "TS", "a-smith", "Terry Smith", "Good companies, sensible prices, and doing nothing"], ["#keynes", "JK", "a-keynes", "John Maynard Keynes", "The economist who ran his college's money, 1921 to 1946"], ["#timeline-uk", "✦", "a-timeline", "The UK Timeline", "Three British lives and 144 years, 1883 to today"]], "start": "New here? Start with <a href=\"#keynes-idea-3\">Keynes's three principles</a>. Then try <a href=\"#bolton-special\">Bolton's checklist</a> on a company you know."}, {"id": "china", "name": "China", "flag": "🇨🇳", "picks": [["#lilu", "LL", "a-lilu", "Li Lu", "Himalaya Capital, Munger's chosen manager, since 1997"], ["#duan", "DY", "a-duan", "Duan Yongping", "Buy businesses you understand, and a stop-doing list"], ["#qiu", "QG", "a-qiu", "Qiu Guolu", "Three questions: why cheap, why good, why now"], ["#zhanglei", "ZL", "a-zhanglei", "Zhang Lei", "Hillhouse, long-termism and great entrepreneurs"]], "start": "New here? Start with <a href=\"#duan-special\">Duan's stop-doing list</a>. Then try <a href=\"#qiu-special\">Qiu's three questions</a> on a company you know."}, {"id": "india", "name": "India", "flag": "🇮🇳", "picks": [["#sampat", "CS", "a-sampat", "Chandrakant Sampat", "India's original value investor, from the 1950s"], ["#parikh", "PP", "a-parikh", "Parag Parikh", "Behavioural finance, one honest fund, and patience"], ["#damani", "RD", "a-damani", "Radhakishan Damani", "From Dalal Street's quiet bear to DMart's founder"]], "start": "New here? Start with <a href=\"#sampat\">Sampat</a>, who taught the other two. Then try <a href=\"#parikh-special\">Parikh's bias quiz</a>."}, {"id": "japan", "name": "Japan", "flag": "🇯🇵", "picks": [["#honda", "SH", "a-honda", "Seiroku Honda", "Save a quarter, let it snowball, give it back"], ["#takeda", "WT", "a-takeda", "Wahei Takeda", "The biscuit maker who became a patron of 100 companies"], ["#sawakami", "AS", "a-sawakami", "Atsuto Sawakami", "Japan's evangelist of long-term investing"]], "start": "New here? Start with <a href=\"#honda-special\">Honda's quarter rule</a> on your own pay. Then try <a href=\"#sawakami-special\">Sawakami's test</a>: investing or money-rolling?"}, {"id": "world", "name": "World", "flag": "🌍", "picks": [["#watsa", "PW", "a-watsa", "Prem Watsa", "Canada: Fairfax, protection and forty years of letters"], ["#parames", "FP", "a-parames", "Francisco García Paramés", "Spain: self-taught value, Austrian economics, patience"], ["#kostolany", "AK", "a-kostolany", "André Kostolany", "Hungary to Germany: crowds, cycles and the four Gs"], ["#cundill", "PC", "a-cundill", "Peter Cundill", "Canada: a dollar for forty cents, anywhere on earth"], ["#barsi", "LB", "a-barsi", "Luiz Barsi Filho", "Brazil: the king of dividends, one share a month"], ["#gray", "AG", "a-gray", "Allan Gray", "South Africa: contrarian, patient, and generous"], ["#cheah", "CC", "a-cheah", "Cheah Cheng Hye", "Malaysia and Hong Kong: from reporter to Asia's Buffett"], ["#lemaire", "LM", "a-lemaire", "Isaac Le Maire", "The first shareholder activist and the first bear raider, Amsterdam 1609"]], "start": "Great investors the English-speaking world barely knows. Start with <a href=\"#watsa\">Watsa</a>, then try <a href=\"#kostolany-special\">Kostolany's shaky-hands test</a>."}, {"id": "traders", "name": "Traders", "flag": "📊", "picks": [["#ptj", "PTJ", "a-ptj", "Paul Tudor Jones", "USA: defence first, five to one, and the 1987 crash"], ["#minervini", "MM", "a-minervini", "Mark Minervini", "USA: the Trend Template, the VCP and two championships"], ["#druckenmiller", "SD", "a-druckenmiller", "Stanley Druckenmiller", "USA: liquidity, bet sizing and the 1992 pound trade"], ["#oneil", "WO", "a-oneil", "William O'Neil", "USA: CAN SLIM, the cup with handle and the 7 to 8% rule"], ["#livermore", "JL", "a-livermore", "Jesse Livermore", "USA: the line of least resistance, and four fortunes won and lost"], ["#dennis", "RD", "a-dennis", "Richard Dennis", "USA: trend following and the Turtle experiment"], ["#seykota", "ES", "a-seykota", "Ed Seykota", "USA: computer trend systems, small bets and the Trading Tribe"], ["#eckhardt", "WE", "a-eckhardt", "William Eckhardt", "USA: risk, over-fitting and a public record since 1991"], ["#raschke", "LR", "a-raschke", "Linda Raschke", "USA: short-term patterns, Turtle Soup and taking small losses"], ["#thorp", "ET", "a-thorp", "Ed Thorp", "USA: beating blackjack, the Kelly rule and the first quant fund"], ["#kovner", "BK", "a-kovner", "Bruce Kovner", "USA: global macro, tiny risks and the danger of correlation"], ["#marcus", "MM", "a-marcus", "Michael Marcus", "USA: early ruin, Seykota's lessons and three confirmations"], ["#homma", "MH", "a-homma", "Munehisa Homma", "Japan's legendary rice trader: crowd rules from the 1700s, and the myths that grew around him"]], "start": "For adults (18+). Traders take risks most people should not, and most individuals who trade lose money. Start with <a href=\"#ptj-record\">Paul Tudor Jones's track record</a>, then try <a href=\"#minervini-special\">Mark Minervini's Trend Template</a> on a stock you know. More traders will follow."}, {"id": "leaders", "name": "Leaders", "flag": "🏛️", "picks": [["#jobs", "SJ", "a-jobs", "Steve Jobs", "USA: focus, the four-box grid and the comeback"], ["#bezos", "JB", "a-bezos", "Jeff Bezos", "USA: the long term, Day 1 and two-way doors"], ["#ratantata", "RT", "a-ratantata", "Ratan Tata", "India: thinking big, going global and the Tata Trusts"], ["#grove", "AG", "a-grove", "Andy Grove", "USA: facing reality, 10× forces and high-output management"], ["#walton", "SW", "a-walton", "Sam Walton", "USA: low prices, small towns and associates as partners"], ["#nadella", "SN", "a-nadella", "Satya Nadella", "USA: empathy, a learn-it-all culture and the cloud"], ["#chouinard", "YC", "a-chouinard", "Yvon Chouinard", "USA: clean climbing, slow growth and the planet first"], ["#murthy", "NM", "a-murthy", "N. R. Narayana Murthy", "India: compassionate capitalism, shared wealth and disclosure"], ["#kurien", "VK", "a-kurien", "Verghese Kurien", "India: farmer-owned cooperatives, Amul and Operation Flood"], ["#inamori", "KI", "a-inamori", "Kazuo Inamori", "Japan: people first, amoeba teams and a pure motive"], ["#matsushita", "KM", "a-matsushita", "Konosuke Matsushita", "Japan: a 250-year mission, no lay-offs and divisions"], ["#hhonda", "SH", "a-hhonda", "Soichiro Honda", "Japan: failure, Fujisawa and the Super Cub"], ["#morita", "AM", "a-morita", "Akio Morita", "Japan: own brand, New York and the Walkman"], ["#musk", "EM", "a-musk", "Elon Musk", "USA: first principles, reusable rockets and Tesla"], ["#cao", "CD", "a-cao", "Cao Dewang", "China: car glass, a US court win and giving back"], ["#ibrahim", "MI", "a-ibrahim", "Mo Ibrahim", "Sudan and UK: Celtel, no bribes and a prize for leaders"]], "start": "Founders and chief executives chosen for integrity and a public record. Start with <a href=\"#jobs-special\">Steve Jobs's four boxes</a>, then try <a href=\"#bezos-special\">Jeff Bezos's one-way and two-way doors</a>. More leaders will follow."}];
const REG_COVER = "It covers the United States (Warren Buffett, Charlie Munger, Peter Lynch, Benjamin Graham, Philip Fisher, John Templeton, John Bogle, Howard Marks, Seth Klarman, Walter Schloss and Lou Simpson, plus a Timeline of the first three lives), the United Kingdom (Anthony Bolton, Terry Smith and John Maynard Keynes, plus a UK Timeline), China (Li Lu, Duan Yongping, Qiu Guolu and Zhang Lei), India (Chandrakant Sampat, Parag Parikh and Radhakishan Damani), Japan (Seiroku Honda, Wahei Takeda and Atsuto Sawakami) and the wider world (Prem Watsa, Francisco García Paramés, André Kostolany, Peter Cundill, Luiz Barsi Filho, Allan Gray, Cheah Cheng Hye and Isaac Le Maire), plus a Traders section (Paul Tudor Jones, Mark Minervini, Stanley Druckenmiller, William O'Neil, Jesse Livermore, Richard Dennis, Ed Seykota, William Eckhardt, Linda Raschke, Ed Thorp, Bruce Kovner, Michael Marcus and Munehisa Homma) with extra risk warnings, and a Leaders section on business leaders (Steve Jobs, Jeff Bezos, Ratan Tata, Andy Grove, Sam Walton, Satya Nadella, Yvon Chouinard, N. R. Narayana Murthy, Verghese Kurien, Kazuo Inamori, Konosuke Matsushita, Soichiro Honda, Akio Morita, Elon Musk, Cao Dewang and Mo Ibrahim). More countries will follow, chosen only where there is a public record of their own letters, books, talks or results, and a reputation for integrity.";
const REG_INDEP = "Independent. This site is not affiliated with, endorsed, sponsored or reviewed by any person featured, including Warren Buffett, Peter Lynch, Howard Marks, Seth Klarman, Anthony Bolton, Terry Smith, Li Lu, Duan Yongping, Qiu Guolu, Zhang Lei, Radhakishan Damani, Atsuto Sawakami, Prem Watsa, Francisco García Paramés, Luiz Barsi Filho, Cheah Cheng Hye, Isaac Le Maire, Paul Tudor Jones, Mark Minervini, Stanley Druckenmiller, William O'Neil, Jesse Livermore, Richard Dennis, Ed Seykota, William Eckhardt, Linda Raschke, Ed Thorp, Bruce Kovner, Michael Marcus, Munehisa Homma, Jeff Bezos, Satya Nadella, Yvon Chouinard, N. R. Narayana Murthy, Elon Musk, Cao Dewang, Mo Ibrahim, Charlie Munger's estate, the Keynes estate, and the families or estates of Benjamin Graham, Philip Fisher, John Templeton, John Bogle, Walter Schloss, Lou Simpson, Chandrakant Sampat, Parag Parikh, Seiroku Honda, Wahei Takeda, André Kostolany, Peter Cundill, Allan Gray, Steve Jobs, Ratan Tata, Andy Grove, Sam Walton, Verghese Kurien, Kazuo Inamori, Konosuke Matsushita, Soichiro Honda and Akio Morita, or by Berkshire Hathaway, GEICO, Fisher & Co., Franklin Templeton, the John Templeton Foundation, Vanguard, Oaktree, Baupost, SQ Advisors, Fidelity, Fundsmith, King's College, Cambridge, Himalaya Capital, BBK, Gaoyi Asset Management, Hillhouse, PPFAS Asset Management, PPFAS Mutual Fund, Avenue Supermarts (DMart), Saitama Prefecture, Takeda Honsha, Sawakami Asset Management, Fairfax Financial Holdings, Cobas Asset Management, Bestinver, Fiduka, Mackenzie Investments, McGill University, Unipar, Allan Gray, Orbis, Value Partners, VOC, Tudor Investment Corporation, the Robin Hood Foundation, Minervini Private Access, the U.S. Investing Championship, Duquesne Capital Management, the Quantum Fund, the Harlem Children's Zone, William O'Neil + Co, Investor's Business Daily, C&D Commodities, Dennis Trading Group, the Trading Tribe, Eckhardt Trading Company, the University of Chicago, LBRGroup, LBR Asset Management, Princeton Newport Partners, Ridgeline Partners, Caxton Associates, Commodities Corporation, Apple, NeXT, Pixar, Disney, Amazon, Blue Origin, The Washington Post, D. E. Shaw, Tata Sons, the Tata Trusts, Jaguar Land Rover, Tetley, Intel, Walmart, Sam's Club, Microsoft, LinkedIn, GitHub, OpenAI, Patagonia, Chouinard Equipment, 1% for the Planet, Infosys, Amul, NDDB, IRMA, Kyocera, KDDI, Japan Airlines, Panasonic, PHP Institute, Honda Motor, Sony, Tesla, SpaceX, X, Fuyao Glass, Celtel, MSI, Mo Ibrahim Foundation, any publisher, or any company named. All trademarks and copyrights belong to their owners. Exact quotations are kept short and remain their authors' copyright.";
const SITE_SEARCH = [["Page", "From the Big Bang to You", "Universe timeline for kids: from the Big Bang to you. A free scrolling timeline of the universe for kids: the Big Bang, first stars, the Sun and Earth, dinosaurs, the first humans and the Moon landings. History of the universe Big Bang Cosmology History of Earth Solar System", "https://alienspacex.com/space/"], ["Question", "How old is the universe?", "About 13.8 billion years. Scientists work this out from the faint heat left over from the Big Bang, measured by space telescopes, and from how fast the universe is expanding.", "https://alienspacex.com/space/"], ["Question", "What was the Big Bang, in simple words?", "It was not an explosion in space. Everything we can see was once packed into an incredibly hot, tiny space, and then space itself began to stretch, everywhere at once. It is still stretching today.", "https://alienspacex.com/space/"], ["Question", "How old is the Earth?", "About 4.5 billion years. We know this from dating the oldest rocks on Earth and meteorites, which formed at the same time as the planets.", "https://alienspacex.com/space/"], ["Question", "What killed the dinosaurs?", "An asteroid about 10 kilometres wide hit what is now Mexico about 66 million years ago. The dust and fires changed the climate and wiped out most dinosaurs. Huge volcanic eruptions in India at the same time may also have played a part, and scientists still debate how much.", "https://alienspacex.com/space/"], ["Question", "When did humans first walk on the Moon?", "On 20 July 1969, during the Apollo 11 mission.", "https://alienspacex.com/space/"], ["Question", "If all of time were squeezed into one year, when would humans appear?", "In the last few minutes of 31 December. All of written history would fit into the last few seconds before midnight.", "https://alienspacex.com/space/"], ["Page", "From the First Tool to You", "History of technology timeline: from stone tools to AI. A free scrolling timeline of technology: stone tools, fire, the wheel, writing, printing, steam, computers, the internet, smartphones, bitcoin and AI. History of technology Invention History of computing Internet Artificial intelligence", "https://alienspacex.com/technology/"], ["Question", "What was the first technology?", "Stone tools. The oldest known, from Lomekwi in Kenya, are about 3.3 million years old, older than any fossil of our own genus. People were using fire about a million years ago and making it on demand by about 400,000 years ago.", "https://alienspacex.com/technology/"], ["Question", "Who invented the computer?", "No single person. Charles Babbage designed a general-purpose computer in the 1830s, Ada Lovelace wrote the first program for it in 1843, Alan Turing described the universal computer in 1936, and the first electronic computers, Colossus and ENIAC, ran in 1944 and 1945.", "https://alienspacex.com/technology/"], ["Question", "When was the internet invented?", "The first message on ARPANET, the internet's ancestor, was sent on 29 October 1969. The rules the internet still uses, TCP/IP, were designed in 1974, and Tim Berners-Lee's World Wide Web opened to the public in 1991.", "https://alienspacex.com/technology/"], ["Question", "What is Moore's law?", "Gordon Moore's 1965 observation that the number of transistors on a chip doubles regularly, roughly every two years. It held for more than 50 years: from 2,300 transistors on the first microprocessor in 1971 to 208 billion on an AI chip in 2024.", "https://alienspacex.com/technology/"], ["Question", "When was Bitcoin created?", "Its design was published on 31 October 2008 by someone using the name Satoshi Nakamoto, whose real identity is still unknown. The first block was created on 3 January 2009.", "https://alienspacex.com/technology/"], ["Question", "When will AI be smarter than humans?", "Nobody knows. In a 2023 survey of 2,778 AI researchers, the middle estimate for machines beating humans at every task was 2047, with huge disagreement in both directions.", "https://alienspacex.com/technology/"], ["Page", "From the First Cell to You", "Human evolution explained simply: the first cell to you. A free scrolling story of life and human evolution for kids: the first cell, mitochondria, fish to land, walking upright, bigger brains and Neanderthals. Evolution Human evolution History of life Neanderthals Mitochondria", "https://alienspacex.com/evolution/"], ["Question", "When did life on Earth begin?", "At least 3.5 billion years ago, the age of the oldest widely accepted fossils of microbes. Some evidence hints at life even earlier, but that is still debated.", "https://alienspacex.com/evolution/"], ["Question", "Did humans evolve from monkeys?", "No. Humans and today's apes share common ancestors. Our family line split from the line leading to chimpanzees roughly 6 to 7 million years ago, so chimps are our cousins, not our ancestors.", "https://alienspacex.com/evolution/"], ["Question", "When did humans start walking upright?", "Signs of walking on two legs go back about 6 to 7 million years. By about 3.7 million years ago our relatives were clearly walking upright: their footprints are preserved in volcanic ash in Tanzania.", "https://alienspacex.com/evolution/"], ["Question", "When did modern humans (Homo sapiens) appear?", "About 300,000 years ago in Africa, based on the oldest fossils found so far, from Morocco.", "https://alienspacex.com/evolution/"], ["Question", "Were Neanderthals our ancestors?", "They were close relatives, a sister group rather than direct ancestors. Our species met them and had children together, so many people today whose ancestors came from outside Africa carry a small share of Neanderthal DNA, around 1 to 2 percent.", "https://alienspacex.com/evolution/"], ["Question", "What are mitochondria?", "Tiny power stations inside our cells. They are descended from bacteria that were swallowed by another cell over a billion years ago and, instead of being digested, stayed and worked together with it.", "https://alienspacex.com/evolution/"], ["Page", "The World Economy", "GDP explained simply: biggest economies, India vs China. GDP explained with a lemonade stand: the 15 biggest economies of 2026 (IMF), GDP per person and PPP, India vs China since 1975, with charts and quizzes. Gross domestic product GDP per capita Purchasing power parity Economy of India Economy of China Economic growth", "https://alienspacex.com/economics/world/"], ["Question", "What is GDP, in simple words?", "GDP is the value of all the final goods and services a country makes in a year. Only final sales count: the lemons inside a glass of lemonade are not counted again on their own.", "https://alienspacex.com/economics/world/"], ["Question", "Which is the biggest economy in the world in 2026?", "The United States, at about $32.6 trillion, followed by China at about $21.5 trillion, according to the IMF's October 2026 estimates at market exchange rates. Measured at local prices (PPP), China is the largest.", "https://alienspacex.com/economics/world/"], ["Question", "What is GDP per capita?", "GDP divided by the number of people. It is an average of output per person, not what a typical person earns.", "https://alienspacex.com/economics/world/"], ["Question", "What is PPP?", "Purchasing power parity adjusts for the fact that the same things cost different amounts in different countries, so it compares what money actually buys at local prices.", "https://alienspacex.com/economics/world/"], ["Question", "When did China's economy overtake India's?", "In US dollars the two were close until the late 1980s; India was even slightly ahead in 1987 by World Bank figures. China pulled away from the 1990s and was about five times India's size by 2023.", "https://alienspacex.com/economics/world/"], ["Question", "What is the rule of 70?", "Divide 70 by a growth rate to estimate how many years it takes to double. At 7% a year, an economy doubles in about 10 years.", "https://alienspacex.com/economics/world/"], ["Page", "Money and Prices", "Inflation, interest and the rupee, explained simply. Inflation, interest rates, the rupee against the dollar and PPP, explained with a lemonade stand: 50 years of Indian and US prices, an EMI calculator, quizzes. Inflation Interest rate Exchange rate Indian rupee Purchasing power parity Reserve Bank of India", "https://alienspacex.com/economics/money/"], ["Question", "What is inflation, in simple words?", "The rise in the general level of prices. If inflation is 5%, the same basket of everyday things costs 5% more than a year earlier.", "https://alienspacex.com/economics/money/"], ["Question", "What is India's inflation target?", "4% consumer-price inflation, with a band of 2% to 6%, first notified on 5 August 2016 and renewed in 2026. The Reserve Bank of India sets interest rates to meet it.", "https://alienspacex.com/economics/money/"], ["Question", "How much is 100 rupees from 1991 worth today?", "About 871 rupees in 2024 prices, based on World Bank consumer-price inflation for India.", "https://alienspacex.com/economics/money/"], ["Question", "Why do central banks raise interest rates?", "To cool inflation. Higher rates make loans dearer, so people and companies borrow and spend less, which eases pressure on prices.", "https://alienspacex.com/economics/money/"], ["Question", "Why has the rupee fallen against the dollar?", "Mainly because prices have risen faster in India than in America for decades, and because before 1991 a fixed exchange rate kept the rupee overvalued. A dollar cost about 8.4 rupees in 1975 and about 87 in 2025.", "https://alienspacex.com/economics/money/"], ["Question", "What is purchasing power parity?", "A way of comparing currencies by what they actually buy. If lemonade costs 30 rupees in India and 3 dollars in America, the lemonade exchange rate is 10 rupees per dollar.", "https://alienspacex.com/economics/money/"], ["Page", "How Markets Work", "Supply and demand, moats and booms explained simply. Supply and demand, opportunity cost, competition and moats, booms and busts in India and the US since 1975, and Mr. Market, with games and quizzes. Free. Supply and demand Opportunity cost Comparative advantage Economic moat Business cycle Stock market bubble", "https://alienspacex.com/economics/markets/"], ["Question", "What is supply and demand, in simple words?", "Demand is how much people want to buy at each price; supply is how much sellers want to sell. The market price settles where the two are equal. If the price is too high, goods are left over; too low, and there is a queue.", "https://alienspacex.com/economics/markets/"], ["Question", "What is opportunity cost?", "The best thing you give up when you choose something. An hour spent baking cookies costs you whatever else you could have made or done in that hour.", "https://alienspacex.com/economics/markets/"], ["Question", "What is comparative advantage?", "Being able to do something at a lower opportunity cost than someone else. David Ricardo showed in 1817 that two countries can both gain by specialising and trading, even if one is better at making everything.", "https://alienspacex.com/economics/markets/"], ["Question", "What is a moat in investing?", "A lasting advantage, such as a trusted brand or a cost edge, that stops rivals from competing away a company's profits. Warren Buffett made the term popular.", "https://alienspacex.com/economics/markets/"], ["Question", "What is a recession?", "A period when an economy produces less than before. India's economy shrank in 1979 and 2020; America's in six years between 1975 and 2025, including 2009 and 2020.", "https://alienspacex.com/economics/markets/"], ["Question", "Who is Mr. Market?", "A character invented by the investor Benjamin Graham. He stands for the stock market's mood swings: some days he offers silly low prices, some days silly high ones, and you are free to ignore him.", "https://alienspacex.com/economics/markets/"], ["Page", "The Lemonade Stand", "Balance sheet, P&L and cash flow for kids: lemonade stand. Learn the three financial statements with one lemonade stand: sales, profit, cash, inventory and depreciation, with a simulator and puzzles. Free. Financial statements Balance sheet Profit and loss statement Cash flow statement Accounting for beginners", "https://alienspacex.com/economics/"], ["Question", "What is the difference between profit and cash?", "Profit tells you whether the business made money over a period. Cash is the actual money in the bank or jar today. They differ because of things like unpaid bills, money customers still owe you, stock waiting to be used, and equipment that is paid for once but counted as a cost over several years.", "https://alienspacex.com/economics/"], ["Question", "What are the three financial statements?", "The profit and loss statement (did we make money this year?), the balance sheet (what do we own and owe on one day?) and the cash flow statement (where did the cash come from and go?).", "https://alienspacex.com/economics/"], ["Question", "What is a balance sheet, in simple words?", "A snapshot on one day of everything a business owns (assets), everything it owes (liabilities) and the owner's share (equity). What it owns always equals what it owes plus the owner's share, which is why it is called a balance sheet.", "https://alienspacex.com/economics/"], ["Question", "What is depreciation, simply?", "Spreading the cost of something that lasts several years over those years. A 30-dollar stand that lasts 3 years counts as a 10-dollar cost each year, even though all the cash was paid at the start.", "https://alienspacex.com/economics/"], ["Question", "What is inventory?", "Goods a business has bought but not yet sold or used, like lemons waiting in the cooler. It is counted as something the business owns until it is used.", "https://alienspacex.com/economics/"], ["Question", "Can a profitable business run out of cash?", "Yes. If customers pay late, if too much stock is bought, or if big equipment is paid for at once, the cash can run out even while the business is making a profit.", "https://alienspacex.com/economics/"], ["Chapter", "The universe begins", "From a single hot instant to a sky full of galaxies.", "https://alienspacex.com/space/"], ["Chapter", "Our Sun and planets", "A cloud collapses, a star ignites, and worlds collide.", "https://alienspacex.com/space/"], ["Chapter", "A young, wild Earth", "Magma, oceans, the first life, and a planet frozen over.", "https://alienspacex.com/space/"], ["Chapter", "Life explodes", "Eyes, shells, fish, forests, and the worst disaster in Earth's history.", "https://alienspacex.com/space/"], ["Chapter", "The age of dinosaurs", "Giants rise, take to the air, and meet a rock from space.", "https://alienspacex.com/space/"], ["Chapter", "The age of mammals", "Mountains rise, ice returns, and our family stands up.", "https://alienspacex.com/space/"], ["Chapter", "Us", "Fire, art, farms and cities.", "https://alienspacex.com/space/"], ["Chapter", "Reaching for the sky", "From wondering about the stars to walking on the Moon.", "https://alienspacex.com/space/"], ["Chapter", "The Big Bang", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "A sudden growth spurt", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The first building blocks", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "A universe-sized furnace", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "First light", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The Dark Ages", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The first stars switch on", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The first galaxies", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Our galaxy takes shape", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The universe speeds up", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Our Sun is born", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Jupiter: the first planet", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Saturn and the giants", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Earth comes together", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "A planet hits Earth", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Why Earth leans: 23.4°", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The Hadean: hell on Earth", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The first oceans", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The ancestor of all life", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "A storm of rocks?", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The oldest signs of life", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The Great Oxidation", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Complex cells", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Snowball Earth", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The first big animals", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The Cambrian explosion", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Animals with backbones", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Plants move onto land", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Fish with legs", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Giant forests, giant insects", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "One giant continent", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The Great Dying", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The first dinosaurs", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The first mammals", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Pangaea breaks apart", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Dinosaurs take to the air", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The first flowers", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Tyrannosaurus rex", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The asteroid", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Mammals take over", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "India crashes into Asia", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Antarctica freezes", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Our family branches off", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Lucy", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The Ice Age begins", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Homo erectus, and fire", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Homo sapiens: us", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Out of Africa", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The oldest art", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The coldest point", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Farming begins", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Writing", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The Great Pyramid", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Aryabhata: the Earth spins", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Galileo's telescope", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The universe is expanding", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Into space", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Footprints on the Moon", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Voyager and the pale blue dot", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "Eyes on the universe", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "India lands at the Moon's south pole", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "People return to the Moon", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "You are here", "Space: from the Big Bang to you", "https://alienspacex.com/space/"], ["Chapter", "The spark of life", "Tiny cells learn to eat sunlight, breathe oxygen and team up.", "https://alienspacex.com/evolution/"], ["Chapter", "Bodies and chemicals", "The first animals, and the chemicals that still run your feelings.", "https://alienspacex.com/evolution/"], ["Chapter", "From fins to fur", "Fish crawl out, and our small furry ancestors survive the dinosaurs.", "https://alienspacex.com/evolution/"], ["Chapter", "The primates", "Hands that grip, eyes that see colour, and apes without tails.", "https://alienspacex.com/evolution/"], ["Chapter", "Standing up", "An African ape starts walking on two legs.", "https://alienspacex.com/evolution/"], ["Chapter", "The first humans", "Bigger brains, stone tools, fire, and many kinds of humans at once.", "https://alienspacex.com/evolution/"], ["Chapter", "Us", "Our own species, our bodies, our minds, and the cousins we met.", "https://alienspacex.com/evolution/"], ["Chapter", "The first ancestor", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Microbe cities", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Oxygen fills the air", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The great partnership: mitochondria", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Life invents sex", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The first feeling chemicals", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Estrogen's ancient lock", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Nerves and the first brains", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Eyes, shells and legs", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "A backbone", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The stress hormone, cortisol", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Fins become legs", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Our side of the family splits off", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Our ancestors survive the Great Dying", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Fur, milk and warm blood", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Babies grow inside", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The asteroid gives mammals their chance", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The first primates", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Seeing in full colour", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Apes lose their tails", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "We part ways with chimpanzees", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Sahelanthropus: the first step?", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Ardi: half in the trees", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Why stand up at all?", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Footprints in the ash", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The first stone tools", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Lucy", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The first of our genus, Homo", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The nutcracker cousins", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Homo habilis, the handy one", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Homo erectus: a body like ours", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The first humans leave Africa", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The hand axe", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Losing fur, gaining sweat and dark skin", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "How our brains grew", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The family tree branches", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Neanderthals", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Making fire", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Homo naledi, deep in a cave", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Homo sapiens: us", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Why men are taller, on average", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Curves and hips", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The mystery of permanent breasts", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Beards and body hair", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Love is chemistry too", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "'Mitochondrial Eve'", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The Denisovans get a face", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The island 'hobbits'", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The first symbols", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The oldest cave art", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Out of Africa, for good", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "We met our cousins", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "The last of the others", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Wolves become dogs", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Farming changes our bodies", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Grown-ups drinking milk", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "You are here", "Evolution: from the first cell to you", "https://alienspacex.com/evolution/"], ["Chapter", "Stone and fire", "Sharp edges, tamed flames and the first weapons.", "https://alienspacex.com/technology/"], ["Chapter", "Farms, metal and writing", "Seeds, wheels, coins and the first written words.", "https://alienspacex.com/technology/"], ["Chapter", "Clever machines of the old world", "Gears, paper, zero, gunpowder and the compass.", "https://alienspacex.com/technology/"], ["Chapter", "Printing and new ways of seeing", "Books for everyone, lenses, shares and binary.", "https://alienspacex.com/technology/"], ["Chapter", "Steam, steel and a computer on paper", "Engines, railways, vaccines and the first program.", "https://alienspacex.com/technology/"], ["Chapter", "The electric age", "Power, cars, flight, medicine and electronic brains.", "https://alienspacex.com/technology/"], ["Chapter", "The silicon age", "Transistors, chips, the first network and phones without wires.", "https://alienspacex.com/technology/"], ["Chapter", "The connected world", "The web, the genome, the smartphone and digital money.", "https://alienspacex.com/technology/"], ["Chapter", "Machines that learn", "Deep learning, gene editing, reusable rockets and AI.", "https://alienspacex.com/technology/"], ["Chapter", "Tomorrow", "An informed forecast. Not facts: reasoned guesses.", "https://alienspacex.com/technology/"], ["Chapter", "The first stone tools", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Cutting tools that caught on", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The hand axe", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Taming fire", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Making fire on demand", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The spear", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The bow and arrow", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The sewing needle", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Pottery", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Farming begins", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Melting metal", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The wheel", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Writing", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Iron", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Coins", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The Antikythera mechanism", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Paper", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Zero, as a number", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Gunpowder", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Movable type", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The magnetic compass", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Eyeglasses", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Gutenberg's printing press", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Double-entry bookkeeping", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Shares anyone could buy", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The telescope", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "A machine that adds", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The microscope finds hidden life", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Binary: everything in 0 and 1", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The steam engine", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Watt's better engine", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The first vaccine", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Punched cards", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The railway", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Babbage's Analytical Engine", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The first computer program", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The telegraph", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Anaesthesia", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Cheap steel", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The telephone", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The light bulb", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The power station", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The motor car", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "X-rays", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Radio across the ocean", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Powered flight", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The moving assembly line", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Penicillin", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Turing's universal machine", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Electronic computers", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The transistor", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Computer memory", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Sputnik", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The chip", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Moore's law", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The first internet message", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The microprocessor", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The first mobile phone call", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The personal computer", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "IVF: life begun in a lab dish", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The World Wide Web", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Shopping and searching online", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Reading the human genome", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The smartphone", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Bitcoin and the blockchain", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Deep learning wakes up", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "CRISPR: editing genes", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "A rocket lands itself", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "AlphaGo", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Instant payments for a billion people", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "The Transformer", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "AlphaFold", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "mRNA vaccines", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "ChatGPT", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Pig kidneys and brain chips", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "AI wins gold at the Maths Olympiad", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Quantum computers start to count", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "You are here", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "AI that does a week's work on its own", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Fusion power on the grid", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Spare organs and artificial wombs", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Robots everywhere", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "A base on the Moon", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Humans on Mars", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Medicine that repairs", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "Machines that out-think us?", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "A probe to another star", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Chapter", "A species of many worlds", "Technology: from the first tool to you", "https://alienspacex.com/technology/"], ["Page", "Great investors, in plain English", "Great investors explained in plain English, country by country. 30 great investors from the US, UK, India, Japan, China and beyond, each explained in plain English: big ideas, short quotes and every claim sourced.", "https://alienspacex.com/investors.html"], ["Page", "Great traders, explained for adults", "Great traders explained: rules, risk and records, for adults. 12 famous traders, from Jesse Livermore to Paul Tudor Jones and Mark Minervini, explained in plain English with their risk rules, records and honest notes.", "https://alienspacex.com/traders.html"], ["Page", "Great business leaders, in plain English", "Great business leaders: how they built and rebuilt companies. Steve Jobs, Jeff Bezos, Ratan Tata, Andy Grove, Sam Walton, Satya Nadella and Yvon Chouinard: their big ideas, company records and honest notes, in plain English.", "https://alienspacex.com/leaders.html"], ["Page", "Great investors from the United States", "Great American investors, from Graham to Buffett and Bogle. Ten great American investors explained in plain English: Buffett, Munger, Lynch, Graham, Fisher, Templeton, Bogle, Marks, Klarman and Schloss.", "https://alienspacex.com/usa.html"], ["Page", "Great investors from the United Kingdom", "Great British investors: Keynes, Bolton and Terry Smith. Three British investors in plain English: John Maynard Keynes at King's College, Anthony Bolton at Fidelity and Terry Smith at Fundsmith, plus a UK crash timeline.", "https://alienspacex.com/uk.html"], ["Page", "Great investors from India", "Great Indian investors: Sampat, Parag Parikh and Damani. India's great investors in plain English: Chandrakant Sampat, Parag Parikh and Radhakishan Damani, plus the SEBI F&O study and how to spot a tip you should ignore.", "https://alienspacex.com/india.html"], ["Page", "Great investors from Japan", "Great Japanese investors: Honda Seiroku, Takeda and Sawakami. Japan's great investors in plain English: Seiroku Honda's quarter savings rule, Wahei Takeda's patient shareholding and Atsuto Sawakami's long-term fund.", "https://alienspacex.com/japan.html"], ["Page", "Great investors from China", "Great Chinese investors: Li Lu, Duan Yongping and more. Four Chinese investors in plain English: Li Lu of Himalaya Capital, Duan Yongping, Qiu Guolu of Gaoyi and Zhang Lei of Hillhouse, with sources.", "https://alienspacex.com/china.html"], ["Page", "Great investors from the wider world", "Great investors from around the world: Canada to Brazil. Seven great investors from around the world in plain English: Prem Watsa, Francisco García Paramés, André Kostolany, Peter Cundill, Luiz Barsi, Allan Gray and Cheah Cheng Hye.", "https://alienspacex.com/world.html"], ["Page", "Compare everyone", "All the investors, traders and leaders side by side: style, country, era, books.", "https://alienspacex.com/compare.html"], ["Page", "Glossary", "Investing and business words explained in plain English, A to Z.", "https://alienspacex.com/glossary.html"], ["Page", "Letters and books, summarised", "Shareholder letters, books, memos and talks, each summarised in plain English.", "https://alienspacex.com/books.html"]];

/* ================= v4: one simple vertical page per investor ================= */
document.documentElement.removeAttribute("data-theme");
const V4 = {page:null, secs:[], open:new Set(), q:"", depth:0, srDepth:-9};
/* Dec 2026: going back returns you to where you were (search text and results, scroll position), with a visible Back.
   Each history entry remembers its own scroll position (y), home search text (q) and how deep it is inside the app (d). */
function hsGet(){ try{ return history.state||{}; }catch(_){ return {}; } }
function hsSet(o){ try{ history.replaceState(Object.assign({},hsGet(),o),""); }catch(_){ } }
(function(){ const s=hsGet(); V4.depth=typeof s.d==="number"?s.d:0; if(typeof s.d!=="number") hsSet({d:0}); if(typeof s.q==="string"&&s.q) V4.q=s.q; if(typeof s.sr==="number") V4.srDepth=s.sr; })();
function trackDepth(){ const s=hsGet(); if(typeof s.d==="number") V4.depth=s.d; else { V4.depth=(V4.depth||0)+1; hsSet({d:V4.depth}); } }
function restoreY(y){ let n=0, stop=false; const off=()=>{ stop=true; }; ["wheel","touchstart","keydown","mousedown","popstate"].forEach(t=>addEventListener(t,off,{once:true,passive:true}));  /* popstate: one more Back right after the first */
  const go=()=>{ if(stop) return; if(document.documentElement.scrollHeight>=y+innerHeight*.5) window.scrollTo(0,y); if(++n<9) setTimeout(go,n<3?120:320); };
  window.scrollTo(0,y); setTimeout(go,40); }
function backLab(){ if(V4.depth>0) return V4.srDepth===V4.depth-1?"Back to results":"Back";
  try{ const r=document.referrer; if(!r||history.length<2) return ""; const ro=new URL(r); if(ro.origin!==location.origin||(ro.pathname===location.pathname&&ro.search===location.search)) return "";
    let f=null; try{ f=JSON.parse(sessionStorage.getItem("ag_from")||"null"); }catch(_){ }
    if(f&&f.k==="search"&&Date.now()-f.t<18e5){ const fu=new URL(f.u, location.href); if(fu.origin+fu.pathname+fu.search===ro.origin+ro.pathname+ro.search) return "Back to results"; }
    return "Back"; }catch(_){ return ""; } }
/* (moved to people.py -> reg.js) */
/* (moved to people.py -> reg.js) */
const ctryOf = pid => (PACKS[pid] && PACKS[pid].country) || "usa";
const NUMW = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen"];
const numW = n => NUMW[n] || String(n), capW = n => { const w=numW(n); return w.charAt(0).toUpperCase()+w.slice(1); };
/* (moved to people.py -> reg.js) */
/* (moved to people.py -> reg.js) */
/* links from an idea down to the special section */
/* (moved to people.py -> reg.js) */

/* ---------- UK diagrams ---------- */
Object.assign(DIAG, {
  contrarian(){ let b=`<line x1="8" y1="96" x2="392" y2="96" class="ln" stroke-dasharray="4 4"/>`+T(392,114,"what it is worth","s","end");
    b+=`<path d="M8,100 C32,52 58,34 84,34 C132,34 176,158 220,158 C266,158 312,34 356,34 C372,34 384,42 392,52" fill="none" class="la fd" style="stroke-width:3"/>`;
    b+=T(8,150,"Crowd mood","s b")+`<circle cx="84" cy="34" r="7" class="ink pp" ${delay(1)}/>`+T(84,18,"Loved: risky","b","middle");
    b+=`<circle cx="356" cy="34" r="7" class="ink pp" ${delay(3)}/>`+T(396,18,"Sell into the joy","b","end");
    b+=`<circle cx="220" cy="158" r="8" class="acc pp" ${delay(2)}/>`+T(220,184,"Buy in the gloom,","b a","middle")+T(220,201,"if you know why the crowd is wrong","s","middle");
    return svg(208,b); },
  threesteps(){ const r=[["Buy good companies","Return on capital: 31% against 17%"],["Don't overpay","Cash yield: 3.7% against 2.8%"],["Do nothing","Only about 13% of the fund traded in 2025"]]; let b="";
    r.forEach(([t,x],i)=>{ const y=i*58; b+=`<rect x="0" y="${y}" width="400" height="48" rx="10" class="soft fd" ${delay(i)}/>`+`<circle cx="26" cy="${y+24}" r="15" class="acc pp" ${delay(i)}/>`+T(26,y+29,String(i+1),"b w","middle")+T(52,y+20,t,"b")+T(52,y+39,x,"");
      if(i<2) b+=`<line x1="26" y1="${y+40}" x2="26" y2="${y+58}" class="lr"/>`; });
    return svg(168,b); },
  beauty(){ let b=""; for(let i=0;i<6;i++){ const x=40+i*64; b+=`<circle cx="${x}" cy="22" r="16" class="${i===3?"acc":"ol"} pp" ${delay(i,.08)}/>`; }
    b+=T(200,56,"Pick the face the most people will pick","s","middle");
    const L=[["1st degree","Which face do I like best?"],["2nd degree","Which will most people pick?"],["3rd degree","What will people think most will pick?"]];
    L.forEach(([a,x],i)=>{ const y=70+i*40, ind=i*18; b+=`<rect x="${ind}" y="${y}" width="${400-ind}" height="32" rx="8" class="soft fd" ${delay(i+2)}/>`+T(ind+10,y+21,a,"b a")+T(ind+96,y+21,x,"s"); });
    b+=T(200,208,"Prices can follow the guessing, not the value","dsp","middle");
    return svg(216,b); }
});

/* ---------- China diagrams ---------- */
Object.assign(DIAG, {
  edge(){ const cx=96, cy=92; let b=`<circle cx="${cx}" cy="${cy}" r="80" class="soft pp"/><circle cx="${cx}" cy="${cy}" r="46" class="acc pp" style="animation-delay:.15s"/><circle cx="${cx}" cy="${cy}" r="46" fill="none" class="ln" style="stroke-width:3;stroke-dasharray:6 4"/>`;
    b+=T(cx,cy+5,"I know","b w","middle");
    const rows=[[cy-30,cx+40,"The edge","Know exactly where it is."],[cy+18,cx+46,"Just outside","It feels familiar. It isn't."],[cy+70,cx+58,"Far outside","Easy to pass."]];
    rows.forEach(([y,x0,a,c],i)=>{ b+=`<line x1="${x0}" y1="${y}" x2="214" y2="${y}" class="lr" stroke-dasharray="3 3"/>`+T(220,y-3,a,"b a")+T(220,y+15,c,"s"); });
    return svg(184,b); },
  stopdo(){ let b=`<rect x="120" y="0" width="160" height="40" rx="10" class="soft fd"/>`+T(200,25,"A new chance","b","middle");
    b+=`<line x1="200" y1="40" x2="200" y2="58" class="lr"/><rect x="80" y="58" width="240" height="40" rx="10" class="ol fd" ${delay(1)}/>`+T(200,83,"Is it the right thing to do?","b","middle");
    b+=`<line x1="140" y1="98" x2="80" y2="122" class="lr"/><line x1="260" y1="98" x2="320" y2="122" class="lr"/>`+T(98,114,"no","s","end")+T(302,114,"yes","s");
    b+=`<rect x="0" y="122" width="170" height="52" rx="10" class="acc pp" ${delay(2)}/>`+T(85,144,"Stop, even if","b w","middle")+T(85,163,"it would pay","b w","middle");
    b+=`<rect x="230" y="122" width="170" height="52" rx="10" class="soft fd" ${delay(3)}/>`+T(315,144,"Then ask:","b","middle")+T(315,163,"does it pay? Do it right.","s","middle");
    return svg(182,b); },
  threeq(){ const r=[["Why is it cheap?","Valuation: the easiest to measure"],["Why is it good?","Quality: the hardest to judge"],["Why buy now?","Timing: what the crowd is doing"]]; let b="";
    r.forEach(([t,x],i)=>{ const y=i*58; b+=`<rect x="0" y="${y}" width="400" height="48" rx="10" class="soft fd" ${delay(i)}/>`+`<circle cx="26" cy="${y+24}" r="15" class="acc pp" ${delay(i)}/>`+T(26,y+29,String(i+1),"b w","middle")+T(52,y+20,t,"b")+T(52,y+39,x,"");
      if(i<2) b+=`<line x1="26" y1="${y+40}" x2="26" y2="${y+58}" class="lr"/>`; });
    return svg(168,b); },
  moons(){ const skies=[[[40,26,14]],[[40,26,13],[18,48,4],[64,52,4],[70,18,3]],[[24,30,9],[56,34,9],[40,58,8]],[[14,18,3],[30,44,3],[46,20,3],[62,48,3],[22,60,3],[70,30,3],[50,62,3],[38,34,3],[66,64,3],[12,40,3]]];
    const lab=["One moon","Moon and stars","Two or three","All stars"], sub=["best","good","fair","worst"]; let b="";
    skies.forEach((s,i)=>{ const x0=i*100+10; b+=`<rect x="${x0}" y="0" width="80" height="80" rx="10" fill="#151a3a" class="fd" ${delay(i)}/>`;
      s.forEach(([x,y,r])=>{ b+=`<circle cx="${x0+x}" cy="${y}" r="${r}" fill="#f3c969" class="pp" ${delay(i+.3)}/>`; });
      b+=T(x0+40,100,lab[i],"b","middle")+T(x0+40,118,sub[i],"s","middle"); });
    return svg(126,b); },
  time(){ let b=`<path d="M8,150 C90,132 170,96 250,70 C310,50 360,34 392,24" fill="none" class="la fd" style="stroke-width:3"/>`;
    b+=`<path d="M8,140 L28,160 L46,128 L64,152 L84,120 L104,146 L124,104 L146,132 L166,92 L188,118 L210,76 L232,104 L254,62 L278,86 L300,48 L322,68 L346,32 L370,50 L392,18" fill="none" class="ln" style="stroke-width:1.5;opacity:.7"/>`;
    b+=T(8,186,"Short term: prices wander","s")+T(392,186,"Long term: value shows","s b","end")+T(300,22,"value created","b a","end");
    return svg(194,b); }
});

/* ---------- USA classics diagrams ---------- */
function moodCurve(sel){ const pts=[[30,166],[124,128],[232,80],[334,22]], lab=["Pessimism","Scepticism","Optimism","Euphoria"];
  let b=`<path d="M8,170 C40,174 70,156 124,128 C170,104 200,96 232,80 C270,60 300,34 334,22 C352,16 364,24 372,44 L392,118" fill="none" class="la fd" style="stroke-width:3"/>`;
  pts.forEach(([x,y],i)=>{ const on = sel==null ? (i===0||i===3) : i===sel; b+=`<circle cx="${x}" cy="${y}" r="${on?9:6}" class="${on?"acc":"ol"} pp" ${delay(i)}/>`; });
  const pos=[[8,198,"start"],[134,148,"start"],[246,100,"start"],[392,12,"end"]];
  pos.forEach(([x,y,a],i)=>{ const t = sel==null && i===0 ? "Pessimism: he bought" : sel==null && i===3 ? "Euphoria: he sold" : lab[i];
    const cls = sel==null ? (i===0||i===3?"b a":"b") : (i===sel?"b a":"s"); b+=T(x,y,t,cls,a); });
  return svg(206,b); }
Object.assign(DIAG, {
  balance(){ let b=T(200,14,"Share of your money in shares","s b","middle");
    b+=`<rect x="0" y="24" width="100" height="34" rx="8" class="ol fd"/><rect x="300" y="24" width="100" height="34" rx="8" class="ol fd"/>`;
    b+=`<rect x="100" y="24" width="200" height="34" class="soft fd" ${delay(1)}/>`+T(50,46,"never","s","middle")+T(350,46,"never","s","middle");
    b+=`<line x1="200" y1="18" x2="200" y2="64" class="la pp" style="stroke-width:3" ${delay(2)}/>`;
    [0,25,50,75,100].forEach((v,i)=>{ b+=T(v*4,80,v+"%","s",i===0?"start":i===4?"end":"middle"); });
    b+=T(200,102,"50–50 is a sensible default","b","middle");
    b+=`<line x1="186" y1="126" x2="120" y2="126" class="la"/><path d="M110,126 l12,-6 v12 z" class="acc"/>`+`<line x1="214" y1="126" x2="280" y2="126" class="la"/><path d="M290,126 l-12,-6 v12 z" class="acc"/>`;
    b+=T(100,150,"Prices high:","b","middle")+T(100,167,"lean to bonds","s","middle")+T(300,150,"Prices low:","b","middle")+T(300,167,"lean to shares","s","middle");
    return svg(174,b); },
  vote(){ let b=T(90,14,"In the short run","s","middle")+T(310,14,"In the long run","s","middle");
    b+=`<rect x="58" y="44" width="64" height="44" rx="6" class="ol fd"/><line x1="76" y1="52" x2="104" y2="52" class="ln" style="stroke-width:3"/>`;
    b+=`<rect x="80" y="22" width="20" height="26" rx="2" class="soft pp" transform="rotate(-8 90 35)" ${delay(1)}/>`+T(90,76,"✓","b","middle");
    b+=`<line x1="310" y1="34" x2="310" y2="84" class="ln"/><path d="M296,88 h28 l-14,-8 z" class="ink"/>`;
    b+=`<line x1="262" y1="38" x2="358" y2="30" class="ln pp" style="stroke-width:2.4" ${delay(2)}/>`;
    b+=`<path d="M246,58 a16,8 0 0 0 32,0 z" class="acc pp" ${delay(3)}/><path d="M342,50 a16,8 0 0 0 32,0 z" class="soft pp" ${delay(3)}/>`;
    b+=`<line x1="262" y1="38" x2="248" y2="58" class="lr"/><line x1="262" y1="38" x2="276" y2="58" class="lr"/><line x1="358" y1="30" x2="344" y2="50" class="lr"/><line x1="358" y1="30" x2="372" y2="50" class="lr"/>`;
    b+=`<line x1="168" y1="64" x2="226" y2="64" class="la"/><path d="M234,64 l-12,-6 v12 z" class="acc"/>`+T(200,54,"time","s","middle");
    b+=T(90,114,"a voting machine","b a","middle")+T(90,132,"prices follow popularity","s","middle")+T(310,114,"a weighing machine","b a","middle")+T(310,132,"prices follow value","s","middle");
    return svg(140,b); },
  scuttle(){ const cx=200, cy=88, N=[[62,22,"Customers"],[338,22,"Suppliers"],[54,92,"Competitors"],[346,92,"Former staff"],[90,160,"Scientists"]]; let b="";
    N.forEach(([x,y],i)=>{ b+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="lr fd" ${delay(i)}/>`; });
    b+=`<line x1="${cx}" y1="${cy}" x2="310" y2="160" class="la fd" stroke-dasharray="5 4" ${delay(6)}/>`;
    N.forEach(([x,y,t],i)=>{ b+=`<rect x="${x-52}" y="${y-15}" width="104" height="30" rx="15" class="soft pp" ${delay(i)}/>`+T(x,y+5,t,"b","middle"); });
    b+=`<circle cx="${cx}" cy="${cy}" r="36" class="acc pp"/>`+T(cx,cy-2,"The","b w","middle")+T(cx,cy+15,"company","b w","middle");
    b+=`<rect x="248" y="145" width="124" height="30" rx="15" class="ol pp" ${delay(6)}/>`+T(310,165,"Managers, last","b a","middle");
    return svg(182,b); },
  basket(){ const grid=(y0,cls)=>{ let s=""; for(let i=0;i<104;i++){ const c=i%26, r=Math.floor(i/26); s+=`<rect x="${c*15+6}" y="${y0+r*15}" width="12" height="12" rx="3" class="${cls(i)} pp" style="animation-delay:${(i*.006).toFixed(3)}s"/>`; } return s; };
    let b=T(6,14,"1939: 100 shares in each of 104 companies","s b");
    b+=grid(22, i=>i<34?"ink":"soft")+T(6,100,"34 were in bankruptcy when he bought","s");
    b+=T(6,128,"When he sold, a few years later","s b")+grid(136, i=>i>=100?"bad":"acc")+T(6,214,"Only 4 ended worthless","s");
    return svg(222,b); },
  mood(){ return moodCurve(null); }
});

/* ---------- USA classics: Graham's tests, his number, Templeton's moods ---------- */
function gtS(pid){ V4.gt=V4.gt||{}; return V4.gt[pid]||(V4.gt[pid]={t:new Set(), v:{}}); }
const gtNum = r => (r===undefined||r===null||r===""||isNaN(+r)) ? null : +r;
const gtFmt = x => (Math.round(x*100)/100).toLocaleString("en-US");
function gtPE(B,S){ const j=B.tests.findIndex(t=>t.max!=null); return j<0?null:gtNum(S.v[j]); }
function gtPass(B,S,i){ const it=B.tests[i]; if(it.t==="tick") return S.t.has(i)?1:0; const x=gtNum(S.v[i]); if(x===null) return null;
  if(it.min!=null) return x>=it.min?1:0; if(it.max!=null) return x<=it.max?1:0;
  if(it.pb){ if(x<=1.5) return 1; const pe=gtPE(B,S); return pe!==null && pe*x<=22.5 ? 1 : 0; } return null; }
function gtBadge(B,S,i){ const it=B.tests[i], r=gtPass(B,S,i); if(it.t==="tick"||r===null) return "";
  if(it.pb && r===1 && gtNum(S.v[i])>1.5) return `<span class="qc ok">✓ Passes on the 22.5 rule: ${gtFmt(gtPE(B,S)*gtNum(S.v[i]))}</span>`;
  return r?`<span class="qc ok">✓ Passes</span>`:`<span class="qc no">Fails this test</span>`; }
function gtSum(pid,B){ const S=gtS(pid), ns=[...new Set(B.tests.map(t=>t.n))]; let pass=0, open=0;
  ns.forEach(n=>{ const rs=B.tests.map((t,i)=>t.n===n?gtPass(B,S,i):undefined).filter(x=>x!==undefined); if(rs.every(x=>x===1)) pass++; else if(rs.some(x=>x===null)&&!rs.some(x=>x===0)) open++; });
  const N=ns.length, touched=S.t.size>0 || Object.values(S.v).some(v=>v!==""&&v!=null);
  const V=B.verdicts||["Think of one company. Tick each test it passes and type in its numbers.","Passes all seven: rare on his strict rules. Next, ask whether the price leaves a margin of safety.","Passes most, not all. His defensive investor wanted all seven; his enterprising investor used looser tests.","Fails several tests. Not a share for his defensive investor."];
  const verdict=!touched?V[0]:pass===N?V[1]:pass>=N-2?V[2]:V[3];
  return `<div class="lmeter"><div><b>${pass}</b>/${N} tests passed<div class="bar"><i style="width:${pass/N*100}%"></i></div></div></div>
    <p class="verdict">${esc(verdict)}</p>${touched&&open?`<p class="small muted">Fill in the empty numbers to finish.</p>`:""}`; }
function gtestsHTML(p,B){ const S=gtS(p.id);
  const rows=B.tests.map((it,i)=>{ const help=`<small>${esc(it.help)}</small>`;
    if(it.t==="tick"){ const on=S.t.has(i); return `<div class="lchecks"><button data-gt="${p.id}:${i}" class="${on?"on":""}" aria-pressed="${on}"><span class="lck">${on?"✓":it.n}</span><span><b>${esc(it.label)}</b>${help}</span></button></div>`; }
    const r=gtPass(B,S,i); return `<div class="gnum${r===1?" on":""}" id="gtr-${p.id}-${i}"><span class="lck">${r===1?"✓":it.n}</span><label for="gt-${p.id}-${i}"><b>${esc(it.label)}</b>${help}</label><input id="gt-${p.id}-${i}" type="number" inputmode="decimal" step="any" value="${esc(S.v[i]??"")}" placeholder="${it.ph||(it.min!=null?"e.g. 2.4":it.max!=null?"e.g. 12":"e.g. 1.3")}"><span class="gnb" id="gto-${p.id}-${i}">${gtBadge(B,S,i)}</span></div>`; }).join("");
  const touched=S.t.size>0 || Object.values(S.v).some(v=>v!==""&&v!=null);
  return `<div class="box-h"${B.id?` id="${B.id}"`:""}>${esc(B.title)}</div><div class="gtests">${rows}</div><div id="gts-${p.id}">${gtSum(p.id,B)}</div>${touched?`<button class="btn ghost" data-gtclear="${p.id}">Clear</button>`:""}${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function gtRefresh(pid){ const B=(PACKS[pid].sp||[]).find(b=>b.k==="gtests"); if(!B) return; const S=gtS(pid);
  B.tests.forEach((it,i)=>{ if(it.t==="tick") return; const r=gtPass(B,S,i), row=document.getElementById(`gtr-${pid}-${i}`), o=document.getElementById(`gto-${pid}-${i}`);
    if(row){ row.classList.toggle("on", r===1); const k=row.querySelector(".lck"); if(k) k.textContent=r===1?"✓":it.n; } if(o) o.innerHTML=gtBadge(B,S,i); });
  const s=document.getElementById("gts-"+pid); if(s) s.innerHTML=gtSum(pid,B); }
function gnOut(){ const G=V4.gn||{}, e=gtNum(G.eps), b=gtNum(G.bv), pr=gtNum(G.price);
  if(e===null||b===null) return `<p class="small muted">Type earnings and book value per share to see it.</p>`;
  if(e<=0||b<=0) return `<p class="verdict">No Graham number: it needs positive earnings and book value.</p>`;
  const g=Math.sqrt(22.5*e*b); let line="";
  if(pr!==null && pr>0){ const d=pr/g-1; line = d<=0 ? `<span class="qc ok">Price is ${Math.round(-d*100)}% below it</span>` : `<span class="qc no">Price is ${Math.round(d*100)}% above it</span>`; }
  return `<div class="tstats gnstat"><div class="stat"><b>${gtFmt(g)}</b><span>Graham number: the most tests 6 and 7 allow</span></div></div>${line}`; }
function gnumHTML(p,B){ const G=V4.gn||(V4.gn={eps:"",bv:"",price:""});
  const row=(k,l,ph)=>`<div class="qcrow"><label for="gn-${k}">${l}</label><input id="gn-${k}" type="number" inputmode="decimal" step="any" value="${esc(G[k]??"")}" placeholder="${ph}"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div class="qctool">${row("eps","Earnings per share (3-year average)","e.g. 4")}${row("bv","Book value per share","e.g. 30")}${row("price","Share price","e.g. 45")}</div>
    <div id="gnOut">${gnOut()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function stagesHTML(p,B){ V4.stg=V4.stg||{}; const k=V4.stg[p.id]??0, it=B.items[k];
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><figure class="dg stgfig">${moodCurve(k)}</figure>
    <div class="chips stg" role="group" aria-label="Market mood">${B.items.map((s,i)=>`<button data-stg="${p.id}:${i}" class="${i===k?"on":""}" aria-pressed="${i===k}">${esc(s[0])}</button>`).join("")}</div>
    <div class="stgcard"><div class="box-h">What it feels like</div><p>${esc(it[1])}</p><div class="box-h">What he did</div><p><b>${esc(it[2])}</b></p></div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }

/* ---------- USA batch 2 diagrams ---------- */
function pendSVG(a, labels){ const L=118, px=200, py=14, r=a*Math.PI/180, bx=px+L*Math.sin(r), by=py+L*Math.cos(r);
  let b=`<path d="M${px+L*Math.sin(-0.85)},${py+L*Math.cos(-0.85)} A${L},${L} 0 0 0 ${px+L*Math.sin(0.85)},${py+L*Math.cos(0.85)}" fill="none" class="lr" stroke-dasharray="4 5"/>`;
  b+=`<line x1="${px}" y1="${py}" x2="${bx.toFixed(1)}" y2="${by.toFixed(1)}" class="ln" style="stroke-width:2.4"/><circle cx="${px}" cy="${py}" r="5" class="ink"/><circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="15" class="acc pp"/>`;
  const lab=labels||["Fear","Sensible","Greed"];
  b+=T(52,124,lab[0],"b a","middle")+T(200,152,lab[1],"s","middle")+T(348,124,lab[2],"b a","middle");
  return svg(162,b); }
Object.assign(DIAG, {
  haystack(){ const grid=(x0,hl)=>{ let s=""; for(let i=0;i<48;i++){ const c=i%8, r=Math.floor(i/8); s+=`<circle cx="${x0+c*20}" cy="${34+r*18}" r="6" class="${hl===i?"acc":hl===-1?"acc":"soft"} pp" style="animation-delay:${(i*.01).toFixed(2)}s"/>`; } return s; };
    let b=T(90,14,"Hunt for the winner","b","middle")+T(310,14,"Buy the haystack","b a","middle");
    b+=grid(20,27)+T(90+0,150,"one stock in 48, if you pick right","s","middle");
    b+=`<rect x="228" y="22" width="164" height="114" rx="12" fill="none" class="la" style="stroke-width:2.4"/>`+grid(240,-1)+T(310,150,"own them all, winners included","s","middle");
    b+=`<text x="${20+3*20}" y="${34+3*18+4}" class="s b w" text-anchor="middle">?</text>`;
    return svg(158,b); },
  feegap(){ const yrs=30, f=(fee,t)=>Math.pow(1.07*(1-fee),t), X=t=>20+t*12, Y=v=>150-(v-1)*17;
    const pa=[...Array(yrs+1)].map((_,t)=>`${X(t)},${Y(f(0.001,t)).toFixed(1)}`), pb=[...Array(yrs+1)].map((_,t)=>`${X(t)},${Y(f(0.015,t)).toFixed(1)}`);
    let b=`<polygon points="${pa.join(" ")} ${pb.slice().reverse().join(" ")}" class="soft fd"/>`;
    b+=`<polyline points="${pa.join(" ")}" fill="none" class="la" style="stroke-width:2.6"/><polyline points="${pb.join(" ")}" fill="none" class="ln" style="stroke-width:2.2"/>`;
    b+=`<line x1="20" y1="150" x2="380" y2="150" class="lr"/>`+T(20,166,"Year 0","s")+T(380,166,"Year 30","s","end");
    const ea=f(0.001,30)*10000, eb=f(0.015,30)*10000, k=v=>"$"+Math.round(v/100)*100/1000+"k";
    b+=T(372,Y(f(0.001,30))-8,"0.1% fee: "+k(ea),"b a","end")+T(372,144,"1.5% fee: "+k(eb),"b","end");
    b+=T(24,16,"$10,000 growing at 7% a year before fees","s");
    return svg(172,b); },
  levels(){ const box=(x,y,w,t,cls)=>`<rect x="${x}" y="${y}" width="${w}" height="30" rx="15" class="${cls} pp"/>`+T(x+w/2,y+20,t,cls==="acc"?"b w":"b","middle"), ar=(x1,x2,y)=>`<line x1="${x1}" y1="${y}" x2="${x2-6}" y2="${y}" class="la"/><path d="M${x2},${y} l-8,-5 v10 z" class="acc"/>`;
    let b=T(0,14,"First level","s b")+box(0,22,140,"Good company","soft")+ar(146,214,37)+box(220,22,90,"Buy","ol");
    b+=T(0,82,"Second level","s b a")+box(0,90,140,"Good company","soft")+ar(146,170,105)+box(176,90,128,"Everyone agrees?","soft");
    b+=box(176,138,128,"Already in price","acc")+`<line x1="240" y1="120" x2="240" y2="132" class="la"/><path d="M240,138 l-5,-8 h10 z" class="acc"/>`+T(240,186,"so look elsewhere","s a","middle");
    return svg(194,b); },
  pendulum(){ return pendSVG(34); },
  threevals(){ const rows=[["Future cash (present value)",320],["Break-up value",210],["What similar firms fetch",270]]; let b="";
    rows.forEach(([t,w],i)=>{ const y=8+i*38, lo=i===1; b+=T(0,y+10,t+(lo?": the lowest":""),lo?"s b a":"s")+`<rect x="0" y="${y+16}" width="${w}" height="14" rx="7" class="${lo?"acc":"soft"} pp" ${delay(i)}/>`; });
    b+=`<line x1="140" y1="22" x2="140" y2="126" class="ln" stroke-dasharray="4 4"/>`+T(140,140,"price","b","middle");
    b+=`<line x1="140" y1="126" x2="210" y2="126" class="la" style="stroke-width:3"/><line x1="210" y1="118" x2="210" y2="134" class="la" style="stroke-width:2"/>`+T(175,160,"the gap is the margin of safety","s b a","middle");
    return svg(168,b); },
  nooks(){ let b=`<circle cx="200" cy="84" r="58" class="soft fd"/>`;
    for(let i=0;i<26;i++){ const a=i*2.4, r=10+(i%5)*9; b+=`<circle cx="${(200+r*Math.cos(a)).toFixed(1)}" cy="${(84+r*Math.sin(a)).toFixed(1)}" r="3.4" class="ink pp" style="animation-delay:${(i*.02).toFixed(2)}s"/>`; }
    b+=T(200,160,"Most investors crowd the popular, easy ideas","s","middle");
    [[62,22,"Distressed debt"],[338,22,"Forced sales"],[62,126,"Complex deals"],[338,126,"Out of favour"]].forEach(([x,y,t],i)=>{ b+=`<rect x="${x-58}" y="${y-15}" width="116" height="30" rx="15" class="ol pp" ${delay(i+2)}/>`+T(x,y+5,t,"b a","middle"); });
    return svg(168,b); },
  assetsearn(){ const X=i=>24+i*36, bk=[60,64,67,71,74,78,81,85,88,92], er=[60,88,40,96,30,70,104,48,90,62], Y=v=>150-v*1.2;
    let b=`<polyline points="${bk.map((v,i)=>X(i)+","+Y(v)).join(" ")}" fill="none" class="la" style="stroke-width:3"/>`;
    b+=`<polyline points="${er.map((v,i)=>X(i)+","+Y(v)).join(" ")}" fill="none" class="ln" stroke-dasharray="5 4" style="stroke-width:2"/>`;
    b+=`<line x1="24" y1="150" x2="380" y2="150" class="lr"/>`+T(24,166,"ten years","s");
    b+=T(24,14,"solid: book value","b a")+T(230,14,"dashed: earnings","b");
    return svg(172,b); },
  scalebuy(){ const pts=[[10,30],[60,60],[100,50],[140,95],[180,85],[220,125],[260,100],[300,70],[340,40],[390,20]], P=pts.map(p=>p.join(",")).join(" ");
    let b=`<polyline points="${P}" fill="none" class="ln" style="stroke-width:2.4"/>`;
    [[60,60],[140,95],[220,125]].forEach(([x,y],i)=>{ b+=`<circle cx="${x}" cy="${y}" r="11" class="acc pp" ${delay(i)}/>`+T(x,y+4,"B","s b w","middle"); });
    [[260,100],[300,70],[340,40]].forEach(([x,y],i)=>{ b+=`<circle cx="${x}" cy="${y}" r="11" class="ol pp" ${delay(i+3)}/>`+T(x,y+4,"S","s b","middle"); });
    b+=T(90,152,"buy in steps as it falls","s a","middle")+T(310,152,"sell in steps as it rises","s","middle");
    return svg(160,b); }
});

/* ---------- USA batch 2: Bogle's fee calculator, Marks's temperature, Klarman's three values, Schloss's note ---------- */
const fmtUSD = x => "$"+Math.round(x).toLocaleString("en-US");
function feeOut(){ const F=V4.fee, n=k=>gtNum(F[k]); const a=n("amt"), y=n("yrs"), r=n("ret"), fa=n("fa"), fb=n("fb");
  if([a,y,r,fa,fb].some(v=>v===null) || a<=0 || y<=0 || y>80) return `<p class="small muted">Fill in all five boxes (up to 80 years).</p>`;
  const g=(f)=>a*Math.pow((1+r/100)*(1-f/100), y), A=g(fa), B=g(fb), hi=Math.max(A,B), lo=Math.min(A,B), gap=hi-lo, pct=hi>0?gap/hi*100:0;
  const bar=(v,cls,lab)=>`<div class="fbar"><span>${esc(lab)}</span><div class="fb"><i class="${cls}" style="width:${Math.max(2,v/hi*100).toFixed(1)}%"></i></div><b>${fmtUSD(v)}</b></div>`;
  return bar(A,"a","Fee "+fa+"%")+bar(B,"b","Fee "+fb+"%")+`<p class="verdict">The difference is ${fmtUSD(gap)}: ${Math.round(pct)}% of the larger pot, from a gap of ${Math.abs(fb-fa).toFixed(2).replace(/\.?0+$/,"")} percentage points a year.</p>`; }
function feecalcHTML(p,B){ const F=V4.fee||(V4.fee={amt:"10000",yrs:"30",ret:"7",fa:"0.1",fb:"1.5"});
  const row=(k,l)=>`<div class="qcrow"><label for="fee-${k}">${l}</label><input id="fee-${k}" type="number" inputmode="decimal" step="any" value="${esc(F[k]??"")}"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><div class="qctool">${row("amt","Amount invested ($)")}${row("yrs","Years")}${row("ret","Yearly return before fees (%)")}${row("fa","Low fee (% a year)")}${row("fb","High fee (% a year)")}</div><div id="feeOut">${feeOut()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function prState(pid){ V4.pr=V4.pr||{}; return V4.pr[pid]||(V4.pr[pid]={}); }
function pairsHTML(p,B){ const S=prState(p.id), n=B.items.length, ans=Object.keys(S).length, hot=Object.values(S).filter(v=>v===1).length;
  const share=ans?hot/ans:0.5, ang=ans?(share-0.5)*80:0;
  const verdict=!ans?"Tap the side of each pair that sounds more like the market today.":share>=0.75?"Running hot: greed is in charge. On his thinking, this is a time for caution and higher standards.":share<=0.25?"Running cold: fear is in charge. On his thinking, this is when bargains are most likely.":"Somewhere in the middle: neither extreme, so stay balanced.";
  const rows=B.items.map((it,i)=>`<div class="prow">${[0,1].map(s=>`<button data-pr="${p.id}:${i}:${s}" class="${S[i]===s?"on":""}" aria-pressed="${S[i]===s}">${esc(it[s])}</button>`).join("")}</div>`).join("");
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><figure class="dg stgfig">${pendSVG(ang,["Cold: fear","Middle","Hot: greed"])}</figure><div class="lmeter"><div><b>${ans}</b>/${n} answered<div class="bar"><i style="width:${ans/n*100}%"></i></div></div></div><p class="verdict">${esc(verdict)}</p><div class="pairs">${rows}</div>${ans?`<button class="btn ghost" data-prclear="${p.id}">Clear</button>`:""}${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function valOut(){ const V=V4.val||{}, n=k=>gtNum(V[k]); const vals=[n("npv"),n("liq"),n("mkt")].filter(v=>v!==null&&v>0), pr=n("price");
  if(!vals.length) return `<p class="small muted">Enter at least one value estimate per share, and the price.</p>`;
  const lo=Math.min(...vals); let line="";
  if(pr!==null&&pr>0){ const m=1-pr/lo; line = m>=0.33?`<span class="qc ok">Margin of safety: ${Math.round(m*100)}% below your most cautious value</span>`:m>0?`<span class="qc">Margin of ${Math.round(m*100)}%: some room for error, perhaps not enough</span>`:`<span class="qc no">No margin: the price is ${Math.round(-m*100)}% above your most cautious value</span>`; }
  return `<div class="tstats gnstat"><div class="stat"><b>${gtFmt(lo)}</b><span>Most cautious value of the ${vals.length} you entered</span></div></div>${line}<p class="small muted">How big a margin is enough is your judgement; he sets no single number.</p>`; }
function valtoolHTML(p,B){ const V=V4.val||(V4.val={});
  const row=(k,l)=>`<div class="qcrow"><label for="val-${k}">${l}</label><input id="val-${k}" type="number" inputmode="decimal" step="any" value="${esc(V[k]??"")}" placeholder="per share"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><div class="qctool">${row("npv","Value from future cash")}${row("liq","Break-up value")}${row("mkt","What similar firms fetch")}${row("price","Today's share price")}</div><div id="valOut">${valOut()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function memoHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><div class="memo"><div class="memo-h"><span>Factors needed to make money in the stock market</span><span>${esc(B.date||"")}</span></div><ol>${B.items.map(t=>`<li>${esc(t)}</li>`).join("")}</ol></div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }


/* ---------- India: Parikh's bias quiz, the DMart flywheel, and diagrams ---------- */
/* Mascot moods: a sad alien on a wrong pop-quiz answer, a happy one when all are right. One alien per screen. */
const AMOOD={sad:'<svg class="amood sad" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g transform="translate(1 0)"><path d="M8.4 5.6Q7.4 2.2 4.4 3.7M13.6 5.6Q14.6 2.2 17.6 3.7" fill="none" stroke="#45a873" stroke-width="1.2" stroke-linecap="round"/><circle cx="4.1" cy="4" r="1.25" fill="#ffd84d" stroke="#d99a00" stroke-width=".5"/><circle cx="17.9" cy="4" r="1.25" fill="#ffd84d" stroke="#d99a00" stroke-width=".5"/><path d="M5.6 23c.4-2.6 2.6-4 5.4-4s5 1.4 5.4 4" fill="#a6ecc2" stroke="#45a873" stroke-width="1.1"/><path d="M11 5C17 5 19 9.1 18 12.6c-.8 2.8-4 4.9-7 5.1-3-.2-6.2-2.3-7-5.1C3 9.1 5 5 11 5z" fill="#a6ecc2" stroke="#45a873" stroke-width="1.15"/><path d="M6.5 9.2 9.3 8.3M15.5 9.2 12.7 8.3" fill="none" stroke="#22304f" stroke-width=".8" stroke-linecap="round"/><ellipse cx="8.1" cy="11.2" rx="1.9" ry="2.2" fill="#22304f"/><ellipse cx="13.9" cy="11.2" rx="1.9" ry="2.2" fill="#22304f"/><circle cx="8.5" cy="12.2" r=".7" fill="#fff"/><circle cx="14.3" cy="12.2" r=".7" fill="#fff"/><path d="M9.4 15.5q1.6-1.3 3.2 0" fill="none" stroke="#22304f" stroke-width=".9" stroke-linecap="round"/><path d="M6.9 13.7c-.55.85-.65 1.5 0 1.8.65-.3.55-.95 0-1.8z" fill="#6fc3ff"/></g></svg>',happy:'<svg class="amood happy" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g transform="translate(1 0)"><path d="M8.4 5.6Q7.3 3.4 5.7 2.8M13.6 5.6Q14.7 3.4 16.3 2.8" fill="none" stroke="#45a873" stroke-width="1.2" stroke-linecap="round"/><circle cx="5.4" cy="2.7" r="1.35" fill="#ffd84d" stroke="#d99a00" stroke-width=".5"/><circle cx="16.6" cy="2.7" r="1.35" fill="#ffd84d" stroke="#d99a00" stroke-width=".5"/><path d="M6.6 20.4 3.6 16.6M15.4 20.4l3-3.8" fill="none" stroke="#45a873" stroke-width="1.1" stroke-linecap="round"/><circle cx="3.4" cy="16.3" r=".95" fill="#a6ecc2" stroke="#45a873" stroke-width=".8"/><circle cx="18.6" cy="16.3" r=".95" fill="#a6ecc2" stroke="#45a873" stroke-width=".8"/><path d="M5.6 23c.4-2.6 2.6-4 5.4-4s5 1.4 5.4 4" fill="#a6ecc2" stroke="#45a873" stroke-width="1.1"/><path d="M11 5C17 5 19 9.1 18 12.6c-.8 2.8-4 4.9-7 5.1-3-.2-6.2-2.3-7-5.1C3 9.1 5 5 11 5z" fill="#a6ecc2" stroke="#45a873" stroke-width="1.15"/><path d="M6.3 11.5q1.8-2.3 3.6 0M12.1 11.5q1.8-2.3 3.6 0" fill="none" stroke="#22304f" stroke-width="1.1" stroke-linecap="round"/><path d="M8.6 13.5q2.4 3.5 4.8 0z" fill="#22304f"/><circle cx="6.4" cy="13.6" r=".95" fill="#ff9fb3" opacity=".8"/><circle cx="15.6" cy="13.6" r=".95" fill="#ff9fb3" opacity=".8"/></g><path d="M21.6 1.6l.4 1 1 .4-1 .4-.4 1-.4-1-1-.4 1-.4z" fill="#ffd84d"/><path d="M1.6 5.4l.3.75.75.3-.75.3-.3.75-.3-.75-.75-.3.75-.3z" fill="#ffd84d"/></svg>'};
function rvS(pid){ V4.rv=V4.rv||{}; return V4.rv[pid]||(V4.rv[pid]={}); }
function revealHTML(p,B){ const S=rvS(p.id), N=B.items.length, ans=Object.keys(S).length, right=B.items.filter((it,i)=>S[i]===it.a).length; const last=(V4.rvLast||{})[p.id], allRight=ans===N&&right===N;
  const cards=B.items.map((it,i)=>{ const pick=S[i], done=pick!==undefined;
    const btns=it.opts.map((o,j)=>{ const st=!done?"":j===it.a?"ok":j===pick?"no":""; return `<button data-rv="${p.id}:${i}:${j}" class="${st}" aria-pressed="${pick===j}"${done?" disabled":""}>${done&&j===it.a?"✓ ":""}${esc(o)}</button>`; }).join("");
    return `<div class="rvq"><p class="rvt"><span class="lck">${i+1}</span><span>${esc(it.q)}</span></p><div class="chips rv" role="group" aria-label="${esc(B.aria||"Which bias is this?")}">${btns}</div>${done?(()=>{ const sad=pick!==it.a&&i===last; return `<p class="rvwhy${sad?" vmood":""}">${sad?AMOOD.sad:""}<span><b>${pick===it.a?"Right.":"Not quite. It's "+esc(it.opts[it.a].toLowerCase())+"."}</b> ${esc(it.why)}</span></p>`; })():""}</div>`; }).join("");
  const verdict = ans<N ? "" : B.verdicts ? (right===N?B.verdicts[0]:right>=Math.ceil(N*0.6)?B.verdicts[1]:B.verdicts[2]) : right===N ? "All six. You can spot the traps; the harder part is spotting them in yourself." : right>=4 ? "Most of them. Reread the ones you missed: those are the traps most likely to catch you." : "These traps catch almost everyone. That was his point.";
  return `<div class="box-h"${B.id?` id="${B.id}"`:""}>${esc(B.title)}</div><div class="rvlist">${cards}</div>
    <div class="lmeter"><div><b>${right}</b>/${N} right<div class="bar"><i style="width:${right/N*100}%"></i></div></div></div>${verdict?`<p class="verdict${allRight?" vmood":""}">${allRight?AMOOD.happy:""}<span>${esc(verdict)}</span></p>`:""}${ans===N&&B.id?(()=>{ const u=`https://alienspacex.com/${p.id}.html#${B.id}`, m=B===p.whd?`I made the same call as ${p.name} on ${right} of ${N} ${B.rules?"":"real "}decisions. Would you?`:`I got ${right} of ${N} on \u201c${B.title.split("?")[0]}?\u201d (${p.name}). Can you ${right===N?"match":"beat"} that?`; return `<p class="ishare" style="margin-bottom:14px"><span>Share your score</span><button type="button" class="pa pa-wa" data-share="waidea" data-u="${esc(u)}" data-t="${esc(m)}">WhatsApp</button><button type="button" class="pa" data-share="idea" data-u="${esc(u)}" data-t="${esc(m)}">Share ↗</button></p>`; })():""}${ans?`<button class="btn ghost" data-rvclear="${p.id}">Start again</button>`:""}${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
const FLY=["Buy direct, pay fast","Own the stores","Low costs","Low prices","More shoppers","Buying power"];
function flySVG(k){ const cx=200, cy=124, a=150, bb=100; let b=`<ellipse cx="${cx}" cy="${cy}" rx="${a}" ry="${bb}" fill="none" class="lr" stroke-dasharray="5 5"/>`;
  for(let i=0;i<6;i++){ const th=(-90+60*i+30)*Math.PI/180, x=cx+a*Math.cos(th), y=cy+bb*Math.sin(th), dx=-a*Math.sin(th), dy=bb*Math.cos(th), ang=Math.atan2(dy,dx)*180/Math.PI;
    b+=`<path d="M6,0 L-5,-5 L-5,5 Z" class="acc" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})"/>`; }
  FLY.forEach((t,i)=>{ const th=(-90+60*i)*Math.PI/180, x=cx+a*Math.cos(th), y=cy+bb*Math.sin(th), on=k===i;
    b+=`<rect x="${(x-63).toFixed(1)}" y="${(y-15).toFixed(1)}" width="126" height="30" rx="15" class="${on?"acc":"soft"} pp" ${delay(i)}/>`+T(x,y+5,t,on?"b w":"b","middle"); });
  b+=T(cx,cy-4,"Each turn","s","middle")+T(cx,cy+13,"a little faster","s b a","middle");
  return svg(250,b); }
function cycleHTML(p,B){ V4.cy=V4.cy||{}; const n=B.items.length, k=V4.cy[p.id]??0, it=B.items[k];
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><figure class="dg stgfig">${flySVG(k)}</figure>
    <div class="chips stg" role="group" aria-label="Steps of the flywheel">${B.items.map((s,i)=>`<button data-cy="${p.id}:${i}" class="${i===k?"on":""}" aria-pressed="${i===k}">${i+1}. ${esc(s[0])}</button>`).join("")}</div>
    <div class="stgcard"><div class="box-h">Step ${k+1} of ${n}: what DMart does</div><p>${esc(it[1])}</p><div class="box-h">Why it matters</div><p><b>${esc(it[2])}</b></p><p class="small"><button class="golink" data-cy="${p.id}:${(k+1)%n}">${k+1<n?"Next step ›":"Back to step 1 ›"}</button></p></div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  fera(){ const bar=(y,f,lab,sub)=>T(0,y,lab,"s b")+`<rect x="0" y="${y+8}" width="380" height="24" rx="12" class="soft"/>`+`<rect x="0" y="${y+8}" width="${380*f}" height="24" rx="12" class="ink pp"/>`+T(8,y+25,"Foreign parent","b w")+(f<1?T(372,y+25,"Indian shareholders","b a","end"):"")+(sub?T(0,y+50,sub,"s"):"");
    let b=bar(14,1,"Before: the foreign parent owns most of the Indian company","");
    b+=`<line x1="200" y1="52" x2="200" y2="72" class="la"/><path d="M200,78 l-6,-9 h12 z" class="acc"/>`+T(210,70,"1973: FERA","b a");
    b+=bar(96,0.46,"After: it must sell part of its stake to Indians","Often at prices below what the business was worth");
    return svg(158,b); },
  growth3(){ const W=120, G=20, H=96, top=26; let b="";
    const panel=(i,name,lines,tag)=>{ const x0=i*(W+G); let s=`<rect x="${x0}" y="${top}" width="${W}" height="${H}" rx="10" class="soft"/>`+T(x0+W/2,16,name,i===0?"b a":"b","middle");
      lines.forEach(([pts,cls,lab],j)=>{ s+=`<polyline points="${pts.map(([u,v])=>`${(x0+8+u*(W-16)).toFixed(1)},${(top+H-8-v*(H-16)).toFixed(1)}`).join(" ")}" fill="none" class="${cls}" style="stroke-width:2.4"/>`; });
      return s+T(x0+W/2,top+H+16,tag,"s","middle"); };
    b+=panel(0,"Muscle",[[[[0,.1],[1,.85]],"la"],[[[0,.05],[1,.7]],"ln"]],"sales and cash rise");
    b+=panel(1,"Fat",[[[[0,.1],[1,.85]],"la"],[[[0,.3],[1,.3]],"ln"]],"sales up, profit flat");
    b+=panel(2,"Cancer",[[[[0,.1],[1,.85]],"la"],[[[0,.5],[1,.02]],"ln"]],"growth eats the cash");
    b+=`<line x1="0" y1="150" x2="18" y2="150" class="la" style="stroke-width:2.4"/>`+T(24,154,"sales","s")+`<line x1="80" y1="150" x2="98" y2="150" class="ln" style="stroke-width:2.4"/>`+T(104,154,"profit and cash","s");
    return svg(160,b); },
  herd(){ let b="";
    for(let i=0;i<24;i++){ const x=40+(i%8)*26+((i/8|0)%2)*10, y=36+(i/8|0)*22; b+=`<circle cx="${x}" cy="${y}" r="7" class="soft pp" style="animation-delay:${(i*.02).toFixed(2)}s"/>`; }
    b+=`<line x1="250" y1="58" x2="330" y2="58" class="ln"/><path d="M338,58 l-9,-5 v10 z" class="ink"/>`+T(396,44,"The crowd buys what's rising","s","end");
    b+=`<circle cx="300" cy="118" r="9" class="acc pp"/><line x1="286" y1="118" x2="196" y2="118" class="la"/><path d="M188,118 l9,-5 v10 z" class="acc"/>`+T(396,144,"The patient investor walks the other way","s b a","end");
    return svg(154,b); },
  farm(){ const st=[["Plant","Year 1"],["Tend","Years 2–4"],["Wait","Bad years too"],["Harvest","Year 5 and on"]]; let b="";
    st.forEach(([a,c],i)=>{ const x=50+i*100, h=[8,22,38,60][i];
      b+=`<line x1="${x}" y1="96" x2="${x}" y2="${96-h}" class="la" style="stroke-width:3"/>`;
      if(i>0) b+=`<ellipse cx="${x-7}" cy="${96-h*.55}" rx="8" ry="4" class="acc"/><ellipse cx="${x+7}" cy="${96-h*.75}" rx="8" ry="4" class="acc"/>`;
      if(i===3) b+=`<circle cx="${x}" cy="${96-h-6}" r="8" class="ink pp"/>`;
      b+=T(x,118,a,"b","middle")+T(x,134,c,"s","middle"); });
    b+=`<line x1="0" y1="96" x2="400" y2="96" class="lr"/>`+T(200,16,"You cannot sow today and reap tomorrow","s b","middle");
    return svg(142,b); },
  pond(){ let b=`<circle cx="88" cy="80" r="52" class="soft"/><circle cx="88" cy="80" r="16" class="ink pp"/>`+T(88,150,"Biggest fish, small pond","s b","middle");
    b+=`<rect x="190" y="22" width="206" height="116" rx="16" class="soft fd"/>`;
    for(let i=0;i<5;i++) b+=`<circle cx="${220+i*38}" cy="${48+(i%2)*40}" r="${[10,22,8,30,14][i]}" class="ink pp" style="opacity:.35"/>`;
    b+=`<circle cx="262" cy="104" r="7" class="acc pp"/>`+T(293,150,"Small fish, big sea: room to grow","s b a","middle");
    return svg(158,b); },
  flywheel(){ return flySVG(null); },
  ownrent(){ const X=t=>20+t*24, rent=t=>t*(1+t*0.05)*5, own=t=>70+t*2.2, Y=v=>150-v;
    const pr=[...Array(16)].map((_,t)=>`${X(t)},${Y(rent(t)).toFixed(1)}`).join(" "), po=[...Array(16)].map((_,t)=>`${X(t)},${Y(own(t)).toFixed(1)}`).join(" ");
    let b=`<polyline points="${pr}" fill="none" class="ln" style="stroke-width:2.4"/><polyline points="${po}" fill="none" class="la" style="stroke-width:2.6"/>`;
    b+=`<line x1="20" y1="150" x2="380" y2="150" class="lr"/>`+T(20,166,"Year 0","s")+T(380,166,"Year 15","s","end");
    b+=`<line x1="0" y1="188" x2="18" y2="188" class="ln" style="stroke-width:2.4"/>`+T(24,192,"Renting: rises every year","s")+`<line x1="196" y1="188" x2="214" y2="188" class="la" style="stroke-width:2.6"/>`+T(220,192,"Owning: paid once, then upkeep","s b a");
    b+=T(20,12,"Total cost of a store over time (an illustration)","s");
    return svg(198,b); }
});

/* ---------- Japan: Honda's snowball, and diagrams ---------- */
const fmtJPY = x => "¥"+Math.round(x).toLocaleString("en-US");
function snowOut(){ const S=V4.snow, n=k=>gtNum(S[k]); const pay=n("pay"), bon=n("bon")||0, yrs=n("yrs"), ret=n("ret");
  if([pay,yrs,ret].some(v=>v===null) || pay<=0 || yrs<=0 || yrs>60 || ret<0 || ret>30) return `<p class="small muted">Fill in monthly pay, years (up to 60) and a yearly return.</p>`;
  const r=ret/100, add=pay*12/4+bon; let pot=0, cross=null;
  for(let y=1;y<=yrs;y++){ pot=pot*(1+r)+add; if(cross===null && pot*r>=pay*12) cross=y; }
  const inc=pot*r, share=inc/(pay*12)*100, saved=add*yrs;
  return `<div class="tstats gnstat"><div class="stat"><b>${fmtJPY(pot)}</b><span>Your pot after ${yrs} years (you put in ${fmtJPY(saved)})</span></div><div class="stat"><b>${fmtJPY(inc)}</b><span>What it could earn in a year at ${ret}%</span></div></div>
    <p class="verdict">${share>=100?`The pot's yearly earnings pass your yearly pay${cross?` in year ${cross}`:""}: his age-40 milestone.`:`The pot's yearly earnings would be ${Math.round(share)}% of your yearly pay.`}</p>`; }
function snowballHTML(p,B){ const S=V4.snow||(V4.snow={pay:"300000",bon:"0",yrs:"15",ret:"6"});
  const row=(k,l)=>`<div class="qcrow"><label for="snow-${k}">${l}</label><input id="snow-${k}" type="number" inputmode="decimal" step="any" value="${esc(S[k]??"")}"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>Save a quarter of your monthly pay and every bonus, and let it grow.</p><div class="qctool snow">${row("pay","Monthly take-home pay (¥)")}${row("bon","Bonuses saved per year (¥)")}${row("yrs","Years")}${row("ret","Yearly return (%)")}</div><div id="snowOut">${snowOut()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  quarter(){ const cx=96, cy=84, r=64; let b=`<circle cx="${cx}" cy="${cy}" r="${r}" class="soft"/>`;
    b+=`<path d="M${cx},${cy} L${cx},${cy-r} A${r},${r} 0 0 1 ${cx+r},${cy} Z" class="acc pp"/>`;
    b+=T(cx+30,cy-24,"¼","b w","middle")+T(cx-18,cy+22,"¾","b","middle");
    b+=T(190,52,"Pay day: a quarter goes","b a")+T(190,72,"to savings first","b a")+T(190,104,"Bonuses and windfalls:","s")+T(190,122,"all of it saved","s")+T(190,150,"Live on the other three quarters","s");
    return svg(164,b); },
  snowball(){ let b=`<line x1="10" y1="140" x2="390" y2="140" class="lr"/>`; const xs=[30,82,150,240,345], rs=[6,11,18,28,42];
    xs.forEach((x,i)=>{ b+=`<circle cx="${x}" cy="${140-rs[i]}" r="${rs[i]}" class="${i===4?"acc":"soft"} pp" ${delay(i)}/>`; });
    ["Year 1","5","10","15","Age 40"].forEach((t,i)=>{ b+=T(xs[i],158,t,i===4?"s b a":"s","middle"); });
    b+=T(10,16,"A small core of savings, rolled for years, grows on its own","s");
    return svg(166,b); },
  danna(){ const box=(x,y,w,t,cls)=>`<rect x="${x}" y="${y}" width="${w}" height="36" rx="18" class="${cls} pp"/>`+T(x+w/2,y+23,t,cls==="acc"?"b w":"b","middle");
    let b=box(10,40,130,"Shareholder","soft")+box(260,40,130,"Company","acc");
    b+=`<line x1="146" y1="50" x2="248" y2="50" class="la"/><path d="M254,50 l-9,-5 v10 z" class="acc"/>`+T(200,34,"patience, encouragement","s a","middle");
    b+=`<line x1="254" y1="68" x2="152" y2="68" class="ln"/><path d="M146,68 l9,-5 v10 z" class="ink"/>`+T(200,92,"dividends, and thanks in gold","s","middle");
    b+=T(200,124,"Danna (旦那): the patron who stands behind the business","s b","middle");
    return svg(134,b); },
  harvest(){ const X=i=>30+i*34, pr=[60,38,72,30,84,52,95,46,70,40], dv=[14,15,15,16,16,17,17,18,19,20];
    let b=`<line x1="14" y1="150" x2="386" y2="150" class="lr"/>`;
    dv.forEach((d,i)=>{ b+=`<rect x="${X(i)-9}" y="${150-d*2.4}" width="18" height="${d*2.4}" rx="3" class="acc pp" ${delay(i)}/>`; });
    b+=`<polyline points="${pr.map((v,i)=>`${X(i)},${108-v*0.85}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.2"/>`;
    b+=`<line x1="14" y1="172" x2="32" y2="172" class="ln" style="stroke-width:2.2"/>`+T(38,176,"Price of the land (shares): up and down","s");
    b+=`<rect x="16" y="184" width="14" height="12" rx="3" class="acc"/>`+T(38,194,"The harvest (dividends): every year","s b a");
    return svg(202,b); },
  updown(){ const X=i=>24+i*36, pr=[60,72,86,100,112,92,70,52,46,58];
    let b=`<polyline points="${pr.map((v,i)=>`${X(i)},${150-v}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.4"/>`;
    [2,3,4].forEach(i=>{ b+=`<circle cx="${X(i)}" cy="${150-pr[i]}" r="7" class="ink pp"/>`; });
    [6,7,8].forEach(i=>{ b+=`<circle cx="${X(i)}" cy="${150-pr[i]}" r="7" class="acc pp"/>`; });
    b+=`<line x1="14" y1="150" x2="386" y2="150" class="lr"/>`;
    b+=`<circle cx="20" cy="170" r="6" class="ink"/>`+T(32,174,"the crowd buys as prices rise","s")+`<circle cx="20" cy="190" r="6" class="acc"/>`+T(32,194,"the long-term investor buys as prices fall","s b a");
    return svg(202,b); }
});

/* ---------- World: diagrams ---------- */
Object.assign(DIAG,{
  hedge(){ const X=i=>30+i*36; let b=`<line x1="14" y1="120" x2="386" y2="120" class="lr"/>`;
    for(let i=0;i<9;i++){ const bad=i===7; const h=bad?96:10; b+=`<rect x="${X(i)-10}" y="${bad?120-h:120}" width="20" height="${h}" rx="3" class="${bad?"acc":"ink"} pp" style="${bad?"":"opacity:.35"}" ${delay(i)}/>`; }
    b+=T(X(7),14,"the crisis year","s b a","middle")+T(14,146,"Small cost every year (grey) … one big payout when disaster strikes","s");
    return svg(156,b); },
  egg(){ const cx=200, cy=100, rx=105, ry=72, k=Math.SQRT1_2; let b=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" class="ln" style="stroke-width:2;opacity:.5"/>`;
    const P=[["A1","correction",cx-rx*k,cy+ry*k,"end","a"],["A2","accompanying",cx-rx,cy,"end",""],["A3","exaggeration",cx-rx*k,cy-ry*k,"end","i"],
             ["B1","correction",cx+rx*k,cy-ry*k,"start","i"],["B2","accompanying",cx+rx,cy,"start",""],["B3","exaggeration",cx+rx*k,cy+ry*k,"start","a"]];
    P.forEach(([c,t,x,y,an,tone],i)=>{ const dx=(an==="end"?-1:1)*(c.endsWith("2")?9:16); b+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" class="${tone==="a"?"acc":"ink"} pp" style="${tone===""?"opacity:.4":""}" ${delay(i)}/>`;
      b+=T(x+dx,y-2,c,tone==="a"?"s b a":tone==="i"?"s b":"s b",an)+T(x+dx,y+11,t,"s",an); });
    b+=T(cx,cy-6,"Buy: B3, A1","s b a","middle")+T(cx,cy+12,"Sell: A3, B1","s b","middle");
    b+=T(cx,cy-ry-8,"top: euphoria","s","middle")+T(cx,cy+ry+16,"bottom: panic","s","middle");
    b+=T(30,214,"Left: prices rising ↑","s")+T(370,214,"Right: prices falling ↓","s","end");
    return svg(222,b); },
  dogwalk(){ const X=i=>20+i*18, eco=i=>110-i*3.2, dog=[0,14,-10,26,-22,8,30,-4,-28,12,34,-16,4,24,-12,0,18,-20,10,0];
    let b=`<polyline points="${dog.map((d,i)=>`${X(i)},${(eco(i)-d).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2"/>`;
    b+=`<line x1="${X(0)}" y1="${eco(0)}" x2="${X(19)}" y2="${eco(19)}" class="la" style="stroke-width:3"/>`;
    b+=`<line x1="14" y1="150" x2="32" y2="150" class="la" style="stroke-width:3"/>`+T(38,154,"The owner: the economy, walking steadily","s b a");
    b+=`<line x1="14" y1="170" x2="32" y2="170" class="ln" style="stroke-width:2"/>`+T(38,174,"The dog: share prices, running ahead and behind","s");
    return svg(182,b); },
  divtree(){ const X=i=>40+i*80; let b=`<line x1="14" y1="140" x2="386" y2="140" class="lr"/>`;
    [0,1,2,3,4].forEach(i=>{ const h=24+i*22; b+=`<rect x="${X(i)-16}" y="${140-h}" width="32" height="${h}" rx="5" class="${i===4?"acc":"ink"} pp" style="${i===4?"":"opacity:."+(3+i)}" ${delay(i)}/>`;
      b+=`<circle cx="${X(i)}" cy="${140-h-12}" r="${5+i*2}" class="acc pp" style="opacity:.55" ${delay(i)}/>`; b+=T(X(i),158,["Year 1","Year 5","Year 10","Year 20","Year 30"][i],i===4?"s b a":"s","middle"); });
    b+=T(14,14,"Shares (bars) and yearly dividends (dots), all reinvested","s");
    return svg(166,b); },
  crowd(){ let b=""; for(let i=0;i<14;i++){ const x=40+(i%7)*26, y=46+Math.floor(i/7)*34; b+=`<circle cx="${x}" cy="${y}" r="9" class="ink pp" style="opacity:.35" ${delay(i%7)}/>`; }
    b+=`<line x1="230" y1="62" x2="196" y2="62" class="ln"/><path d="M190,62 l9,-5 v10 z" class="ink"/>`+T(120,106,"The crowd rushes to the popular","s","middle");
    b+=`<circle cx="330" cy="62" r="11" class="acc pp"/>`+`<line x1="262" y1="62" x2="312" y2="62" class="la"/><path d="M318,62 l-9,-5 v10 z" class="acc"/>`+T(330,106,"The contrarian goes","s b a","middle")+T(330,119,"where it left","s b a","middle");
    return svg(128,b); },
  asym(){ let b=`<line x1="14" y1="120" x2="160" y2="120" class="lr"/>`;
    b+=`<rect x="34" y="104" width="34" height="16" rx="4" class="ink pp" style="opacity:.55"/>`+T(51,98,"risk 1","s b","middle");
    b+=`<rect x="98" y="40" width="34" height="80" rx="4" class="acc pp"/>`+T(115,34,"aim for 5","s b a","middle")+T(84,140,"One trade","s","middle");
    const R=[-1,-1,5,-1,-1], X=i=>210+i*36; b+=`<line x1="196" y1="90" x2="386" y2="90" class="lr"/>`;
    R.forEach((r,i)=>{ const h=Math.abs(r)*14; b+=`<rect x="${X(i)-12}" y="${r>0?90-h:90}" width="24" height="${h}" rx="3" class="${r>0?"acc":"ink"} pp" style="${r>0?"":"opacity:.45"}" ${delay(i)}/>`+T(X(i),r>0?90-h-6:90+h+12,(r>0?"+":"")+r,"s b"+(r>0?" a":""),"middle"); });
    b+=T(282,140,"Five trades: one win, four losses","s","middle")+T(282,154,"5 − 4 = +1: still ahead","s b a","middle");
    return svg(160,b); },
  ma200(){ const N=40, X=i=>20+i*9.2, px=[60,64,62,68,72,70,76,80,78,84,88,86,90,92,88,84,86,80,76,72,74,68,62,58,60,54,50,52,48,46,50,54,58,62,66,70,74,78,82,86];
    const ma=px.map((_,i)=>{ const a=px.slice(Math.max(0,i-9),i+1); return a.reduce((x,y)=>x+y,0)/a.length; }), Y=v=>132-(v-40)*1.9;
    let b=""; let inD=false, s0=0; px.forEach((v,i)=>{ const d=v<ma[i]; if(d&&!inD){inD=true;s0=i;} if((!d||i===N-1)&&inD){ inD=false; b+=`<rect x="${X(s0)-4}" y="20" width="${X(i)-X(s0)}" height="116" class="ink" style="opacity:.08"/>`; } });
    b+=`<polyline points="${px.map((v,i)=>`${X(i)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2"/>`;
    b+=`<polyline points="${ma.map((v,i)=>`${X(i)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="la" style="stroke-width:2.6"/>`;
    b+=T(20,14,"Price (thin) and its long-term average (thick)","s")+T(X(25),34,"below the line: defence","s b","middle")+T(X(9),34,"above: offence","s b a","middle");
    return svg(140,b); },
  stages(){ const pts=[[14,118],[60,112],[110,116],[150,110],[190,84],[230,54],[262,40],[290,36],[316,42],[340,40],[362,70],[386,112]];
    const zones=[[14,150,"1 Resting"],[150,262,"2 Rising"],[262,340,"3 Topping"],[340,386,"4 Falling"]]; let b="";
    zones.forEach(([a,c,t],i)=>{ b+=`<rect x="${a}" y="18" width="${c-a}" height="112" class="${i===1?"acc":"ink"}" style="opacity:${i===1?.14:.05}"/>`+T((a+c)/2,146,t,i===1?"s b a":"s","middle"); });
    b+=`<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" class="ln" style="stroke-width:2.4"/>`+T(206,14,"he buys only here","s b a","middle");
    return svg(156,b); },
  vcp(){ const pts=[[10,136],[60,82],[100,40],[130,96],[160,42],[182,76],[206,43],[222,62],[240,44],[256,53],[270,43],[300,18],[330,10]];
    let b=`<polyline points="${pts.map(p=>p.join(",")).join(" ")}" fill="none" class="ln" style="stroke-width:2.4"/>`;
    b+=`<line x1="96" y1="40" x2="276" y2="40" class="la" style="stroke-dasharray:4 4"/>`+T(250,32,"pivot","s b a","middle");
    [[130,"−25%",96],[182,"−15%",76],[222,"−8%",62],[256,"−3%",53]].forEach(([x,t,y],i)=>{ b+=T(x,y+14,t,"s b","middle")+T(x,y+26,"T"+(i+1),"s","middle"); });
    [26,22,18,15,12,10,8,6,5,4,14,20].forEach((h,i)=>{ const x=40+i*24; b+=`<rect x="${x}" y="${150-h}" width="14" height="${h}" rx="2" class="${i>=10?"acc":"ink"} pp" style="${i>=10?"":"opacity:.35"}" ${delay(i%6)}/>`; });
    b+=T(10,166,"Volume: drying up, then a surge on the breakout","s")+T(316,10,"breakout","s b a","middle");
    return svg(172,b); },
  lossmath(){ const rows=[[10,11.1],[20,25],[30,42.9],[50,100],[75,300]]; let b="";
    rows.forEach(([l,g],i)=>{ const y=10+i*28, w=Math.max(4,200*g/300); b+=T(0,y+14,"Lose "+l+"%","s b")+`<rect x="74" y="${y+2}" width="${w.toFixed(1)}" height="16" rx="5" class="${l<=10?"acc":"ink"} pp" style="${l<=10?"":"opacity:.5"}" ${delay(i)}/>`+T(80+w,y+15,"need +"+(g%1?g.toFixed(1):g)+"%","s b"+(l<=10?" a":"")); });
    return svg(152,b); },
  liq(){ const box=(x,y,w,t,cls)=>`<rect x="${x}" y="${y}" width="${w}" height="34" rx="9" class="soft pp" style="${cls==="acc"?"stroke:var(--accent);stroke-width:2":cls==="ink"?"opacity:.55":""}"/>`+T(x+w/2,y+21,t,"s b"+(cls==="acc"?" a":""),"middle");
    let b=box(10,20,110,"Central bank","acc")+box(150,20,120,"Money in the system","soft")+box(300,20,90,"Whole market","ink");
    b+=`<line x1="120" y1="37" x2="146" y2="37" class="la"/><path d="M148,37 l-8,-5 v10 z" class="acc"/><line x1="270" y1="37" x2="296" y2="37" class="la"/><path d="M298,37 l-8,-5 v10 z" class="acc"/>`;
    b+=box(150,92,120,"Company earnings","ink")+box(300,92,90,"One share","ink");
    b+=`<line x1="270" y1="109" x2="296" y2="109" class="ln" style="stroke-dasharray:4 3"/><line x1="210" y1="92" x2="300" y2="60" class="ln" style="stroke-dasharray:3 4;opacity:.5"/>`;
    b+=T(205,148,"Earnings matter for one share; money flows move the whole market","s","middle");
    return svg(156,b); },
  bw92(){ return trRateSVG([{s:"15 Sep",r:10},{s:"Morning",r:10},{s:"11am",r:12},{s:"Afternoon",r:15},{s:"7.40pm",r:12},{s:"17 Sep",r:10}], null); },
  nq(){ return trNqSVG([["Jan '99",2208.05],["Dec '99",4069.31],["10 Mar '00",5048.62],["Dec '00",2470.52],["Oct '02",1114.11]]); },
  netnet(){ const bar=(x,h,t,cls)=>`<rect x="${x}" y="${130-h}" width="70" height="${h}" rx="6" class="${cls} pp"/>`+T(x+35,146,t,"s","middle");
    let b=bar(80,40,"Share price","ink")+bar(190,92,"Liquidation","acc")+bar(300,106,"Going concern","soft");
    b+=`<line x1="115" y1="86" x2="115" y2="40" class="la" style="stroke-dasharray:4 3"/><line x1="115" y1="38" x2="188" y2="38" class="la" style="stroke-dasharray:4 3"/>`;
    b+=T(10,58,"margin","s b a")+T(10,72,"of safety","s b a");
    b+=T(200,12,"He paid 40 to 50 cents for a dollar of assets","s b","middle");
    return svg(156,b); }
});

/* ---------- Traders: track-record charts, risk banner, risk-reward calculator ---------- */
V4.tr = V4.tr || {bw:0, tab:"value", i:null, rr:{w:"30", r:"5", k:"1"}, tt:{p:"52",m50:"47",m150:"41",m200:"38",m200a:"36",hi:"55",lo:"30",rs:"85"}};
const MON3=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function trSeries(rec){ if(rec._s) return rec._s; const out=[]; let v=rec.start||1000, pk=v;
  Object.keys(rec.monthly).sort().forEach(y=>rec.monthly[y].forEach((r,m)=>{ if(r===null) return; v*=1+r/100; if(v>pk) pk=v; out.push({y:+y,m,r,v,dd:(v/pk-1)*100}); }));
  return rec._s=out; }
function trStats(rec){ const S=trSeries(rec), yrs=S.length/12, fin=S[S.length-1].v, st=rec.start||1000;
  const cagr=(Math.pow(fin/st,1/yrs)-1)*100, mdd=Math.min(...S.map(x=>x.dd)), up=S.filter(x=>x.r>0).length/S.length*100;
  const A=rec.annual, ys=Object.keys(A), best=ys.reduce((a,b)=>A[b]>A[a]?b:a), worst=ys.reduce((a,b)=>A[b]<A[a]?b:a);
  return {fin, cagr, mdd, up, best, worst, A, n:S.length}; }
const fmtM=x=>"$"+Math.round(x).toLocaleString("en-US"), pct=(x,d=1)=>(x>0?"+":"")+x.toFixed(d)+"%";
function trEquitySVG(rec){ const S=trSeries(rec), W=400, H=190, L=34, R=8, Tp=14, B=26, n=S.length, tab=V4.tr.tab;
  const X=i=>L+(W-L-R)*i/(n-1);
  let b="", ys, Y;
  if(tab==="value"){ const lo=Math.log(rec.start||1000), hi=Math.log(Math.max(...S.map(x=>x.v))*1.05); Y=v=>Tp+(H-Tp-B)*(1-(Math.log(v)-lo)/(hi-lo));
    ys=[1000,2000,4000,8000,16000].filter(v=>Math.log(v)<=hi);
    ys.forEach(v=>{ b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:.5"/>`+T(L-4,Y(v)+3,"$"+(v/1000)+"k","s","end"); });
    b+=`<path d="M${X(0)},${Y(S[0].v)} ${S.map((p,i)=>`L${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ")}" fill="none" class="la" style="stroke-width:2.2"/>`; }
  else { const lo=Math.min(...S.map(x=>x.dd))*1.15; Y=d=>Tp+(H-Tp-B)*(d/lo);
    [0,-5,-10,-15].filter(d=>d>=lo).forEach(d=>{ b+=`<line x1="${L}" y1="${Y(d).toFixed(1)}" x2="${W-R}" y2="${Y(d).toFixed(1)}" class="lr" style="opacity:.5"/>`+T(L-4,Y(d)+3,d+"%","s","end"); });
    b+=`<path d="M${X(0)},${Y(0)} ${S.map((p,i)=>`L${X(i).toFixed(1)},${Y(p.dd).toFixed(1)}`).join(" ")} L${X(n-1)},${Y(0)} Z" class="ink" style="opacity:.25"/>`; }
  let lastY=null; S.forEach((p,i)=>{ if(p.m===0 && p.y%2===1 && p.y!==lastY){ lastY=p.y; b+=T(X(i),H-8,String(p.y),"s","middle"); } });
  const i=V4.tr.i==null?n-1:Math.min(V4.tr.i,n-1), p=S[i];
  b+=`<line x1="${X(i).toFixed(1)}" y1="${Tp}" x2="${X(i).toFixed(1)}" y2="${H-B}" class="ln" style="opacity:.5"/><circle cx="${X(i).toFixed(1)}" cy="${(tab==="value"?Y(p.v):Y(p.dd)).toFixed(1)}" r="4.5" class="acc"/>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${tab==="value"?"Growth of $1,000 in the fund, month by month":"How far the fund was below its previous high, month by month"}">${b}</svg>`; }
function trReadout(rec){ const S=trSeries(rec), n=S.length, i=V4.tr.i==null?n-1:Math.min(V4.tr.i,n-1), p=S[i];
  return `<div class="trread"><span><b>${MON3[p.m]} ${p.y}</b></span><span>Value <b>${fmtM(p.v)}</b></span><span>Month <b class="${p.r<0?"neg":"pos"}">${pct(p.r,2)}</b></span><span>Below peak <b>${p.dd.toFixed(1)}%</b></span></div>`; }
function trBarsSVG(rec){ const A=rec.annual, Bm=rec.bench, ys=Object.keys(Bm).sort(), W=400, H=200, L=30, R=6, Tp=12, B=28;
  const all=ys.flatMap(y=>[A[y],Bm[y]]), hi=Math.max(...all,0)*1.1, lo=Math.min(...all,0)*1.1, Y=v=>Tp+(H-Tp-B)*(hi-v)/(hi-lo), bw=(W-L-R)/ys.length;
  let b=`<line x1="${L}" y1="${Y(0).toFixed(1)}" x2="${W-R}" y2="${Y(0).toFixed(1)}" class="lr"/>`;
  [-20,0,20,40].filter(v=>v<=hi&&v>=lo).forEach(v=>{ b+=T(L-4,Y(v)+3,v+"%","s","end"); });
  ys.forEach((y,k)=>{ const x=L+k*bw; const f=A[y], s2=Bm[y];
    const rect=(xx,v,cls,st)=>`<rect x="${xx.toFixed(1)}" y="${Math.min(Y(v),Y(0)).toFixed(1)}" width="${(bw*0.36).toFixed(1)}" height="${Math.abs(Y(v)-Y(0)).toFixed(1)}" rx="2" class="${cls} pp" style="${st||""}" ${delay(k%8)}/>`;
    b+=rect(x+bw*0.1,f,"acc")+rect(x+bw*0.5,s2,"ink","opacity:.45");
    if(k%2===0) b+=T(x+bw/2,H-12,"'"+y.slice(2),"s","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Fund and S&P 500 returns, year by year">${b}</svg>`; }
function trHeat(rec){ const Mo=rec.monthly, ys=Object.keys(Mo).sort();
  const cell=r=>{ if(r===null) return `<td class="hm0"></td>`; const a=Math.min(Math.abs(r)/12,1), c=r>=0?`rgba(46,107,79,${0.12+0.48*a})`:`rgba(178,58,46,${0.12+0.48*a})`;
    return `<td style="background:${c}" title="${r}%">${r.toFixed(1)}</td>`; };
  return `<div class="tw hmw" tabindex="0" role="region" aria-label="Every month's return, slides sideways"><table class="hm"><thead><tr><th scope="col"><span class="vh">Year</span></th>${MON3.map(m=>`<th scope="col">${m[0]}</th>`).join("")}<th scope="col">Yr</th></tr></thead><tbody>${ys.map(y=>`<tr><th scope="row">'${y.slice(2)}</th>${Mo[y].map(cell).join("")}<td class="hmy">${rec.annual[y]!=null?rec.annual[y].toFixed(1):"…"}</td></tr>`).join("")}</tbody></table></div>`; }
function trCrashSVG(pts){ const W=400, H=170, L=40, R=10, Tp=16, B=30, vs=pts.map(p=>p[1]), hi=Math.max(...vs)*1.04, lo=Math.min(...vs)*0.88, Y=v=>Tp+(H-Tp-B)*(hi-v)/(hi-lo), X=i=>L+(W-L-R)*i/(pts.length-1);
  let b=""; [1800,2200,2600].forEach(v=>{ if(v<hi&&v>lo) b+=`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="lr" style="opacity:.5"/>`+T(L-4,Y(v)+3,v.toLocaleString("en-US"),"s","end"); });
  const n=pts.length, an=i=>i===0?"start":i===n-1?"end":"middle";
  b+=`<polyline points="${pts.slice(0,n-1).map((p,i)=>`${X(i)},${Y(p[1]).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.4"/>`;
  b+=`<line x1="${X(n-2)}" y1="${Y(pts[n-2][1]).toFixed(1)}" x2="${X(n-1)}" y2="${Y(pts[n-1][1]).toFixed(1)}" class="ln" style="stroke-width:2;stroke-dasharray:4 4"/>`;
  const mn=Math.min(...vs);
  pts.forEach((p,i)=>{ const y=Y(p[1]); if(p[1]===mn){ b+=`<circle cx="${X(i)}" cy="${y.toFixed(1)}" r="5" class="ink pp"/>`+T(X(i),H-14,p[0],"s","middle")+T(X(i),y+18,p[1].toLocaleString("en-US"),"s b","middle"); return; } const low=i>0&&i<n-1&&p[1]<pts[i-1][1]; b+=`<circle cx="${X(i)}" cy="${y.toFixed(1)}" r="5" class="${i===n-1?"acc":"ink"} pp"/>`+T(X(i)+(i===0?-4:i===n-1?4:0),H-14,p[0],"s",an(i))+T(X(i)+(i===0?-4:i===n-1?4:low?10:-10),low?y+4:y-10,p[1].toLocaleString("en-US"),"s b",low?"start":i===0?"start":i===n-1?"end":"end"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dow Jones index closing levels at key dates, August 1987 to August 1989"><title>The dashed line covers almost two years</title>${b}</svg>`; }
function trErasSVG(eras){ const W=400, H=128, L=10, mx=Math.max(...eras.map(e=>e[1]))*1.2, bh=30;
  let b=""; eras.forEach((e,i)=>{ const y=18+i*56, w=(W-L-120)*e[1]/mx; b+=T(L,y-4,e[0],"s b")+`<rect x="${L}" y="${y}" width="${w.toFixed(1)}" height="${bh}" rx="6" class="${i===0?"acc":"ink"} pp" style="${i===0?"":"opacity:.45"}"/>`+T(L+w+8,y+20,"about "+e[1]+"% a year","s b"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average yearly returns in two eras">${b}</svg>`; }
const fmK=v=>v>=1e6?"$"+(v/1e6).toFixed(2)+"m":"$"+Math.round(v/1000)+"k";
function trRaceSVG(rec){ const W=400,H=200,L=44,R=14,Tp=16,B=28, pts=rec.race, lab=pts.map(p=>p[0]), n=pts.length, X=i=>L+(W-L-R)*i/(n-1), mx=Math.ceil(Math.max(...pts.map(p=>p[1]))/100)*100, Y=v=>Tp+(H-Tp-B)*(1-v/mx);
  let b=""; for(let v=0; v<=mx; v+=100) b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:.5"/>`+T(L-4,Y(v)+3,(v?"+":"")+v+"%","s","end");
  const bm=rec.raceBench.map(([l,v])=>[lab.indexOf(l),v]).filter(x=>x[0]>=0);
  b+=`<polyline points="${bm.map(([i,v])=>`${X(i)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2;stroke-dasharray:4 4;opacity:.6"/>`;
  bm.forEach(([i,v])=>{ b+=`<circle cx="${X(i)}" cy="${Y(v).toFixed(1)}" r="3.5" class="ink" style="opacity:.6"/>`; });
  const [li,lv]=bm[bm.length-1]; b+=T(X(li)-6,Y(lv)-7,"S&P 500 +"+lv+"%","s","end");
  b+=`<polyline points="${pts.map((p,i)=>`${X(i)},${Y(p[1]).toFixed(1)}`).join(" ")}" fill="none" class="la" style="stroke-width:2.6"/>`;
  pts.forEach((p,i)=>{ b+=`<circle cx="${X(i)}" cy="${Y(p[1]).toFixed(1)}" r="4.5" class="acc pp"/>`+T(X(i),H-10,p[0],"s","middle"); if(i) b+=T(X(i)+(i===n-1?4:-6),Y(p[1])-9,"+"+p[1]+"%","s b a",i===n-1?"end":"end"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="His running gain through the 2021 contest, against the S&P 500">${b}</svg>`; }
function trDuelSVG(rec){ const W=400,H=190,B=30,Tp=20, mx=Math.ceil(Math.max(...rec.duel.map(d=>d[1]))/100)*100, Y=v=>Tp+(H-Tp-B)*(1-v/mx); let b=`<line x1="20" y1="${Y(0)}" x2="380" y2="${Y(0)}" class="lr"/>`;
  rec.duel.forEach(([y,a,c],k)=>{ const x=70+k*180; b+=`<rect x="${x}" y="${Y(a).toFixed(1)}" width="50" height="${(Y(0)-Y(a)).toFixed(1)}" rx="5" class="acc pp"/>`+T(x+25,Y(a)-6,"+"+a+"%","s b a","middle");
    b+=`<rect x="${x+58}" y="${Y(c).toFixed(1)}" width="50" height="${(Y(0)-Y(c)).toFixed(1)}" rx="5" class="ink pp" style="opacity:.45"/>`+T(x+83,Y(c)-6,"+"+c+"%","s b","middle")+T(x+54,H-10,y,"s b","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="His contest years against the S&P 500">${b}</svg>`; }
function trClaimSVG(rec){ const C=rec.claim, W=400,H=190,B=30,Tp=20, vals=[...Array(C.years+1)].map((_,y)=>C.start*Math.pow(1+C.rate/100,y)), lo=Math.log10(C.start/2), hi=Math.log10(vals[C.years]*1.6), Y=v=>Tp+(H-Tp-B)*(hi-Math.log10(v))/(hi-lo);
  let b=`<line x1="20" y1="${H-B}" x2="380" y2="${H-B}" class="lr"/>`; vals.forEach((v,y)=>{ const x=36+y*62; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="40" height="${(H-B-Y(v)).toFixed(1)}" rx="5" class="${y===C.years?"acc":"ink"} pp" style="${y===C.years?"":"opacity:.4"}" ${delay(y)}/>`+T(x+20,Y(v)-6,fmK(v),"s b"+(y===C.years?" a":""),"middle")+T(x+20,H-10,y?"Year "+y:"Start","s","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="What 220% a year would do to $10,000 in five years, on a scale that multiplies at each step">${b}</svg>`; }
function trContestHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>The 2021 contest, quarter by quarter</h3><figure class="dg trfig">${trRaceSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>His account</span> <span class="lg"><i class="ink" style="opacity:.45"></i>S&amp;P 500, with dividends</span></figcaption></figure><p>${esc(rec.raceNote)}</p>
  <h3>His two contest years, against the S&amp;P 500</h3><figure class="dg trfig">${trDuelSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>His contest result</span> <span class="lg"><i class="ink" style="opacity:.45"></i>S&amp;P 500, with dividends</span></figcaption></figure><p>${esc(rec.duelNote)}</p>
  <h3>What "220% a year" means</h3><figure class="dg trfig">${trClaimSVG(rec)}</figure><p class="note">${esc(rec.claimNote)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
/* ---------- Druckenmiller: reported record (kind "macro"), Black Wednesday replay ---------- */
function trCompSVG(rec){ const C=rec.comp, W=400,H=210,L=50,R=12,Tp=14,B=26, ys=C.years, n=ys.length;
  const hy=[C.start], sp=[C.start]; ys.forEach((y,i)=>{ hy.push(hy[i]*(1+C.rate/100)); sp.push(sp[i]*(1+C.sp[String(y)]/100)); });
  const lo=Math.log10(C.start*0.7), hi=Math.log10(hy[n]*1.4), X=i=>L+(W-L-R)*i/n, Y=v=>Tp+(H-Tp-B)*(hi-Math.log10(v))/(hi-lo);
  let b=""; [1e3,1e4,1e5].forEach(v=>{ b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:.5"/>`+T(L-4,Y(v)+3,fmK(v),"s","end"); });
  [0,8,16,24].forEach(i=>{ b+=T(X(i),H-8,i===24?"end 2009":String(ys[0]+i),"s",i===24?"end":"middle"); });
  b+=`<polyline points="${sp.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.2;opacity:.65"/>`;
  b+=`<polyline points="${hy.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="la" style="stroke-width:2.6;stroke-dasharray:5 4"/>`;
  b+=T(X(9),Y(hy[n])+4,"$"+Math.round(hy[n]).toLocaleString("en-US")+" at 30% a year","s b a","middle")+T(W-R,Y(sp[n])-8,"$"+Math.round(sp[n]).toLocaleString("en-US")+" in the S&P 500","s b","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="$1,000 from 1986 to 2009 at a steady 30% a year, against the S&P 500 with dividends, on a scale that multiplies by ten at each line">${b}</svg>`; }
function trGroupSVG(rec){ const W=400,H=210,Tp=18,B=30, mx=30, mn=-40, Y=v=>Tp+(H-Tp-B)*(mx-v)/(mx-mn), bw=28;
  let b=`<line x1="16" y1="${Y(0).toFixed(1)}" x2="388" y2="${Y(0).toFixed(1)}" class="lr"/>`;
  const cls=[["acc",""],["soft",""],["ink","opacity:.45"]];
  rec.bars.forEach((row,k)=>{ const x0=40+k*122; row.slice(1).forEach((v,j)=>{ const x=x0+j*(bw+4); if(v==null){ b+=T(x+bw/2,Y(0)-6,"n/a","s","middle"); return; }
      const y=Math.min(Y(v),Y(0)), h=Math.abs(Y(v)-Y(0)); b+=`<rect x="${x}" y="${y.toFixed(1)}" width="${bw}" height="${Math.max(h,1.5).toFixed(1)}" rx="4" class="${cls[j][0]} pp" style="${cls[j][1]}" ${delay(k*3+j)}/>`;
      b+=T(x+bw/2,v>=0?Y(v)-5:Y(v)+12,(v>0?"+":"")+v+"%","s b"+(j===0?" a":""),"middle"); });
    b+=T(x0+bw*1.5+4,H-8,row[0],"s b","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="2008 to 2010: his fund against the average hedge fund and the S&P 500">${b}</svg>`; }
function trNqSVG(pts){ const W=400,H=180,L=44,R=14,Tp=18,B=30, vs=pts.map(p=>p[1]), hi=5600, lo=0, Y=v=>Tp+(H-Tp-B)*(hi-v)/(hi-lo), X=i=>L+(W-L-R)*i/(pts.length-1);
  let b=""; [1000,3000,5000].forEach(v=>{ b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:.5"/>`+T(L-4,Y(v)+3,v.toLocaleString("en-US"),"s","end"); });
  b+=`<polyline points="${pts.map((p,i)=>`${X(i).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.4"/>`;
  const top=vs.indexOf(Math.max(...vs)), n=pts.length;
  pts.forEach((p,i)=>{ const y=Y(p[1]), up=i===top||(i>0&&i<n-1&&p[1]>pts[i-1][1]); b+=`<circle cx="${X(i).toFixed(1)}" cy="${y.toFixed(1)}" r="${i===top?6:4.5}" class="${i===top?"acc":"ink"} pp"/>`+T(X(i),H-10,p[0],"s"+(i===top?" b a":""),i===0?"start":i===n-1?"end":"middle")+T(X(i),up?y-10:y+17,Math.round(p[1]).toLocaleString("en-US"),"s b"+(i===top?" a":""),i===0?"start":i===n-1?"end":"middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Nasdaq Composite closing levels, January 1999 to October 2002">${b}</svg>`; }
function trRateSVG(steps, act){ const W=400,H=170,L=34,R=10,Tp=16,B=30, n=steps.length, X=i=>L+(W-L-R)*i/n, Y=v=>Tp+(H-Tp-B)*(16-v)/(16-8);
  let b=""; [10,12,15].forEach(v=>{ b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:.45"/>`+T(L-4,Y(v)+3,v+"%","s","end"); });
  let d=""; steps.forEach((s,i)=>{ d+=(i?` L${X(i).toFixed(1)},${Y(s.r).toFixed(1)}`:`M${X(0).toFixed(1)},${Y(s.r).toFixed(1)}`)+` L${X(i+1).toFixed(1)},${Y(s.r).toFixed(1)}`; });
  b+=`<path d="${d}" fill="none" class="la" style="stroke-width:2.8"/>`;
  steps.forEach((s,i)=>{ const on=act===i, cx=(X(i)+X(i+1))/2; if(act!=null&&on) b+=`<rect x="${X(i).toFixed(1)}" y="${Tp}" width="${(X(i+1)-X(i)).toFixed(1)}" height="${H-Tp-B}" class="acc" style="opacity:.12"/>`;
    b+=`<circle cx="${cx.toFixed(1)}" cy="${Y(s.r).toFixed(1)}" r="${on?6:4}" class="${on?"acc":"ink"} pp"/>`+T(cx,H-10,s.s||s.t,on?"s b a":"s","middle"); if(on||act==null) b+=T(cx,Y(s.r)-10,s.r+"%","s b"+(on?" a":""),"middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bank of England interest rate, 15 to 17 September 1992">${b}</svg>`; }
function trMacroHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>What "about 30% a year" means</h3><figure class="dg trfig">${trCompSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>A steady 30% a year (illustration)</span> <span class="lg"><i class="ink" style="opacity:.45"></i>S&amp;P 500, with dividends</span></figcaption></figure><p class="note">${esc(rec.compNote)}</p>
  <h3>His last three years, against the market</h3><figure class="dg trfig">${trGroupSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>His fund (reported)</span> <span class="lg"><i class="soft"></i>Average hedge fund</span> <span class="lg"><i class="ink" style="opacity:.45"></i>S&amp;P 500, with dividends</span></figcaption></figure><p>${esc(rec.barsNote)}</p>
  <h3>The 2000 mistake, on the Nasdaq</h3><figure class="dg trfig">${trNqSVG(rec.nasdaq)}<figcaption>Green dot: the record close of 10 March 2000, when he says he bought back in.</figcaption></figure><p>${esc(rec.nasdaqNote)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
function bwInner(B){ const n=B.steps.length, i=Math.max(0,Math.min(n-1,V4.tr.bw||0)), s=B.steps[i];
  return `<figure class="dg trfig">${trRateSVG(B.steps,i)}</figure><div class="bwstep"><div class="bwh"><b>${esc(s.t)}</b><span>${s.a?"Announced: "+s.r+"%, never applied":"Bank rate "+s.r+"%"}</span></div><p>${esc(s.h)}</p></div>
  <div class="bwnav"><button type="button" data-bw="-1" ${i===0?"disabled":""}>‹ Back</button><span>Step ${i+1} of ${n}</span><button type="button" data-bw="1" ${i===n-1?"disabled":""}>Next ›</button></div>`; }
function bwHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div id="bwBox">${bwInner(B)}</div><p class="bwwhy">${esc(B.why)}</p>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* ---------- O'Neil (kind "ibd") and Livermore (kind "fortune"): records, cup with handle, test-and-add ---------- */
V4.tr.cup = V4.tr.cup || {d:"25", h:"10", v:"50", p:"100"};
V4.tr.pyr = V4.tr.pyr || {path:"up", i:0};
const fmtD=v=>"$"+Math.round(v).toLocaleString("en-US");
function trIbdGrowth(rec){ const f=[1000], s=[1000]; rec.fund.forEach((r,i)=>{ f.push(f[i]*(1+r/100)); s.push(s[i]*(1+rec.spy[i]/100)); }); return {f,s}; }
function trIbdGrowthSVG(rec){ const G=trIbdGrowth(rec), n=G.f.length-1, W=400,H=210,L=46,R=14,Tp=16,B=26, hi=4600, X=i=>L+(W-L-R)*i/n, Y=v=>Tp+(H-Tp-B)*(hi-v)/hi;
  let b=""; [1000,2000,3000,4000].forEach(v=>{ b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===1000?.9:.45}"/>`+T(L-4,Y(v)+3,"$"+v/1000+"k","s","end"); });
  [[0,"Apr 2015"],[5,"2019"],[9,"2023"],[n,"Nov 2026"]].forEach(([i,t])=>{ b+=T(X(i),H-8,t,"s",i===0?"start":i===n?"end":"middle"); });
  b+=`<polyline points="${G.s.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.2;opacity:.65"/>`;
  b+=`<polyline points="${G.f.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="la" style="stroke-width:2.8"/>`;
  b+=`<circle cx="${X(8).toFixed(1)}" cy="${Y(G.f[8]).toFixed(1)}" r="5" class="bad pp"/>`+T(X(8)-6,Y(G.f[8])+18,"2022: −51%","s b","end");
  b+=T(W-R,Y(G.s[n])-8,fmtD(G.s[n])+" in an S&P 500 fund","s b","end")+T(W-R,Y(G.f[n])+18,fmtD(G.f[n])+" in the ETF","s b a","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="$1,000 from April 2015 to November 2026 in the IBD 50 ETF against an S&P 500 index fund">${b}</svg>`; }
function trIbdBarsSVG(rec){ const W=400,H=220,L=30,R=6,Tp=16,B=30, mx=40, mn=-55, Y=v=>Tp+(H-Tp-B)*(mx-v)/(mx-mn), ys=rec.years, n=ys.length, gw=(W-L-R)/n, bw=Math.min(15,gw/2-2);
  let b=`<line x1="${L}" y1="${Y(0).toFixed(1)}" x2="${W-R}" y2="${Y(0).toFixed(1)}" class="lr"/>`; [-50,-25,25].forEach(v=>{ b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:.35"/>`+T(L-3,Y(v)+3,v+"%","s","end"); });
  ys.forEach((y,k)=>{ const i=y-2015, a=rec.fund[i], c=rec.spy[i], x0=L+gw*k+gw/2-bw-1;
    [[a,"acc",""],[c,"ink","opacity:.45"]].forEach(([v,cl,st],j)=>{ const x=x0+j*(bw+2), yy=Math.min(Y(v),Y(0)), h=Math.abs(Y(v)-Y(0)); b+=`<rect x="${x.toFixed(1)}" y="${yy.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(h,1.5).toFixed(1)}" rx="2.5" class="${cl} pp" style="${st}" ${delay(k*2+j,.05)}/>`; });
    if(a<-40) b+=T(x0+bw/2,Y(a)+13,Math.round(a)+"%","s b","middle"); if(a>30) b+=T(x0+bw/2,Y(a)-5,"+"+Math.round(a)+"%","s b a","middle");
    b+=T(L+gw*k+gw/2,H-10,"’"+String(y).slice(2),"s","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Yearly total returns, 2016 to 2025: the IBD 50 ETF against an S&P 500 index fund">${b}</svg>`; }
function trIbdHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`, G=trIbdGrowth(rec), n=G.f.length-1;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>A real fund built on his newspaper's list</h3><figure class="dg trfig">${trIbdGrowthSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>IBD 50 ETF (FFTY)</span> <span class="lg"><i class="ink" style="opacity:.45"></i>S&amp;P 500 index fund (SPY)</span></figcaption></figure><p class="note">${esc(rec.growthNote)}</p>
  <h3>Year by year</h3><figure class="dg trfig">${trIbdBarsSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>IBD 50 ETF</span> <span class="lg"><i class="ink" style="opacity:.45"></i>S&amp;P 500 fund</span></figcaption></figure><p>${esc(rec.barsNote)}</p>
  <h3>Paper test against real money</h3><div class="tstats trtiles">${tile("13.4%","a year: AAII's paper CAN SLIM screen, 1998 to February 2026")}${tile("7.3%","a year: the S&amp;P 500 over the same period, prices only")}${tile(((Math.pow(G.f[n]/1000,1/11.6)-1)*100).toFixed(1)+"%","a year: the real IBD 50 ETF, April 2015 to November 2026")}${tile(((Math.pow(G.s[n]/1000,1/11.6)-1)*100).toFixed(1)+"%","a year: an S&amp;P 500 fund over the same period")}</div><p>${esc(rec.paperNote)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }

const sLog=v=>Math.sign(v)*Math.log10(1+Math.abs(v));
function trFortuneSVG(rec){ const W=400,H=230,L=44,R=14,Tp=22,B=30, y0=1904, y1=1937, X=y=>L+(W-L-R)*(y-y0)/(y1-y0), hi=sLog(160), lo=sLog(-4), Y=v=>Tp+(H-Tp-B)*(hi-sLog(v))/(hi-lo);
  let b=`<rect x="${L}" y="${Y(0).toFixed(1)}" width="${W-L-R}" height="${(Y(-4)-Y(0)).toFixed(1)}" class="bad" style="opacity:.08"/>`;
  [[100,"$100m"],[10,"$10m"],[1,"$1m"],[0,"broke"],[-2,"−$2m"]].forEach(([v,t])=>{ b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===0?.95:.4}"/>`+T(L-4,Y(v)+3,t,"s"+(v===0?" b":""),"end"); });
  const S=rec.swings; b+=`<polyline points="${S.map(s=>`${X(s[0]).toFixed(1)},${Y(s[2]).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2;stroke-dasharray:5 4;opacity:.7"/>`;
  const lab=v=>v<0?"−$"+Math.abs(v).toFixed(v>-2.05&&v<-1.95?0:1).replace(/\.0$/,"")+"m":"$"+v+"m";
  S.forEach((s,i)=>{ const neg=s[2]<0, x=X(s[0]), y=Y(s[2]); b+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${s[2]>=100?7:5.5}" class="${neg?"bad":"acc"} pp" ${delay(i)}/>`;
    b+=T(x,neg?y+17:y-10,lab(s[2]),"s b"+(neg?"":" a"),i===0?"start":"middle"); b+=T(x,neg?y+29:y-22,s[0]+" "+s[1],"s",i===0?"start":i===S.length-1?"end":"middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="His reported fortunes and debts at turning points, 1907 to 1934, on a squeezed scale">${b}</svg>`; }
function trDowDropSVG(rows,top){ const W=400,H=180,Tp=20,B=34, mx=top||400, Y=v=>Tp+(H-Tp-B)*(1-v/mx); let b=`<line x1="16" y1="${Y(0)}" x2="388" y2="${Y(0)}" class="lr"/>`;
  rows.forEach((r,k)=>{ const x0=(rows.length===1?146:60)+k*170; [[r[1],"ink","opacity:.35","peak"],[r[2],"bad","","low"]].forEach(([v,cl,st,t],j)=>{ const x=x0+j*60; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="48" height="${(Y(0)-Y(v)).toFixed(1)}" rx="5" class="${cl} pp" style="${st}" ${delay(k*2+j)}/>`+T(x+24,Y(v)-6,v.toLocaleString("en-US"),"s b","middle"); });
    b+=T(x0+54,H-18,r[0],"s b","middle")+T(x0+54,H-4,"−"+r[3]+"%","s b a","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dow Jones Industrial Average peaks and lows in the two crashes he bet on">${b}</svg>`; }
function trFortuneHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>Four fortunes won and lost</h3><figure class="dg trfig">${trFortuneSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>Fortune or gain, as reported</span> <span class="lg"><i style="background:var(--due)"></i>Debt in bankruptcy</span></figcaption></figure><p class="note">${esc(rec.swingsNote)}</p>
  <h3>The two crashes he bet on</h3><figure class="dg trfig">${trDowDropSVG(rec.dow)}</figure><p>${esc(rec.dowNote)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }

/* cup with handle builder */
function cupVals(){ const C=V4.tr.cup, cl=(v,a,b,d)=>{ const n=gtNum(v); return n===null?d:Math.max(a,Math.min(b,n)); }; return {d:cl(C.d,3,70,25), h:cl(C.h,1,30,10), v:cl(C.v,0,300,50), p:cl(C.p,1,1e7,100)}; }
function cupSVG(c){ const W=400,H=220, top=100, lip=99, bot=top*(1-c.d/100), hlo=lip*(1-c.h/100), lo=Math.min(bot,hlo,72)-6, hi=134, Y=v=>14+(150-14)*(hi-v)/(hi-lo);
  const k=(bot-top)/0.75, kr=(bot-lip)/0.75;
  let d=`M14,${Y(72).toFixed(1)} C40,${Y(80).toFixed(1)} 60,${Y(96).toFixed(1)} 92,${Y(top).toFixed(1)} C124,${Y(top+k).toFixed(1)} 236,${Y(lip+kr).toFixed(1)} 268,${Y(lip).toFixed(1)}`;
  d+=` C284,${Y(lip).toFixed(1)} 292,${Y(hlo).toFixed(1)} 304,${Y(hlo).toFixed(1)} C316,${Y(hlo).toFixed(1)} 322,${Y(lip-1).toFixed(1)} 334,${Y(top+0.1).toFixed(1)} L386,${Y(top*1.18).toFixed(1)}`;
  let b=`<rect x="14" y="${Y(top*1.25).toFixed(1)}" width="372" height="${(Y(top*1.20)-Y(top*1.25)).toFixed(1)}" class="acc" style="opacity:.12"/>`+T(18,Y(top*1.25)-4,"take many profits: +20% to +25%","s a");
  b+=`<rect x="338" y="${Y(top*0.93).toFixed(1)}" width="48" height="${Math.max(3,Y(top*0.92)-Y(top*0.93)).toFixed(1)}" class="bad" style="opacity:.75"/>`;
  b+=`<line x1="14" y1="${Y(top).toFixed(1)}" x2="386" y2="${Y(top).toFixed(1)}" class="la" style="stroke-dasharray:4 3;stroke-width:1.4"/>`+T(14,Y(top)-5,"buy point","s b a");
  b+=`<path d="${d}" fill="none" class="ln" style="stroke-width:2.8"/>`;
  b+=`<line x1="180" y1="${Y(top).toFixed(1)}" x2="180" y2="${Y(bot).toFixed(1)}" class="ln" style="stroke-dasharray:2 3;opacity:.6"/>`+T(180,Y(bot)+16,"cup "+c.d+"% deep","s b","middle");
  b+=T(304,Y(hlo)+15,"handle "+c.h+"%","s b","middle");
  const vb=[10,12,9,11,8,7,9,10,8,6,7,6,5,5]; vb.forEach((v,i)=>{ b+=`<rect x="${20+i*20}" y="${(208-v*1.6).toFixed(1)}" width="12" height="${(v*1.6).toFixed(1)}" class="ink" style="opacity:.25"/>`; });
  const bv=8.5*(1+c.v/100); b+=`<rect x="340" y="${(208-Math.min(bv,24)*1.6).toFixed(1)}" width="14" height="${(Math.min(bv,24)*1.6).toFixed(1)}" class="acc pp"/>`+`<line x1="14" y1="${(208-8.5*1.6).toFixed(1)}" x2="386" y2="${(208-8.5*1.6).toFixed(1)}" class="lr" style="stroke-dasharray:3 3"/>`+T(386,170,"volume","s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="A cup with handle drawn from your settings, with the buy point, sell line and profit zone">${b}</svg>`; }
function cupOut(){ const c=cupVals(), bp=c.p+0.10, f=v=>"$"+v.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const ck=[[c.d>=12&&c.d<=33,`Cup depth ${c.d}%: ${c.d<12?"too shallow":c.d>33?"deeper than 33%; only deep bear markets allow 40% to 50%":"inside 12% to 33%"}`],
            [c.h<=12,`Handle depth ${c.h}%: ${c.h<=12?(c.h<8?"tight; fine":"inside the normal 8% to 12%"):"deeper than 12%"}`],
            [c.h<c.d/2,`Handle ${c.h<c.d/2?"sits in the upper half of the cup":"dips into the lower half of the cup: a warning sign"}`],
            [c.v>=40,`Breakout volume ${c.v}% above average: ${c.v>=40?"strong enough (40% or more)":"too light; he wanted 40% to 50% or more"}`]];
  const ok=ck.filter(x=>x[0]).length;
  return `<figure class="dg trfig">${cupSVG(c)}<figcaption><span class="lg"><i class="acc" style="opacity:.3"></i>Profit zone, +20% to +25%</span> <span class="lg"><i style="background:var(--due)"></i>Sell line, 7% to 8% below the buy point</span></figcaption></figure><ul class="ttl">${ck.map(([g,t])=>`<li class="${g?"ok":"no"}"><span>${g?"✓":"✗"}</span>${esc(t)}</li>`).join("")}</ul>
  <p class="verdict">${ok===4?"Passes all four checks. He would still want strong earnings and a rising market.":ok>=3?"Close, but one check fails. He would wait for a cleaner base.":"Fails too many checks. Not his kind of base."}</p>
  <div class="tstats trtiles">${[["Buy point",f(bp),"handle high + 10 cents"],["Buy up to",f(bp*1.05),"5% above the buy point"],["Sell if it falls to",f(bp*0.92)+" – "+f(bp*0.93),"7% to 8% below"],["Profit zone",f(bp*1.2)+" – "+f(bp*1.25),"+20% to +25%"]].map(([a,v,l])=>`<div class="stat"><b>${v}</b><span>${a}: ${l}</span></div>`).join("")}</div>`; }
function cupHTML(p,B){ const C=V4.tr.cup, rng=(k,l,mn,mx)=>`<div class="qcrow"><label for="cup-${k}">${l}: <b id="cupv-${k}">${esc(C[k])}%</b></label><input id="cup-${k}" type="range" min="${mn}" max="${mx}" step="1" value="${esc(C[k])}"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div class="qctool">${rng("d","Cup depth",5,60)}${rng("h","Handle depth",2,25)}${rng("v","Breakout volume above average",0,150)}<div class="qcrow"><label for="cup-p">Handle's high price ($)</label><input id="cup-p" type="number" inputmode="decimal" step="any" value="${esc(C.p)}"></div></div><div id="cupOut">${cupOut()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }

/* test-and-add against averaging down */
const PYR={up:{t:"Price rises",px:[100,104,108,112,118,125]}, down:{t:"Price falls",px:[100,96,92,88,84,80]}, turn:{t:"Up, then down",px:[100,105,110,104,97,90]}};
function pyrRun(px){ const L={sh:0,cost:0,last:0,out:null,log:[]}, A={sh:0,cost:0,log:[]};
  px.forEach((p,i)=>{ if(L.out===null){ if(i===0||(p>L.last&&L.sh<100)){ L.sh+=20; L.cost+=20*p; L.last=p; L.log.push("buys 20"); } else if(p<=L.last*0.92){ L.out={i,p,pl:L.sh*p-L.cost}; L.log.push("sells all"); } else L.log.push("holds"); } else L.log.push("out");
    A.sh+=20; A.cost+=20*p; A.log.push("buys 20"); });
  return {L,A}; }
function pyrInner(){ const st=V4.tr.pyr, P=PYR[st.path]||PYR.up, px=P.px, n=px.length, i=Math.max(0,Math.min(n-1,st.i)), R=pyrRun(px.slice(0,i+1)), p=px[i];
  const lp=R.L.out?R.L.out.pl:R.L.sh*p-R.L.cost, ap=R.A.sh*p-R.A.cost, fi=v=>(v<0?"−":"+")+"$"+Math.abs(Math.round(v)).toLocaleString("en-US"), avg=(c,s)=>s?"$"+(c/s).toFixed(2):"–";
  const W=400,H=150,L=34,Rr=12,Tp=14,B=24, mn=Math.min(...px)-4, mx=Math.max(...px)+4, X=k=>L+(W-L-Rr)*k/(n-1), Y=v=>Tp+(H-Tp-B)*(mx-v)/(mx-mn);
  let b=`<polyline points="${px.map((v,k)=>`${X(k).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:1.6;opacity:.3"/><polyline points="${px.slice(0,i+1).map((v,k)=>`${X(k).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.6"/>`;
  if(R.L.out){ const o=R.L.out; b+=`<circle cx="${X(o.i).toFixed(1)}" cy="${Y(o.p).toFixed(1)}" r="9" class="bad" style="opacity:.35"/>`+T(X(o.i),Y(o.p)+20,"he sells","s b","middle"); }
  px.slice(0,i+1).forEach((v,k)=>{ b+=`<circle cx="${X(k).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="${k===i?6:4}" class="${k===i?"acc":"ink"}"/>`+T(X(k),H-8,"Day "+(k+1),"s"+(k===i?" b a":""),"middle")+T(X(k),Y(v)-9,"$"+v,"s"+(k===i?" b":""),"middle"); });
  const card=(name,s,c,pl,log,out)=>`<div class="stat"><b>${fi(pl)}</b><span>${name}: ${out?"sold everything at $"+out.p+" on day "+(out.i+1):s+" shares, average "+avg(c,s)}. Today ${log[log.length-1]}.</span></div>`;
  return `<div class="seg" role="group" aria-label="Price path">${Object.entries(PYR).map(([k,v])=>`<button type="button" data-pyrpath="${k}" class="${k===st.path?"on":""}" aria-pressed="${k===st.path}">${v.t}</button>`).join("")}</div>
  <figure class="dg trfig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(P.t)}: share price over six days">${b}</svg></figure>
  <div class="tstats trtiles">${card("His way",R.L.sh,R.L.cost,lp,R.L.log,R.L.out)}${card("Averaging down",R.A.sh,R.A.cost,ap,R.A.log,null)}</div>
  <div class="bwnav"><button type="button" data-pyr="-1" ${i===0?"disabled":""}>‹ Back</button><span>Day ${i+1} of ${n}</span><button type="button" data-pyr="1" ${i===n-1?"disabled":""}>Next day ›</button></div>
  ${i===n-1?`<p class="verdict">${st.path==="up"?"On the way up both do well: each keeps buying as the price rises.":st.path==="down"?"On the way down his rule caps the loss early; averaging down piles up shares and losses.":"When a rise turns, his rule gets him out with a small loss; averaging down keeps buying into the fall."}</p>`:""}`; }
function pyrHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div id="pyrBox">${pyrInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }

/* theme diagrams */
Object.assign(DIAG,{
  cwh(){ let d="M14,118 C40,110 60,70 92,30 C130,30 140,118 180,118 C220,118 236,34 268,34 C282,34 290,52 304,52 C316,52 322,36 334,30 L386,6";
    let b=`<line x1="14" y1="30" x2="386" y2="30" class="la" style="stroke-dasharray:4 3;stroke-width:1.3"/><path d="${d}" fill="none" class="ln fd" style="stroke-width:2.8"/>`;
    b+=T(14,134,"rise of 30%+","s")+`<line x1="180" y1="32" x2="180" y2="116" class="ln" style="stroke-dasharray:2 3;opacity:.6"/>`+T(180,134,"cup 12–33% deep, a U","s b","middle");
    b+=T(304,72,"handle 8–12%","s b","middle")+`<circle cx="336" cy="30" r="6" class="acc pp"/>`+T(346,50,"buy point","s b a");
    [9,11,8,10,7,8,6,7,5,6,4,5].forEach((v,i)=>{ b+=`<rect x="${20+i*24}" y="${176-v*1.8}" width="12" height="${v*1.8}" class="ink" style="opacity:.25"/>`; }); b+=`<rect x="330" y="${176-20*1.8}" width="14" height="${20*1.8}" class="acc pp"/>`+T(337,134,"heavy volume","s b a","middle");
    return svg(180,b); },
  canslim(){ const L=[["C","Current","profits"],["A","Annual","profits"],["N","New","high"],["S","Supply","demand"],["L","Leader","in group"],["I","Funds","buying"],["M","Market","trend"]];
    let b=""; L.forEach(([l,a,c],i)=>{ const x=6+i*56; b+=`<rect x="${x}" y="10" width="50" height="50" rx="10" class="${i===6?"acc":"soft"} pp" ${delay(i,.08)}/>`+T(x+25,45,l,"dsp b"+(i===6?" w":""),"middle")+T(x+25,80,a,"s b","middle")+T(x+25,95,c,"s","middle"); });
    b+=T(200,124,"M decides when: most shares follow the market","s b a","middle"); return svg(132,b); },
  sell(){ const Y=v=>12+(130-12)*(130-v)/(130-88); let b=`<rect x="70" y="${Y(125)}" width="220" height="${Y(120)-Y(125)}" rx="6" class="acc pp" style="opacity:.25"/>`+T(298,Y(122.5)+4,"take profits","s b a");
    b+=`<rect x="70" y="${Y(93)}" width="220" height="${Y(92)-Y(93)}" rx="3" class="bad pp"/>`+T(298,Y(92.5)+4,"sell, no exceptions","s b");
    b+=`<line x1="70" y1="${Y(100)}" x2="290" y2="${Y(100)}" class="ln" style="stroke-width:2"/>`+T(298,Y(100)+4,"you buy","s b");
    b+=`<path d="M80,${Y(100)} C130,${Y(104)} 160,${Y(112)} 200,${Y(116)} S260,${Y(124)} 284,${Y(126)}" fill="none" class="la fd" style="stroke-width:2.4"/><path d="M80,${Y(100)} C110,${Y(98)} 140,${Y(95)} 180,${Y(92.3)}" fill="none" class="ln fd" style="stroke-width:2;stroke-dasharray:4 3;opacity:.7"/>`;
    b+=T(6,Y(100)+4,"$100","s b")+T(6,Y(122.5)+4,"$120–125","s")+T(6,Y(92.5)+4,"$92–93","s"); return svg(140,b); },
  dow07(){ return trDowDropSVG([["1906 to 1907",102.9,53.08,"48"]],120); },
  dow29(){ const pts=[["3 Sep '29",381.17],["8 Jul '32",41.22],["23 Nov '54",381.17]], W=400,H=170,L=40,R=40,Tp=18,B=30, Y=v=>Tp+(H-Tp-B)*(420-v)/420, X=i=>L+(W-L-R)*i/2;
    let b=""; [100,200,300].forEach(v=>{ b+=`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="lr" style="opacity:.45"/>`+T(L-4,Y(v)+3,String(v),"s","end"); });
    b+=`<polyline points="${pts.map((p,i)=>`${X(i)},${Y(p[1]).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.4"/>`;
    pts.forEach((p,i)=>{ b+=`<circle cx="${X(i)}" cy="${Y(p[1]).toFixed(1)}" r="${i===1?6:5}" class="${i===1?"bad":"ink"} pp"/>`+T(X(i),H-10,p[0],"s","middle")+T(X(i),i===1?Y(p[1])+18:Y(p[1])-10,p[1].toLocaleString("en-US"),"s b","middle"); });
    b+=T(100,112,"−89%","dsp b a","end")+T(300,122,"25 years to recover","s","middle"); return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">${b}</svg>`; },
  pivot(){ let b=`<line x1="14" y1="54" x2="300" y2="54" class="la" style="stroke-dasharray:5 4"/>`+T(18,46,"pivotal point: it stalled here three times","s b a");
    b+=`<path d="M14,120 L60,58 L90,92 L130,57 L165,96 L210,56 L245,88 L285,62 L320,40 L386,10" fill="none" class="ln fd" style="stroke-width:2.6"/>`;
    [[60,58],[130,57],[210,56]].forEach(([x,y],i)=>{ b+=`<circle cx="${x}" cy="${y}" r="4" class="ink pp" ${delay(i)}/>`; }); b+=`<circle cx="312" cy="45" r="7" class="acc pp" ${delay(4)}/>`+T(386,80,"breaks through: act","s b a","end");
    b+=T(14,140,"Below the line he waited; above it, the trend points up","s"); return svg(148,b); },
  pyr(){ let b=T(100,14,"His way: add as it rises","s b a","middle")+T(300,14,"Averaging down: add as it falls","s b","middle");
    [0,1,2,3,4].forEach(i=>{ b+=`<rect x="${40+i*24}" y="${120-i*18-16}" width="20" height="16" rx="3" class="acc pp" ${delay(i)}/>`; });
    b+=`<path d="M30,122 L60,110 L84,92 L108,74 L132,56 L156,38" fill="none" class="la" style="stroke-width:2"/>`;
    [0,1,2,3,4].forEach(i=>{ b+=`<rect x="${240+i*24}" y="${40+i*18}" width="20" height="16" rx="3" class="bad pp" ${delay(i)}/>`; });
    b+=`<path d="M230,38 L264,50 L288,68 L312,86 L336,104 L360,122" fill="none" class="ln" style="stroke-width:2"/>`+`<line x1="200" y1="24" x2="200" y2="134" class="lr"/>`;
    b+=T(100,148,"wrong? the loss stays small","s","middle")+T(300,148,"wrong? the loss keeps growing","s","middle"); return svg(154,b); }
});

/* ---------- Ed Seykota and William Eckhardt: claim and CTA records, EMA, bet-size, growth and over-fit tools (added 28 Nov 2026) ---------- */
V4.tr = V4.tr || {}; V4.tr.ema = V4.tr.ema||{f:8,s:30}; V4.tr.bet = V4.tr.bet||{r:2}; V4.tr.cg = V4.tr.cg||{i:33}; V4.tr.fit = V4.tr.fit||{k:3};
const seMoney=v=>v>=1e6?"$"+(v/1e6).toFixed(v>=1e7?0:1).replace(/\.0$/,"")+"m":v>=1e3?"$"+Math.round(v/1e3).toLocaleString("en-US")+"k":"$"+Math.round(v);
function seClaimSVG(rec){ const W=400,H=220,L=50,R=12,Tp=18,B=28, X=y=>L+(W-L-R)*(y-rec.start)/(rec.end-rec.start), lo=1e3, hi=1e8, Y=v=>Tp+(H-Tp-B)*(Math.log10(hi)-Math.log10(v))/(Math.log10(hi)-Math.log10(lo));
  let b=[[1e3,"$1k"],[1e4,"$10k"],[1e5,"$100k"],[1e6,"$1m"],[1e7,"$10m"],[1e8,"$100m"]].map(([v,t])=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:.4"/>`+T(L-4,Y(v)+3,t,"s","end")).join("");
  const n=40, g=Math.pow(rec.endVal/rec.startVal,1/(rec.end-rec.start)), pts=[], sc=[];
  for(let i=0;i<=n;i++){ const y=rec.start+(rec.end-rec.start)*i/n; pts.push(`${X(y).toFixed(1)},${Y(rec.startVal*Math.pow(g,y-rec.start)).toFixed(1)}`); sc.push(`${X(y).toFixed(1)},${Y(rec.startVal*Math.pow(1+rec.scaleRate/100,y-rec.start)).toFixed(1)}`); }
  b+=`<polyline points="${sc.join(" ")}" fill="none" class="ln" style="stroke-width:2;opacity:.45"/><polyline points="${pts.join(" ")}" fill="none" class="la" style="stroke-width:2.8;stroke-dasharray:7 4"/>`;
  const e10=rec.startVal*Math.pow(1+rec.scaleRate/100,rec.end-rec.start);
  b+=`<circle cx="${X(rec.start)}" cy="${Y(rec.startVal).toFixed(1)}" r="5" class="acc"/><circle cx="${X(rec.end).toFixed(1)}" cy="${Y(rec.endVal).toFixed(1)}" r="6" class="acc pp"/>`+T(X(rec.start)+8,Y(rec.startVal)+16,"$5,000 in 1972","s b")+T(X(rec.end)-4,Y(rec.endVal)-10,"$12.5m+ by mid-1988","s b a","end")+T(X(rec.end)-4,Y(e10)+16,"10% a year: "+seMoney(e10),"s","end");
  b+=T(L,H-8,"1972","s")+T(W-R,H-8,"1988","s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="His reported model account against 10% a year, on a scale that multiplies by ten at each line">${b}</svg>`; }
function seClaimHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>What the reported gain implies</h3><figure class="dg trfig">${seClaimSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>${esc(rec.claimLabel)}</span> <span class="lg"><i class="ink" style="opacity:.45"></i>${rec.scaleRate}% a year, for scale</span></figcaption></figure><p class="note">${esc(rec.note)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
function seCtaSVG(rec){ const W=400,H=210,L=34,R=8,Tp=16,B=26, n=rec.years.length, bw=(W-L-R)/n, mx=60, mn=-20, Y=v=>Tp+(H-Tp-B)*(mx-v)/(mx-mn);
  let b=[-20,0,20,40,60].map(v=>`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="lr" style="opacity:${v===0?.95:.35}"/>`+T(L-4,Y(v)+3,(v>0?"+":"")+v+"%","s","end")).join("");
  rec.years.forEach((y,i)=>{ const v=rec.rets[i], x=L+i*bw+bw*.12, w=bw*.76, part=rec.partial[String(y)];
    b+=`<rect x="${x.toFixed(1)}" y="${Y(Math.max(v,0)).toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(1,Math.abs(Y(v)-Y(0))).toFixed(1)}" class="${v<0?"bad":"acc"} pp" style="${part?"opacity:.4;":""}animation-delay:${(i*.02).toFixed(2)}s"><title>${y}: ${v>0?"+":""}${v}%${part?" ("+part+")":""}</title></rect>`;
    if(y%5===0) b+=T(x+w/2,H-8,String(y),"s","middle"); });
  const best=rec.rets.indexOf(Math.max(...rec.rets)), worst=rec.rets.indexOf(Math.min(...rec.rets));
  [[best,"+"+rec.rets[best]+"%"],[worst,rec.rets[worst]+"%"]].forEach(([i,t])=>{ const x=L+i*bw+bw/2, v=rec.rets[i]; b+=T(x,v>0?Y(v)-5:Y(v)+12,t.replace("-","−"),"s b","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Yearly returns of his fund's Standard Program, 1991 to 2024, after fees">${b}</svg>`; }
function seCtaHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>Every year since 1991, after fees</h3><figure class="dg trfig">${seCtaSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>Gain</span> <span class="lg"><i style="background:var(--due)"></i>Loss</span> <span class="lg"><i class="acc" style="opacity:.4"></i>Part year</span></figcaption></figure>
  <h3>Three periods, three very different decades</h3><div class="tstats trtiles">${rec.eras.map(([a,v])=>tile(v+"%","a year, "+esc(a)+" (our arithmetic)")).join("")}</div><p class="note">${esc(rec.note)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
/* EMA crossover tool on an invented path */
const SE_PX=(()=>{ let s=7, rnd=()=>{ s=(s*1103515245+12345)%2147483648; return s/2147483648-0.5; }, p=100, out=[];
  for(let t=0;t<180;t++){ const drift=t<40?0:t<90?0.8:t<130?0:-0.8, noise=t<40||(t>=90&&t<130)?3.6:1.4; p=Math.max(60,p+drift+rnd()*noise*2); if(t<40) p+=(100-p)*0.15; if(t>=90&&t<130) p+=(135-p)*0.12; out.push(+p.toFixed(2)); } return out; })();
function seEma(n){ const a=2/(n+1); let e=SE_PX[0]; return SE_PX.map(v=>(e=e+a*(v-e))); }
function seEmaRun(){ const st=V4.tr.ema, f=Math.max(2,Math.min(40,+st.f||10)), s=Math.max(f+2,Math.min(100,+st.s||40)), F=seEma(f), S=seEma(s), P=SE_PX, st0=s; let pos=0, pnl=0, trades=[], cur=null;
  for(let t=st0;t<P.length;t++){ if(pos) pnl+=pos*(P[t]-P[t-1]); const np=F[t]>S[t]?1:-1; if(np!==pos){ if(cur){ cur.exit=P[t]; cur.res=cur.dir*(cur.exit-cur.entry); trades.push(cur); } cur={dir:np,entry:P[t],t}; pos=np; } }
  if(cur){ cur.exit=P[P.length-1]; cur.res=cur.dir*(cur.exit-cur.entry); trades.push(cur); }
  return {f,s,F,S,pnl,trades,whip:trades.filter(x=>x.res<0).length,hold:P[P.length-1]-P[st0]}; }
function seEmaSVG(R){ const W=400,H=190,L=34,Rr=8,Tp=10,B=20, n=SE_PX.length, X=t=>L+(W-L-Rr)*t/(n-1), mn=Math.min(...SE_PX)-3, mx=Math.max(...SE_PX)+3, Y=v=>Tp+(H-Tp-B)*(mx-v)/(mx-mn);
  let b=""; R.trades.forEach(tr=>{ const x0=X(tr.t), x1=X(Math.min(n-1,(R.trades[R.trades.indexOf(tr)+1]||{t:n-1}).t)); b+=`<rect x="${x0.toFixed(1)}" y="${Tp}" width="${Math.max(0.5,x1-x0).toFixed(1)}" height="${H-Tp-B}" class="${tr.dir>0?"acc":"bad"}" style="opacity:.08"/>`; });
  [100,120,140].forEach(v=>{ if(v>mn&&v<mx) b+=`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-Rr}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:.35"/>`+T(L-4,Y(v)+3,"$"+v,"s","end"); });
  const pl=a=>a.map((v,t)=>`${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
  b+=`<polyline points="${pl(SE_PX)}" fill="none" class="ln" style="stroke-width:1.4;opacity:.55"/><polyline points="${pl(R.F)}" fill="none" class="la" style="stroke-width:2"/><polyline points="${pl(R.S)}" fill="none" class="ln" style="stroke-width:2;stroke-dasharray:5 3"/>`;
  b+=T(L,H-5,"day 1","s")+T(W-Rr,H-5,"day "+n,"s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Invented price path with a fast and a slow moving average; shading shows long or short">${b}</svg>`; }
function seEmaInner(){ const R=seEmaRun(), f=v=>(v>=0?"+":"−")+"$"+Math.abs(v).toFixed(1);
  return `<figure class="dg trfig">${seEmaSVG(R)}<figcaption><span class="lg"><i class="acc"></i>Fast average (${R.f} days)</span> <span class="lg"><i class="ink" style="opacity:.6"></i>Slow average (${R.s} days)</span> <span class="lg"><i class="acc" style="opacity:.25"></i>Long</span> <span class="lg"><i style="background:var(--due);opacity:.4"></i>Short</span></figcaption></figure>
  <div class="tstats trtiles"><div class="stat"><b>${R.trades.length}</b><span>trades</span></div><div class="stat"><b>${R.whip}</b><span>whipsaws: trades that lost</span></div><div class="stat"><b>${f(R.pnl)}</b><span>per share, from the first signal</span></div><div class="stat"><b>${f(R.hold)}</b><span>buy and hold over the same days</span></div></div>
  <p class="verdict">${R.pnl>R.hold?"The system beat buy and hold here, mostly by being short in the fall.":"Here buy and hold did better: whipsaws in the sideways stretches cost more than the trends paid."} Try a faster pair for more trades, a slower one for fewer.</p>`; }
function emaHTML(p,B){ const st=V4.tr.ema; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="ema-f">Fast average: <b id="emav-f">${st.f}</b> days</label><input id="ema-f" type="range" min="3" max="30" step="1" value="${st.f}"></div>
  <div class="qcrow"><label for="ema-s">Slow average: <b id="emav-s">${st.s}</b> days</label><input id="ema-s" type="range" min="10" max="90" step="1" value="${st.s}"></div>
  <div id="emaBox">${seEmaInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* bet size tool: 40 trades, 16 wins at +2R, 24 losses at -1R, a run of 7 losses early */
const SE_SEQ="WLLLLLLLWWLWLLWLWWLLWLWLLWWLLWLWLLWWLWLL".split("");
function seBetRun(r){ const f=r/100; let e=100, pk=100, dd=0; const eq=[100]; SE_SEQ.forEach(c=>{ e*= c==="W"?1+2*f:1-f; eq.push(e); pk=Math.max(pk,e); dd=Math.min(dd,e/pk-1); }); return {eq,final:e,dd}; }
function seBetSVG(r){ const W=400,H=170,L=40,R=8,Tp=12,B=20, A=seBetRun(r), S=seBetRun(2), n=SE_SEQ.length, all=[...A.eq,...S.eq], lo=Math.max(1,Math.min(...all)*0.8), hi=Math.max(...all)*1.2, X=i=>L+(W-L-R)*i/n, Y=v=>Tp+(H-Tp-B)*(Math.log10(hi)-Math.log10(v))/(Math.log10(hi)-Math.log10(lo));
  let b=[1,10,100,1000].filter(v=>v>=lo&&v<=hi).map(v=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===100?.9:.35}"/>`+T(L-4,Y(v)+3,"$"+v,"s","end")).join("");
  const pl=a=>a.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
  if(r!==2) b+=`<polyline points="${pl(S.eq)}" fill="none" class="ln" style="stroke-width:1.6;opacity:.4"/>`;
  b+=`<polyline points="${pl(A.eq)}" fill="none" class="la" style="fill:none;stroke-width:2.6;${A.final<100?"stroke:var(--due)":""}"/>`+T(L,H-5,"trade 1","s")+T(W-R,H-5,"trade "+n,"s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Account value over 40 trades risking ${r}% per trade${r!==2?", with 2% for comparison":""}">${b}</svg>`; }
function seBetInner(){ const r=Math.max(1,Math.min(50,+V4.tr.bet.r||2)), A=seBetRun(r), pc=v=>(v>=0?"+":"−")+Math.abs(v).toFixed(0)+"%";
  const verdict = A.final<100 ? "A winning system, and you still lost money: the bets were too big for the losing runs." : A.dd<-0.5 ? "It ends up, but a fall that deep makes most people quit or get a margin call long before the end." : r<=3 ? "Small bets: slower, but the losing run barely hurts, so you can keep following the rules." : "Bigger bets grew faster here, but look at the fall during the losing run.";
  return `<figure class="dg trfig">${seBetSVG(r)}<figcaption><span class="lg"><i class="acc"${A.final<100?' style="background:var(--due)"':""}></i>Risking ${r}% a trade</span>${r!==2?` <span class="lg"><i class="ink" style="opacity:.4"></i>Risking 2% a trade</span>`:""}</figcaption></figure>
  <div class="tstats trtiles"><div class="stat"><b>$${Math.round(A.final)}</b><span>from $100 after 40 trades (${pc(A.final-100)})</span></div><div class="stat"><b>${pc(A.dd*100)}</b><span>deepest fall from a peak</span></div></div><p class="verdict">${verdict}</p>`; }
function betsizeHTML(p,B){ const r=V4.tr.bet.r; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="bet-r">Risk per trade: <b id="betv">${r}%</b> of the account</label><input id="bet-r" type="range" min="1" max="50" step="1" value="${r}"></div>
  <div id="betBox">${seBetInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* Eckhardt: grow $1,000 through the real yearly returns */
function seCgData(rec){ let v=1000, pk=1000; return rec.years.map((y,i)=>{ v*=1+rec.rets[i]/100; pk=Math.max(pk,v); return {y,r:rec.rets[i],v,off:v/pk-1}; }); }
function seCgInner(p){ const rec=p.rec, D=seCgData(rec), i=Math.max(0,Math.min(D.length-1,+V4.tr.cg.i)), d=D[i], part=rec.partial[String(d.y)];
  const W=400,H=180,L=46,R=10,Tp=14,B=22, n=D.length, X=k=>L+(W-L-R)*k/(n-1), hi=Math.max(...D.map(x=>x.v))*1.08, Y=v=>Tp+(H-Tp-B)*(1-v/hi);
  let b=[0,10000,20000,30000].filter(v=>v<=hi).map(v=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v?.35:.9}"/>`+T(L-4,Y(v)+3,v?"$"+v/1000+"k":"$0","s","end")).join("");
  b+=`<polyline points="${D.map((x,k)=>`${X(k).toFixed(1)},${Y(x.v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:1.4;opacity:.2"/><polyline points="${D.slice(0,i+1).map((x,k)=>`${X(k).toFixed(1)},${Y(x.v).toFixed(1)}`).join(" ")}" fill="none" class="la" style="stroke-width:2.6"/><circle cx="${X(i).toFixed(1)}" cy="${Y(d.v).toFixed(1)}" r="5" class="acc"/>`;
  b+=T(X(0),H-6,String(D[0].y),"s")+T(X(n-1),H-6,String(D[n-1].y),"s","end");
  return `<figure class="dg trfig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Growth of $1,000 in his fund to the end of ${d.y}">${b}</svg></figure>
  <div class="tstats trtiles"><div class="stat"><b>$${Math.round(d.v).toLocaleString("en-US")}</b><span>from $1,000 in August 1991</span></div><div class="stat"><b>${d.r>0?"+":"−"}${Math.abs(d.r).toFixed(2)}%</b><span>that year${part?", part year":""}</span></div><div class="stat"><b>${d.off<-0.0005?"−"+Math.abs(d.off*100).toFixed(1)+"%":"At a high"}</b><span>against the best earlier year-end</span></div></div>
  <p class="small">Year-end figures only: falls within a year, such as the 27.1% deepest drawdown, can be larger.</p>`; }
function seCgLabel(p){ const rec=p.rec, n=rec.years.length, i=Math.max(0,Math.min(n-1,+V4.tr.cg.i)), y=rec.years[i], part=rec.partial[String(y)]; return `End of ${y}${part?" ("+part+")":""}`; }
function ctagrowHTML(p,B){ const n=p.rec.years.length, i=Math.max(0,Math.min(n-1,+V4.tr.cg.i)); return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="cg-i"><b id="cgv">${esc(seCgLabel(p))}</b></label><input id="cg-i" type="range" min="0" max="${n-1}" step="1" value="${i}"></div>
  <div id="cgBox">${seCgInner(p)}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* Eckhardt: over-fitting illustration */
const SE_FIT={past:[5,9,12,14,16,17.5,19,20,21,22], fut:[4,7,8,7,5,2,-1,-4,-6,-9]};
function seFitSVG(k){ const W=400,H=180,L=40,R=10,Tp=14,B=26, n=10, X=i=>L+(W-L-R)*i/(n-1), Y=v=>Tp+(H-Tp-B)*(25-v)/35;
  let b=[-10,0,10,20].map(v=>`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="lr" style="opacity:${v?.35:.9}"/>`+T(L-4,Y(v)+3,(v>0?"+":"")+v+"%","s","end")).join("");
  const pl=a=>a.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
  b+=`<polyline points="${pl(SE_FIT.past)}" fill="none" class="ln" style="stroke-width:2.2;opacity:.55"/><polyline points="${pl(SE_FIT.fut)}" fill="none" class="la" style="stroke-width:2.6"/>`;
  b+=`<line x1="${X(k-1)}" y1="${Tp}" x2="${X(k-1)}" y2="${H-B}" class="ln" style="stroke-dasharray:3 3;opacity:.5"/><circle cx="${X(k-1)}" cy="${Y(SE_FIT.past[k-1])}" r="5" class="ink"/><circle cx="${X(k-1)}" cy="${Y(SE_FIT.fut[k-1])}" r="5" class="acc"/>`;
  b+=T(X(0),H-8,"1 rule","s")+T(X(9),H-8,"10 rules","s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Illustration: results on past data rise with every rule added; results on new data peak at three rules and then fall">${b}</svg>`; }
function seFitInner(){ const k=Math.max(1,Math.min(10,+V4.tr.fit.k||3)), pa=SE_FIT.past[k-1], fu=SE_FIT.fut[k-1], sg=v=>(v>=0?"+":"−")+Math.abs(v)+"%";
  return `<figure class="dg trfig">${seFitSVG(k)}<figcaption><span class="lg"><i class="ink" style="opacity:.55"></i>On the past data it was tuned to</span> <span class="lg"><i class="acc"></i>On new data</span></figcaption></figure>
  <div class="tstats trtiles"><div class="stat"><b>${sg(pa)}</b><span>a year on the past (looks great)</span></div><div class="stat"><b>${sg(fu)}</b><span>a year on new data (what you would get)</span></div></div>
  <p class="verdict">${k<=3?"A few simple rules: the past and the future roughly agree.":k<=6?"The past keeps improving, but new-data results are already slipping: the extra rules are fitting noise.":"Over-fitted: a beautiful past, and a system that loses money on prices it has never seen."}</p>`; }
function overfitHTML(p,B){ const k=V4.tr.fit.k; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="fit-k">Rules tuned to the past: <b id="fitv">${k}</b></label><input id="fit-k" type="range" min="1" max="10" step="1" value="${k}"></div>
  <div id="fitBox">${seFitInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  seyema(){ const P=[50,52,49,51,48,50,53,57,60,64,67,71,73,76,74,72,68,64,60,57,55], X=i=>20+i*18, Y=v=>150-(v-40)*2.6, ema=(n)=>{ const a=2/(n+1); let e=P[0]; return P.map(v=>(e=e+a*(v-e))); }, F=ema(3), S=ema(8), pl=a=>a.map((v,i)=>`${X(i)},${Y(v).toFixed(1)}`).join(" ");
    let b=`<polyline points="${pl(P)}" fill="none" class="ln" style="stroke-width:1.4;opacity:.45"/><polyline points="${pl(F)}" fill="none" class="la fd" style="stroke-width:2.4"/><polyline points="${pl(S)}" fill="none" class="ln fd" style="stroke-width:2.4;stroke-dasharray:6 4"/>`;
    b+=`<path d="M${X(6)},${Y(50)+14} l-6,10 l12,0 z" class="acc pp"/>`+T(X(6),Y(50)+38,"buy","s b a","middle")+`<path d="M${X(16)},${Y(72)-14} l-6,-10 l12,0 z" class="bad pp" style="fill:var(--due)"/>`+T(X(16),Y(72)-30,"sell","s b","middle")+T(24,18,"── fast average","s b a")+T(170,18,"- - slow average","s");
    return svg(170,b); },
  seyacct(){ const Y=v=>150-Math.log10(v/1000)*30; let b=`<line x1="40" y1="150" x2="360" y2="150" class="lr"/>`;
    b+=`<rect x="90" y="${Y(5000).toFixed(1)}" width="70" height="${(150-Y(5000)).toFixed(1)}" rx="6" class="ink pp" style="opacity:.4"/><rect x="240" y="${Y(12.5e6).toFixed(1)}" width="70" height="${(150-Y(12.5e6)).toFixed(1)}" rx="6" class="acc pp" ${delay(1)}/>`;
    b+=T(125,Y(5000)-6,"$5,000","s b","middle")+T(275,Y(12.5e6)-6,"$12.5m+","s b a","middle")+T(125,166,"1972","s","middle")+T(275,166,"mid-1988","s","middle")+T(200,Y(1e5),"× 2,500","b","middle");
    return svg(176,b); },
  seybet(){ const S=seBetRun(2).eq, Bg=seBetRun(30).eq, n=SE_SEQ.length, X=i=>30+340*i/n, Y=v=>20+(2.2-Math.log10(v))*(110/1.4); const pl=a=>a.map((v,i)=>`${X(i).toFixed(1)},${Y(Math.max(v,1)).toFixed(1)}`).join(" ");
    let b=`<line x1="30" y1="${Y(100)}" x2="370" y2="${Y(100)}" class="lr"/>`+T(26,Y(100)+3,"start","s","end");
    b+=`<polyline points="${pl(S)}" fill="none" class="la fd" style="stroke-width:2.6"/><polyline points="${pl(Bg)}" fill="none" class="la fd" style="fill:none;stroke:var(--due);stroke-width:2.6"/>`;
    b+=T(372,Y(S[n])-6,"2% a trade","s b a","end")+T(372,Y(Math.max(Bg[n],1))+14,"30% a trade","s b","end");
    return svg(150,b); },
  eckbet(){ let b=`<rect x="12" y="14" width="170" height="88" rx="12" class="acc pp"/><rect x="218" y="14" width="170" height="88" rx="12" class="soft pp" ${delay(1)}/>`;
    b+=T(97,40,"Dennis","b w","middle")+T(97,64,"Traders can be taught","s w","middle")+T(97,86,"✓ won","s b w","middle")+T(303,40,"Eckhardt","b","middle")+T(303,64,"Traders are born","s","middle")+T(303,86,"lost","s b","middle")+T(200,128,"The Turtles settled it in 1983 to 1988","s b","middle");
    return svg(138,b); },
  ecktera(){ const R=[["1992 to 1999",22.3],["2000 to 2008",12.2],["2009 to 2023",2.2]], Y=v=>130-v*4; let b=`<line x1="30" y1="130" x2="370" y2="130" class="lr"/>`;
    R.forEach(([t,v],i)=>{ const x=55+i*110; b+=`<rect x="${x}" y="${Y(v)}" width="70" height="${130-Y(v)}" rx="6" class="acc pp" style="opacity:${1-i*.25};animation-delay:${(i*.15).toFixed(2)}s"/>`+T(x+35,Y(v)-6,v+"% a year","s b a","middle")+T(x+35,146,t,"s","middle"); });
    return svg(156,b); },
  eckfit(){ return seFitSVG(7); },
  eckdd(){ const R=[["Best year","+57.95%","1993","acc"],["Worst full year","−15.64%","2011","bad"],["Deepest fall","−27.11%","14 months","bad"]]; let b="";
    R.forEach(([t,v,s,c],i)=>{ const x=8+i*132; b+=`<rect x="${x}" y="12" width="124" height="96" rx="12" class="${c} pp" ${delay(i)}/>`+T(x+62,36,t,"s b w","middle")+T(x+62,66,v,"dsp b w","middle")+T(x+62,90,s,"s w","middle"); });
    return svg(118,b); },
});
/* ---------- Linda Raschke and Ed Thorp: career and fund records, Turtle Soup stepper, Kelly and hedge tools (added 29 Nov 2026) ---------- */
V4.tr = V4.tr || {}; V4.tr.soup = V4.tr.soup||{d:null}; V4.tr.kel = V4.tr.kel||{p:55,f:10}; V4.tr.hdg = V4.tr.hdg||{h:0.5};
const rtTile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
const RT_LANES=[["Options floor trader",1981,1992],["Trading advisor (LBRGroup)",1992,2015],["Watermark Fund",1998,2002],["Granat Fund",2002,2015],["FuturePath Trading",2009,2015],["Her own account",2015,2026]];
function rtLanesSVG(lanes){ const W=400,L=8,R=8,Tp=16,rowH=26,H=Tp+lanes.length*rowH+22, a=1980, b=2026, X=y=>L+(W-L-R)*(y-a)/(b-a);
  let g=[1980,1990,2000,2010,2020].map(y=>`<line x1="${X(y).toFixed(1)}" y1="${Tp-6}" x2="${X(y).toFixed(1)}" y2="${H-20}" class="lr" style="opacity:.3"/>`+T(X(y),H-6,String(y),"s","middle")).join("");
  lanes.forEach((ln,i)=>{ const y=Tp+i*rowH, x0=X(ln[1]), x1=X(ln[2]), w=Math.max(4,x1-x0), nm=ln[0].length>22?ln[0].replace(/ \(.*\)$/,""):ln[0], inside=w>nm.length*6.2+12; ln=[nm,ln[1],ln[2]];
    g+=`<rect x="${x0.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="18" rx="5" class="acc pp" style="opacity:${i===lanes.length-1?.45:.9};animation-delay:${(i*.1).toFixed(2)}s"/>`;
    g+= inside ? T(x0+6,y+13,ln[0],"s b w") : (x1+4+ln[0].length*5.6<W ? T(x1+4,y+13,ln[0],"s b") : T(x0-4,y+13,ln[0],"s b","end")); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Her career role by role, 1981 to today">${g}</svg>`; }
function rtLbrHTML(p){ const rec=p.rec;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>rtTile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>Her career, role by role</h3><figure class="dg trfig">${rtLanesSVG(rec.lanes)}</figure>
  <ul class="small">${rec.lanes.map(l=>`<li><b>${esc(l[0])}</b>: ${l[1]} to ${l[2]>=2026?"today":l[2]}${l[3]?" ("+esc(l[3])+")":""}</li>`).join("")}</ul><p class="note">${esc(rec.note)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
function rtPnpSVG(rec){ const W=400,H=210,L=50,R=58,Tp=18,B=26, X=y=>L+(W-L-R)*(y-rec.start)/(rec.end-rec.start), hi=16000, Y=v=>Tp+(H-Tp-B)*(1-v/hi);
  let b=[0,4000,8000,12000,16000].map(v=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v?.35:.9}"/>`+T(L-4,Y(v)+3,v?"$"+v/1000+"k":"$0","s","end")).join("");
  const line=(end)=>{ const g=Math.pow(end/1000,1/(rec.end-rec.start)), pts=[]; for(let i=0;i<=40;i++){ const y=rec.start+(rec.end-rec.start)*i/40; pts.push(`${X(y).toFixed(1)},${Y(1000*Math.pow(g,y-rec.start)).toFixed(1)}`); } return pts.join(" "); };
  b+=`<polyline points="${line(rec.spx)}" fill="none" class="ln" style="stroke-width:2;opacity:.5"/><polyline points="${line(rec.fund)}" fill="none" class="la" style="stroke-width:2.8;stroke-dasharray:7 4"/>`;
  b+=`<circle cx="${X(rec.end).toFixed(1)}" cy="${Y(rec.fund).toFixed(1)}" r="6" class="acc pp"/><circle cx="${X(rec.end).toFixed(1)}" cy="${Y(rec.spx).toFixed(1)}" r="5" class="ink"/>`;
  b+=T(X(rec.end)+8,Y(rec.fund)+4,"$13,920","s b a")+T(X(rec.end)+8,Y(rec.spx)+4,"$6,450","s b")+T(L,H-8,"Nov 1969","s")+T(X(rec.end),H-8,"end-1988","s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="$1,000 in his fund against the S&P 500, November 1969 to the end of 1988, smoothed">${b}</svg>`; }
function rtGridSVG(n,down){ const cols=23, rows=Math.ceil(n/cols), cs=16, W=400, x0=(W-cols*cs)/2, H=rows*cs+8, bad=new Set([40,121,197].slice(0,down)); let b="";
  for(let i=0;i<n;i++){ const r=Math.floor(i/cols), c=i%cols; b+=`<rect x="${(x0+c*cs+1).toFixed(1)}" y="${(r*cs+4).toFixed(1)}" width="${cs-3}" height="${cs-3}" rx="3" class="${bad.has(i)?"bad":"acc"}" style="${bad.has(i)?"fill:var(--due)":"opacity:.75"}"/>`; }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${n} months as published: ${n-down} up, ${down} down">${b}</svg>`; }
function rtPnpHTML(p){ const rec=p.rec;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>rtTile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>$1,000 in his fund, against the stock market</h3><figure class="dg trfig">${rtPnpSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>His fund, after fees (smoothed)</span> <span class="lg"><i class="ink" style="opacity:.5"></i>S&amp;P 500 (smoothed)</span></figcaption></figure>
  <h3>${rec.months} months, ${rec.down} of them down</h3><figure class="dg trfig">${rtGridSVG(rec.months,rec.down)}<figcaption><span class="lg"><i class="acc"></i>A month that made money</span> <span class="lg"><i style="background:var(--due)"></i>A losing month (position not published)</span></figcaption></figure>
  <p class="note">${esc(rec.note)}</p><div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
/* Turtle Soup stepper on an invented path */
const SOUP_PX=[104,105,107,106,104,103,105,107,108,106,104,102,101,103,105,106,104,102,101,102,103,101.5,99.2,101.6,103,104.5,104,106,107.5,107,109,110.5,110,112,111.5,113,112.4,110.6,109.8,110.5,109];
function soupRun(){ const P=SOUP_PX, out=[]; let tu=null, tuRes=null, so=null, soRes=null, lowDay=null, oldLow=null;
  for(let t=0;t<P.length;t++){ const px=P[t], lo20=t>=20?Math.min(...P.slice(t-20,t)):null; let ev=[];
    if(lo20!==null && px<lo20 && lowDay===null){ lowDay=t; oldLow=lo20; }
    if(!tu && tuRes===null && lo20!==null && px<lo20){ tu={e:px,stop:+(px+2).toFixed(1)}; ev.push(`Turtle: a new 20-day low ($${px}, below $${lo20}). Sell short. Stop at $${tu.stop}.`); }
    else if(tu){ const hi10=Math.max(...P.slice(t-10,t)); if(px>=tu.stop||px>hi10){ tuRes=tu.e-px; ev.push(`Turtle: stopped out at $${px}. Loss $${Math.abs(tuRes).toFixed(1)} a share.`); tu=null; } }
    if(!so && soRes===null && lowDay!==null && t>lowDay && t<=lowDay+3 && px>oldLow){ so={e:px,stop:+(P[lowDay]-0.5).toFixed(1)}; ev.push(`Turtle Soup: the low failed ($${px} is back above $${oldLow}). Buy. Stop at $${so.stop}.`); }
    else if(so){ const lo5=Math.min(...P.slice(t-5,t)); if(px<=so.stop||px<lo5){ soRes=px-so.e; ev.push(`Turtle Soup: $${px} is below the 5-day low of $${lo5}. Sell. ${soRes>=0?"Profit":"Loss"} $${Math.abs(soRes).toFixed(1)} a share.`); so=null; } }
    out.push({t,px,lo20,ev,tu:tu?{...tu}:null,tuRes,so:so?{...so}:null,soRes,tuOpen:tu?tu.e-px:tuRes,soOpen:so?px-so.e:soRes,lowDay,oldLow}); }
  return out; }
const SOUP_R=soupRun();
function soupSVG(d){ const W=400,H=190,L=34,R=10,Tp=12,B=22, n=SOUP_PX.length, X=t=>L+(W-L-R)*t/(n-1), mn=96, mx=116, Y=v=>Tp+(H-Tp-B)*(mx-v)/(mx-mn);
  let b=[100,105,110,115].map(v=>`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="lr" style="opacity:.35"/>`+T(L-4,Y(v)+3,"$"+v,"s","end")).join("");
  const lo=SOUP_R.slice(20,d+1).filter(r=>r.lo20!==null).map(r=>`${X(r.t).toFixed(1)},${Y(r.lo20).toFixed(1)}`); if(lo.length>1) b+=`<polyline points="${lo.join(" ")}" fill="none" class="ln" style="stroke-width:1.2;stroke-dasharray:3 3;opacity:.7"/>`;
  b+=`<polyline points="${SOUP_PX.map((v,t)=>`${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:1.4;opacity:.18"/><polyline points="${SOUP_PX.slice(0,d+1).map((v,t)=>`${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.2"/>`;
  SOUP_R.slice(0,d+1).forEach(r=>r.ev.forEach(e=>{ const up=e.startsWith("Turtle Soup: the low"), dn=e.startsWith("Turtle: a new"); if(up) b+=`<path d="M${X(r.t).toFixed(1)},${(Y(r.px)+12).toFixed(1)} l-5,8 l10,0 z" class="acc"/>`; if(dn) b+=`<path d="M${X(r.t).toFixed(1)},${(Y(r.px)+12).toFixed(1)} l-5,8 l10,0 z" style="fill:var(--due)" transform="rotate(180 ${X(r.t).toFixed(1)} ${(Y(r.px)+16).toFixed(1)})"/>`; }));
  b+=`<circle cx="${X(d).toFixed(1)}" cy="${Y(SOUP_PX[d]).toFixed(1)}" r="4.5" class="acc"/>`+T(X(0),H-6,"day 1","s")+T(X(n-1),H-6,"day "+n,"s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Invented price path with the 20-day low, a failed breakout, and the two traders' entries up to day ${d+1}">${b}</svg>`; }
function soupDay(){ const n=SOUP_PX.length, d=V4.tr.soup.d; return Math.max(18,Math.min(n-1,d==null?n-1:+d)); }
function soupInner(){ const d=soupDay(), r=SOUP_R[d], m=v=>v==null?"—":(v>=0?"+":"−")+"$"+Math.abs(v).toFixed(1);
  const tuS=r.tu?`Short at $${r.tu.e}, stop $${r.tu.stop}`:r.tuRes!=null?"Out":"Waiting for a 20-day low", soS=r.so?`Long from $${r.so.e}, stop $${r.so.stop}`:r.soRes!=null?"Out":"Waiting for a failed low";
  const evs=[...SOUP_R.slice(0,d+1)].reverse().find(x=>x.ev.length);
  return `<figure class="dg trfig">${soupSVG(d)}<figcaption><span class="lg"><i class="ink" style="opacity:.6"></i>20-day low</span> <span class="lg"><i style="background:var(--due)"></i>Turtle sells short</span> <span class="lg"><i class="acc"></i>Turtle Soup buys</span></figcaption></figure>
  <div class="tstats trtiles"><div class="stat"><b>${m(r.tuOpen)}</b><span>Turtle, a share: ${esc(tuS)}</span></div><div class="stat"><b>${m(r.soOpen)}</b><span>Turtle Soup, a share: ${esc(soS)}</span></div></div>
  <p class="verdict">${evs?esc(evs.ev.join(" ")):"Nothing yet: the price is still inside its 20-day range."}${d===SOUP_PX.length-1?" Here the breakout failed, so the fade won. When a breakout keeps going, the Turtle wins and the fade takes the small loss.":""}</p>`; }
function soupHTML(p,B){ const n=SOUP_PX.length, d=soupDay(); return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="soup-day">Day <b id="soupv">${d+1}</b> of ${n}</label><input id="soup-day" type="range" min="18" max="${n-1}" step="1" value="${d}"></div>
  <div id="soupBox">${soupInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* Kelly rule for an even-money bet */
const kelG=(p,f)=>f>=1?-Infinity:p*Math.log(1+f)+(1-p)*Math.log(1-f);
function kelSVG(p,f){ const W=400,H=180,L=44,R=10,Tp=14,B=24, X=x=>L+(W-L-R)*x, ks=Math.max(0,2*p-1), gmax=Math.max(.0005,kelG(p,ks)), lo=-gmax*1.6, hi=gmax*1.35, Y=v=>Tp+(H-Tp-B)*(hi-Math.max(lo,v))/(hi-lo);
  let b=`<line x1="${L}" y1="${Y(0).toFixed(1)}" x2="${W-R}" y2="${Y(0).toFixed(1)}" class="lr" style="opacity:.9"/>`+T(L-4,Y(0)+3,"0","s","end")+T(L-4,Y(gmax)+3,"+"+(gmax*100).toFixed(1)+"%","s","end");
  const pts=[]; for(let i=0;i<=98;i++){ const x=i/100; pts.push(`${X(x).toFixed(1)},${Y(kelG(p,x)).toFixed(1)}`); }
  b+=`<polyline points="${pts.join(" ")}" fill="none" class="la" style="stroke-width:2.4"/>`;
  b+=`<line x1="${X(ks).toFixed(1)}" y1="${Tp}" x2="${X(ks).toFixed(1)}" y2="${H-B}" class="ln" style="stroke-dasharray:3 3;opacity:.6"/>`+T(X(ks)+3,Tp+8,"Kelly "+Math.round(ks*100)+"%","s b");
  if(2*ks<0.98) b+=`<line x1="${X(2*ks).toFixed(1)}" y1="${Tp+14}" x2="${X(2*ks).toFixed(1)}" y2="${H-B}" class="ln" style="stroke-dasharray:1 3;opacity:.5"/>`+T(X(2*ks)+3,Tp+22,"2× Kelly","s");
  const g=kelG(p,f); b+=`<circle cx="${X(f).toFixed(1)}" cy="${Y(g).toFixed(1)}" r="5.5" class="${g<0?"bad":"acc"}" style="${g<0?"fill:var(--due)":""}"/>`;
  b+=T(L,H-6,"bet 0%","s")+T(W-R,H-6,"bet 100%","s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Average growth per bet against the share of money bet, with a ${Math.round(p*100)}% chance of winning">${b}</svg>`; }
function kelInner(){ const p=Math.max(.5,Math.min(.8,(+V4.tr.kel.p||55)/100)), f=Math.max(0,Math.min(.99,(+V4.tr.kel.f||0)/100)), ks=Math.max(0,2*p-1), g=kelG(p,f), m100=Math.exp(100*g);
  const verdict = ks<=0 ? "No edge: at 50% there is no safe amount to bet. Any bet shrinks your money on average." : f===0 ? "Betting nothing: no risk, and no growth." : g<0 ? "Shrinking on average: you are betting so much that the losses outweigh the edge, even though each bet is in your favour." : f<ks*0.85 ? "Below the Kelly amount: slower growth, but much smaller swings. Many professionals bet half of Kelly or less." : f<=ks*1.15 ? "About the Kelly amount: the fastest average growth for this edge, with big swings along the way." : "Over-betting: more risk and less growth than the Kelly amount. At twice Kelly, growth falls to about zero.";
  return `<figure class="dg trfig">${kelSVG(p,f)}<figcaption><span class="lg"><i class="acc"></i>Average growth per bet</span></figcaption></figure>
  <div class="tstats trtiles">${rtTile(Math.round(ks*100)+"%","the Kelly amount for this edge (2p − 1)")}${rtTile((g>=0?"+":"−")+Math.abs(g*100).toFixed(2)+"%","average growth per bet at your size")}${rtTile(isFinite(m100)?(m100>=10?Math.round(m100)+"×":m100.toFixed(2)+"×"):"0×","typical multiple after 100 bets")}</div>
  <p class="verdict">${verdict}</p>`; }
function kellyHTML(p,B){ const st=V4.tr.kel; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="kel-p">Chance of winning: <b id="kelv-p">${st.p}%</b></label><input id="kel-p" type="range" min="50" max="75" step="1" value="${st.p}"></div>
  <div class="qcrow"><label for="kel-f">Share of money bet each time: <b id="kelv-f">${st.f}%</b></label><input id="kel-f" type="range" min="0" max="60" step="1" value="${st.f}"></div>
  <div id="kelBox">${kelInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* convertible hedge */
const hdgC=S=>0.5*(S+100+Math.sqrt((S-100)*(S-100)+400)), hdgPL=(S,h)=>hdgC(S)-110-h*(S-100);
function hdgSVG(h){ const W=400,H=180,L=40,R=10,Tp=14,B=24, X=s=>L+(W-L-R)*(s-50)/100, lo=-40, hi=50, Y=v=>Tp+(H-Tp-B)*(hi-Math.max(lo,Math.min(hi,v)))/(hi-lo);
  let b=[-40,-20,0,20,40].map(v=>`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="lr" style="opacity:${v?.3:.9}"/>`+T(L-4,Y(v)+3,(v>0?"+":"")+v,"s","end")).join("");
  const pl=fn=>{ const a=[]; for(let s=50;s<=150;s+=2) a.push(`${X(s).toFixed(1)},${Y(fn(s)).toFixed(1)}`); return a.join(" "); };
  if(h>0) b+=`<polyline points="${pl(s=>hdgPL(s,0))}" fill="none" class="ln" style="stroke-width:1.6;opacity:.4"/>`;
  b+=`<polyline points="${pl(s=>hdgPL(s,h))}" fill="none" class="la" style="stroke-width:2.6"/>`;
  b+=T(X(50),H-6,"share $50","s")+T(X(100),H-6,"$100 today","s","middle")+T(X(150),H-6,"$150","s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Profit or loss of the bond with ${h} shares sold short, as the share price moves">${b}</svg>`; }
function hdgInner(){ const h=Math.max(0,Math.min(1,+V4.tr.hdg.h)), f=v=>(v>=0?"+":"−")+"$"+Math.abs(v).toFixed(1), dn=hdgPL(70,h), up=hdgPL(130,h);
  const verdict = h<0.15 ? "Hardly hedged: you win if the share rises and lose if it falls, like owning the share." : h<0.4 ? "Partly hedged: a fall costs less, a rise still pays more." : h<=0.6 ? "About balanced: a big move either way makes money, and a quiet market costs little. This is the market-neutral idea." : h<0.85 ? "Leaning short: a fall now pays more than a rise." : "Over-hedged: you have bet against the share more than the bond bets on it.";
  return `<figure class="dg trfig">${hdgSVG(h)}<figcaption><span class="lg"><i class="acc"></i>Bond plus ${h.toFixed(2)} shares short</span>${h>0?` <span class="lg"><i class="ink" style="opacity:.4"></i>Bond alone</span>`:""}</figcaption></figure>
  <div class="tstats trtiles">${rtTile(f(dn),"if the share falls 30% to $70")}${rtTile(f(hdgPL(100,h)),"if it stays at $100")}${rtTile(f(up),"if it rises 30% to $130")}</div>
  <p class="verdict">${verdict}</p>`; }
function hedgeHTML(p,B){ const h=V4.tr.hdg.h; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="hdg-h">Shares sold short for each bond: <b id="hdgv">${(+h).toFixed(2)}</b></label><input id="hdg-h" type="range" min="0" max="1" step="0.05" value="${h}"></div>
  <div id="hdgBox">${hdgInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  lbrlanes(){ return rtLanesSVG(RT_LANES); },
  lbrsoup(){ const P=[60,64,58,62,56,60,63,57,61,59,47,62,68,72,76], X=i=>24+i*25, Y=v=>150-(v-40)*2.6, pl=P.map((v,i)=>`${X(i)},${Y(v).toFixed(1)}`).join(" ");
    let b=`<line x1="${X(0)}" y1="${Y(56)}" x2="${X(10)}" y2="${Y(56)}" class="ln" style="stroke-dasharray:5 4;opacity:.6"/>`+T(X(0),Y(56)+14,"old 20-day low","s");
    b+=`<polyline points="${pl}" fill="none" class="ln fd" style="stroke-width:2.6"/><path d="M${X(10)},${Y(47)+14} l-6,10 l12,0 z" style="fill:var(--due)" transform="rotate(180 ${X(10)} ${Y(47)+19})"/>`+T(X(10),Y(47)+40,"new low… fails","s b","middle");
    b+=`<path d="M${X(11)},${Y(62)+14} l-6,10 l12,0 z" class="acc pp"/>`+T(X(11)+10,Y(62)+28,"back above: buy","s b a")+T(X(13),Y(72)-10,"Turtle Soup","b a","middle");
    return svg(170,b); },
  lbrgrail(){ const P=[40,44,48,53,58,63,68,72,76,74,71,69,72,77,82], E=(()=>{ let e=P[0]; return P.map(v=>(e=e+(2/9)*(v-e))); })(), X=i=>24+i*25, Y=v=>156-(v-36)*2.3, pl=a=>a.map((v,i)=>`${X(i)},${Y(v).toFixed(1)}`).join(" ");
    let b=`<polyline points="${pl(E)}" fill="none" class="ln fd" style="stroke-width:2.2;stroke-dasharray:6 4"/><polyline points="${pl(P)}" fill="none" class="la fd" style="stroke-width:2.8"/>`;
    b+=`<path d="M${X(11)},${Y(69)+12} l-6,10 l12,0 z" class="acc pp"/>`+T(X(11),Y(69)+36,"first pullback: buy","s b a","middle")+T(24,18,"strong trend (ADX above 30)","s b")+T(390,Y(E[14])+16,"20-period average","s","end");
    return svg(170,b); },
  thkelly(){ const p=.55, X=x=>30+340*x/0.22, gm=kelG(p,.1), Y=v=>95-(v/gm)*70, pts=[]; for(let i=0;i<=22;i++){ const x=i/100; pts.push(`${X(x).toFixed(1)},${Y(kelG(p,x)).toFixed(1)}`); }
    let b=`<line x1="30" y1="${Y(0)}" x2="370" y2="${Y(0)}" class="lr"/>`+T(26,Y(0)+4,"0","s","end")+`<polyline points="${pts.join(" ")}" fill="none" class="la fd" style="stroke-width:2.8"/>`;
    b+=`<circle cx="${X(.1)}" cy="${Y(gm)}" r="6" class="acc pp"/>`+T(X(.1),Y(gm)-12,"Kelly: bet 10%","s b a","middle")+`<circle cx="${X(.2)}" cy="${Y(kelG(p,.2)).toFixed(1)}" r="5" class="ink pp" ${delay(1)}/>`+T(X(.2),Y(kelG(p,.2))-12,"2× Kelly: no growth","s b","middle");
    b+=T(30,150,"bet 0%","s")+T(370,150,"bet 22%","s","end")+T(200,150,"55% chance to win an even-money bet","s","middle");
    return svg(158,b); },
  thhedge(){ const X=s=>30+340*(s-50)/100, Y=v=>100-v*2.2, pl=fn=>{ const a=[]; for(let s=50;s<=150;s+=4) a.push(`${X(s).toFixed(1)},${Y(fn(s)).toFixed(1)}`); return a.join(" "); };
    let b=`<line x1="30" y1="${Y(0)}" x2="370" y2="${Y(0)}" class="lr"/>`+T(26,Y(0)+4,"0","s","end");
    b+=`<polyline points="${pl(s=>hdgPL(s,0))}" fill="none" class="ln fd" style="stroke-width:2;opacity:.45"/><polyline points="${pl(s=>hdgPL(s,.5))}" fill="none" class="la fd" style="stroke-width:2.8"/>`;
    b+=T(372,Y(hdgPL(150,0))-6,"bond alone","s","end")+T(372,Y(hdgPL(150,.5))+16,"bond + half a share short","s b a","end")+T(X(50),164,"share $50","s")+T(X(100),164,"$100","s","middle")+T(X(150),164,"$150","s","end");
    return svg(170,b); },
  thpnp(){ return rtGridSVG(230,3); },
});
/* ---------- Bruce Kovner and Michael Marcus: step records, correlation tool, three-confirmations tool (added 29 Nov 2026) ---------- */
V4.tr = V4.tr || {}; V4.tr.cor = V4.tr.cor||{n:5,r:0.5}; V4.tr.cfm = V4.tr.cfm||{f:1,c:0,t:0};
function kmUSD(v){ return v>=1e9?"$"+(v/1e9).toFixed(v%1e9?1:0)+"bn":v>=1e6?"$"+Math.round(v/1e6)+"m":v>=1e3?"$"+Math.round(v/1e3).toLocaleString("en-US")+"k":"$"+v; }
function kmLadderSVG(steps,fade){ const W=400,H=230,L=52,R=10,Tp=24,B=44, lo=1000, hi=Math.max(1e8,Math.pow(10,Math.ceil(Math.log10(Math.max(...steps.map(s=>s[2])))))), f=v=>Math.log10(v), Y=v=>Tp+(H-Tp-B)*(f(hi)-f(Math.max(lo,v)))/(f(hi)-f(lo)), n=steps.length, bw=(W-L-R)/n;
  let b=[[1e3,"$1k"],[1e4,"$10k"],[1e5,"$100k"],[1e6,"$1m"],[1e7,"$10m"],[1e8,"$100m"],[1e9,"$1bn"],[1e10,"$10bn"],[1e11,"$100bn"]].filter(([v])=>v<=hi).map(([v,t])=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===lo?.95:.35}"/>`+T(L-4,Y(v)+3,t,"s","end")).join("");
  steps.forEach(([a,c,v,sh],i)=>{ const bwid=Math.min(bw*0.62,90), x=L+i*bw+(bw-bwid)/2, alt=i===fade; b+=`<rect x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${bwid.toFixed(1)}" height="${(Y(lo)-Y(v)).toFixed(1)}" rx="5" class="acc pp" style="${alt?"opacity:.4;":""}animation-delay:${(i*.12).toFixed(2)}s"/>`;
    b+=T(x+bwid/2,Y(v)-6,kmUSD(v),"s b"+(alt?"":" a"),"middle")+T(x+bwid/2,H-B+14,a,"s b","middle")+T(x+bwid/2,H-B+27,sh||c,"s","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${steps.map(s=>s[0]+": "+kmUSD(s[2])).join(", ")}, on a scale that multiplies by ten at each line">${b}</svg>`; }
function kmStepsHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  ${rec.charts.map(c=>`<h3>${esc(c.title)}</h3><figure class="dg trfig">${kmLadderSVG(c.steps,c.fade)}${c.fade>=0?`<figcaption><span class="lg"><i class="acc"></i>Reported figure</span> <span class="lg"><i class="acc" style="opacity:.4"></i>Reputed, not audited</span></figcaption>`:""}</figure><p class="note">${esc(c.note)}</p>`).join("")}
  <p class="note">${esc(rec.note)}</p><div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
/* correlation: n trades risking 1% each */
const corSwing=(n,r)=>Math.sqrt(n+n*(n-1)*r), corEff=(n,r)=>n/(1+(n-1)*r);
function corSVG(n,r){ const W=400,H=184,L=10,R=10,Tp=20,B=46, mx=6.5, bars=[["1 trade",1,"ink"],["Unrelated",corSwing(n,0),"ink"],["Yours",corSwing(n,r),"acc"],["All stopped",n,"bad"]], bw=(W-L-R)/bars.length, Y=v=>Tp+(H-Tp-B)*(1-v/mx);
  let b=`<line x1="${L}" y1="${Y(0)}" x2="${W-R}" y2="${Y(0)}" class="lr"/>`;
  bars.forEach(([t,v,c],i)=>{ const x=L+i*bw+bw*0.2, w=bw*0.6; b+=`<rect x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(0)-Y(v)).toFixed(1)}" rx="5" class="${c}" style="${c==="ink"?"opacity:.35":c==="bad"?"fill:var(--due);opacity:.8":""}"/>`+T(x+w/2,Y(v)-6,v.toFixed(1)+"%","s b"+(c==="acc"?" a":""),"middle")+T(x+w/2,H-B+16,t,"s b","middle"); });
  b+=T(W/2,H-6,"what a bad day might cost, as % of the account","s","middle");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${n} trades at 1% risk each: typical swing ${corSwing(n,r).toFixed(1)}% with your setting, ${n}% if all stopped out">${b}</svg>`; }
function corInner(){ const n=Math.max(1,Math.min(6,+V4.tr.cor.n||1)), r=Math.max(0,Math.min(1,+V4.tr.cor.r)), sw=corSwing(n,r), ef=corEff(n,r);
  const v = n===1 ? "One trade, one risk: 1% is what you planned." : r<=0.1 ? `Nearly unrelated: your ${n} trades act like about ${ef.toFixed(1)} separate bets. A bad day costs about ${sw.toFixed(1)}%, well under the ${n}% worst case.` : r<0.7 ? `Partly related: your ${n} trades act like only ${ef.toFixed(1)} separate bets. A bad day costs about ${sw.toFixed(1)}%, more than you might think.` : `Moving together: your ${n} trades are really about ${ef.toFixed(1)} bet${ef<1.5?"":"s"}. A bad day costs about ${sw.toFixed(1)}%, close to losing ${n}% at once. This is what he called the root of serious trading problems.`;
  return `<figure class="dg trfig">${corSVG(n,r)}</figure>
  <div class="tstats trtiles">${[["1%","planned risk on each trade"],[ef.toFixed(1),"separate bets they really add up to"],[sw.toFixed(1)+"%","typical bad day for the whole account"]].map(t=>`<div class="stat"><b>${t[0]}</b><span>${t[1]}</span></div>`).join("")}</div>
  <p class="verdict">${v}</p>`; }
function corrHTML(p,B){ const st=V4.tr.cor, rl=r=>r<=0.1?"not at all":r<0.4?"a little":r<0.7?"quite a lot":r<0.95?"mostly":"completely";
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="cor-n">Trades held: <b id="corv-n">${st.n}</b></label><input id="cor-n" type="range" min="1" max="6" step="1" value="${st.n}"></div>
  <div class="qcrow"><label for="cor-r">They move together: <b id="corv-r">${rl(st.r)}</b></label><input id="cor-r" type="range" min="0" max="1" step="0.05" value="${st.r}"></div>
  <div id="corBox">${corInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
const corLabel=r=>r<=0.1?"not at all":r<0.4?"a little":r<0.7?"quite a lot":r<0.95?"mostly":"completely";
/* three confirmations */
const CFM=[["f","Fundamentals","Crop reports point to a shortage."],["c","The chart","The price is already rising."],["t","Market tone","Bad news barely dents the price."]];
function cfmInner(){ const s=V4.tr.cfm, k=CFM.filter(c=>s[c[0]]).length;
  const v=[ "None in place: no trade. A story without evidence is just a story.", "One confirmation: not enough. Wait, and watch whether the others appear.", "Two confirmations: worth watching closely; perhaps a small position with a firm stop.", "All three: this is the kind of trade he called his best. Even so, set the stop on entry." ][k];
  return `<div class="tstats trtiles"><div class="stat"><b>${k} of 3</b><span>confirmations in place</span></div></div><p class="verdict">${v}</p>`; }
function confirmHTML(p,B){ const s=V4.tr.cfm; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="cfmlist">${CFM.map(([k,t,d])=>`<label class="cfm"><input type="checkbox" id="cfm-${k}" ${s[k]?"checked":""}> <b>${t}.</b> ${d}</label>`).join("")}</div>
  <div id="cfmBox">${cfmInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  kvline(){ const P=[["Amos Hostetter","founder, Commodities Corp"],["Ed Seykota","trend-following pioneer"],["Michael Marcus","star trader"],["Bruce Kovner","founded Caxton, 1983"]]; let b="";
    P.forEach(([n,d],i)=>{ const y=14+i*40; b+=`<rect x="90" y="${y}" width="220" height="30" rx="8" class="${i>=2?"acc":"ink"} pp" style="${i>=2?"opacity:.9":"opacity:.15"};animation-delay:${(i*.12).toFixed(2)}s"/>`+T(200,y+13,n,"s b"+(i>=2?" w":""),"middle")+T(200,y+25,d,"s"+(i>=2?" w":""),"middle");
      if(i) b+=`<path d="M200,${y-9} l-5,-6 l10,0 z" class="ink" style="opacity:.6"/>`; });
    return svg(176,b); },
  kvcorr(){ const Y=v=>140-v*22, bars=[["1 trade",1],["5, unrelated",Math.sqrt(5)],["5, together",5]]; let b=`<line x1="40" y1="140" x2="360" y2="140" class="lr"/>`;
    bars.forEach(([t,v],i)=>{ const x=70+i*100; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="60" height="${(140-Y(v)).toFixed(1)}" rx="5" class="${i===2?"bad":"acc"} pp" style="${i===2?"fill:var(--due);":""}animation-delay:${(i*.15).toFixed(2)}s"/>`+T(x+30,Y(v)-6,v.toFixed(1)+"%","s b","middle")+T(x+30,156,t,"s b","middle"); });
    return svg(166,b); },
  mmtone(){ const cells=[["Good news, price rises","As expected","ink"],["Good news, price falls","Weak tone: beware","bad"],["Bad news, price falls","As expected","ink"],["Bad news, price rises","Strong tone: watch","acc"]]; let b="";
    cells.forEach(([t,d,c],i)=>{ const x=20+(i%2)*184, y=10+Math.floor(i/2)*66; b+=`<rect x="${x}" y="${y}" width="176" height="58" rx="10" class="${c} pp" style="${c==="ink"?"opacity:.12":c==="bad"?"fill:var(--due);opacity:.85":"opacity:.9"};animation-delay:${(i*.1).toFixed(2)}s"/>`+T(x+88,y+24,t,"s b"+(c==="ink"?"":" w"),"middle")+T(x+88,y+42,d,"s"+(c==="ink"?"":" w"),"middle"); });
    return svg(146,b); },
});
/* ---------- Richard Dennis: ladder record, Turtle simulator, unit calculator (added 28 Nov 2026) ---------- */
V4.tr = V4.tr || {}; V4.tr.tur = V4.tr.tur||{d:21}; V4.tr.uc = V4.tr.uc||{a:"1000000",p:"500",n:"20"};
const rdUSD=v=>v>=1e6?"$"+(v/1e6>=100?Math.round(v/1e6):(v/1e6).toFixed(v/1e6<10?0:0))+"m":v>=1e3?"$"+(v/1e3).toFixed(0)+"k":"$"+v;
function trLadderSVG(steps){ const W=400,H=240,L=52,R=10,Tp=26,B=44, lo=100, hi=1e9, f=v=>Math.log10(v), Y=v=>Tp+(H-Tp-B)*(f(hi)-f(v))/(f(hi)-f(lo)), n=steps.length, bw=(W-L-R)/n;
  let b=[[100,"$100"],[1e4,"$10k"],[1e6,"$1m"],[1e8,"$100m"]].map(([v,t])=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===lo?.95:.4}"/>`+T(L-4,Y(v)+3,t,"s","end")).join("");
  steps.forEach(([a,c,v,sh],i)=>{ const x=L+i*bw+bw*0.18, w=bw*0.64, alt=i===n-1; b+=`<rect x="${x.toFixed(1)}" y="${Y(v).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(lo)-Y(v)).toFixed(1)}" rx="5" class="acc pp" style="${alt?"opacity:.45;":""}animation-delay:${(i*.15).toFixed(2)}s"/>`;
    b+=T(x+w/2,Y(v)-6,rdUSD(v),"s b"+(alt?"":" a"),"middle")+T(x+w/2,H-B+14,a,"s b","middle")+T(x+w/2,H-B+27,sh||c,"s","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="His reported fortune at four points, on a scale that multiplies by ten at each line">${b}</svg>`; }
function trFundsSVG(F){ const W=400,H=170,Tp=24,B=30, Y=v=>Tp+(H-Tp-B)*(1-v/110); let b=`<line x1="40" y1="${Y(0)}" x2="360" y2="${Y(0)}" class="lr"/>`;
  F.forEach(([t,v],i)=>{ const x=96+i*140; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="70" height="${(Y(0)-Y(v)).toFixed(1)}" rx="6" class="${i?"bad":"ink"} pp" style="${i?"":"opacity:.35;"}animation-delay:${(i*.2).toFixed(2)}s"/>`+(i?T(x+35,Y(v)-20,"about half","s b","middle")+T(x+35,Y(v)-6,"−$50m (est.)","s b","middle"):T(x+35,Y(v)-6,"100","s b","middle"))+T(x+35,H-12,t,"s","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="His two public funds lost nearly half their value in about a year">${b}</svg>`; }
function trLadderHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>From $400 to a reported fortune</h3><figure class="dg trfig">${trLadderSVG(rec.steps)}<figcaption><span class="lg"><i class="acc"></i>Reported figure</span> <span class="lg"><i class="acc" style="opacity:.45"></i>Another estimate, unsourced</span></figcaption></figure><p class="note">${esc(rec.stepsNote)}</p>
  <h3>His public funds, 1987 to 1988</h3><figure class="dg trfig">${trFundsSVG(rec.funds)}</figure><p>${esc(rec.fundsNote)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
/* Turtle System 1 on an invented path: N fixed at 2 */
const TUR_PX=[100,101,99,98,100,102,101,99,97,98,100,101,103,102,100,99,98,100,101,102,101,100,104,104.6,105.2,105.8,106.5,106,107,107.8,108.5,107.2,109,110.5,111,110,112,113.5,113,115,116,115,117.5,118,116.5,119,120,119,118,116.5,115,113,112,113,111.5,112.5,111,110,111,110.5], TUR_N=2;
function turRun(){ const P=TUR_PX, out=[]; let units=[], last=null, stop=null, exited=null, result=0;
  for(let t=0;t<P.length;t++){ if(exited&&exited.t<t) units=[];
    const px=P[t], hi20=t>=20?Math.max(...P.slice(t-20,t)):null, lo10=t>=10?Math.min(...P.slice(t-10,t)):null; let ev="";
    if(!units.length && !exited && hi20!==null && px>hi20){ units=[px]; last=px; stop=last-2*TUR_N; ev=`Breakout: $${px} is above the 20-day high of $${hi20}. Buy 1 unit. Stop at $${stop}.`; }
    else if(units.length){ if(px<=stop){ exited={t,px}; ev=`Stop hit at $${px}: sell all ${units.length} units.`; }
      else if(lo10!==null && px<lo10){ exited={t,px}; ev=`$${px} is below the 10-day low of $${lo10}. Sell all ${units.length} units.`; }
      else if(units.length<4 && px>=last+TUR_N/2){ units.push(px); last=px; stop=+(last-2*TUR_N).toFixed(1); ev=`Up half an N from the last buy: add unit ${units.length} at $${px}. Stop moves up to $${stop}.`; } }
    let open=result; if(units.length){ const ep=exited&&exited.t===t?exited.px:px; open=units.reduce((s,u)=>s+(ep-u)/TUR_N,0); if(exited&&exited.t===t) result=open; }
    out.push({t,px,hi20,lo10,units:units.slice(),stop:units.length&&!exited?stop:null,ev,open,exited:exited?{...exited}:null}); }
  return out; }
const TUR_R=turRun();
function turSVG(d){ const W=400,H=200,L=34,R=10,Tp=12,B=22, n=TUR_PX.length, X=t=>L+(W-L-R)*t/(n-1), mn=94, mx=124, Y=v=>Tp+(H-Tp-B)*(mx-v)/(mx-mn);
  let b=[100,110,120].map(v=>`<line x1="${L}" y1="${Y(v)}" x2="${W-R}" y2="${Y(v)}" class="lr" style="opacity:.35"/>`+T(L-4,Y(v)+3,"$"+v,"s","end")).join("");
  const seg=(k,cls,st)=>{ const pts=TUR_R.slice(20,d+1).filter(r=>r[k]!==null).map(r=>`${X(r.t).toFixed(1)},${Y(r[k]).toFixed(1)}`); return pts.length>1?`<polyline points="${pts.join(" ")}" fill="none" class="${cls}" style="${st}"/>`:""; };
  b+=seg("hi20","la","stroke-width:1.2;stroke-dasharray:3 3;opacity:.8")+seg("lo10","ln","stroke-width:1.2;stroke-dasharray:1 3;opacity:.6");
  b+=`<polyline points="${TUR_PX.map((v,t)=>`${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:1.4;opacity:.18"/><polyline points="${TUR_PX.slice(0,d+1).map((v,t)=>`${X(t).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}" fill="none" class="ln" style="stroke-width:2.2"/>`;
  const r=TUR_R[d]; if(r.stop!==null) b+=`<line x1="${X(Math.max(22,d-12)).toFixed(1)}" y1="${Y(r.stop).toFixed(1)}" x2="${X(d).toFixed(1)}" y2="${Y(r.stop).toFixed(1)}" class="bad" style="stroke:var(--due);stroke-width:1.6;stroke-dasharray:5 3"/>`+T(X(d)+3,Y(r.stop)+4,"stop","s b");
  TUR_R.slice(0,d+1).forEach(x=>{ if(x.ev&&!x.exited) b+=`<path d="M${X(x.t).toFixed(1)},${(Y(x.px)+12).toFixed(1)} l-5,8 l10,0 z" class="acc"/>`; if(x.exited&&x.exited.t===x.t) b+=`<path d="M${X(x.t).toFixed(1)},${(Y(x.px)-12).toFixed(1)} l-5,-8 l10,0 z" class="bad" style="fill:var(--due)"/>`; });
  b+=`<circle cx="${X(d).toFixed(1)}" cy="${Y(r.px).toFixed(1)}" r="4.5" class="acc"/>`+T(X(0),H-6,"day 1","s")+T(X(n-1),H-6,"day "+n,"s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Invented price path with the 20-day high, 10-day low, buys, stop and exit up to day ${d+1}">${b}</svg>`; }
function turInner(){ const d=Math.max(0,Math.min(TUR_PX.length-1,V4.tr.tur.d)), r=TUR_R[d], ex=r.exited, pct=v=>(v>=0?"+":"−")+Math.abs(v).toFixed(1)+"%";
  const status = ex ? `Out since day ${ex.t+1}. Result: <b>${pct(r.open)}</b> of the account.` : r.units.length ? `Holding <b>${r.units.length}</b> unit${r.units.length>1?"s":""}, stop at $${r.stop}. Open profit: <b>${pct(r.open)}</b> of the account.` : "No position yet. Waiting for a 20-day high.";
  const lastEv=[...TUR_R.slice(0,d+1)].reverse().find(x=>x.ev);
  return `<figure class="dg trfig">${turSVG(d)}<figcaption><span class="lg"><i class="la" style="background:var(--accent)"></i>20-day high</span> <span class="lg"><i class="ink" style="opacity:.5"></i>10-day low</span> <span class="lg"><i style="background:var(--due)"></i>Stop / sell</span></figcaption></figure>
  <div class="ldcard"><span class="ldy">${r.ev?"Today":"Last event"+(lastEv?", day "+(lastEv.t+1):"")}</span><p>${esc(r.ev||(lastEv?lastEv.ev:"The first 20 days set the range."))}</p><p class="small">${status}</p></div>
  <div class="bwnav"><button type="button" data-tur="-1" ${d===0?"disabled":""}>‹ Back</button><span></span><button type="button" data-tur="1" ${d>=TUR_PX.length-1?"disabled":""}>Next event ›</button></div>
  ${d>=TUR_R.findIndex(x=>x.exited)&&TUR_R.findIndex(x=>x.exited)>=0?`<p class="verdict">The trend was worth about +28% of the account at its peak on day 47; the rules gave half of it back before selling. That is the price of never selling too early.</p>`:""}`; }
function turLabel(){ const d=Math.max(0,Math.min(TUR_PX.length-1,V4.tr.tur.d)); return `Day ${d+1} of ${TUR_PX.length}: price $${TUR_PX[d]}`; }
function turtleHTML(p,B){ const d=Math.max(0,Math.min(TUR_PX.length-1,V4.tr.tur.d)); return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="tur-day"><b id="turv">${esc(turLabel())}</b></label><input id="tur-day" type="range" min="0" max="${TUR_PX.length-1}" step="1" value="${d}"></div>
  <div id="turBox">${turInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function turStep(dir){ const d=V4.tr.tur.d, evs=TUR_R.filter(x=>x.ev).map(x=>x.t); let nd;
  if(dir>0){ nd=evs.find(t=>t>d); if(nd===undefined) nd=TUR_PX.length-1; } else { nd=[...evs].reverse().find(t=>t<d); if(nd===undefined) nd=0; }
  V4.tr.tur.d=nd; }
/* unit calculator */
function ucOut(){ const U=V4.tr.uc, num=v=>{ const x=gtNum(v); return x===null||x<=0?null:x; }, a=num(U.a), p=num(U.p), n=num(U.n), f=v=>"$"+Math.round(v).toLocaleString("en-US");
  if(a===null||p===null||n===null) return `<p class="small">Enter all three numbers above zero.</p>`;
  const risk=a*0.01, sh=Math.floor(risk/n), cost=sh*p, stopLoss=sh*2*n;
  if(sh<1) return `<p class="verdict">One unit would be less than one share: N is larger than 1% of the account (${f(risk)}).</p>`;
  return `<div class="tstats trtiles"><div class="stat"><b>${sh.toLocaleString("en-US")} shares</b><span>one unit: 1% of the account (${f(risk)}) ÷ N ($${n})</span></div><div class="stat"><b>${f(stopLoss)}</b><span>lost if the 2 N stop is hit: ${(stopLoss/a*100).toFixed(1)}% of the account</span></div>
  <div class="stat"><b>${f(cost)}</b><span>to buy one unit: ${(cost/a*100).toFixed(0)}% of the account</span></div><div class="stat"><b>${f(cost*4)}</b><span>to hold four units: ${(cost*4/a*100).toFixed(0)}% of the account</span></div></div>
  ${cost*4>a?`<p class="verdict">Four units would cost more than the whole account. The Turtles traded futures, which need only a deposit, so they could hold positions like this; that borrowed money is also why futures can lose more than you put in.</p>`:`<p class="verdict">The unit is small because the stop is set by volatility: a jumpier share (bigger N) gets fewer shares, so every trade risks about the same.</p>`}`; }
function unitcalcHTML(p,B){ const U=V4.tr.uc, row=(k,l,ph)=>`<div class="qcrow"><label for="uc-${k}">${l}</label><input id="uc-${k}" type="number" inputmode="decimal" step="any" value="${esc(U[k])}" placeholder="${ph}"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div class="qctool">${row("a","Account size ($)","1000000")}${row("p","Share price ($)","500")}${row("n","N: average daily move ($)","20")}</div><div id="ucOut">${ucOut()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  rdstake(){ const k=300/1600; let b=`<rect x="50" y="40" width="${1200*k}" height="46" rx="8" class="soft pp"/><rect x="${50+1200*k}" y="40" width="${400*k}" height="46" rx="8" class="acc pp" ${delay(1)}/>`;
    b+=T(50+600*k,68,"$1,200: exchange seat","s b","middle")+T(50+1400*k,68,"$400","b w","middle")+T(50,28,"$1,600 borrowed from his family","s b")+T(50+1400*k,108,"left to trade","s b a","middle");
    return svg(124,b); },
  rdbreak(){ const P=[60,64,58,62,66,61,57,63,67,62,59,64,68,63,60,65,70,76,74,82,88], X=i=>20+i*17.5, Y=v=>150-(v-50)*3; let b=`<line x1="20" y1="${Y(68)}" x2="${X(15)}" y2="${Y(68)}" class="la" style="stroke-dasharray:4 3;stroke-width:1.4"/>`+T(22,Y(68)-6,"20-day high","s b a");
    b+=`<polyline points="${P.map((v,i)=>`${X(i)},${Y(v)}`).join(" ")}" fill="none" class="ln fd" style="stroke-width:2.6"/><path d="M${X(16)},${Y(70)+12} l-6,10 l12,0 z" class="acc pp"/>`+T(X(16),Y(70)+36,"buy","s b a","middle")+T(X(20),Y(88)-8,"trend","s b","end");
    return svg(160,b); },
  rdbet(){ let b=`<rect x="12" y="20" width="170" height="96" rx="12" class="acc pp"/><rect x="218" y="20" width="170" height="96" rx="12" class="soft pp" ${delay(1)}/>`;
    b+=T(97,46,"Dennis","b w","middle")+T(97,74,"Traders can","s w","middle")+T(97,90,"be taught","s b w","middle")+T(303,46,"Eckhardt","b","middle")+T(303,74,"Traders are","s","middle")+T(303,90,"born","s b","middle")+T(200,72,"vs","b","middle")+T(200,140,"The test: train beginners and give them real money","s b","middle");
    return svg(150,b); },
  rdfunnel(){ const R=[["Over 1,000 applied",360,"soft"],["Tests and interviews",270,"soft"],["23 trained, in two classes",180,"acc"]]; let b="";
    R.forEach(([t,w,c],i)=>{ const y=10+i*44; b+=`<rect x="${200-w/2}" y="${y}" width="${w}" height="36" rx="10" class="${c} pp" ${delay(i)}/>`+T(200,y+23,t,"s b"+(c==="acc"?" w":""),"middle"); });
    b+=T(200,158,"Then accounts of $250,000 to $2 million each","s b a","middle");
    return svg(168,b); },
  rdunit(){ let b=`<rect x="12" y="14" width="116" height="70" rx="10" class="soft pp"/><rect x="142" y="14" width="116" height="70" rx="10" class="soft pp" ${delay(1)}/><rect x="272" y="14" width="116" height="70" rx="10" class="acc pp" ${delay(2)}/>`;
    b+=T(70,40,"N","dsp b","middle")+T(70,62,"average daily","s","middle")+T(70,75,"move","s","middle")+T(200,40,"1 unit","b","middle")+T(200,62,"1 N move =","s","middle")+T(200,75,"1% of account","s b","middle")+T(330,40,"Stop: 2 N","b w","middle")+T(330,62,"a stop-out costs","s w","middle")+T(330,75,"about 2%","s b w","middle");
    b+=T(200,108,"Add a unit every ½ N in your favour, up to 4","s b a","middle");
    return svg(118,b); },
  rdfunds(){ return trFundsSVG([["Before the 1987 crash",100],["About a year later",50]]); },
});
/* ---------- business leaders: company record, compare record, grid and story specials (added 28 Nov 2026) ---------- */
V4.ld = V4.ld || {grid:false, story:{}, bar:{}};
const ldFmt=(v,u)=>u==="$bn" ? "$"+String(v>=100?Math.round(v):v.toFixed(1)).replace(/\.0+$/,"")+"bn"
  : u==="$m" ? (v>=1000 ? "$"+(v/1000>=100?Math.round(v/1000):(v/1000).toFixed(1)).toString().replace(/\.0$/,"")+"bn" : "$"+(v<100?v.toFixed(1).replace(/\.0$/,""):Math.round(v))+"m")
  : u==="¥bn" ? (v>=1000 ? "¥"+String(v>=10000?Math.round(v/1000):(v/1000).toFixed(2)).replace(/\.?0+$/,"")+"tn" : "¥"+String(v>=100?Math.round(v):v.toFixed(1)).replace(/\.0$/,"")+"bn")
  : u==="mt" ? String(v>=100?Math.round(v):v.toFixed(1)).replace(/\.0$/,"")+"m t"
  : u==="₹ crore" ? (v>=100000 ? "₹"+(v/100000).toFixed(2).replace(/0$/,"")+" lakh cr" : "₹"+Math.round(v).toLocaleString("en-IN")+" cr") : String(v);
function ldCompanySVG(rec){ const W=400,H0=192,L=46,R=10,Tp=20, n=rec.years.length, bw=(W-L-R)/n, X=i=>L+bw*i+bw*0.14, w=bw*0.72;
  const ends=[-99,-99,-99], lay=[]; rec.marks.forEach(([y,t])=>{ const i=rec.years.indexOf(y); if(i<0) return; const cx=X(i)+w/2, wd=Math.max(String(y).length,t.length)*5.2+8;
    const anchor = cx-wd/2<L-6?"start":cx+wd/2>W?"end":"middle", x0 = anchor==="start"?cx:anchor==="end"?cx-wd:cx-wd/2;
    let row=ends.findIndex(e=>x0>e); if(row<0) row=ends.indexOf(Math.min(...ends)); ends[row]=x0+wd; lay.push({i,y,t,cx,anchor,row}); });
  const rows=Math.max(1,...lay.map(o=>o.row+1)), B=10+rows*26, H=H0+B;
  const LOG=rec.log, ST=rec.step||25, lo=LOG?(rec.lo||100):0, hi=LOG?(rec.hi||1e6):Math.ceil(Math.max(...rec.vals)/ST)*ST, f=v=>LOG?Math.log10(Math.max(v,lo)):v, Y=v=>Tp+(H-Tp-B)*(f(hi)-f(v))/(f(hi)-f(lo));
  const grid = rec.grid || (LOG ? [[100,"$100m"],[1000,"$1bn"],[1e4,"$10bn"],[1e5,"$100bn"],[1e6,"$1trn"]] : Array.from({length:hi/ST+1},(_,k)=>[k*ST,"$"+k*ST+"bn"]));
  let b=grid.map(([v,t])=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===lo?.95:.4}"/>`+T(L-4,Y(v)+3,t,"s","end")).join("");
  const mk=new Map(rec.marks.map(m=>[m[0],m[1]])), sel=V4.ld.bar[rec.label];
  rec.vals.forEach((v,i)=>{ const y=rec.years[i], on=mk.has(y), cur=sel===i; b+=`<rect x="${X(i).toFixed(1)}" y="${Y(v).toFixed(1)}" width="${w.toFixed(1)}" height="${(Y(lo)-Y(v)).toFixed(1)}" rx="2" class="${on||cur?"acc":"ink"} pp" style="${on||cur?"":"opacity:.35;"}${cur?"stroke:var(--ink);stroke-width:1.5;":""}animation-delay:${(i*.03).toFixed(2)}s" data-ldbar="${esc(rec.label)}|${i}"><title>${y}: ${ldFmt(v,rec.unit)}</title></rect>`; });
  if(!LOG) b+=T(X(0),Math.min(...rec.vals.slice(0,3).map(Y))-6,ldFmt(rec.vals[0],rec.unit),"s b","start");
  b+=T(X(n-1)+w,Y(rec.vals[n-1])-6,ldFmt(rec.vals[n-1],rec.unit),"s b a","end");
  lay.forEach(o=>{ const ty=H-B+14+o.row*26; b+=`<line x1="${o.cx.toFixed(1)}" y1="${Y(lo)+2}" x2="${o.cx.toFixed(1)}" y2="${ty-10}" class="la" style="stroke-width:1;opacity:.6"/>`+T(o.cx,ty,String(o.y),"s b",o.anchor)+T(o.cx,ty+11,o.t,"s a",o.anchor); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(rec.label)}, ${rec.years[0]} to ${rec.years[n-1]}">${b}</svg>`; }
function ldBarOut(rec){ const i=V4.ld.bar[rec.label]; if(i==null) return "Tap a bar to see that year."; const y=rec.years[i], v=rec.vals[i], pv=i?rec.vals[i-1]:null, m=rec.marks.find(x=>x[0]===y);
  return `<b>${y}: ${ldFmt(v,rec.unit)}</b>${pv!=null?` · ${v>=pv?"up":"down"} ${Math.abs((v/pv-1)*100).toFixed(0)}% on ${rec.years[i-1]}`:""}${m?` · ${esc(m[1])}`:""}`; }
function ldCompanyHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>${esc(rec.label)}</h3><figure class="dg trfig" id="ldFig">${ldCompanySVG(rec)}<figcaption><span class="lg"><i class="acc"></i>Year of a launch or turning point</span> <span class="lg"><i class="ink" style="opacity:.35"></i>Other years</span></figcaption></figure>
  <p class="small" id="ldOut" aria-live="polite">${ldBarOut(rec)}</p><p class="note">${esc(rec.note)}</p>${(rec.more||[]).map(B=>kcBlock(p,B)).join("")}
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
function ldCompareSVG(rows,unit,years){ const W=400,H=230,L=58,R=10,Tp=26,B=40, lo=1000, hi=1e6, Y=v=>Tp+(H-Tp-B)*(Math.log10(hi)-Math.log10(v))/(Math.log10(hi)-Math.log10(lo));
  let b=[[1e3,"₹1,000 cr"],[1e4,"₹10,000 cr"],[1e5,"₹1 lakh cr"],[1e6,"₹10 lakh cr"]].map(([v,t])=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===lo?.95:.4}"/>`+T(L-4,Y(v)+3,t,"s","end")).join("");
  rows.forEach(([name,a,c],k)=>{ const x0=L+22+k*166; [[a,"ink","opacity:.4",years[0]],[c,"acc","",years[1]]].forEach(([v,cl,st,yr],j)=>{ const x=x0+j*66;
      b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="54" height="${(Y(lo)-Y(v)).toFixed(1)}" rx="5" class="${cl} pp" style="${st};animation-delay:${((k*2+j)*.12).toFixed(2)}s"/>`+T(x+27,Y(v)-6,ldFmt(v,unit),"s b"+(j?" a":""),"middle")+T(x+27,Y(lo)+13,yr,"s","middle"); });
    b+=T(x0+60,H-8,name+": ×"+Math.round(c/a),"s b","middle"); });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tata Group revenue and market value in ${years[0]} and ${years[1]}, on a scale that multiplies by ten at each line">${b}</svg>`; }
function ldCompareHTML(p){ const rec=p.rec, tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p><div class="tstats trtiles">${rec.tiles.map(t=>tile(esc(t[0]),esc(t[1]))).join("")}</div>
  <h3>The group when he took over and when he retired</h3><figure class="dg trfig">${ldCompareSVG(rec.rows,rec.unit,rec.years)}<figcaption><span class="lg"><i class="ink" style="opacity:.4"></i>${esc(rec.years[0])}</span> <span class="lg"><i class="acc"></i>${esc(rec.years[1])}</span></figcaption></figure>
  <p class="note">${esc(rec.note)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
/* Jobs: the four-box grid */
function ldGridInner(B){ const on=V4.ld.grid;
  if(!on) return `<div class="ldtangle">${B.before.map((t,i)=>`<span class="ldchip" style="transform:rotate(${((i*37)%9)-4}deg)">${esc(t)}</span>`).join("")}</div>
    <p class="small">Dozens of models, and no simple answer to which one to buy.</p><div class="bwnav"><span></span><button type="button" class="btn" data-ldgrid="1">Apply his rule ›</button></div>`;
  const cell=(a,c)=>{ const x=B.after.find(r=>r[0]===a&&r[1]===c); return `<td><b>${esc(x?x[2]:"")}</b></td>`; };
  return `<div class="tw"><table class="t ldgrid"><thead><tr><th scope="col"><span class="vh">Where</span></th><th scope="col">Consumer</th><th scope="col">Pro</th></tr></thead><tbody>
    <tr><th scope="row">Desktop</th>${cell("Consumer","Desktop")}${cell("Pro","Desktop")}</tr><tr><th scope="row">Portable</th>${cell("Consumer","Portable")}${cell("Pro","Portable")}</tr></tbody></table></div>
    <div class="tstats trtiles"><div class="stat"><b>15 → 4</b><span>computer platforms, as The Register reported</span></div><div class="stat"><b>About 70%</b><span>of Apple's products cut</span></div></div>
    <div class="bwnav"><button type="button" data-ldgrid="0">‹ Show the tangle</button><span></span></div>`; }
function ldGridHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div id="ldGridBox">${ldGridInner(B)}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* stepper story, shared by all leaders */
function ldStoryInner(p,B){ const n=B.steps.length, i=Math.max(0,Math.min(n-1,V4.ld.story[p.id]||0)), s=B.steps[i];
  return `<div class="seg ldsteps" role="group" aria-label="Steps">${B.steps.map((x,k)=>`<button type="button" data-ldstep="${p.id}:${k}" class="${k===i?"on":""}" aria-pressed="${k===i}">${esc(x.y)}</button>`).join("")}</div>
    <div class="ldcard"><span class="ldy">${esc(s.y)}</span><b class="ldt">${esc(s.t)}</b>${s.v?`<span class="ldv">${esc(s.v)}</span>`:""}<p>${esc(s.h)}</p></div>
    <div class="bwnav"><button type="button" data-ldstep="${p.id}:${i-1}" ${i===0?"disabled":""}>‹ Back</button><span>Step ${i+1} of ${n}</span><button type="button" data-ldstep="${p.id}:${i+1}" ${i===n-1?"disabled":""}>Next ›</button></div>`; }
function ldStoryHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div id="ldStoryBox">${ldStoryInner(p,B)}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* Walton upgrade: tabbed fact charts (kchart), a statement table (ftable) and a drawn illustration (art) */
V4.kc = V4.kc || {tab:{}, sel:{}};
function kcFmt(v,f){ if(v==null||isNaN(v)) return "–"; const a=Math.abs(v), sg=v<0?"−":"";
  if(f==="m$") return sg+(a>=1000?"$"+(a/1000).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1})+"bn":"$"+a.toLocaleString("en-US",{maximumFractionDigits:a<100?1:0})+"m");
  if(f==="bn") return sg+(a/1000).toLocaleString("en-US",{minimumFractionDigits:1,maximumFractionDigits:1});
  if(f==="pct") return v.toFixed(1)+"%";
  if(f==="x") return v.toFixed(1)+"×";
  if(f==="usd") return "$"+v.toFixed(2);
  return Math.round(v).toLocaleString("en-US"); }
const kcFY=y=>Number.isInteger(y)?"FY"+y:String(Math.floor(y));
function kcFind(id){ const p=P(); if(!p) return null; const all=[...(p.sp||[]),...((p.rec&&p.rec.more)||[])]; return all.find(b=>b.id===id)||null; }
function kcGeo(B,S){ const W=400,H=214,L=50,R=12,Tp=22,Bt=28, n=S.y.length, bars=n<=12, y0=S.y[0], y1=S.y[n-1];
  const bw=(W-L-R)/n, X=bars?(i=>L+bw*i+bw/2):(i=>L+(W-L-R)*(S.y[i]-y0)/((y1-y0)||1));
  const LOG=!!S.log, lo=LOG?S.lo:(S.lo||0), auto=kcNice(Math.max(...S.v)), hi=LOG?S.hi:(S.hi||auto[1]);
  const f=v=>LOG?Math.log10(Math.max(v,lo)):v, Y=v=>Tp+(H-Tp-Bt)*(f(hi)-f(v))/(f(hi)-f(lo));
  return {W,H,L,R,Tp,Bt,n,bars,bw,X,Y,lo,hi,LOG,st:S.step||auto[0]}; }
function kcNice(m){ const raw=m*1.08/4, e=Math.pow(10,Math.floor(Math.log10(raw))), f=raw/e, st=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e; return [st,Math.ceil(m*1.08/st)*st]; }
function kcSVG(B,k){ const S=B.sets[k], G=kcGeo(B,S), {W,H,L,R,n,bars,bw,X,Y,lo,hi,LOG}=G, sel=V4.kc.sel[B.id+":"+k];
  let b="", grid=S.grid;
  if(!grid){ const st=G.st; grid=[]; for(let v=lo; v<=hi+1e-9; v+=st) grid.push([v,v===0?"0":kcFmt(v,S.f).replace(/\.0(?=bn|×|%)/,"")]); }
  b+=grid.map(([v,t])=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===lo?.95:.45}"/>`+T(L-5,Y(v)+4,t,"s","end")).join("");
  if(!bars){ const first=Math.ceil(S.y[0]/10)*10; for(let d=first; d<=S.y[n-1]; d+=10){ const i0=0, xx=L+(W-L-R)*(d-S.y[0])/((S.y[n-1]-S.y[0])||1); b+=`<line x1="${xx.toFixed(1)}" y1="${Y(hi)}" x2="${xx.toFixed(1)}" y2="${Y(lo)+4}" class="lr" style="opacity:.25"/>`+T(xx,G.H-8,String(d),"s","middle"); } }
  if(!bars&&B.era&&B.era>S.y[0]&&B.era<S.y[n-1]){ const ex=L+(W-L-R)*(B.era-S.y[0])/(S.y[n-1]-S.y[0]); b+=`<line x1="${ex.toFixed(1)}" y1="${G.Tp-6}" x2="${ex.toFixed(1)}" y2="${Y(lo)}" class="ln" style="stroke-dasharray:4 4;opacity:.55"/>`;
    if(B.eraL){ b+=T(ex-5,G.Tp-9,B.eraL[0],"s b","end")+T(ex+5,G.Tp-9,B.eraL[1],"s b","start"); } }
  if(bars){ S.v.forEach((v,i)=>{ const x=L+bw*i+bw*.16, w=bw*.68, y=Math.min(Y(v),Y(Math.max(lo,0))), h=Math.max(1,Math.abs(Y(Math.max(lo,0))-Y(v))), on=sel===i||(sel==null&&i===n-1);
      b+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" class="${on?"acc":"ink"} gy" style="${on?"":"opacity:.32;"}animation-delay:${(i*.04).toFixed(2)}s"/>`;
      b+=T(x+w/2,G.H-10,"’"+String(S.y[i]).slice(2),"s"+(on?" b a":""),"middle"); }); }
  else { const pts=S.y.map((y,i)=>[X(i),Y(S.v[i])]);
    let seg=`M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`, dash="";
    for(let i=1;i<n;i++){ const gap=S.y[i]-S.y[i-1]>1.5; if(gap){ dash+=`M${pts[i-1][0].toFixed(1)},${pts[i-1][1].toFixed(1)}L${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)}`; seg+=`M${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)}`; } else seg+=`L${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)}`; }
    const area=`M${pts[0][0].toFixed(1)},${Y(lo).toFixed(1)}`+pts.map(p=>`L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("")+`L${pts[n-1][0].toFixed(1)},${Y(lo).toFixed(1)}Z`;
    b+=`<path d="${area}" class="soft" style="opacity:.55"/><path d="${seg}" class="la dr" style="stroke-width:2.4;stroke-linejoin:round"/>`+(dash?`<path d="${dash}" class="la" style="stroke-width:1.6;stroke-dasharray:3 4;opacity:.7"/>`:"");
    if(S.dots) b+=pts.map(p=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2" class="acc"/>`).join("");
    const j=sel==null?n-1:sel, p=pts[j]; b+=`<line x1="${p[0].toFixed(1)}" y1="${G.Tp}" x2="${p[0].toFixed(1)}" y2="${Y(lo)}" class="ln" style="opacity:.35"/><circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4.5" class="acc" style="stroke:var(--card);stroke-width:2"/>`; }
  return `<svg viewBox="0 0 ${W} ${G.H}" role="img" aria-label="${esc(S.label)}, ${kcFY(S.y[0])} to ${kcFY(S.y[n-1])}" data-kcsvg="${esc(B.id)}:${k}">${b}</svg>`; }
function kcOut(B,k){ const S=B.sets[k], n=S.y.length, sel=V4.kc.sel[B.id+":"+k], i=sel==null?n-1:sel, y=S.y[i], v=S.v[i], pi=i>0?i-1:null;
  let ch=""; if(pi!=null){ const pv=S.v[pi], py=S.y[pi]; if(S.f==="pct"||S.f==="x") ch=` · ${v>=pv?"up":"down"} ${Math.abs(v-pv).toFixed(1)}${S.f==="pct"?" points":""} on ${kcFY(py)}`; else if(pv>0) ch=` · ${v>=pv?"up":"down"} ${Math.abs((v/pv-1)*100).toFixed(Math.abs(v/pv-1)<.1?1:0)}% on ${kcFY(py)}`; }
  return `<b>${y===1963?"1962":kcFY(y)}: ${kcFmt(v,S.f)}</b>${ch}${sel==null?` <span class="muted">· tap${n>12?" or drag":""} the chart to read other years</span>`:""}`; }
function kcInner(B){ const k=Math.min(V4.kc.tab[B.id]||0,B.sets.length-1), S=B.sets[k];
  return `<div class="seg ldsteps kctabs" role="group" aria-label="Choose a chart">${B.sets.map((s,j)=>`<button type="button" data-kct="${esc(B.id)}:${j}" class="${j===k?"on":""}" aria-pressed="${j===k}">${esc(s.tab)}</button>`).join("")}</div>
    <figure class="dg trfig kcfig"><div class="hvh">${esc(S.label)}</div>${kcSVG(B,k)}</figure>
    <p class="small kcout" aria-live="polite">${kcOut(B,k)}</p>${S.note?`<p class="note">${esc(S.note)}</p>`:""}`; }
function kchartHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3>${B.text?`<p>${esc(B.text)}</p>`:""}<div id="kcBox-${esc(B.id)}" class="kcbox">${kcInner(B)}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function ftableHTML(p,B){ const N=B.cols.length;
  const head=`<tr><th scope="col">${B.corner?esc(B.corner):`<span class="vh">Line</span>`}</th>${B.cols.map(c=>`<th scope="col">${esc(c)}</th>`).join("")}</tr>`;
  const body=B.rows.map(r=>r.sec?`<tr class="ftsec"><th colspan="${N+1}" scope="colgroup">${esc(r.sec)}</th></tr>`:`<tr><th scope="row">${esc(r.l)}</th>${r.v.map(v=>`<td>${kcFmt(v,r.f)}</td>`).join("")}</tr>`).join("");
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3>${B.text?`<p>${esc(B.text)}</p>`:""}<div class="ftw" tabindex="0" role="region" aria-label="${esc(B.title)}, slides sideways"><table class="ft${B.narrow?" ftn":""}"><thead>${head}</thead><tbody>${body}</tbody></table></div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function artHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><figure class="dg wart">${B.svg}<figcaption>${esc(B.cap||"")}</figcaption></figure>`; }
function kcBlock(p,B){ return B.k==="kchart"?kchartHTML(p,B):B.k==="ftable"?ftableHTML(p,B):B.k==="art"?artHTML(p,B):""; }
function kcRedraw(id){ const B=kcFind(id), box=document.getElementById("kcBox-"+id); if(B&&box) box.innerHTML=kcInner(B); }
function kcScrub(svgEl,clientX){ const [id,k]=svgEl.dataset.kcsvg.split(":"), B=kcFind(id); if(!B) return; const S=B.sets[+k], G=kcGeo(B,S), r=svgEl.getBoundingClientRect(); if(!r.width) return;
  const vx=(clientX-r.left)/r.width*G.W; let best=0, bd=1e9; for(let i=0;i<G.n;i++){ const d=Math.abs(G.X(i)-vx); if(d<bd){ bd=d; best=i; } }
  const key=id+":"+k; if(V4.kc.sel[key]===best) return; V4.kc.sel[key]=best; const box=document.getElementById("kcBox-"+id); if(!box) return;
  const fig=box.querySelector("svg[data-kcsvg]"); if(fig) fig.outerHTML=kcSVG(B,+k).replace('class="la dr"','class="la"').replace(/ gy"/g,'"'); const o=box.querySelector(".kcout"); if(o) o.innerHTML=kcOut(B,+k); }
(function(){ let down=null;
  document.addEventListener("pointerdown",e=>{ const s=e.target.closest&&e.target.closest("svg[data-kcsvg]"); if(!s) return; down=s.dataset.kcsvg; kcScrub(s,e.clientX); });
  document.addEventListener("pointermove",e=>{ if(!down) return; const s=document.querySelector(`svg[data-kcsvg="${down}"]`); if(s) kcScrub(s,e.clientX); });
  ["pointerup","pointercancel"].forEach(t=>document.addEventListener(t,()=>{ down=null; })); })();
Object.assign(DIAG,{
  appleloss(){ const Y0=96, k=0.06; let b=`<line x1="40" y1="${Y0}" x2="360" y2="${Y0}" class="lr"/>`;
    b+=`<rect x="100" y="${Y0}" width="70" height="${1040*k}" rx="6" class="bad pp"/>`+T(135,Y0+1040*k+16,"−$1.04bn","b","middle")+T(135,Y0-8,"year to Sept 1997","s","middle");
    b+=`<rect x="230" y="${Y0-309*k}" width="70" height="${309*k}" rx="6" class="acc pp" ${delay(1)}/>`+T(265,Y0-309*k-8,"+$309m","b a","middle")+T(265,Y0+16,"year to Sept 1998","s","middle");
    return svg(180,b); },
  grid(){ const C=[["Consumer",""],["Pro",""]], cells=[["iMac","iBook"],["Power Mac G3","PowerBook G3"]]; let b="";
    b+=T(170,22,"Consumer","s b","middle")+T(310,22,"Pro","s b","middle")+T(84,72,"Desktop","s b","end")+T(84,142,"Portable","s b","end");
    cells.forEach((col,ci)=>col.forEach((t,ri)=>{ const x=100+ci*140, y=34+ri*70; b+=`<rect x="${x}" y="${y}" width="130" height="62" rx="10" class="${ci?"soft":"acc"} pp" ${delay(ci*2+ri)}/>`+T(x+65,y+36,t,"b"+(ci?"":" w"),"middle"); }));
    return svg(176,b); },
  applegrowth(){ const v=[7.1,5.9,6.1,8.0,5.4,5.7,6.2,8.3,13.9,19.3,24.6,37.5,42.9,65.2,108.2], m={1:"iMac",4:"iPod",6:"iTunes",10:"iPhone",13:"iPad"}, X=i=>30+i*24, Y=x=>150-x*1.2; let b=`<line x1="24" y1="150" x2="390" y2="150" class="lr"/>`;
    v.forEach((x,i)=>{ b+=`<rect x="${X(i)}" y="${Y(x).toFixed(1)}" width="17" height="${(150-Y(x)).toFixed(1)}" rx="2" class="${m[i]?"acc":"ink"} pp" style="${m[i]?"":"opacity:.35;"}animation-delay:${(i*.04).toFixed(2)}s"/>`; if(m[i]) b+=T(X(i)+8.5,166+(i%2?0:12),m[i],"s b a","middle"); });
    b+=T(X(0)+8.5,Y(7.1)-6,"$7.1bn","s b","start")+T(X(14)+17,Y(108.2)-6,"$108bn","s b a","end")+T(X(0),196,"1997","s")+T(X(14)+17,196,"2011","s","end");
    return svg(204,b); },
  amzgrowth(){ const v=[148,610,1640,2762,3122,3933,5264,6921,8490,10711,14835,19166,24509,34204,48077,61093,74452,88988,107006,135987,177866,232887,280522,386064], X=i=>40+i*15, Y=x=>160-(Math.log10(x)-2)*36;
    let b=[[100,"$100m"],[1000,"$1bn"],[1e4,"$10bn"],[1e5,"$100bn"]].map(([x,t])=>`<line x1="40" y1="${Y(x).toFixed(1)}" x2="392" y2="${Y(x).toFixed(1)}" class="lr" style="opacity:.4"/>`+T(36,Y(x)+3,t,"s","end")).join("");
    b+=`<polyline points="${v.map((x,i)=>`${X(i)},${Y(x).toFixed(1)}`).join(" ")}" fill="none" class="ln fd" style="stroke-width:2.6"/>`;
    [[0,"1997: $148m","start",10,6],[6,"2003: first profit","start",8,16],[23,"2020: $386bn","end",4,-10]].forEach(([i,t,a,dx,dy],k)=>{ b+=`<circle cx="${X(i)}" cy="${Y(v[i]).toFixed(1)}" r="5" class="acc pp" ${delay(k)}/>`+T(X(i)+dx,Y(v[i])+dy,t,"s b",a); });
    return svg(180,b); },
  amzloss(){ const R=[["2000","−$1.41bn","loss in the","dot-com bust","bad"],["2003","+$35m","its first","profitable year","soft"],["2020","+$21.3bn","a record","profit","acc"]]; let b="";
    R.forEach(([y,v,t1,t2,c],i)=>{ const x=8+i*132, w=c==="soft"?"":" w"; b+=`<rect x="${x}" y="14" width="124" height="104" rx="12" class="${c} pp" ${delay(i)}/>`+T(x+62,40,y,"s b"+w,"middle")+T(x+62,72,v,"dsp b"+w,"middle")+T(x+62,96,t1,"s"+w,"middle")+T(x+62,109,t2,"s"+w,"middle"); });
    return svg(132,b); },
  tatarev(){ return ldCompareSVG([["Revenue",10000,475721],["Market value",7943,462000]],"₹ crore",["1991","2011-12"]); },
  tatadeals(){ const R=[["2000","Tetley","£271m","Tata Tea","first leap abroad"],["2007","Corus","$11.3–12.9bn","Tata Steel","overpaid, he said"],["2008","Jaguar Land Rover","$2.3bn","Tata Motors","revived under Tata"]]; let b="";
    R.forEach(([y,n,v,o,t],i)=>{ const x=8+i*132, c=i===1?"soft":"acc", w=i===1?"":" w"; b+=`<rect x="${x}" y="10" width="124" height="128" rx="12" class="${c} pp" ${delay(i)}/>`+T(x+62,32,y,"s b"+w,"middle")+T(x+62,56,n.length>12?"Jaguar":n,"b"+w,"middle")+(n.length>12?T(x+62,72,"Land Rover","b"+w,"middle"):"")+T(x+62,96,v,"b"+w,"middle")+T(x+62,114,o,"s"+w,"middle")+T(x+62,128,t,"s"+w,"middle"); });
    return svg(148,b); },
  tatatrust(){ const cx=120, cy=92, r=72, a=0.66*2*Math.PI, x=cx+r*Math.sin(a), y=cy-r*Math.cos(a);
    let b=`<circle cx="${cx}" cy="${cy}" r="${r}" class="soft"/><path d="M${cx},${cy} L${cx},${cy-r} A${r},${r} 0 1 1 ${x.toFixed(1)},${y.toFixed(1)} Z" class="acc pp"/>`;
    b+=T(cx+22,cy+8,"~66%","dsp b w","middle")+`<rect x="226" y="54" width="14" height="14" rx="3" class="acc"/>`+T(246,66,"Tata Trusts (charities)","s b")+`<rect x="226" y="104" width="14" height="14" rx="3" class="soft"/>`+T(246,116,"Other shareholders","s b");
    return svg(184,b); },
});
/* ---------- leaders batch 2: Grove's door test, Walton's price lesson (added 29 Nov 2026) ---------- */
V4.ld.doorS = V4.ld.doorS||{}; V4.ld.price = V4.ld.price||1.20;
function doorInner(B){ const out=!!V4.ld.doorS[B.id], L=B.lbl||["Inside, attached","Back in, as a newcomer"], Bt=B.btn||["Walk out and come back in ›","‹ Go back inside"], V=B.verdict||["Seen from inside, every reason to stay feels important.","The decision he and Gordon Moore made in 1985: leave the memory business and bet Intel on microprocessors."];
  return `<div class="doorwrap"><div class="doorside ${out?"dim":""}"><b>${esc(L[0])}</b><ul>${B.inside.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></div>
    <div class="doorside ${out?"":"dim"}"><b>${esc(L[1])}</b>${out?`<ul>${B.outside.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:`<p class="small">${esc(B.wait||"Walk out of the door to see.")}</p>`}</div></div>
    <p class="verdict">${esc(out?V[1]:V[0])}</p>
    <div class="bwnav">${out?`<button type="button" data-lddoor="0">${esc(Bt[1])}</button><span></span>`:`<span></span><button type="button" class="btn" data-lddoor="1">${esc(Bt[0])}</button>`}</div>`; }
function doorHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div id="ldDoorBox">${doorInner(B)}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* ---------- leaders batch 3: Chouinard's jacket years; Nadella and Chouinard diagrams (added 29 Nov 2026) ---------- */
V4.ld.jk = V4.ld.jk||3;
const JK_W=135, JK_C=9.07, JK_SPAN=12;
function jkSVG(y){ const W=400,H=110,L=10,R=10, n=Math.ceil(JK_SPAN/y), X=v=>L+(W-L-R)*v/JK_SPAN; let b=`<line x1="${L}" y1="78" x2="${W-R}" y2="78" class="lr"/>`;
  for(let k=0;k<=JK_SPAN;k+=2) b+=`<line x1="${X(k).toFixed(1)}" y1="76" x2="${X(k).toFixed(1)}" y2="82" class="lr"/>`+T(X(k),96,k===0?"year 0":String(k),"s",k===0?"start":k===JK_SPAN?"end":"middle");
  for(let i=0;i<n;i++){ const a=X(i*y), w=Math.min(X((i+1)*y),X(JK_SPAN))-a, cx=a+w/2, s=Math.min(1,Math.max(.45,w/48));
    b+=`<rect x="${(a+1.5).toFixed(1)}" y="20" width="${(w-3).toFixed(1)}" height="50" rx="6" class="${i%2?"ink":"acc"} pp" style="opacity:${i%2?.22:.32};animation-delay:${(i*.05).toFixed(2)}s"/>`;
    b+=`<path transform="translate(${cx.toFixed(1)},45) scale(${s.toFixed(2)})" d="M-14,-16 L-6,-20 Q0,-15 6,-20 L14,-16 L20,-4 L13,0 L12,-6 L12,20 L-12,20 L-12,-6 L-13,0 L-20,-4 Z" class="acc"/>`; }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${n} jackets over 12 years, keeping each for ${y} year${y>1?"s":""}">${b}</svg>`; }
function jkInner(){ const y=Math.max(1,Math.min(12,+V4.ld.jk||3)), n=Math.ceil(JK_SPAN/y);
  const verdict = y<=1 ? "A new jacket every year: twelve jackets' worth of water and carbon in 12 years." : y<=3 ? "Typical of quick replacing: several jackets, and the cost of making each one repeated." : y<=6 ? "Keeping it longer halves or thirds the cost for each year you wear it." : "His side of the slider: repair it, keep it, and the making cost is spread over many years.";
  return `<figure class="dg trfig">${jkSVG(y)}<figcaption><span class="lg"><i class="acc"></i>One jacket, kept ${y} year${y>1?"s":""}</span></figcaption></figure>
  <div class="tstats trtiles">${[[Math.round(JK_W/y)+" litres","water per year of wear"],[(JK_C/y).toFixed(1)+" kg","carbon dioxide per year of wear"],[String(n),`jacket${n>1?"s":""} bought in 12 years (${(n*JK_W).toLocaleString("en-GB")} litres in all)`]].map(t=>`<div class="stat"><b>${t[0]}</b><span>${t[1]}</span></div>`).join("")}</div>
  <p class="verdict">${verdict}</p>`; }
function jacketHTML(p,B){ const v=V4.ld.jk; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="jk-y">Keep each jacket: <b id="jkv">${v} year${v>1?"s":""}</b></label><input id="jk-y" type="range" min="1" max="12" step="1" value="${v}"></div>
  <div id="jkBox">${jkInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  nadcap(){ const bars=[["Feb 2014","$0.3tn",0.3],["Apr 2019","$1tn",1],["Feb 2024","$3tn",3.06],["Jul 2025","$4tn",4]], Y=v=>130-v*27; let b=`<line x1="40" y1="130" x2="370" y2="130" class="lr"/>`;
    bars.forEach(([d,t,v],i)=>{ const x=58+i*80; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="56" height="${(130-Y(v)).toFixed(1)}" rx="6" class="${i?"acc":"ink"} pp" style="${i?"":"opacity:.35;"}animation-delay:${(i*.15).toFixed(2)}s"/>`+T(x+28,Y(v)-7,t,"s b"+(i?" a":""),"middle")+T(x+28,146,d,"s","middle"); });
    return svg(156,b); },
  nadrival(){ const edge=(cx,cy,r,x,y)=>{ const dx=x-cx, dy=y-cy, d=Math.hypot(dx,dy), k=Math.min(30/Math.max(Math.abs(dx),.01),10/Math.max(Math.abs(dy),.01),1); return [cx+dx*r/d, cy+dy*r/d, x-dx*k, y-dy*k]; };
    let b=T(95,18,"Before: Windows at the centre","s b","middle")+T(305,18,"After: wherever customers are","s b a","middle");
    const L=[["Office",95,36],["Phones",40,124],["Servers",150,124]], R=[["iPad",305,36],["Android",242,70],["Linux",368,70],["Windows",250,128],["Mac",360,128]];
    L.forEach(([t,x,y])=>{ const [a,c,d,e]=edge(95,84,34,x,y); b+=`<line x1="${a.toFixed(1)}" y1="${c.toFixed(1)}" x2="${d.toFixed(1)}" y2="${e.toFixed(1)}" class="ln" style="opacity:.4"/>`; });
    R.forEach(([t,x,y])=>{ const [a,c,d,e]=edge(305,84,30,x,y); b+=`<line x1="${a.toFixed(1)}" y1="${c.toFixed(1)}" x2="${d.toFixed(1)}" y2="${e.toFixed(1)}" class="la" style="opacity:.55"/>`; });
    b+=`<circle cx="95" cy="84" r="34" class="ink" style="opacity:.18"/>`+T(95,88,"Windows","s b","middle");
    L.forEach(([t,x,y])=>{ b+=`<rect x="${x-30}" y="${y-11}" width="60" height="20" rx="10" class="ink" style="opacity:.12"/>`+T(x,y+3,t,"s","middle"); });
    b+=`<circle cx="305" cy="84" r="30" class="acc pp" style="opacity:.3"/>`+T(305,80,"Office","s b","middle")+T(305,93,"+ Azure","s","middle");
    R.forEach(([t,x,y],i)=>{ b+=`<rect x="${x-30}" y="${y-11}" width="60" height="20" rx="10" class="acc pp" style="opacity:.22;animation-delay:${(i*.08).toFixed(2)}s"/>`+T(x,y+3,t,"s","middle"); });
    return svg(150,b); },
  chopiton(){ let b=T(100,18,"Piton: hammered in","s b","middle")+T(300,18,"Chock: placed by hand","s b a","middle");
    [[100,"ink"],[300,"acc"]].forEach(([x])=>{ b+=`<path d="M${x-40},30 L${x-8},30 L${x-14},140 L${x-40},140 Z M${x+40},30 L${x+8},30 L${x+14},140 L${x+40},140 Z" class="ink" style="opacity:.22"/>`; });
    b+=`<path d="M100,60 L132,66 L132,72 L104,74 Z" class="ink"/><circle cx="137" cy="69" r="5" fill="none" class="ln" style="stroke-width:2"/>`;
    [[92,94],[90,108],[94,121]].forEach(([x,y])=>{ b+=`<path d="M${x},${y} l14,4" class="ln" style="stroke-width:2;opacity:.6"/>`; });
    b+=T(100,158,"scars left in the rock","s","middle");
    b+=`<path d="M290,64 L310,64 L306,86 L294,86 Z" class="acc pp"/><path d="M300,64 Q300,48 318,44" fill="none" class="la" style="stroke-width:2"/>`+T(300,158,"lifted out; the rock is unharmed","s a","middle");
    return svg(166,b); },
  chown(){ let b=`<rect x="140" y="8" width="120" height="28" rx="8" class="ink" style="opacity:.14"/>`+T(200,26,"The Chouinard family","s b","middle");
    b+=`<path d="M200,36 L110,64 M200,36 L290,64" class="ln" style="opacity:.5"/>`+T(200,56,"gave","s","middle");
    b+=`<rect x="30" y="64" width="160" height="40" rx="8" class="ink" style="opacity:.14"/>`+T(110,80,"Patagonia Purpose Trust","s b","middle")+T(110,95,"2% of shares, all the votes","s","middle");
    b+=`<rect x="210" y="64" width="160" height="40" rx="8" class="acc pp" style="opacity:.3"/>`+T(290,80,"Holdfast Collective","s b","middle")+T(290,95,"98% of shares, no votes","s","middle");
    b+=`<rect x="160" y="142" width="130" height="28" rx="8" class="ink" style="opacity:.1"/>`+T(225,160,"Patagonia's profits","s b","middle");
    b+=`<path d="M270,142 L285,112" class="la" style="stroke-width:2"/><path d="M287,106 l-7,7 l9,3 z" class="acc"/>`+T(292,118,"dividend:","s a","start")+T(292,130,"profits not","s a","start")+T(292,142,"reinvested","s a","start");
    b+=`<path d="M110,104 L110,120" class="ln" style="opacity:.5"/>`+T(110,132,"elects the board,","s","middle")+T(110,144,"guards the values","s","middle");
    return svg(176,b); },
  murrisk(){ const bars=[["1995: one client","25%",25,"in his telling"],["2005 plan: cap per client","10%",10,"most from any one client"]], Y=v=>132-v*4; let b=`<line x1="40" y1="132" x2="370" y2="132" class="lr"/>`;
    bars.forEach(([d,t,v,s2],i)=>{ const x=90+i*150; b+=`<rect x="${x}" y="${Y(v)}" width="80" height="${132-Y(v)}" rx="6" class="${i?"acc":"ink"} pp" style="${i?"":"opacity:.35;"}animation-delay:${(i*.2).toFixed(2)}s"/>`+T(x+40,Y(v)-7,t,"s b"+(i?" a":""),"middle")+T(x+40,148,d,"s b","middle")+T(x+40,161,s2,"s","middle"); });
    return svg(170,b); },
  murmile(){ const bars=[["FY1999","$121m",121],["FY2002","$545m",545],["FY2004","$1.06bn",1063],["FY2017","$10.2bn",10208],["FY2026","$20.2bn",20158]], lo=100, hi=1e5, Y=v=>132-110*(Math.log10(v)-Math.log10(lo))/(Math.log10(hi)-Math.log10(lo));
    let b=[[100,"$100m"],[1000,"$1bn"],[1e4,"$10bn"]].map(([v,t])=>`<line x1="52" y1="${Y(v).toFixed(1)}" x2="390" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v===lo?.95:.35}"/>`+T(48,Y(v)+3,t,"s","end")).join("");
    bars.forEach(([d,t,v],i)=>{ const x=66+i*66; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="46" height="${(132-Y(v)).toFixed(1)}" rx="5" class="${i===4?"acc":"ink"} pp" style="${i===4?"":"opacity:.35;"}animation-delay:${(i*.12).toFixed(2)}s"/>`+T(x+23,Y(v)-6,t,"s b"+(i===4?" a":""),"middle")+T(x+23,148,d,"s","middle"); });
    return svg(156,b); },
  kuranand(){ const box=(x,y,w,t,s2,cl)=>`<rect x="${x}" y="${y}" width="${w}" height="30" rx="8" class="${cl}" style="opacity:${cl==="acc pp"?.3:.14}"/>`+T(x+w/2,y+13,t,"s b","middle")+T(x+w/2,y+25,s2,"s","middle");
    let b=box(130,4,140,"State federation","markets it as Amul","acc pp")+box(110,52,180,"District union","processes the milk","ink")+box(90,100,220,"Village society","collects the milk","ink");
    b+=box(70,148,260,"Farmers","own every level","ink");
    [[148,130],[100,82],[52,34]].forEach(([y1,y2])=>{ b+=`<path d="M150,${y1} L150,${y2+2}" class="ln" style="opacity:.55"/><path d="M146,${y2+8} l4,-7 l4,7 z" class="ink" style="opacity:.6"/>`; b+=`<path d="M250,${y2} L250,${y1-2}" class="la" style="opacity:.7"/><path d="M246,${y1-8} l4,7 l4,-7 z" class="acc"/>`; });
    b+=T(140,44,"milk","s","end")+T(260,44,"money","s a","start");
    return svg(182,b); },
  kurflood(){ const bars=[["1950-51","17.0",17.0],["1968-69","21.2",21.2],["1996-97","69.1",69.1],["2024-25","247.87",247.87]], Y=v=>132-v*0.45; let b=`<line x1="40" y1="132" x2="370" y2="132" class="lr"/>`;
    bars.forEach(([d,t,v],i)=>{ const x=58+i*80; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="56" height="${(132-Y(v)).toFixed(1)}" rx="6" class="${i===3?"acc":"ink"} pp" style="${i===3?"":"opacity:.35;"}animation-delay:${(i*.15).toFixed(2)}s"/>`+T(x+28,Y(v)-7,t,"s b"+(i===3?" a":""),"middle")+T(x+28,148,d,"s","middle"); });
    b+=`<path d="M172,${(Y(21.2)-22).toFixed(1)} L240,${(Y(69.1)-22).toFixed(1)}" class="la" style="stroke-dasharray:3 3;opacity:.6"/>`+T(206,Y(69.1)-34,"Operation Flood","s a","middle");
    return svg(156,b); },
});
/* ---------- leaders batch 5: Inamori's equation, Matsushita's 250-year plan, and four diagrams (added 29 Nov 2026) ---------- */
V4.ld.eq = V4.ld.eq||{a:60,e:70,b:60}; V4.ld.pl = V4.ld.pl||2026;
function eqInner(){ const {a,e,b}=V4.ld.eq, r=a*e*b, pct=r/1e6*100, W=400, H=96, mid=W/2, X=v=>mid+(W/2-12)*v/100;
  let g=`<line x1="12" y1="46" x2="${W-12}" y2="46" class="lr"/><line x1="${mid}" y1="30" x2="${mid}" y2="62" class="ln" style="opacity:.5"/>`+T(12,80,"−100%","s","start")+T(mid,80,"0","s","middle")+T(W-12,80,"+100%","s","end");
  g+=`<rect x="${Math.min(mid,X(pct)).toFixed(1)}" y="36" width="${Math.abs(X(pct)-mid).toFixed(1)}" height="20" rx="4" class="${r<0?"ink":"acc"} pp" style="${r<0?"opacity:.55":""}"/>`;
  const verdict = r<0 ? "A negative attitude turns talent and effort into harm: the result is below zero." : pct>=50 ? "A strong result: a good attitude multiplies effort and ability." : a<30 ? "Talent and effort are held back by a weak attitude. Raise attitude and watch the bar." : "Respectable. In his view, effort and attitude can make up for ordinary ability.";
  return `<figure class="dg trfig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Result ${pct.toFixed(0)} per cent of the best possible">${g}</svg></figure>
  <div class="tstats trtiles"><div class="stat"><b>${(r>0?"+":"")+r.toLocaleString("en-GB")}</b><span>attitude × effort × ability</span></div><div class="stat"><b>${(pct>0?"+":"")+pct.toFixed(0)}%</b><span>of the best possible (1,000,000)</span></div></div>
  <p class="verdict">${verdict}</p>`; }
function eqHTML(p,B){ const v=V4.ld.eq, row=(k,l,mn)=>`<div class="qcrow"><label for="eq-${k}">${l}: <b id="eqv-${k}">${(k==="a"&&v[k]>0?"+":"")+v[k]}</b></label><input id="eq-${k}" type="range" min="${mn}" max="100" step="5" value="${v[k]}"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>${row("a","Attitude",-100)}${row("e","Effort",0)}${row("b","Ability",0)}<div id="eqBox">${eqInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function planInner(){ const y=Math.max(1932,Math.min(2181,+V4.ld.pl||2026)), off=y-1932, sec=Math.floor(off/25), k=off%25+1, ph=k<=10?"building":k<=20?"activity":"contribution", W=400, H=92, L=10, R=10, X=i=>L+(W-L-R)*i/250;
  let g="";
  for(let i=0;i<10;i++){ const x=X(i*25), w=X(25)-X(0); [[0,10,"ink",.16],[10,20,"ink",.28],[20,25,"acc",.4]].forEach(([a,b2,cl,o])=>{ g+=`<rect x="${(X(i*25+a)+.5).toFixed(1)}" y="22" width="${(X(b2)-X(a)-1).toFixed(1)}" height="30" class="${cl}" style="opacity:${i===sec?o+.35:o}"/>`; });
    if(i===sec) g+=`<rect x="${x.toFixed(1)}" y="20" width="${w.toFixed(1)}" height="34" fill="none" class="la" style="stroke-width:2"/>`;
    g+=T(x+w/2,68,String(i+1),"s"+(i===sec?" b a":""),"middle"); }
  g+=`<path d="M${X(off+.5).toFixed(1)},14 l-5,-8 l10,0 z" class="acc"/>`+T(L,88,"1932","s","start")+T(W-R,88,"2182","s","end");
  const s0=1932+25*sec;
  return `<figure class="dg trfig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Year ${y}: period ${sec+1} of 10, year ${k} of 25">${g}</svg><figcaption><span class="lg"><i class="ink" style="opacity:.2"></i>Building, 10 years</span> <span class="lg"><i class="ink" style="opacity:.35"></i>Activity, 10 years</span> <span class="lg"><i class="acc" style="opacity:.5"></i>Contribution, 5 years</span></figcaption></figure>
  <div class="tstats trtiles"><div class="stat"><b>${sec+1} of 10</b><span>period (${s0} to ${s0+25})</span></div><div class="stat"><b>${k} of 25</b><span>year within the period</span></div><div class="stat"><b>${ph[0].toUpperCase()+ph.slice(1)}</b><span>the stage of this period</span></div></div>
  <p class="verdict">${y<1957?"The first period, which began with his 1932 announcement.":y<1990?"Still within his lifetime: he died in 1989, in the plan's third period.":y<2027?"After his death: the plan is now carried by later generations.":"Far beyond anyone alive today. He said the plan should continue even after 250 years."}</p>`; }
function planHTML(p,B){ const v=V4.ld.pl; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="pl-y">Year: <b id="plv">${v}</b></label><input id="pl-y" type="range" min="1932" max="2181" step="1" value="${v}"></div>
  <div id="plBox">${planInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
/* ---------- leaders batch 6: Honda's failure cards, Morita's 1955 choice, and four diagrams (added 30 Nov 2026) ---------- */
V4.ld.flip = V4.ld.flip||{}; V4.ld.fork = (V4.ld.fork===undefined)?null:V4.ld.fork;
function vsLine(pid){ const L=(typeof VSL!=="undefined"&&VSL[pid])||[]; if(!L.length) return ""; return `<p class="vsline"><b>Head to head:</b> ${L.map(([s,n])=>`<a href="https://alienspacex.com/vs/${s}.html" target="_top">vs ${esc(n)}</a>`).join(" · ")}</p>`; }
function flipInner(B){ const FS=(V4.ld.flipS=V4.ld.flipS||{}), st=FS[B.id||"_"]||(FS[B.id||"_"]={}), n=B.items.filter((_,i)=>st[i]).length, V=B.verdicts||["","",""];
  return `<div class="flipgrid">${B.items.map((it,i)=>{ const on=!!st[i]; return `<button type="button" class="flipc${on?" on":""}" data-ldflip="${i}" aria-pressed="${on}"><span class="fy">${esc(it.y)}</span>${on?`<span class="fb"><i>${esc(B.backLbl||"What came next")}</i>${esc(it.b)}</span>`:`<span class="ff">${esc(it.f)}</span><span class="ft">${esc(B.nextLbl||"What next? ›")}</span>`}</button>`; }).join("")}</div>
  <div class="tstats trtiles"><div class="stat"><b>${n} of ${B.items.length}</b><span>${esc(B.statLbl||"failures turned over")}</span></div></div>
  <p class="verdict">${esc(n===0?V[0]:n<B.items.length?V[1]:V[2])}</p>`; }
function flipHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div id="ldFlipBox">${flipInner(B)}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function forkInner(B){ const c=V4.ld.fork;
  const btns=`<div class="forkbtns">${B.opts.map((o,i)=>`<button type="button" class="${c===i?"btn":""}" data-ldfork="${i}" aria-pressed="${c===i}">${esc(o.btn)}</button>`).join("")}</div>`;
  if(c===null) return btns+`<p class="verdict">Pick one to see where it leads.</p>`;
  const o=B.opts[c]; return btns+`<div class="forkout${c===1?" real":""}"><b>${esc(o.head)}</b><ol>${o.lines.map(l=>`<li>${esc(l)}</li>`).join("")}</ol></div><p class="verdict">${esc(o.verdict)}</p>`; }
function forkHTML(p,B){ return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div id="ldForkBox">${forkInner(B)}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  hhpair(){ let b=`<rect x="14" y="26" width="170" height="104" rx="14" class="acc pp" style="opacity:.2"/><rect x="216" y="26" width="170" height="104" rx="14" class="ink pp" style="opacity:.14;animation-delay:.15s"/>`;
    b+=T(99,18,"Soichiro Honda","s b a","middle")+T(301,18,"Takeo Fujisawa","s b","middle");
    b+=T(99,48,"the maker","s b","middle")+T(301,48,"the seller","s b","middle");
    ["engines","design","racing","the factory floor"].forEach((t,i)=>{ b+=T(99,70+i*15,t,"s","middle"); });
    ["sales","money","the organisation","dealers"].forEach((t,i)=>{ b+=T(301,70+i*15,t,"s","middle"); });
    b+=`<path d="M186,78 L214,78" class="la" style="stroke-width:2"/>`+T(200,148,"one company, 25 years together (1949 to 1973)","s","middle");
    return svg(156,b); },
  hhcub(){ const bars=[["1961","1m",1],["1974","10m",10],["1992","20m",20],["2005","50m",50],["2008","60m",60],["2017","100m",100]], Z=128, Y=v=>Z-v*1.0; let b=`<line x1="24" y1="${Z}" x2="384" y2="${Z}" class="lr"/>`;
    bars.forEach(([d,t,v],i)=>{ const x=36+i*58; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="42" height="${(Z-Y(v)).toFixed(1)}" rx="5" class="${i===5?"acc":"ink"} pp" style="${i===5?"":"opacity:.35;"}animation-delay:${(i*.12).toFixed(2)}s"/>`+T(x+21,Y(v)-6,t,"s b"+(i===5?" a":""),"middle")+T(x+21,Z+14,d,"s","middle"); });
    b+=T(36,14,"Launched 1958","s","start");
    return svg(150,b); },
  morbrand(){ let b=`<rect x="14" y="26" width="178" height="106" rx="14" class="ink pp" style="opacity:.14"/><rect x="208" y="26" width="178" height="106" rx="14" class="acc pp" style="opacity:.2;animation-delay:.15s"/>`;
    b+=T(103,18,"Their name on your radio","s b","middle")+T(297,18,"Sony on the radio","s b a","middle");
    ["Big order, cash now","The buyer sets the price","The buyer owns the customer","Easily replaced"].forEach((t,i)=>{ b+=T(103,52+i*20,t,"s","middle"); });
    ["No sale at first","Customers ask for you","You can charge more","The name keeps its value"].forEach((t,i)=>{ b+=T(297,52+i*20,t,"s","middle"); });
    return svg(140,b); },
  morwalk(){ const bars=[["July 1979","3,000 sold",3000],["First run","30,000 made",30000],["First 7 months","140,000 sold",140000]], Z=118, Y=v=>Z-v/140000*92; let b=`<line x1="30" y1="${Z}" x2="380" y2="${Z}" class="lr"/>`;
    bars.forEach(([d,t,v],i)=>{ const x=60+i*110; b+=`<rect x="${x}" y="${Y(v).toFixed(1)}" width="70" height="${Math.max(2,Z-Y(v)).toFixed(1)}" rx="6" class="${i===2?"acc":"ink"} pp" style="${i===2?"":"opacity:.4;"}animation-delay:${(i*.15).toFixed(2)}s"/>`+T(x+35,Math.min(Y(v),Z-2)-6,t,"s b"+(i===2?" a":""),"middle")+T(x+35,Z+14,d,"s","middle"); });
    b+=T(205,156,"The first 30,000 sold out in under three months","s","middle");
    return svg(164,b); },
});
Object.assign(DIAG,{
  inaamoeba(){ let b=T(95,18,"One big company","s b","middle")+T(300,18,"Many amoebas","s b a","middle");
    b+=`<rect x="35" y="30" width="120" height="96" rx="10" class="ink" style="opacity:.16"/>`+T(95,74,"Results seen","s","middle")+T(95,88,"only at the top","s","middle");
    const pos=[[240,40],[290,36],[340,44],[228,78],[278,74],[330,82],[365,70],[250,112],[300,110],[350,114]];
    pos.forEach(([x,y],i)=>{ b+=`<ellipse cx="${x}" cy="${y}" rx="20" ry="13" class="acc pp" style="opacity:.3;animation-delay:${(i*.05).toFixed(2)}s"/>`; });
    b+=T(300,146,"each: (sales − costs) ÷ hours","s a","middle");
    return svg(156,b); },
  inajal(){ const bars=[["FY2009","−¥133.7bn",-133.7],["FY2010","+¥188.4bn",188.4],["FY2011","+¥204.9bn",204.9]], Z=92, Y=v=>Z-v*0.32; let b=`<line x1="40" y1="${Z}" x2="370" y2="${Z}" class="lr"/>`;
    bars.forEach(([d,t,v],i)=>{ const x=80+i*100, y=Math.min(Y(v),Z), h=Math.abs(Y(v)-Z); b+=`<rect x="${x}" y="${y.toFixed(1)}" width="64" height="${h.toFixed(1)}" rx="6" class="${v<0?"ink":"acc"} pp" style="${v<0?"opacity:.5;":""}animation-delay:${(i*.15).toFixed(2)}s"/>`+T(x+32,v<0?Y(v)+14:Y(v)-6,t,"s b"+(v<0?"":" a"),"middle")+T(x+32,v<0?Z-6:Z+14,d,"s","middle"); });
    b+=T(205,172,"He became chairman in February 2010","s","middle");
    return svg(180,b); },
  matdam(){ let b=`<path d="M10,40 Q120,30 200,52 L200,130 Q120,120 10,130 Z" class="acc pp" style="opacity:.22"/><rect x="200" y="30" width="16" height="104" rx="3" class="ink" style="opacity:.5"/>`;
    b+=`<path d="M216,118 Q300,120 390,112" fill="none" class="la" style="stroke-width:3;opacity:.6"/>`+T(226,100,"a steady flow,","s a","start")+T(226,113,"even in dry years","s a","start");
    [["capital",60,64],["equipment",130,64],["stock",60,96],["people",130,96]].forEach(([t,x,y])=>{ b+=`<rect x="${x-32}" y="${y-12}" width="64" height="20" rx="10" class="ink" style="opacity:.12"/>`+T(x,y+2,t,"s","middle"); });
    b+=T(100,22,"Reserves held back","s b","middle")+T(208,22,"the dam","s b","middle");
    return svg(146,b); },
  matdiv(){ let b=`<rect x="140" y="6" width="120" height="28" rx="8" class="ink" style="opacity:.14"/>`+T(200,24,"Head office","s b","middle");
    [["Division 1","radios",70],["Division 2","lamps, batteries",200],["Division 3","wiring, heaters",330]].forEach(([t,s2,x],i)=>{ b+=`<path d="M200,34 L${x},62" class="ln" style="opacity:.45"/><rect x="${x-60}" y="62" width="120" height="40" rx="8" class="acc pp" style="opacity:.28;animation-delay:${(i*.12).toFixed(2)}s"/>`+T(x,79,t,"s b","middle")+T(x,94,s2,"s","middle"); });
    return svg(110,b); },
});
/* Walton: price vs volume, calibrated so $1.20 sells 100 and $1.00 sells 300; cost 80 cents */
const PC_COST=0.80, PC_K=Math.log(3)/Math.log(1.2), pcVol=p=>100*Math.pow(1.20/p,PC_K), pcProfit=p=>(p-PC_COST)*pcVol(p);
function pcSVG(p){ const W=400,H=180,L=44,R=10,Tp=16,B=26, x0=0.85, x1=1.30, X=v=>L+(W-L-R)*(v-x0)/(x1-x0), mx=70, Y=v=>Tp+(H-Tp-B)*(1-Math.max(0,v)/mx);
  let b=[0,20,40,60].map(v=>`<line x1="${L}" y1="${Y(v).toFixed(1)}" x2="${W-R}" y2="${Y(v).toFixed(1)}" class="lr" style="opacity:${v?.35:.9}"/>`+T(L-4,Y(v)+3,"$"+v,"s","end")).join("");
  const pts=[]; for(let v=x0; v<=x1+1e-9; v+=0.01) pts.push(`${X(v).toFixed(1)},${Y(pcProfit(v)).toFixed(1)}`);
  b+=`<polyline points="${pts.join(" ")}" fill="none" class="la" style="stroke-width:2.4"/>`;
  [[1.00,"$1.00"],[1.20,"$1.20"]].forEach(([v,t])=>{ b+=`<line x1="${X(v).toFixed(1)}" y1="${Tp}" x2="${X(v).toFixed(1)}" y2="${H-B}" class="ln" style="stroke-dasharray:3 3;opacity:.45"/>`+T(X(v),H-8,t,"s b","middle"); });
  b+=`<circle cx="${X(p).toFixed(1)}" cy="${Y(pcProfit(p)).toFixed(1)}" r="5.5" class="acc"/>`+T(L,H-8,"85¢","s")+T(W-R,H-8,"$1.30","s","end");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Store profit at each price, with the price set at $${p.toFixed(2)}">${b}</svg>`; }
function pcInner(){ const p=Math.max(0.85,Math.min(1.30,+V4.ld.price)), v=pcVol(p), pr=pcProfit(p), base=pcProfit(1.20);
  const verdict = p>=1.15 ? "A high price: a fat margin on each item, but few sold." : p>=1.03 ? "In between: more items sold, and more profit than at $1.20." : p>=0.93 ? "His side of the curve: thin margins, many more sold, and the most profit in total." : "Too low: you sell a lot, but each sale barely covers the cost.";
  return `<figure class="dg trfig">${pcSVG(p)}<figcaption><span class="lg"><i class="acc"></i>Store profit (invented item, 80¢ cost)</span></figcaption></figure>
  <div class="tstats trtiles">${[[Math.round(v),"items sold"],["$"+(p-PC_COST).toFixed(2),"profit on each item"],["$"+pr.toFixed(0),`total profit (${pr>=base?"+":"−"}${Math.abs(Math.round((pr/base-1)*100))}% vs $1.20)`]].map(t=>`<div class="stat"><b>${t[0]}</b><span>${t[1]}</span></div>`).join("")}</div>
  <p class="verdict">${verdict}</p>`; }
function pricecutHTML(p,B){ const v=V4.ld.price; return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p>
  <div class="qcrow"><label for="pc-p">Price: <b id="pcv">$${(+v).toFixed(2)}</b></label><input id="pc-p" type="range" min="0.85" max="1.30" step="0.01" value="${v}"></div>
  <div id="pcBox">${pcInner()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
Object.assign(DIAG,{
  grdoor(){ let b=`<rect x="170" y="20" width="60" height="120" rx="4" class="ink" style="opacity:.12"/><rect x="172" y="22" width="40" height="116" rx="3" class="acc pp" style="opacity:.85;transform-origin:172px 80px"/><circle cx="205" cy="82" r="3" class="ink"/>`;
    b+=T(85,52,"Inside","s b","middle")+T(85,72,"'Memory is","s","middle")+T(85,86,"who we are'","s","middle");
    b+=T(315,52,"Back in, as a newcomer","s b a","middle")+T(315,72,"'Get out of memory;","s","middle")+T(315,86,"bet on microprocessors'","s","middle");
    b+=`<path d="M120,118 C150,150 250,150 280,118" fill="none" class="la" style="stroke-width:2;stroke-dasharray:5 4"/><path d="M280,118 l-9,2 l5,7 z" class="acc"/>`;
    return svg(160,b); },
  walprice(){ const bars=[["$1.20 each","100 sold","$40 profit",40,"ink"],["$1.00 each","300 sold","$60 profit",60,"acc"]], Y=v=>130-v*1.6; let b=`<line x1="60" y1="130" x2="340" y2="130" class="lr"/>`;
    bars.forEach(([a,c,d,v,cl],i)=>{ const x=110+i*120; b+=`<rect x="${x}" y="${Y(v)}" width="70" height="${130-Y(v)}" rx="6" class="${cl} pp" style="${cl==="ink"?"opacity:.35;":""}animation-delay:${(i*.2).toFixed(2)}s"/>`+T(x+35,Y(v)-8,d,"s b"+(i?" a":""),"middle")+T(x+35,146,a,"s b","middle")+T(x+35,160,c,"s","middle"); });
    return svg(168,b); },
});
function trRecordHTML(p){ if(p.rec.kind==="contest") return trContestHTML(p); if(p.rec.kind==="macro") return trMacroHTML(p); if(p.rec.kind==="ibd") return trIbdHTML(p); if(p.rec.kind==="fortune") return trFortuneHTML(p); if(p.rec.kind==="company") return ldCompanyHTML(p); if(p.rec.kind==="ladder") return trLadderHTML(p); if(p.rec.kind==="claim") return seClaimHTML(p); if(p.rec.kind==="cta") return seCtaHTML(p); if(p.rec.kind==="compare") return ldCompareHTML(p); if(p.rec.kind==="lbr") return rtLbrHTML(p); if(p.rec.kind==="pnp") return rtPnpHTML(p); if(p.rec.kind==="steps") return kmStepsHTML(p); const rec=p.rec, st=trStats(rec), S=trSeries(rec);
  const tile=(v,l)=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`;
  return `<p>${esc(rec.intro)}</p>
  <div class="tstats trtiles">${tile(fmtM(st.fin),"$1,000 in July 1990, by April 2004")}${tile(pct(st.cagr),"a year, compounded")}${tile(st.mdd.toFixed(1)+"%","deepest fall from a high")}${tile(Math.round(st.up)+"%","of months were up")}</div>
  <h3>Growth of $1,000, month by month</h3>
  <div class="seg" role="tablist"><button role="tab" data-trtab="value" class="${V4.tr.tab==="value"?"on":""}" aria-selected="${V4.tr.tab==="value"}" aria-controls="trEq">Value</button><button role="tab" data-trtab="dd" class="${V4.tr.tab==="dd"?"on":""}" aria-selected="${V4.tr.tab==="dd"}" aria-controls="trEq">Drawdown</button></div>
  <figure class="dg trfig" id="trEq">${trEquitySVG(rec)}</figure>
  <input type="range" id="trScrub" class="tlrange" min="0" max="${S.length-1}" step="1" value="${V4.tr.i==null?S.length-1:V4.tr.i}" aria-label="Choose a month">
  <div id="trRead">${trReadout(rec)}</div>
  <p class="note">Drag to move through the months. The value scale doubles at each line. Our calculation from the fund's published monthly returns, after fees.</p>
  <h3>Year by year, against the S&amp;P 500</h3>
  <figure class="dg trfig">${trBarsSVG(rec)}<figcaption><span class="lg"><i class="acc"></i>His fund</span> <span class="lg"><i class="ink" style="opacity:.45"></i>S&amp;P 500, with dividends</span></figcaption></figure>
  <p>${esc(rec.barsNote)}</p>
  <h3>Every month, as a heat map</h3>${trHeat(rec)}<p class="note">Green months made money, red months lost it; the darker, the bigger. Figures are monthly returns in %; the last column is the year. 1990 covers July to December only; 2004 stops in April.</p>
  <h3>The 1987 crash, in ${rec.crash.length} points</h3><figure class="dg trfig">${trCrashSVG(rec.crash)}</figure><p>${esc(rec.crashNote)}</p>
  <h3>Two eras of the flagship fund</h3><figure class="dg trfig">${trErasSVG(rec.eras)}</figure><p class="note">${esc(rec.erasNote)}</p>
  <div class="srcbox"><b>Where these numbers come from</b><ul>${rec.sources.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`; }
const PATHS=[["money","New to money",[["https://alienspacex.com/economics/","The Lemonade Stand"],["bogle"],["graham"]]],
  ["long","Long-term investing",[["buffett"],["lynch"],["sampat"]]],
  ["trade","Trading, carefully",[["#traders-risk","The risk note"],["ptj"],["minervini"]]]];
const pathName=s=>s[1]||(PACKS[s[0]]?PACKS[s[0]].name:s[0]), pathHref=s=>/[:#\/]/.test(s[0])?s[0]:"#"+s[0];
function pathNextHTML(pid){ for(const [k,t,st] of PATHS){ const i=st.findIndex(x=>x[0]===pid); if(i<0) continue; const nx=st[i+1];
    return `<aside class="pathnext"><small>Start-here path: ${t} · step ${i+1} of ${st.length}</small>${nx?`<a class="btn" href="${pathHref(nx)}">Next in this path: ${esc(pathName(nx))} ›</a>`:`<a class="btn" href="#start">You finished this path. Try another ›</a>`}</aside>`; } return ""; }
function riskBanner(p){ if(!p.warn) return ""; const L=p.warn.lines;
  return `<aside class="riskban rb-s rb-xs" role="note"><details><summary><b>${esc(p.warn.title)}</b> Most individual traders lose money. <span class="rbmore">Why ›</span></summary>${L.map(l=>`<p>${esc(l)}</p>`).join("")}</details></aside>`; }
function rrOut(){ const R=V4.tr.rr, w=gtNum(R.w), r=gtNum(R.r), k=gtNum(R.k);
  if([w,r,k].some(v=>v===null)||w<0||w>100||r<=0||r>50||k<=0||k>10) return `<p class="small muted">Fill in a win rate (0 to 100), a reward-to-risk ratio and the risk per trade.</p>`;
  const ev=(w/100)*r-(1-w/100), be=100/(1+r), per=ev*k;
  return `<div class="tstats gnstat"><div class="stat"><b>${(ev>=0?"+":"")+ev.toFixed(2)}R</b><span>average result per trade, in units of what you risk</span></div><div class="stat"><b>${be.toFixed(1)}%</b><span>win rate needed just to break even at ${r}:1</span></div></div>
  <p class="verdict">${ev>0?`On paper, each trade adds about ${per.toFixed(2)}% of your capital on average, before costs, slippage and mistakes.`:`On paper, this loses about ${Math.abs(per).toFixed(2)}% of your capital per trade on average. No amount of trading fixes negative arithmetic.`}</p>`; }
const TT_F=[["p","Share price today"],["m50","50-day average"],["m150","150-day average"],["m200","200-day average"],["m200a","200-day average a month ago"],["hi","52-week high"],["lo","52-week low"],["rs","Relative strength rank, 1 to 99 (optional)"]];
function ttOut(){ const Q=V4.tr.tt, v={}; for(const [k] of TT_F){ v[k]=gtNum(Q[k]); }
  if(TT_F.slice(0,7).some(([k])=>v[k]===null||v[k]<=0)) return `<p class="small muted">Fill in the first seven boxes with positive numbers.</p>`;
  const t=[["Price above the 150-day and 200-day averages",v.p>v.m150&&v.p>v.m200],["150-day average above the 200-day",v.m150>v.m200],["200-day average rising for at least a month",v.m200>v.m200a],["50-day average above the 150-day and 200-day",v.m50>v.m150&&v.m50>v.m200],["Price above the 50-day average",v.p>v.m50],["Price at least 25% above its 52-week low",v.p>=v.lo*1.25],["Price within 25% of its 52-week high",v.p>=v.hi*0.75],["Relative strength rank of 70 or more",v.rs===null?null:v.rs>=70]];
  const pass=t.filter(x=>x[1]===true).length, tot=t.filter(x=>x[1]!==null).length;
  return `<ul class="ttl">${t.map(([l,ok])=>`<li class="${ok===null?"na":ok?"ok":"no"}"><span aria-hidden="true">${ok===null?"–":ok?"✓":"✗"}</span>${l}${ok===null?" <i>(not checked)</i>":""}</li>`).join("")}</ul>
  <p class="verdict">${pass===tot?`Passes all ${tot} tests: by his template this would be a Stage 2 candidate worth studying further. That is not a reason to buy.`:`Passes ${pass} of ${tot}. By his rules, a stock that fails any test is not a candidate.`}</p>`; }
function ttHTML(p,B){ const Q=V4.tr.tt, row=(k,l)=>`<div class="qcrow"><label for="tt-${k}">${l}</label><input id="tt-${k}" type="number" inputmode="decimal" step="any" value="${esc(Q[k]??"")}"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div class="qctool">${TT_F.map(([k,l])=>row(k,l)).join("")}</div><div id="ttOut">${ttOut()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
function rrHTML(p,B){ const R=V4.tr.rr, row=(k,l)=>`<div class="qcrow"><label for="rr-${k}">${l}</label><input id="rr-${k}" type="number" inputmode="decimal" step="any" value="${esc(R[k]??"")}"></div>`;
  return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><p>${esc(B.text)}</p><div class="qctool">${row("w","Share of trades that win (%)")}${row("r","Reward-to-risk ratio (5 means 5:1)")}${row("k","Risk per trade (% of capital)")}</div><div id="rrOut">${rrOut()}</div>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }

/* ---------- small building blocks ---------- */
const isOpen = id => V4.open.has(id);
function acc(id, sum, body, cls){ return `<details class="acc${cls?" "+cls:""}" id="${id}"${isOpen(id)?" open":""}><summary>${sum}<span class="chev" aria-hidden="true"></span></summary><div class="accb">${body}</div></details>`; }
function sumRow(no, title, sub){ return `${no!=null?`<span class="no">${no}</span>`:""}<span class="st"><b>${title}</b>${sub?`<span>${sub}</span>`:""}</span>`; }
function sec(id, title, sub, html, live){ return {id, title, sub, html, live:!!live}; }
function qq(text, cite){ return `<blockquote class="qq"><p>“${esc(text)}”</p><cite>${esc(cite)}</cite><span class="qsh"><button class="qshare" data-share="quote" aria-label="Share this quote">Share ↗</button><button class="qshare qwa" data-share="waq" aria-label="Share this quote on WhatsApp">WhatsApp</button></span></blockquote>`; }
function goBtn(sec, open, label, cls){ return `<button class="golink${cls?" "+cls:""}" data-go="${sec}"${open?` data-open="${open}"`:""}>${label}</button>`; }
const stripHead = h => h.replace(/^\s*<span class="eyebrow">[^<]*<\/span><h2>[^<]*<\/h2>/, "");

function renderSecs(secs, o){ o=o||0; return secs.map((s,i)=>`<section class="psec" id="s-${s.id}"><header class="psh"><span class="psn">${i+1+o}</span><div><h2>${esc(s.title)}</h2>${s.sub?`<p class="ssub">${esc(s.sub)}</p>`:""}</div></header><div class="sb" id="sb-${s.id}">${s.html()}</div></section>`).join(""); }
/* every page starts with the site's own header (the people's pages had none until Dec 2026). the page's own bar, with Back, the name
   and Contents, waits out of sight and comes when you scroll back up. "On this page" is the same box as on the other pages */
const pgMenu=()=>{ const p=V4.country; return p==="traders"?"trd":p==="leaders"?"ldr":"inv"; };
function siteHead(grp,sel,sh){ return `<nav class="sect sect2 pgh" aria-label="Library sections"><div class="sb"><a class="brand" href="#" aria-label="The Alien's Guide to Earth, home">✦ The Alien's Guide <span>to Earth</span></a><span class="sbr">${sh?`<button type="button" class="sq shr" data-share="page" aria-label="Share this page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></button>`:""}<a class="sq tsq" href="#search" aria-label="Search the library"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></a></span></div>${menuHTML("",false,{grp,sel})}</nav>`; }
function pageBox(){ return V4.secs.length?`<details class="otp"><summary>On this page</summary><ol>${V4.secs.map(s=>`<li><button type="button" data-go="${s.id}">${esc(s.title)}</button></li>`).join("")}</ol></details>`:""; }
function topbar(title, sh, grp){ const bl=backLab(); return siteHead(grp||"",sh?pgMenu():"",sh)+(bl?`<div class="nback"><button type="button" data-back aria-label="${esc(bl)}">‹ ${esc(bl)}</button></div>`:"")+`<div class="topbar fx hid"><div class="topbar-in${sh?" sh":""}${bl.length>4?" lb":""}"><a class="tback" href="${V4.country==="traders"||V4.country==="leaders"?"#"+V4.country:"#"}"${bl?` data-back aria-label="${esc(bl)}"`:""}>‹ ${bl?esc(bl):V4.country==="traders"?"Traders":V4.country==="leaders"?"Leaders":"Home"}</a><span class="bt">${esc(title)}</span><a class="tsq" href="#search" aria-label="Search the library"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></a>${sh?`<button type="button" class="tsh" data-share="page" aria-label="Share this page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12"/></svg></button>`:""}<button class="cbtn" id="cBtn" aria-expanded="false" aria-controls="cMenu">Contents</button></div>
  <nav class="cmenu" id="cMenu" hidden><div class="cmh">On this page</div><ol>${V4.secs.map(s=>`<li><button data-go="${s.id}">${esc(s.title)}</button></li>`).join("")}</ol><div class="cmh">Play</div><div class="cmx"><a href="https://alienspacex.com/soccer.html" target="_top">${li("fb")}Football</a><a href="https://alienspacex.com/cricket.html" target="_top">${li("ck")}Cricket</a><a href="https://alienspacex.com/baseball.html" target="_top">${li("bb")}Baseball</a><a href="https://alienspacex.com/tennis.html" target="_top">${li("tn")}Tennis</a><a href="https://alienspacex.com/you-decide.html" target="_top">${li("yd")}You decide</a><a href="https://alienspacex.com/who-thinks-like-you.html" target="_top">${li("wtl")}Who thinks like you?</a><a href="https://alienspacex.com/who-thinks-like-you.html#teasers" target="_top">${li("idea")}Brain teasers</a><a href="https://alienspacex.com/who-thinks-like-you.html#biaslab" target="_top">${li("lab")}Bias Lab</a></div><div class="cmh">Learn</div><div class="cmx"><a href="#">${li("home")}Home page</a><a href="#usa">${li("inv")}Investors</a><a href="#traders">${li("trd")}Traders</a><a href="#leaders">${li("ldr")}Leaders</a>${LONGN?`<a href="https://alienspacex.com/long-read/" target="_top">${li("lrd")}${esc(LONGN)}</a>`:""}<a href="https://alienspacex.com/world-map.html" target="_top">${li("map")}World map</a><a href="https://alienspacex.com/compare.html" target="_top">${li("cmp")}Compare</a></div><div class="cmh">Explore</div><div class="cmx"><a href="https://alienspacex.com/economics/" target="_top">${li("eco")}Economics</a><a href="https://alienspacex.com/space/" target="_top">${li("spa")}Space</a><a href="https://alienspacex.com/evolution/" target="_top">${li("evo")}Evolution</a><a href="https://alienspacex.com/technology/" target="_top">${li("tec")}Technology</a></div></nav></div>`; }
/* Share row on every page (Dec 2026): same buttons as the static pages */
const SHROW='<section class="shrow" aria-label="Share this page"><p class="shrow-h">Liked this? Share it</p><div class="shrow-b"><button type="button" data-sh="wa">WhatsApp</button><button type="button" data-sh="x">X</button><button type="button" data-sh="tg">Telegram</button><button type="button" data-sh="li">LinkedIn</button><button type="button" data-sh="fb">Facebook</button><button type="button" data-sh="copy">Copy link</button><button type="button" data-sh="more" hidden>More apps</button></div><p class="shrow-n">Instagram and other apps: tap More apps on your phone, or copy the link.</p></section>';
window.__shareUrl=()=>{ try{ return pageUrl(); }catch(_){ return location.href; } };
function shareUrl(){try{if(window.__shareUrl)return window.__shareUrl();}catch(_){}var c=document.querySelector('link[rel=canonical]');return (c&&c.href)||location.href.split('#')[0];}
function shareTitle(){var u=shareUrl();if(/^https?:\/\/[^\/]+\/?(index\.html)?$/.test(u))return "What would you have done? Real decisions by great investors, traders and business leaders, free to play";var t=document.title||"The Alien's Guide to Earth";return t.replace(/\s*[|·–]\s*(The )?Alien's Guide.*$/,"")||t;}
function shToast(m){var d=document.createElement('div');d.textContent=m;d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1f2328;color:#fff;padding:10px 16px;border-radius:999px;font:600 14px system-ui;z-index:99';document.body.appendChild(d);setTimeout(function(){d.remove()},1800);}
if(!window.__shjs){window.__shjs=1;document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-sh]');if(!b)return;e.preventDefault();var u=shareUrl(),t=shareTitle(),E=encodeURIComponent,k=b.getAttribute('data-sh'),go=null;
 if(k==='wa')go='https://wa.me/?text='+E(t+'\n'+u);else if(k==='x')go='https://x.com/intent/post?text='+E(t)+'&url='+E(u);else if(k==='tg')go='https://t.me/share/url?url='+E(u)+'&text='+E(t);
 else if(k==='li')go='https://www.linkedin.com/sharing/share-offsite/?url='+E(u);else if(k==='fb')go='https://www.facebook.com/sharer/sharer.php?u='+E(u);
 else if(k==='copy'){(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){shToast('Link copied')},function(){window.prompt('Copy this link:',u)});return;}
 else if(k==='more'){if(navigator.share)navigator.share({title:t,url:u}).catch(function(){});return;}
 if(go)window.open(go,'_blank','noopener');});}
function shReveal(){if(navigator.share)document.querySelectorAll('[data-sh="more"]').forEach(function(x){x.hidden=false;});else document.querySelectorAll('.shrow-n').forEach(function(n){n.textContent='For Instagram and other apps, copy the link and paste it there.';});}

function footNote(noSh){ return (noSh?"":SHROW)+`<footer class="foot"><p class="fpriv"><svg class="flk" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><b>No&nbsp;cookies · No&nbsp;sign-up · No&nbsp;ads · Nothing&nbsp;sold.</b> <a href="#privacy">How we count visits</a></p><p>The Alien's Guide to Earth is a free, independent study guide, for education only. Edited by <a href="#about">Surya</a>, a pen name; researched with AI and checked against sources. Not investment, financial, legal or tax advice, and not a recommendation. Not registered with SEBI or any regulator. No warranty of accuracy, and no liability for any loss from its use. Not affiliated with or endorsed by any person or company named; trademarks belong to their owners.</p><p class="flinks"><a href="#about">About and disclaimer</a><a href="corrections.html">Corrections</a><a href="glossary.html">Glossary</a><a href="#privacy">Privacy</a><a href="#terms">Terms of use</a></p></footer>`; }

/* ---------- home ---------- */
function searchIndex(){ if(searchIndex.v) return searchIndex.v; const out=[];
  INV.forEach(pid=>{ const p=PACKS[pid], tn={}; p.themes.forEach(t=>{ tn[t.id]=t.num; out.push({pid, k:"Idea", t:t.title, x:t.idea, h:`#${pid}-idea-${t.num}`}); });
    Object.values(p.nuggets).forEach(n=>out.push({pid, k:"Lesson", t:n.lead, x:n.text, h:`#${pid}-idea-${tn[n.theme]}`}));
    p.quotes.forEach(q=>out.push({pid, k:"His words", t:"“"+q.text+"”", x:q.label, h:`#${pid}-idea-${tn[q.theme]}`}));
    p.glossary.forEach(([a,b])=>out.push({pid, k:"Word", t:a, x:b, h:`#${pid}-glossary`}));
    (p.tendencies||[]).forEach(t=>out.push({pid, k:"Mental trap", t:t.name, x:t.what+" "+t.guard, h:`#${pid}-special`}));
    (p.mistakes||[]).forEach(m=>out.push({pid, k:"Mistake", t:m.did, x:m.lesson, h:`#${pid}-special`})); });
  D.timeline.storms.forEach(s=>out.push({pid:"timeline", k:"Storm", t:s.name+" ("+s.when+")", x:s.what, h:`#timeline-storms`}));
  if(D.timelineUK) D.timelineUK.storms.forEach(s=>out.push({pid:"timelineUK", k:"Storm", t:s.name+" ("+s.when+")", x:s.what, h:`#timeline-uk-storms`}));
  return searchIndex.v=out; }
function siteIndex(){ if(siteIndex.v) return siteIndex.v; const out=[];
  INV.forEach(pid=>{ const p=PACKS[pid]; if(p&&p.name) out.push({pid, k:"Person", t:p.name, x:(typeof HOOK!=="undefined"&&HOOK[pid])||p.crumb||"", h:`#${pid}`}); });
  (typeof SITE_SEARCH!=="undefined"?SITE_SEARCH:[]).forEach(([k,t,x,u])=>out.push({pid:null, k, t, x, h:u, ext:true}));
  return siteIndex.v=out; }
function searchHTML(q){ q=q.trim().toLowerCase(); if(q.length<2) return "";
  const who=r=>r.pid&&typeof PACKS!=="undefined"&&PACKS[r.pid]?PACKS[r.pid].name+" "+PACKS[r.pid].short:r.pid==="timeline"?"timeline":r.pid==="timelineUK"?"uk timeline":"";
  const nz=s=>String(s).toLowerCase().replace(/[-\u2010\u2013'\u2019]/g,""), words=q.split(/\s+/).filter(Boolean), nw=words.map(nz), has=s=>{ const h=nz(s); return nw.every(w=>h.includes(w)); };
  const rank=r=>r.k==="Person"&&has(r.t)?0:has(r.t+" "+who(r))&&who(r)&&nw.some(w=>nz(who(r)).includes(w))?1:(r.k==="Page"||r.k==="Chapter")&&has(r.t)?2:has(r.t)?3:4;
  const loading=!!window.__LITE;
  const hits=siteIndex().concat(searchIndex()).filter(r=>has(r.t+" "+r.x+" "+who(r))).map((r,i)=>[rank(r),i,r]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(a=>a[2]);
  const sect=u=>/\/space\//.test(u)?"Space":/\/evolution\//.test(u)?"Evolution":/\/economics\//.test(u)?"Economics":"Library";
  const name=r=>r.ext?sect(r.h):r.pid==="timeline"?"Timeline":r.pid==="timelineUK"?"UK Timeline":PACKS[r.pid].short, mark=s=>{ let o=esc(s); words.forEach(w=>{ if(w.length>1) o=o.replace(new RegExp("("+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","ig"),"<mark>$1</mark>"); }); return o; };
  const wait=loading?`<p class="qcount">Loading the rest of the library's search…</p>`:"";
  if(!hits.length) return loading?wait:`<p class="qnone">Nothing found for “${esc(q)}”. Try a simpler word, like <button class="golink" data-q="moat">moat</button>, <button class="golink" data-q="debt">debt</button> or <button class="golink" data-q="patience">patience</button>, or browse the <a href="https://alienspacex.com/glossary.html" target="_top">glossary</a>.</p>`;
  return `<p class="qcount">${hits.length} result${hits.length>1?"s":""}${hits.length>30?", showing the first 30":""}</p>${wait}<ul class="qres">${hits.slice(0,30).map(r=>`<li><a href="${esc(r.h)}"${r.ext?' target="_top"':""}><span class="qk">${esc(name(r))} · ${esc(r.k)}</span><b>${mark(r.t)}</b><span class="qx">${mark(r.x.length>170?r.x.slice(0,167)+"…":r.x)}</span></a></li>`).join("")}</ul>`; }
/* countries: add an entry here when the first investor from a new country joins; the row grows on its own */
/* (COUNTRIES moved to people.py -> reg.js) */
V4.country = V4.country || COUNTRIES[0].id;
/* B6: reading trail, kept only on this device (localStorage), never sent anywhere */
const TRAIL={ get(){ try{ const v=JSON.parse(localStorage.getItem("ag_read")||"[]"); return Array.isArray(v)?v.filter(k=>INV.includes(k)):[]; }catch(_){ return []; } },
  add(pid){ try{ const v=TRAIL.get().filter(k=>k!==pid); v.push(pid); localStorage.setItem("ag_read",JSON.stringify(v.slice(-80))); }catch(_){ } },
  clear(){ try{ localStorage.removeItem("ag_read"); }catch(_){ } } };
function trailHTML(){ const r=TRAIL.get(); if(!r.length) return ""; const last=r[r.length-1], sec=ctryOf(last), pool=INV.filter(k=>ctryOf(k)===sec).concat(INV), nx=pool.find(k=>!r.includes(k));
  return `<p class="trail"><span>You've read <b>${r.length}</b> of ${INV.length}</span>${nx?` · <a href="#${nx}">next: ${esc(PACKS[nx].short||PACKS[nx].name)} ›</a>`:" · all of them!"} <button type="button" class="trailx" data-trailclear aria-label="Forget my reading trail">Forget</button></p>`; }
/* A13: line icons instead of emoji (drawn for this site) */
const LONGN="";/* the name of the long articles' section once there is one: assemble4.py fills it in */
const LI={"lrd":"<path d=\"M6.500 3.500h8l4 4v13h-12z\"/><path d=\"M14.500 3.500v4h4M9.500 11.500h6M9.500 14.500h6M9.500 17.500h3.500\"/>","fb":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 8.300l3.500 2.550-1.340 4.120H9.840L8.500 10.850z\"/><path d=\"M12 8.300V3.200M15.500 10.850l4.900-1.600M14.160 14.970l3 4.200M9.840 14.970l-3 4.200M8.500 10.850l-4.900-1.600\"/>","ck":"<path d=\"M15.600 8.400l-9.300 9.300a2 2 0 0 1-2.800 0 2 2 0 0 1 0-2.800l9.300-9.300z\"/><path d=\"M14.200 7l4.600-4.600\"/><circle cx=\"17.600\" cy=\"17.200\" r=\"3.200\"/>","bb":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M5.900 5.400c3 3.600 3 9.600 0 13.200M18.100 5.400c-3 3.600-3 9.600 0 13.200\"/>","tn":"<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M4.200 7.600c5 .4 8.300 5 7.300 13.300M19.800 16.400c-5-.4-8.300-5-7.300-13.300\"/>","lab":"<path d=\"M9 3h6M10 3v6.400L4.900 18a2 2 0 0 0 1.700 3h10.800a2 2 0 0 0 1.700-3L14 9.400V3\"/><path d=\"M7.400 14.600h9.200\"/>","yd":"<path d=\"M12 21v-7c0-4-5.5-3.5-5.5-9M12 14c0-4 5.5-3.5 5.5-9\"/><path d=\"M3.8 7.4L6.5 4.6l2.7 2.8M14.8 7.4l2.7-2.8 2.7 2.8\"/>","res":"<path d=\"M4 4.5h6.5a2 2 0 0 1 2 2V20a1.6 1.6 0 0 0-1.6-1.6H4z\"/><path d=\"M20 4.5h-6.5a2 2 0 0 0-2 2V20a1.6 1.6 0 0 1 1.6-1.6H20z\"/><path d=\"M6.5 8.5h3M6.5 11.5h3M14.5 8.5h3M14.5 11.5h3\"/>","idea": "<path d=\"M9.5 18h5M10.5 21h3\"/><path d=\"M12 3a6 6 0 0 0-3.7 10.7c.8.7 1.2 1.5 1.2 2.3v.5h5V16c0-.8.4-1.6 1.2-2.3A6 6 0 0 0 12 3z\"/>", "wtlp": "<circle cx=\"9\" cy=\"8\" r=\"3.3\"/><path d=\"M2.8 20c0-3.6 2.8-6.2 6.2-6.2s6.2 2.6 6.2 6.2\"/><circle cx=\"17\" cy=\"9\" r=\"2.7\"/><path d=\"M15.6 14.2c3.1.2 5.6 2.5 5.6 5.8\"/>", "inv": "<path d=\"M3 17l6-6 4 4 8-8\"/><path d=\"M15 7h6v6\"/>", "trd": "<path d=\"M5 3v18M12 6v14M19 2v16\"/><rect x=\"3.2\" y=\"7\" width=\"3.6\" height=\"8\" rx=\"1\"/><rect x=\"10.2\" y=\"10\" width=\"3.6\" height=\"6\" rx=\"1\"/><rect x=\"17.2\" y=\"5\" width=\"3.6\" height=\"8\" rx=\"1\"/>", "ldr": "<path d=\"M3 21h18M5 21v-9M9.7 21v-9M14.3 21v-9M19 21v-9M2.5 9.5L12 4l9.5 5.5z\"/>", "eco": "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"5.5\"/><path d=\"M12 6.5v11M6.5 12h11M8.1 8.1l7.8 7.8M15.9 8.1l-7.8 7.8\"/>", "spa": "<circle cx=\"12\" cy=\"12\" r=\"5.2\"/><path d=\"M6.9 9.4C3.4 9.6 1.3 10.6 1.6 11.9c.4 1.8 5.4 2.5 11.2 1.6 5.8-1 10.1-3.1 9.7-4.9-.3-1.3-2.7-1.8-6-1.5\"/>", "evo": "<path d=\"M7 2.5c0 4.7 10 4.7 10 9.5s-10 4.8-10 9.5\"/><path d=\"M17 2.5c0 4.7-10 4.7-10 9.5s10 4.8 10 9.5\"/><path d=\"M9.2 6h5.6M9.2 18h5.6\"/>", "map": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M3 12h18\"/><path d=\"M12 3c2.9 3.2 2.9 14.8 0 18M12 3c-2.9 3.2-2.9 14.8 0 18\"/>", "cmp": "<path d=\"M12 3v18M7 21h10M4 7h16\"/><path d=\"M6.5 7L3.5 14a3 3 0 0 0 6 0z\"/><path d=\"M17.5 7l-3 7a3 3 0 0 0 6 0z\"/>", "bks": "<path d=\"M3 5.5c3-1.2 6-1 9 1v13.5c-3-2-6-2.2-9-1z\"/><path d=\"M21 5.5c-3-1.2-6-1-9 1v13.5c3-2 6-2.2 9-1z\"/>", "gls": "<path d=\"M3.5 19l4.8-13.5L13 19M5.3 14.5h6\"/><path d=\"M15.5 9h5M15.5 13.5h5M15.5 18h5\"/>", "all": "<rect x=\"3.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"13.5\" y=\"3.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"3.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.5\"/><rect x=\"13.5\" y=\"13.5\" width=\"7\" height=\"7\" rx=\"1.5\"/>", "home": "<path d=\"M3 11l9-7 9 7\"/><path d=\"M5.5 9.5V20h13V9.5\"/><path d=\"M10 20v-5h4v5\"/>", "srch": "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"M15.5 15.5L21 21\"/>", "err": "<path d=\"M12 3.5l9.5 16.5h-19z\"/><path d=\"M12 10v4.5M12 17.4v.1\"/>", "wtl": "<path d=\"M8.4 5.6Q7.3 3.4 5.7 2.8M13.6 5.6Q14.7 3.4 16.3 2.8\" fill=\"none\" stroke=\"#45a873\" stroke-width=\"1.2\" stroke-linecap=\"round\"/><circle cx=\"5.4\" cy=\"2.7\" r=\"1.35\" fill=\"#ffd84d\" stroke=\"#d99a00\" stroke-width=\".5\"/><circle cx=\"16.6\" cy=\"2.7\" r=\"1.35\" fill=\"#ffd84d\" stroke=\"#d99a00\" stroke-width=\".5\"/><path d=\"M5.6 23c.4-2.6 2.6-4 5.4-4s5 1.4 5.4 4\" fill=\"#a6ecc2\" stroke=\"#45a873\" stroke-width=\"1.1\"/><path d=\"M11 5C17 5 19 9.1 18 12.6c-.8 2.8-4 4.9-7 5.1-3-.2-6.2-2.3-7-5.1C3 9.1 5 5 11 5z\" fill=\"#a6ecc2\" stroke=\"#45a873\" stroke-width=\"1.15\"/><ellipse cx=\"8.1\" cy=\"10.9\" rx=\"1.95\" ry=\"2.35\" fill=\"#22304f\" stroke=\"none\"/><ellipse cx=\"13.9\" cy=\"10.9\" rx=\"1.95\" ry=\"2.35\" fill=\"#22304f\" stroke=\"none\"/><circle cx=\"8.8\" cy=\"9.9\" r=\".8\" fill=\"#fff\" stroke=\"none\"/><circle cx=\"14.6\" cy=\"9.9\" r=\".8\" fill=\"#fff\" stroke=\"none\"/><path d=\"M10.1 14.4q.9.6 1.8 0\" fill=\"none\" stroke=\"#22304f\" stroke-width=\".9\" stroke-linecap=\"round\"/><path d=\"M15.9 23l-1.2-3.4c-.3-.8-.2-1.6.4-2.1.7-.6 1.6-.4 1.9.4\" fill=\"#a6ecc2\" stroke=\"#45a873\" stroke-width=\"1.05\" stroke-linejoin=\"round\"/><path d=\"M19.6 3.6a1.55 1.55 0 1 1 2.1 1.45c-.55.25-.75.6-.75 1.15\" fill=\"none\" stroke=\"#c0712b\" stroke-width=\"1\" stroke-linecap=\"round\"/><circle cx=\"20.95\" cy=\"7.9\" r=\".6\" fill=\"#c0712b\" stroke=\"none\"/>", "bix": "<circle cx=\"6\" cy=\"6.5\" r=\"2.5\"/><circle cx=\"18\" cy=\"6.5\" r=\"2.5\"/><circle cx=\"12\" cy=\"18\" r=\"2.5\"/><path d=\"M7.4 8.7l3.4 7M16.6 8.7l-3.4 7M8.5 6.5h7\"/>", "tec": "<rect x=\"6\" y=\"6\" width=\"12\" height=\"12\" rx=\"2\"/><rect x=\"9.5\" y=\"9.5\" width=\"5\" height=\"5\" rx=\"1\"/><path d=\"M9 2.5v3.5M15 2.5v3.5M9 18v3.5M15 18v3.5M2.5 9h3.5M2.5 15h3.5M18 9h3.5M18 15h3.5\"/>"}, li=k=>`<svg class="li" viewBox="0 0 24 24" aria-hidden="true">${LI[k]}</svg>`;
/* ---------- home (Dec 2026 redesign): promise first, today's idea, the greats, then the library ---------- */
/* the picture in each circle under "Start with a name you know" (make_objects.py draws them: no photo, no face, no logo) */
const OBJ={buffett:`<path fill="#d3eafb" d="M0 0h96v96H0z"/><ellipse cx="48" cy="78" rx="50" ry="21" fill="#4a9ad8"/><path d="M7 76q5-3.5 10 0t10 0M70 80q5-3.5 10 0t10 0M12 86q5-3.5 10 0t10 0M62 90q5-3.5 10 0" fill="none" stroke="#bfe0f8" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="48" cy="68" rx="33" ry="10" fill="#6cbf8b"/><g fill="#f3e4c4" stroke="#5b4630" stroke-width="2.4" stroke-linejoin="round"><path d="M35 68V42h5v5h5v-5h6v5h5v-5h5v26z"/><path d="M19 69V30h5v5h3.5v-5h5v5H36v-5h5v39z"/><path d="M55 69V30h5v5h3.5v-5h5v5H72v-5h5v39z"/></g><path d="M30 42v6M66 42v6" stroke="#5b4630" stroke-width="3.6" stroke-linecap="round"/><path d="M42.5 69V60a5.5 5.5 0 0 1 11 0v9z" fill="#5b4630"/><path d="M42.5 69h11l4.5 15H38z" fill="#b57b3f" stroke="#5b4630" stroke-width="2.2" stroke-linejoin="round"/><path d="M41 74.5h14M39.6 79.5h17" stroke="#5b4630" stroke-width="1.6"/><path d="M30 29V13" fill="none" stroke="#5b4630" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 12.5l14 4.5-14 5z" fill="#e2574c"/>`,munger:`<path fill="#dcf1e2" d="M0 0h96v96H0z"/><path d="M22 20L74 72M48 20L74 46M22 46L48 72M74 20L22 72M48 20L22 46M74 46L48 72M22 20h52v52H22zM22 72v20M74 72v20" fill="none" stroke="#7a4f1e" stroke-width="7.4" stroke-linejoin="round"/><path d="M22 20L74 72M48 20L74 46M22 46L48 72M74 20L22 72M48 20L22 46M74 46L48 72M22 20h52v52H22zM22 72v20M74 72v20" fill="none" stroke="#dba860" stroke-width="3.6" stroke-linejoin="round"/><path d="M36 95C22 82 42 74 35 59S55 48 49 31" fill="none" stroke="#2e7d4f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 78c-9 0-12-5-13-10 7-1 13 3 13 10zM40 67c8 1 12-3 13-8-7-2-13 2-13 8zM41 51c-8-1-11-6-11-11 7 0 12 5 11 11zM52 44c7 2 12-1 14-6-6-3-13 0-14 6z" fill="#3f9e66"/><g stroke="#22304f" stroke-width="1.6"><circle cx="49" cy="28" r="6.5" fill="#e2574c"/><circle cx="34" cy="58" r="6.5" fill="#ffd84d"/><circle cx="66" cy="60" r="6.5" fill="#7a66c9"/></g><g fill="#fff"><circle cx="49" cy="28" r="2.2"/><circle cx="34" cy="58" r="2.2"/><circle cx="66" cy="60" r="2.2"/></g>`,lynch:`<path fill="#fff0bf" d="M0 0h96v96H0z"/><path d="M27 44L33 14c1-5 10-4 10 1l-1 29z" fill="#e8b264" stroke="#7a4f1e" stroke-width="2.2" stroke-linejoin="round"/><path d="M33 24l7 2M32 32l8 2" fill="none" stroke="#7a4f1e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 44c-2-14 3-24 10-28 3 5 3 9 1 13 5-4 9-4 12-3-1 9-6 15-13 18z" fill="#58b27a" stroke="#22663f" stroke-width="2.2" stroke-linejoin="round"/><path d="M21 40h54l4 46H17z" fill="#d94f43" stroke="#7d241c" stroke-width="2.8" stroke-linejoin="round"/><path d="M22 41.4h52l.5 5.6h-53z" fill="#b93c31"/><path fill="#fff" d="M34.31 54.13H29.32L24.78 57.25V61.48L29.36 58.33H29.5V74.5H34.31ZM44.58 74.77C49.99 74.77 53.13 70.92 53.13 64.33C53.13 57.75 49.96 53.86 44.58 53.86C39.19 53.86 36.02 57.74 36.02 64.33C36.02 70.92 39.19 74.77 44.58 74.77ZM44.58 70.82C42.25 70.82 40.99 68.51 40.99 64.33C40.99 60.14 42.28 57.78 44.58 57.78C46.9 57.78 48.17 60.13 48.17 64.33C48.17 68.51 46.9 70.82 44.58 70.82ZM67.46 73.8 70.37 70.89 65.82 66.31 70.37 61.77 67.46 58.8 62.88 63.37 58.31 58.8 55.39 61.77 59.94 66.31 55.39 70.89 58.31 73.8 62.88 69.24Z"/>`,graham:`<path fill="#e7e0f7" d="M0 0h96v96H0z"/><circle cx="42" cy="41" r="28" fill="#ffd84d" stroke="#a87200" stroke-width="3"/><circle cx="42" cy="41" r="22" fill="none" stroke="#e0ac1f" stroke-width="2"/><path fill="#6e4a00" d="M35.43 53.06H37.02V50.74C41.41 50.51 44 48.34 44 44.8C44 41.67 41.8 39.77 38.01 38.94L37.02 38.7V34.51C38.39 34.72 39.17 35.5 39.27 36.71H43.74C43.7 33.28 41.12 30.88 37.02 30.62V28.3H35.43V30.62C31.4 30.9 28.59 33.26 28.59 36.67C28.59 39.62 30.65 41.32 34.04 42.1L35.43 42.43V46.85C33.73 46.64 32.64 45.69 32.55 44.01H28.08C28.14 48.3 30.98 50.51 35.43 50.74ZM37.02 46.83V42.81C38.56 43.28 39.3 43.84 39.3 44.79C39.3 45.85 38.44 46.62 37.02 46.83ZM35.43 38.32C34.18 37.92 33.4 37.36 33.4 36.35C33.4 35.42 34.09 34.71 35.43 34.51ZM54.34 30.86H49.53L45.15 33.86V37.95L49.57 34.9H49.7V50.5H54.34Z"/><path d="M60 60C66 50 70 52 66 61" fill="none" stroke="#22304f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(-10 60 70)"><path d="M46 59h37v23H46l-10-11.5z" fill="#fff" stroke="#22304f" stroke-width="2.6" stroke-linejoin="round"/><circle cx="45" cy="70.5" r="2.4" fill="#22304f"/><path fill="#c0392b" d="M49.68 74.53H55.64V76.6H58.45V74.53H59.94V72.22H58.45V64.23H54.76L49.68 72.24ZM55.71 72.22H52.59V72.12L55.61 67.35H55.71ZM65.99 76.77C69.28 76.77 71.18 74.43 71.18 70.42C71.18 66.43 69.26 64.07 65.99 64.07C62.72 64.07 60.79 66.42 60.79 70.42C60.79 74.43 62.72 76.77 65.99 76.77ZM65.99 74.37C64.58 74.37 63.81 72.96 63.81 70.42C63.81 67.88 64.59 66.45 65.99 66.45C67.4 66.45 68.17 67.88 68.17 70.42C68.17 72.96 67.4 74.37 65.99 74.37ZM76.14 76.6H77.13V75.18C79.24 75.01 80.65 73.76 80.92 71.84L78.25 71.4C78.11 72.21 77.72 72.74 77.13 72.92V67.9C77.72 68.08 78.09 68.59 78.24 69.37L80.91 68.92C80.65 67.05 79.23 65.82 77.13 65.64V64.23H76.14V65.64C73.53 65.85 71.97 67.72 71.97 70.42C71.97 73.11 73.53 74.97 76.14 75.18ZM76.14 72.9C75.36 72.62 74.93 71.72 74.93 70.4C74.93 69.07 75.36 68.19 76.14 67.93Z"/></g>`,sampat:`<path fill="#d6efe6" d="M0 0h96v96H0z"/><path d="M0 74h96v22H0z" fill="#a9d6b0"/><path d="M44 82V40a19 19 0 0 1 38 0v42z" fill="#fff" stroke="#3b4c58" stroke-width="2.6"/><path d="M45.3 44v-4a17.7 17.7 0 0 1 35.4 0v4z" fill="#ffcf33"/><path fill="#22304f" d="M58.76 61.5H62.32L68.23 49.77V46.95H57.77V49.74H64.65V49.83Z"/><path fill="#22304f" d="M53.95 74.5H56.17V72.35L56.63 71.79L58.36 74.5H60.92L58.29 70.5L60.82 67.4H58.3L56.27 69.97H56.17V65.04H53.95ZM61.46 74.5H63.67V70.29C63.67 69.54 64.1 69.12 64.7 69.12C65.29 69.12 65.69 69.53 65.69 70.18V74.5H67.82V70.24C67.82 69.56 68.2 69.12 68.83 69.12C69.42 69.12 69.83 69.5 69.83 70.22V74.5H72.04V69.71C72.04 68.22 71.1 67.31 69.77 67.31C68.81 67.31 67.9 67.79 67.47 68.95C67.12 67.79 66.54 67.31 65.64 67.31C64.78 67.31 63.99 67.75 63.6 68.81L63.49 67.4H61.46Z"/><path d="M9 64c5 3 10 2 13-3 6 8 13 11 24 13 7 1 9 5 8 11H11c-4 0-5-3-5-6z" fill="#e2574c" stroke="#7d241c" stroke-width="2.4" stroke-linejoin="round"/><path d="M6.5 82h47.5c0 4-1 6-4 6H12c-4 0-5.5-2-5.5-6z" fill="#fff" stroke="#7d241c" stroke-width="2.2" stroke-linejoin="round"/><path d="M27 71l5-4M33 74l5-4" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`,bogle:`<path fill="#d3eafb" d="M0 0h96v96H0z"/><path d="M0 74h96v22H0z" fill="#9fd3a5"/><path d="M11 79c-1-10 2-15 6-20-1-9 5-16 10-19 2-9 11-17 21-17s19 8 21 17c5 3 11 10 10 19 4 5 7 10 6 20-14 6-60 6-74 0z" fill="#f4c44e" stroke="#9c6c14" stroke-width="2.8" stroke-linejoin="round"/><path d="M48 29l-5 9M56 34l3 9M38 40l-6 9M50 44l-2 10M63 47l5 9M30 55l-7 9M42 57l-4 11M56 57l3 11M70 60l5 9M27 68l-4 8M49 68v9M66 70l3 7M36 72l-2 6" fill="none" stroke="#c08a1b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M71.5 33.5C82 30 74 17 87 19" fill="none" stroke="#d6342a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M55.5 57L69 29.5a3.6 3.6 0 0 1 6.5 3.2z" fill="#eef3f6" stroke="#3b4c58" stroke-width="2.2" stroke-linejoin="round"/><path d="M70 36.5l2-4" stroke="#3b4c58" stroke-width="1.8" stroke-linecap="round"/>`,livermore:`<path fill="#f3e3cd" d="M0 0h96v96H0z"/><path d="M30 66L20 92M66 66L76 92" fill="none" stroke="#7a4f1e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="11" y="19" width="74" height="52" rx="4" fill="#c08d4c" stroke="#6b4518" stroke-width="2.6"/><path fill="#223a30" d="M16.5 24.5h63v41h-63z"/><path d="M21 41l8-5 6 3 9-10 5 4 5-5 13 24 4 7M63.5 57l7.8 2.4 1.7-8" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path fill="#ffd84d" d="M24.48 48.8H21.54L18.86 50.63V53.13L21.56 51.27H21.64V60.8H24.48ZM30.34 60.99C33.39 60.99 35.37 58.55 35.37 54.58C35.37 50.2 33.01 48.62 30.41 48.61C27.67 48.6 25.77 50.36 25.77 52.86C25.77 55.09 27.3 56.7 29.46 56.7C30.79 56.7 31.99 56.05 32.49 54.98H32.56C32.56 57.15 31.83 58.55 30.34 58.55C29.52 58.55 28.88 58.11 28.72 57.34H25.91C26.13 59.36 27.85 60.99 30.34 60.99ZM30.42 54.7C29.33 54.7 28.54 53.88 28.54 52.77C28.54 51.67 29.35 50.83 30.42 50.83C31.51 50.83 32.3 51.69 32.3 52.76C32.3 53.85 31.49 54.7 30.42 54.7ZM36.62 60.8H45.47V58.5H40.57V58.42L42.06 57.04C44.66 54.77 45.32 53.62 45.32 52.25C45.32 50.1 43.57 48.63 40.86 48.63C38.23 48.63 36.46 50.17 36.46 52.59H39.17C39.17 51.5 39.84 50.87 40.85 50.87C41.85 50.87 42.56 51.47 42.56 52.47C42.56 53.38 41.98 54 40.99 54.9L36.62 58.76ZM51.18 60.99C54.23 60.99 56.21 58.55 56.21 54.58C56.21 50.2 53.85 48.62 51.25 48.61C48.51 48.6 46.61 50.36 46.61 52.86C46.61 55.09 48.14 56.7 50.3 56.7C51.62 56.7 52.82 56.05 53.32 54.98H53.4C53.4 57.15 52.66 58.55 51.18 58.55C50.36 58.55 49.72 58.11 49.55 57.34H46.75C46.97 59.36 48.68 60.99 51.18 60.99ZM51.25 54.7C50.17 54.7 49.38 53.88 49.38 52.77C49.38 51.67 50.19 50.83 51.26 50.83C52.35 50.83 53.14 51.69 53.14 52.76C53.14 53.85 52.33 54.7 51.25 54.7Z"/><path d="M36 75h14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,jobs:`<path fill="#e6ebf0" d="M0 0h96v96H0z"/><g transform="translate(0 -5)"><path d="M38.5 21c0-6 19-6 19 0l.5 9 12.5 5c4 1.6 6 4 7.5 8l10 26.5-13.5 5L67 57v14H29V57l-7.5 17.5L8 69.5 18 43c1.5-4 3.5-6.4 7.5-8L38 30z" fill="#1c1f23" stroke="#1c1f23" stroke-width="2" stroke-linejoin="round"/><path d="M38.5 21.5c4 3.4 15 3.4 19 0M38 30c5 4.5 15 4.5 20 0M43 26v5.5M48 26.6v6M53 26v5.5" fill="none" stroke="#6b737b" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M29 57V45M67 57V45M30 66.5h36" fill="none" stroke="#565e66" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></g><path d="M23 70l-5-4M73 70l5-4" fill="none" stroke="#22304f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fff" stroke="#22304f" stroke-width="3"><circle cx="34.5" cy="74" r="11.2"/><circle cx="61.5" cy="74" r="11.2"/></g><path d="M45.5 71.5q2.5-3 5 0" fill="none" stroke="#22304f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M29.5 72.5q1.5-4 5-4.5M56.5 72.5q1.5-4 5-4.5" fill="none" stroke="#a9c6dd" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`};
const CLASSICS=["buffett","munger","lynch","graham","sampat","bogle","livermore","jobs"];
const ALIEN_LINES=["humans still buy high and sell low.","humans say \u201clong term\u201d until the first 20% fall.","a human checked a portfolio 14 times today. It did not grow any faster.","every human says this time is different. It rarely is.","humans trust a hot tip more than an annual report.","humans read about patience, then refresh the app."];
function alienLine(){ const d=new Date(), day=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5), base=Math.floor(Date.UTC(2026,11,13)/864e5), n=ALIEN_LINES.length; return [412+Math.max(0,day-base), ALIEN_LINES[((day%n)+n)%n]]; }
const slugJ=s=>String(s).toLowerCase().replace(/'/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,60);
const secSet=id=>new Set(((COUNTRIES.find(c=>c.id===id)||{}).picks||[]).map(x=>String(x[0]).replace(/^#/,"")));
function secOfP(pid){ if(secSet("traders").has(pid)) return "Trader"; if(secSet("leaders").has(pid)) return "Business leader"; const c=COUNTRIES.find(c=>c.id===ctryOf(pid)); return "Investor"+(c&&c.id!=="world"?" · "+c.name:""); }
/* the object of a person instead of the initials. the eight of the home page are in the page itself, the one-file copy carries all of them, on the website the rest are small files of their own (make_pics.py) */
function objOf(k){ const o=OBJ[k]||(D.obj||{})[k]; return o?`<svg viewBox="0 0 96 96" focusable="false">${o}</svg>`:window.__MULTI&&PACKS[k]?`<img src="pics/${k}.svg" alt="" width="96" height="96" loading="lazy" decoding="async">`:esc(monoOf(k)); }
function monoOf(pid){ const p=PACKS[pid]||{}; return p.mono||String(p.name||pid).split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase(); }
function iodCardHTML(){ const k=iodPick("inv"); if(!k) return ""; const [pid,num,title]=k, p=D.packs[pid], t=(p.themes||[]).find(t=>t.num===num)||{};
  const url=`https://alienspacex.com/ideas/${pid}-${String(num).padStart(2,"0")}-${slugJ(title)}.html`, msg=`Today's idea from The Alien's Guide to Earth: \u201c${title}\u201d (${p.name}). A 2-minute read:`;
  return `<article class="iodc" id="iodc" aria-labelledby="iodt"><p class="btag"><b>Today's idea</b></p><a class="iodc-p" href="#${pid}"><span class="ava a-${pid}" aria-hidden="true">${objOf(pid)}</span><span><b>${esc(p.name)}</b>, ${esc(secOfP(pid).replace(/^./,c=>c.toLowerCase()).replace(" · ",", "))}</span></a>
  <h3 class="iodc-t" id="iodt"><a href="#${pid}-idea-${esc(num)}">${esc(title)}</a></h3>
  <p class="iodc-x iod-x" data-iod="${pid}|${esc(num)}">${t.idea?esc(iodShort(t.idea)):""}</p>
  <p class="iodc-q"${t.ask&&t.ask[0]?"":" hidden"}><b>Ask yourself:</b> <span class="iod-q">${t.ask&&t.ask[0]?esc(t.ask[0]):""}</span></p>
  <p class="iodc-f"><a class="iodc-go" href="#${pid}-idea-${esc(num)}">Read it, 2 minutes ›</a><span class="iodc-s">Share: <a href="https://wa.me/?text=${encodeURIComponent(msg+" "+url)}" target="_blank" rel="noopener" aria-label="Share today's idea on WhatsApp">WhatsApp</a><a href="https://x.com/intent/tweet?text=${encodeURIComponent(msg)}&amp;url=${encodeURIComponent(url)}" target="_blank" rel="noopener" aria-label="Share today's idea on X">X</a></span></p></article>`; }
/* ---------- today's decision (22 Dec 2026): one of the game's real decisions a day, answered on the spot. The name stays
   hidden until a choice is made. The days a visitor answered are kept only on this device (localStorage "ag_days") and are
   never sent anywhere: d = [day, 1 same call | 0 the other way], n = days answered in all, p = today's own pick. ---------- */
const dayNo=()=>{ const d=new Date(); return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5); };
const DAYS={
  ok(){ if(DAYS._ok===undefined){ try{ localStorage.setItem("ag_t","1"); localStorage.removeItem("ag_t"); DAYS._ok=true; }catch(_){ DAYS._ok=false; } } return DAYS._ok; },
  get(){ let v=null; try{ v=JSON.parse(localStorage.getItem("ag_days")||"null"); }catch(_){ }
    const d=(v&&Array.isArray(v.d)?v.d:[]).filter(x=>Array.isArray(x)&&Number.isInteger(x[0])&&(x[1]===0||x[1]===1));
    return {d, n:Math.max(d.length,v&&Number.isInteger(v.n)?v.n:0), p:v&&Array.isArray(v.p)?v.p:null}; },
  add(day,same,id,k){ if(!DAYS.ok()) return; const v=DAYS.get(); if(!v.d.some(x=>x[0]===day)){ v.d.push([day,same?1:0]); v.d.sort((a,b)=>a[0]-b[0]); v.d=v.d.slice(-400); v.n++; } v.p=[day,id,k];
    try{ localStorage.setItem("ag_days",JSON.stringify(v)); }catch(_){ } },
  /* days in a row up to this one, or up to yesterday while today is still open */
  run(day){ const s=new Set(DAYS.get().d.map(x=>x[0])); let d=s.has(day)?day:day-1, r=0; while(s.has(d)){ r++; d--; } return r; } };
function ddToday(){ const T=D.daily; if(!T||!T.l||!T.l.length) return null; const n=T.l.length;
  return ddItem(T.l[(((dayNo()-T.d0)%n)+n)%n]); }
function ddItem(t){ return t&&PACKS[t[0]]?{id:t[0]+t[1],pid:t[0],name:PACKS[t[0]].name,q:t[2],o:t[3],a:t[4],w:t[5]}:null; }
function ddPick(x){ const s=V4.dd||hsGet().dd; if(s&&s[0]===x.id&&(s[1]===0||s[1]===1)) return s[1];
  const p=DAYS.get().p; return p&&p[0]===dayNo()&&p[1]===x.id&&(p[2]===0||p[2]===1)?p[2]:null; }
function ddLeft(){ const n=new Date(), m=Math.max(1,Math.ceil((new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n)/6e4)), h=Math.floor(m/60); return h?`${h} h${m%60?` ${m%60} min`:""}`:`${m} min`; }
/* the last seven days, today on the right, and one line about the run. a missed day never costs the total */
function ddWeek(){ if(!DAYS.ok()) return ""; const day=dayNo(), v=DAYS.get(), M=new Map(v.d), r=DAYS.run(day); let h="", pl=0, same=0;
  for(let i=6;i>=0;i--){ const x=M.get(day-i); if(x!==undefined){ pl++; same+=x; } h+=`<i class="${x===undefined?"":x?"y":"o"}">${x?"✓":""}</i>`; }
  return `<p class="dd-w"><span class="dd-7" role="img" aria-label="Your last seven days: ${pl} played, the same call on ${same}">${h}</span><b class="dd-r">${r>1?`${r} days in a row`:v.n>1?"Welcome back":"Day 1"}</b>${r>1?"":`<small>${v.n>1?`${v.n} days played so far.`:"A new one tomorrow. Kept only on this device."}</small>`}</p>`; }
/* what a friend receives: the question and the squares, never the answer or the name */
function ddAsk(x){ const day=dayNo(), M=new Map(DAYS.get().d), same=ddPick(x)===x.a; let sq=""; for(let i=Math.min(7,Math.max(1,DAYS.run(day)))-1;i>=0;i--) sq+=(i?M.get(day-i):same)?"\u{1F7E9}":"\u{1F7E8}";
  return {t:`Today's decision ${sq}\n\n${x.q}\n\n${same?"I made the same call as the person who faced it.":"The person who faced it did the opposite."} Your turn:`, u:`https://alienspacex.com/you-decide.html#first-${x.id}`}; }
function ddCardHTML(){ const x=ddToday(); return x?`<div class="ddc" id="ddc" data-ddid="${x.id}" data-day="${dayNo()}">${ddInner(x)}</div>`:""; }
function ddInner(x){ const j=ddPick(x), done=j!==null, who=`<a href="#${x.pid}-sp-whd">${esc(x.name)}</a>`;
  return `<p class="btag"><b class="iodc-k">Today's decision</b></p>
  <h2 class="iodc-t" id="ddq">${esc(x.q)}</h2>
  <div class="dd-o" role="group" aria-labelledby="ddq">${x.o.map((t,k)=>`<button type="button" data-dd="${k}"${done?` disabled class="${k===x.a?"ok":k===j?"no":""}"`:""}>${done&&k===x.a?`<span aria-hidden="true">✓</span> `:""}${esc(t)}</button>`).join("")}</div>
  ${done?`<div class="dd-a"><p class="dd-v" tabindex="-1"><b>${j===x.a?`Same call as ${who}.`:`${who} went the other way.`}</b> ${esc(x.w)}</p>${ddWeek()}<div class="dd-g"><a class="btn" href="https://alienspacex.com/you-decide.html#after-${x.id}" target="_top">Play five more ›</a><button type="button" class="btn ghost" data-ddask>Ask a friend</button></div></div>`:`<p class="dd-n">A real decision. Whose was it?</p>`}`; }
document.addEventListener("click", e=>{ const b=e.target.closest("[data-dd]"); if(!b||b.disabled) return; const box=b.closest("#ddc"), x=box&&ddItem(D.daily.l.find(t=>t[0]+t[1]===box.dataset.ddid)); if(!x) return;
  const k=+b.dataset.dd; V4.dd=[x.id,k]; hsSet({dd:V4.dd}); DAYS.add(+box.dataset.day,k===x.a,x.id,k); box.innerHTML=ddInner(x); box.classList.add("dd-new"); daySay();
  /* bring the whole answer into view without pushing its first line under the header */
  const v=box.querySelector(".dd-v"), r=box.querySelector(".dd-a").getBoundingClientRect(), need=Math.min(r.bottom-innerHeight+32, r.top-122), go=()=>{ if(need>0) window.scrollBy({top:need,behavior:REDUCED?"auto":"smooth"}); };
  go(); stgEnough(); if(k===x.a) ddPop(box);
  try{ v.focus({preventScroll:true}); }catch(_){} });
/* the same call as the person who faced it: a handful of paper flies out of the right answer. it never leaves the card */
function ddPop(box){ const b=box.querySelector("button.ok"); if(REDUCED||!b||!b.animate) return; const R=box.getBoundingClientRect(), r=b.getBoundingClientRect(), g=document.createElement("span"), C=["#ffd84d","#ff7a59","#5bb8ff","#8fdcae","#1f7a4d","#a98be8"];
  g.className="ddpop"; g.setAttribute("aria-hidden","true"); g.style.left=r.left-R.left+r.width/2+"px"; g.style.top=r.top-R.top+r.height/2+"px"; box.appendChild(g);
  for(let i=0;i<20;i++){ const e=document.createElement("i"), a=i/20*6.283+Math.random()*.3, x=Math.max(R.left-r.left-r.width/2+4,Math.min(R.right-r.left-r.width/2-4,Math.cos(a)*(r.width*.42+Math.random()*34))), y=Math.sin(a)*(30+Math.random()*30)-10; e.style.background=C[i%6]; g.appendChild(e);
    e.animate([{transform:"translate(0px,0px) rotate(0deg)",opacity:1},{transform:`translate(${x}px,${y}px) rotate(${200*Math.cos(a)}deg)`,opacity:1,offset:.5},{transform:`translate(${x}px,${y+44}px) rotate(${420*Math.cos(a)}deg)`,opacity:0}],{duration:900+Math.random()*350,easing:"cubic-bezier(.2,.7,.4,1)",fill:"forwards"}); }
  setTimeout(()=>g.remove(),1500); }
document.addEventListener("click", e=>{ const b=e.target.closest("[data-ddask]"); if(!b) return; const box=b.closest("#ddc"), x=box&&ddItem(D.daily.l.find(t=>t[0]+t[1]===box.dataset.ddid)); if(!x) return;
  const {t,u}=ddAsk(x), copy=()=>(navigator.clipboard?navigator.clipboard.writeText(t+" "+u):Promise.reject()).then(()=>v4toast("Copied. Paste it to a friend")).catch(()=>{ window.prompt("Copy this:", t+" "+u); });
  if(navigator.share) navigator.share({text:t,url:u}).catch(er=>{ if(!er||er.name!=="AbortError") copy(); }); else copy(); });
/* a page left open overnight: the countdown keeps time and the new decision appears by itself */
const daySay=()=>{ const e=document.querySelector("[data-dayline]"); if(e) e.innerHTML=dayLine(); };
function ddTick(){ const box=document.getElementById("ddc"); if(!box) return; if(+box.dataset.day!==dayNo()){ const x=ddToday(); if(x){ box.dataset.ddid=x.id; box.dataset.day=dayNo(); box.classList.remove("dd-new"); box.innerHTML=ddInner(x); daySay(); stageStart(); } return; }
  const z=document.querySelector("[data-ddleft]"); if(z) z.textContent=ddLeft(); }
setInterval(()=>{ if(!document.hidden) ddTick(); },20000); document.addEventListener("visibilitychange",()=>{ if(!document.hidden) ddTick(); }); addEventListener("pageshow",ddTick);
/* alienspacex.com/#today: the headline with the two daily things, opened, just under the names that stay on screen. Back keeps the old place */
function todayJump(){ if(location.hash!=="#today"||typeof hsGet().y==="number") return; setTimeout(()=>{ const c=document.getElementById("day"), h=document.querySelector(".home2>nav.sect2 .st"); if(!c) return; c.open=true; scrollTo({top:Math.max(0,c.getBoundingClientRect().top+scrollY-((h?h.offsetHeight:51)+10)),behavior:REDUCED?"auto":"smooth"}); },350); }
/* ---------- the home page as one path (24 Dec 2026): decide, play, learn, explore, come back. the headings read as one
   sentence from top to bottom, the menu carries the same names, and every band has one big thing, a few smaller ones and
   one line with the rest. small original drawings, no outside pictures ---------- */
const BALLG=`<circle cx="24" cy="24" r="21.5" fill="#fff"/><path d="M24 15.2l8.4 6.1-3.2 9.9H18.8l-3.2-9.9z" fill="#1c2420"/><path d="M24 15.2V7.6M32.4 21.3l7.1-2.6M29.2 31.2l4.5 6.2M18.8 31.2l-4.5 6.2M15.6 21.3l-7.1-2.6" stroke="#1c2420" stroke-width="2" fill="none"/><path d="M24 7.6l-6-3.9a21.5 21.5 0 0 1 12 0zM39.5 18.7l1.8-7a21.5 21.5 0 0 1 4 11.6zM33.7 37.4l7.2-.6a21.5 21.5 0 0 1-9.8 7.4zM14.3 37.4l2.6 6.8a21.5 21.5 0 0 1-9.8-7.4zM8.5 18.7l-5.8 4.6a21.5 21.5 0 0 1 4-11.6z" fill="#1c2420"/><circle cx="24" cy="24" r="21.5" fill="none" stroke="#1c2420" stroke-width="1.6"/>`;
const art=b=>`<svg class="art" viewBox="0 0 320 176" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${b}</svg>`;
const ART={
 yd:art(`<path fill="#dcedf8" d="M0 0h320v176H0z"/><path d="M0 128c60-22 110-22 160-8s110 12 160-6v62H0z" fill="#cbe6d5"/><path d="M140 176c2-24-8-40-60-56l22-10c40 10 54 22 58 36 4-14 18-26 58-36l22 10c-52 16-62 32-60 56z" fill="#fff"/>
<path d="M160 158V26" stroke="#a9713a" stroke-width="10" stroke-linecap="round"/><path d="M168 36H80L58 55l22 19h88z" fill="#2e6b4f" stroke="#1f5c40" stroke-width="3.5" stroke-linejoin="round"/><path d="M152 80h88l22 19-22 19h-88z" fill="#ffd84d" stroke="#d99a00" stroke-width="3.5" stroke-linejoin="round"/>
<text x="118" y="64" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="26" font-weight="700" fill="#fff">Buy</text><text x="200" y="108" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="26" font-weight="700" fill="#3a2a00">Wait</text>`),
 wtl:art(`<path fill="#e0f3e8" d="M0 0h320v176H0z"/><path d="M36 176c0-46 24-66 64-66s64 20 64 66z" fill="#2e6b4f"/><circle cx="100" cy="70" r="35" fill="#2e6b4f"/><path d="M156 176c0-46 24-66 64-66s64 20 64 66z" fill="#8fd6af"/><circle cx="220" cy="70" r="35" fill="#8fd6af"/>
<circle cx="160" cy="98" r="35" fill="#ffd84d" stroke="#e0f3e8" stroke-width="7"/><text x="160" y="108" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="27" font-weight="800" fill="#3a2a00">87%</text>`),
 tease:art(`<path fill="#fdeec0" d="M0 0h320v176H0z"/><g stroke="#e5b53b" stroke-width="6" stroke-linecap="round"><path d="M160 14v10M84 42l9 8M236 42l-9 8M58 92h13M262 92h-13"/></g>
<path d="M160 34c-34 0-56 24-56 53 0 21 11 32 20 42 5 6 7 11 7 17h58c0-6 2-11 7-17 9-10 20-21 20-42 0-29-22-53-56-53z" fill="#fffaf0" stroke="#c98a00" stroke-width="5" stroke-linejoin="round"/><path d="M134 156h52M140 168h40" stroke="#22304f" stroke-width="7" stroke-linecap="round"/>
<path d="M142 76c0-26 38-25 37-2-1 15-19 15-19 30" fill="none" stroke="#22304f" stroke-width="8.5" stroke-linecap="round"/><circle cx="160" cy="122" r="5.8" fill="#22304f"/>`),
 bias:art(`<path fill="#fbe3d8" d="M0 0h320v176H0z"/><path d="M82 30h46M91 32v42l-38 66c-5 9 1 18 11 18h82c10 0 16-9 11-18l-38-66V32" fill="#fffaf6" stroke="#22304f" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M74 108h62l18 32c4 7 0 13-7 13H63c-7 0-11-6-7-13z" fill="#ff9d86"/><circle cx="92" cy="128" r="7" fill="#fbe3d8"/><circle cx="118" cy="138" r="5" fill="#fbe3d8"/><circle cx="110" cy="96" r="5" fill="#ff9d86"/><circle cx="104" cy="78" r="3.6" fill="#ff9d86"/>
<g fill="none" stroke="#22304f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M200 62h76M214 48l-14 14 14 14M262 48l14 14-14 14"/><path d="M200 118h76M186 104l14 14-14 14M290 104l-14 14 14 14"/></g>`),
 map:`<svg class="sgo-b" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle cx="24" cy="24" r="21.5" fill="#8ec9f7"/><path d="M8 13c6-1 9 3 14 2s3 6-1 8-3 6-8 5-9-4-10-7c1-3 3-6 5-8zM27 27c5-2 10 0 14 1-1 5-4 9-8 12-3-1-3-4-5-6s-4-5-1-7zM30 6c4 1 8 4 10 7-3 2-6 1-9 0s-4-5-1-7z" fill="#7fcf9f"/><circle cx="24" cy="24" r="21.5" fill="none" stroke="#2f7fd0" stroke-width="2.4"/><g fill="#ffd84d" stroke="#a87200" stroke-width="1.2"><circle cx="15" cy="20" r="3"/><circle cx="34" cy="32" r="3"/><circle cx="35" cy="11" r="2.6"/></g></svg>`};
/* the sports: one tile each, two by two. names come from soccer/name.txt (D.game), cricket/name.txt (D.cric), baseball/name.txt (D.bbal) and tennis/name.txt (D.tenn, empty until it is live). the newest one carries "New" */
const SPART=b=>`<svg class="spa" viewBox="0 0 320 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${b}</svg>`;
const SPORTS=()=>[
 D.game&&["Football",D.game,"https://alienspacex.com/soccer.html","",SPART(`<path fill="#2b7f42" d="M0 0h320v250H0z"/><path fill="#33904c" d="M0 0h54v250H0zM108 0h54v250h-54zM216 0h54v250h-54z"/><g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4"><path d="M0 92h320"/><path d="M100 92a62 40 0 0 0 124 0"/></g><g stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"><path d="M196 26h96M196 42h96M196 58h96M196 74h96M212 14v78M228 14v78M244 14v78M260 14v78M276 14v78"/></g><path d="M192 92V12h104v80" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><path d="M134 100C160 66 196 48 238 44" fill="none" stroke="#ffd84d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 17"/><ellipse cx="88" cy="156" rx="40" ry="8" fill="#0c3a1c" opacity=".35"/><g transform="translate(47 70) scale(1.75) rotate(-12 24 24)">${BALLG}</g>`)],
 D.cric&&["Cricket",D.cric,"https://alienspacex.com/cricket.html",D.bbal?"":"New",SPART(`<path fill="#3c9450" d="M0 0h320v250H0z"/><path fill="#449f59" d="M0 0h320v34H0zM0 72h320v44H0zM0 164h320v60H0z"/><path d="M124 0h72l66 250H58z" fill="#e6d3a5"/><path d="M146 40h30l22 120h-76z" fill="#d8c08a" opacity=".7"/><path d="M62 176h196M96 104h128" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M150 118l-70 26M172 118l-62 28M194 118l-54 30" stroke="#6d5a2c" stroke-opacity=".28" stroke-width="8" stroke-linecap="round"/><g fill="#f8e3ae" stroke="#a9762c" stroke-width="3.4"><rect x="134" y="26" width="12" height="94" rx="5"/><rect x="155" y="26" width="12" height="94" rx="5"/><rect x="176" y="26" width="12" height="94" rx="5"/></g><path d="M139 22h22M161 22h22" stroke="#a9762c" stroke-width="9" stroke-linecap="round"/><path d="M139 22h22M161 22h22" stroke="#f8e3ae" stroke-width="4.4" stroke-linecap="round"/><g transform="translate(244 144) rotate(24) scale(.94)"><path d="M-7-108h14v52H-7z" fill="#1d6a45" stroke="#0f3d27" stroke-width="3"/><path d="M-7-94h14M-7-82h14M-7-70h14" stroke="#ffe08a" stroke-width="3"/><path d="M-10-56h20c3 8 11 9 12 18v96c0 9-8 12-22 12s-22-3-22-12v-96c1-9 9-10 12-18z" fill="#f6dda6" stroke="#a9762c" stroke-width="3.6" stroke-linejoin="round"/><path d="M0-30v88" stroke="#dcb872" stroke-width="5" stroke-linecap="round"/><path d="M-21-6h42" stroke="#1d6a45" stroke-width="13"/></g><path d="M36 14C50 34 60 52 68 74" fill="none" stroke="#ffd84d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 17"/><g transform="translate(6 -34)"><ellipse cx="78" cy="188" rx="30" ry="7" fill="#0c3a1c" opacity=".35"/><circle cx="76" cy="146" r="33" fill="#c8322c" stroke="#7d1914" stroke-width="3.4"/><g fill="none" stroke="#ffe9e4" stroke-width="3.4"><path d="M62 117c13 18 13 40 0 58"/><path d="M71 113.5c14 20 14 45 0 65" stroke-dasharray="3.4 5"/></g><ellipse cx="90" cy="131" rx="7" ry="4.6" fill="#fff" opacity=".32" transform="rotate(38 90 131)"/></g>`)],
 D.bbal&&["Baseball",D.bbal,"https://alienspacex.com/baseball.html",D.tenn?"":"New",SPART(`<path fill="#3f9a50" d="M0 0h320v250H0z"/><path d="M-70 250L180 0h52L-18 250zM34 250L284 0h52L86 250zM138 250L388 0h52L190 250z" fill="#4aa95c"/><path d="M160 262L-6 96C84-6 236-6 326 96z" fill="#cf9566"/><path d="M160 226l-70-70 70-70 70 70z" fill="#4aa95c"/><path d="M160 262L-6 96M160 262L326 96" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="160" cy="156" r="17" fill="#cf9566"/><path d="M152 155h16" stroke="#fff" stroke-width="4" stroke-linecap="round"/><g fill="#fff" stroke="#a9704a" stroke-width="2"><path d="M160 72l13 13-13 13-13-13z"/><path d="M231 143l13 13-13 13-13-13z"/><path d="M89 143l13 13-13 13-13-13z"/></g><g transform="translate(236 128) rotate(38)"><path d="M-6-14c0-34-7-46-9-66a15 15 0 0 1 30 0c-2 20-9 32-9 66l-1 58h-10z" transform="translate(0 6)" fill="#e9c58a" stroke="#8a5a28" stroke-width="3.400" stroke-linejoin="round"/><path d="M-7-82c1 14 5 28 7 44" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/><path d="M-5 24h10M-5 32h10M-5 40h10" stroke="#8a5a28" stroke-width="3"/><rect x="-9" y="49" width="18" height="8" rx="4" fill="#d9b075" stroke="#8a5a28" stroke-width="3"/></g><path d="M112 88C140 52 172 32 214 22" fill="none" stroke="#ffd84d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 17"/><ellipse cx="82" cy="156" rx="32" ry="7" fill="#0c3a1c" opacity=".30"/><circle cx="80" cy="116" r="35" fill="#fffdf8" stroke="#6b7a70" stroke-width="3.400"/><g fill="none" stroke="#c8322c"><path d="M56 91c15 14 15 36 0 50M104 91c-15 14-15 36 0 50" stroke-width="3.200"/><path d="M56 91c15 14 15 36 0 50M104 91c-15 14-15 36 0 50" stroke-width="9" stroke-dasharray="1.800 5.600"/></g>`)],
 D.tenn&&["Tennis",D.tenn,"https://alienspacex.com/tennis.html","New",SPART(`<path fill="#3f9a4e" d="M0 0h320v250H0z"/><path d="M52 0h44L30 250h-72zM140 0h40l22 250h-84zM224 0h44l94 250h-72z" fill="#49a859"/><path d="M74 26h172l58 236H16zM92 26L52 262M228 26l40 236M64 118h192M160 118V26" fill="none" stroke="#fff" stroke-width="4.600" stroke-linejoin="round"/><path d="M36 60h248v36H36z" fill="#123a24" opacity=".34"/><path d="M36 72h248M36 84h248M48 60v36M60 60v36M72 60v36M84 60v36M96 60v36M108 60v36M120 60v36M132 60v36M144 60v36M156 60v36M168 60v36M180 60v36M192 60v36M204 60v36M216 60v36M228 60v36M240 60v36M252 60v36M264 60v36M276 60v36" stroke="#fff" stroke-opacity=".20" stroke-width="1.600"/><path d="M34 58h252" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M32 54v46M288 54v46" stroke="#1d4d31" stroke-width="6" stroke-linecap="round"/><path d="M96 126C122 60 170 26 226 20" fill="none" stroke="#ffd84d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 17"/><g transform="translate(226 128) rotate(34)"><path d="M-13 17C-9 34-6 40-6 50M13 17c-4 17-7 23-7 33" fill="none" stroke="#22304f" stroke-width="7.400" stroke-linecap="round"/><path d="M0 48v52" stroke="#22304f" stroke-width="15" stroke-linecap="round"/><path d="M0 54v44" stroke="#f6dda6" stroke-width="9.500" stroke-linecap="round"/><path d="M-5 62l10 6M-5 72l10 6M-5 82l10 6" stroke="#a9762c" stroke-width="2.200" stroke-linecap="round"/><ellipse cx="0" cy="-26" rx="36" ry="46" fill="#fff" fill-opacity=".20"/><path d="M-24-58V6M-12-68v84M0-72v92M12-68v84M24-58V6M-31-46h62M-35-33h70M-36-20h72M-34-7h68M-28 6h56M-22-59h44" stroke="#fff" stroke-width="2.200" stroke-opacity=".92"/><ellipse cx="0" cy="-26" rx="36" ry="46" fill="none" stroke="#22304f" stroke-width="9"/><ellipse cx="0" cy="-26" rx="36" ry="46" fill="none" stroke="#5f86c9" stroke-width="3"/></g><ellipse cx="84" cy="166" rx="31" ry="7" fill="#0c3a1c" opacity=".32"/><circle cx="82" cy="126" r="34" fill="#dcee4a" stroke="#8b9b1d" stroke-width="3.400"/><path d="M60 100c19 14 19 38 0 52M104 100c-19 14-19 38 0 52" fill="none" stroke="#fff" stroke-width="5.400" stroke-linecap="round"/>`)]
].filter(Boolean);
/* the rest of Earth: the same tiles, each with the same yellow arc from where the story starts to where it ends */
const LOOK=()=>[
 ["Economics","Lemonade to GDP","https://alienspacex.com/economics/","x-eco",SPART(`<path fill="#b9572f" d="M0 0h320v250H0z"/><path fill="#a54a26" d="M0 126h320v124H0z"/><g transform="translate(9 0)"><path d="M36 60v78M128 60v78" stroke="#7a3216" stroke-width="7" stroke-linecap="round"/><path d="M34 98h96v44H34z" fill="#f6d9a8" stroke="#7a3216" stroke-width="4" stroke-linejoin="round"/><path d="M24 34h116v22H24z" fill="#fff6e0"/><path d="M24 34h23v22H24zM70 34h23v22H70zM117 34h23v22h-23z" fill="#ffd84d"/><path d="M24 56a11.600 11.600 0 0 0 23.200 0zM70.400 56a11.600 11.600 0 0 0 23.200 0zM116.800 56a11.600 11.600 0 0 0 23.200 0z" fill="#ffd84d"/><path d="M47.200 56a11.600 11.600 0 0 0 23.200 0zM93.600 56a11.600 11.600 0 0 0 23.200 0z" fill="#fff6e0"/><ellipse cx="62" cy="92" rx="11" ry="8" fill="#ffd84d" stroke="#c98a00" stroke-width="3"/><path d="M88 74h22v22a4 4 0 0 1-4 4H92a4 4 0 0 1-4-4z" fill="#ffeaa0" stroke="#fff" stroke-width="3"/></g><path d="M162 60C180 28 204 18 222 28" fill="none" stroke="#ffd84d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 15"/><g transform="translate(-9 0)"><circle cx="256" cy="84" r="42" fill="#7cc4ee"/><path d="M222 66c12-6 24 2 32-2s18 4 10 14-6 14-20 16-22-12-22-28zM262 108c8-6 22-4 28-12 2 12-10 24-22 28-6-4-10-10-6-16z" fill="#7fcf9f"/><circle cx="256" cy="84" r="42" fill="none" stroke="#fff" stroke-width="4"/><path d="M228 104l18-20 14 12 26-32M272 62l15 1 0 15" fill="none" stroke="#7a3216" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`)],
 ["Space","Big Bang to you","https://alienspacex.com/space/","x-spa",SPART(`<path fill="#17254f" d="M0 0h320v250H0z"/><path fill="#1f3268" d="M0 142c84-34 200-34 320 6v102H0z"/><g fill="#fff"><circle cx="24" cy="24" r="2.600"/><circle cx="130" cy="20" r="2"/><circle cx="176" cy="92" r="2.200"/><circle cx="302" cy="26" r="2.600"/><circle cx="206" cy="16" r="1.800"/><circle cx="148" cy="132" r="2"/><circle cx="22" cy="132" r="2"/><circle cx="300" cy="136" r="2"/><circle cx="118" cy="112" r="1.600"/></g><g transform="translate(86 80)"><path d="M0-50v16M0 34v16M-50 0h16M34 0h16M-35-35l11 11M24 24l11 11M-35 35l11-11M24-24l11-11" stroke="#ffd84d" stroke-width="6" stroke-linecap="round"/><circle r="22" fill="#ffe59a"/><circle r="12" fill="#fff"/></g><path d="M142 58C162 26 194 18 212 36" fill="none" stroke="#ffd84d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 15"/><g transform="translate(-8 0)"><circle cx="250" cy="82" r="36" fill="#5fb2f0"/><path d="M220 66c12-8 22 2 30-2s16 4 8 13-6 12-18 14-20-10-20-25zM256 104c8-6 18-4 26-12 0 12-10 20-20 24-6-3-9-7-6-12z" fill="#7fcf9f"/><circle cx="250" cy="82" r="36" fill="none" stroke="#bfe1fb" stroke-width="4"/><path d="M204 100c-14 14 4 16 26 10s66-28 70-40c2-7-8-8-18-6" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="4" stroke-linecap="round" stroke-dasharray="3 9"/></g>`)],
 ["Evolution","First cell to you","https://alienspacex.com/evolution/","x-evo",SPART(`<path fill="#1b7a72" d="M0 0h320v250H0z"/><path fill="#14655f" d="M0 112c40-12 76 10 116 0s60-10 84 4v134H0z"/><path fill="#3f9a50" d="M176 134c40-30 96-34 144-22v138H160c-6-46 0-98 16-116z"/><path d="M22 44c10-8 20-8 30 0s20 8 30 0M104 34c8-6 16-6 24 0" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/><g transform="translate(10 0)"><path d="M36 92c-4-22 16-36 38-32 22-2 40 14 36 36 2 22-18 34-38 30-22 2-38-14-36-34z" fill="#a9ecd0" stroke="#eafff5" stroke-width="5"/><circle cx="78" cy="94" r="13" fill="#2f8f77"/><circle cx="82" cy="90" r="4" fill="#eafff5"/><g fill="#2f8f77"><circle cx="54" cy="80" r="4"/><circle cx="58" cy="108" r="3.400"/><circle cx="96" cy="74" r="3.400"/></g></g><path d="M134 64C156 30 190 20 218 32" fill="none" stroke="#ffd84d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 15"/><g stroke="#fff3d6" stroke-linecap="round" fill="none"><path d="M254 66v30" stroke-width="17"/><path d="M250 100l-7 26M259 100l8 24" stroke-width="8.500"/><path d="M247 68l-15 20M261 68l17-13" stroke-width="7"/></g><circle cx="254" cy="42" r="12.500" fill="#fff3d6"/>`)],
 ["Technology","First tool to you","https://alienspacex.com/technology/","x-tec",SPART(`<path fill="#4b4280" d="M0 0h320v250H0z"/><path fill="#3f3770" d="M0 132h320v118H0z"/><path d="M0 40h26M40 40h10M0 62h14M294 24h26M280 24h4M300 140h20" stroke="#fff" stroke-opacity=".20" stroke-width="5" stroke-linecap="round"/><g transform="translate(16 2)"><path d="M70 26c22 20 34 48 26 78-4 16-18 26-32 24-18-2-28-18-26-38 2-26 14-48 32-64z" fill="#cfc6b6" stroke="#8c8272" stroke-width="4" stroke-linejoin="round"/><path d="M70 26l-6 40-26 26M64 66l22 20 10 18M64 66l4 36-4 26M86 86l-18 16-28 4" fill="none" stroke="#8c8272" stroke-width="3.600" stroke-linejoin="round" stroke-linecap="round"/></g><path d="M126 60C146 28 172 18 192 24" fill="none" stroke="#ffd84d" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 15"/><g transform="translate(29 9) scale(.86)"><path d="M230 34v-14M250 34v-14M270 34v-14M230 134v14M250 134v14M270 134v14M200 64h-14M200 84h-14M200 104h-14M300 64h14M300 84h14M300 104h14" stroke="#bfe6ff" stroke-width="6" stroke-linecap="round"/><rect x="200" y="34" width="100" height="100" rx="16" fill="#9fdcff" stroke="#e6f6ff" stroke-width="5"/><rect x="224" y="58" width="52" height="52" rx="10" fill="#2b2756"/><circle cx="241" cy="80" r="4.600" fill="#9fdcff"/><circle cx="259" cy="80" r="4.600" fill="#9fdcff"/><path d="M240 94c6 5 14 5 20 0" fill="none" stroke="#9fdcff" stroke-width="4" stroke-linecap="round"/></g>`)]
];
const tile4=([t,g,h,x,a],badge)=>`<a class="sport ${x}" href="${h}" target="_top">${a}<span><b>${t}</b><small>${esc(g)}</small></span>${badge?`<em>${badge}</em>`:""}</a>`;
function sportsHTML(){ const L=SPORTS(); return L.length?`<nav class="sports n${L.length}" aria-label="Pick a stadium">${L.map(([t,g,h,b,a])=>tile4([t,g,h,"",a],b).replace('target="_top"','target="_top" data-bg="#cfe3ea"')).join("")}</nav>`:""; }
/* the stadium on the first screen (drawn by make_scene.py) is the front door, and a section of its own. its two signs are
   links: LEARN leads down to the people and their ideas, PLAY to the matches. the ball hits one sign, the Alien heads it over
   to the other, and each sign swings and lights up: three times at most, never while the picture is out of sight, and not at
   all for people who ask for less motion. the ball stays inside its picture. a tap on the stadium shows a trick at any time */
const STG={q:[],n:0,t:0,first:true,seen:false,io:null}, HEAD=[-61,-106], STGASK="Where to first?", stg=q=>document.querySelector(q?".stage "+q:".stage"), stgSigns=()=>[...document.querySelectorAll(".stage .sgn")];
function stageHTML(){ const sg=(id,say)=>`<a class="sgn sgn-${id}" href="#${id}" aria-label="${say}">${SIGNS[id]}</a>`;
  return `<div class="stage">${SCENE.replace("@A@","The green Alien reads its guide in the middle of a small stadium. Two signs hang above it: Learn and Play.").replace("@T@",esc((REDUCED?STGASK:`Day ${alienLine()[0]} on Earth`).toUpperCase()))}<span class="bl" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false">${BALLG}</svg></span>${sg("learn","Learn: the people and their ideas")}${sg("play","Play: the matches and the short games")}</div>`; }
/* the text on the top board rolls over like a stadium ticker */
function stageSay(t){ const e=stg(".tk"); t=t.toUpperCase(); if(!e||e.textContent===t) return; if(REDUCED||!e.animate){ e.textContent=t; return; }
  e.animate([{transform:"none"},{transform:"translateY(-17px)"}],{duration:200,easing:"ease-in"}).onfinish=()=>{ e.textContent=t; e.animate([{transform:"translateY(17px)"},{transform:"none"}],{duration:300,easing:"ease-out"}); }; }
function stgStop(){ STG.q.forEach(a=>typeof a==="number"?clearTimeout(a):a.cancel()); STG.q=[]; }
const stgBusy=()=>stg(".bl").getAnimations().length>0, stgAt=(ms,f)=>STG.q.push(setTimeout(()=>{ if(stg()) f(); },ms)), stgMove=(e,k,o)=>{ if(e&&e.animate) STG.q.push(e.animate(k,o)); }, UP="cubic-bezier(.33,.66,.66,1)", DOWN="cubic-bezier(.33,0,.66,.33)";
/* the ball obeys one gravity everywhere. hops: [x, y, height above the higher end], in units of the drawing, counted from where
   it lies at the Alien's feet. returns the moment of each landing in milliseconds */
function stgBall(hops){ const B=stg(".bl"), u=stg().clientWidth/360, X=[[0,0]], Y=[[0,0,UP]], at=[]; let T=0,x=0,y=0;
  hops.forEach(([nx,ny,h])=>{ const top=Math.min(y,ny)-h, a=39*Math.sqrt(y-top), b=39*Math.sqrt(ny-top); if(a>0) Y.push([T+a,top,DOWN,x+(nx-x)*a/(a+b)]); else Y[Y.length-1][2]=DOWN; T+=a+b; x=nx; y=ny; X.push([T,x]); Y.push([T,y,UP,x]); at.push(T); });
  stgMove(B,X.map(([t,v])=>({transform:`translateX(${v*u}px)`,offset:t/T})),{duration:T});
  stgMove(B&&B.firstElementChild,Y.map(([t,v,e,w])=>({transform:`translateY(${v*u}px) rotate(${(w||0)*2.4+360*t/T}deg)`,offset:t/T,easing:e})),{duration:T});
  stgMove(stg(".sc-s"),[{opacity:.28},{opacity:0,offset:.1},{opacity:0,offset:.88},{opacity:.28}],{duration:T}); return at; }
/* a part of the Alien: [moment, transform, easing]. added on top of its own quiet breathing and blinking */
const stgPose=(q,all,k)=>{ let p=0; k=[[0,"none"],...k.filter(([t])=>t>p&&t<all&&(p=t)),[all,"none"]].map(([t,v,s])=>({transform:v,offset:t/all,easing:s||"ease-in-out"})); document.querySelectorAll(".stage "+q).forEach(e=>stgMove(e,k,{duration:all,composite:"add"})); },
  stgJump=(all,at)=>stgPose(".al-b",all,at.flatMap(t=>[[t-230,"translateY(0px)"],[t-150,"translateY(4px)",UP],[t,"translateY(-13px)",DOWN],[t+140,"translateY(2px)"],[t+230,"translateY(0px)"]]));
function stgCheer(n){ const S=stg(); S.style.setProperty("--n",n); S.classList.remove("cheer"); void S.offsetWidth; S.classList.add("cheer"); }
/* a sign swings on its two hooks and lights up. k: how hard it was hit */
function stgHit(b,k=1){ if(!b||!b.isConnected) return; const w=b.offsetWidth*3;
  stgMove(b,[[0,0],[-38,.13],[24,.36],[-14,.58],[7,.79],[0,1]].map(([a,o])=>({transform:`perspective(${w}px) rotateX(${a*k}deg)`,offset:o,easing:"ease-in-out"})),{duration:1050});
  stgMove(b,[{boxShadow:"0 0 0 0 rgba(242,183,5,.85)"},{boxShadow:"0 0 0 13px rgba(242,183,5,0)"}],{duration:760,easing:"ease-out"}); }
/* the light nudge: the ball hits LEARN, the Alien heads it over to PLAY */
function stgNudge(){ const S=stg(), b=stgSigns(); if(!S||b.length!==2||!STG.seen||document.hidden||S.contains(document.activeElement)||stgBusy()) return false;
  stgStop(); const at=stgBall([[...HEAD,9],[-141,-98,12],[...HEAD,12],[19,-98,12],[9,0,0],[2,0,13],[0,0,5]]), all=at[6], L=(k,d)=>`translate(${k*3}px,${d}px)`, H=(a,d)=>`rotate(${a}deg) translateY(${d}px)`;
  stgAt(at[1]-20,()=>{ stgHit(b[0]); stgCheer(1); }); stgAt(at[3]-20,()=>{ stgHit(b[1]); stgCheer(1); }); stgJump(all,[at[0],at[2]]);
  stgPose(".al-h",all,[[at[0],H(0,-2)],[at[0]+170,H(-7,0)],[at[1]+60,H(-7,0)],[at[2],H(0,-2)],[at[2]+170,H(7,0)],[at[3]+60,H(7,0)],[at[4],H(5,0)],[at[5],H(2,0)]]);
  stgPose(".al-e",all,[[at[0]*.35,L(1,3)],[at[0]-90,L(0,-4)],[at[0]+170,L(-1,-3)],[at[1]+60,L(-1,-3)],[at[2]-60,L(0,-4)],[at[2]+170,L(1,-3)],[at[3]+60,L(1,-3)],[at[4]-60,L(1,4)],[at[5],L(1,4)]]);
  stageSay(STGASK); return true; }
function stgPlan(ms){ clearTimeout(STG.t); if(STG.n<3) STG.t=setTimeout(()=>{ if(!stg()) return; if(stgNudge()) STG.n++; stgPlan(9000); },ms); }
/* a visitor who has already answered today's decision knows the place: one nudge is enough */
function stageStart(){ stgStop(); clearTimeout(STG.t); STG.seen=false; if(STG.io){ STG.io.disconnect(); STG.io=null; } const S=stg(); if(!S) return; const x=ddToday();
  STG.n=x&&ddPick(x)!==null?2:Math.min(STG.n,2); STG.first=true;
  if(REDUCED||!S.getAnimations||!("IntersectionObserver" in window)) return;
  STG.io=new IntersectionObserver(es=>{ const v=es[es.length-1].isIntersecting; if(v===STG.seen) return; STG.seen=v; if(v){ stgPlan(STG.first?1500:5000); STG.first=false; } else clearTimeout(STG.t); },{threshold:.6}); STG.io.observe(S); }
const stgEnough=()=>{ STG.n=3; clearTimeout(STG.t); };  /* the visitor has found something to do: no more nudges on this visit */
/* the trick: up to the head, once more, down again. then the two signs light up */
function stgTrick(){ stgStop(); const at=stgBall([[...HEAD,9],[...HEAD,13],[0,0,6],[0,0,13],[0,0,4]]), all=at[4]; stgJump(all,[at[0],at[1]]); stgPose(".al-e",all,[[at[0]-90,"translate(0px,-4px)"],[at[1],"translate(0px,-4px)"],[at[2],"translate(3px,4px)"]]);
  stgAt(at[0],()=>stgCheer(2)); stgAt(at[2]+60,()=>stgSigns().forEach(b=>stgHit(b,.3))); stageSay(STGASK); }
document.addEventListener("click", e=>{ if(e.target.closest(".sgn")){ stgEnough(); return; } const S=e.target.closest(".stage"); if(!S||REDUCED||!S.getAnimations||stgBusy()) return; stgTrick(); STG.n++; stgPlan(9000); });
/* below the opening the page is one sheet of paper: no frames, every part a wash of colour, and something flies from each part to
   the next on a dotted line and comes to rest beside its name. make_passes.py writes the points. a line is drawn in full unless
   the visitor's device likes movement: then it waits, unseen, until it is on the screen, and flies once on each visit */
const PASSES={play:[[3,50],[12.6,42.4],[22.7,35.5],[33.2,29.2],[44,23.4],[55,18.3],[66.4,13.7],[78,9.7],[89.7,6.3],[101.6,3.5],[113.6,1.3],[125.8,-0.3],[138,-1.3],[150.2,-1.6],[162.4,-1.2],[174.6,-0.2],[186.7,1.5],[198.7,3.9],[210.5,7.1],[222.1,11],[233.4,15.6],[244.4,20.9],[255.1,27],[265.3,33.7],[275,41.1],[284.2,49.2],[292.9,57.8],[301,66.9],[308.6,76.5],[315.6,86.6],[322,97]],learn:[[3,22],[10.8,31.9],[19.8,40.6],[29.8,48.2],[40.5,54.7],[51.9,60],[63.7,64.2],[75.9,67.3],[88.3,69.1],[100.9,69.8],[113.4,69.2],[125.8,67],[137.8,63.3],[149,57.8],[159,50.2],[166.6,40.2],[170,28.3],[167.1,16.3],[157,9.3],[144.7,10.3],[136.4,19.2],[136.4,31.5],[141.9,42.8],[150.5,51.8],[161.1,58.6],[172.8,63.1],[185.1,65.5],[197.6,66.4],[210.2,66.5],[222.8,66.2],[235.3,65.9],[247.9,65.9],[260.4,66.8],[272.8,68.9],[284.9,72.1],[296.7,76.5],[308.1,81.8],[319,88]],explore:[[3,44],[10,33.8],[18.9,25.3],[29.7,19.4],[41.8,17],[54.1,18.1],[65.7,22.4],[76.1,29],[85.3,37.2],[94.1,45.9],[104,53.3],[115.2,58.5],[127.3,60.2],[139.4,57.8],[150.3,52.1],[160,44.4],[168.5,35.4],[177.3,26.7],[187.4,19.6],[198.8,15],[211.1,13.8],[223.1,16.3],[234.1,21.9],[243.8,29.6],[252.4,38.5],[260.8,47.5],[270,55.7],[280,63.1],[290.4,69.7],[300.8,76.5],[310.7,83.9],[320,92]],again:[[3,72],[9.5,61.2],[17.4,51.3],[26.2,42.4],[35.9,34.3],[46.3,27.2],[57.3,20.9],[68.6,15.4],[80.3,10.7],[92.3,6.7],[104.5,3.4],[116.8,0.8],[129.3,-1.2],[141.8,-2.6],[154.4,-3.4],[167,-3.5],[179.6,-3.1],[192.2,-2.1],[204.7,-0.4],[217.1,1.8],[229.4,4.7],[241.5,8.2],[253.5,12.3],[265.1,17.1],[276.5,22.5],[287.6,28.6],[298.2,35.4],[308.4,42.9],[318,51]]};
const PASSO={play:`<g transform="scale(.72) translate(-24 -24)">${BALLG}</g>`,
  learn:'<path class="fold" d="M-21 -13.500L20 0L-21 13.500L-13.500 1z"/><path class="fold" d="M-13.500 1L20 0"/>',
  explore:'<path d="M-10.500 -4a10.500 11.500 0 0 1 21 0z" fill="#b5f0cc" stroke="#45a873" stroke-width="2"/><ellipse rx="22" ry="7.800" fill="#ffd84d" stroke="#b88300" stroke-width="2.200"/><path d="M-12 .8h.01M0 2.600h.01M12 .8h.01" stroke="#7a5600" stroke-width="3.600" stroke-linecap="round"/>',
  again:'<path class="ry" d="M0 -20.500v-5.500M0 20.500v5.500M-20.500 0h-5.500M20.500 0h5.500M-14.500 -14.500l-3.900 -3.900M14.500 14.500l3.900 3.900M-14.500 14.500l-3.900 3.900M14.500 -14.500l3.900 -3.900" stroke="#e0a100" stroke-width="3" stroke-linecap="round"/><circle r="14.500" fill="#ffd84d" stroke="#e0a100" stroke-width="2.400"/>'};
const passAng=(k,P)=>{ let a=0; return P.map((p,i)=>{ if(k==="play") return Math.round((i/(P.length-1)-1)*900); if(k==="again") return 0; const q=P[Math.min(i+1,P.length-1)], o=P[Math.max(i-1,0)]; let b=Math.atan2(q[1]-o[1],q[0]-o[0])*180/Math.PI; while(b-a>180) b-=360; while(b-a<-180) b+=360; a=b; return Math.round(k==="learn"?b:b*.32); }); };
const passHTML=k=>{ const P=PASSES[k], n=P.length-1, a=passAng(k,P)[n]; return `<svg class="pass" data-p="${k}" viewBox="0 0 345 120" aria-hidden="true" focusable="false">${P.slice(0,-1).map(([x,y],i)=>Math.hypot(P[n][0]-x,P[n][1]-y)<(k==="again"?28:23)?"":`<circle cx="${x}" cy="${y}" r="2.600" style="--i:${i}"/>`).join("")}<g class="po" transform="translate(${P[n].join(" ")}) rotate(${((a%360)+360)%360})">${PASSO[k]}</g></svg>`; };
const PASSED=new Set();
function passFly(e){ const k=e.dataset.p, P=PASSES[k], A=passAng(k,P), o=e.querySelector(".po"), T=P.length*36, f=P.map(([x,y],i)=>({transform:`translate(${x}px,${y}px) rotate(${A[i]}deg)`,offset:i/(P.length-1)}));
  e.classList.remove("arm"); e.classList.add("fly"); PASSED.add(k); const [x,y]=P[P.length-1], a=A[A.length-1], at=(d,s,t,z)=>({transform:`translate(${x}px,${y+d}px) rotate(${a}deg) scale(${s})`,offset:t,easing:z||"ease-in-out"});
  o.animate(f,{duration:T,easing:"linear"}).onfinish=()=>o.animate(k==="play"?[at(0,1,0,"cubic-bezier(.2,.6,.4,1)"),at(-11,1,.32,"cubic-bezier(.6,0,.8,.4)"),at(0,1,.62,"cubic-bezier(.2,.6,.4,1)"),at(-3,1,.8,"cubic-bezier(.6,0,.8,.4)"),at(0,1,1)]:k==="again"?[at(0,1,0),at(0,1.22,.4),at(0,1,1)]:[at(0,1,0),at(3,1,.45),at(0,1,1)],{duration:k==="play"?560:620}); }
function passStart(){ if(passStart.o){ passStart.o.disconnect(); passStart.o=null; } const L=[...document.querySelectorAll(".pass")].filter(e=>!PASSED.has(e.dataset.p)); if(!L.length||REDUCED||!L[0].animate||!("IntersectionObserver" in window)) return;
  passStart.o=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting&&!document.hidden){ passStart.o.unobserve(e.target); passFly(e.target); } }),{rootMargin:"-46px 0px -7% 0px",threshold:.75}); L.forEach(e=>{ e.classList.add("arm"); passStart.o.observe(e); }); }
/* one part of the page: its name (the same word as in the menu) and how long it takes, a heading, one line, the content */
const band=(id,tag,time,h,p,body)=>`<section class="band b-${id}" id="${id}" aria-labelledby="${id}h">${passHTML(id)}${tag?`<p class="btag"><b>${tag}</b>${time?`<span>${time}</span>`:""}</p>`:""}<h2 class="roomh" id="${id}h">${h}</h2><p class="roomp">${p}</p>${body}</section>`;
const toy=([h,a,t,x])=>`<a class="toy" href="${h}" target="_top">${a}<span><b>${t}</b><small>${x}</small></span></a>`;
function playHTML(){ return band("play","Play","about 4 minutes a match","Try it with a crowd watching.","Make the right call and your player scores.",
  sportsHTML()+`<h3 class="roomk">No time for a match?</h3><nav class="toys" aria-label="Four shorter games">${[["https://alienspacex.com/you-decide.html",ART.yd,"You decide","Five real moments"],["https://alienspacex.com/who-thinks-like-you.html",ART.wtl,"Who thinks like you?","Ten quick questions"],["https://alienspacex.com/who-thinks-like-you.html#teasers",ART.tease,"Brain teasers","Ten quick puzzles"],["https://alienspacex.com/who-thinks-like-you.html#biaslab",ART.bias,"Bias Lab","Seven brain traps"]].map(toy).join("")}</nav>`); }
/* the newest of the owner's long articles (longread.py). nothing shows until there is one. "New" for its first seven days */
const READ=`<svg class="lrgo-a" viewBox="0 0 104 84" aria-hidden="true" focusable="false"><g fill="none" stroke="#45a873" stroke-width="2.400" stroke-linecap="round"><path d="M39 19Q35 9 29 6M65 19Q69 9 75 6"/></g><g fill="#ffd84d" stroke="#d99a00" stroke-width="1.300"><circle cx="28" cy="5" r="4"/><circle cx="76" cy="5" r="4"/></g><path d="M52 14c30 0 41 21 36 39-4 13-22 23-36 24-14-1-32-11-36-24C11 35 22 14 52 14z" fill="#b5f0cc" stroke="#45a873" stroke-width="2.200"/><g fill="#22304f"><ellipse cx="36" cy="47" rx="9.500" ry="11"/><ellipse cx="68" cy="47" rx="9.500" ry="11"/></g><g fill="#fff"><circle cx="33" cy="47" r="3.600"/><circle cx="65" cy="47" r="3.600"/><circle cx="40" cy="53" r="1.600"/><circle cx="72" cy="53" r="1.600"/></g><g fill="none" stroke="#c0712b" stroke-width="2.200"><circle cx="36" cy="46" r="13"/><circle cx="68" cy="46" r="13"/><path d="M49 45q3-2.600 6 0"/></g><rect x="1" y="64" width="102" height="18" rx="9" fill="#fff6da" stroke="#d9c186" stroke-width="1.600"/><g fill="none" stroke="#d9c186" stroke-width="1.500"><circle cx="10" cy="73" r="5"/><circle cx="94" cy="73" r="5"/></g><g fill="#a6ecc2" stroke="#45a873" stroke-width="2"><path d="M23 75c-2-7 1-13 7-13s9 6 7 13M67 75c-2-7 1-13 7-13s9 6 7 13"/></g></svg>`;
function longHTML(){ const L=D.long; if(!L) return ""; const t=(Date.now()-new Date(L.d+"T00:00:00"))/864e5; return `<h3 class="roomk">Or sit down with a long read</h3>
  <a class="lrgo" href="https://alienspacex.com/${L.url}" target="_top">${READ}<span><small>${esc(L.name)} · ${L.m} min</small><b>${esc(L.t)}</b></span>${t>=0&&t<7?'<em>NEW</em>':""}<i aria-hidden="true">›</i></a>${new Date()<=new Date(L.next+"T23:59:00")?`<p class="lrn">The next one comes on ${L.nd}.</p>`:""}`; }
function learnHTML(doors,nIdeas,search){ return band("learn","Learn","2 minutes an idea","Meet the people who made the call.",`${INV.length} lives, ${nIdeas.toLocaleString("en-US")} short ideas, all with sources.`,
  `<div class="read2"><div class="names"><h3 class="roomk">Start with a name you know</h3>
  <nav class="ppl" aria-label="Eight people to meet first">${CLASSICS.filter(k=>PACKS[k]).map(k=>`<a href="#${k}" aria-label="${esc(PACKS[k].name)}"><span class="ava a-${k}" aria-hidden="true">${objOf(k)}</span><b>${esc(PACKS[k].name.split(" ").pop())}</b></a>`).join("")}</nav></div>
  <div class="groups"><div class="browse"><div class="explore">${doors}</div></div>
  ${search}${trailHTML()}</div></div>
  <a class="mapgo" href="https://alienspacex.com/world-map.html" target="_top">${ART.map}<span><b>The world map</b><small>400 years of money ideas</small></span><i aria-hidden="true">›</i></a>${longHTML()}
  <details class="starth" id="start"><summary>Or follow a reading path</summary><div class="ways">${PATHS.map(([k,t,st])=>`<details class="way" name="way"><summary>${t}</summary><ol>${st.map(x=>`<li><a href="${pathHref(x)}"${/^https/.test(x[0])?' target="_top"':""}>${esc(pathName(x))}</a></li>`).join("")}</ol></details>`).join("")}</div></details>`); }
function lookHTML(){ return band("explore","Explore","one scroll each","Then look at the rest of Earth.","Money is only one small corner of it.",
  `<nav class="sports n4" aria-label="The rest of Earth">${LOOK().map(x=>tile4(x)).join("")}</nav>`); }
/* the picture on the first screen (flow/r2/scene.py draws it) */
const SIGNS={learn:`<svg viewBox="0 0 92 34" aria-hidden="true" focusable="false"><rect x="1.200" y="1.200" width="89.600" height="31.600" rx="8" fill="#1c3a2a" stroke="#ffd84d" stroke-width="2.400"/><text x="37" y="22" text-anchor="middle">LEARN</text><circle cx="75" cy="17" r="9" fill="#ffd84d"/><path d="M75 12.600v8.200M71.200 17.400l3.800 3.800 3.800-3.800" fill="none" stroke="#2a2410" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>`,play:`<svg viewBox="0 0 92 34" aria-hidden="true" focusable="false"><rect x="1.200" y="1.200" width="89.600" height="31.600" rx="8" fill="#1c3a2a" stroke="#ffd84d" stroke-width="2.400"/><text x="38" y="22" text-anchor="middle">PLAY</text><circle cx="75" cy="17" r="9" fill="#ffd84d"/><path d="M75 12.600v8.200M71.200 17.400l3.800 3.800 3.800-3.800" fill="none" stroke="#2a2410" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>`};
const SCENE=`<svg class="scene" viewBox="0 0 360 172" role="img" aria-label="@A@"><defs><clipPath id="tkc"><rect x="60" y="2" width="240" height="18" rx="5"/></clipPath></defs><path class="sc-l" d="M34 18L96 150H190zM326 18L264 150H170z" fill="#fff6c8"/><path d="M34 104V26" stroke="#a87b22" stroke-width="4" stroke-linecap="round"/><rect x="17" y="6" width="34" height="21" rx="5" fill="#fffdf4" stroke="#a87b22" stroke-width="2.600"/><path d="M25 12.500h.01M34 12.500h.01M43 12.500h.01M25 20.500h.01M34 20.500h.01M43 20.500h.01" stroke="#f2b705" stroke-width="5.400" stroke-linecap="round"/><path d="M326 104V26" stroke="#a87b22" stroke-width="4" stroke-linecap="round"/><rect x="309" y="6" width="34" height="21" rx="5" fill="#fffdf4" stroke="#a87b22" stroke-width="2.600"/><path d="M317 12.500h.01M326 12.500h.01M335 12.500h.01M317 20.500h.01M326 20.500h.01M335 20.500h.01" stroke="#f2b705" stroke-width="5.400" stroke-linecap="round"/><path d="M50 11H310" stroke="#a87b22" stroke-width="4"/><path d="M72 18v9M128 18v9M232 18v9M288 18v9" stroke="#0f2318" stroke-width="2.600"/><rect x="60" y="2" width="240" height="18" rx="5" fill="#12271c"/><g clip-path="url(#tkc)"><text class="tk" x="180" y="14.800" text-anchor="middle">@T@</text></g><path class="sc-a" d="M10 142C12 92 76 56 180 56s168 36 170 86z" fill="#eec565"/><path class="sc-b" d="M30 142C40 106 98 82 180 82s140 24 150 60z" fill="#f8dc8f"/><g class="cr" style="--r:0"><path style="--k:0" d="M17 124C40 86 100 64 180 64s140 22 163 60" stroke="#c8523a" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-0"/><path style="--k:1" d="M17 124C40 86 100 64 180 64s140 22 163 60" stroke="#fff" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-8.6"/><path style="--k:2" d="M17 124C40 86 100 64 180 64s140 22 163 60" stroke="#2c6fa8" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-17.2"/><path style="--k:3" d="M17 124C40 86 100 64 180 64s140 22 163 60" stroke="#fff3c9" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-25.8"/><path style="--k:0" d="M17 124C40 86 100 64 180 64s140 22 163 60" stroke="#1f7a4d" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-34.4"/><path style="--k:1" d="M17 124C40 86 100 64 180 64s140 22 163 60" stroke="#fff" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-43"/><path style="--k:2" d="M17 124C40 86 100 64 180 64s140 22 163 60" stroke="#e0793f" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-51.6"/></g><g class="cr" style="--r:1"><path style="--k:0" d="M27 126C52 94 108 74 180 74s128 20 153 52" stroke="#fff" stroke-width="6" stroke-dasharray="0 68.8" stroke-dashoffset="-0"/><path style="--k:1" d="M27 126C52 94 108 74 180 74s128 20 153 52" stroke="#7c5bb0" stroke-width="6" stroke-dasharray="0 68.8" stroke-dashoffset="-8.6"/><path style="--k:2" d="M27 126C52 94 108 74 180 74s128 20 153 52" stroke="#fff3c9" stroke-width="6" stroke-dasharray="0 68.8" stroke-dashoffset="-17.2"/><path style="--k:3" d="M27 126C52 94 108 74 180 74s128 20 153 52" stroke="#2e6b4f" stroke-width="6" stroke-dasharray="0 68.8" stroke-dashoffset="-25.8"/><path style="--k:0" d="M27 126C52 94 108 74 180 74s128 20 153 52" stroke="#fff" stroke-width="6" stroke-dasharray="0 68.8" stroke-dashoffset="-34.4"/><path style="--k:1" d="M27 126C52 94 108 74 180 74s128 20 153 52" stroke="#c8523a" stroke-width="6" stroke-dasharray="0 68.8" stroke-dashoffset="-43"/><path style="--k:2" d="M27 126C52 94 108 74 180 74s128 20 153 52" stroke="#fff3c9" stroke-width="6" stroke-dasharray="0 68.8" stroke-dashoffset="-51.6"/><path style="--k:3" d="M27 126C52 94 108 74 180 74s128 20 153 52" stroke="#2c6fa8" stroke-width="6" stroke-dasharray="0 68.8" stroke-dashoffset="-60.2"/></g><g class="cr" style="--r:2"><path style="--k:0" d="M42 128C66 104 114 90 180 90s114 14 138 38" stroke="#2e6b4f" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-0"/><path style="--k:1" d="M42 128C66 104 114 90 180 90s114 14 138 38" stroke="#fff" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-8.6"/><path style="--k:2" d="M42 128C66 104 114 90 180 90s114 14 138 38" stroke="#e0793f" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-17.2"/><path style="--k:3" d="M42 128C66 104 114 90 180 90s114 14 138 38" stroke="#fff" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-25.8"/><path style="--k:0" d="M42 128C66 104 114 90 180 90s114 14 138 38" stroke="#2c6fa8" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-34.4"/><path style="--k:1" d="M42 128C66 104 114 90 180 90s114 14 138 38" stroke="#fffdf4" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-43"/><path style="--k:2" d="M42 128C66 104 114 90 180 90s114 14 138 38" stroke="#7c5bb0" stroke-width="6" stroke-dasharray="0 60.2" stroke-dashoffset="-51.6"/></g><g class="cr" style="--r:3"><path style="--k:0" d="M56 128C78 110 120 99 180 99s102 11 124 29" stroke="#fff" stroke-width="6" stroke-dasharray="0 51.6" stroke-dashoffset="-0"/><path style="--k:1" d="M56 128C78 110 120 99 180 99s102 11 124 29" stroke="#c8523a" stroke-width="6" stroke-dasharray="0 51.6" stroke-dashoffset="-8.6"/><path style="--k:2" d="M56 128C78 110 120 99 180 99s102 11 124 29" stroke="#fffdf4" stroke-width="6" stroke-dasharray="0 51.6" stroke-dashoffset="-17.2"/><path style="--k:3" d="M56 128C78 110 120 99 180 99s102 11 124 29" stroke="#1f7a4d" stroke-width="6" stroke-dasharray="0 51.6" stroke-dashoffset="-25.8"/><path style="--k:0" d="M56 128C78 110 120 99 180 99s102 11 124 29" stroke="#fff" stroke-width="6" stroke-dasharray="0 51.6" stroke-dashoffset="-34.4"/><path style="--k:1" d="M56 128C78 110 120 99 180 99s102 11 124 29" stroke="#e0793f" stroke-width="6" stroke-dasharray="0 51.6" stroke-dashoffset="-43"/></g><ellipse cx="180" cy="140" rx="174" ry="31" fill="#3f9a55"/><path d="M92 113Q78 140 92 167L138 170.300Q128 140 138 109.700zM222 109.700Q232 140 222 170.300L268 167Q282 140 268 113z" fill="#4cab63"/><ellipse cx="180" cy="140" rx="159" ry="25.500" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.200"/><ellipse cx="180" cy="141" rx="48" ry="10" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.200"/></svg><svg class="sc-al" viewBox="0 0 360 172" aria-hidden="true" focusable="false"><defs><radialGradient id="alh" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#d4f8e2"/><stop offset=".55" stop-color="#a6ecc2"/><stop offset="1" stop-color="#7fd3a2"/></radialGradient><radialGradient id="ale" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#3b4f86"/><stop offset="1" stop-color="#1b2542"/></radialGradient><radialGradient id="alw" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#9fdcff"/><stop offset=".7" stop-color="#4aa3f0"/><stop offset="1" stop-color="#2f7fd0"/></radialGradient></defs><ellipse class="sc-s" cx="241" cy="149.500" rx="12" ry="3" fill="#0b3d1e" opacity=".28"/><g transform="translate(125.500 42) scale(.68)"><ellipse class="al-s" cx="80" cy="153" rx="44" ry="6" fill="#0b3d1e" opacity=".28"/><g class="al-b"><ellipse cx="62" cy="147" rx="11" ry="6.5" fill="#8fdcae" stroke="#45a873" stroke-width="2.2"/><ellipse cx="98" cy="147" rx="11" ry="6.5" fill="#8fdcae" stroke="#45a873" stroke-width="2.2"/><ellipse cx="80" cy="128" rx="26" ry="19" fill="url(#alh)" stroke="#45a873" stroke-width="2.4"/><g class="al-h"><path d="M62 24 Q56 12 48 8" fill="none" stroke="#45a873" stroke-width="3" stroke-linecap="round"/><path d="M98 24 Q104 12 112 8" fill="none" stroke="#45a873" stroke-width="3" stroke-linecap="round"/><circle cx="47" cy="7" r="5.5" fill="#ffd84d" stroke="#e0b100" stroke-width="1.4"/><circle cx="113" cy="7" r="5.5" fill="#ffd84d" stroke="#e0b100" stroke-width="1.4"/><circle cx="45.5" cy="5.5" r="1.6" fill="#fff"/><circle cx="111.5" cy="5.5" r="1.6" fill="#fff"/><path d="M80 18 C124 18 140 50 132 76 C126 96 100 112 80 114 C60 112 34 96 28 76 C20 50 36 18 80 18 Z" fill="url(#alh)" stroke="#45a873" stroke-width="2.6" /><g class="al-e"><ellipse cx="56" cy="64" rx="14" ry="16" fill="url(#ale)"/><path d="M45 69 Q56 82 67 69 Q56 75 45 69 Z" fill="#6f8fe8" opacity=".55"/><circle cx="51" cy="58" r="5.9" fill="#fff"/><circle cx="62" cy="70" r="2.4" fill="#fff"/></g><g class="al-e"><ellipse cx="104" cy="64" rx="14" ry="16" fill="url(#ale)"/><path d="M93 69 Q104 82 115 69 Q104 75 93 69 Z" fill="#6f8fe8" opacity=".55"/><circle cx="99" cy="58" r="5.9" fill="#fff"/><circle cx="110" cy="70" r="2.4" fill="#fff"/></g><circle cx="56" cy="64" r="19" fill="none" stroke="#c0712b" stroke-width="3"/><circle cx="104" cy="64" r="19" fill="none" stroke="#c0712b" stroke-width="3"/><path d="M75 62 Q80 58 85 62" fill="none" stroke="#c0712b" stroke-width="3"/><ellipse cx="40" cy="88" rx="8" ry="5" fill="#ff8fab" opacity=".55"/><ellipse cx="120" cy="88" rx="8" ry="5" fill="#ff8fab" opacity=".55"/><path d="M74 92 Q80 97 86 92" fill="none" stroke="#22304f" stroke-width="2.8" stroke-linecap="round"/></g><g class="al-k"><g transform="rotate(-4 80 124)"><path d="M48 106 L80 112 L112 106 L112 142 L80 148 L48 142 Z" fill="#ffd84d" stroke="#d99a00" stroke-width="2.4" stroke-linejoin="round"/><path d="M80 112 L80 148" stroke="#d99a00" stroke-width="2"/><circle cx="64" cy="127" r="9" fill="url(#alw)"/><path d="M60 122 C63 120 66 123 64 126 C62 129 65 131 62 133 C59 132 58 126 60 122 Z" fill="#6fd38a"/><path d="M86 121 L105 118 M86 128 L105 125 M86 135 L99 133" stroke="#b07a00" stroke-width="2.2" stroke-linecap="round"/></g><circle cx="48" cy="120" r="6" fill="#a6ecc2" stroke="#45a873" stroke-width="2"/><circle cx="112" cy="120" r="6" fill="#a6ecc2" stroke="#45a873" stroke-width="2"/></g></g></g></svg>`;
const WAVE=`<svg class="wv" viewBox="0 0 170 160" aria-hidden="true" focusable="false"><ellipse cx="80" cy="152" rx="38" ry="5" fill="#000" opacity=".08"/><ellipse cx="63" cy="146" rx="11" ry="6.500" fill="#8fdcae" stroke="#45a873" stroke-width="2.200"/><ellipse cx="97" cy="146" rx="11" ry="6.500" fill="#8fdcae" stroke="#45a873" stroke-width="2.200"/><path class="wv-a" d="M104 122c14-4 26-16 32-34" fill="none" stroke="#45a873" stroke-width="13" stroke-linecap="round"/><path class="wv-a" d="M104 122c14-4 26-16 32-34" fill="none" stroke="#a6ecc2" stroke-width="8.600" stroke-linecap="round"/><ellipse cx="80" cy="127" rx="26" ry="19" fill="#b5f0cc" stroke="#45a873" stroke-width="2.400"/><path d="M58 122c-10 4-14 12-13 20" fill="none" stroke="#45a873" stroke-width="12" stroke-linecap="round"/><path d="M58 122c-10 4-14 12-13 20" fill="none" stroke="#a6ecc2" stroke-width="7.800" stroke-linecap="round"/><path d="M62 24Q56 12 48 8M98 24Q104 12 112 8" fill="none" stroke="#45a873" stroke-width="3" stroke-linecap="round"/><circle cx="47" cy="7" r="5.500" fill="#fffdf4" stroke="#d99a00" stroke-width="1.600"/><circle cx="113" cy="7" r="5.500" fill="#fffdf4" stroke="#d99a00" stroke-width="1.600"/><path d="M80 18C124 18 140 50 132 76 126 96 100 112 80 114 60 112 34 96 28 76 20 50 36 18 80 18Z" fill="#b5f0cc" stroke="#45a873" stroke-width="2.600"/><ellipse cx="56" cy="64" rx="14" ry="16" fill="#22304f"/><ellipse cx="104" cy="64" rx="14" ry="16" fill="#22304f"/><circle cx="51" cy="58" r="5.900" fill="#fff"/><circle cx="99" cy="58" r="5.900" fill="#fff"/><circle cx="61" cy="70" r="2.400" fill="#fff"/><circle cx="109" cy="70" r="2.400" fill="#fff"/><circle cx="56" cy="64" r="19" fill="none" stroke="#c0712b" stroke-width="3"/><circle cx="104" cy="64" r="19" fill="none" stroke="#c0712b" stroke-width="3"/><path d="M75 62Q80 58 85 62" fill="none" stroke="#c0712b" stroke-width="3"/><ellipse cx="40" cy="88" rx="8" ry="5" fill="#ff8fab" opacity=".5"/><ellipse cx="120" cy="88" rx="8" ry="5" fill="#ff8fab" opacity=".5"/><path d="M70 90Q80 101 90 90" fill="#22304f" stroke="#22304f" stroke-width="2.600" stroke-linejoin="round"/></svg>`;
/* the two daily things, today's decision and today's idea, are folded into one headline near the end of the page. they open on a tap,
   by the address alienspacex.com/#today, and by themselves when Back returns to a page on which they were open */
function dayLine(){ const x=ddToday(); if(x&&ddPick(x)!==null) return `Done for today. Next in <span class="nw" data-ddleft>${ddLeft()}</span>.`; const r=DAYS.run(dayNo()); return r>1?`${r} days in a row. Today's two are waiting.`:"Two minutes. New every day."; }
function dayHTML(){ const o=location.hash==="#today"||!!hsGet().day; if(o) setTimeout(()=>iodFill(false),0);
  return `<details class="day" id="day"${o?" open":""}><summary><h2 class="roomh" id="againh">Today's decision and idea</h2><small data-dayline>${dayLine()}</small><i aria-hidden="true">›</i></summary><div class="dayb"><div class="b-decide">${ddCardHTML()}</div>${iodCardHTML()}</div></details>`; }
document.addEventListener("toggle", e=>{ if(e.target.id!=="day") return; hsSet({day:e.target.open?1:0}); if(e.target.open) iodFill(false); }, true);
function againHTML(){ const [aday,aline]=alienLine(); return `<section class="band b-again" id="again" aria-labelledby="againh">${passHTML("again")}${dayHTML()}<p class="bub"><b>Day ${aday} on Earth:</b> ${esc(aline)}</p>${WAVE}${SHROW.replace("Liked this? Share it","Know someone who would like this?")}</section>`; }
/* while you scroll, the menu marks the band you are in */
function bandSpy(){ if(bandSpy.o){ bandSpy.o.disconnect(); bandSpy.o=null; } const n=document.querySelector(".home2:not(.lv)>nav.sect2"); if(!n||!("IntersectionObserver" in window)) return;
  const seen=new Set();
  bandSpy.o=new IntersectionObserver(es=>{ es.forEach(e=>seen[e.isIntersecting?"add":"delete"](e.target.id)); const at=["explore","learn","play"].find(i=>seen.has(i)); n.querySelectorAll("details[data-menu]").forEach(d=>d.classList.toggle("on",d.dataset.menu===at)); },{rootMargin:"-30% 0px -69% 0px"});
  ["play","learn","explore"].forEach(i=>{ const x=document.getElementById(i); if(x) bandSpy.o.observe(x); }); }
/* the menu: the three names of the home page, everything on the site under one of them (the other pages: secnav.py) */
function menuHTML(MODE,LISTV,IN){ const U="https://alienspacex.com/", it=(h,ic,t)=>`<a class="s-${ic}" href="${U+h}" target="_top"${/\/$/.test(h)?' data-bg="#ffffff"':""}>${li(ic)}${t}</a>`,
  per=(k,t,c)=>(k===MODE&&LISTV)?`<span class="s-${k} cur" aria-current="page">${li(k)}${t} <i>you are here</i></span>`:IN?`<a class="s-${k}${IN.sel===k?" sel":""}" href="#${c}">${li(k)}${t}</a>`:`<a class="s-${k}" href="#${k==="inv"?"":c}" data-country="${esc(c)}">${li(k)}${t}</a>`,
  g=(id,t,b)=>`<details class="more${id==="learn"&&LISTV||IN&&IN.grp===id?" on":""}" data-menu="${id}" name="menu"><summary>${t}</summary><div class="mm">${b}</div></details>`;
  return `<div class="st">${g("play","Play",[D.game&&it("soccer.html","fb","Football"),D.cric&&it("cricket.html","ck","Cricket"),D.bbal&&it("baseball.html","bb","Baseball"),D.tenn&&it("tennis.html","tn","Tennis"),it("you-decide.html","yd","You decide"),it("who-thinks-like-you.html","wtl","Who thinks like you?"),it("who-thinks-like-you.html#teasers","idea","Brain teasers"),it("who-thinks-like-you.html#biaslab","lab","Bias Lab")].filter(Boolean).join(""))}${
   g("learn","Learn",per("inv","Investors",IN?"usa":V4.lastInv||"usa")+per("trd","Traders","traders")+per("ldr","Leaders","leaders")+(D.long?it("long-read/","lrd",esc(D.long.name)):"")+it("world-map.html","map","World map")+it("big-ideas.html","bix","Big ideas")+it("compare.html","cmp","Compare everyone")+it("mistakes.html","err","Hall of Errors")+it("books.html","bks","Letters and books")+it("glossary.html","gls","Glossary"))}${
   g("explore","Explore",it("economics/","eco","Economics")+it("space/","spa","Space")+it("evolution/","evo","Evolution")+it("technology/","tec","Technology")+it("library.html","all","All pages"))}</div>`; }
function homeHTML(){
  const C=COUNTRIES.find(c=>c.id===V4.country)||COUNTRIES[0], TRD=C.id==="traders", LDR=C.id==="leaders", MODE=TRD?"trd":LDR?"ldr":"inv", LISTV=V4.view==="list"; if(MODE==="inv") V4.lastInv=C.id;
  const pick=(h,ava,cls,t,sub)=>{ const st=(typeof STOOD!=="undefined"&&STOOD[String(h).replace(/^#/,"")])||null; const k=String(h).replace(/^#/,""); return `<a class="pick" href="${h}"><span class="ava ${cls}" aria-hidden="true">${PACKS[k]?objOf(k):ava}</span><span class="pt"><b>${t}</b>${st?`<span class="pstood">${st.map(x=>`<i>• ${esc(x)}</i>`).join(" ")}</span>`:`<span>${sub}</span>`}</span><span class="pgo" aria-hidden="true">›</span></a>`; };
  const tr=secSet("traders"), ld=secSet("leaders"), nTrd=INV.filter(k=>tr.has(k)).length, nLdr=INV.filter(k=>ld.has(k)).length, nInv=INV.length-nTrd-nLdr;
  const nIdeas=INV.reduce((s,pid)=>s+((PACKS[pid].themes||[]).length),0), [aday,aline]=alienLine(), iod=iodPick("inv");
  const tile=(c,ei,t,sub)=>`<button type="button" class="big" data-country="${esc(c)}"><span class="ei">${ei}</span><span><b>${t}</b><small>${sub}</small></span></button>`;
  const searchBox=`<div class="search hsearch"><svg class="qic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg><input id="q" type="search" autocomplete="off" placeholder="Search ${INV.length} people and ${nIdeas.toLocaleString("en-US")} ideas" aria-label="Search the library: people, ideas and words" value="${esc(V4.q)}"></div>`;
  const listV=()=>`<section class="lview">
  <h1 class="hh lvh" id="lsth">${TRD?"Great traders":LDR?"Great business leaders":"Great investors"}</h1>
  ${searchBox}
  <div id="qres">${searchHTML(V4.q)}</div>
  ${TRD?`<aside class="riskban" role="note"><b>For adults (18+). Trading is risky.</b><p>Traders take risks most people should not. Most individuals who trade lose money: in India, SEBI found 93% of individual equity F&amp;O traders lost money between FY22 and FY24. These pages are for education, not trading advice.</p></aside>`:LDR?`<p class="ldban">Founders and chief executives chosen for integrity and a public record of their own words and results. Each page charts the company they led and ends with an honest note. Education, not investment advice.</p>`:`<div class="ctry" role="group" aria-label="Choose a country">${COUNTRIES.filter(c=>c.id!=="traders"&&c.id!=="leaders").map(c=>`<a href="${window.__MULTI?"":"https://alienspacex.com/"}${c.id}.html" data-country="${c.id}" class="cb${c.id===C.id?" on":""}"${c.id===C.id?' aria-current="true"':""}><span aria-hidden="true">${c.flag}</span> ${esc(c.name)}</a>`).join("")}</div>`}
  <nav class="picks" aria-label="${TRD?"Traders":LDR?"Business leaders":"Investors from "+esc(C.name)}">
    ${C.picks.map(x=>pick(...x)).join("")}
  </nav>
  </section>`;
  const roomsV=()=>`<div class="tops"><section class="band b-top" id="hello" aria-labelledby="hh">
  <h1 class="hh" id="hh">Step inside a great investor's mind.</h1>
  ${stageHTML()}
  <p class="htrust"><a class="hfree" href="#privacy">Free · No sign-up · No ads · No cookies</a></p>
  </section></div>
  ${playHTML()}
  ${learnHTML(`${tile(V4.lastInv||"usa",li("inv"),"All investors",`${nInv}, by country`)}${tile("traders",li("trd"),"All traders",`${nTrd}, for adults only`)}${tile("leaders",li("ldr"),"All business leaders",`${nLdr}`)}`,nIdeas,`${searchBox}
  <div id="qres">${searchHTML(V4.q)}</div>`)}
  ${lookHTML()}
  ${againHTML()}`;
  setTimeout(()=>{ bandSpy(); stageStart(); passStart(); },0);
  return `<div class="home home2${LISTV?" lv":""}">
  <nav class="sect sect2" aria-label="Library sections"><div class="sb"><a class="brand" href="#" aria-label="The Alien's Guide to Earth, home">✦ The Alien's Guide <span>to Earth</span></a><button type="button" class="sq" aria-label="Search the library" onclick="var q=document.getElementById('q');if(q){q.focus({preventScroll:true});q.scrollIntoView({block:'center'})}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></button></div>${menuHTML(MODE,LISTV)}</nav>
  ${LISTV?listV()+SHROW:roomsV()}
  <div class="hfoot"><p class="hlinks"><a href="#journey">About me</a><span>·</span><a href="#about">About this site</a></p><p class="fbnote">Suggestions and brickbats welcome<br><a href="https://x.com/SuryaCompounds" target="_blank" rel="me noopener">@SuryaCompounds on X <svg class="xi" viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-7.3 8.3L23 22h-6.6l-5.2-6.8L5.2 22H2l7.8-8.9L1.5 2h6.7l4.7 6.2zm-1.2 18h1.8L7.4 3.9H5.5z"/></svg></a></p>
  <p class="fpriv"><svg class="flk" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><b>No&nbsp;cookies · No&nbsp;sign-up · No&nbsp;ads · Nothing&nbsp;sold.</b> <a href="#privacy">How we count visits</a></p><p class="hdisc">A free study guide, for education only. Not investment, financial, legal or tax advice, and not a recommendation. Not registered with SEBI or any regulator.</p></div>
  </div>`; }
document.addEventListener("click", e=>{ const b=e.target.closest("[data-q]"); if(b){ const q=document.getElementById("q"); if(q){ q.value=b.dataset.q; q.dispatchEvent(new Event("input",{bubbles:true})); q.focus({preventScroll:true}); } return; }
  const g=e.target.closest("[data-go-list]"); if(g){ e.preventDefault(); const h=document.getElementById("lsth"); if(h) h.scrollIntoView({behavior:"smooth",block:"start"}); } });


/* ---------- idea of the day: picked on the reader's phone from today's date (no rebuild needed) ---------- */
function iodShort(x){ x=String(x||"").trim(); const m=x.match(/^.{40,180}?[.!?](\s|$)/); if(m) return m[0].trim(); return x.length>170 ? x.slice(0,x.lastIndexOf(" ",165))+"…" : x; }
function iodPick(MODE){ const sec=id=>new Set(((COUNTRIES.find(c=>c.id===id)||{}).picks||[]).map(x=>String(x[0]).replace(/^#/,""))), tr=sec("traders"), ld=sec("leaders");
  const pool=[]; INV.forEach(pid=>{ if((tr.has(pid)?"trd":ld.has(pid)?"ldr":"inv")!==MODE) return; const p=D.packs[pid]; if(p&&p.themes) p.themes.forEach(t=>pool.push([pid,t.num,t.title])); });
  if(!pool.length) return null; const d=new Date(), day=Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
  return pool[(day*7919)%pool.length]; }
/* the text of today's idea is a small file of its own, and so are its slanted letters: both come when the headline is opened */
function iodFill(again){ const el=document.querySelector(".iod-x[data-iod]"); if(!el||el.textContent) return;
  const [pid,num]=el.dataset.iod.split("|"), t=((D.packs[pid]||{}).themes||[]).find(t=>String(t.num)===num), put=(x,q)=>{ el.textContent=x; const e=q&&document.querySelector(".iod-q"); if(e){ e.textContent=q; e.parentNode.hidden=false; } };
  if(t&&t.idea){ put(iodShort(t.idea),(t.ask||[])[0]); return; }
  if(!again && window.__IOD){ fetch(window.__IOD).then(r=>r.json()).then(M=>{ const x=(M[pid]||{})[num]; if(x) put(x[0],x[1]); }).catch(()=>{}); return; }
  if(!again && window.__fullData){ try{ window.__fullData().then(()=>iodFill(true),()=>{}); }catch(e){} } }
function iodHTML(MODE){ const k=iodPick(MODE); if(!k) return ""; const [pid,num,title]=k, p=D.packs[pid], t=(p.themes||[]).find(t=>t.num===num)||{};
  setTimeout(()=>iodFill(false),0);
  return `<div class="iod2"><button type="button" class="iodh" aria-expanded="false" aria-controls="iodb"><span class="ei">${li("idea")}</span><span class="iodtx"><b>${MODE==="trd"?"Trading idea":MODE==="ldr"?"Leadership idea":"Idea"} of the day</b><small>${esc(p.name)} · ${esc(title)}</small></span><span class="iodchev" aria-hidden="true"></span></button><div class="iodb" id="iodb" role="region" aria-label="Idea of the day"><div><div class="iodin"><span class="iod-x" data-iod="${pid}|${esc(num)}">${t.idea?esc(iodShort(t.idea)):""}</span><a class="iod-go" href="#${pid}-idea-${esc(num)}" tabindex="-1">Read the idea →</a></div></div></div></div>`; }
document.addEventListener("click", e=>{ const h=e.target.closest(".iodh"); if(!h) return; const w=h.parentNode, open=!w.classList.contains("open"); w.classList.toggle("open",open); h.setAttribute("aria-expanded",String(open)); const g=w.querySelector(".iod-go"); if(g) g.tabIndex=open?0:-1; if(open) iodFill(false); });
/* ---------- investor page (same template for all three) ---------- */
const MON=["January","February","March","April","May","June","July","August","September","October","November","December"];
function ageNow(by,bm,bd){ const t=new Date(); let a=t.getFullYear()-by; if(t.getMonth()+1<bm || (t.getMonth()+1===bm && t.getDate()<bd)) a--; return a; }
function glance(p){ const G=(D.profiles||{})[p.id]; if(!G) return "";
  const d=G.died, ageRow = d ? ["Died", `${d[2]} ${MON[d[1]-1]} ${d[0]}${G.diedAt?", "+G.diedAt:""}, aged ${G.diedAge||(G.bm?d[0]-G.by-((d[1]<G.bm||(d[1]===G.bm&&d[2]<G.bd))?1:0):(()=>{ const c=(G.bc||[[1,1],[12,31]]).map(([m,dd])=>d[0]-G.by-((d[1]<m||(d[1]===m&&d[2]<dd))?1:0)), lo=Math.min(...c), hi=Math.max(...c); return lo===hi?lo:lo+" or "+hi; })())}`]
    : !G.by ? null : G.bm ? ["Age", String(ageNow(G.by,G.bm,G.bd))] : (()=>{ const c=(G.bc||[[1,1],[12,31]]).map(([m,dd])=>ageNow(G.by,m,dd)), lo=Math.min(...c), hi=Math.max(...c); return ["Age", lo===hi?String(lo):`${lo} or ${hi}`]; })();
  const rows=[G.rows[0], ...(ageRow?[ageRow]:[]), ...G.rows.slice(1)];
  return `<div class="glance"><div class="gl-ava a-${p.id}" aria-hidden="true">${objOf(p.id)}</div><div class="gl-body"><div class="gl-h">At a glance</div>
    <dl>${rows.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}${G.site?`<dt>Website</dt><dd><a href="${esc(G.site[1])}" target="_blank" rel="noopener">${esc(G.site[0])} ↗</a></dd>`:""}</dl></div></div>`; }
function t30Lines(p){ const b=p.big||{};
  if(b.map&&b.map.length) return b.map.slice(0,3).map(([a,c])=>`<b>${esc(/[.?!]$/.test(a)?a:a+".")}</b> ${esc(c)}`);
  if(b.constant&&b.constant.length) return b.constant.slice(0,3).map(x=>esc(x));
  return p.themes.slice(0,3).map(t=>`<b>${esc(t.title)}.</b>`); }
/* batch 2: a small picture near the top of every person page, drawn from the page's own data */
function hvNum(v,unit){ const n=Number(v).toLocaleString("en-US",{maximumFractionDigits:1}); const m=String(unit||"").match(/^([¥$₹€£])(.*)$/); return m?`${m[1]}${n}${m[2]}`:`${n} ${unit||""}`.trim(); }
function hvLine(r){ const W=400,H=118,L=10,R=10,T=26,B=12, ys=r.years.map(Number), vs=r.vals.map(Number), lg=!!r.log, f=v=>lg?Math.log10(v):v;
  const x0=ys[0],x1=ys[ys.length-1], lo=Math.min(...vs.map(f)), hi=Math.max(...vs.map(f)), X=y=>L+(W-L-R)*(y-x0)/((x1-x0)||1), Y=v=>T+(H-T-B)*(hi-f(v))/((hi-lo)||1);
  const pts=ys.map((y,i)=>`${X(y).toFixed(1)},${Y(vs[i]).toFixed(1)}`).join(" ");
  let grid=""; if(lg){ for(let e=Math.ceil(lo);e<=Math.floor(hi);e++) grid+=`<line x1="${L}" x2="${W-R}" y1="${Y(Math.pow(10,e)).toFixed(1)}" y2="${Y(Math.pow(10,e)).toFixed(1)}" stroke="var(--rule)" stroke-dasharray="3 4"/>`; }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(r.label)}, ${ys[0]} to ${ys[ys.length-1]}">${grid}<polyline points="${pts}" fill="none" stroke="var(--accent,#2e6b4f)" stroke-width="2.6" stroke-linejoin="round" pathLength="1" class="hvp"/>${ys.map((y,i)=>`<circle cx="${X(y).toFixed(1)}" cy="${Y(vs[i]).toFixed(1)}" r="2.6" fill="var(--accent,#2e6b4f)"/>`).join("")}<text x="${L}" y="14" class="hvt">${ys[0]}: ${esc(hvNum(vs[0],r.unit))}</text><text x="${W-R}" y="14" text-anchor="end" class="hvt hvb">${ys[ys.length-1]}: ${esc(hvNum(vs[vs.length-1],r.unit))}</text></svg>`; }
function hvBars(ys,vals){ const W=400,H=118,L=6,R=6,T=10,B=18, n=vals.length, bw=(W-L-R)/n, mx=Math.max(0,...vals), mn=Math.min(0,...vals), Y=v=>T+(H-T-B)*(mx-v)/((mx-mn)||1);
  let b=`<line x1="${L}" y1="${Y(0)}" x2="${W-R}" y2="${Y(0)}" stroke="var(--rule)"/>`;
  vals.forEach((v,i)=>{ const x=L+i*bw+bw*.14, w=bw*.72, y=Math.min(Y(v),Y(0)), h=Math.max(1,Math.abs(Y(v)-Y(0))); b+=`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${v<0?"var(--due,#b23a2e)":"var(--accent,#2e6b4f)"}"/>`; });
  b+=`<text x="${L}" y="${H-3}" class="hvt">${ys[0]}</text><text x="${W-R}" y="${H-3}" text-anchor="end" class="hvt">${ys[ys.length-1]}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Yearly returns, ${ys[0]} to ${ys[ys.length-1]}">${b}</svg>`; }
function heroViz(p){ const r=p.rec, more=goBtn("record",null,"Full chart and sources ↓","btnlink");
  const art=(p.sp||[]).find(b=>b.k==="art"&&b.hero); if(art) return `<figure class="dg heroviz wart"${art.id?` id="${art.id}"`:""}><div class="hvh">${esc(art.heroHead||art.title)}</div>${art.svg}<figcaption>${esc(art.cap||"")} ${goBtn(art.heroGo||"record",art.heroOpen||null,art.heroLink?esc(art.heroLink):"His record and Walmart's accounts in charts ↓","btnlink")}</figcaption></figure>`;
  if(r&&r.kind==="company"&&(r.vals||[]).length>2) return `<figure class="dg heroviz trfig"><div class="hvh">${esc(r.label)}</div>${hvLine(r)}<figcaption>${more}</figcaption></figure>`;
  if(r&&r.kind==="cta"&&(r.rets||[]).length>2) return `<figure class="dg heroviz trfig"><div class="hvh">Every year since 1991, after fees${r.partial?" (first and last years are part-years)":""}</div>${hvBars(r.years,r.rets)}<figcaption>${more}</figcaption></figure>`;
  if(r&&!r.kind&&r.annual){ const ys=Object.keys(r.annual).sort(); return `<figure class="dg heroviz trfig"><div class="hvh">Every year of the fund he managed alone, after fees: ${ys[0]} (from July) to ${ys[ys.length-1]}</div>${hvBars(ys,ys.map(y=>r.annual[y]))}<figcaption>${more}</figcaption></figure>`; }
  if(!r){ const t=p.themes.find(t=>t.diagram&&DIAG[t.diagram]); if(t) return `<figure class="dg heroviz"><div class="hvh">Idea ${t.num} in one picture: ${esc(t.title)}</div>${DIAG[t.diagram]()}<figcaption>${esc(t.caption||"")} ${goBtn("ideas","idea-"+t.num,`Open idea ${t.num} ↓`,"btnlink")}</figcaption></figure>`; }
  return ""; }
function fmtDate(d){ if(!d) return ""; const [y,m,dd]=d.split("-").map(Number); return `${dd} ${MON[m-1]} ${y}`; }
const MEMO={"buffett": {"d": "1930 – 2026", "t": "Warren Buffett died peacefully on 1 December 2026, aged 96. He wrote to Berkshire's owners as partners, in plain words, and owned his mistakes as openly as his successes. Millions of people learned to invest from his letters. This page keeps his ideas as he explained them.", "s": "https://www.businesswire.com/news/home/20261201817704/en/Berkshire-Hathaway-Announces-the-Passing-of-Warren-E.-Buffett-its-Chairman-Emeritus", "sl": "Berkshire Hathaway's announcement, 1 December 2026"}},GARLAND="<svg class=\"garland\" viewBox=\"0 0 40 12\" role=\"img\" aria-label=\"Three marigolds in his memory\"><circle cx=\"6\" cy=\"6\" r=\"4.3\" fill=\"#d48a43\"/><circle cx=\"6\" cy=\"6\" r=\"1.5\" fill=\"#a85f26\" opacity=\".55\"/><circle cx=\"20\" cy=\"6\" r=\"4.3\" fill=\"#e0a457\"/><circle cx=\"20\" cy=\"6\" r=\"1.5\" fill=\"#a85f26\" opacity=\".55\"/><circle cx=\"34\" cy=\"6\" r=\"4.3\" fill=\"#d48a43\"/><circle cx=\"34\" cy=\"6\" r=\"1.5\" fill=\"#a85f26\" opacity=\".55\"/></svg>";
function memoTop(p){const m=MEMO[p.id];return m?`<div class="memo-g">${GARLAND}<p class="memo-d">In memory · ${esc(m.d)}</p></div>`:""}
function memoNote(p){const m=MEMO[p.id];return m?`<p class="memo-t">${esc(m.t)} <a href="${m.s}" target="_blank" rel="noopener">${esc(m.sl)} ›</a></p>`:""}
/* the picture you tapped comes with you, and says why it is there (why.py, make_objects.py) */
function whyHTML(p){ const w=(D.why||{})[p.id]; if(!w) return ""; const [o,t,to]=w;
  return `<p class="pwhy"><b>Why ${esc(o)}?</b> ${esc(t)} ${typeof to==="number"?goBtn("ideas","idea-"+to,`Idea&nbsp;${to}&nbsp;›`):`<a href="${esc(to[1])}" target="_blank" rel="noopener">${esc(to[0])}&nbsp;›</a>`}</p>`; }
function invHero(p){ const n=Object.keys(p.nuggets).length;
  const st=(typeof STOOD!=="undefined"&&STOOD[p.id])||null, R=(p.record||[]).slice(0,2);
  return `<div class="phero"><div class="pobj"><span class="pobj-o" aria-hidden="true">${objOf(p.id)}</span><div><h1>${esc(p.name)}</h1>${memoTop(p)}${st?`<p class="stood" aria-label="What he stood for">${st.map(t=>`<b>• ${esc(t)}</b>`).join(" ")}</p>`:""}</div></div>${whyHTML(p)}<p class="hook">${esc(HOOK[p.id])}</p>${memoNote(p)}
  <div class="t30"><div class="t30h">In 30 seconds</div><ul>${t30Lines(p).map(x=>`<li>${x}</li>`).join("")}</ul>${R.length?`<div class="t30r">${R.map(([a,c],i)=>`<div><b class="cnt">${esc(a)}</b><span>${esc(c)}${evTag(p,i)}</span></div>`).join("")}</div>`:""}
  <div class="t30a">${goBtn("five",null,"5-minute version ↓","btn")}${goBtn("ideas",null,`All ${p.themes.length} ideas ↓`,"ghostbtn")}</div></div>
  ${pageBox()}<p class="trust">Edited by <a href="#about">Surya</a>, a pen name · researched with AI, checked against sources · ${p.upd?`Updated ${fmtDate(p.upd)} · `:""}<b>${p.units.length}</b> ${UNITS_WORD[p.id]} · <b>${p.themes.length}</b> big ideas · <b>${n}</b> lessons · <a href="https://alienspacex.com/corrections.html" target="_top">Corrections</a></p>
  <div class="pacts"><button type="button" class="pa" data-share="page">Share ↗</button><button type="button" class="pa pa-wa" data-share="wa" aria-label="Share this page on WhatsApp">WhatsApp</button><a class="pa" href="https://alienspacex.com/pocket/${p.id}.html" target="_top">Pocket card</a></div>
  ${heroViz(p)}
  ${(D.profiles||{})[p.id]?`<details class="glwrap"><summary>Bio facts: born, education, career</summary>${glance(p)}</details>`:""}</div>`; }
function lifeList(rows){ return `<ul class="life">${rows.map(([y,t])=>`<li><span>${esc(String(y))}</span><div>${esc(t)}</div></li>`).join("")}</ul>`; }
function invFive(p){ const b=p.big||{}; let h="";
  if(p.id==="buffett"){ h+=`<h3>What never changed</h3>${bl(b.constant.map(esc),"plain")}<h3>What changed over thirty years</h3><ul class="pairs">${b.changed.map(([a,c])=>`<li><b>${esc(a)}</b> ${esc(c)}</li>`).join("")}</ul>`; }
  else if(p.id==="munger"){ h+=`<p>${esc(p.start.lede)}</p>${b.map.length>3?`<h3>His other ideas, one line each</h3><ul class="pairs">${b.map.slice(3).map(([a,c])=>`<li><b>${esc(/[.?!]$/.test(a)?a:a+".")}</b> ${esc(c)}</li>`).join("")}</ul>`:""}`; }
  else if(p.id==="lynch"){ h+=`<p>${esc(p.start.lede)}</p>${p.record.length>2?`<div class="rec">${p.record.slice(2).map(([a,c],i)=>`<div><b>${esc(a)}</b><span>${esc(c)}${evTag(p,i+2)}</span></div>`).join("")}</div>`:""}
    <h3>His path, in five steps</h3><ol class="path">${p.stages.map(s=>`<li><b>${esc(s.name)}:</b> ${esc(s.blurb)} <span class="ideas-of">${s.themes.map(n=>goBtn("ideas","idea-"+n,"Idea "+n)).join(" ")}</span></li>`).join("")}</ol>`; }
  else { h+=`<p>${esc(p.start.lede)}</p>${p.record&&p.record.length>2?`<div class="rec">${p.record.slice(2).map(([a,c],i)=>`<div><b>${esc(a)}</b><span>${esc(c)}${evTag(p,i+2)}</span></div>`).join("")}</div>`:""}
    ${b.map&&b.map.length>3?`<h3>${p.id==="raschke"?"Her":"His"} other ideas, one line each</h3><ul class="pairs">${b.map.slice(3).map(([a,c])=>`<li><b>${esc(/[.?!]$/.test(a)?a:a+".")}</b> ${esc(c)}</li>`).join("")}</ul>`:""}`; }
  if(b.timeline) h+=acc("life", sumRow(null,"His life and career in brief", b.timeline.length+" moments"), lifeList(b.timeline), "mini");
  return h; }
function nuggetLi(n){ return `<li><b>${esc(n.lead)}</b> ${esc(n.text)} <span class="src">${esc(n.tags)}</span></li>`; }
function ideaBody(p,t){ const qs=p.quotes.filter(q=>q.theme===t.id); let h="";
  if(t.diagram) h+=diagram(t);
  if(t.nuggets.length) h+=`<ul class="lessons">${t.nuggets.map(id=>nuggetLi(p.nuggets[id])).join("")}</ul>`;
  if(t.table==="mistakes") h+=`<p>${esc(t.idea)}</p>${goBtn("special",null,"See his full list of mistakes ↓","btnlink")}`;
  if(p.id==="munger" && t.num===4) h+=goBtn("special",null,"See all twenty-five mental traps ↓","btnlink");
  const spl=(SP_LINK[p.id]||{})[t.num]; if(spl) h+=goBtn("special",spl[0],esc(spl[1]),"btnlink");
  if(t.tool) h+=goBtn("special","t-"+t.tool,"Try it: "+esc(TOOLS.find(x=>x[0]===t.tool)[1])+" ↓","btnlink");
  if(t.stories && t.stories.length) h+=`<h4>From his own story</h4>${t.stories.map(s=>`<p class="story"><b>${esc(s.t)}.</b> ${esc(s.x)} <span class="src">${esc(s.src)}</span></p>`).join("")}`;
  if(qs.length) h+=qs.map(q=>qq(q.text, q.label)).join("");
  if(t.ask && t.ask.length) h+=`<div class="pask"><b>Ask yourself</b><ul>${t.ask.map(a=>`<li>${esc(a)}</li>`).join("")}</ul></div>`;
  return h+ideaFoot(p,t); }
/* Dec 2026 review: every idea ends with the next idea and a way to share just this idea (its own short page) */
function ideaFoot(p,t){ const i=p.themes.findIndex(x=>x.num===t.num), nx=i>=0?p.themes[i+1]:null;
  const u=`https://alienspacex.com/ideas/${p.id}-${String(t.num).padStart(2,"0")}-${slugJ(t.title)}.html`, m=`${p.name}: \u201c${t.title}\u201d. A 2-minute read from The Alien's Guide to Earth:`;
  return `<div class="ifoot">${nx?`<button type="button" class="btn inext" data-inext="idea-${nx.num}" data-icur="idea-${t.num}"><small>Next idea</small>${esc(nx.title)} ›</button>`:goBtn("test",null,"That was the last idea. Test yourself ↓","ghostbtn inext")}
  <p class="ishare"><span>Share this idea</span><button type="button" class="pa pa-wa" data-share="waidea" data-u="${esc(u)}" data-t="${esc(m)}">WhatsApp</button><button type="button" class="pa" data-share="idea" data-u="${esc(u)}" data-t="${esc(m)}">Share ↗</button></p></div>`; }
function invIdeas(p){ return `<div class="accs">${p.themes.map(t=>{ const ss=sentences(t.idea); return acc("idea-"+t.num, sumRow(t.num, esc(t.title), esc(ss[0])), (ss.length>1&&t.table!=="mistakes"?`<p class="lead1">${esc(ss.slice(1).join(" "))}</p>`:"")+ideaBody(p,t)); }).join("")}</div>`; }
function invSpecial(p){
  if(p.id==="buffett"){ const mq=p.quotes.filter(q=>q.theme==="t13");
    const ml=m=>`<li><span class="yr">${esc(m.tags)}</span><div><b>${esc(m.did)}</b><p>${esc(m.lesson)}</p></div></li>`, M=p.mistakes;
    return `<ol class="mist">${M.slice(0,5).map(ml).join("")}</ol>${M.length>5?acc("mist-all", sumRow(null,"Show the other "+(M.length-5)+" mistakes",""), `<ol class="mist">${M.slice(5).map(ml).join("")}</ol>`, "mini"):""}${mq.map(q=>qq(q.text,q.label)).join("")}`; }
  if(p.id==="munger"){ const li=t=>`<li><b>${esc(t.name)}.</b> ${esc(t.what)} <span class="guard">Guard: ${esc(t.guard)}</span></li>`, T=p.tendencies;
    return `<ol class="tend">${T.slice(0,8).map(li).join("")}</ol>${acc("tend-all", sumRow(null,"Show the other "+(T.length-8), "Numbers 9 to "+T.length), `<ol class="tend" start="9">${T.slice(8).map(li).join("")}</ol>`, "mini")}
      <p class="note">He said the real damage comes when several of these act at once, which he called the lollapalooza effect.</p>`; }
  if(p.special==="checklist") return spBolton(p);
  if(p.special==="quality") return spSmith(p);
  if(p.special==="keynes") return spKeynes(p);
  if(p.special==="cn") return spCN(p);
  const TF={sorter:tSorter,perfect:tPerfect,peg:tPeg,drill:tDrill,tenbag:tTenbag,cocktail:tCocktail,silly:tSilly};
  return `<div class="accs">${TOOLS.map(t=>acc("t-"+t[0], sumRow(t[4], esc(t[1]), esc(t[2])), `<div class="ltool bare">${TF[t[0]]()}</div>`)).join("")}</div>`; }
/* ---------- UK special sections ---------- */
const BOLTON_Q = ["The business franchise is strong","It will still be here in ten years, and be worth more","It is in control of its own destiny","The managers know the detail, and are candid with owners",
  "I can write my reason for owning it in three lines","I have written the case against it, and why I disagree","It looks cheap on more than one measure, against its own history and its rivals",
  "The crowd is gloomy, and I can say why the gloom is overdone","The chart does not contradict my research"];
V4.bt = V4.bt || new Set();
function spBolton(p){ const n=V4.bt.size, N=BOLTON_Q.length;
  const verdict = n===0 ? "Think of one company and tick what is true of it today."
    : n===N ? "Every box ticked. Write the case against it once more, then decide."
    : n>=6 ? "Promising. Find out what the unticked boxes could cost you before buying."
    : "Too many gaps for now. He would keep researching, or walk away.";
  return `<div class="box-h">Before buying: ${N} questions</div><div class="lchecks">${BOLTON_Q.map((t,i)=>`<button data-bt="${i}" class="${V4.bt.has(i)?"on":""}" aria-pressed="${V4.bt.has(i)}"><span class="lck">${V4.bt.has(i)?"✓":i+1}</span>${esc(t)}</button>`).join("")}</div>
  <div class="lmeter"><div><b>${n}</b>/${N} ticked<div class="bar"><i style="width:${n/N*100}%"></i></div></div></div>
  <p class="verdict">${esc(verdict)}</p>${n?`<button class="btn ghost" data-btclear="1">Clear</button>`:""}
  <h3 id="sp-sell">His three reasons to sell</h3><ol class="test"><li>Something breaks the reason you bought it.</li><li>The share reaches the value you worked out.</li><li>You find a clearly better idea for the money.</li></ol>
  <p class="note">Never a reason: holding on to get back to what you paid. These questions are our summary of his book and interviews, a study aid, not a recommendation.</p>`; }
V4.qc = V4.qc || {};
function qcMark(r, v){ if(v===""||v==null||isNaN(+v)) return ""; const x=+v, [,,fund,sp]=r;
  return x>=fund ? `<span class="qc ok2">✓✓ At his fund's level</span>` : x>sp ? `<span class="qc ok">✓ Better than the S&amp;P 500</span>` : `<span class="qc no">Not above the S&amp;P 500</span>`; }
function spSmith(p){ const Q=p.quality;
  const rows=Q.rows.map(r=>`<tr><th scope="row">${esc(r[0])}</th><td><b>${r[2]}${r[5]}</b></td><td>${r[3]}${r[5]}</td><td>${r[4]}${r[5]}</td></tr>`).join("");
  const tool=Q.rows.map(r=>`<div class="qcrow"><label for="qc-${r[1]}">${esc(r[0].replace(" (median)",""))}${r[5]==="x"?" (times)":" (%)"}</label><input id="qc-${r[1]}" type="number" inputmode="decimal" step="any" value="${esc(V4.qc[r[1]]??"")}" placeholder="e.g. ${r[3]}"><span id="qco-${r[1]}">${qcMark(r, V4.qc[r[1]])}</span></div>`).join("");
  return `<p>Every January he publishes the same few numbers for the companies he owns, beside the market's. These are the ${Q.year} figures.</p>
  <div class="tw"><table class="t qtab"><thead><tr><th scope="col"><span class="vh">Measure</span></th><th scope="col">His fund</th><th scope="col">S&amp;P 500</th><th scope="col">FTSE 100</th></tr></thead><tbody>${rows}</tbody></table></div>
  <p class="small muted">Weighted averages, except interest cover (median). Source: Fundsmith annual letter, ${Q.year}.</p>
  <h3>Check a company you know</h3><p class="small">Type a number from its annual report. Each line compares it with his fund and with the S&amp;P 500.</p><div class="qctool">${tool}</div>
  ${acc("sp-rules", sumRow(null,"His ten rules, in our words","From the Financial Times, 2013"), `<ol class="test">${p.rules10.map(r=>`<li>${esc(r)}</li>`).join("")}</ol>`, "mini")}
  ${acc("sp-tricks", sumRow(null,"The accounting tricks he exposed","From Accounting for Growth, 1992"), `<ol class="test">${p.tricks.map(r=>`<li>${esc(r)}</li>`).join("")}</ol><p class="note">His point: profit is an opinion that accounting choices can shape; cash is much harder to fake.</p>`, "mini")}
  <p class="note">A study aid, not a stock screen. A high number on one line proves nothing on its own.</p>`; }
function spKeynes(p){ const ph=p.phases;
  const col=(h,k,cls)=>`<div class="${cls}"><b class="dh">${h}</b><dl>${ph.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[k])}</dd>`).join("")}</dl></div>`;
  return `<div class="duo">${col("1920s: forecaster",1,"")}${col("1930s on: stock picker",2,"on")}</div>
  <h3>His three principles, May 1938</h3><ol class="test"><li><b>Careful selection.</b> A few investments, cheap against what they are likely to be worth over the years ahead.</li><li><b>Steadfast holding.</b> Own them in size, through good and bad times, until they deliver or prove a mistake.</li><li><b>Balance.</b> Big holdings, but different risks, some that move the opposite way.</li></ol>
  <div class="honest"><b>An honest note</b><p>${esc(p.honest)}</p></div>`; }
/* ---------- China special sections: built from data blocks ---------- */
V4.ck = V4.ck || {};
function spCN(p){ return (p.sp||[]).map(B=>{
  if(B.k==="checks"){ const S=V4.ck[p.id]||(V4.ck[p.id]=new Set()), n=S.size, N=B.items.length, V=B.verdicts;
    const verdict = n===0?V[0]:n===N?V[1]:n>=Math.ceil(N*0.7)?V[2]:V[3];
    return `<div class="box-h">${esc(B.title)}</div><div class="lchecks">${B.items.map((t,i)=>`<button data-ck="${p.id}:${i}" class="${S.has(i)?"on":""}" aria-pressed="${S.has(i)}"><span class="lck">${S.has(i)?"✓":i+1}</span>${esc(t)}</button>`).join("")}</div>
    <div class="lmeter"><div><b>${n}</b>/${N} ticked<div class="bar"><i style="width:${n/N*100}%"></i></div></div></div>
    <p class="verdict">${esc(verdict)}</p>${n?`<button class="btn ghost" data-ckclear="${p.id}">Clear</button>`:""}${B.note?`<p class="note">${esc(B.note)}</p>`:""}`; }
  if(B.k==="ol") return `<h3${B.id?` id="${B.id}"`:""}>${esc(B.title)}</h3><ol class="test">${B.items.map(([a,c])=>`<li><b>${esc(a)}</b>${c?" "+esc(c):""}</li>`).join("")}</ol>${B.note?`<p class="note">${esc(B.note)}</p>`:""}`;
  if(B.k==="gtests") return gtestsHTML(p,B);
  if(B.k==="gnum") return gnumHTML(p,B);
  if(B.k==="stages") return stagesHTML(p,B);
  if(B.k==="feecalc") return feecalcHTML(p,B);
  if(B.k==="pairs") return pairsHTML(p,B);
  if(B.k==="valtool") return valtoolHTML(p,B);
  if(B.k==="memo") return memoHTML(p,B);
  if(B.k==="reveal") return revealHTML(p,B);
  if(B.k==="cycle") return cycleHTML(p,B);
  if(B.k==="snowball") return snowballHTML(p,B);
  if(B.k==="rrcalc") return rrHTML(p,B);
  if(B.k==="ttcheck") return ttHTML(p,B);
  if(B.k==="bwday") return bwHTML(p,B);
  if(B.k==="cup") return cupHTML(p,B);
  if(B.k==="pyramid") return pyrHTML(p,B);
  if(B.k==="grid") return ldGridHTML(p,B);
  if(B.k==="door") return doorHTML(p,B);
  if(B.k==="jacket") return jacketHTML(p,B);
  if(B.k==="equation") return eqHTML(p,B);
  if(B.k==="plan250") return planHTML(p,B);
  if(B.k==="flip") return flipHTML(p,B);
  if(B.k==="fork") return forkHTML(p,B);
  if(B.k==="pricecut") return pricecutHTML(p,B);
  if(B.k==="turtle") return turtleHTML(p,B);
  if(B.k==="ema") return emaHTML(p,B);
  if(B.k==="betsize") return betsizeHTML(p,B);
  if(B.k==="ctagrow") return ctagrowHTML(p,B);
  if(B.k==="overfit") return overfitHTML(p,B);
  if(B.k==="unitcalc") return unitcalcHTML(p,B);
  if(B.k==="soup") return soupHTML(p,B);
  if(B.k==="kelly") return kellyHTML(p,B);
  if(B.k==="hedge") return hedgeHTML(p,B);
  if(B.k==="corr") return corrHTML(p,B);
  if(B.k==="confirm") return confirmHTML(p,B);
  if(B.k==="story") return ldStoryHTML(p,B);
  if(B.k==="art") return B.hero?"":artHTML(p,B);
  if(B.k==="kchart"||B.k==="ftable") return kcBlock(p,B);
  if(B.k==="honest") return `<div class="honest"${B.id?` id="${B.id}"`:""}><b>An honest note</b><p>${esc(B.text)}</p></div>`;
  if(B.k==="note") return `<p class="note">${esc(B.text)}</p>`;
  return ""; }).join(""); }
function invWords(p){ const Q=p.quotes, li=q=>qq(q.text,q.label);
  return Q.slice(0,5).map(li).join("")+(Q.length>5?acc("q-all", sumRow(null,"Show all "+Q.length+" quotes",""), Q.slice(5).map(li).join(""), "mini"):"")+
    `<p class="note">Exact words are kept short, at most one line per ${esc(p.unitWord)}. The originals are their authors' copyright.</p>`; }
function invOriginals(p){ const word=p.id==="buffett"?"letter":"source", BK=(window.__PID===p.id&&window.__BOOKS)||{}, bkN=Object.keys(BK).length;
  const body=u=>{ const ns=(u.nuggets||[]).map(id=>p.nuggets[id]).filter(Boolean);
    return `${u.date?`<p class="small muted">${esc(u.date)}</p>`:""}${p.id!=="buffett"?`<p>${esc(u.summary)}</p>`:""}
    ${ns.length?`<h4>Ideas from this ${word}</h4><ul class="plainl">${ns.map(n=>`<li>${esc(n.lead)}</li>`).join("")}</ul>`:""}
    <a class="btn ghost" href="${esc(u.link)}" target="_blank" rel="noopener">${esc(u.linkLabel)} ↗</a>${BK[u.key]?` <a class="btn ghost" href="${esc(BK[u.key])}">Our summary ›</a>`:""}`; };
  const reading = p.id==="munger" ? `<h3>Books he recommended</h3>${bl(p.big.reading.map(esc),"plain")}` : p.id==="lynch" ? `<h3>His books</h3>${bl(p.big.reading.map(esc),"plain")}` : "";
  const bkLine = bkN ? `<p class="bkline"><b>Our summaries:</b> ${p.units.filter(u=>BK[u.key]).map(u=>`<a href="${esc(BK[u.key])}">${esc(p.id==="buffett"?String(u.key):u.title.split(",")[0].split(":")[0])}</a>`).join(" · ")}</p>` : "";
  const row=u=>acc("src-"+u.key, sumRow(null, esc(p.id==="buffett"?u.title:u.title.split(",")[0].split(":")[0]+(u.year?" ("+u.year+")":"")), esc(p.id==="buffett"?u.summary:(u.chip||""))), body(u)), U=p.units, cap=U.length>8?5:U.length;
  return `<p>${esc(p.readHow)}</p>${bkLine}<div class="accs">${U.slice(0,cap).map(row).join("")}${U.length>cap?acc("src-all", sumRow(null, `Show the other ${U.length-cap} ${word}s`, ""), `<div class="accs">${U.slice(cap).map(row).join("")}</div>`, "mini"):""}</div>${reading}`; }
function invFaq(p){ return `<div class="accs">${p.faq.map(([q,a],i)=>acc("faq-"+i, sumRow(null, esc(q), ""), `<p>${esc(a)}</p>`)).join("")}</div>`; }
function invTest(p){ return `<p>Answer out loud, or write two lines. If you get stuck, reopen the idea and try again tomorrow.</p><ol class="test">${p.selftest.map(q=>`<li>${esc(q)}</li>`).join("")}</ol>`; }
function invPlan(p){ const uw=k=>{ const u=p.units.find(x=>x.key===k); return u?(u.chip||k):k; };
  return `<p>${esc(p.start.para)}</p><ol class="plan">${p.plan.map(w=>`<li><b>Week ${w.n}: ${esc(w.label)}</b><span>${w.themes.map(t=>{ const th=p.themes.find(x=>x.id===t); return th?goBtn("ideas","idea-"+th.num,"Idea "+th.num):""; }).join(" ")}${w.units.length?` <span class="muted">Then read: ${w.units.map(k=>esc(uw(k))).join(", ")}</span>`:""}${w.extra?` <span class="muted">${esc(w.extra)}</span>`:""}</span></li>`).join("")}</ol>`; }
function invGlossary(p){ return `<dl class="gloss">${p.glossary.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>`; }
function invSources(p){ return `<p>${esc(p.sourcesNote)}</p><p>${esc(p.scope)}</p><h3>Disclaimer</h3><div class="disc">${p.disclaimer.map(d=>`<p>${esc(d)}</p>`).join("")}</div>`; }
function invPage(pid){ CUR=pid; TRAIL.add(pid); V4.country=ctryOf(pid); const p=P(), same=INV.filter(x=>ctryOf(x)===V4.country), i=same.indexOf(pid), nx=same[i+1], [spT,spS]=SPECIAL[pid];
  V4.secs=[
    sec("five","His thinking in five minutes","Start here.",()=>invFive(p)),
    ...(p.rec?[sec("record","The track record",p.rec.kind==="contest"?"Charts built from verified contest results, with his own figures clearly marked.":p.rec.kind==="macro"?"Figures reported to the press, charted, with the gaps and disagreements marked.":p.rec.kind==="ibd"?"No audited record of his own: what his method did on paper, and what a real fund did.":p.rec.kind==="fortune"?"Reported fortunes and debts, charted, with the disagreements marked.":p.rec.kind==="company"?"No personal record: the company he led, charted from its published accounts.":p.rec.kind==="ladder"?"No audited record: what was reported, charted, with the disagreements marked.":p.rec.kind==="claim"?"No published record: one reported account, and what it implies.":p.rec.kind==="cta"?"A public record: every year of his fund since 1991, after fees.":p.rec.kind==="compare"?"No personal record: the group he led, as reported, with the disagreements marked.":"Charts built from the public record. Tap and drag to explore.",()=>trRecordHTML(p),true)]:[]),
    sec("ideas","The big ideas","Tap an idea to open it. Each one comes with his lessons, a picture where it helps, and questions to ask yourself.",()=>invIdeas(p)),
    ...(p.whd?[sec("whd","Would he do it?","Real choices he faced. Make your call, then see what he actually did.",()=>revealHTML(p,p.whd),true)]:[]),
    sec("special",spT,spS,()=>invSpecial(p), pid==="lynch"||pid==="bolton"||(p.sp||[]).some(b=>b.k==="checks"||b.k==="gtests"||b.k==="stages"||b.k==="pairs"||b.k==="reveal"||b.k==="cycle")),
    ...((p.quotes||[]).length?[sec("words",(p.wordsHead||[])[0]||"In his own words",(p.wordsHead||[])[1]||"Short lines, exactly as he wrote or said them.",()=>invWords(p))]:[]),
    ...((p.faq||[]).length?[sec("faq","Questions people ask","Short answers to what people search for. Tap a question.",()=>invFaq(p))]:[]),
    sec("originals","Read the originals",`All ${p.units.length} ${UNITS_WORD[pid]}, with what each is best for.`,()=>invOriginals(p)),
    sec("test","Test yourself",`${capW(p.selftest.length)} questions. If you can answer them, you understand him.`,()=>invTest(p)),
    sec("plan",`A ${numW(p.plan.length)}-week plan`,"About an hour a week, if you want a routine.",()=>invPlan(p)),
    sec("glossary","Words to know","",()=>invGlossary(p)),
    sec("sources","Sources and disclaimer","",()=>invSources(p)),
  ];
  if(VIS(pid)) return visitPage(p,nx);
  const SI=V4.secs.findIndex(s=>s.id==="sources"), S1=SI<0?V4.secs:V4.secs.slice(0,SI), S2=SI<0?[]:V4.secs.slice(SI);
  return topbar(p.name,true,"learn")+`<div class="rprog" aria-hidden="true"><i></i></div><div class="wrap">${riskBanner(p)}${invHero(p)}${p.fuh?`<aside class="fuh" aria-label="From up here"><span class="fuhk">From up here</span><p>${esc(p.fuh)}</p></aside>`:""}${renderSecs(S1)}
    ${SHROW}${pathNextHTML(pid)}${upNext(pid,nx)}${xlinksHTML(p)}${renderSecs(S2,S1.length)}<nav class="nextp"><a class="ghost" href="#">‹ Back to the library</a></nav>${footNote(true)}</div>${deskRails(p)}`; }
/* ---------- a person's page as a visit: look, decide, read, and go deeper only if you want (his go of 25 Dec 2026, after a sketch he could tap) ----------
   nothing is left out: the folded parts hold the same as every other person's page. a link, a search result or Contents opens the fold it leads to.
   who has one, the large picture that moves once, the decision and the names of the folds: visit.py */
const VIS=id=>(D.visit||{})[id];
function visitLook(p){ const v=VIS(p.id), [,t,to]=(D.why||{})[p.id]||["","",0];
  return `<figure class="vpic${REDUCED?" end":""}" style="background:${v.bg}"><style>${v.css}</style>${v.svg}</figure><p class="vt">${esc(t)} ${typeof to==="number"?goBtn("ideas","idea-"+to,`Idea&nbsp;${to}&nbsp;›`):`<a href="${esc(to[1])}" target="_blank" rel="noopener">${esc(to[0])}&nbsp;›</a>`}</p>${REDUCED?"":`<button type="button" class="vbtn" data-vswing>${esc(v.again)}</button>`}`; }
/* the decision is one of those in "Would he do it?" further down (then both places share one answer), or one of its own */
const visItem=p=>VIS(p.id).it||p.whd.items[VIS(p.id).d];
function visGet(id){ const v=VIS(id); return v.it?(V4.vd||{})[id]:rvS(id)[v.d]; }
function visPut(id,k){ const v=VIS(id); if(v.it) (V4.vd=V4.vd||{})[id]=k; else rvS(id)[v.d]=k; }
function visitDecide(p){ const v=VIS(p.id), it=visItem(p), [w,to,at]=v.more;
  return `<p class="vt vq" id="vQ">${esc(v.q)}</p><div class="vopt" role="group" aria-labelledby="vQ">${it.opts.map((o,j)=>`<button type="button" class="vbtn" data-vd="${j}" aria-pressed="false">${esc(o)}</button>`).join("")}</div><p class="vout" id="vOut" aria-live="polite" aria-atomic="true">Tap one, then see what ${v.she?"she":"he"} did.</p><p class="vmore" id="vMore" hidden>${goBtn(to,at,esc(w)+"&nbsp;›")}</p>`; }
/* the buttons stay as they are for the keyboard and the screen reader */
function visitSync(){ const p=CUR&&PACKS[CUR], v=p&&VIS(p.id), B=document.querySelectorAll("[data-vd]"), o=document.getElementById("vOut"); if(!v||!B.length||!o) return; const it=visItem(p), k=visGet(p.id), done=k!==undefined;
  B.forEach((b,j)=>{ b.className="vbtn"+(done?(j===k?" on":"")+(j===it.a?" ok":" no"):""); b.setAttribute("aria-pressed",String(k===j)); if(done) b.setAttribute("aria-disabled","true"); else b.removeAttribute("aria-disabled"); b.textContent=(done&&j===it.a?"✓ ":"")+it.opts[j]; });
  const t=done?`<b>${k===it.a?`Same call as ${esc(p.name)}.`:`${v.she?"She":"He"} went the other way.`}</b> ${esc(it.why)}`:`Tap one, then see what ${v.she?"she":"he"} did.`; if(o.dataset.k!==String(k)){ o.dataset.k=String(k); o.innerHTML=t; } document.getElementById("vMore").hidden=!done; }
function visitRead(p){ const b=p.big||{}, L=(b.map||[]).map(([a,c])=>`<dt>${esc(a)}</dt><dd>${esc(c)}</dd>`), dl=x=>x.length?`<dl class="vi">${x.join("")}</dl>`:"";
  const own=p.id==="buffett"?`<h3>What never changed</h3>${bl(b.constant.map(esc),"plain")}<h3>What changed over thirty years</h3>${dl(b.changed.map(([a,c])=>`<dt>${esc(a.replace(/\.$/,""))}</dt><dd>${esc(c)}</dd>`))}`
    :p.id==="lynch"?`<h3>His path, in five steps</h3><ol class="path">${p.stages.map(s=>`<li><b>${esc(s.name)}:</b> ${esc(s.blurb)} <span class="ideas-of">${s.themes.map(n=>goBtn("ideas","idea-"+n,"Idea "+n)).join(" ")}</span></li>`).join("")}</ol>`:"";
  return `<p>${esc(p.start.lede)}</p>${dl(L.slice(0,1))}${heroViz(p)}${dl(L.slice(1))}${own}${(p.record||[]).length?`<div class="rec">${p.record.map(([a,c],i)=>`<div><b>${esc(a)}</b><span>${esc(c)}${evTag(p,i)}</span></div>`).join("")}</div>`:""}${p.fuh?`<aside class="fuh" aria-label="From up here"><span class="fuhk">From up here</span><p>${esc(p.fuh)}</p></aside>`:""}`; }
function visitLife(p){ const T=(p.big||{}).timeline; return glance(p)+(T?`<h3>${VIS(p.id).she?"Her":"His"} life and career in ${T.length} moments</h3>${lifeList(T)}`:""); }
function visitStep(n,s,label){ return `<section class="psec vst" id="s-${s.id}"><h2 class="vn"><span>${n}</span>${esc(label||s.title)}${label?`<i class="vh">: ${esc(s.title.split(": ")[1]||"")}</i>`:""}</h2><div class="sb" id="sb-${s.id}">${s.html()}</div></section>`; }
function visitFold(s){ return `<details class="vf" id="f-${s.id}"${isOpen("f-"+s.id)?" open":""}><summary><h2>${esc(s.title)}</h2><span class="chev" aria-hidden="true"></span></summary><section class="psec" id="s-${s.id}" aria-label="${esc(s.title)}">${s.sub?`<p class="ssub">${esc(s.sub)}</p>`:""}<div class="sb" id="sb-${s.id}">${s.html()}</div></section></details>`; }
function visitPage(p,nx){ const v=VIS(p.id), st=(typeof STOOD!=="undefined"&&STOOD[p.id])||null, deep=V4.secs.filter(s=>s.id!=="five").map(s=>Object.assign(s,{title:v.names[s.id]||s.title,sub:v.subs[s.id]||s.sub})), n=Object.keys(p.nuggets).length;
  const first=id=>{ const i=deep.findIndex(s=>s.id===id); if(i>0) deep.unshift(deep.splice(i,1)[0]); }; first("whd"); first("ideas");  /* the big ideas and the decisions before the charts */
  deep.splice(Math.max(0,deep.findIndex(s=>s.id==="originals")),0,sec("life",(v.she?"Her":"His")+" life and career","",()=>visitLife(p)));
  const look=sec("look","Look: "+v.alt,"",()=>visitLook(p)), dec=sec("decide","Decide: "+v.dt,"",()=>visitDecide(p)), five=sec("five","Read, five minutes","",()=>visitRead(p)); V4.secs=[look,dec,five,...deep];
  return topbar(p.name,true,"learn")+`<div class="rprog" aria-hidden="true"><i></i></div><div class="wrap visit">${riskBanner(p)}<div class="phero"><h1>${esc(p.name)}</h1>${memoTop(p)}${st?`<p class="stood" aria-label="What he stood for">${st.map(t=>`<b>• ${esc(t)}</b>`).join(" ")}</p>`:""}<p class="hook">${esc(HOOK[p.id])}</p>${memoNote(p)}</div>
    ${visitStep(1,look,"Look")}${visitStep(2,dec,"Decide")}${visitStep(3,five)}
    <section class="vst vdeep" aria-labelledby="vDeep"><h2 class="vn" id="vDeep"><span>4</span>Go deeper, only if you want</h2><div class="vfs">${deep.map(visitFold).join("")}<a class="vfl" href="https://alienspacex.com/pocket/${p.id}.html" target="_top"><b>Pocket card</b><span>one page to keep or print ›</span></a></div><button type="button" class="vbtn" data-vall aria-expanded="false">Open everything</button></section>
    <p class="vtrust">Edited by <a href="#about">Surya</a>, a pen name · researched with AI, checked against sources · ${p.upd?`Updated ${fmtDate(p.upd)} · `:""}<b>${p.units.length}</b> ${UNITS_WORD[p.id]} · <b>${p.themes.length}</b> big ideas · <b>${n}</b> lessons · <a href="https://alienspacex.com/corrections.html" target="_top">Corrections</a></p>
    ${SHROW}${pathNextHTML(p.id)}${upNext(p.id,nx)}${xlinksHTML(p)}<nav class="nextp"><a class="ghost" href="#">‹ Back to the library</a></nav>${footNote(true)}</div>${deskRails(p)}`; }
const visitOn=()=>String(V4.page).startsWith("inv:")&&!!VIS(CUR);
/* the picture moves once, the first time it is on the screen, and then stands still. a tap moves it again */
function visitStart(){ if(visitStart.o){ visitStart.o.disconnect(); visitStart.o=null; } visitSync(); visitAll(); const f=document.querySelector(".vpic"); if(!f||REDUCED||window.V4_NOANIM||!("IntersectionObserver" in window)) return;
  const o=visitStart.o=new IntersectionObserver(es=>{ if(!es.some(e=>e.isIntersecting)) return; o.disconnect(); visitStart.o=null; const go=()=>setTimeout(()=>f.classList.add("go"),300); if(!document.hidden) go(); else document.addEventListener("visibilitychange",go,{once:true}); },{threshold:.6}); o.observe(f); }
/* "Open everything" and back; the button always says what it will do */
function visitAll(){ const b=document.querySelector("[data-vall]"), F=[...document.querySelectorAll("details.vf")]; if(!b||!F.length) return; const all=F.every(d=>d.open); b.textContent=all?"Fold everything":"Open everything"; b.setAttribute("aria-expanded",String(all)); }
/* a part may be folded: open it on the way, and go to its headline */
function secEl(id){ const s=document.getElementById("s-"+id), f=s&&s.closest("details.vf"); if(f) openEl(f.id); return f||s; }
document.addEventListener("click", e=>{ const b=e.target.closest("[data-vswing],[data-vd],[data-vall]"); if(!b||!visitOn()) return;
  if(b.hasAttribute("data-vswing")){ const f=document.querySelector(".vpic"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); return; }
  if(b.hasAttribute("data-vall")){ const F=[...document.querySelectorAll("details.vf")], on=!F.every(d=>d.open); F.forEach(d=>{ d.open=on; }); return; }
  if(visGet(CUR)!==undefined) return; const k=+b.dataset.vd; visPut(CUR,k); hsSet({vd:k}); render(); if(k===visItem(PACKS[CUR]).a&&!VIS(CUR).calm) ddPop(document.getElementById("s-decide")); });
document.addEventListener("toggle", e=>{ if(visitOn()&&e.target.tagName==="DETAILS"&&e.target.id) setTimeout(()=>{ if(visitOn()){ hsSet({vo:[...V4.open]}); visitAll(); } },0); }, true);
/* on paper every fold is open */
addEventListener("beforeprint", ()=>{ visitStart.p=[...document.querySelectorAll("details.vf:not([open])")]; visitStart.p.forEach(d=>{ d.open=true; }); });
addEventListener("afterprint", ()=>{ (visitStart.p||[]).forEach(d=>{ d.open=false; }); visitStart.p=null; });
/* B1: confidence tags on headline figures (Audited / Filed / Reported / Legend); the tag links to how we grade */
const EVG={"audited": ["Audited", "Checked by an independent party: audited accounts, or a contest that verifies real brokerage statements."], "filed": ["Filed", "Taken from a filing with a regulator, such as the US SEC."], "reported": ["Reported", "Stated by the person, their firm, the press or a database. We could not see an independent check."], "legend": ["Legend", "A famous story with thin or conflicting sources. Treat it as a story, not a record."]};
function evTag(p,i){ const g=p.ev&&p.ev[i]; if(!g||!EVG[g]) return ""; return ` <a class="evt ev-${g}" href="https://alienspacex.com/about.html#evidence" target="_top" title="${esc(EVG[g][1])}">${EVG[g][0]}</a>`; }
/* B4: "If you liked this", two links into the other parts of the guide */
function xlinksHTML(p){ const X=p.xl||[]; if(!X.length) return ""; const sect=u=>/\/space\//.test(u)?"Space":/\/evolution\//.test(u)?"Evolution":"Economics";
  return `<section class="xl" aria-labelledby="xlh"><h2 id="xlh" class="sech">If you liked this</h2><div class="xlg">${X.map(([h,t,w])=>`<a class="xlc" href="${esc(h)}" target="_top"><small>${sect(h)}</small><b>${esc(t)}</b><span>${esc(w)}</span></a>`).join("")}</div></section>`; }
/* A6: on wide screens, contents on the left and sources on the right (hidden on phones and tablets) */
function deskRails(p){ const U=(p.units||[]).filter(u=>u&&u.title), hasO=V4.secs.some(s=>s.id==="originals");
  return `<nav class="dtoc" aria-label="On this page"><div class="dh">On this page</div><ol>${V4.secs.map(s=>`<li><button type="button" data-go="${s.id}" data-dt="${s.id}">${esc(s.title)}</button></li>`).join("")}</ol></nav>`
   + (U.length?`<aside class="dsrc" aria-label="Sources"><div class="dh">Sources · ${U.length}</div><ol>${U.map(u=>`<li>${u.link?`<a href="${esc(u.link)}" target="_blank" rel="noopener">`:"<span>"}<b>${esc(u.chip||u.tag||"Source")}</b><span>${esc(u.title)}</span>${u.link?"</a>":"</span>"}</li>`).join("")}</ol>${hasO?`<button type="button" class="golink" data-go="originals">Every source, with notes ↓</button>`:""}</aside>`:""); }
let DTIO=null;
function dtocWatch(){ const t=document.querySelector(".dtoc"); if(!t||t.dataset.w||!("IntersectionObserver" in window)) return; t.dataset.w="1"; if(DTIO) DTIO.disconnect();
  const mark=id=>t.querySelectorAll("[data-dt]").forEach(b=>{ const on=b.dataset.dt===id; b.classList.toggle("on",on); if(on) b.setAttribute("aria-current","true"); else b.removeAttribute("aria-current"); });
  DTIO=new IntersectionObserver(es=>{ es.filter(e=>e.isIntersecting).forEach(e=>mark(e.target.id.replace(/^s-/,""))); },{rootMargin:"-30% 0px -60% 0px"});
  document.querySelectorAll(".wrap section.psec[id^='s-']").forEach(x=>DTIO.observe(x)); }
function upNext(pid,nx){ const C=[], cn=((COUNTRIES.find(c=>c.id===V4.country)||{}).name)||"this section", hk=k=>HOOK[k]||"";
  if(nx) C.push([`#${nx}`,`Next in ${cn}`,PACKS[nx].name,hk(nx),""]);
  else if(V4.country==="usa") C.push(["#timeline","Next","The Timeline","Buffett, Munger and Lynch through every crash, year by year.",""]);
  else if(V4.country==="uk") C.push(["#timeline-uk","Next","The UK Timeline","Keynes, Bolton and Smith, set against a century of British markets.",""]);
  const sm=typeof SIM!=="undefined"&&SIM[pid]; if(sm&&PACKS[sm]) C.push([`#${sm}`,FAM[pid]==="Builder"?"Another builder":`Same style: ${FAM[pid]}`,PACKS[sm].name,hk(sm),""]);
  ((typeof VSL!=="undefined"&&VSL[pid])||[]).forEach(([sl,n])=>C.push([`https://alienspacex.com/vs/${sl}.html`,"Head to head",`${PACKS[pid].name} vs ${n}`,"Side by side: where they agree, where they differ, and which to read first."," target=\"_top\""]));
  if(!C.length) return "";
  return `<section class="upnext" aria-labelledby="unh"><h2 id="unh">Up next</h2><div class="ung">${C.map(([h,l,t,x,tg])=>`<a class="unc" href="${h}"${tg}><small>${esc(l)}</small><b>${esc(t)} ›</b>${x?`<span>${esc(x)}</span>`:""}</a>`).join("")}</div></section>`; }

/* ---------- timeline page ---------- */
function tlSkyBlock(){ const y=Math.floor(TLS.t); TLS.lastY=null;
  return `<figure class="tl-sky">${tlSkySVG()}<figcaption>${tlLegend("Rings: age 25, 50, 75, 100")}</figcaption></figure>
  <div class="tl-ctrl"><button class="ab" data-tlstep="-1" aria-label="One year back">◀ 1 yr</button><button class="btn" id="tlPlay">${TLS.playing?"❚❚ Pause":"▶ Play"}</button><button class="ab" data-tlstep="1" aria-label="One year forward">1 yr ▶</button></div>
  <input type="range" id="tlRange" class="tlrange" min="${TL.start}" max="${TL.end}" step="1" value="${y}" aria-label="Choose a year">
  <div class="chips tjump">${TL.labels.jumps.map(v=>`<button data-tljump="${v}">${v}</button>`).join("")}</div>
  <div id="tlNow">${tlNowCard(y)}</div>
  <p class="note">The bright hand is the year. Each life spirals out from the sun as it ages. Comets mark market storms.</p>
  <h3>Four numbers that frame the century</h3><div class="tstats">${TL.longRun.map(([a,b])=>`<div class="stat"><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join("")}</div>`; }
function tlYearBody(y){ const pres=tlTerm(TL.presidents,y).join(" → "), fed=tlTerm(TL.fed,y).join(" → "), cr=TL.crossings.filter(c=>c.y===y);
  return `${tlAges(y,"sm")}<p class="small muted">${esc(TL.labels.leader)}: ${esc(pres)}${fed?` · ${esc(TL.labels.bank)}: ${esc(fed)}`:""}</p>
  <div class="lanes full">${TLO.map(id=>tlLane(id,y,true)).join("")}${tlLaneW(y)}</div>
  ${cr.map(c=>`<div class="cross"><div class="box-h">Where their lives crossed</div><b>${esc(c.t)}</b><p class="small">${esc(c.d)}</p></div>`).join("")}${tlPulse(y)}${tlSrc([y])}`; }
function tlYears(){ return `<div class="jump"><label class="lbl" for="tlYearSel">Jump to a year</label><select id="tlYearSel"><option value="">Choose a year</option>${tlRange(TL.start,TL.end).reverse().map(y=>`<option value="${y}">${y}</option>`).join("")}</select></div>
  <div class="accs">${TL.eras.map(e=>{ const yrs=tlRange(e.a,e.b);
    return acc("era-"+e.n, sumRow(e.n, esc(e.title), `${e.a}–${e.b} · ${esc(e.tag)}`),
      `<p>${esc(e.intro)}</p><div class="where">${TLO.map(id=>`<div class="wr a${id}"><span class="dot"></span><b>${esc(TLP[id].short)}</b><span>${esc(e.where[id])}</span></div>`).join("")}</div>
      <div class="accs yrs">${yrs.map(y=>acc("yr-"+y, `<span class="yno">${y}</span><span class="st"><span>${esc(TL.threads[y]||((TL.years[y].W||[])[0]||{}).t||"")}</span></span>`, isOpen("yr-"+y)?tlYearBody(y):"", "yr")).join("")}</div>`); }).join("")}</div>`; }
function tlLivesBlock(){ return `<h3>Where their lives crossed</h3>${TL.crossings.map(c=>`<a class="xcard" href="${tlH("y-"+c.y)}"><span class="xy">${esc(c.lab)}</span><span><b>${esc(c.t)}</b> <span class="xw">${c.who.split("").map(w=>TLP[w].short).join(" + ")}</span><span class="small muted">${esc(c.d)}</span></span></a>`).join("")}
  <h3>Their lives in chapters</h3><div class="accs">${TLO.map(id=>acc("life-"+id, `<span class="dotl a${id}"><span class="dot"></span></span><span class="st"><b>${esc(TLP[id].name)}</b><span>${esc(TLP[id].line)}</span></span>`,
    `<ol class="stl">${TL.stages[id].map(g=>{ const p=TLP[id], b=Math.min(g.b, p.died?p.died[0]:TL.end); return `<li><span class="sy">${g.a===b?g.a:g.a+"–"+b}</span><span><b>${esc(g.l)}</b> <span class="small muted">${esc(g.d)}</span></span></li>`; }).join("")}</ol>`)).join("")}
  ${acc("lives-chart", sumRow(null,"Show all three lifelines as one chart","A tall chart: tap a segment for that chapter"), isOpen("lives-chart")?`<figure class="tl-lives">${tlLivesSVG()}<figcaption>${tlLegend("Shaded bands: "+esc(TL.labels.leaders))}</figcaption></figure>`:"", "mini")}</div>`; }
function tlPage(){
  V4.secs=[
    sec("sky","The century in one picture","Press play, or drag the years.",tlSkyBlock),
    sec("age","At the same age","Where each man was at 25, 40, 60 or any age you pick.",()=>stripHead(vTAge())),
    sec("storms",TL.labels.stormsTitle,`${TL.storms.length} market crashes, and what each of them did.`,()=>stripHead(vTStorms()).replace(/^\s*<p class="lede">.*?<\/p>/s,"").replace(/<article class="storm" id="st([^"]+)">/g,'<article class="storm" id="storm-$1">').replace(/<a class="xcard" href="#timeline(-uk)?-invest">.*?<\/a>/s,"")),
    sec("invest","Could you have held on?","Invest with them in any year and live through it, one year at a time.",()=>stripHead(vTInvest()), true),
    sec("years","Year by year",`${TL.end-TL.start+1} years in ${TL.eras.length} chapters. Open a chapter, then a year.`,tlYears),
    sec("lives","Three lifelines",`Their lives in chapters, and the ${numW(TL.crossings.length)} moments they crossed.`,tlLivesBlock),
    sec("quiz","Quiz: who, when?","Sixteen questions about the century.",()=>stripHead(vTQuiz()), true),
    sec("about","How this was checked","Sources, method and disclaimer.",()=>stripHead(vTAbout())),
  ];
  const uk=TL.labels.country==="uk";
  return topbar(uk?"The UK Timeline":"The Timeline",false,"learn")+`<div class="wrap"><div class="phero"><span class="ava big a-timeline">✦</span><h1>${esc(TL.labels.title)}</h1>
    <p class="hook">${esc(TL.labels.hook)}</p>
    <ul class="facts"><li><b>${TL.end-TL.start+1}</b> years</li><li><b>${Object.values(TL.years).reduce((s,y)=>s+["M","B","L","W"].reduce((a,k)=>a+(y[k]||[]).length,0),0)}</b> moments</li><li><b>${TL.storms.length}</b> storms</li></ul>
    <div class="how"><b>How to use this page</b><ol><li>Press play on the sky and watch a century go by.</li><li>Scroll down for the storms and the hold test.</li><li>Open any year to read what happened to each of them.</li></ol></div></div>
    ${pageBox()}${renderSecs(V4.secs)}<nav class="nextp">${uk?`<a href="#bolton"><small>Next</small>Anthony Bolton ›</a>`:`<a href="#buffett"><small>Next</small>Warren Buffett ›</a>`}<a class="ghost" href="#">‹ Back to the library</a></nav>${footNote()}</div>`; }

/* ---------- About me: lessons only ---------- */
function jLessons(){ const ks=[["all","All"],["kept","✓ Kept"],["broke","✗ Broke"]].concat(J.lessons.some(L=>L.kind==="risk")?[["risk","! Risks now"]]:[]), list=J.lessons.filter(L=>JF.kind==="all"||L.kind===JF.kind);
  return `<div class="chips">${ks.map(([k,l])=>`<button data-jk="${k}" class="${JF.kind===k?"on":""}">${l}</button>`).join("")}</div>
  <div class="accs">${list.map(L=>{ const [ic,lab]=KIND[L.kind]; return acc("jl-"+L.id, `<span class="no jk ${L.kind}">${ic}</span><span class="st"><b>${esc(L.title)}</b><span>${esc(lab)} · ${L.y[0]===L.y[1]?L.y[0]:L.y[0]+" to "+L.y[1]}</span></span>`, lessonCard(L,false).replace(/<h3>.*?<\/h3>/,"")); }).join("")}</div>`; }
const jmd=t=>esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\*(.+?)\*/g,"<i>$1</i>");
function journeyPage(){ const h=J.hero;
  V4.secs=[
    ...((J.who||[]).length?[sec("who","Who I am","",()=>`<div class="jint">${J.who.map(t=>`<p>${jmd(t)}</p>`).join("")}</div>`)]:[]),
    ...((J.start||[]).length?[sec("start","How I started","",()=>`<div class="jint">${J.start.map(t=>`<p>${jmd(t)}</p>`).join("")}</div>`)]:[]),
    sec("why","How this library began","",()=>`<div class="jint">${(J.intro||[]).map(t=>`<p>${jmd(t)}</p>`).join("")}</div><h3>How we choose who goes in</h3>${bl((J.criteria||[]).map(jmd),"plain")}`),
    ...((J.mascot||[]).length?[sec("alien","Why an alien?","And why the sections come in this order.",()=>`<div class="jmas"><span class="jmas-a">${AMOOD.happy}</span><div class="jint">${J.mascot.map(t=>`<p>${jmd(t)}</p>`).join("")}</div></div><h3>The alien's route through Earth</h3><ol class="jroute">${(J.route||[]).map(([n,h,q,l])=>`<li><a href="${esc(h)}"${h.startsWith("http")?' target="_top"':""}><b>${esc(n)}</b></a><span class="jrq">${esc(q)}</span><span class="jrl">${esc(l)}</span></li>`).join("")}</ol>`)]:[]),
    sec("me","Why my mistakes are here","",()=>`<div class="jint">${(J.bridge||[]).map(t=>`<p>${jmd(t)}</p>`).join("")}</div>`),
    sec("lessons","Where I kept their rules, and where I broke them",`${J.lessons.length} lessons, in order. Each links to the idea it comes from.`,jLessons, true),
    sec("rules","My rules today","Every rule here was paid for by a lesson above.",()=>`<ol class="test">${J.rulesNow.map(r=>`<li>${esc(r)}</li>`).join("")}</ol>${J.rulesNote?`<p class="note">${esc(J.rulesNote)}</p>`:""}`),
    sec("read","Please read","",()=>`<div class="disc">${J.disclaimer.map(d=>`<p>${esc(d)}</p>`).join("")}</div>`),
  ];
  return topbar("About me")+`<div class="wrap"><div class="phero"><span class="ava big a-journey">✎</span><h1>${esc(h.title)}</h1><p class="hook">${esc(h.sub)}</p></div>
    ${pageBox()}${renderSecs(V4.secs)}<p class="jx">If you'd like new pages as they come out, I post them on X: <a href="https://x.com/SuryaCompounds" target="_blank" rel="me noopener">@SuryaCompounds</a>. Suggestions and brickbats are welcome there too.</p><nav class="nextp"><a href="#buffett"><small>Next</small>Warren Buffett ›</a><a class="ghost" href="#">‹ Back to the library</a></nav>${footNote()}</div>`; }

/* ---------- about ---------- */
function aboutPage(){
  V4.secs=[
    sec("who","Who is behind this","",()=>`<p><b>Surya is a pen name.</b> I'm a long-term investor who keeps my private life private, so you won't find my photo or real name here. What you will find is how this library is made: who gets in, where every fact comes from, and what we got wrong and fixed.</p><p>The alien is our mascot, a curious visitor trying to understand how humans think about money. Surya is not a financial adviser and is not registered with SEBI, the SEC or any regulator. The story behind the library is on <a href="#journey">About me</a>.</p>`),
    sec("how","How this site is made","",()=>bl(["<b>Researched with AI, edited by a person.</b> AI tools help find, read and draft. Surya chooses who gets in, checks the drafts and decides what is published.","<b>Checked against sources.</b> Every figure is checked against at least two independent sources where possible, and primary filings come first. Each page lists its sources so you can check them yourself.","<b>Mistakes in the open.</b> When we find an error, we fix it and list it, with the date, on the <a href=\"corrections.html\">corrections page</a>.","<b>Who gets in.</b> Integrity first: anyone who cheated the people who trusted them is out, however famous."],"plain")),
    sec("what","What this is","",()=>bl(["A free, independent study room for learning from the world's great investors, in their own words and in plain ones.","Every person gets one page, built the same way: one picture, one real decision to make, a five-minute summary, and everything else folded below it: the big ideas, a special section, their own words, the originals, a test and a plan.",REG_COVER],"plain")),
    sec("evidence","How we grade figures","",()=>`<p>On the trader pages, headline figures carry a small tag that says how far we could check them:</p>${bl(Object.values(EVG).map(([t,d])=>`<b>${esc(t)}</b>: ${esc(d)}`),"plain")}<p>The Space and Evolution pages grade their science the same way. If you think a grade is wrong, please tell us; the Corrections page explains how.</p>`),
    sec("words","Summaries and exact words","",()=>bl(["Every summary, idea and lesson is written in our own words.","Exact words appear only as short lines, with their source.","The originals are their authors' copyright, so longer passages are not reproduced. Each page links you to them."],"plain")),
    sec("disc","Disclaimer","",()=>`<div class="disc">${SITE_DISC.map(d=>`<p>${esc(d)}</p>`).join("")}</div>`),
  ];
  return topbar("About")+`<div class="wrap"><div class="phero"><h1>About the library</h1><p class="hook">What it is, how it was made, and what it is not.</p></div>${pageBox()}${renderSecs(V4.secs)}<nav class="nextp"><a href="#"><small>Back</small>The library ›</a></nav>${footNote()}</div>`; }
const SITE_DISC=[
  "For educational and informational purposes only. This site is an independent study guide for general learning.",
  "Not advice. Nothing here is investment, financial, legal, tax or accounting advice, and nothing is a recommendation or solicitation to buy, sell or hold any security. It does not take account of any reader's objectives or circumstances. Investing involves risk, including loss of capital. Past results do not predict future results.",
  "Not registered. This site and its makers are not registered with the Securities and Exchange Board of India (SEBI), Japan's Financial Services Agency or any other regulator as an investment adviser, research analyst or financial adviser, and offer no such service. Companies and funds are named only for history and education, never as a view on their shares or units.",
  "No warranty. The content paraphrases and interprets public documents and may contain errors or omissions. It is provided as is, without warranty of any kind as to accuracy or completeness. Check everything against the originals.",
  "No liability. To the fullest extent permitted by law, no liability is accepted for any loss or damage arising from use of or reliance on this site.",
  REG_INDEP];


/* ---------- privacy and terms ---------- */
const PRIVACY=[
 ["The short version","This site does not ask for your name or email, has no accounts, sets no cookies and shows no ads. To count visits, the website uses Cloudflare Web Analytics, which sets no cookies and does not track individual visitors. The site does not sell or share any information about you."],
 ["What your browser keeps","No cookies. A few small notes are kept in your own browser's storage, only so the site can show them back to you: the people pages you have opened (for the \"You've read\" count on the home page), the countries you have explored on the globe, and the days you answered Today's decision, with your latest answer and how your calls compared. The games keep your progress and settings such as motion, sound and the match clock. An open tab remembers your last search, so Back can return to it. None of this leaves your device or is sent to this site or anyone else. \"Forget\" next to your reading trail on the home page removes the trail; clearing this site's data in your browser settings removes everything."],
 ["Visitor counts","On alienspacex.com, a small script from Cloudflare Web Analytics counts page views and visits in total, for example which pages are read and roughly which countries visitors come from. It sets no cookies, does not follow you across other websites and does not build a profile of you. This is covered by Cloudflare's own privacy policy."],
 ["What the host sees","The site is hosted on GitHub Pages (and a copy on claude.ai). Like any web host, they may record technical information such as your IP address and browser type to keep the service running and secure. This is covered by their own privacy statements: GitHub's Privacy Statement and Anthropic's Privacy Policy."],
 ["Fonts and outside requests","The heading font is served from this site itself; other text uses the fonts already on your device. Apart from the visitor counter described above, the site loads nothing from other websites while you read. Links to original letters, talks and books take you to other sites, which have their own policies."],
 ["Search engines","If you arrive from a search engine, that search engine's own policy applies to your search."],
 ["Children","The site is general educational material and does not knowingly collect information from anyone."],
 ["Changes","If what is collected ever changes, this page will be updated first and will say exactly what is collected."],
 ["Last updated","22 December 2026 (your days on Today's decision added, and the notes the games keep listed in full)."]];
const TERMS=[
 ["Using this site","The Alien's Guide to Earth is free to read. By using it you agree to these terms. If you do not agree, please do not use the site."],
 ["Education only, not advice","Everything here is for general education and information. It is not investment, financial, legal, tax or accounting advice, and it is not a recommendation to buy, sell or hold any security. It does not consider your objectives or circumstances. Speak to a qualified, registered adviser before making financial decisions. Investing involves risk, including the loss of capital, and past results do not predict future results."],
 ["Accuracy","The summaries paraphrase and interpret public documents. They may contain errors or omissions and may be out of date. The site is provided as is, without warranties of any kind. Always check against the original sources, which are linked."],
 ["No liability","To the fullest extent permitted by law, no liability is accepted for any loss or damage, direct or indirect, arising from use of or reliance on this site or anything linked from it."],
 ["Independent","This site is not affiliated with, endorsed, sponsored or reviewed by any investor or estate featured, or by Berkshire Hathaway, GEICO, Fisher & Co., Franklin Templeton, the John Templeton Foundation, Vanguard, Oaktree, Baupost, Fidelity, Fundsmith, King's College, Cambridge, Himalaya Capital, BBK, Gaoyi Asset Management, Hillhouse, any publisher, or any company or person named. All trademarks belong to their owners."],
 ["Reusing the content","The text written for this site may be copied, translated and reused under the Creative Commons Attribution 4.0 licence (CC BY 4.0), with credit to “The Alien's Guide to Earth”. Short quotations remain the copyright of their authors and are not covered by this licence. The site's code is under the MIT licence."],
 ["Corrections","If you find an error, please tell us: the Corrections page explains how. Every fix is recorded there with its date and the reason."],
 ["Changes","These terms may be updated. The version on this page is the one that applies. Last updated 25 November 2026."]];
function legalPage(kind){ const P=kind==="privacy"?PRIVACY:TERMS, t=kind==="privacy"?"Privacy":"Terms of use";
  V4.secs=P.map(([h,x],i)=>sec("l"+i,h,"",()=>`<p>${esc(x)}</p>`));
  return topbar(t)+`<div class="wrap"><div class="phero"><h1>${t}</h1><p class="hook">${kind==="privacy"?"What this site collects about you: almost nothing.":"The plain rules for using this free library."}</p></div>${pageBox()}${renderSecs(V4.secs)}<nav class="nextp"><a href="#"><small>Back</small>The library ›</a></nav>${footNote()}</div>`; }
/* give every chart and diagram a text label for screen readers */
function labelSvgs(root){ (root||document).querySelectorAll("svg:not([role])").forEach(svg=>{ const fig=svg.closest("figure"), cap=fig&&fig.querySelector("figcaption"), sec_=svg.closest(".vf,.psec"), h=sec_&&sec_.querySelector("h2");
  svg.setAttribute("role","img"); if(!svg.getAttribute("aria-label")) svg.setAttribute("aria-label", ((cap&&cap.textContent.trim())||(h&&("Diagram: "+h.textContent))||"Diagram").slice(0,160)); }); }

/* ---------- routing ---------- */
function mapInv(r,v){
  let m;
  if(!v||v==="start"||v==="home"||v==="notes"||v==="rules") return;
  if(["themes","index","cards","compare","ideas"].includes(v)) r.sec="ideas";
  else if((m=v.match(/^(?:theme|idea)-(\d+)$/))){ r.sec="ideas"; r.focus="idea-"+m[1]; }
  else if(["years","sources-list","originals"].includes(v)||v===PACKS[r.pack].unitsRoute) r.sec="originals";
  else if((m=v.match(/^(?:year|source|src)-(.+)$/))){ r.sec="originals"; r.focus="src-"+m[1]; }
  else if(v==="plan"||/^week-\d+$/.test(v)) r.sec="plan";
  else if(["about","handbook","sources"].includes(v)) r.sec="sources";
  else if(["toolkit","tools","special","mistakes","tendencies"].includes(v)) r.sec="special";
  else if((m=v.match(/^(?:tool|t)-(.+)$/))){ r.sec="special"; r.focus="t-"+m[1]; }
  else if(/^sp-[a-z0-9-]+$/.test(v)){ r.sec=v==="sp-whd"?"whd":"special"; r.focus=v; }  /* a shared score opens at its own check */
  else if(["five","words","test","glossary","record"].includes(v)) r.sec=v;
}
function route(hash){ const h=decodeURIComponent((hash===undefined?location.hash:hash).replace(/^#/,"")); const r={page:"home", pack:null, sec:null, focus:null};
  if(!h||h==="library"||h==="search"||h==="today") return r;
  if(h==="play"||h==="learn"||h==="explore"||h==="start"){ r.at=h; return r; } /* the bands and the reading paths on the home page */
  if(h==="about"){ r.page="about"; return r; }
  if(h==="privacy"||h==="terms"){ r.page=h; return r; }
  if(h==="uk"||h==="usa"||h==="china"||h==="india"||h==="japan"||h==="world"||h==="traders"||h==="leaders"){ r.country=h; return r; }
  if(h==="traders-risk"){ r.country="traders"; return r; }
  if(h.startsWith("search-")){ V4.q=h.slice(7).replace(/-/g," "); return r; }
  let m; const [a,b]=h.split("/");
  if(a==="timeline"||a.startsWith("timeline-")){ r.page="timeline"; r.tl="usa"; let v=b!==undefined?b:a.slice(9);
    if(a==="timeline-uk"||a.startsWith("timeline-uk-")){ r.tl="uk"; v=b!==undefined?b:a.slice(12); }
    if(!v||v==="sky") return r;
    if(v==="eras") r.sec="years";
    else if((m=v.match(/^era-(\d+)$/))){ r.sec="years"; r.focus="era-"+m[1]; }
    else if((m=v.match(/^y-(\d{4})$/))){ const y=+m[1], e=TL.eras.find(e=>y>=e.a&&y<=e.b); r.sec="years"; if(e){ r.open=["era-"+e.n]; r.focus="yr-"+y; } }
    else if(["age","storms","invest","years","lives","quiz","about"].includes(v)) r.sec=v;
    return r; }
  if(a==="journey"||a.startsWith("journey-")){ r.page="journey"; let v=b!==undefined?b:a.slice(8);
    if(["numbers","story","falls","score","years","method"].includes(v)) r.sec="me"; else if(v==="lessons") r.sec="lessons"; else if(v==="rules") r.sec="rules";
    else if((m=v.match(/^l-(.+)$/))){ r.sec="lessons"; r.focus="jl-"+m[1]; } else if(v) r.sec=v;
    return r; }
  let pack="buffett", v=h;
  if(b!==undefined && INV.includes(a)){ pack=a; v=b; }
  else if(INV.includes(h)){ pack=h; v=""; }
  else { const pk=INV.find(x=>h.startsWith(x+"-")); if(pk){ pack=pk; v=h.slice(pk.length+1); } }
  if(/^s-[a-z]/.test(v)) v=v.slice(2);
  r.page="inv"; r.pack=pack; mapInv(r,v);
  if(pack==="buffett" && v && !r.sec && !["start","home","notes","rules"].includes(v)) return {page:"home",pack:null,sec:null,focus:null};
  return r; }

window.__T0 = window.__T0 || document.title;
function pageKey(r){ return r.page+(r.pack?":"+r.pack:"")+(r.country?":"+r.country:"")+(r.tl?":"+r.tl:""); }
function buildPage(r){ const app=document.getElementById("app");
  tlStop(); TLS.pop=null; tlPopShow(); if(LT.drillT){ clearInterval(LT.drillT); LT.drillT=null; }
  if(r.page==="timeline"){ tlUse(r.tl||"usa"); document.documentElement.dataset.pack="timeline"; } else document.documentElement.dataset.pack=r.pack||"home";
  V4.secs=[]; let html; V4.view=r.country?"list":"rooms"; if(r.country) V4.country=r.country;
  if(r.page==="inv") html=invPage(r.pack); else if(r.page==="timeline") html=tlPage(); else if(r.page==="journey") html=journeyPage(); else if(r.page==="about") html=aboutPage(); else if(r.page==="privacy"||r.page==="terms") html=legalPage(r.page); else html=homeHTML();
  app.innerHTML=html; V4.page=pageKey(r);
  const keepT = window.__T0 && ((window.__PID && r.page==="inv" && r.pack===window.__PID) || (!window.__PID && r.page==="home" && window.__MULTI));
  document.title = keepT ? window.__T0 : r.page==="home" ? "The Alien's Guide to Earth" : (r.page==="inv" ? PACKS[r.pack].name : r.page==="timeline" ? (TL.labels.country==="uk"?"The UK Timeline":"The Timeline") : r.page==="journey" ? "The builder's record" : r.page==="privacy" ? "Privacy" : r.page==="terms" ? "Terms of use" : "About") + " · The Alien's Guide to Earth";
  if(r.page==="timeline"){ tlSkyUpdate(); tlAgeUpdate(); } labelSvgs(app); }
function openEl(id){ const d=document.getElementById(id); if(!d) return null; V4.open.add(id); if(d.tagName==="DETAILS" && !d.open){ fillLazy(d); d.open=true; }
  let p=d.parentElement; while(p){ if(p.tagName==="DETAILS" && !p.open){ V4.open.add(p.id); p.open=true; } p=p.parentElement; } return d; }
function scrollToEl(el, smooth){ if(!el) return; el.scrollIntoView({block:"start", behavior:(smooth&&!REDUCED&&!window.V4_NOANIM)?"smooth":"auto"}); }
const REDUCED = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
const isDark = () => document.documentElement.dataset.pack==="timeline" || (window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
function setThemeColor(){ const m=document.querySelector('meta[name="theme-color"]'); if(m) m.setAttribute("content", getComputedStyle(document.body).backgroundColor); }
/* a page change fades out and the new page fades and rises in; dark-to-light goes through a soft dusk instead of a flash */
function transition(fn, toNight){
  if(REDUCED || window.V4_NOANIM || !V4.page){ fn(); return; }
  if(document.startViewTransition){ let done=false; const run=()=>{ if(done) return; done=true; fn(); };
    try{ const vt=document.startViewTransition(run); setTimeout(()=>{ if(!done){ try{ vt.skipTransition(); }catch(e){} run(); } }, 700); }catch(e){ run(); } return; }
  const c=document.getElementById("curtain"); if(!c){ fn(); return; }
  c.style.background = getComputedStyle(document.body).backgroundColor || "#fff";
  c.classList.add("on"); setTimeout(()=>{ fn(); requestAnimationFrame(()=>c.classList.remove("on")); }, 220); }
function navigate(r){ const changed = pageKey(r)!==V4.page;
  if(changed){ transition(()=>{ V4.open=new Set(); (r.open||[]).forEach(id=>V4.open.add(id)); if(r.focus) V4.open.add(r.focus); const was=hsGet(), vis=r.page==="inv"&&VIS(r.pack); if(vis){ if(Array.isArray(was.vo)) was.vo.forEach(id=>V4.open.add(id)); if(was.vd===0||was.vd===1) visPut(r.pack,was.vd); }
      buildPage(r); if(vis) visitStart(); setThemeColor();
      const el = r.focus ? openEl(r.focus) : r.sec ? secEl(r.sec) : r.at ? openEl(r.at) : null;
      const sy=hsGet().y; V4.landT=typeof sy==="number"||el?Date.now():0; if(typeof sy==="number") restoreY(sy); else if(el) el.scrollIntoView({block:"start"}); else window.scrollTo(0,0); }, r.page==="timeline" || (V4.page||"").startsWith("timeline")); return; }
  (r.open||[]).forEach(id=>V4.open.add(id)); if(r.focus) V4.open.add(r.focus); (r.open||[]).forEach(openEl);
  const el = r.focus ? openEl(r.focus) : r.sec ? secEl(r.sec) : r.at ? openEl(r.at) : null;
  if(el) scrollToEl(el, true); else if(!r.sec) window.scrollTo({top:0, behavior:REDUCED?"auto":"smooth"}); }
/* old views call render() after a click: refresh only the live sections, keeping the scroll */
function render(){ if(!V4.page){ navigate(route()); return; }
  V4.secs.filter(s=>s.live).forEach(s=>{ const el=document.getElementById("sb-"+s.id); if(el){ el.innerHTML=s.html(); labelSvgs(el); } }); visitSync(); }
/* heavy panels are filled the first time they open */
function fillLazy(d){ const b=d.querySelector(":scope > .accb"); if(!b || b.childElementCount) return;
  let m; if((m=d.id.match(/^yr-(\d{4})$/))) b.innerHTML=tlYearBody(+m[1]);
  else if(d.id==="lives-chart") b.innerHTML=`<figure class="tl-lives">${tlLivesSVG()}<figcaption>${tlLegend("Shaded bands: "+esc(TL.labels.leaders))}</figcaption></figure>`; labelSvgs(b); }

/* ---------- events ---------- */
document.addEventListener("toggle", e=>{ const d=e.target; if(!d || d.tagName!=="DETAILS" || !d.id) return; if(d.open){ V4.open.add(d.id); fillLazy(d); } else V4.open.delete(d.id); }, true);
function closeMenu(){ const m=document.getElementById("cMenu"), b=document.getElementById("cBtn"); if(m){ m.hidden=true; } if(b) b.setAttribute("aria-expanded","false"); }
document.addEventListener("click", e=>{
  const sm=e.target.closest("details.acc>summary"); if(sm && !REDUCED){ const d=sm.parentElement; if(!d.open){ d.classList.add("opening"); setTimeout(()=>d.classList.remove("opening"),400); } }
  const bwb=e.target.closest("[data-bw]"); if(bwb){ const p=P(), B=p&&(p.sp||[]).find(x=>x.k==="bwday"); if(B){ V4.tr.bw=Math.max(0,Math.min(B.steps.length-1,(V4.tr.bw||0)+Number(bwb.dataset.bw))); const box=document.getElementById("bwBox"); if(box){ box.innerHTML=bwInner(B); labelSvgs&&labelSvgs(box); const f=box.querySelector("[data-bw='"+bwb.dataset.bw+"']"); if(f&&!f.disabled) f.focus(); } } return; }
  const turb=e.target.closest("[data-tur]"); if(turb){ turStep(+turb.dataset.tur); const box=document.getElementById("turBox"), sl=document.getElementById("tur-day"), l=document.getElementById("turv"); if(sl) sl.value=V4.tr.tur.d; if(l) l.textContent=turLabel(); if(box){ box.innerHTML=turInner(); labelSvgs&&labelSvgs(box); } return; }
  const ldf=e.target.closest("[data-ldflip]"); if(ldf){ const p=P(), B=p&&(p.sp||[]).find(x=>x.k==="flip"); if(B){ const i=+ldf.dataset.ldflip, FS=(V4.ld.flipS=V4.ld.flipS||{}), st=FS[B.id||"_"]||(FS[B.id||"_"]={}); st[i]=!st[i]; const box=document.getElementById("ldFlipBox"); if(box) box.innerHTML=flipInner(B); const nb=box&&box.querySelector(`[data-ldflip="${i}"]`); if(nb) nb.focus({preventScroll:true}); } return; }
  const ldk=e.target.closest("[data-ldfork]"); if(ldk){ const p=P(), B=p&&(p.sp||[]).find(x=>x.k==="fork"); if(B){ V4.ld.fork=+ldk.dataset.ldfork; const box=document.getElementById("ldForkBox"); if(box) box.innerHTML=forkInner(B); } return; }
  const ldd=e.target.closest("[data-lddoor]"); if(ldd){ const p=P(), B=p&&(p.sp||[]).find(x=>x.k==="door"); if(B) V4.ld.doorS[B.id]=ldd.dataset.lddoor==="1"; const box=document.getElementById("ldDoorBox"); if(B&&box) box.innerHTML=doorInner(B); return; }
  const ldg=e.target.closest("[data-ldgrid]"); if(ldg){ const p=P(), B=p&&(p.sp||[]).find(x=>x.k==="grid"); V4.ld.grid=ldg.dataset.ldgrid==="1"; const box=document.getElementById("ldGridBox"); if(B&&box) box.innerHTML=ldGridInner(B); return; }
  const lds=e.target.closest("[data-ldstep]"); if(lds){ const [pid,k]=lds.dataset.ldstep.split(":"), p=P(), B=p&&(p.sp||[]).find(x=>x.k==="story"); if(B){ V4.ld.story[pid]=Math.max(0,Math.min(B.steps.length-1,+k)); const box=document.getElementById("ldStoryBox"); if(box) box.innerHTML=ldStoryInner(p,B); } return; }
  const kct=e.target.closest("[data-kct]"); if(kct){ const [id,j]=kct.dataset.kct.split(":"); V4.kc.tab[id]=+j; kcRedraw(id); return; }
  const ldb=e.target.closest("[data-ldbar]"); if(ldb){ const p=P(); if(p&&p.rec&&p.rec.kind==="company"){ const i=+ldb.dataset.ldbar.split("|").pop(); V4.ld.bar[p.rec.label]=V4.ld.bar[p.rec.label]===i?null:i; const f=document.getElementById("ldFig"); if(f){ const fc=f.querySelector("figcaption"); f.innerHTML=ldCompanySVG(p.rec)+(fc?fc.outerHTML:""); } const o=document.getElementById("ldOut"); if(o) o.innerHTML=ldBarOut(p.rec); } return; }
  const pyb=e.target.closest("[data-pyr],[data-pyrpath]"); if(pyb){ const st=V4.tr.pyr; if(pyb.dataset.pyrpath){ st.path=pyb.dataset.pyrpath; st.i=0; } else { st.i=Math.max(0,Math.min(5,st.i+Number(pyb.dataset.pyr))); } const box=document.getElementById("pyrBox"); if(box){ box.innerHTML=pyrInner(); labelSvgs&&labelSvgs(box); } return; }
  const tt=e.target.closest("[data-trtab]"); if(tt){ V4.tr.tab=tt.dataset.trtab; const p=P(); if(p&&p.rec){ const f=document.getElementById("trEq"); if(f) f.innerHTML=trEquitySVG(p.rec); document.querySelectorAll("[data-trtab]").forEach(b=>{ const on=b.dataset.trtab===V4.tr.tab; b.classList.toggle("on",on); b.setAttribute("aria-selected",String(on)); }); } return; }
  const cb=e.target.closest("#cBtn"); if(cb){ const m=document.getElementById("cMenu"); m.hidden=!m.hidden; cb.setAttribute("aria-expanded", String(!m.hidden)); return; }
  const g=e.target.closest("[data-go]"); if(g){ e.preventDefault(); closeMenu(); const el = g.dataset.open ? openEl(g.dataset.open) : secEl(g.dataset.go); scrollToEl(el, true); return; }
  const cc=e.target.closest("[data-country]"); if(cc){ e.preventDefault(); const c=cc.dataset.country, was=V4.view; closeMenu();
    if(was==="list"){ const y=scrollY; V4.country=c; try{ history.replaceState(history.state,"","#"+c); }catch(_){} buildPage(route("#"+c)); scrollTo(0,cc.closest(".sect")?0:y); return; }
    hsSet({y:scrollY}); try{ history.pushState({v4:1},"","#"+c); }catch(_){} V4.q=""; buildPage(route("#"+c)); setThemeColor(); scrollTo(0,0); return; }
  const qb=e.target.closest("[data-q]"); if(qb){ const i=document.getElementById("q"); if(i){ i.value=qb.dataset.q; V4.q=i.value; document.getElementById("qres").innerHTML=searchHTML(V4.q); hsSet({q:V4.q}); } return; }
  if(!e.target.closest("#cMenu")) closeMenu();
  const a=e.target.closest('a[href^="#"]'); if(a && !e.defaultPrevented){ const h=a.getAttribute("href"); if(h===location.hash || (h==="#" && !location.hash)){ e.preventDefault(); navigate(route(h)); }
    /* a sign of the stadium: glide down to its section instead of the browser's jump, with a step in the history for Back */
    else if(a.classList.contains("sgn")&&!(e.metaKey||e.ctrlKey||e.shiftKey)){ e.preventDefault(); hsSet({y:scrollY}); try{ history.pushState({v4:1},"",h); }catch(_){} trackDepth(); navigate(route(h)); } }
  /* the builder's record */
  const t=e.target.closest("button"); if(!t) return;
  if(t.dataset.jk){ JF.kind=t.dataset.jk; render(); return; }
  /* Bolton's checklist */
  if(t.dataset.bt){ const k=+t.dataset.bt; V4.bt.has(k)?V4.bt.delete(k):V4.bt.add(k); render(); return; }
  if(t.dataset.btclear){ V4.bt.clear(); render(); return; }
  /* China checklists */
  if(t.dataset.ck){ const [pid,i]=t.dataset.ck.split(":"), S=V4.ck[pid]||(V4.ck[pid]=new Set()), k=+i; S.has(k)?S.delete(k):S.add(k); render(); return; }
  if(t.dataset.ckclear){ (V4.ck[t.dataset.ckclear]||new Set()).clear(); render(); return; }
  /* Graham's tests, Templeton's moods */
  if(t.dataset.gt){ const [pid,i]=t.dataset.gt.split(":"), S=gtS(pid), k=+i; S.t.has(k)?S.t.delete(k):S.t.add(k); render(); return; }
  if(t.dataset.gtclear){ const S=gtS(t.dataset.gtclear); S.t.clear(); S.v={}; render(); return; }
  if(t.dataset.pr){ const [pid,i,sd]=t.dataset.pr.split(":"), S=prState(pid); if(S[+i]===+sd) delete S[+i]; else S[+i]=+sd; render(); return; }
  if(t.dataset.prclear){ V4.pr[t.dataset.prclear]={}; render(); return; }
  if(t.dataset.stg){ const [pid,i]=t.dataset.stg.split(":"); V4.stg=V4.stg||{}; V4.stg[pid]=+i; render(); return; }
  /* India: bias quiz and flywheel */
  if(t.dataset.rv){ const [pid,i,j]=t.dataset.rv.split(":"), S=rvS(pid); if(S[+i]===undefined){ S[+i]=+j; (V4.rvLast=V4.rvLast||{})[pid]=+i; } render(); return; }
  if(t.dataset.rvclear){ V4.rv[t.dataset.rvclear]={}; if(V4.rvLast) delete V4.rvLast[t.dataset.rvclear]; render(); return; }
  if(t.dataset.cy){ const [pid,i]=t.dataset.cy.split(":"); V4.cy=V4.cy||{}; V4.cy[pid]=+i; render(); return; }
  /* Lynch's tools */
  if(t.dataset.lk){ const S_=LT.sorter; if(S_.pick===null){ S_.pick=t.dataset.lk; S_.n++; if(S_.pick===PACKS.lynch.scenarios[S_.order[S_.i]].ans) S_.right++; } render(); return; }
  if(t.dataset.ls){ const S_=LT.sorter; if(t.dataset.ls==="next"){ S_.i++; S_.pick=null; } else { S_.i=0; S_.pick=null; S_.right=0; S_.n=0; S_.order=null; } render(); return; }
  if(t.dataset.lt){ const k=+t.dataset.lt, Z=LT.perfect.t; Z.has(k)?Z.delete(k):Z.add(k); render(); return; }
  if(t.dataset.la){ const k=+t.dataset.la, Z=LT.perfect.a; Z.has(k)?Z.delete(k):Z.add(k); render(); return; }
  if(t.dataset.lclear){ LT.perfect.t.clear(); LT.perfect.a.clear(); render(); return; }
  if(t.dataset.lp){ const k=t.dataset.lp; LT.peg[k]=Math.max(0, Math.round((LT.peg[k]+(+t.dataset.d))*10)/10); const el=document.getElementById("peg-"+k); if(el) el.value=LT.peg[k]; const o=document.getElementById("pegOut"); if(o) o.innerHTML=pegOut(); return; }
  if(t.dataset.lb){ const k=t.dataset.lb, T_=LT.tenbag; T_[k]=Math.max(0, T_[k]+(+t.dataset.d)); const tot=T_.ten+T_.dbl+T_.zero; if(tot>10) T_[k]-=tot-10; render(); return; }
  if(t.dataset.lc){ LT.cocktail=+t.dataset.lc; render(); return; }
  if(t.dataset.lq){ const Q=LT.silly, a2=t.dataset.lq; if(a2==="silly"||a2==="sense"){ if(Q.pick===null){ Q.pick=a2; Q.n++; if((a2==="sense")===PACKS.lynch.silly[Q.order[Q.i]].ok) Q.right++; } } else if(a2==="next"){ Q.i++; Q.pick=null; } else { Q.i=0; Q.pick=null; Q.right=0; Q.n=0; Q.order=null; } render(); return; }
  if(t.dataset.ld){ const a2=t.dataset.ld; if(a2==="start"){ if(LT.drillLeft===0) LT.drillLeft=120; if(!LT.drillT) LT.drillT=setInterval(drillTick,1000); } else if(a2==="stop"){ clearInterval(LT.drillT); LT.drillT=null; } else { clearInterval(LT.drillT); LT.drillT=null; LT.drillLeft=120; } render(); return; }
});
document.addEventListener("input", e=>{ const t=e.target;
  if(t.id==="q"){ V4.q=t.value; document.getElementById("qres").innerHTML=searchHTML(V4.q); clearTimeout(V4.qT); V4.qT=setTimeout(()=>hsSet({q:V4.q}),400); return; }
  if(t.id && t.id.startsWith("qc-")){ const k=t.id.slice(3), r=(PACKS.smith.quality.rows.find(x=>x[1]===k)); V4.qc[k]=t.value; const o=document.getElementById("qco-"+k); if(o&&r) o.innerHTML=qcMark(r,t.value); return; }
  if(t.id && t.id.startsWith("gt-")){ const m=t.id.match(/^gt-(\w+)-(\d+)$/); if(m){ gtS(m[1]).v[+m[2]]=t.value; gtRefresh(m[1]); } return; }
  if(t.id==="trScrub"){ V4.tr.i=+t.value; const p=P(); if(p&&p.rec){ const f=document.getElementById("trEq"); if(f) f.innerHTML=trEquitySVG(p.rec); const o=document.getElementById("trRead"); if(o) o.innerHTML=trReadout(p.rec); } return; }
  if(t.id==="ema-f"||t.id==="ema-s"){ const st=V4.tr.ema; st[t.id.slice(4)]=+t.value; if(st.s<=st.f+1){ st.s=st.f+2; const o=document.getElementById("ema-s"); if(o) o.value=st.s; } ["f","s"].forEach(k=>{ const l=document.getElementById("emav-"+k); if(l) l.textContent=st[k]; }); const box=document.getElementById("emaBox"); if(box){ box.innerHTML=seEmaInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="bet-r"){ V4.tr.bet.r=+t.value; const l=document.getElementById("betv"); if(l) l.textContent=t.value+"%"; const box=document.getElementById("betBox"); if(box){ box.innerHTML=seBetInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="cg-i"){ V4.tr.cg.i=+t.value; const p=P(), box=document.getElementById("cgBox"), l=document.getElementById("cgv"); if(p&&l) l.textContent=seCgLabel(p); if(p&&box){ box.innerHTML=seCgInner(p); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="fit-k"){ V4.tr.fit.k=+t.value; const l=document.getElementById("fitv"); if(l) l.textContent=t.value; const box=document.getElementById("fitBox"); if(box){ box.innerHTML=seFitInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="cor-n"||t.id==="cor-r"){ const k=t.id.slice(4); V4.tr.cor[k]=+t.value; const l=document.getElementById("corv-"+k); if(l) l.textContent=k==="n"?t.value:corLabel(+t.value); const box=document.getElementById("corBox"); if(box){ box.innerHTML=corInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id&&t.id.startsWith("cfm-")){ V4.tr.cfm[t.id.slice(4)]=t.checked?1:0; const box=document.getElementById("cfmBox"); if(box) box.innerHTML=cfmInner(); return; }
  if(t.id==="pc-p"){ V4.ld.price=+t.value; const l=document.getElementById("pcv"); if(l) l.textContent="$"+(+t.value).toFixed(2); const box=document.getElementById("pcBox"); if(box){ box.innerHTML=pcInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="eq-a"||t.id==="eq-e"||t.id==="eq-b"){ const k=t.id.slice(3); V4.ld.eq[k]=+t.value; const l=document.getElementById("eqv-"+k); if(l) l.textContent=(k==="a"&&+t.value>0?"+":"")+t.value; const box=document.getElementById("eqBox"); if(box){ box.innerHTML=eqInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="pl-y"){ V4.ld.pl=+t.value; const l=document.getElementById("plv"); if(l) l.textContent=t.value; const box=document.getElementById("plBox"); if(box){ box.innerHTML=planInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="jk-y"){ V4.ld.jk=+t.value; const l=document.getElementById("jkv"); if(l) l.textContent=t.value+" year"+(+t.value>1?"s":""); const box=document.getElementById("jkBox"); if(box){ box.innerHTML=jkInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="soup-day"){ V4.tr.soup.d=+t.value; const l=document.getElementById("soupv"); if(l) l.textContent=(+t.value+1); const box=document.getElementById("soupBox"); if(box){ box.innerHTML=soupInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="kel-p"||t.id==="kel-f"){ V4.tr.kel[t.id.slice(4)]=+t.value; const l=document.getElementById("kelv-"+t.id.slice(4)); if(l) l.textContent=t.value+"%"; const box=document.getElementById("kelBox"); if(box){ box.innerHTML=kelInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="hdg-h"){ V4.tr.hdg.h=+t.value; const l=document.getElementById("hdgv"); if(l) l.textContent=(+t.value).toFixed(2); const box=document.getElementById("hdgBox"); if(box){ box.innerHTML=hdgInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id==="tur-day"){ V4.tr.tur.d=+t.value; const l=document.getElementById("turv"); if(l) l.textContent=turLabel(); const box=document.getElementById("turBox"); if(box){ box.innerHTML=turInner(); labelSvgs&&labelSvgs(box); } return; }
  if(t.id && t.id.startsWith("tt-")){ V4.tr.tt[t.id.slice(3)]=t.value; const o=document.getElementById("ttOut"); if(o) o.innerHTML=ttOut(); return; }
  if(t.id && t.id.startsWith("uc-")){ V4.tr.uc[t.id.slice(3)]=t.value; const o=document.getElementById("ucOut"); if(o) o.innerHTML=ucOut(); return; }
  if(t.id && t.id.startsWith("cup-")){ const k=t.id.slice(4); V4.tr.cup[k]=t.value; const v=document.getElementById("cupv-"+k); if(v) v.textContent=t.value+"%"; const o=document.getElementById("cupOut"); if(o){ o.innerHTML=cupOut(); labelSvgs&&labelSvgs(o); } return; }
  if(t.id && t.id.startsWith("rr-")){ V4.tr.rr[t.id.slice(3)]=t.value; const o=document.getElementById("rrOut"); if(o) o.innerHTML=rrOut(); return; }
  if(t.id && t.id.startsWith("snow-")){ V4.snow=V4.snow||{}; V4.snow[t.id.slice(5)]=t.value; const o=document.getElementById("snowOut"); if(o) o.innerHTML=snowOut(); return; }
  if(t.id && t.id.startsWith("fee-")){ V4.fee=V4.fee||{}; V4.fee[t.id.slice(4)]=t.value; const o=document.getElementById("feeOut"); if(o) o.innerHTML=feeOut(); return; }
  if(t.id && t.id.startsWith("val-")){ V4.val=V4.val||{}; V4.val[t.id.slice(4)]=t.value; const o=document.getElementById("valOut"); if(o) o.innerHTML=valOut(); return; }
  if(t.id && t.id.startsWith("gn-")){ V4.gn=V4.gn||{}; V4.gn[t.id.slice(3)]=t.value; const o=document.getElementById("gnOut"); if(o) o.innerHTML=gnOut(); return; }
  if(t.id && t.id.startsWith("peg-")){ const k=t.id.slice(4), v=parseFloat(t.value); LT.peg[k]=isNaN(v)?0:Math.max(0,v); const o=document.getElementById("pegOut"); if(o) o.innerHTML=pegOut(); return; } });
document.addEventListener("change", e=>{ const t=e.target; if(t.id==="drillKind"){ LT.drillKind=t.value; render(); } });
document.addEventListener("keydown", e=>{ if(e.key==="Escape") closeMenu(); });
function riskJump(){ if(location.hash!=="#traders-risk") return; setTimeout(()=>{ const b=document.querySelector(".riskban"); if(b){ const hd=document.querySelector(".sect2"); scrollTo({top:Math.max(0,b.getBoundingClientRect().top+scrollY-((hd?hd.offsetHeight:60)+12)),behavior:"smooth"}); } },400); }
window.addEventListener("hashchange", ()=>{ trackDepth(); closeMenu(); navigate(route()); riskJump(); todayJump(); if(location.hash==="#search") setTimeout(()=>{ const q=document.getElementById("q"); if(q){ try{ q.focus({preventScroll:true}); }catch(_){ q.focus(); } q.scrollIntoView({block:"center"}); } },200); });
/* ---------- batch 1 (30 Nov 2026): share, motion when in view, count-up, header that tucks away ---------- */
function v4toast(m){ const t=document.getElementById("toast"); if(!t) return; t.textContent=m; t.classList.add("show"); clearTimeout(v4toast.t); v4toast.t=setTimeout(()=>t.classList.remove("show"),1900); }
function pageUrl(){ const p=(V4.page||"").startsWith("inv")&&CUR?CUR:null; if(!p&&String(V4.page).startsWith("timeline")) return `https://alienspacex.com/${typeof TL!=="undefined"&&D.timelineUK&&TL===D.timelineUK?"timeline-uk":"timeline"}.html`; return p?`https://alienspacex.com/${p}.html`:"https://alienspacex.com/"; }
function doShare(kind, el){ const p=CUR&&PACKS[CUR], url=pageUrl();
  let title=p?`${p.name}: ideas in plain words`:"The Alien's Guide to Earth", text=p?(HOOK[p.id]||""):"Great investors, space, life and money, explained in plain words.";
  if(kind==="quote"){ const bq=el.closest("blockquote"); const q=bq.querySelector("p").textContent, c=bq.querySelector("cite").textContent; text=`${q} (${p?p.name:""}${c?", "+c:""})`; }
  if(kind==="waidea"){ window.open("https://wa.me/?text="+encodeURIComponent(el.dataset.t+"\n"+el.dataset.u),"_blank","noopener"); return; }
  if(kind==="idea"){ const u=el.dataset.u, t=el.dataset.t; if(navigator.share){ navigator.share({title:t, text:t, url:u}).catch(()=>{}); return; } (navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>v4toast("Link copied")).catch(()=>{ window.prompt("Copy this link:", u); }); return; }
  /* B5: WhatsApp, with the page title (or the quote) in the message, never "check this out" */
  if(kind==="wa"||kind==="waq"){ let msg=`${document.title.replace(/\s*[|·].*$/,"")||title}: ${url}`;
    if(kind==="waq"){ const bq=el.closest("blockquote"); const q=bq.querySelector("p").textContent, c=bq.querySelector("cite").textContent; msg=`${q} (${p?p.name:""}${c?", "+c:""})\n${p?p.name+": ideas in plain words":"The Alien's Guide to Earth"}: ${url}`; }
    window.open("https://wa.me/?text="+encodeURIComponent(msg),"_blank","noopener"); return; }
  if(kind==="score"){ text=el.dataset.text||text; if(navigator.share){ navigator.share({text, url}).catch(()=>{}); return; } (navigator.clipboard?navigator.clipboard.writeText(text+" "+url):Promise.reject()).then(()=>v4toast("Copied: paste it anywhere")).catch(()=>{ window.prompt("Copy this:", text+" "+url); }); return; }
  if(navigator.share){ navigator.share({title, text, url}).catch(()=>{}); return; }
  if(kind==="quote"){ window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,"_blank","noopener"); return; }
  (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>v4toast("Link copied")).catch(()=>{ window.prompt("Copy this link:", url); }); }
document.addEventListener("click", e=>{ const t=e.target.closest("[data-trailclear]"); if(!t) return; e.preventDefault(); TRAIL.clear(); const p=t.closest(".trail"); if(p) p.remove(); v4toast("Reading trail forgotten"); });
document.addEventListener("click", e=>{ const b=e.target.closest("[data-share]"); if(!b) return; e.preventDefault(); doShare(b.dataset.share, b); });
document.addEventListener("click", e=>{ const b=e.target.closest("[data-inext]"); if(!b) return; e.preventDefault(); const c=document.getElementById(b.dataset.icur); if(c&&c.tagName==="DETAILS"){ c.open=false; V4.open.delete(c.id); } scrollToEl(openEl(b.dataset.inext), true); });
/* thin reading line on person pages: how far down the page you are */
(()=>{ let q=0; const f=()=>{ q=0; const i=document.querySelector(".rprog i"); if(!i) return; const h=document.documentElement.scrollHeight-innerHeight; i.style.transform="scaleX("+(h>0?Math.min(1,Math.max(0,scrollY/h)):0)+")"; };
  addEventListener("scroll",()=>{ if(!q){ q=1; requestAnimationFrame(f); } },{passive:true}); addEventListener("resize",f,{passive:true}); document.addEventListener("toggle",()=>requestAnimationFrame(f),true); })();
document.addEventListener("click", e=>{ const a=e.target.closest&&e.target.closest("a[href]"); if(!a||a.target==="_blank"||e.defaultPrevented&&!a.closest("#qres")) return;
  const o={y:Math.round(window.scrollY)}, q=document.getElementById("q"); if(q) o.q=q.value;
  if(a.closest("#qres")){ o.sr=V4.depth; V4.srDepth=V4.depth; try{ sessionStorage.setItem("ag_from",JSON.stringify({k:"search",q:(q&&q.value)||"",u:location.href,t:Date.now()})); }catch(_){ } }
  else if(!a.closest("#spx")){ try{ sessionStorage.removeItem("ag_from"); }catch(_){ } }
  hsSet(o); }, true);
/* the Back link goes back one step, so you land where you were */
document.addEventListener("click", e=>{ const b=e.target.closest&&e.target.closest("[data-back]"); if(!b) return; e.preventDefault(); e.stopPropagation();
  let moved=false; const pm=()=>{ moved=true; }; addEventListener("popstate",pm,{once:true}); addEventListener("pagehide",pm,{once:true}); history.back();
  setTimeout(()=>{ removeEventListener("popstate",pm); if(!moved&&document.visibilityState==="visible") location.href=b.getAttribute("href")||"./"; },700); }, true);
/* batch 2: the top-bar search icon opens the search panel over the page (on the live site); elsewhere it goes to the library search as before */
document.addEventListener("click", e=>{ const a=e.target.closest(".tsq"); if(!a||!/(^|\.)alienspacex\.com$|^localhost$|^127\./.test(location.hostname)) return; e.preventDefault(); closeMenu();
  if(window.openSearch){ window.openSearch(); return; } const sc=document.createElement("script"); sc.src="/search-panel.js"; sc.onload=()=>{ if(window.openSearch) window.openSearch(); }; sc.onerror=()=>{ location.hash="#search"; }; document.head.appendChild(sc); }, true);
const V4IO = ("IntersectionObserver" in window) ? new IntersectionObserver(es=>{ es.forEach(x=>{ if(!x.isIntersecting) return; const el=x.target; V4IO.unobserve(el);
    if(el.classList.contains("cnt")) countUp(el); else el.classList.add("inview"); }); }, {threshold:.25}) : null;
const BOTLIKE=/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent)||navigator.webdriver; /* robots and screenshot tools always see the exact final numbers */
function countUp(el){ if(el.dataset.cu) return; el.dataset.cu="1"; /* once only: a second run mid-count would freeze a wrong number */
  const t=el.textContent, nums=t.match(/\d[\d,]*(?:\.\d+)?/g);
  if(REDUCED||BOTLIKE||!nums||nums.length!==1||/→|–|−/.test(t)||/^(1[5-9]|20)\d\d$/.test(nums[0])) return;
  const i=t.indexOf(nums[0]), pre=t.slice(0,i), post=t.slice(i+nums[0].length), raw=nums[0].replace(/,/g,""), end=parseFloat(raw), dec=(raw.split(".")[1]||"").length, comma=nums[0].includes(",");
  if(!isFinite(end)||end<=1) return;
  const t0=performance.now(), D=900, fmt=v=>{ let x=v.toFixed(dec); if(comma) x=Number(x).toLocaleString("en-US",{minimumFractionDigits:dec,maximumFractionDigits:dec}); return pre+x+post; };
  (function f(n){ const k=Math.min(1,(n-t0)/D), e=1-Math.pow(1-k,3); el.textContent=k<1?fmt(end*e):t; if(k<1) requestAnimationFrame(f); })(t0); }
/* batch 2: in-text links to other people in the library, and tap-to-define for this page's own glossary words.
   First mention only, never on the person's own page, never inside links, buttons, quotes, figures or the legal text. */
const ENR={names:null,pid:null,seen:null,terms:null};
const ENR_SKIPPREV=/(?:Howard|Howie|Susan|Peter|Doris|Astrid|Katharine|Kay|Franklin|MacKenzie|Ken|Sir|Mr|Mrs|Ms|Dr)\s+$/;
function enrNames(){ if(ENR.names) return ENR.names; const L=[];
  INV.forEach(k=>{ const p=PACKS[k]; if(p&&p.name&&p.name.includes(" ")) L.push([p.name,k,0]); });
  [["Ben Graham","graham"],["Phil Fisher","fisher"],["Sir John Templeton","templeton"],["Jack Bogle","bogle"],["Charles Munger","munger"]].forEach(([n,k])=>{ if(PACKS[k]) L.push([n,k,0]); });
  ["Buffett","Munger","Graham","Keynes","Templeton","Bogle","Klarman","Schloss","Livermore","Druckenmiller","Minervini","Seykota","Eckhardt","Thorp","Kovner","Raschke","Bezos","Nadella","Chouinard","Kurien","Inamori","Kostolany","Cundill","Sawakami","Watsa"].forEach(sn=>{ const k=INV.find(k=>PACKS[k]&&PACKS[k].name&&PACKS[k].name.split(" ").pop()===sn); if(k) L.push([sn,k,1]); });
  return ENR.names=L.sort((a,b)=>b[0].length-a[0].length); }
function enrRx(list, flags){ const alt=list.map(x=>x.replace(/[.*+?^${}()|[\]\\/]/g,"\\$&")).join("|"); return new RegExp("(^|[^A-Za-zÀ-ÿ0-9])("+alt+")(?=$|[^A-Za-zÀ-ÿ0-9])", flags); }
function enrich(){ if(!(V4.page||"").startsWith("inv")||!CUR) return; const app=document.getElementById("app"); if(!app) return; const p=PACKS[CUR];
  if(ENR.pid!==CUR){ ENR.pid=CUR; ENR.seen=new Set(); const T=(p.glossary||[]).map(([t,d])=>[String(t).split(" (")[0].trim(),d,t]).filter(x=>x[0].length>=3); ENR.terms=T; }
  const N=enrNames().filter(x=>x[1]!==CUR), T=ENR.terms, rxN=N.length?enrRx(N.map(x=>x[0]),"g"):null, rxT=T.length?enrRx(T.map(x=>x[0]),"gi"):null;
  const conts=app.querySelectorAll("section.psec p:not([data-enr]), section.psec li:not([data-enr]), section.psec dd:not([data-enr])");
  conts.forEach(c=>{ c.setAttribute("data-enr","1");
    if(c.closest("#s-glossary,#s-sources,#s-test,figure,blockquote,.disc,.srcbox,.cmenu,.qres,table,.upnext,nav,.ideas-of")) return;
    const tw=document.createTreeWalker(c, NodeFilter.SHOW_TEXT, { acceptNode:n=>n.parentElement.closest("a,button,b,strong,h2,h3,h4,.gterm,cite,mark,code,.src,.ssub")?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT });
    const nodes=[]; while(tw.nextNode()) nodes.push(tw.currentNode);
    nodes.forEach(n=>{ let txt=n.nodeValue; if(!txt||txt.length<3) return; const hits=[];
      if(rxN){ rxN.lastIndex=0; let m; while((m=rxN.exec(txt))){ const name=m[2], at=m.index+m[1].length, it=N.find(x=>x[0]===name); if(!it){ continue; } const key="p:"+it[1];
        if(ENR.seen.has(key)) continue; if(it[2]&&ENR_SKIPPREV.test(txt.slice(0,at))) continue; ENR.seen.add(key); hits.push([at,name.length,"p",it[1]]); } }
      if(rxT){ rxT.lastIndex=0; let m; while((m=rxT.exec(txt))){ const w=m[2], at=m.index+m[1].length, it=T.find(x=>x[0].toLowerCase()===w.toLowerCase()); if(!it) continue; const key="t:"+it[0].toLowerCase();
        if(ENR.seen.has(key)||hits.some(h=>at<h[0]+h[1]&&h[0]<at+w.length)) continue; ENR.seen.add(key); hits.push([at,w.length,"t",it]); } }
      if(!hits.length) return; hits.sort((a,b)=>a[0]-b[0]); const frag=document.createDocumentFragment(); let pos=0;
      hits.forEach(([at,len,k,v])=>{ if(at<pos) return; frag.appendChild(document.createTextNode(txt.slice(pos,at))); const word=txt.slice(at,at+len);
        if(k==="p"){ const a=document.createElement("a"); a.href="#"+v; a.className="plink"; a.textContent=word; frag.appendChild(a); }
        else { const b=document.createElement("button"); b.type="button"; b.className="gterm"; b.textContent=word; b.dataset.def=v[1]; b.dataset.term=v[2]; b.setAttribute("aria-label",word+": tap for its meaning"); frag.appendChild(b); }
        pos=at+len; });
      frag.appendChild(document.createTextNode(txt.slice(pos))); n.parentNode.replaceChild(frag,n); }); }); }
function gpopClose(){ const g=document.getElementById("gpop"); if(g) g.remove(); }
document.addEventListener("click", e=>{ const t=e.target.closest(".gterm"); if(!t){ if(!e.target.closest("#gpop")) gpopClose(); return; }
  e.preventDefault(); gpopClose(); const g=document.createElement("div"); g.id="gpop"; g.setAttribute("role","dialog"); g.setAttribute("aria-label","Meaning of "+t.textContent);
  g.innerHTML=`<b>${esc(t.dataset.term)}</b><p>${esc(t.dataset.def)}</p><button class="golink" data-go="glossary" type="button">All words on this page ↓</button>`;
  document.body.appendChild(g); const r=t.getBoundingClientRect(), gw=Math.min(320, window.innerWidth-24); g.style.width=gw+"px";
  let left=Math.max(12, Math.min(window.innerWidth-gw-12, r.left+r.width/2-gw/2)); g.style.left=left+"px";
  const below=r.bottom+8, h=g.offsetHeight; g.style.top=((below+h<window.innerHeight-8)?below:Math.max(8,r.top-h-8))+"px"; });
window.addEventListener("scroll", ()=>{ if(document.getElementById("gpop")) gpopClose(); }, {passive:true});
/* home: the "Explore by country" globe loads only when it scrolls near the screen, and only on the live site */
function v4watch(root){ try{ enrich(); }catch(_){ } try{ dtocWatch(); }catch(_){ } try{ shReveal(); }catch(_){ } if(!V4IO) { (root||document).querySelectorAll("figure.dg, figure.trfig, .ldrec, .rec").forEach(x=>x.classList.add("inview")); return; }
  (root||document).querySelectorAll("figure.dg:not(.inview), figure.trfig:not(.inview), .cnt:not([data-cu])").forEach(x=>V4IO.observe(x)); }
const _v4mo=new MutationObserver(()=>{ clearTimeout(_v4mo.t); _v4mo.t=setTimeout(()=>v4watch(document.getElementById("app")),60); });
{ const appEl=document.getElementById("app"); if(appEl) _v4mo.observe(appEl,{childList:true,subtree:true}); setTimeout(()=>v4watch(appEl),50); }
/* the header's More menu closes when you tap anywhere else on the page (pointerdown also works for taps on plain text on iPhone) */
document.addEventListener("pointerdown",e=>{ document.querySelectorAll("nav.sect2 details.more[open]").forEach(d=>{ if(!d.contains(e.target)) d.removeAttribute("open"); }); },true);
document.addEventListener("keydown",e=>{ if(e.key==="Escape") document.querySelectorAll("nav.sect2 details.more[open]").forEach(d=>d.removeAttribute("open")); });
/* header tucks away while you read, comes back the moment you scroll up */
let _hrY=window.scrollY; window.addEventListener("scroll", ()=>{ const y=window.scrollY, h=document.querySelector(".home>nav.sect2, .topbar"), cm=document.getElementById("cMenu");
  if(cm&&!cm.hidden){ _hrY=y; return; } /* while the Contents menu is open, the bar stays put */
  if(h){ const dn=y>_hrY+4, up=y<_hrY-4, fx=h.classList.contains("fx"), sh=fx&&document.querySelector(".pgh");
  if(fx){ const land=Date.now()-(V4.landT||0)<900, low=y<=(sh?sh.offsetHeight:0)+90; /* arriving in the middle of a page, from a search result or with Back: the bar is there */
    if(land&&!low) h.classList.remove("hid"); else if(dn||low){ if(!h.classList.contains("hid")){ h.classList.add("hid"); closeMenu(); } } else if(up) h.classList.remove("hid"); if(dn&&sh){ const d=sh.querySelector("details[open]"); if(d&&y>sh.offsetHeight) d.open=false; } }
  else if(dn && y>140){ h.classList.add("hid"); const d=h.querySelector("details[open]"); if(d) d.open=false; closeMenu(); } else if(up||y<=140) h.classList.remove("hid"); } if(Math.abs(y-_hrY)>4) _hrY=y; }, {passive:true});
const topBtn=document.getElementById("toTop");
let toTopY=window.scrollY; window.addEventListener("scroll", ()=>{ const y=window.scrollY; if(topBtn){ if(y<=900) topBtn.classList.remove("show"); else if(y<toTopY-2) topBtn.classList.add("show"); else if(y>toTopY+2) topBtn.classList.remove("show"); } toTopY=y; }, {passive:true}); /* shows only while scrolling back up, so it never sits on text you are reading */
if(topBtn) topBtn.addEventListener("click", ()=>window.scrollTo({top:0, behavior:"smooth"}));
/* multi-page website: each person lives at <id>.html (window.__PID); the home page sends person links there.
   The single-file claude.ai copy sets neither flag and keeps working as one page. */
(function(){ const PID=window.__PID||null, MULTI=!!(window.__MULTI||PID); if(!MULTI) return;
  const NV=navigate; let first=true;
  const homeTok=hh=>hh===""||hh==="library"||hh==="about"||hh==="privacy"||hh==="terms"||COUNTRIES.some(c=>c.id===hh)||["start","play","learn","explore","today","traders-risk"].includes(hh)||hh.startsWith("search-")||hh.startsWith("timeline")||hh.startsWith("journey");
  const ownTok=hh=>INV.some(x=>hh===x||hh.startsWith(x+"-")||hh.startsWith(x+"/"));
  navigate=function(r){ const hh=decodeURIComponent(location.hash.replace(/^#/,""));
    if(PID){
      if(first && hh===""){ first=false; return NV(route("#"+PID)); }
      if(hh && !homeTok(hh) && !ownTok(hh)){ first=false; return NV(route("#"+PID+"-"+hh)); }
      if(r.page==="inv" && r.pack===PID){ first=false; return NV(r); }
      if(r.page==="inv"){ location.href=r.pack+".html"+location.hash; return; }
      location.href="./"+(hh?"#"+hh:""); return; }
    if(r.page==="inv"){ location.replace(r.pack+".html"+location.hash); return; }
    first=false; return NV(r); };
})();
(function(){ const PID=window.__PID||null; if(!(window.__MULTI||PID)) return; const IDS=new Set(INV);
  const fix=a=>{ const h=a.getAttribute("href"); if(!h||h[0]!=="#") return; const t=decodeURIComponent(h.slice(1));
    let pk=null; for(const x of IDS){ if(t===x||t.startsWith(x+"-")){ if(!pk||x.length>pk.length) pk=x; } }
    if(pk && pk!==PID){ const rest=t.slice(pk.length+1); a.setAttribute("href",pk+".html"+(rest?"#"+rest:"")); return; }
    if(t==="about"||t==="privacy"||t==="terms"){ a.setAttribute("href",t+".html"); return; }
    if(PID && (t===""||t==="library")) { a.setAttribute("href","./"); return; }
    if(PID && (["start","play","learn","explore","today","traders-risk"].includes(t)||t==="traders"||t==="leaders"||t==="about"||t==="journey"||t.startsWith("timeline")||COUNTRIES.some(c=>c.id===t))) a.setAttribute("href","./#"+t); };
  const run=root=>{ if(root.querySelectorAll) root.querySelectorAll('a[href^="#"]').forEach(fix); };
  run(document); try{ new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{ if(n.nodeType===1){ if(n.matches&&n.matches('a[href^="#"]')) fix(n); run(n); } }))).observe(document.body,{childList:true,subtree:true}); }catch(_){}
})();
navigate(route()); riskJump();
(function(){ const s=hsGet(); if(!s.spx||!/(^|\.)alienspacex\.com$|^localhost$|^127\./.test(location.hostname)) return;
  const o={restore:true,q:s.spq||"",y:s.spy||0}; if(window.openSearch){ window.openSearch(o); return; } const sc=document.createElement("script"); sc.src="/search-panel.js"; sc.onload=()=>{ if(window.openSearch) window.openSearch(o); }; document.head.appendChild(sc); })();
/* coming back via "‹ Library" lands at the top of the home page, with that section's tile already selected */
todayJump();
if(location.hash==="#search") setTimeout(()=>{ const q=document.getElementById("q"); if(q){ try{ q.focus({preventScroll:true}); }catch(_){ q.focus(); } q.scrollIntoView({block:"center"}); } },150);

/*SECTJS*/(function(){try{if(location.hostname!=="alienspacex.com")return;var c=navigator.connection;if(c&&(c.saveData||/2g/.test(c.effectiveType||"")))return;}catch(e){return}
var B="https://alienspacex.com",P=location.pathname,U=["/","/economics/","/space/","/evolution/"].filter(function(p){return p!==P}).map(function(p){return B+p});
function go(){try{if(HTMLScriptElement.supports&&HTMLScriptElement.supports("speculationrules")){var s=document.createElement("script");s.type="speculationrules";s.textContent=JSON.stringify({prefetch:[{source:"list",urls:U,eagerness:"eager"}],prerender:[{source:"list",urls:U,eagerness:"moderate"}]});document.head.appendChild(s);}else{U.forEach(function(u){var l=document.createElement("link");l.rel="prefetch";l.href=u;document.head.appendChild(l);});}}catch(e){}}
function later(){(window.requestIdleCallback||function(f){setTimeout(f,1200)})(go,{timeout:3000});}
if(document.readyState==="complete")later();else addEventListener("load",later);})();/*/SECTJS*/

/* search box: plain placeholder, no animation */
/* keyboard: / or Cmd/Ctrl+K focuses search; skip link focuses the page heading without changing the route */
(function(){if(window.__keyjs)return;window.__keyjs=1;document.addEventListener("keydown",function(e){var t=e.target||{},typing=t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName||"");var hit=(e.key==="/"&&!typing&&!e.metaKey&&!e.ctrlKey&&!e.altKey)||((e.metaKey||e.ctrlKey)&&!e.altKey&&(e.key==="k"||e.key==="K"));if(!hit)return;var q=document.getElementById("q");if(q&&q.offsetParent!==null){e.preventDefault();q.focus();try{q.select()}catch(x){}return}var b=document.querySelector("[data-opensearch]");if(b){e.preventDefault();b.click()}});document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a.skip");if(!a)return;e.preventDefault();var m=document.querySelector("main h1")||document.querySelector("main h2")||document.querySelector("main");if(!m)return;if(!m.hasAttribute("tabindex"))m.setAttribute("tabindex","-1");m.focus();m.scrollIntoView({block:"start"})});})();

