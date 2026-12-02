/* The Alien's Guide to Earth: "Explore by country" globe, with live day and night, local times and a markets clock.
   Hand-drawn orthographic projection in SVG (no libraries). Outlines: Natural Earth 1:110m, public domain.
   Sun position: NOAA's published approximation. Everything is worked out on this device: no location is asked for or sent.
   AGGlobe.mount(el, {data: url, link: id => href}) */
(function(){
if(window.AGGlobe) return;
var NS="http://www.w3.org/2000/svg", D2R=Math.PI/180, TAU=2*Math.PI, S=400, R=182, CX=200, CY=200;
var RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function el(tag,attrs){var e=document.createElementNS(NS,tag);for(var k in attrs)e.setAttribute(k,attrs[k]);return e;}
function store(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");localStorage.setItem(k,JSON.stringify(v));}catch(_){return null;}}
/* ---- clocks: the phone's own clock and the browser's built-in time-zone tables ---- */
var AL=[["Asia/Kolkata","Asia/Calcutta"],["Europe/Kyiv","Europe/Kiev"],["America/Nuuk","America/Godthab"],["Asia/Ho_Chi_Minh","Asia/Saigon"],["Asia/Kathmandu","Asia/Katmandu"],["Asia/Yangon","Asia/Rangoon"],["America/Argentina/Buenos_Aires","America/Buenos_Aires"],["Asia/Ulaanbaatar","Asia/Ulan_Bator"],["Asia/Dhaka","Asia/Dacca"]];
var FM={}, WD={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
function alias(z){ for(var i=0;i<AL.length;i++){ if(AL[i][0]===z) return AL[i][1]; if(AL[i][1]===z) return AL[i][0]; } return ""; }
function fmt(z){ if(!(z in FM)){ FM[z]=null; [z,alias(z)].some(function(x){ if(!x) return false; try{ FM[z]=new Intl.DateTimeFormat("en-US",{timeZone:x,hourCycle:"h23",weekday:"short",year:"numeric",month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}); return true; }catch(_){ return false; } }); } return FM[z]; }
function wall(z,d){ var f=fmt(z), o={}; if(!f) return null; f.formatToParts(d).forEach(function(p){ o[p.type]=p.value; }); return {wd:WD[o.weekday],y:+o.year,mo:+o.month,d:+o.day,h:+o.hour%24,mi:+o.minute,s:+o.second}; }
function tzOff(z,d){ var w=wall(z,d); return w?Math.round((Date.UTC(w.y,w.mo-1,w.d,w.h,w.mi,w.s)-Math.floor(d/1000)*1000)/6e4):0; }
function mine(d){ return {h:d.getHours(),mi:d.getMinutes(),s:d.getSeconds(),y:d.getFullYear(),mo:d.getMonth()+1,d:d.getDate()}; }
function p2(n){ return (n<10?"0":"")+n; }
function hm(w){ return p2(w.h)+":"+p2(w.mi); }
function hms(w){ return hm(w)+":"+p2(w.s); }
function dur(m){ m=Math.max(1,Math.round(m)); var d=Math.floor(m/1440), h=Math.floor(m%1440/60), x=m%60; return d?d+"d "+h+"h":h?h+"h "+p2(x)+"m":x+"m"; }
/* ---- the sun (NOAA approximation, good to about a minute) ---- */
function sunAt(t){ var d=new Date(t), y0=Date.UTC(d.getUTCFullYear(),0,1), g=TAU/365*((t-y0)/864e5-.5),
  eq=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g)),
  dec=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g),
  um=(t-Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()))/6e4, lon=-(um+eq-720)/4;
  return {dec:dec, lon:(((lon+540)%360+360)%360-180)*D2R, eq:eq}; }
var H0=Math.sin(-.833*D2R), H6=Math.sin(-6*D2R);
function sinAlt(sn,l,p){ return Math.sin(p)*Math.sin(sn.dec)+Math.cos(p)*Math.cos(sn.dec)*Math.cos(l-sn.lon); }
function phase(sn,l,p){ var a=sinAlt(sn,l,p); return a>H0?"daytime":a>H6?"twilight":"night"; }
function riseSet(l,p,y,mo,d){ var b=Date.UTC(y,mo-1,d), sn=sunAt(b+432e5), ld=l/D2R,
  c=Math.cos(90.833*D2R)/(Math.cos(p)*Math.cos(sn.dec))-Math.tan(p)*Math.tan(sn.dec);
  if(c>1) return "down"; if(c<-1) return "up"; var ha=Math.acos(c)/D2R;
  return [b+(720-4*(ld+ha)-sn.eq)*6e4, b+(720-4*(ld-ha)-sn.eq)*6e4]; }
function nextSun(l,p,now){ var t=+now, L=mine(now), r=riseSet(l,p,L.y,L.mo,L.d);
  if(!Array.isArray(r)) return {k:r}; if(t<r[0]) return {k:"Sunrise",at:r[0]}; if(t<r[1]) return {k:"Sunset",at:r[1]};
  L=mine(new Date(t+864e5)); r=riseSet(l,p,L.y,L.mo,L.d); return Array.isArray(r)?{k:"Sunrise",at:r[0]}:{k:r}; }
