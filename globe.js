/* The Alien's Guide to Earth: "Explore by country" globe, with live day and night and which stock markets are open.
   Hand-drawn orthographic projection in SVG (no libraries). Outlines: Natural Earth 1:110m, public domain.
   Sun position: NOAA's published approximation. Everything is worked out on this device; nothing is asked for or sent.
   AGGlobe.mount(el, {data: url, link: id => href}) */
(function(){
if(window.AGGlobe) return;
var NS="http://www.w3.org/2000/svg", D2R=Math.PI/180, TAU=2*Math.PI, S=400, R=182, CX=200, CY=200;
var RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function el(tag,attrs){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);return e;}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");localStorage.setItem(k,JSON.stringify(v));}catch(_){return null;}}
/* ---- clocks: the phone's own clock and the browser's built-in time-zone tables ---- */
var AL=[["Asia/Kolkata","Asia/Calcutta"]];
var FM={}, WD={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
function alias(z){ for(var i=0;i<AL.length;i++){ if(AL[i][0]===z) return AL[i][1]; if(AL[i][1]===z) return AL[i][0]; } return ""; }
function fmt(z){ if(!(z in FM)){ FM[z]=null; [z,alias(z)].some(function(x){ if(!x) return false; try{ FM[z]=new Intl.DateTimeFormat("en-US",{timeZone:x,hourCycle:"h23",weekday:"short",year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}); return true; }catch(_){ return false; } }); } return FM[z]; }
function wall(z,d){ var f=fmt(z), o={}; if(!f) return null; f.formatToParts(d).forEach(function(p){ o[p.type]=p.value; }); return {wd:WD[o.weekday],y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute,s:+o.second}; }
function mine(d){ return {h:d.getHours(),mi:d.getMinutes(),s:d.getSeconds(),y:d.getFullYear(),mo:d.getMonth()+1,d:d.getDate()}; }
function p2(n){ return (n<10?"0":"")+n; }
function hm(w){ return p2(w.h)+":"+p2(w.mi); }
function dur(m){ m=Math.max(1,Math.ceil(m-1e-9)); var d=Math.floor(m/1440), h=Math.floor(m%1440/60), x=m%60; return d?d+"d "+h+"h":h?h+"h "+p2(x)+"m":x+"m"; }
/* ---- the sun (NOAA approximation) ---- */
function sunAt(t){ var d=new Date(t), y0=Date.UTC(d.getUTCFullYear(),0,1), g=TAU/365*((t-y0)/864e5-.5),
  eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),
  dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),
  um=(t-Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()))/6e4, lon=-(um+eq-720)/4;
  return {dec:dec, lon:(((lon+540)%360+360)%360-180)*D2R, eq:eq}; }
var H0=Math.sin(-.833*D2R), H6=Math.sin(-6*D2R);
function sinAlt(sn,l,p){ return Math.sin(p)*Math.sin(sn.dec)+Math.cos(p)*Math.cos(sn.dec)*Math.cos(l-sn.lon); }
/* big cities, for the night lights */
var CI=("139.7 35.7;135.5 34.7;136.9 35.2;130.4 33.6;141.4 43.1;127 37.6;129 35.2;125.7 39;116.4 39.9;117.2 39.1;121.5 31.2;120.2 30.3;118.8 32.1;113.3 23.1;114.1 22.5;114.2 22.3;106.5 29.6;104.1 30.7;114.3 30.6;108.9 34.3;123.4 41.8;126.6 45.8;102.7 25;113.6 34.7;113 28.2;120.4 36.1;87.6 43.8;103.8 36.1;121.5 25;121 14.6;123.9 10.3;105.8 21;106.7 10.8;100.5 13.8;96.2 16.8;104.9 11.6;101.7 3.1;103.8 1.35;106.8 -6.2;107.6 -6.9;112.7 -7.3;98.7 3.6;119.4 -5.1;90.4 23.8;91.8 22.3;88.4 22.6;85.1 25.6;77.2 28.6;75.8 26.9;80.9 26.8;72.6 23;72.9 19.1;73.9 18.5;78.5 17.4;77.6 13;80.3 13.1;79.9 6.9;85.3 27.7;67 24.9;74.3 31.5;73 33.7;69.2 34.5;69.3 41.3;76.9 43.2;51.4 35.7;59.6 36.3;44.4 33.3;46.7 24.7;39.2 21.5;55.3 25.2;51.5 25.3;48 29.4;29 41;32.9 39.9;34.8 32.1;35.9 32;49.9 40.4;44.8 41.7;"
 +"-0.1 51.5;-2.2 53.5;-1.9 52.5;-4.3 55.9;-6.3 53.3;2.35 48.86;4.8 45.8;5.4 43.3;-3.7 40.4;2.2 41.4;-9.1 38.7;12.5 41.9;9.2 45.5;14.3 40.9;13.4 52.5;10 53.6;11.6 48.1;8.7 50.1;7 50.9;4.9 52.4;4.4 50.8;8.5 47.4;16.4 48.2;14.4 50.1;21 52.2;19 47.5;26.1 44.4;20.5 44.8;23.3 42.7;23.7 38;18.1 59.3;10.8 59.9;12.6 55.7;25 60.2;37.6 55.8;30.3 59.9;49.1 55.8;30.5 50.5;36.2 50;27.6 53.9;60.6 56.8;82.9 55;"
 +"31.2 30;29.9 31.2;32.5 15.6;38.7 9;36.8 -1.3;32.6 0.3;39.3 -6.8;15.3 -4.3;13.2 -8.8;3.4 6.5;7.5 9.1;8.5 12;-0.2 5.6;-4 5.3;-17.4 14.7;-8 12.6;9.7 4.1;-7.6 33.6;3.1 36.8;10.2 36.8;28 -26.2;18.4 -33.9;31 -29.9;31 -17.8;28.3 -15.4;32.6 -26;47.5 -18.9;"
 +"-74 40.7;-75.2 40;-77 38.9;-71.1 42.4;-84.4 33.7;-80.2 25.8;-87.6 41.9;-83 42.3;-93.3 45;-95.4 29.8;-96.8 32.8;-105 39.7;-112.1 33.4;-118.2 34.1;-122.4 37.8;-122.3 47.6;-79.4 43.7;-73.6 45.5;-123.1 49.3;-114.1 51;-99.1 19.4;-103.3 20.7;-100.3 25.7;-82.4 23.1;-69.9 18.5;-90.5 14.6;-74.1 4.7;-75.6 6.2;-66.9 10.5;-78.5 -0.2;-77 -12;-68.1 -16.5;-70.7 -33.4;-58.4 -34.6;-64.2 -31.4;-56.2 -34.9;-57.6 -25.3;-46.6 -23.5;-43.2 -22.9;-43.9 -19.9;-47.9 -15.8;-38.5 -13;-34.9 -8;-38.5 -3.7;-51.2 -30;-60 -3.1;"
 +"151.2 -33.9;145 -37.8;153 -27.5;115.9 -32;138.6 -34.9;174.8 -36.8").split(";").map(function(x){ var a=x.split(" "); return [a[0]*D2R,a[1]*D2R]; });
