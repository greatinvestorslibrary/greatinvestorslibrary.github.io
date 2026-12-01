/* The Alien's Guide to Earth: "Explore by country" globe.
   Hand-drawn orthographic projection in SVG (no libraries). Outlines: Natural Earth 1:110m, public domain.
   AGGlobe.mount(el, {data: url, link: id => href}) */
(function(){
if(window.AGGlobe) return;
var NS="http://www.w3.org/2000/svg", D2R=Math.PI/180, S=400, R=182, CX=200, CY=200;
var RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function el(tag,attrs){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);return e;}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");localStorage.setItem(k,JSON.stringify(v));}catch(_){return null;}}
var CSS='.gl{--gl-acc:#2e6b4f;--gl-land:#dfe4dc;--gl-has:#9fd4b4;--gl-hasS:#2e6b4f;--gl-o1:#f4f9ff;--gl-o2:#cfe1f3;--gl-card:#fff;--gl-ink:#1f2328;--gl-mut:#5f6368;--gl-rule:#e3e5e8;text-align:left}'
+'@media (prefers-color-scheme:dark){.gl{--gl-acc:#7fcfa6;--gl-land:#2b3431;--gl-has:#2f7a52;--gl-hasS:#9fe0bd;--gl-o1:#13223a;--gl-o2:#0a1322;--gl-card:#1b2023;--gl-ink:#eef0f3;--gl-mut:#a3a8b0;--gl-rule:#2a302c}}'
+'.gl-stage{position:relative;max-width:360px;margin:0 auto;aspect-ratio:1/1}.gl-wait,.gl-fail{text-align:center;color:var(--gl-mut,#5f6368);padding:40px 0}'
+'.gl-svg{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}'
+'.gl-svg:active{cursor:grabbing}.gl-o1{stop-color:var(--gl-o1)}.gl-o2{stop-color:var(--gl-o2)}'
+'.gl-atmo{fill:none;stroke:var(--gl-has);stroke-opacity:.35;stroke-width:6;filter:blur(3px)}'
+'.gl-grat{fill:none;stroke:var(--gl-mut);stroke-opacity:.16;stroke-width:.6}'
+'.gl-land path{fill:var(--gl-land);stroke:var(--gl-card);stroke-width:.5;transition:opacity .35s,fill .35s}'
+'.gl-land path.has{fill:var(--gl-has);stroke:var(--gl-hasS);stroke-width:.6;cursor:pointer}.gl-land path.born{fill:var(--gl-land);stroke:var(--gl-hasS);stroke-dasharray:2 2;cursor:pointer}'
+'.gl-svg.focus .gl-land path:not(.sel){opacity:.45}.gl-land path.sel{fill:var(--gl-acc)}'
+'.gl-lift{fill:var(--gl-acc);stroke:#fff;stroke-width:1;transform:scale(1);transition:transform .5s cubic-bezier(.2,1.5,.4,1);pointer-events:none}.gl-lift.up{transform:scale(1.14)}'
+'.gl-pin circle{fill:#f2c94c;stroke:#fff;stroke-width:2}.gl-pin text{font:700 11px system-ui,sans-serif;fill:#1f2328;text-anchor:middle;pointer-events:none}.gl-pin{cursor:pointer}.gl-pin.on circle{fill:#fff;stroke:var(--gl-acc)}.gl-pin.bp circle{fill:none;stroke:#e0b100;stroke-width:2;stroke-dasharray:2 2}'
+'.gl-hint{text-align:center;font-size:.86rem;color:var(--gl-mut);margin:6px 0 10px;min-height:1.3em}'
+'.gl-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.gl-chips::-webkit-scrollbar{display:none}'
+'.gl-chips button,.gl-f button{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 13px;border-radius:999px;border:1px solid var(--gl-rule);background:var(--gl-card);color:var(--gl-ink);font:600 .88rem system-ui,sans-serif;cursor:pointer;white-space:nowrap}'
+'.gl-chips button b,.gl-f button b{font-weight:700;color:var(--gl-acc)}.gl-chips button[aria-pressed=true],.gl-f button[aria-pressed=true]{background:var(--gl-acc);border-color:var(--gl-acc);color:#fff}.gl-chips button[aria-pressed=true] b,.gl-f button[aria-pressed=true] b{color:#fff}'
+'@media (prefers-color-scheme:dark){.gl-chips button[aria-pressed=true],.gl-f button[aria-pressed=true]{color:#0f1512}.gl-chips button[aria-pressed=true] b,.gl-f button[aria-pressed=true] b{color:#0f1512}}'
+'.gl-prog{text-align:center;font-size:.8rem;color:var(--gl-mut);margin:4px 0 0}'
+'.gl-panel{display:grid;grid-template-rows:0fr;transition:grid-template-rows .42s cubic-bezier(.2,.7,.2,1)}.gl-panel.open{grid-template-rows:1fr}.gl-pw{min-height:0}'
+'.gl-panel>div{overflow:hidden;min-height:0;opacity:0;transform:translateY(14px);transition:opacity .35s ease .05s,transform .4s ease}.gl-panel.open>div{opacity:1;transform:none}'
+'.gl-ph{display:flex;align-items:center;gap:12px;margin:14px 0 10px;padding-top:12px;border-top:1px solid var(--gl-rule)}.gl-flag{font-size:2rem;line-height:1}.gl-pt{flex:1;display:flex;flex-direction:column}.gl-pt b{font:700 1.2rem Newsreader,Georgia,serif;color:var(--gl-ink)}.gl-pt small{color:var(--gl-mut);font-size:.84rem}'
+'.gl-x{width:40px;height:40px;border-radius:50%;border:1px solid var(--gl-rule);background:var(--gl-card);color:var(--gl-ink);font-size:1.3rem;line-height:1;cursor:pointer}'
+'.gl-f{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.gl-list,.gl-bh{display:grid;gap:8px}.gl-bh{margin-top:14px}.gl-bht{font-size:.74rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--gl-mut)}'
+'.gl-card{display:flex;gap:12px;align-items:flex-start;padding:11px 12px;border:1px solid var(--gl-rule);border-radius:12px;background:var(--gl-card);color:var(--gl-ink);text-decoration:none}.gl-card[hidden]{display:none}'
+'.gl-ava{flex:none;width:40px;height:40px;border-radius:50%;border:2px solid var(--gl-acc);color:var(--gl-acc);display:flex;align-items:center;justify-content:center;font:700 .8rem system-ui,sans-serif}'
+'.gl-ct{display:flex;flex-direction:column;gap:2px;min-width:0}.gl-ct b{font-size:1rem}.gl-ct small{font-size:.84rem;line-height:1.4;color:var(--gl-mut)}.gl-ct em{font-style:normal;font-size:.76rem;font-weight:600;color:var(--gl-acc)}'
+'@media (prefers-color-scheme:dark){.gl-shine{opacity:.18}}'
+'@media (prefers-reduced-motion:reduce){.gl-panel,.gl-panel>div,.gl-lift,.gl-land path{transition:none}}';
function mount(host,opt){
  if(!document.getElementById("glcss")){ var st=document.createElement("style"); st.id="glcss"; st.textContent=CSS; document.head.appendChild(st); }
  opt=opt||{}; var link=opt.link||function(id){return "/"+id+".html";};
  host.innerHTML='<div class="gl gl-loading"><div class="gl-stage"><p class="gl-wait">Loading the globe…</p></div></div>';
  fetch(opt.data||"/globe-data.json").then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(G){ build(host,G,link,opt); })
  .catch(function(){ host.innerHTML='<p class="gl-fail">The globe could not load here. <a href="https://alienspacex.com/world-map.html" target="_top">Open it on alienspacex.com</a>.</p>'; });
}
function build(host,G,link,opt){
  var K=G.k, P=G.p, by={}, born={};
  P.forEach(function(p){ (by[p[4]]=by[p[4]]||[]).push(p); if(p[5]) (born[p[5]]=born[p[5]]||[]).push(p); });
  var career=Object.keys(by).sort(function(a,b){return by[b].length-by[a].length||K[a][0].localeCompare(K[b][0]);});
  var shapes=G.c.map(function(c){ return {iso:c[0], name:c[1], rings:c[2].map(function(f){ var o=[]; for(var i=0;i<f.length;i+=2) o.push([f[i]/10*D2R, f[i+1]/10*D2R]); return o; })}; });
  var seen=store("ag_globe_seen")||[];
  host.innerHTML='<div class="gl"><div class="gl-stage"></div><p class="gl-hint" aria-live="polite">Tap a green country, or spin the globe</p>'
   +'<div class="gl-chips" role="group" aria-label="Countries">'+career.map(function(c){return '<button type="button" data-iso="'+c+'"><span>'+K[c][1]+'</span>'+esc(K[c][0])+' <b>'+by[c].length+'</b></button>';}).join("")+'</div>'
   +'<p class="gl-prog"></p><div class="gl-panel" aria-live="polite"><div class="gl-pw"></div></div></div>';
  var root=host.querySelector(".gl"), stage=root.querySelector(".gl-stage"), hint=root.querySelector(".gl-hint"), prog=root.querySelector(".gl-prog"), panel=root.querySelector(".gl-panel"), pin=panel.firstChild;
  var svg=el("svg",{viewBox:"0 0 "+S+" "+S,class:"gl-svg",role:"img","aria-label":"Globe showing the countries of the great minds in this library"});
  svg.innerHTML='<defs><radialGradient id="glOcean" cx="40%" cy="35%" r="70%"><stop offset="0" class="gl-o1"/><stop offset="1" class="gl-o2"/></radialGradient>'
   +'<radialGradient id="glShine" cx="35%" cy="28%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>'
   +'<filter id="glLift" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0b2a1a" flood-opacity=".45"/></filter></defs>'
   +'<circle class="gl-atmo" cx="'+CX+'" cy="'+CY+'" r="'+(R+6)+'"/><circle class="gl-ocean" cx="'+CX+'" cy="'+CY+'" r="'+R+'" fill="url(#glOcean)"/>';
  var gGrat=el("path",{class:"gl-grat"}), gLand=el("g",{class:"gl-land"}), gTop=el("g",{class:"gl-top"}), gPins=el("g",{class:"gl-pins"});
  svg.appendChild(gGrat); svg.appendChild(gLand); svg.appendChild(gTop);
  svg.appendChild(el("circle",{cx:CX,cy:CY,r:R,fill:"url(#glShine)","pointer-events":"none",class:"gl-shine"})); svg.appendChild(gPins);
  stage.appendChild(svg);
  var paths={}; shapes.forEach(function(s){ var p=el("path",{"data-iso":s.iso}); p.setAttribute("class",(by[s.iso]?"has":born[s.iso]?"born":"")); paths[s.iso]=p; gLand.appendChild(p); });
  var lift=el("path",{class:"gl-lift",filter:"url(#glLift)"}); gTop.appendChild(lift);
  var lam=-50*D2R, phi=24*D2R, sel=null, spinning=!RM, last=0, raf=0, visible=false, idleT=0;
  function proj(l,p){ var cl=Math.cos(p), dl=l-lam, cosc=Math.sin(phi)*Math.sin(p)+Math.cos(phi)*cl*Math.cos(dl);
    var x=R*cl*Math.sin(dl), y=R*(Math.cos(phi)*Math.sin(p)-Math.sin(phi)*cl*Math.cos(dl)); return [x,y,cosc]; }
  function ringPath(r){ var d="", any=false, n=r.length;
    for(var i=0;i<n;i++){ var q=proj(r[i][0],r[i][1]), x=q[0], y=q[1];
      if(q[2]<0){ var m=Math.sqrt(x*x+y*y)||1; x=x/m*R; y=y/m*R; } else any=true;
      d+=(i?"L":"M")+(CX+x).toFixed(1)+","+(CY-y).toFixed(1); }
    return any?d+"Z":""; }
  function grat(){ var d="", k, j, q, on;
    for(k=-180;k<180;k+=30){ on=false; for(j=-80;j<=80;j+=5){ q=proj(k*D2R,j*D2R); if(q[2]>0){ d+=(on?"L":"M")+(CX+q[0]).toFixed(1)+","+(CY-q[1]).toFixed(1); on=true; } else on=false; } }
    for(j=-60;j<=60;j+=30){ on=false; for(k=-180;k<=180;k+=5){ q=proj(k*D2R,j*D2R); if(q[2]>0){ d+=(on?"L":"M")+(CX+q[0]).toFixed(1)+","+(CY-q[1]).toFixed(1); on=true; } else on=false; } }
    return d; }
  function draw(){
    gGrat.setAttribute("d",grat());
    shapes.forEach(function(s){ var d=""; s.rings.forEach(function(r){ d+=ringPath(r); }); paths[s.iso].setAttribute("d",d); });
    if(sel&&paths[sel]){ lift.setAttribute("d",paths[sel].getAttribute("d")); var c=K[sel], q=proj(c[2]*D2R,c[3]*D2R); lift.style.transformOrigin=(CX+q[0])+"px "+(CY-q[1])+"px"; lift.style.display=q[2]>0?"":"none"; }
    else if(sel&&K[sel]){ var c2=K[sel], q2=proj(c2[2]*D2R,c2[3]*D2R); lift.setAttribute("d","M"+(CX+q2[0]-9)+","+(CY-q2[1])+"a9,9 0 1,0 18,0a9,9 0 1,0 -18,0"); lift.style.transformOrigin=(CX+q2[0])+"px "+(CY-q2[1])+"px"; lift.style.display=q2[2]>0?"":"none"; }
    else lift.style.display="none";
    var h=""; career.concat(Object.keys(born).filter(function(b){return !by[b];})).forEach(function(c){ var k=K[c]; if(!k) return; var q=proj(k[2]*D2R,k[3]*D2R); if(q[2]<.08) return;
      var x=(CX+q[0]).toFixed(1), y=(CY-q[1]).toFixed(1), n=by[c]?by[c].length:0, a=Math.min(1,(q[2]-.08)*4);
      h+= n ? '<g class="gl-pin'+(c===sel?" on":"")+'" data-iso="'+c+'" style="opacity:'+a.toFixed(2)+'" transform="translate('+x+' '+y+')"><circle r="'+(n>9?13:11)+'"/><text dy="4">'+n+'</text></g>'
            : '<g class="gl-pin bp" data-iso="'+c+'" style="opacity:'+a.toFixed(2)+'" transform="translate('+x+' '+y+')"><circle r="5"/></g>'; });
    gPins.innerHTML=h; }
  // fling: after a flick, the globe keeps turning at the finger's speed and slows down gently (friction)
  var fling=0;
  function loop(t){ raf=0; if(!visible) return; var dt=last?Math.min(64,t-last):16; last=t;
    if(fling){ lam+=fling*dt; fling*=Math.pow(0.965,dt/16); if(Math.abs(fling)<0.00010){ if(fling>0&&!sel&&!RM){ fling=0; spinning=true; } else fling=0; } draw(); }
    else if(spinning){ lam+=dt*0.00010; draw(); }
    if(spinning||anim||fling) raf=requestAnimationFrame(loop); }
  function kick(){ if(!raf&&visible){ last=0; raf=requestAnimationFrame(loop); } }
  var anim=null;
  function spinTo(c,done){ fling=0; var k=K[c]; if(!k){ if(done) done(); return; } var l1=k[2]*D2R, p1=Math.max(-50*D2R,Math.min(50*D2R,k[3]*D2R)), l0=lam, p0=phi;
    var dl=((l1-l0+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; if(RM){ lam=l0+dl; phi=p1; draw(); if(done) done(); return; }
    var t0=performance.now(), T=850; anim=true;
    (function step(t){ var u=Math.min(1,(t-t0)/T), e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2; lam=l0+dl*e; phi=p0+(p1-p0)*e; draw(); if(u<1) requestAnimationFrame(step); else { anim=null; if(done) done(); } })(t0); }
  function progress(){ var n=career.filter(function(c){return seen.indexOf(c)>=0;}).length; prog.textContent=n>=career.length?"You've explored every country on the globe so far.":"Countries explored: "+n+" of "+career.length; }
  function card(p,showKind){ return '<a class="gl-card" href="'+esc(link(p[0]))+'" target="_top"><span class="gl-ava">'+esc(p[6])+'</span><span class="gl-ct"><b>'+esc(p[1])+'</b><small>'+(showKind?esc(p[2].replace(/s$/,""))+' · ':'')+esc(p[3])+'</small>'+(p[5]&&p[5]!==p[4]&&K[p[5]]?'<em>Born in '+esc(K[p[5]][0])+'</em>':'')+'</span></a>'; }
  function showPanel(c){ var k=K[c], list=by[c]||[], bh=(born[c]||[]).filter(function(p){return p[4]!==c;}), kinds={};
    list.forEach(function(p){ kinds[p[2]]=(kinds[p[2]]||0)+1; });
    var ks=["Investors","Traders","Leaders"].filter(function(x){return kinds[x];});
    var h='<div class="gl-ph"><span class="gl-flag">'+k[1]+'</span><span class="gl-pt"><b>'+esc(k[0])+'</b><small>'+(list.length?list.length+(list.length>1?" great minds":" great mind"):"Born here, made their name elsewhere")+'</small></span><button type="button" class="gl-x" aria-label="Close">×</button></div>';
    if(ks.length>1) h+='<div class="gl-f" role="group" aria-label="Filter">'+['All'].concat(ks).map(function(x,i){return '<button type="button" data-k="'+x+'" aria-pressed="'+(i?"false":"true")+'">'+x+' <b>'+(i?kinds[x]:list.length)+'</b></button>';}).join("")+'</div>';
    h+='<div class="gl-list">'+list.map(function(p){return card(p,ks.length>1).replace('<a class="gl-card"','<a class="gl-card" data-k="'+p[2]+'"');}).join("")+'</div>';
    if(bh.length) h+='<div class="gl-bh"><div class="gl-bht">Born in '+esc(k[0])+', made their name elsewhere</div>'+bh.map(function(p){return card(p,true).replace("</em>"," · now "+esc(K[p[4]][0])+"</em>");}).join("")+'</div>';
    pin.innerHTML=h; panel.classList.add("open"); }
  function select(c){ if(!K[c]){ return; } sel=c; spinning=false; svg.classList.add("focus"); root.querySelectorAll(".gl-chips button").forEach(function(b){ b.setAttribute("aria-pressed",String(b.getAttribute("data-iso")===c)); });
    Object.keys(paths).forEach(function(i){ paths[i].classList.toggle("sel",i===c); });
    lift.classList.remove("up"); spinTo(c,function(){ void lift.getBoundingClientRect(); lift.classList.add("up"); });
    showPanel(c); hint.textContent=K[c][0]+": "+((by[c]||[]).length||"born here");
    if(by[c]&&seen.indexOf(c)<0){ seen.push(c); store("ag_globe_seen",seen); progress(); } draw(); }
  function clear(){ sel=null; svg.classList.remove("focus"); lift.classList.remove("up"); Object.keys(paths).forEach(function(i){ paths[i].classList.remove("sel"); }); panel.classList.remove("open");
    root.querySelectorAll(".gl-chips button").forEach(function(b){ b.setAttribute("aria-pressed","false"); }); hint.textContent="Tap a green country, or spin the globe"; draw(); }
  // pointer: drag to spin, tap to pick
  var down=null, moved=0, hist=[], pend=0;
  function paint(){ pend=0; draw(); }
  svg.addEventListener("pointerdown",function(e){ down={x:e.clientX,y:e.clientY,l:lam,p:phi}; moved=0; spinning=false; fling=0; hist=[[performance.now(),lam]]; try{svg.setPointerCapture(e.pointerId);}catch(_){} });
  svg.addEventListener("pointermove",function(e){ if(!down) return; var dx=e.clientX-down.x, dy=e.clientY-down.y; moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));
    if(moved>5){ var w=svg.getBoundingClientRect().width||S, k=(S/w)/R; lam=down.l-dx*k; if(e.pointerType==="mouse") phi=Math.max(-60*D2R,Math.min(60*D2R,down.p+dy*k));
      var now=performance.now(); hist.push([now,lam]); while(hist.length>2&&now-hist[0][0]>100) hist.shift();
      if(!pend) pend=requestAnimationFrame(paint); } });
  function up(e){ if(!down) return; var tap=moved<=6; down=null; try{svg.releasePointerCapture(e.pointerId);}catch(_){}
    if(!tap&&!RM&&hist.length>1){ var now=performance.now(), a0=hist[0], a1=hist[hist.length-1], span=a1[0]-a0[0];
      if(span>0&&now-a1[0]<80){ var v=(a1[1]-a0[1])/span; if(Math.abs(v)>0.0004){ fling=Math.max(-0.014,Math.min(0.014,v)); kick(); } } }
    if(tap){ var t=document.elementFromPoint(e.clientX,e.clientY), g=t&&t.closest&&t.closest("[data-iso]"), c=g&&g.getAttribute("data-iso");
      if(c&&(by[c]||born[c])) select(c); else if(c){ var s=shapes.find(function(x){return x.iso===c;}); hint.textContent=(s?s.name:"That country")+": no one in the library yet"; } }
    clearTimeout(idleT); if(!sel&&!RM) idleT=setTimeout(function(){ if(!sel){ spinning=true; kick(); } },5000); }
  svg.addEventListener("pointerup",up); svg.addEventListener("pointercancel",function(){ down=null; });
  root.addEventListener("click",function(e){ var b=e.target.closest(".gl-chips button"); if(b){ select(b.getAttribute("data-iso")); return; }
    if(e.target.closest(".gl-x")){ clear(); clearTimeout(idleT); if(!RM) idleT=setTimeout(function(){ if(!sel){ spinning=true; kick(); } },2500); return; }
    var f=e.target.closest(".gl-f button"); if(f){ var k=f.getAttribute("data-k"); root.querySelectorAll(".gl-f button").forEach(function(x){ x.setAttribute("aria-pressed",String(x===f)); });
      root.querySelectorAll(".gl-list .gl-card").forEach(function(a){ a.hidden=!(k==="All"||a.getAttribute("data-k")===k); }); } });
  if("IntersectionObserver" in window){ new IntersectionObserver(function(es){ visible=es[0].isIntersecting; if(visible) kick(); }).observe(svg); } else { visible=true; }
  document.addEventListener("visibilitychange",function(){ if(document.hidden) visible=false; });
  progress(); draw(); kick();
  if(opt.select&&K[opt.select]) select(opt.select);
}
window.AGGlobe={mount:mount};
})();
