/* Shared display preference. Local only; no tracking or account. */
(()=>{"use strict";const root=document.documentElement,KEY="magic-tools.theme.v4",RECENT="magic-tools.recent.v4";
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const system=()=>window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
let saved=get(KEY),mode=saved==="dark"||saved==="light"?saved:system();
function apply(next,persist=false){const changed=root.dataset.theme!==next;mode=next;root.dataset.theme=next;root.style.colorScheme=next;if(persist)set(KEY,next);document.querySelectorAll("[data-theme-toggle]").forEach(b=>{b.setAttribute("aria-pressed",String(next==="dark"));b.setAttribute("aria-label",next==="dark"?"切換亮色模式":"切換暗色模式");b.textContent=next==="dark"?"亮色":"暗色"});document.querySelectorAll("[data-theme-select]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.themeSelect===next)));if(changed)window.dispatchEvent(new CustomEvent("magic-theme-change",{detail:{theme:next}}))}
apply(mode);
document.addEventListener("DOMContentLoaded",()=>{apply(mode);document.querySelectorAll("[data-theme-toggle]").forEach(b=>b.addEventListener("click",()=>apply(mode==="dark"?"light":"dark",true)));document.querySelectorAll("[data-theme-select]").forEach(b=>b.addEventListener("click",()=>apply(b.dataset.themeSelect,true)));
const match=location.pathname.match(/\/sim\/([a-z0-9-]+)\.html$/);if(match){const title=document.querySelector("h1");set(RECENT,JSON.stringify({file:match[1]+".html",title:(title?.textContent||document.title).trim().slice(0,100)}))}
const recent=document.querySelector("[data-recent-experiment]");if(recent){try{const item=JSON.parse(get(RECENT));if(item&&/^[a-z0-9-]+\.html$/.test(item.file)&&typeof item.title==="string"){recent.href="sim/"+item.file;recent.querySelector("strong").textContent=item.title;recent.hidden=false}}catch(e){}}
const clock=document.getElementById("console-clock");if(clock){const tick=()=>clock.textContent=new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());tick();setInterval(tick,15000)}});
window.addEventListener("storage",e=>{if(e.key===KEY&&(e.newValue==="dark"||e.newValue==="light"))apply(e.newValue)});
if(window.matchMedia)matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",()=>{if(!get(KEY))apply(system())});
})();
/* Chart palettes preserve signal hue while adapting contrast to the paper. */
(()=>{"use strict";
const dark=()=>document.documentElement.dataset.theme==="dark";
const tokens=()=>{const s=getComputedStyle(document.documentElement);return {surface:s.getPropertyValue("--surface").trim(),ink:s.getPropertyValue("--ink").trim(),muted:s.getPropertyValue("--muted").trim(),line:s.getPropertyValue("--line").trim()}};
const map={"#020617":"#fffcf4","#000":"#fffcf4","#000000":"#fffcf4","#0e2439":"#e8f0f4","#1e293b":"#dce1e1","#334155":"#aebbc0","#475569":"#83919a","#64748b":"#64717b","#94a3b8":"#4d5c66","#cbd5e1":"#273943","#e2e8f0":"#283941","#e9eefc":"#253849","#fff":"#263b43","#ffffff":"#263b43","#34d399":"#147a51","#10b981":"#157956","#6ee7b7":"#25825e","#60a5fa":"#245fa9","#38bdf8":"#126b9e","#22d3ee":"#087891","#67e8f9":"#1e748b","#a78bfa":"#6840ab","#c4b5fd":"#7757b5","#c084fc":"#8344ad","#f472b6":"#b13972","#fb7185":"#ae344d","#fda4af":"#aa3d53","#fbbf24":"#976000","#facc15":"#946600","#ec4899":"#b02a6d","#be185d":"#a42360","#e3b9ff":"#884da6","#eed2ff":"#764397","#55e9d0":"#127c70","#5ab7ef":"#216b9b","#d3f2ff":"#346782","#a4c2d9":"#476981","#5d8ca9":"#51798d","#062c37":"#dae9f0","#062b26":"#dceee7","#0f3d3a":"#d1e8e0","#0ea5e9":"#087aa8"};
function color(c){if(dark()||typeof c!=="string")return c;const v=c.toLowerCase().trim();if(map[v])return map[v];const m=v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/);if(m){let rgb=m.slice(1,4).map(Number);const max=Math.max(...rgb);if(max>165)rgb=rgb.map(x=>Math.round(x*150/max));return m[4]===undefined?"rgb("+rgb.join(",")+")":"rgba("+rgb.join(",")+","+m[4]+")"}return c}
const wrapped=new WeakMap();
function context(canvas){canvas.dataset.themePlot="true";const raw=canvas.getContext("2d");if(wrapped.has(raw))return wrapped.get(raw);const proxy=new Proxy(raw,{get(target,key){const v=Reflect.get(target,key,target);return typeof v==="function"?v.bind(target):v},set(target,key,value){return Reflect.set(target,key,["fillStyle","strokeStyle","shadowColor"].includes(key)?color(value):value,target)}});wrapped.set(raw,proxy);return proxy}
function layout(){const p=tokens();return {paper_bgcolor:p.surface,plot_bgcolor:p.surface,"font.color":p.ink,"xaxis.gridcolor":p.line,"yaxis.gridcolor":p.line,"xaxis.zerolinecolor":p.muted,"yaxis.zerolinecolor":p.muted,"xaxis.tickfont.color":p.muted,"yaxis.tickfont.color":p.muted}}
function newPlot(id,traces,base,config){const p=tokens(),el=typeof id==="string"?document.getElementById(id):id;el.dataset.themePlot="true";const convert=o=>{if(!o||typeof o!=="object")return o;const c={...o};if(typeof c.color==="string")c.color=color(c.color);if(c.line)c.line=convert(c.line);return c};const data=traces.map(t=>({...t,...(t.line?{line:convert(t.line)}:{}),...(t.marker?{marker:convert(t.marker)}:{})}));const opts={...base,paper_bgcolor:p.surface,plot_bgcolor:p.surface,font:{...base.font,color:p.ink},xaxis:{...base.xaxis,gridcolor:p.line,zerolinecolor:p.muted,tickfont:{...base.xaxis?.tickfont,color:p.muted}},yaxis:{...base.yaxis,gridcolor:p.line,zerolinecolor:p.muted,tickfont:{...base.yaxis?.tickfont,color:p.muted}}};const result=Plotly.newPlot(el,data,opts,config);if(!el._magicThemeBound){el._magicThemeBound=true;window.addEventListener("magic-theme-change",()=>{if(!el.data)return;Plotly.relayout(el,layout());(el._magicOriginalTraces||[]).forEach((t,i)=>{const updates={};if(typeof t.line?.color==="string")updates["line.color"]=color(t.line.color);if(typeof t.marker?.color==="string")updates["marker.color"]=color(t.marker.color);if(typeof t.marker?.line?.color==="string")updates["marker.line.color"]=color(t.marker.line.color);if(Object.keys(updates).length)Plotly.restyle(el,updates,[i])})})}el._magicOriginalTraces=traces;return result}
window.magicPlot={color,context,newPlot,tokens};
})();

// Resolve the shared desktop shell relative to this script on Pages and local previews.
;(()=>{
 const link=document.createElement('link')
 link.rel='stylesheet'
 link.href=new URL('research-os.css',document.currentScript.src).href
 document.head.append(link)
 document.addEventListener('DOMContentLoaded',()=>{
  for(const a of document.querySelectorAll('header.archive-nav a')){
   if(a.pathname===location.pathname.replace(/\/$/,'/index.html'))a.setAttribute('aria-current','page')
  }
 })
})()