/* ---- places ---- */
var PF={A:"Africa/",S:"Asia/",E:"Europe/",M:"America/",P:"Pacific/",I:"Indian/",T:"Atlantic/",U:"Australia/"};
function zf(s){ return PF[s[0]]&&s[1]==="/"?PF[s[0]]+s.slice(2):s; }
var ZONE={};
"FJI P/Fiji,TZA A/Dar_es_Salaam,ESH A/El_Aaiun,CAN M/Toronto,USA M/New_York,KAZ S/Almaty,UZB S/Tashkent,PNG P/Port_Moresby,IDN S/Jakarta,ARG M/Argentina/Buenos_Aires,CHL M/Santiago,COD A/Kinshasa,SOM A/Mogadishu,KEN A/Nairobi,SDN A/Khartoum,TCD A/Ndjamena,HTI M/Port-au-Prince,DOM M/Santo_Domingo,RUS E/Moscow,BHS M/Nassau,FLK T/Stanley,NOR E/Oslo,GRL M/Nuuk,TLS S/Dili,ZAF A/Johannesburg,LSO A/Maseru,MEX M/Mexico_City,URY M/Montevideo,BRA M/Sao_Paulo,BOL M/La_Paz,PER M/Lima,COL M/Bogota,PAN M/Panama,CRI M/Costa_Rica,NIC M/Managua,HND M/Tegucigalpa,SLV M/El_Salvador,GTM M/Guatemala,BLZ M/Belize,VEN M/Caracas,GUY M/Guyana,SUR M/Paramaribo,FRA E/Paris,ECU M/Guayaquil,PRI M/Puerto_Rico,JAM M/Jamaica,CUB M/Havana,ZWE A/Harare,BWA A/Gaborone,NAM A/Windhoek,SEN A/Dakar,MLI A/Bamako,MRT A/Nouakchott,BEN A/Porto-Novo,NER A/Niamey,NGA A/Lagos,CMR A/Douala,TGO A/Lome,GHA A/Accra,CIV A/Abidjan,GIN A/Conakry,GNB A/Bissau,LBR A/Monrovia,SLE A/Freetown,BFA A/Ouagadougou,CAF A/Bangui,COG A/Brazzaville,GAB A/Libreville,GNQ A/Malabo,ZMB A/Lusaka,MWI A/Blantyre,MOZ A/Maputo,SWZ A/Mbabane,AGO A/Luanda,BDI A/Bujumbura,ISR S/Jerusalem,LBN S/Beirut,MDG I/Antananarivo,PSE S/Hebron,GMB A/Banjul,TUN A/Tunis,DZA A/Algiers,JOR S/Amman,ARE S/Dubai,QAT S/Qatar,KWT S/Kuwait,IRQ S/Baghdad,OMN S/Muscat,VUT P/Efate,KHM S/Phnom_Penh,THA S/Bangkok,LAO S/Vientiane,MMR S/Yangon,VNM S/Ho_Chi_Minh,PRK S/Pyongyang,KOR S/Seoul,MNG S/Ulaanbaatar,IND S/Kolkata,BGD S/Dhaka,BTN S/Thimphu,NPL S/Kathmandu,PAK S/Karachi,AFG S/Kabul,TJK S/Dushanbe,KGZ S/Bishkek,TKM S/Ashgabat,IRN S/Tehran,SYR S/Damascus,ARM S/Yerevan,SWE E/Stockholm,BLR E/Minsk,UKR E/Kyiv,POL E/Warsaw,AUT E/Vienna,HUN E/Budapest,MDA E/Chisinau,ROU E/Bucharest,LTU E/Vilnius,LVA E/Riga,EST E/Tallinn,DEU E/Berlin,BGR E/Sofia,GRC E/Athens,TUR E/Istanbul,ALB E/Tirane,HRV E/Zagreb,CHE E/Zurich,LUX E/Luxembourg,BEL E/Brussels,NLD E/Amsterdam,PRT E/Lisbon,ESP E/Madrid,IRL E/Dublin,NCL P/Noumea,SLB P/Guadalcanal,NZL P/Auckland,AUS U/Sydney,LKA S/Colombo,CHN S/Shanghai,TWN S/Taipei,ITA E/Rome,DNK E/Copenhagen,GBR E/London,ISL T/Reykjavik,AZE S/Baku,GEO S/Tbilisi,PHL S/Manila,MYS S/Kuala_Lumpur,BRN S/Brunei,SVN E/Ljubljana,FIN E/Helsinki,SVK E/Bratislava,CZE E/Prague,ERI A/Asmara,JPN S/Tokyo,PRY M/Asuncion,YEM S/Aden,SAU S/Riyadh,CYP S/Nicosia,MAR A/Casablanca,EGY A/Cairo,LBY A/Tripoli,ETH A/Addis_Ababa,DJI A/Djibouti,SOL A/Mogadishu,UGA A/Kampala,RWA A/Kigali,BIH E/Sarajevo,MKD E/Skopje,SRB E/Belgrade,MNE E/Podgorica,KOS E/Belgrade,TTO M/Port_of_Spain,SSD A/Juba"
  .split(",").forEach(function(x){ var a=x.split(" "); ZONE[a[0]]=zf(a[1]); });
