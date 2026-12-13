/* Shared display preference. Local only; no tracking or account. */
(()=>{"use strict";const root=document.documentElement,KEY="magic-tools.theme.v4",RECENT="magic-tools.recent.v4";
const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const set=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const system=()=>window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
let saved=get(KEY),mode=saved==="dark"||saved==="light"?saved:system();
function apply(next,persist=false){mode=next;root.dataset.theme=next;root.style.colorScheme=next;if(persist)set(KEY,next);document.querySelectorAll("[data-theme-toggle]").forEach(b=>{b.setAttribute("aria-pressed",String(next==="dark"));b.setAttribute("aria-label",next==="dark"?"切換亮色模式":"切換暗色模式");b.textContent=next==="dark"?"☀ 亮色":"☾ 暗色"});document.querySelectorAll("[data-theme-select]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.themeSelect===next)))}
apply(mode);
document.addEventListener("DOMContentLoaded",()=>{apply(mode);document.querySelectorAll("[data-theme-toggle]").forEach(b=>b.addEventListener("click",()=>apply(mode==="dark"?"light":"dark",true)));document.querySelectorAll("[data-theme-select]").forEach(b=>b.addEventListener("click",()=>apply(b.dataset.themeSelect,true)));
const match=location.pathname.match(/\/sim\/([a-z0-9-]+)\.html$/);if(match){const title=document.querySelector("h1");set(RECENT,JSON.stringify({file:match[1]+".html",title:(title?.textContent||document.title).trim().slice(0,100)}))}
const recent=document.querySelector("[data-recent-experiment]");if(recent){try{const item=JSON.parse(get(RECENT));if(item&&/^[a-z0-9-]+\.html$/.test(item.file)&&typeof item.title==="string"){recent.href="sim/"+item.file;recent.querySelector("strong").textContent=item.title;recent.querySelector("small").textContent="繼續上次實驗";if(item.file!=="logistic-map.html"){recent.querySelector("p").textContent="回到上次開啟的實驗頁面，繼續探索。";recent.dataset.resumed="true"}}}catch(e){}}
const clock=document.getElementById("console-clock");if(clock){const tick=()=>clock.textContent=new Intl.DateTimeFormat("zh-TW",{timeZone:"Asia/Taipei",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());tick();setInterval(tick,15000)}});
window.addEventListener("storage",e=>{if(e.key===KEY&&(e.newValue==="dark"||e.newValue==="light"))apply(e.newValue)});
if(window.matchMedia)matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change",()=>{if(!get(KEY))apply(system())});
})();