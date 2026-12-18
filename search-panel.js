/* Search panel: opens over any page, loads /search-index.json on first use. No cookies, no tracking. */
(function(){
if(window.openSearch) return;
var idx=null, loading=null, box=null, inp=null, res=null, last=null;
var CSS='#spx{position:fixed;inset:0;z-index:200;background:var(--spbg);color:var(--spink);display:flex;flex-direction:column;--spbg:#f7f5ef;--spink:#1f2328;--spmut:#5f6368;--sprule:#e3e5e8;--spcard:#fff;--spacc:#1f5a3d;font:16px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;animation:spin .18s ease-out}'
+'@keyframes spin{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}'
+'#spx.dk{--spbg:#0b0e16;--spink:#eef0f3;--spmut:#a3a8b0;--sprule:#262b38;--spcard:#141927;--spacc:#7fcfa6}'
+'@media (prefers-color-scheme:dark){#spx{--spbg:#121518;--spink:#eef0f3;--spmut:#a3a8b0;--sprule:#2a302c;--spcard:#1b2023;--spacc:#7fcfa6}}'
+'#spx .spt{display:flex;gap:8px;align-items:center;max-width:720px;width:100%;margin:0 auto;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;border-bottom:1px solid var(--sprule)}'
+'#spx input{flex:1;min-width:0;min-height:46px;border:1px solid var(--sprule);border-radius:999px;padding:0 18px;font:inherit;font-size:17px;background:var(--spcard);color:var(--spink);outline:none}'
+'#spx input:focus{border-color:var(--spacc)}'
+'#spx .spc{min-height:44px;padding:0 12px;border:0;background:none;color:var(--spacc);font:600 15px system-ui,sans-serif;cursor:pointer}'
+'#spx .spr{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;max-width:720px;width:100%;margin:0 auto;padding:6px 12px 40px}'
+'#spx .spn{color:var(--spmut);font-size:.88rem;margin:10px 4px}'
+'#spx ul{list-style:none;margin:0;padding:0}#spx li a{display:block;padding:11px 8px;border-bottom:1px solid var(--sprule);text-decoration:none;color:var(--spink)}'
+'#spx li a:active,#spx li a:focus{background:var(--spcard);outline:none}'
+'#spx .spk{display:inline-block;font:700 .66rem/1 system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:var(--spacc);margin-right:6px;vertical-align:2px}'
+'#spx b{font-weight:650}#spx .spx2{display:block;font-size:.86rem;color:var(--spmut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
+'#spx mark{background:rgba(255,216,77,.55);color:inherit;border-radius:3px;padding:0 1px}'
+'#spx .spq{display:flex;flex-wrap:wrap;gap:8px;margin:12px 4px}#spx .spq button{min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--sprule);background:var(--spcard);color:var(--spink);font:600 .9rem system-ui,sans-serif;cursor:pointer}'
+'@media (prefers-reduced-motion:reduce){#spx{animation:none}}';
var TRY=["Buffett","margin of safety","moat","Munger vs Buffett","inflation","Big Bang","trend following","Honda"];
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function load(){ return loading||(loading=fetch("/search-index.json").then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(j){idx=j;return j;})); }
function rank(r,has){ var k=r[0]; return (k==="Person"&&has(r[1]))?0:(k==="Comparison"&&has(r[1]))?1:((k==="Page"||k==="Chapter")&&has(r[1]))?2:has(r[1])?3:4; }
function show(q){ q=(q||"").trim().toLowerCase(); last=q;
  if(q.length<2){ res.innerHTML='<p class="spn">Search every person, idea, word, comparison, book summary and chapter.</p><div class="spq">'+TRY.map(function(t){return '<button type="button" data-spq="'+esc(t)+'">'+esc(t)+'</button>';}).join("")+'</div>'; return; }
  if(!idx){ res.innerHTML='<p class="spn">Loading…</p>'; load().then(function(){ if(last===q) show(q); }).catch(function(){ res.innerHTML='<p class="spn">Search could not load. <a href="/#search">Open the library search</a>.</p>'; }); return; }
  var NZ=function(s){ return String(s).toLowerCase().replace(/[-\u2010\u2013'\u2019]/g,""); }, W=q.split(/\s+/).filter(Boolean), NW=W.map(NZ), has=function(s){ s=NZ(s); return NW.every(function(w){return s.indexOf(w)>=0;}); };
  var hits=[]; for(var i=0;i<idx.length;i++){ var r=idx[i]; if(has(r[1]+" "+r[2])) hits.push([rank(r,has),i,r]); }
  hits.sort(function(a,b){return a[0]-b[0]||a[1]-b[1];});
  var mark=function(s){ var o=esc(s); W.forEach(function(w){ if(w.length>2&&!/^(the|and|for|with|from)$/.test(w)) o=o.replace(new RegExp("("+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")","ig"),"<mark>$1</mark>"); }); return o; };
  if(!hits.length){ res.innerHTML='<p class="spn">Nothing found for “'+esc(q)+'”. Try a simpler word.</p><div class="spq">'+TRY.slice(0,5).map(function(t){return '<button type="button" data-spq="'+esc(t)+'">'+esc(t)+'</button>';}).join("")+'</div>'; return; }
  res.innerHTML='<p class="spn">'+hits.length+' result'+(hits.length>1?'s':'')+(hits.length>40?', showing the first 40':'')+'</p><ul>'+hits.slice(0,40).map(function(h){ var r=h[2]; return '<li><a href="'+esc(r[3])+'"><span class="spk">'+esc(r[0])+'</span><b>'+mark(r[1])+'</b><span class="spx2">'+mark(r[2])+'</span></a></li>'; }).join("")+'</ul>';
}
/* Dec 2026: the panel is its own step in history. Back closes it; going back from a result opens it again with the same search and scroll. */
function hs(){ try{ return history.state||{}; }catch(_){ return {}; } }
function hset(o){ try{ history.replaceState(Object.assign({},hs(),o),""); }catch(_){ } }
var qT=0;
function close(fromPop){ if(!box) return; if(!fromPop&&hs().spx){ try{ history.back(); return; }catch(_){ } } box.remove(); box=null; document.documentElement.style.overflow=""; document.removeEventListener("keydown",key); }
addEventListener("popstate",function(){ var st=hs(); if(box&&!st.spx) close(true); else if(!box&&st.spx) window.openSearch({restore:true,q:st.spq||"",y:st.spy||0}); });
function key(e){ if(e.key==="Escape") close(); }
window.openSearch=function(o){ o=o||{};
  if(box){ inp.focus(); return; }
  if(!document.getElementById("spxcss")){ var st=document.createElement("style"); st.id="spxcss"; st.textContent=CSS; document.head.appendChild(st); }
  box=document.createElement("div"); box.id="spx"; box.setAttribute("role","dialog"); box.setAttribute("aria-modal","true"); box.setAttribute("aria-label","Search the library");
  if(document.querySelector("nav.sect2.dk")) box.className="dk";
  box.innerHTML='<div class="spt"><input type="search" autocomplete="off" enterkeyhint="search" placeholder="Search people, ideas, words…" aria-label="Search the library"><button type="button" class="spc">Close</button></div><div class="spr" aria-live="polite"></div>';
  document.body.appendChild(box); inp=box.querySelector("input"); res=box.querySelector(".spr");
  document.documentElement.style.overflow="hidden";
  if(!o.restore){ try{ history.pushState(Object.assign({},hs(),{spx:1,spq:"",spy:0}),""); }catch(_){ } }
  inp.addEventListener("input",function(){ show(inp.value); clearTimeout(qT); qT=setTimeout(function(){ hset({spq:inp.value}); },400); });
  box.querySelector(".spc").addEventListener("click",function(){ close(); });
  box.addEventListener("click",function(e){ var b=e.target.closest("[data-spq]"); if(b){ inp.value=b.getAttribute("data-spq"); show(inp.value); hset({spq:inp.value}); inp.focus(); return; }
    var a=e.target.closest("a"); if(a){ hset({spx:1,spq:inp.value,spy:res.scrollTop}); try{ sessionStorage.setItem("ag_from",JSON.stringify({k:"search",q:inp.value,u:location.href,t:Date.now()})); }catch(_){ }
      var h=a.getAttribute("href")||""; if(h.split("#")[0]===location.pathname||h.charAt(0)==="#"){ close(true); } } });
  document.addEventListener("keydown",key);
  inp.value=o.q||""; show(inp.value);
  load().then(function(){ if(o.restore&&o.q){ show(inp.value); if(o.y) requestAnimationFrame(function(){ res.scrollTop=o.y; }); } }).catch(function(){});
  if(!o.restore) setTimeout(function(){ try{ inp.focus({preventScroll:true}); }catch(_){ inp.focus(); } },30);
};
})();