/* the major stock markets, in the order they open each day; regular hours in local minutes, checked on each exchange's own website (Dec 2026); holidays not included */
var EX=[["Sydney","ASX","Australia/Sydney",151.21,-33.87,[[600,960]]],["Tokyo","TSE","Asia/Tokyo",139.77,35.68,[[540,690],[750,930]]],["Shanghai","SSE","Asia/Shanghai",121.5,31.23,[[570,690],[780,900]]],["Hong Kong","HKEX","Asia/Hong_Kong",114.16,22.28,[[570,720],[780,960]]],["Mumbai","NSE · BSE","Asia/Kolkata",72.86,19.06,[[555,930]]],["Frankfurt","Xetra","Europe/Berlin",8.68,50.11,[[540,1050]]],["London","LSE","Europe/London",-0.09,51.51,[[480,990]]],["New York","NYSE · Nasdaq","America/New_York",-74.01,40.71,[[570,960]]]];
function mkt(e,now){ var w=wall(e[2],now); if(!w) return null;
  var ss=e[5], t=w.h*60+w.mi+w.s/60, wk=w.wd>0&&w.wd<6, i, m, d;
  if(wk) for(i=0;i<ss.length;i++){ if(t>=ss[i][0]&&t<ss[i][1]) return {st:"o",m:ss[i][1]-t,w:w,brk:i<ss.length-1}; if(i<ss.length-1&&t>=ss[i][1]&&t<ss[i+1][0]) return {st:"l",m:ss[i+1][0]-t,w:w}; }
  if(wk&&t<ss[0][0]) m=ss[0][0]-t; else { m=1440-t+ss[0][0]; d=(w.wd+1)%7; while(d===0||d===6){ m+=1440; d=(d+1)%7; } }
  return {st:"c",m:m,w:w}; }