/* countries that span several time zones: times are given for the capital */
var CAP={USA:[-77,38.9,"Washington DC"],CAN:[-75.7,45.4,"Ottawa"],MEX:[-99.1,19.4,"Mexico City"],BRA:[-47.9,-15.8,"Brasília"],RUS:[37.6,55.8,"Moscow"],IDN:[106.8,-6.2,"Jakarta"],AUS:[149.1,-35.3,"Canberra"],COD:[15.3,-4.3,"Kinshasa"],MNG:[106.9,47.9,"Ulaanbaatar"],GRL:[-51.7,64.2,"Nuuk"]};
/* time zones that are not a country's main zone, with a rough spot for each */
var ZX={};
"M/New_York -74 40.7;M/Toronto -79.4 43.7;M/Sao_Paulo -46.6 -23.5;U/Sydney 151.2 -33.9;M/Chicago -87.6 41.9;M/Denver -105 39.7;M/Phoenix -112.1 33.4;M/Los_Angeles -118.2 34.1;M/Anchorage -149.9 61.2;P/Honolulu -157.9 21.3;M/Vancouver -123.1 49.3;M/Edmonton -113.5 53.5;M/Winnipeg -97.1 49.9;M/Regina -104.6 50.4;M/Halifax -63.6 44.6;M/St_Johns -52.7 47.6;M/Detroit -83 42.3;M/Indiana/Indianapolis -86.2 39.8;M/Kentucky/Louisville -85.8 38.3;M/Boise -116.2 43.6;M/Tijuana -117 32.5;M/Monterrey -100.3 25.7;M/Cancun -86.8 21.2;M/Chihuahua -106.1 28.6;M/Hermosillo -111 29.1;M/Mazatlan -106.4 23.2;M/Merida -89.6 21;M/Manaus -60 -3.1;M/Fortaleza -38.5 -3.7;M/Recife -34.9 -8;M/Bahia -38.5 -13;M/Belem -48.5 -1.5;M/Cuiaba -56.1 -15.6;M/Campo_Grande -54.6 -20.4;M/Porto_Velho -63.9 -8.8;M/Rio_Branco -67.8 -10;M/Argentina/Cordoba -64.2 -31.4;M/Argentina/Mendoza -68.8 -32.9;M/Punta_Arenas -70.9 -53.2;M/Cayenne -52.3 4.9;M/Barbados -59.6 13.1;M/Martinique -61 14.6;M/Guadeloupe -61.5 16.2;M/Curacao -68.9 12.1;M/Aruba -70 12.5;M/Cayman -81.4 19.3;S/Hong_Kong 114.2 22.3;S/Singapore 103.8 1.35;S/Macau 113.5 22.2;S/Makassar 119.4 -5.1;S/Jayapura 140.7 -2.5;S/Pontianak 109.3 0;S/Bahrain 50.6 26.2;S/Chongqing 106.5 29.6;S/Urumqi 87.6 43.8;S/Hovd 91.6 48;S/Yekaterinburg 60.6 56.8;S/Omsk 73.4 55;S/Novosibirsk 82.9 55;S/Krasnoyarsk 92.9 56;S/Irkutsk 104.3 52.3;S/Yakutsk 129.7 62;S/Vladivostok 131.9 43.1;S/Magadan 150.8 59.6;S/Kamchatka 158.6 53;S/Samarkand 67 39.7;S/Qostanay 63.6 53.2;S/Aqtobe 57.2 50.3;S/Atyrau 51.9 47.1;S/Oral 51.4 51.2;S/Aqtau 51.2 43.6;S/Qyzylorda 65.5 44.8;S/Famagusta 33.9 35.1;E/Samara 50.1 53.2;E/Kaliningrad 20.5 54.7;E/Volgograd 44.5 48.7;E/Monaco 7.4 43.7;E/Malta 14.5 35.9;E/Andorra 1.5 42.5;E/Gibraltar -5.35 36.1;E/Belfast -5.9 54.6;T/Canary -15.4 28.1;T/Azores -25.7 37.7;T/Madeira -16.9 32.6;T/Bermuda -64.8 32.3;T/Cape_Verde -23.5 15;T/Faroe -6.8 62;U/Melbourne 145 -37.8;U/Brisbane 153 -27.5;U/Adelaide 138.6 -34.9;U/Perth 115.9 -32;U/Darwin 130.8 -12.5;U/Hobart 147.3 -42.9;P/Guam 144.8 13.4;P/Tahiti -149.6 -17.6;P/Apia -171.8 -13.8;P/Tongatapu -175.2 -21.1;P/Tarawa 173 1.4;A/Lubumbashi 27.5 -11.7;A/Ceuta -5.3 35.9;I/Mauritius 57.5 -20.2;I/Maldives 73.5 4.2;I/Reunion 55.5 -21.1;I/Mahe 55.5 -4.6;I/Comoro 43.3 -11.7"
  .split(";").forEach(function(x){ var a=x.split(" "); ZX[zf(a[0])]=[+a[1],+a[2]]; });
/* big cities, for the night lights */
var CI=("139.7 35.7;135.5 34.7;136.9 35.2;130.4 33.6;141.4 43.1;127 37.6;129 35.2;125.7 39;116.4 39.9;117.2 39.1;121.5 31.2;120.2 30.3;118.8 32.1;113.3 23.1;114.1 22.5;114.2 22.3;106.5 29.6;104.1 30.7;114.3 30.6;108.9 34.3;123.4 41.8;126.6 45.8;102.7 25;113.6 34.7;113 28.2;120.4 36.1;87.6 43.8;103.8 36.1;121.5 25;121 14.6;123.9 10.3;105.8 21;106.7 10.8;100.5 13.8;96.2 16.8;104.9 11.6;101.7 3.1;103.8 1.35;106.8 -6.2;107.6 -6.9;112.7 -7.3;98.7 3.6;119.4 -5.1;90.4 23.8;91.8 22.3;88.4 22.6;85.1 25.6;77.2 28.6;75.8 26.9;80.9 26.8;72.6 23;72.9 19.1;73.9 18.5;78.5 17.4;77.6 13;80.3 13.1;79.9 6.9;85.3 27.7;67 24.9;74.3 31.5;73 33.7;69.2 34.5;69.3 41.3;76.9 43.2;51.4 35.7;59.6 36.3;44.4 33.3;46.7 24.7;39.2 21.5;55.3 25.2;51.5 25.3;48 29.4;29 41;32.9 39.9;34.8 32.1;35.9 32;49.9 40.4;44.8 41.7;"
 +"-0.1 51.5;-2.2 53.5;-1.9 52.5;-4.3 55.9;-6.3 53.3;2.35 48.86;4.8 45.8;5.4 43.3;-3.7 40.4;2.2 41.4;-9.1 38.7;12.5 41.9;9.2 45.5;14.3 40.9;13.4 52.5;10 53.6;11.6 48.1;8.7 50.1;7 50.9;4.9 52.4;4.4 50.8;8.5 47.4;16.4 48.2;14.4 50.1;21 52.2;19 47.5;26.1 44.4;20.5 44.8;23.3 42.7;23.7 38;18.1 59.3;10.8 59.9;12.6 55.7;25 60.2;37.6 55.8;30.3 59.9;49.1 55.8;30.5 50.5;36.2 50;27.6 53.9;60.6 56.8;82.9 55;"
 +"31.2 30;29.9 31.2;32.5 15.6;38.7 9;36.8 -1.3;32.6 0.3;39.3 -6.8;15.3 -4.3;13.2 -8.8;3.4 6.5;7.5 9.1;8.5 12;-0.2 5.6;-4 5.3;-17.4 14.7;-8 12.6;9.7 4.1;-7.6 33.6;3.1 36.8;10.2 36.8;28 -26.2;18.4 -33.9;31 -29.9;31 -17.8;28.3 -15.4;32.6 -26;47.5 -18.9;"
 +"-74 40.7;-75.2 40;-77 38.9;-71.1 42.4;-84.4 33.7;-80.2 25.8;-87.6 41.9;-83 42.3;-93.3 45;-95.4 29.8;-96.8 32.8;-105 39.7;-112.1 33.4;-118.2 34.1;-122.4 37.8;-122.3 47.6;-79.4 43.7;-73.6 45.5;-123.1 49.3;-114.1 51;-99.1 19.4;-103.3 20.7;-100.3 25.7;-82.4 23.1;-69.9 18.5;-90.5 14.6;-74.1 4.7;-75.6 6.2;-66.9 10.5;-78.5 -0.2;-77 -12;-68.1 -16.5;-70.7 -33.4;-58.4 -34.6;-64.2 -31.4;-56.2 -34.9;-57.6 -25.3;-46.6 -23.5;-43.2 -22.9;-43.9 -19.9;-47.9 -15.8;-38.5 -13;-34.9 -8;-38.5 -3.7;-51.2 -30;-60 -3.1;"
 +"151.2 -33.9;145 -37.8;153 -27.5;115.9 -32;138.6 -34.9;174.8 -36.8").split(";").map(function(x){ var a=x.split(" "); return [a[0]*D2R,a[1]*D2R]; });
