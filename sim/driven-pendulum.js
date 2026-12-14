/* Driven damped pendulum: dimensionless time tau, RK4, exactly periodic sampling. */
(()=>{"use strict";
const $=id=>document.getElementById(id), T=3*Math.PI, N=480, h=T/N, q=.5, Omega=2/3;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
function rk4(s,t,A,dt=h){
 const f=(y,z)=>[y[1],-q*y[1]-Math.sin(y[0])+A*Math.cos(Omega*z)];
 const plus=(y,k,d)=>[y[0]+d*k[0],y[1]+d*k[1]];
 const k1=f(s,t),k2=f(plus(s,k1,dt/2),t+dt/2),k3=f(plus(s,k2,dt/2),t+dt/2),k4=f(plus(s,k3,dt),t+dt);
 return [wrap(s[0]+dt*(k1[0]+2*k2[0]+2*k3[0]+k4[0])/6),s[1]+dt*(k1[1]+2*k2[1]+2*k3[1]+k4[1])/6];
}
const amplitude=$("pend-drive"),eps=$("pend-epsilon");
let a,b,steps,points,history,reference=[],referenceDrive=null,running=false,previous=null,acc=0;
const palette=()=>{const s=getComputedStyle(document.documentElement);return {paper:s.getPropertyValue("--surface").trim(),ink:s.getPropertyValue("--ink").trim(),muted:s.getPropertyValue("--muted").trim(),line:s.getPropertyValue("--line").trim(),red:document.documentElement.dataset.theme==="dark"?"#ff8585":"#b42334",blue:document.documentElement.dataset.theme==="dark"?"#93c5fd":"#185b91"}};
function setup(id){const c=$(id),w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio||1,2),ctx=c.getContext("2d");c.width=Math.max(1,Math.round(w*d));c.height=Math.max(1,Math.round(h*d));ctx.setTransform(d,0,0,d,0,0);return {ctx,w,h}}
function line(ctx,x,y,X,Y,c,width=1){ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=width;ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.stroke()}
function scene(p){const {ctx,w,h}=setup("pend-scene");if(!w)return;const L=Math.min(w*.22,h*.33),y=h*.49;
 [a,b].forEach((s,i)=>{const x=w*(i?.75:.25),X=x+L*Math.sin(s[0]),Y=y+L*Math.cos(s[0]),color=i?p.red:p.blue;
 line(ctx,x-L*.45,y,x+L*.45,y,p.line,3);line(ctx,x,y,X,Y,color,2.5);ctx.beginPath();ctx.fillStyle=color;ctx.arc(X,Y,10,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.muted;ctx.font="12px system-ui";ctx.textAlign="center";ctx.fillText(i?"B":"A",x,20);ctx.fillText((s[0]*180/Math.PI).toFixed(1)+"°",x,h-12);
 });ctx.textAlign="left";
}
function plot(id,p,xmin,xmax,ymin,ymax,xlabel,ylabel,fn){const {ctx,w,h}=setup(id);if(!w)return;const l=48,r=w-12,t=12,b=h-32,X=x=>l+(x-xmin)/(xmax-xmin)*(r-l),Y=y=>b-(y-ymin)/(ymax-ymin)*(b-t);ctx.font="11px system-ui, sans-serif";ctx.fillStyle=p.muted;const format=(v,span)=>{const digits=Math.max(1,Math.min(5,Math.ceil(-Math.log10(span/4))+1));return (Math.abs(v)<.5*10**(-digits)?0:v).toFixed(digits)};
 for(let i=0;i<=4;i++){const x=xmin+(xmax-xmin)*i/4,y=ymin+(ymax-ymin)*i/4;line(ctx,X(x),t,X(x),b,p.line);line(ctx,l,Y(y),r,Y(y),p.line);ctx.textAlign="right";ctx.fillText(format(y,ymax-ymin),l-5,Y(y)+3);ctx.textAlign="center";ctx.fillText(format(x,xmax-xmin),X(x),b+13)}
 ctx.fillStyle=p.ink;ctx.fillText(xlabel,(l+r)/2,h-3);ctx.textAlign="left";ctx.fillText(ylabel,l+3,t+10);ctx.save();ctx.beginPath();ctx.rect(l,t,r-l,b-t);ctx.clip();fn(ctx,X,Y);ctx.restore();}
// Fit the union of reference and live samples with padding and a nonzero minimum span.
function fitAxis(values,minSpan=.2){
 let lo=Infinity,hi=-Infinity;
 for(const x of values){if(Number.isFinite(x)){lo=Math.min(lo,x);hi=Math.max(hi,x)}}
 if(!Number.isFinite(lo))return [-1,1];
 const mid=(lo+hi)/2,span=Math.max(hi-lo,minSpan),raw=span*1.16/4;
 const power=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].map(x=>x*power).find(x=>x>=raw);
 return [Math.floor((mid-span*.58)/step)*step,Math.ceil((mid+span*.58)/step)*step];
}
function fitSection(reference,live){
 const all=[...reference,...live].filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y));
 return [...fitAxis(all.map(p=>p[0])),...fitAxis(all.map(p=>p[1]))];
}
function referenceSection(){const A=+amplitude.value;if(A===referenceDrive)return;let s=[.2,0],out=[];for(let n=0;n<260*N;n++){s=rk4(s,n*h,A);if((n+1)%N===0&&n+1>=20*N)out.push(s.slice())}reference=out;referenceDrive=A}
function draw(){const p=palette();scene(p);const end=steps*h,start=Math.max(0,end-15);plot("pend-history",p,start,Math.max(start+1,end),-Math.PI,Math.PI,"τ","θ (rad)",(ctx,X,Y)=>{for(const [idx,color] of [[1,p.blue],[2,p.red]]){let last=null;for(const row of history){if(row[0]<start)continue;if(last&&Math.abs(row[idx]-last[idx])<Math.PI)line(ctx,X(last[0]),Y(last[idx]),X(row[0]),Y(row[idx]),color,1.5);last=row}}});
 const bounds=fitSection(reference,points);const [xmin,xmax,ymin,ymax]=bounds;const chart=$("pend-poincare");chart.dataset.bounds=JSON.stringify(bounds);chart.dataset.allPointsInView=String([...reference,...points].every(([x,y])=>x>xmin&&x<xmax&&y>ymin&&y<ymax));plot("pend-poincare",p,...bounds,"θ (rad)","dθ/dτ",(ctx,X,Y)=>{ctx.fillStyle=p.blue;ctx.globalAlpha=.8;for(const [x,y] of reference){ctx.beginPath();ctx.arc(X(x),Y(y),2.7,0,2*Math.PI);ctx.fill()}ctx.globalAlpha=1;ctx.strokeStyle=p.red;ctx.lineWidth=1.8;for(const [x,y] of points){ctx.beginPath();ctx.arc(X(x),Y(y),4.5,0,2*Math.PI);ctx.stroke()}});$("pend-reference-count").textContent=reference.length;$("pend-live-count").textContent=points.length;$("pend-sample-status").textContent=points.length?`已取樣 ${points.length} 點（含初期暫態，重疊點可能只呈現一個紅圈）。`:`尚未完成第一個驅動週期。按「前進一週期」即可取得第一個紅圈。`;
 $("pend-time").textContent=(steps*h).toFixed(1);$("pend-separation").textContent=Math.hypot(wrap(a[0]-b[0]),a[1]-b[1]).toExponential(2);$("pend-samples").textContent=points.length;$("pend-drive-value").value=(+amplitude.value).toFixed(2);$("pend-epsilon-value").value=(+eps.value).toExponential(1);
}
function advance(n){for(let i=0;i<n;i++){const t=steps*h,A=+amplitude.value;a=rk4(a,t,A);b=rk4(b,t,A);steps++;if(steps%8===0){history.push([steps*h,a[0],b[0]]);if(history.length>300)history.shift()}if(steps%N===0){points.push(a.slice());if(points.length>300)points.shift()}}}
function setRunning(value){running=value;previous=null;acc=0;$("pend-play").textContent=value?"暫停":"播放";$("pend-play").setAttribute("aria-pressed",String(value))}
function reset(){setRunning(false);a=[.2,0];b=[.2+Number(eps.value),0];steps=0;points=[];history=[[0,a[0],b[0]]];referenceSection();draw()}
function loop(now){if(running){if(previous!==null){acc+=Math.min(.05,(now-previous)/1000)*8;const n=Math.min(60,Math.floor(acc/h));if(n){advance(n);acc-=n*h;draw()}}previous=now}requestAnimationFrame(loop)}
$("pend-play").onclick=()=>setRunning(!running);$("pend-step").onclick=()=>{setRunning(false);advance(N);draw()};$("pend-sample").onclick=()=>{setRunning(false);advance(100*N);draw()};$("pend-reset").onclick=reset;amplitude.oninput=reset;eps.oninput=reset;document.querySelectorAll("[data-pend-drive]").forEach(btn=>btn.onclick=()=>{amplitude.value=btn.dataset.pendDrive;reset()});window.addEventListener("magic-theme-change",draw);window.addEventListener("resize",draw);document.addEventListener("visibilitychange",()=>{if(document.hidden)setRunning(false)});reset();requestAnimationFrame(loop);
})();