var HINT="Tap a green country, or spin the globe";
/* the visitor's country, read only from the phone's own time-zone setting: never location, never sent anywhere */
var TZ={IND:["Asia/Kolkata","Asia/Calcutta"],USA:["America/New_York","America/Chicago","America/Denver","America/Los_Angeles","America/Phoenix","America/Anchorage","Pacific/Honolulu","America/Detroit","America/Indiana/Indianapolis","America/Boise","America/Kentucky/Louisville"],CAN:["America/Toronto","America/Vancouver","America/Edmonton","America/Winnipeg","America/Halifax","America/St_Johns","America/Regina","America/Montreal"],BRA:["America/Sao_Paulo","America/Manaus","America/Bahia","America/Fortaleza","America/Recife","America/Belem"],GBR:["Europe/London"],ESP:["Europe/Madrid","Atlantic/Canary"],DEU:["Europe/Berlin"],NLD:["Europe/Amsterdam"],ZAF:["Africa/Johannesburg"],CHN:["Asia/Shanghai","Asia/Chongqing","Asia/Harbin","Asia/Urumqi"],HKG:["Asia/Hong_Kong"],JPN:["Asia/Tokyo"],MYS:["Asia/Kuala_Lumpur","Asia/Kuching"],HUN:["Europe/Budapest"],BEL:["Europe/Brussels"],SDN:["Africa/Khartoum"]};
function myIso(){ var z=""; try{ z=Intl.DateTimeFormat().resolvedOptions().timeZone||""; }catch(_){ } for(var c in TZ){ if(TZ[c].indexOf(z)>=0) return c; } return null; }
var THE={USA:1,GBR:1,NLD:1};
var PLAY='<svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
var CSS='.gl{--gl-acc:#2e6b4f;--gl-land:#dfe4dc;--gl-has:#9fd4b4;--gl-hasS:#2e6b4f;--gl-o1:#f4f9ff;--gl-o2:#cfe1f3;--gl-card:#fff;--gl-ink:#1f2328;--gl-mut:#5f6368;--gl-rule:#e3e5e8;--gl-night:#10224a;--gl-no:.11;--gl-halo:#fff;text-align:left}'
+'@media (prefers-color-scheme:dark){.gl{--gl-acc:#7fcfa6;--gl-land:#2b3431;--gl-has:#2f7a52;--gl-hasS:#9fe0bd;--gl-o1:#13223a;--gl-o2:#0a1322;--gl-card:#1b2023;--gl-ink:#eef0f3;--gl-mut:#a3a8b0;--gl-rule:#2a302c;--gl-night:#000;--gl-no:.2;--gl-halo:#0b1322}}'
+'.gl-stage{position:relative;max-width:360px;margin:0 auto;aspect-ratio:1/1}.gl-wait,.gl-fail{text-align:center;color:var(--gl-mut,#5f6368);padding:40px 0}'
+'.gl-svg{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}'
+'.gl-svg:active{cursor:grabbing}.gl-o1{stop-color:var(--gl-o1)}.gl-o2{stop-color:var(--gl-o2)}'
+'.gl-atmo{fill:none;stroke:var(--gl-has);stroke-opacity:.35;stroke-width:6;filter:blur(3px)}.gl-stars{display:none}'
+'.gl-grat{fill:none;stroke:var(--gl-mut);stroke-opacity:.16;stroke-width:.6}'
+'.gl-land path{fill:var(--gl-land);stroke:var(--gl-card);stroke-width:.5;transition:opacity .35s,fill .35s}'
+'.gl-land path.has{fill:var(--gl-has);stroke:var(--gl-hasS);stroke-width:.6;cursor:pointer}.gl-land path.born{fill:var(--gl-land);stroke:var(--gl-hasS);stroke-dasharray:2 2;cursor:pointer}'
+'.gl-svg.focus .gl-land path:not(.sel){opacity:.45}.gl-land path.sel{fill:var(--gl-acc)}'
+'.gl-night path{fill:var(--gl-night);fill-opacity:var(--gl-no)}.gl-night,.gl-lights,.gl-mark{pointer-events:none}.gl-l1{fill:#ffd36b;opacity:.6}.gl-l2{fill:#ffe7a3}'
+'.gl-sun circle{fill:#f7b500;stroke:var(--gl-halo);stroke-width:1.5}.gl-sun path{stroke:#f7b500;stroke-width:1.8;stroke-linecap:round}'
+'.gl-lift{fill:var(--gl-acc);stroke:#fff;stroke-width:1;transform:scale(1);transition:transform .5s cubic-bezier(.2,1.5,.4,1);pointer-events:none}.gl-lift.up{transform:scale(1.14)}'
+'.gl-pin circle{fill:#f2c94c;stroke:#fff;stroke-width:2}.gl-pin text{font:700 11px system-ui,sans-serif;fill:#1f2328;text-anchor:middle;pointer-events:none}.gl-pin{cursor:pointer}.gl-pin.on circle{fill:#fff;stroke:var(--gl-acc)}.gl-pin.bp circle{fill:none;stroke:#e0b100;stroke-width:2;stroke-dasharray:2 2}'
+'.gl-ib{position:absolute;top:2px;right:2px;z-index:2;width:28px;height:28px;padding:0;border:0;border-radius:50%;background:#2e6b4f;color:#fff;font:italic 700 16px/28px Newsreader,Georgia,serif;text-align:center;cursor:pointer;box-shadow:0 1px 3px rgba(0,0,0,.18)}.gl-ib::before{content:"";position:absolute;inset:-8px}.gl-ib[aria-expanded=true]{background:#1f4d38}.gl-ib:focus-visible{outline:2px solid #2e6b4f;outline-offset:2px}'
+'.gl-pop{position:absolute;top:36px;right:0;z-index:3;width:min(300px,100%);padding:10px 12px 8px;border:1px solid var(--gl-rule);border-radius:12px;background:var(--gl-card);color:var(--gl-ink);font-size:.8rem;line-height:1.3;box-shadow:0 10px 30px rgba(0,0,0,.18)}.gl-pop[hidden]{display:none}'
+'.gl-poph{display:flex;align-items:center;justify-content:space-between;margin:0 0 2px;font:700 .68rem system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--gl-mut)}.gl-popx{width:32px;height:32px;margin:-6px -6px -6px 0;border:0;background:none;color:var(--gl-ink);font-size:1.2rem;line-height:1;cursor:pointer}'
+'.gl-mk{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;padding:6px 0;border-top:1px solid var(--gl-rule)}.gl-mx{flex:1 1 auto;min-width:0}.gl-mx b{font-weight:600}.gl-mx em{font-style:normal;color:var(--gl-mut);font-size:.72rem}'
+'.gl-ms{margin-left:auto;white-space:nowrap;color:var(--gl-mut);font-size:.76rem;font-variant-numeric:tabular-nums}.gl-mn{margin:4px 0 0;font-size:.68rem;color:var(--gl-mut)}'
+'.gl-dot{flex:none;width:8px;height:8px;border-radius:50%;background:#9aa0a6}.gl-dot.o{background:#22a35a}.gl-dot.l{background:#e2a23b}'
+'.gl-hint{text-align:center;font-size:.86rem;color:var(--gl-mut);margin:6px 0 10px;min-height:1.3em}'
+'.gl-chips{display:flex;flex-wrap:wrap;gap:6px;padding:2px 0 8px}.gl-chips button{min-height:40px!important;padding:0 11px!important;font-size:.9rem;gap:5px!important}'
+'.gl-chips button,.gl-f button{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 13px;border-radius:999px;border:1px solid var(--gl-rule);background:var(--gl-card);color:var(--gl-ink);font:600 .88rem system-ui,sans-serif;cursor:pointer;white-space:nowrap}'
+'.gl-chips button b,.gl-f button b{font-weight:700;color:var(--gl-acc)}.gl-chips button[aria-pressed=true],.gl-f button[aria-pressed=true]{background:var(--gl-acc);border-color:var(--gl-acc);color:#fff}.gl-chips button[aria-pressed=true] b,.gl-f button[aria-pressed=true] b{color:#fff}'
+'@media (prefers-color-scheme:dark){.gl-chips button[aria-pressed=true],.gl-f button[aria-pressed=true]{color:#0f1512}.gl-chips button[aria-pressed=true] b,.gl-f button[aria-pressed=true] b{color:#0f1512}.gl-stars{display:inline;fill:#cfd8e6}.gl-atmo{stroke:#5b8fd9;stroke-opacity:.45}.gl-pop{box-shadow:0 10px 30px rgba(0,0,0,.5)}.gl-ib{box-shadow:0 0 0 1px rgba(255,255,255,.25)}}'
+'.gl-prog{text-align:center;font-size:.8rem;color:var(--gl-mut);margin:4px 0 0}'
+'.gl-panel{display:grid;grid-template-rows:0fr;transition:grid-template-rows .42s cubic-bezier(.2,.7,.2,1)}.gl-panel.open{grid-template-rows:1fr}.gl-pw{min-height:0}'
+'.gl-panel>div{overflow:hidden;min-height:0;opacity:0;transform:translateY(14px);transition:opacity .35s ease .05s,transform .4s ease}.gl-panel.open>div{opacity:1;transform:none}'
+'.gl-ph{display:flex;align-items:center;gap:12px;margin:14px 0 10px;padding-top:12px;border-top:1px solid var(--gl-rule)}.gl-flag{font-size:2rem;line-height:1}.gl-pt{flex:1;display:flex;flex-direction:column}.gl-pt b{font:700 1.2rem Newsreader,Georgia,serif;color:var(--gl-ink)}.gl-pt small{color:var(--gl-mut);font-size:.84rem}'
+'.gl-x{width:40px;height:40px;border-radius:50%;border:1px solid var(--gl-rule);background:var(--gl-card);color:var(--gl-ink);font-size:1.3rem;line-height:1;cursor:pointer}'
+'.gl-f{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.gl-list,.gl-bh{display:grid;gap:8px}.gl-bh{margin-top:14px}.gl-bht{font-size:.74rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--gl-mut)}'
+'.gl-card{display:flex;gap:12px;align-items:flex-start;padding:11px 12px;border:1px solid var(--gl-rule);border-radius:12px;background:var(--gl-card);color:var(--gl-ink);text-decoration:none}.gl-card[hidden]{display:none}'
+'.gl-ava{flex:none;width:50px;height:50px;margin:2px;border-radius:50%;overflow:hidden;background:#fff;box-shadow:0 0 0 2px var(--gl-acc)}.gl-ava img{display:block;width:100%;height:100%}'
+'.gl-ct{display:flex;flex-direction:column;gap:2px;min-width:0}.gl-ct b{font-size:1rem}.gl-ct small{font-size:.84rem;line-height:1.4;color:var(--gl-mut)}.gl-ct em{font-style:normal;font-size:.76rem;font-weight:600;color:var(--gl-acc)}'
+'@media (prefers-color-scheme:dark){.gl-shine{opacity:.18}}'
+'@media (prefers-reduced-motion:reduce){.gl-panel,.gl-panel>div,.gl-lift,.gl-land path{transition:none}}'
/* Dec 2026: the story, your country, one-line chips on phones, side-by-side on wide screens */
+'.gl-acts{display:flex;flex-direction:column;align-items:stretch;gap:4px;margin:12px 0 2px}'
+'.gl-play{display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:0 20px;border:0;border-radius:999px;background:var(--gl-acc);color:#fff;font:700 1.02rem system-ui,-apple-system,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(46,107,79,.25);-webkit-tap-highlight-color:transparent}'
+'.gl-play svg{flex:none}.gl-play:active{transform:scale(.98)}'
+'.gl-mine{align-self:center;min-height:42px;padding:0 8px;border:0;background:none;color:var(--gl-acc);font:600 .92rem system-ui,-apple-system,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px}'
+'.gl-mine b{font-weight:700}.gl-chips button.mine{border-color:var(--gl-acc);box-shadow:inset 0 0 0 1px var(--gl-acc)}'
+'.gl:not(.wide) .gl-chips{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;scroll-snap-type:x proximity;margin:0 -2px;padding:2px 2px 10px}'
+'.gl:not(.wide) .gl-chips::-webkit-scrollbar{display:none}.gl:not(.wide) .gl-chips button{scroll-snap-align:start}'
+'.gl-tw{margin:-2px 0 10px;font:700 .74rem system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--gl-mut)}'
+'.gl-stage{scroll-margin-top:112px;transition:max-width .35s ease}.gl-on:not(.wide) .gl-stage{max-width:300px}'
+'.gl-on .gl-acts,.gl-on .gl-hint,.gl-on .gl-chips,.gl-on .gl-prog,.gl-on .gl-panel{display:none}.gl-on .gl-pins{opacity:.35}'
+'.gl-story{margin:12px 0 0;padding:14px 14px 12px;border:1px solid var(--gl-rule);border-radius:16px;background:var(--gl-card);color:var(--gl-ink);box-shadow:0 6px 22px rgba(0,0,0,.07)}.gl-story[hidden]{display:none}'
+'.gl-sh{display:flex;align-items:center;gap:8px}.gl-sy{flex:1;min-width:0;font:700 .76rem system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--gl-acc)}'
+'.gl-sn{font-size:.8rem;color:var(--gl-mut);white-space:nowrap;font-variant-numeric:tabular-nums}.gl-sx{flex:none;width:38px;height:38px;border-radius:50%;border:1px solid var(--gl-rule);background:none;color:var(--gl-ink);font-size:1.25rem;line-height:1;cursor:pointer}'
+'.gl-sbar{height:3px;border-radius:3px;background:var(--gl-rule);margin:9px 0 12px;overflow:hidden}.gl-sbar i{display:block;height:100%;background:var(--gl-acc);transition:width .45s ease}'
+'.gl-sp{display:flex;gap:12px;align-items:center;text-decoration:none;color:var(--gl-ink)}.gl-sp .gl-ct b{font:700 1.18rem/1.2 Newsreader,Georgia,serif}'
+'.gl-stx{margin:10px 0 14px;font-size:1rem;line-height:1.55;color:var(--gl-ink)}.gl-sfh{margin:6px 0 0;font:700 1.3rem/1.2 Newsreader,Georgia,serif;color:var(--gl-ink)}'
+'.gl-snav{display:flex;align-items:center;gap:8px}.gl-sr{margin:0 auto;padding:10px 4px;font:600 .92rem system-ui,sans-serif;color:var(--gl-acc)}'
+'.gl-sb,.gl-ssh a,.gl-ssh button{display:inline-flex;align-items:center;min-height:44px;padding:0 15px;border-radius:999px;border:1px solid var(--gl-rule);background:var(--gl-card);color:var(--gl-ink);font:600 .9rem system-ui,sans-serif;text-decoration:none;cursor:pointer}'
+'.gl-sb[disabled]{opacity:.4;cursor:default}.gl-sre{margin-left:auto}'
+'.gl-sf,.gl-sgo{display:inline-flex;align-items:center;min-height:46px;padding:0 20px;border-radius:999px;border:0;background:var(--gl-acc);color:#fff;font:700 .98rem system-ui,sans-serif;text-decoration:none;cursor:pointer}'
+'.gl-sfin{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.gl-ssh{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px;font-size:.86rem;color:var(--gl-mut)}.gl-ssh a{color:#0f7a40}'
+'.gl-spr{fill:none;stroke:#e4572e;stroke-width:2.5;transform-box:fill-box;transform-origin:center;animation:glPulse 1.7s ease-out infinite}.gl-spc{fill:#e4572e;stroke:#fff;stroke-width:2}.gl-spot{pointer-events:none}'
+'@keyframes glPulse{0%{transform:scale(.35);opacity:1}100%{transform:scale(1.7);opacity:0}}'
+'.gl.wide{display:grid;grid-template-columns:minmax(0,400px) minmax(0,1fr);gap:4px 36px;align-items:start}.gl.wide .gl-stage{max-width:400px;margin:0;width:100%}.gl.wide .gl-side{min-width:0;padding-top:6px}.gl.wide .gl-acts{align-items:flex-start}.gl.wide .gl-mine{align-self:flex-start;padding:0 2px}.gl.wide .gl-hint{text-align:left}.gl.wide .gl-prog{text-align:left}'
+'@media (prefers-color-scheme:dark){.gl-play,.gl-sf,.gl-sgo{color:#0f1512}.gl-ssh a{color:#5fd38d}.gl-story{box-shadow:0 6px 22px rgba(0,0,0,.4)}}'
+'@media (prefers-reduced-motion:reduce){.gl-spr{animation:none;opacity:.6}.gl-sbar i{transition:none}}';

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
  var shapes=G.c.map(function(c){ return {iso:c[0], name:c[1], rings:c[2].map(function(f){ var o=[]; for(var i=0;i<f.length;i+=2) o.push([f[i]/10*D2R, f[i+1]/10*D2R]); return o; })}; }), SH={};
  shapes.forEach(function(s){ SH[s.iso]=s; });
  var seen=store("ag_globe_seen")||[];
  var ST=G.s||[], mine=myIso(); if(mine&&!(K[mine]&&(by[mine]||born[mine]))) mine=null;
  var chipOrder=career.slice(); if(mine&&by[mine]){ chipOrder.splice(chipOrder.indexOf(mine),1); chipOrder.unshift(mine); }
  /* the globe opens turned roughly towards the visitor, judged only from the phone's clock offset */
  var lam0=-new Date().getTimezoneOffset()/4*D2R;
  host.innerHTML='<div class="gl"><div class="gl-stage"><button type="button" class="gl-ib" aria-label="Which stock markets are open now" aria-expanded="false" aria-controls="glPop">i</button>'
   +'<div class="gl-pop" id="glPop" role="dialog" aria-label="Stock markets now" hidden><div class="gl-poph">Stock markets now<button type="button" class="gl-popx" aria-label="Close">×</button></div>'
   +EX.map(function(e){ return '<div class="gl-mk"><i class="gl-dot"></i><span class="gl-mx"><b>'+esc(e[0])+'</b> <em>'+esc(e[1])+'</em></span><small class="gl-ms"></small></div>'; }).join("")
   +'<p class="gl-mn">Regular hours · holidays not shown</p></div></div>'
   +'<div class="gl-side">'
   +(ST.length?'<div class="gl-acts"><button type="button" class="gl-play">'+PLAY+'Play the 400-year story</button>'+(mine?'<button type="button" class="gl-mine" data-iso="'+mine+'">Your country: <span>'+K[mine][1]+'</span> <b>'+esc(K[mine][0])+'</b> · '+(by[mine]?by[mine].length+(by[mine].length>1?" great minds":" great mind"):"born here")+' ›</button>':'')+'</div>':'')
   +'<p class="gl-hint" aria-live="polite">'+HINT+'</p>'
   +'<div class="gl-chips" role="group" aria-label="Countries">'+chipOrder.map(function(c){return '<button type="button" data-iso="'+c+'" aria-label="'+esc(({USA:"USA",GBR:"UK"})[c]||K[c][0])+', '+by[c].length+({USA:", United States",GBR:", United Kingdom"}[c]||"")+(c===mine?", your country":"")+'"'+(c===mine?' class="mine"':'')+'><span>'+K[c][1]+'</span>'+esc({USA:"USA",GBR:"UK"}[c]||K[c][0])+' <b>'+by[c].length+'</b></button>';}).join("")+'</div>'
   +'<p class="gl-prog"></p><div class="gl-panel" aria-live="polite"><div class="gl-pw"></div></div>'
   +'<div class="gl-story" hidden aria-live="polite"></div></div></div>';
  var root=host.querySelector(".gl"), storyBox=root.querySelector(".gl-story"), ib=root.querySelector(".gl-ib"), pop=root.querySelector(".gl-pop"), stage=root.querySelector(".gl-stage"), hint=root.querySelector(".gl-hint"), prog=root.querySelector(".gl-prog"), panel=root.querySelector(".gl-panel"), pin=panel.firstChild;
  var rows=[].map.call(root.querySelectorAll(".gl-mk"),function(r){ return {el:r,dot:r.querySelector(".gl-dot"),st:r.querySelector(".gl-ms")}; });
  var svg=el("svg",{viewBox:"0 0 "+S+" "+S,class:"gl-svg",role:"img","aria-label":"Globe showing the countries of the great minds in this library, with daylight and night and the major stock markets"});
  var stars="", sd=11, i; function rnd(){ sd=sd*16807%2147483647; return sd/2147483647; }
  for(i=0;i<170;i++){ var sx=rnd()*S, sy=rnd()*S, sr=rnd()*.8+.35; if(Math.hypot(sx-CX,sy-CY)>R+16) stars+='<circle cx="'+sx.toFixed(1)+'" cy="'+sy.toFixed(1)+'" r="'+sr.toFixed(2)+'" opacity="'+(rnd()*.6+.3).toFixed(2)+'"/>'; }
  svg.innerHTML='<defs><radialGradient id="glOcean" cx="40%" cy="35%" r="70%"><stop offset="0" class="gl-o1"/><stop offset="1" class="gl-o2"/></radialGradient>'
   +'<radialGradient id="glShine" cx="35%" cy="28%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>'
   +'<filter id="glLift" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0b2a1a" flood-opacity=".45"/></filter></defs>'
   +'<g class="gl-stars">'+stars+'</g><circle class="gl-atmo" cx="'+CX+'" cy="'+CY+'" r="'+(R+6)+'"/><circle class="gl-ocean" cx="'+CX+'" cy="'+CY+'" r="'+R+'" fill="url(#glOcean)"/>';
  var gGrat=el("path",{class:"gl-grat"}), gLand=el("g",{class:"gl-land"}), gNight=el("g",{class:"gl-night"}), gLights=el("g",{class:"gl-lights"}), gTop=el("g",{class:"gl-top"}), gMark=el("g",{class:"gl-mark"}), gPins=el("g",{class:"gl-pins"});
  [gGrat,gLand,gNight,gLights,gTop].forEach(function(g){ svg.appendChild(g); });
  svg.appendChild(el("circle",{cx:CX,cy:CY,r:R,fill:"url(#glShine)","pointer-events":"none",class:"gl-shine"})); svg.appendChild(gMark); svg.appendChild(gPins);
  var gSpot=el("g",{class:"gl-spot"}); gSpot.innerHTML='<circle class="gl-spr" r="15"/><circle class="gl-spc" r="5.5"/>'; gSpot.style.display="none"; svg.appendChild(gSpot);
  stage.appendChild(svg);
  var shG=svg.querySelector("#glShine"), shStop=shG.firstChild;
  var NR=[89.17,84,78,72], nP=NR.map(function(){ var p=el("path",{}); gNight.appendChild(p); return p; });
  var lP=[el("path",{class:"gl-l1"}),el("path",{class:"gl-l2"})]; lP.forEach(function(p){ gLights.appendChild(p); });
  var sunG=el("g",{class:"gl-sun"}); sunG.innerHTML='<path d="M0-12V-9.5M0 12V9.5M-12 0H-9.5M12 0H9.5M-8.5-8.5-6.7-6.7M8.5 8.5 6.7 6.7M-8.5 8.5-6.7 6.7M8.5-8.5 6.7-6.7"/><circle r="6"/>'; gMark.appendChild(sunG);
  var paths={}; shapes.forEach(function(s){ var p=el("path",{"data-iso":s.iso}); p.setAttribute("class",(by[s.iso]?"has":born[s.iso]?"born":"")); paths[s.iso]=p; gLand.appendChild(p); });
  var lift=el("path",{class:"gl-lift",filter:"url(#glLift)"}); gTop.appendChild(lift);
  var lam=lam0, phi=20*D2R, sel=null, spinning=false, last=0, raf=0, visible=false, svgVis=false, rootVis=false, idleT=0;
  var sn=sunAt(Date.now()), xs=[];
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
  /* night and twilight: each band is a circle on the sphere around the point opposite the sun, clipped to the visible half */
  var DISC="M"+(CX-R)+","+CY+"a"+R+","+R+" 0 1,0 "+(2*R)+",0a"+R+","+R+" 0 1,0 "+(-2*R)+",0Z";
  function xy(x,y){ return (CX+R*x).toFixed(1)+","+(CY-R*y).toFixed(1); }
  function cut(p,q){ var f=p[2]/(p[2]-q[2]), x=p[0]+(q[0]-p[0])*f, y=p[1]+(q[1]-p[1])*f, m=Math.hypot(x,y)||1; return [x/m,y/m]; }
  function capD(c,rho){ var cr=Math.cos(rho), sr=Math.sin(rho), al=Math.hypot(c[0],c[1]), a=al<1e-6?[1,0,0]:[c[1]/al,-c[0]/al,0],
      b=[c[1]*a[2]-c[2]*a[1], c[2]*a[0]-c[0]*a[2], c[0]*a[1]-c[1]*a[0]], N=144, P=[], i, t, vis=0;
    for(i=0;i<N;i++){ t=TAU*i/N; var u=Math.cos(t), w=Math.sin(t), p=[cr*c[0]+sr*(u*a[0]+w*b[0]), cr*c[1]+sr*(u*a[1]+w*b[1]), cr*c[2]+sr*(u*a[2]+w*b[2])]; P.push(p); if(p[2]>0) vis++; }
    if(vis===N) return "M"+P.map(function(p){ return xy(p[0],p[1]); }).join("L")+"Z";
    if(!vis) return c[2]>cr?DISC:"";
    var s=0; while(!(P[(s+N-1)%N][2]<=0&&P[s][2]>0)) s++;
    var e0=cut(P[(s+N-1)%N],P[s]), d="M"+xy(e0[0],e0[1]), k=s;
    while(P[k%N][2]>0){ d+="L"+xy(P[k%N][0],P[k%N][1]); k++; }
    var e1=cut(P[(k-1)%N],P[k%N]), a0=Math.atan2(e1[1],e1[0]), a1=Math.atan2(e0[1],e0[0]), da=((a1-a0)%TAU+TAU)%TAU, m=a0+da/2;
    if(Math.cos(m)*c[0]+Math.sin(m)*c[1]<=cr) da-=TAU;
    d+="L"+xy(e1[0],e1[1]); var n=Math.max(2,Math.ceil(Math.abs(da)/.06));
    for(i=1;i<=n;i++){ t=a0+da*i/n; d+="L"+xy(Math.cos(t),Math.sin(t)); }
    return d+"Z"; }
  function vv(l,p){ var q=proj(l,p); return [q[0]/R,q[1]/R,q[2]]; }
  function tr(q){ return "translate("+(CX+q[0]).toFixed(1)+" "+(CY-q[1]).toFixed(1)+")"; }
  function drawSky(){ var c=vv(sn.lon+Math.PI,-sn.dec), a="", b="", i, q, s, r, d;
    NR.forEach(function(x,j){ nP[j].setAttribute("d",capD(c,x*D2R)); });
    for(i=0;i<CI.length;i++){ q=proj(CI[i][0],CI[i][1]); if(q[2]<.05) continue; s=sinAlt(sn,CI[i][0],CI[i][1]); if(s>H0) continue;
      r=s<H6?1.5:1.1; d="M"+(CX+q[0]).toFixed(1)+","+(CY-q[1]).toFixed(1)+"m-"+r+",0a"+r+","+r+" 0 1,0 "+(2*r)+",0a"+r+","+r+" 0 1,0 -"+(2*r)+",0"; if(s<H6) b+=d; else a+=d; }
    lP[0].setAttribute("d",a); lP[1].setAttribute("d",b);
    q=proj(sn.lon,sn.dec); sunG.style.display=q[2]>0?"":"none"; if(q[2]>0) sunG.setAttribute("transform",tr(q));
    var v=[q[0]/R,q[1]/R,q[2]], n=Math.hypot(v[0],v[1])||1, k=v[2]>0?1:.92/n;
    shG.setAttribute("cx",(50+50*v[0]*k).toFixed(1)+"%"); shG.setAttribute("cy",(50-50*v[1]*k).toFixed(1)+"%"); shStop.setAttribute("stop-opacity",v[2]>0?".38":".14");
  }
  function draw(){
    gGrat.setAttribute("d",grat());
    shapes.forEach(function(s){ var d=""; s.rings.forEach(function(r){ d+=ringPath(r); }); paths[s.iso].setAttribute("d",d); });
    if(sel&&paths[sel]){ lift.setAttribute("d",paths[sel].getAttribute("d")); var c=K[sel], q=proj(c[2]*D2R,c[3]*D2R); lift.style.transformOrigin=(CX+q[0])+"px "+(CY-q[1])+"px"; lift.style.display=q[2]>0?"":"none"; }
    else if(sel&&K[sel]){ var c2=K[sel], q2=proj(c2[2]*D2R,c2[3]*D2R); lift.setAttribute("d","M"+(CX+q2[0]-9)+","+(CY-q2[1])+"a9,9 0 1,0 18,0a9,9 0 1,0 -18,0"); lift.style.transformOrigin=(CX+q2[0])+"px "+(CY-q2[1])+"px"; lift.style.display=q2[2]>0?"":"none"; }
    else lift.style.display="none";
    drawSky();
    var h=""; career.concat(Object.keys(born).filter(function(b){return !by[b];})).forEach(function(c){ var k=K[c]; if(!k) return; var q=proj(k[2]*D2R,k[3]*D2R); if(q[2]<.08) return;
      var x=(CX+q[0]).toFixed(1), y=(CY-q[1]).toFixed(1), n=by[c]?by[c].length:0, a=Math.min(1,(q[2]-.08)*4);
      h+= n ? '<g class="gl-pin'+(c===sel?" on":"")+'" data-iso="'+c+'" style="opacity:'+a.toFixed(2)+'" transform="translate('+x+' '+y+')"><circle r="'+(n>9?13:11)+'"/><text dy="4">'+n+'</text></g>'
            : '<g class="gl-pin bp" data-iso="'+c+'" style="opacity:'+a.toFixed(2)+'" transform="translate('+x+' '+y+')"><circle r="5"/></g>'; });
    gPins.innerHTML=h;
    if(si>=0&&si<ST.length){ var qs=proj(ST[si][2]*D2R,ST[si][3]*D2R); if(qs[2]>.02){ gSpot.style.display=""; gSpot.setAttribute("transform",tr(qs)); } else gSpot.style.display="none"; } else gSpot.style.display="none"; }
  /* the market list refreshes every few seconds while it is open; the shadow moves every 20 seconds while the globe is on screen */
  var tickT=0, lastSky=0;
  function fill(now){ EX.forEach(function(e,i){ var m=mkt(e,now), r=rows[i], v, n; if(!m){ r.st.textContent=""; return; }
      xs[i]=m.st==="o"?"o":m.st==="l"?"l":""; r.dot.className="gl-dot "+xs[i]; r.el.title=e[0]+" local time "+hm(m.w);
      v=m.st==="o"?(m.brk?"lunch break":"closes"):m.st==="l"?"reopens":"opens"; n=dur(m.m);
      r.st.innerHTML=v+' <span class="in">in </span>'+n; r.el.setAttribute("aria-label",e[0]+" "+(m.st==="o"?"open, ":m.st==="l"?"on lunch break, ":"closed, ")+v+" in "+n); }); }
  function tick(){ tickT=0; if(!rootVis||document.hidden) return; var now=new Date(), t=+now; sn=sunAt(t); if(!pop.hidden) fill(now);
    if(!(spinning||fling||anim)&&t-lastSky>2e4){ lastSky=t; drawSky(); }
    tickT=setTimeout(tick,pop.hidden?20000:5000-t%1000); }
  // fling: after a flick, the globe keeps turning at the finger's speed and slows down gently (friction)
  var fling=0;
  function loop(t){ raf=0; if(!visible) return; var dt=last?Math.min(64,t-last):16; last=t;
    if(fling){ lam+=fling*dt; fling*=Math.pow(0.965,dt/16); if(Math.abs(fling)<0.00010){ if(fling>0&&!sel&&!RM){ fling=0; spinning=true; } else fling=0; } draw(); }
    else if(spinning){ lam+=dt*0.00010; draw(); }
    if(spinning||anim||fling) raf=requestAnimationFrame(loop); }
  function kick(){ if(!raf&&visible){ last=0; raf=requestAnimationFrame(loop); } }
  var anim=null;
  var spinId=0;
  function spinLL(lo,la,done,T){ fling=0; var id=++spinId, l1=lo*D2R, p1=Math.max(-50*D2R,Math.min(50*D2R,la*D2R)), l0=lam, p0=phi;
    var dl=((l1-l0+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI; if(RM){ lam=l0+dl; phi=p1; draw(); if(done) done(); return; }
    var t0=performance.now(); T=T||850; anim=true;
    (function step(t){ if(id!==spinId) return; var u=Math.min(1,(t-t0)/T), e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2; lam=l0+dl*e; phi=p0+(p1-p0)*e; draw(); if(u<1) requestAnimationFrame(step); else { anim=null; if(done) done(); } })(t0); }
  function spinTo(c,done){ var k=K[c]; if(!k){ if(done) done(); return; } spinLL(k[2],k[3],done); }
  function progress(){ var n=career.filter(function(c){return seen.indexOf(c)>=0;}).length; prog.textContent=n>=career.length?"You've explored every country on the globe so far.":"Countries explored: "+n+" of "+career.length; }
  function card(p,showKind){ return '<a class="gl-card" href="'+esc(link(p[0]))+'" target="_top"><span class="gl-ava" aria-hidden="true"><img src="pics/'+esc(p[0])+'.svg" alt="" width="96" height="96" loading="lazy"></span><span class="gl-ct"><b>'+esc(p[1])+'</b><small>'+(showKind?esc(p[2].replace(/s$/,""))+' · ':'')+esc(p[7]||p[3])+'</small>'+(p[5]&&p[5]!==p[4]&&K[p[5]]?'<em>Born in '+esc(K[p[5]][0])+'</em>':'')+'</span></a>'; }
  function showPanel(c){ var k=K[c], list=by[c]||[], bh=(born[c]||[]).filter(function(p){return p[4]!==c;}), kinds={};
    list.forEach(function(p){ kinds[p[2]]=(kinds[p[2]]||0)+1; });
    var ks=["Investors","Traders","Leaders"].filter(function(x){return kinds[x];});
    var h='<div class="gl-ph"><span class="gl-flag">'+k[1]+'</span><span class="gl-pt"><b>'+esc(k[0])+'</b><small>'+(list.length?list.length+(list.length>1?" great minds":" great mind"):"Born here, made their name elsewhere")+'</small></span><button type="button" class="gl-x" aria-label="Close">×</button></div>'+(list.length?'<p class="gl-tw">What '+(THE[c]?"the ":"")+esc(k[0])+' taught the world</p>':'');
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
    root.querySelectorAll(".gl-chips button").forEach(function(b){ b.setAttribute("aria-pressed","false"); }); hint.textContent=HINT; draw(); }
  var si=-1;
  function pById(id){ for(var i=0;i<P.length;i++){ if(P[i][0]===id) return P[i]; } return null; }
  function hl(c){ sel=c||null; svg.classList.toggle("focus",!!sel); Object.keys(paths).forEach(function(i){ paths[i].classList.toggle("sel",i===sel); }); lift.classList.remove("up"); }
  function storyHTML(i){ var n=ST.length+1, bar='<div class="gl-sbar" aria-hidden="true"><i style="width:'+Math.round((i+1)/n*100)+'%"></i></div>',
      head=function(a){ return '<div class="gl-sh"><span class="gl-sy">'+a+'</span><span class="gl-sn">'+(i+1)+' of '+n+'</span><button type="button" class="gl-sx" aria-label="Stop the story">×</button></div>'+bar; };
    if(i>=ST.length){ var u="https://alienspacex.com/world-map.html#story", m="The 400-year story of great money ideas, from Amsterdam in 1609 to today, on one globe:";
      return head("Today · Earth")+'<p class="gl-sfh">'+P.length+' great minds, '+career.length+' countries</p><p class="gl-stx">The ideas kept travelling: Amsterdam to Omaha, Mumbai to Hong Kong. Which of these minds thinks like you?</p>'
        +'<div class="gl-sfin"><a class="gl-sgo" href="https://alienspacex.com/who-thinks-like-you.html" target="_top">Which one are you? ›</a><button type="button" class="gl-sb" data-st="explore">Explore a country</button></div>'
        +'<p class="gl-ssh"><span>Share the story</span><a href="https://wa.me/?text='+encodeURIComponent(m+"\n"+u)+'" target="_blank" rel="noopener">WhatsApp</a><button type="button" data-stshare="'+esc(u)+'" data-stt="'+esc(m)+'">Share ↗</button></p>'
        +'<div class="gl-snav"><button type="button" class="gl-sb" data-st="-1">‹ Back</button><button type="button" class="gl-sb gl-sre" data-st="restart">Start again</button></div>'; }
    var s=ST[i], p=pById(s[4])||[s[4],s[4],"","","","",""], href=link(s[4]);
    return head(esc(s[0])+' · '+esc(s[1]))
      +'<a class="gl-sp" href="'+esc(href)+'" target="_top"><span class="gl-ava" aria-hidden="true"><img src="pics/'+esc(p[0])+'.svg" alt="" width="96" height="96" loading="lazy"></span><span class="gl-ct"><b>'+esc(p[1])+'</b><small>'+esc(String(p[2]).replace(/s$/,""))+(p[5]&&p[5]!==p[4]&&K[p[5]]?' · born in '+esc(K[p[5]][0]):'')+'</small></span></a>'
      +'<p class="gl-stx">'+esc(s[5])+'</p>'
      +'<div class="gl-snav"><button type="button" class="gl-sb" data-st="-1"'+(i?'':' disabled')+'>‹ Back</button><a class="gl-sr" href="'+esc(href)+'" target="_top">Read more</a><button type="button" class="gl-sf" data-st="1">Next ›</button></div>'; }
  function storyGo(i){ si=Math.max(0,Math.min(ST.length,i)); storyBox.innerHTML=storyHTML(si);
    if(si<ST.length){ var s=ST[si], p=pById(s[4]); hl(p?p[4]:null); spinLL(s[2],s[3],function(){ if(sel){ void lift.getBoundingClientRect(); lift.classList.add("up"); } },1100); }
    else { hl(null); spinLL(lam0/D2R,20,null,1100); }
    draw(); }
  function storyStart(){ if(!ST.length) return; if(sel) clear(); spinning=false; fling=0; clearTimeout(idleT); if(!pop.hidden) popOpen(false); root.classList.add("gl-on"); storyBox.hidden=false; storyGo(0);
    if(!root.classList.contains("wide")){ setTimeout(function(){ try{ stage.scrollIntoView({block:"start",behavior:RM?"auto":"smooth"}); }catch(_){ stage.scrollIntoView(); } },60); }
    var f=storyBox.querySelector(".gl-sf"); if(f){ try{ f.focus({preventScroll:true}); }catch(_){ } } }
  function storyEnd(){ si=-1; spinId++; anim=null; root.classList.remove("gl-on"); storyBox.hidden=true; storyBox.innerHTML=""; hl(null); hint.textContent=HINT; draw();
    clearTimeout(idleT); if(!RM) idleT=setTimeout(function(){ if(!sel&&si<0){ spinning=true; kick(); } },2500); }
  function noOne(c){ var s=SH[c]; return (s?s.name:"That country")+": no one in the library yet"; }
  // pointer: drag to spin, tap to pick
  var down=null, moved=0, hist=[], pend=0;
  function paint(){ pend=0; draw(); }
  svg.addEventListener("pointerdown",function(e){ down={x:e.clientX,y:e.clientY,l:lam,p:phi}; moved=0; spinning=false; fling=0; clearTimeout(idleT); hist=[[performance.now(),lam]]; try{svg.setPointerCapture(e.pointerId);}catch(_){} });
  svg.addEventListener("pointermove",function(e){ if(!down) return; var dx=e.clientX-down.x, dy=e.clientY-down.y; moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));
    if(moved>5){ var w=svg.getBoundingClientRect().width||S, k=(S/w)/R; lam=down.l-dx*k; if(e.pointerType==="mouse") phi=Math.max(-60*D2R,Math.min(60*D2R,down.p+dy*k));
      var now=performance.now(); hist.push([now,lam]); while(hist.length>2&&now-hist[0][0]>100) hist.shift();
      if(!pend) pend=requestAnimationFrame(paint); } });
  function up(e){ if(!down) return; var tap=moved<=6; down=null; try{svg.releasePointerCapture(e.pointerId);}catch(_){}
    if(!tap&&!RM&&hist.length>1){ var now=performance.now(), a0=hist[0], a1=hist[hist.length-1], span=a1[0]-a0[0];
      if(span>0&&now-a1[0]<80){ var v=(a1[1]-a0[1])/span; if(Math.abs(v)>0.0004){ fling=Math.max(-0.014,Math.min(0.014,v)); kick(); } } }
    if(tap){ var t=document.elementFromPoint(e.clientX,e.clientY), g=t&&t.closest&&t.closest("[data-iso]"), c=g&&g.getAttribute("data-iso");
      if(si<0){ if(c&&(by[c]||born[c])) select(c); else if(c) hint.textContent=noOne(c); } }
    clearTimeout(idleT); if(!sel&&si<0&&!RM) idleT=setTimeout(function(){ if(!sel&&si<0){ spinning=true; kick(); } },5000); }
  svg.addEventListener("pointerup",up); svg.addEventListener("pointercancel",function(){ down=null; });
  function popOpen(on){ pop.hidden=!on; ib.setAttribute("aria-expanded",String(on)); if(on){ fill(new Date()); clearTimeout(tickT); tickT=0; tick(); } }
  document.addEventListener("pointerdown",function(e){ if(!pop.hidden&&!pop.contains(e.target)&&!ib.contains(e.target)) popOpen(false); },true);
  document.addEventListener("keydown",function(e){ if(e.key==="Escape"&&!pop.hidden){ popOpen(false); ib.focus(); } });
  root.addEventListener("keydown",function(e){ if(si<0) return; if(e.key==="ArrowRight"&&si<ST.length){ e.preventDefault(); storyGo(si+1); } else if(e.key==="ArrowLeft"&&si>0){ e.preventDefault(); storyGo(si-1); } else if(e.key==="Escape"){ storyEnd(); } });
  root.addEventListener("click",function(e){ if(e.target.closest(".gl-ib")){ popOpen(pop.hidden); return; } if(e.target.closest(".gl-popx")){ popOpen(false); return; }
    if(e.target.closest(".gl-play")){ storyStart(); return; }
    var mb=e.target.closest(".gl-mine"); if(mb){ select(mb.getAttribute("data-iso")); return; }
    if(e.target.closest(".gl-sx")){ storyEnd(); return; }
    var sb=e.target.closest("[data-st]"); if(sb){ var a=sb.getAttribute("data-st"); if(a==="explore"){ storyEnd(); return; } if(a==="restart"){ storyGo(0); return; } storyGo(si+(+a)); var nf=storyBox.querySelector(a==="1"?".gl-sf":".gl-sb:not([disabled])"); if(nf){ try{ nf.focus({preventScroll:true}); }catch(_){ } } return; }
    var shb=e.target.closest("[data-stshare]"); if(shb){ var su=shb.getAttribute("data-stshare"), stt=shb.getAttribute("data-stt");
      if(navigator.share){ navigator.share({title:"The 400-year story of great money ideas",text:stt,url:su}).catch(function(){}); return; }
      (navigator.clipboard?navigator.clipboard.writeText(su):Promise.reject()).then(function(){ shb.textContent="Link copied"; },function(){ window.prompt("Copy this link:",su); }); return; }
    var b=e.target.closest(".gl-chips button"); if(b){ select(b.getAttribute("data-iso")); return; }
    if(e.target.closest(".gl-x")){ clear(); clearTimeout(idleT); if(!RM) idleT=setTimeout(function(){ if(!sel){ spinning=true; kick(); } },2500); return; }
    var f=e.target.closest(".gl-f button"); if(f){ var k=f.getAttribute("data-k"); root.querySelectorAll(".gl-f button").forEach(function(x){ x.setAttribute("aria-pressed",String(x===f)); });
      root.querySelectorAll(".gl-list .gl-card").forEach(function(a){ a.hidden=!(k==="All"||a.getAttribute("data-k")===k); }); } });
  var IO="IntersectionObserver" in window;
  if(IO){ new IntersectionObserver(function(es){ svgVis=visible=es[0].isIntersecting&&!document.hidden; if(visible) kick(); }).observe(svg);
    new IntersectionObserver(function(es){ rootVis=es[0].isIntersecting; if(rootVis&&!tickT) tick(); }).observe(root); }
  else { svgVis=visible=rootVis=true; }
  document.addEventListener("visibilitychange",function(){ if(document.hidden){ visible=false; } else { visible=svgVis; kick(); if(!tickT) tick(); } });
  progress(); draw(); kick(); if(!IO) tick();
  /* the globe opens turned towards you, then starts its slow spin */
  if(!RM) idleT=setTimeout(function(){ if(!sel&&!down){ spinning=true; kick(); } },3500);
  function fit(){ root.classList.toggle("wide",(host.clientWidth||0)>=760); } fit(); addEventListener("resize",fit,{passive:true});
  if(opt.autostory&&ST.length) storyStart(); else if(opt.select&&K[opt.select]) select(opt.select);
}
window.AGGlobe={mount:mount};
})();