/* stock exchanges, regular hours in local minutes, checked on each exchange's own website (Dec 2026); holidays not included */
var EX=[["ASX","Sydney","Australia/Sydney",151.21,-33.87,[[600,960]]],["TSE","Tokyo","Asia/Tokyo",139.77,35.68,[[540,690],[750,930]]],["SSE","Shanghai","Asia/Shanghai",121.5,31.23,[[570,690],[780,900]]],["HKEX","Hong Kong","Asia/Hong_Kong",114.16,22.28,[[570,720],[780,960]]],["NSE","Mumbai","Asia/Kolkata",72.86,19.06,[[555,930]]],["JSE","Johannesburg","Africa/Johannesburg",28.05,-26.1,[[540,1020]]],["Xetra","Frankfurt","Europe/Berlin",8.68,50.11,[[540,1050]]],["Euronext","Paris","Europe/Paris",2.35,48.87,[[540,1050]]],["LSE","London","Europe/London",-0.09,51.51,[[480,990]]],["B3","São Paulo","America/Sao_Paulo",-46.63,-23.55,null],["NYSE","New York","America/New_York",-74.01,40.71,[[570,960]]],["TSX","Toronto","America/Toronto",-79.38,43.65,[[570,960]]]];
function mkt(e,now,nyDst){ var w=wall(e[2],now); if(!w) return null;
  /* B3 moves its close with US daylight saving: 17:00 while New York is on summer time, 18:00 (closing call) otherwise */
  var ss=e[5]||[[600,nyDst?1020:1080]], t=w.h*60+w.mi+w.s/60, wk=w.wd>0&&w.wd<6, i, m, d;
  if(wk) for(i=0;i<ss.length;i++){ if(t>=ss[i][0]&&t<ss[i][1]) return {st:"o",m:ss[i][1]-t,w:w,brk:i<ss.length-1}; if(i<ss.length-1&&t>=ss[i][1]&&t<ss[i+1][0]) return {st:"l",m:ss[i+1][0]-t,w:w}; }
  if(wk&&t<ss[0][0]) m=ss[0][0]-t; else { m=1440-t+ss[0][0]; d=(w.wd+1)%7; while(d===0||d===6){ m+=1440; d=(d+1)%7; } }
  return {st:"c",m:m,w:w}; }
function ocean(lo,la){ if(la<-60) return "Southern Ocean"; if(la>66) return "Arctic Ocean";
  if(la>=17?(lo>-98&&lo<20):la>=8?(lo>-84&&lo<20):(lo>-70&&lo<20)) return "Atlantic Ocean";
  if((lo>=20&&lo<100&&la<30)||(lo>=100&&lo<147&&la<-8&&!(lo>=128&&la>-12))) return "Indian Ocean";
  return "Pacific Ocean"; }
var HINT="Tap a green country, or spin the globe";
var CSS='.gl{--gl-acc:#2e6b4f;--gl-land:#dfe4dc;--gl-has:#9fd4b4;--gl-hasS:#2e6b4f;--gl-o1:#f4f9ff;--gl-o2:#cfe1f3;--gl-card:#fff;--gl-ink:#1f2328;--gl-mut:#5f6368;--gl-rule:#e3e5e8;--gl-night:#10224a;--gl-no:.11;--gl-me:#c2410c;--gl-halo:#fff;text-align:left;container-type:inline-size}'
+'@media (prefers-color-scheme:dark){.gl{--gl-acc:#7fcfa6;--gl-land:#2b3431;--gl-has:#2f7a52;--gl-hasS:#9fe0bd;--gl-o1:#13223a;--gl-o2:#0a1322;--gl-card:#1b2023;--gl-ink:#eef0f3;--gl-mut:#a3a8b0;--gl-rule:#2a302c;--gl-night:#000;--gl-no:.2;--gl-me:#fb923c;--gl-halo:#0b1322}}'
+'.gl-g{display:grid;grid-template-columns:minmax(0,1fr);grid-template-areas:"stage" "strip" "hint" "chips" "prog" "panel" "earth" "mkts";column-gap:12px}.gl-g>*{min-width:0}'
+'.gl-stage{grid-area:stage;position:relative;width:100%;max-width:360px;margin:0 auto;aspect-ratio:1/1}.gl-wait,.gl-fail{text-align:center;color:var(--gl-mut,#5f6368);padding:40px 0}'
+'.gl-svg{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}'
+'.gl-svg:active{cursor:grabbing}.gl-o1{stop-color:var(--gl-o1)}.gl-o2{stop-color:var(--gl-o2)}'
+'.gl-atmo{fill:none;stroke:var(--gl-has);stroke-opacity:.35;stroke-width:6;filter:blur(3px)}.gl-stars{display:none}'
+'.gl-grat{fill:none;stroke:var(--gl-mut);stroke-opacity:.16;stroke-width:.6}'
+'.gl-land path{fill:var(--gl-land);stroke:var(--gl-card);stroke-width:.5;transition:opacity .35s,fill .35s}'
+'.gl-land path.has{fill:var(--gl-has);stroke:var(--gl-hasS);stroke-width:.6;cursor:pointer}.gl-land path.born{fill:var(--gl-land);stroke:var(--gl-hasS);stroke-dasharray:2 2;cursor:pointer}'
+'.gl-svg.focus .gl-land path:not(.sel){opacity:.45}.gl-land path.sel{fill:var(--gl-acc)}'
+'.gl-night path{fill:var(--gl-night);fill-opacity:var(--gl-no)}.gl-night,.gl-lights,.gl-mark{pointer-events:none}.gl-l1{fill:#ffd36b;opacity:.6}.gl-l2{fill:#ffe7a3}'
+'.gl-sun circle{fill:#f7b500;stroke:var(--gl-halo);stroke-width:1.5}.gl-sun path{stroke:#f7b500;stroke-width:1.8;stroke-linecap:round}'
+'.gl-me circle{fill:none;stroke:var(--gl-me);stroke-width:1.6;stroke-dasharray:3 2}.gl-me circle.d{fill:var(--gl-me);stroke:var(--gl-halo);stroke-width:1;stroke-dasharray:none}.gl-me text{font:700 10px system-ui,sans-serif;fill:var(--gl-me);paint-order:stroke;stroke:var(--gl-halo);stroke-width:3px;stroke-linejoin:round}'
+'.gl-ex circle{fill:#9aa0a6;stroke:var(--gl-halo);stroke-width:1.2}.gl-ex circle.o{fill:#22a35a}.gl-ex circle.l{fill:#e2a23b}'
+'.gl-lift{fill:var(--gl-acc);stroke:#fff;stroke-width:1;transform:scale(1);transition:transform .5s cubic-bezier(.2,1.5,.4,1);pointer-events:none}.gl-lift.up{transform:scale(1.14)}'
+'.gl-pin circle{fill:#f2c94c;stroke:#fff;stroke-width:2}.gl-pin text{font:700 11px system-ui,sans-serif;fill:#1f2328;text-anchor:middle;pointer-events:none}.gl-pin{cursor:pointer}.gl-pin.on circle{fill:#fff;stroke:var(--gl-acc)}.gl-pin.bp circle{fill:none;stroke:#e0b100;stroke-width:2;stroke-dasharray:2 2}'
+'.gl-strip{grid-area:strip;text-align:center;margin:6px 0 0;font-size:.82rem;line-height:1.5;color:var(--gl-mut);font-variant-numeric:tabular-nums}.gl-strip span{display:block}.gl-strip b{color:var(--gl-ink);font-weight:600}'
+'.gl-hint{grid-area:hint;text-align:center;font-size:.86rem;color:var(--gl-mut);margin:6px 0 10px;min-height:1.3em}'
+'.gl-chips{grid-area:chips;display:flex;gap:8px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none;-webkit-overflow-scrolling:touch}.gl-chips::-webkit-scrollbar{display:none}'
+'.gl-chips button,.gl-f button{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 13px;border-radius:999px;border:1px solid var(--gl-rule);background:var(--gl-card);color:var(--gl-ink);font:600 .88rem system-ui,sans-serif;cursor:pointer;white-space:nowrap}'
+'.gl-chips button b,.gl-f button b{font-weight:700;color:var(--gl-acc)}.gl-chips button[aria-pressed=true],.gl-f button[aria-pressed=true]{background:var(--gl-acc);border-color:var(--gl-acc);color:#fff}.gl-chips button[aria-pressed=true] b,.gl-f button[aria-pressed=true] b{color:#fff}'
+'@media (prefers-color-scheme:dark){.gl-chips button[aria-pressed=true],.gl-f button[aria-pressed=true]{color:#0f1512}.gl-chips button[aria-pressed=true] b,.gl-f button[aria-pressed=true] b{color:#0f1512}.gl-stars{display:inline;fill:#cfd8e6}.gl-atmo{stroke:#5b8fd9;stroke-opacity:.45}.gl-ex circle{fill:#6b7280}}'
+'.gl-prog{grid-area:prog;text-align:center;font-size:.8rem;color:var(--gl-mut);margin:4px 0 0}'
+'.gl-panel{grid-area:panel;display:grid;grid-template-rows:0fr;transition:grid-template-rows .42s cubic-bezier(.2,.7,.2,1)}.gl-panel.open{grid-template-rows:1fr}.gl-pw{min-height:0}'
+'.gl-panel>div{overflow:hidden;min-height:0;opacity:0;transform:translateY(14px);transition:opacity .35s ease .05s,transform .4s ease}.gl-panel.open>div{opacity:1;transform:none}'
+'.gl-ph{display:flex;align-items:center;gap:12px;margin:14px 0 10px;padding-top:12px;border-top:1px solid var(--gl-rule)}.gl-flag{font-size:2rem;line-height:1}.gl-pt{flex:1;display:flex;flex-direction:column}.gl-pt b{font:700 1.2rem Newsreader,Georgia,serif;color:var(--gl-ink)}.gl-pt small{color:var(--gl-mut);font-size:.84rem}.gl-pt small.gl-lt{color:var(--gl-acc);font-weight:600;font-size:.8rem;font-variant-numeric:tabular-nums;margin-top:2px}'
+'.gl-x{width:40px;height:40px;border-radius:50%;border:1px solid var(--gl-rule);background:var(--gl-card);color:var(--gl-ink);font-size:1.3rem;line-height:1;cursor:pointer}'
+'.gl-f{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 10px}.gl-list,.gl-bh{display:grid;gap:8px}.gl-bh{margin-top:14px}.gl-bht{font-size:.74rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--gl-mut)}'
+'.gl-card{display:flex;gap:12px;align-items:flex-start;padding:11px 12px;border:1px solid var(--gl-rule);border-radius:12px;background:var(--gl-card);color:var(--gl-ink);text-decoration:none}.gl-card[hidden]{display:none}'
+'.gl-ava{flex:none;width:40px;height:40px;border-radius:50%;border:2px solid var(--gl-acc);color:var(--gl-acc);display:flex;align-items:center;justify-content:center;font:700 .8rem system-ui,sans-serif}'
+'.gl-ct{display:flex;flex-direction:column;gap:2px;min-width:0}.gl-ct b{font-size:1rem}.gl-ct small{font-size:.84rem;line-height:1.4;color:var(--gl-mut)}.gl-ct em{font-style:normal;font-size:.76rem;font-weight:600;color:var(--gl-acc)}'
+'.gl-side{margin-top:14px;padding:12px 14px;border:1px solid var(--gl-rule);border-radius:14px;background:var(--gl-card);color:var(--gl-ink);font-size:.84rem;align-self:start}.gl-earth{grid-area:earth}.gl-mkts{grid-area:mkts}'
+'.gl-side h3{margin:0 0 8px;font:700 .72rem system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:var(--gl-mut)}'
+'.gl-big{font:600 1.6rem/1.15 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-variant-numeric:tabular-nums;letter-spacing:-.02em}.gl-cap{margin:2px 0 8px;font-size:.74rem;color:var(--gl-mut)}'
+'.gl-kv{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:6px 0;border-top:1px solid var(--gl-rule)}.gl-kv span{color:var(--gl-mut);white-space:nowrap}.gl-kv b{font-weight:600;text-align:right;font-variant-numeric:tabular-nums}'
+'.gl-note{margin:8px 0 0;font-size:.72rem;line-height:1.4;color:var(--gl-mut)}.gl-mo{margin:0 0 6px;font-weight:600}'
+'.gl-mk{display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px;padding:5px 0;border-top:1px solid var(--gl-rule)}.gl-mk b{flex:1 1 auto;font-weight:600}.gl-mk em{font-style:normal;font-weight:400;color:var(--gl-mut);font-size:.76rem}'
+'.gl-ms{margin-left:auto;white-space:nowrap;color:var(--gl-mut);font-size:.78rem;font-variant-numeric:tabular-nums}'
+'.gl-dot{flex:none;width:9px;height:9px;border-radius:50%;background:#9aa0a6}.gl-dot.o{background:#22a35a;box-shadow:0 0 0 3px rgba(34,163,90,.2)}.gl-dot.l{background:#e2a23b}'
+'@container (min-width:600px){.gl-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"stage stage" "strip strip" "hint hint" "chips chips" "prog prog" "panel panel" "earth mkts"}.gl-side{padding:12px;font-size:.8rem}}'
+'@container (min-width:760px){.gl-g{grid-template-columns:minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr);grid-template-areas:"earth stage mkts" "hint hint hint" "chips chips chips" "prog prog prog" "panel panel panel";align-items:center}.gl-strip{display:none}.gl-stage{max-width:440px}.gl-side{margin-top:0;align-self:center;padding:12px;font-size:.8rem}.gl-hint{margin-top:10px}}'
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
  var shapes=G.c.map(function(c){ return {iso:c[0], name:c[1], rings:c[2].map(function(f){ var o=[]; for(var i=0;i<f.length;i+=2) o.push([f[i]/10*D2R, f[i+1]/10*D2R]); return o; })}; }), SH={};
  shapes.forEach(function(s){ SH[s.iso]=s; });
  var seen=store("ag_globe_seen")||[];
  /* where a country "is" for its clock and sun times: the capital for multi-zone countries, else its centre */
  function placeOf(c){ if(CAP[c]) return [CAP[c][0]*D2R,CAP[c][1]*D2R]; if(K[c]) return [K[c][2]*D2R,K[c][3]*D2R]; var s=SH[c]; if(!s) return null;
    var b=s.rings[0], x=0, y=0; s.rings.forEach(function(r){ if(r.length>b.length) b=r; }); b.forEach(function(q){ x+=q[0]; y+=q[1]; }); return [x/b.length,y/b.length]; }
  /* "you are here": a rough spot from the phone's time-zone setting, worked out here and never sent anywhere */
  var me=(function(){ var z=""; try{ z=Intl.DateTimeFormat().resolvedOptions().timeZone||""; }catch(_){}
    var a=alias(z), hit=ZX[z]||ZX[a], c, q;
    if(!hit&&z) for(c in ZONE){ if(ZONE[c]===z||(a&&ZONE[c]===a)){ q=placeOf(c); if(q) hit=[q[0]/D2R,q[1]/D2R]; break; } }
    return hit?{l:hit[0]*D2R,p:hit[1]*D2R}:{l:-new Date().getTimezoneOffset()/4*D2R,p:15*D2R,rough:true}; })();
  host.innerHTML='<div class="gl"><div class="gl-g"><div class="gl-stage"></div>'
   +'<p class="gl-strip"><span class="gl-s1"></span><span class="gl-s2"></span></p>'
   +'<p class="gl-hint" aria-live="polite">'+HINT+'</p>'
   +'<div class="gl-chips" role="group" aria-label="Countries">'+career.map(function(c){return '<button type="button" data-iso="'+c+'"><span>'+K[c][1]+'</span>'+esc(K[c][0])+' <b>'+by[c].length+'</b></button>';}).join("")+'</div>'
   +'<p class="gl-prog"></p><div class="gl-panel" aria-live="polite"><div class="gl-pw"></div></div>'
   +'<section class="gl-side gl-earth" aria-label="Right now on Earth"><h3>Right now on Earth</h3><div class="gl-big gl-t1">--:--:--</div><p class="gl-cap">Your time, from your phone’s clock</p>'
   +'<div class="gl-kv"><span>UTC</span><b class="gl-t2"></b></div>'+(me.rough?'':'<div class="gl-kv"><span>Near you</span><b class="gl-t3"></b></div>')
   +'<div class="gl-kv"><span>Sun overhead</span><b class="gl-t4"></b></div><div class="gl-kv"><span>Big cities in daylight</span><b class="gl-t5"></b></div>'
   +'<p class="gl-note">Half of Earth is always in sunlight; the shadow shows the other half. '+(me.rough?'':'The ring marked “you” is a rough guess made on this device from its time zone. ')+'No location is asked for or sent.</p></section>'
   +'<section class="gl-side gl-mkts" aria-label="Stock markets right now"><h3>Markets right now</h3><p class="gl-mo"></p><div class="gl-ml">'
   +EX.map(function(e){ return '<div class="gl-mk"><i class="gl-dot"></i><b>'+esc(e[1])+' <em>'+e[0]+'</em></b><small class="gl-ms"></small></div>'; }).join("")+'</div>'
   +'<p class="gl-note">Regular trading hours, from each exchange’s own website. Holidays and half-days are not shown. Countdowns use your phone’s clock.</p></section></div></div>';
  var root=host.querySelector(".gl"), stage=root.querySelector(".gl-stage"), hint=root.querySelector(".gl-hint"), prog=root.querySelector(".gl-prog"), panel=root.querySelector(".gl-panel"), pin=panel.firstChild;
  function q1(s){ return root.querySelector(s); }
  var T={t1:q1(".gl-t1"),t2:q1(".gl-t2"),t3:q1(".gl-t3"),t4:q1(".gl-t4"),t5:q1(".gl-t5"),mo:q1(".gl-mo"),s1:q1(".gl-s1"),s2:q1(".gl-s2")};
  var rows=[].map.call(root.querySelectorAll(".gl-mk"),function(r){ return {el:r,dot:r.querySelector(".gl-dot"),st:r.querySelector(".gl-ms")}; });
  var svg=el("svg",{viewBox:"0 0 "+S+" "+S,class:"gl-svg",role:"img","aria-label":"Globe showing the countries of the great minds in this library, with today's daylight and night"});
  var stars="", sd=11, i; function rnd(){ sd=sd*16807%2147483647; return sd/2147483647; }
  for(i=0;i<170;i++){ var sx=rnd()*S, sy=rnd()*S, sr=rnd()*.8+.35; if(Math.hypot(sx-CX,sy-CY)>R+16) stars+='<circle cx="'+sx.toFixed(1)+'" cy="'+sy.toFixed(1)+'" r="'+sr.toFixed(2)+'" opacity="'+(rnd()*.6+.3).toFixed(2)+'"/>'; }
  svg.innerHTML='<defs><radialGradient id="glOcean" cx="40%" cy="35%" r="70%"><stop offset="0" class="gl-o1"/><stop offset="1" class="gl-o2"/></radialGradient>'
   +'<radialGradient id="glShine" cx="35%" cy="28%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient>'
   +'<filter id="glLift" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#0b2a1a" flood-opacity=".45"/></filter></defs>'
   +'<g class="gl-stars">'+stars+'</g><circle class="gl-atmo" cx="'+CX+'" cy="'+CY+'" r="'+(R+6)+'"/><circle class="gl-ocean" cx="'+CX+'" cy="'+CY+'" r="'+R+'" fill="url(#glOcean)"/>';
  var gGrat=el("path",{class:"gl-grat"}), gLand=el("g",{class:"gl-land"}), gNight=el("g",{class:"gl-night"}), gLights=el("g",{class:"gl-lights"}), gTop=el("g",{class:"gl-top"}), gMark=el("g",{class:"gl-mark"}), gPins=el("g",{class:"gl-pins"});
  [gGrat,gLand,gNight,gLights,gTop].forEach(function(g){ svg.appendChild(g); });
  svg.appendChild(el("circle",{cx:CX,cy:CY,r:R,fill:"url(#glShine)","pointer-events":"none",class:"gl-shine"})); svg.appendChild(gMark); svg.appendChild(gPins);
  stage.appendChild(svg);
  var shG=svg.querySelector("#glShine"), shStop=shG.firstChild;
  var NR=[89.17,84,78,72], nP=NR.map(function(){ var p=el("path",{}); gNight.appendChild(p); return p; });
  var lP=[el("path",{class:"gl-l1"}),el("path",{class:"gl-l2"})]; lP.forEach(function(p){ gLights.appendChild(p); });
  var exG=el("g",{class:"gl-ex"}); gMark.appendChild(exG);
  var meG=el("g",{class:"gl-me"}); meG.innerHTML='<circle r="16"/><circle class="d" r="2.6"/><text x="19" y="4">you</text>'; if(!me.rough) gMark.appendChild(meG);
  var sunG=el("g",{class:"gl-sun"}); sunG.innerHTML='<path d="M0-12V-9.5M0 12V9.5M-12 0H-9.5M12 0H9.5M-8.5-8.5-6.7-6.7M8.5 8.5 6.7 6.7M-8.5 8.5-6.7 6.7M8.5-8.5 6.7-6.7"/><circle r="6"/>'; gMark.appendChild(sunG);
  var paths={}; shapes.forEach(function(s){ var p=el("path",{"data-iso":s.iso}); p.setAttribute("class",(by[s.iso]?"has":born[s.iso]?"born":"")); paths[s.iso]=p; gLand.appendChild(p); });
  var lift=el("path",{class:"gl-lift",filter:"url(#glLift)"}); gTop.appendChild(lift);
  var lam=me.l, phi=Math.max(-35*D2R,Math.min(40*D2R,me.p)), sel=null, spinning=false, last=0, raf=0, visible=false, svgVis=false, rootVis=false, idleT=0;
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
    if(!me.rough){ q=proj(me.l,me.p); meG.style.display=q[2]>.05?"":"none"; meG.setAttribute("transform",tr(q)); }
    var h=""; EX.forEach(function(e,j){ q=proj(e[3]*D2R,e[4]*D2R); if(q[2]<.05) return; h+='<circle class="'+(xs[j]||"")+'" cx="'+(CX+q[0]).toFixed(1)+'" cy="'+(CY-q[1]).toFixed(1)+'" r="3.4"/>'; });
    exG.innerHTML=h; }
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
    gPins.innerHTML=h; }
  /* which country (or ocean) has the sun straight overhead */
  function inRing(r,l,p){ var c=false; for(var i=0,j=r.length-1;i<r.length;j=i++){ var xi=r[i][0],yi=r[i][1],xj=r[j][0],yj=r[j][1]; if(((yi>p)!==(yj>p))&&(l<(xj-xi)*(p-yi)/(yj-yi)+xi)) c=!c; } return c; }
  function whereIs(l,p){ for(var i=0;i<shapes.length;i++) for(var j=0;j<shapes[i].rings.length;j++) if(inRing(shapes[i].rings[j],l,p)) return shapes[i].name; return ocean(l/D2R,p/D2R); }
  function ctryLine(c,now){ var z=ZONE[c], w=z&&wall(z,now); if(!w) return ""; var pl=placeOf(c), cp=CAP[c], s=(cp?"In "+cp[2]+": ":"Local time ")+hm(w), r, a, b;
    if(pl){ s+=" · "+phase(sn,pl[0],pl[1]); r=riseSet(pl[0],pl[1],w.y,w.mo,w.d);
      if(Array.isArray(r)){ a=wall(z,new Date(r[0])); b=wall(z,new Date(r[1])); s+=" · sunrise "+hm(a)+", sunset "+hm(b); } else s+=r==="up"?" · sun up all day":" · sun down all day"; }
    return s; }
  /* the clocks tick once a second, only while this part of the page is on screen */
  var tickT=0, lastSky=0, lastWhere=0, whereTxt="", dayN=0;
  function tick(){ tickT=0; if(!rootVis||document.hidden) return; var now=new Date(), t=+now; sn=sunAt(t);
    var L=mine(now), ne=me.rough?null:nextSun(me.l,me.p,now), neTxt="", open=0, ny=tzOff("America/New_York",now)===-240;
    T.t1.textContent=hms(L); T.t2.textContent=hms({h:now.getUTCHours(),mi:now.getUTCMinutes(),s:now.getUTCSeconds()});
    if(ne){ neTxt=ne.at?ne.k+" in about "+dur((ne.at-t)/6e4):ne.k==="up"?"Sun up all day":"Sun down all day"; if(T.t3) T.t3.textContent=ne.at?ne.k+" ≈ "+hm(mine(new Date(ne.at)))+", in "+dur((ne.at-t)/6e4):neTxt; }
    if(!whereTxt||t-lastWhere>15e3){ lastWhere=t; whereTxt=whereIs(sn.lon,sn.dec); dayN=0; CI.forEach(function(q){ if(sinAlt(sn,q[0],q[1])>H0) dayN++; }); }
    T.t4.textContent=whereTxt; T.t5.textContent=dayN+" of "+CI.length;
    EX.forEach(function(e,i){ var m=mkt(e,now,ny), r=rows[i]; if(!m){ r.st.textContent=""; return; }
      xs[i]=m.st==="o"?"o":m.st==="l"?"l":""; if(m.st==="o") open++; r.dot.className="gl-dot "+xs[i]; r.el.title=e[1]+" local time "+hm(m.w);
      r.st.textContent=m.st==="o"?(m.brk?"lunch break in ":"closes in ")+dur(m.m):m.st==="l"?"reopens in "+dur(m.m):"opens in "+dur(m.m); });
    T.mo.textContent="Open now: "+open+" of "+EX.length;
    T.s1.innerHTML="Sun overhead: <b>"+esc(whereTxt)+"</b> · Markets open: <b>"+open+" of "+EX.length+"</b>";
    T.s2.innerHTML="Your time <b>"+hms(L)+"</b>"+(ne&&ne.at?" · "+ne.k.toLowerCase()+" near you in about "+dur((ne.at-t)/6e4):"");
    if(sel){ var lt=pin.querySelector(".gl-lt"); if(lt) lt.textContent=ctryLine(sel,now); }
    if(!(spinning||fling||anim)&&t-lastSky>2e4){ lastSky=t; drawSky(); }
    tickT=setTimeout(tick,1015-t%1000); }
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
    var h='<div class="gl-ph"><span class="gl-flag">'+k[1]+'</span><span class="gl-pt"><b>'+esc(k[0])+'</b><small>'+(list.length?list.length+(list.length>1?" great minds":" great mind"):"Born here, made their name elsewhere")+'</small><small class="gl-lt">'+esc(ctryLine(c,new Date()))+'</small></span><button type="button" class="gl-x" aria-label="Close">×</button></div>';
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
  function noOne(c){ var s=SH[c], z=ZONE[c], w=z&&wall(z,new Date()), pl=placeOf(c);
    return (s?s.name:"That country")+": no one in the library yet"+(w?" · "+hm(w)+(CAP[c]?" in "+CAP[c][2]:" there")+(pl?", "+phase(sn,pl[0],pl[1]):""):""); }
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
      if(c&&(by[c]||born[c])) select(c); else if(c) hint.textContent=noOne(c); }
    clearTimeout(idleT); if(!sel&&!RM) idleT=setTimeout(function(){ if(!sel){ spinning=true; kick(); } },5000); }
  svg.addEventListener("pointerup",up); svg.addEventListener("pointercancel",function(){ down=null; });
  root.addEventListener("click",function(e){ var b=e.target.closest(".gl-chips button"); if(b){ select(b.getAttribute("data-iso")); return; }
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
  if(opt.select&&K[opt.select]) select(opt.select);
}
window.AGGlobe={mount:mount};
})();
