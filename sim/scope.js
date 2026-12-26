(()=>{
 const panel=document.querySelector('.scope'), canvas=panel.querySelector('canvas'),c=canvas.getContext('2d')
 const inputs=Array.from(panel.querySelectorAll('input')),button=panel.querySelector('.run')
 const detail=document.getElementById("trace"),key="v5.scope";try{const saved=JSON.parse(sessionStorage.getItem(key));if(Array.isArray(saved))inputs.forEach((el,i)=>el.value=saved[i])}catch{}
 let start=0,frame=0
 function render(t=0){
  const [x,y,p]=inputs.map(i=>+i.value),rad=p*Math.PI/180
  if(detail){const gcd=(a,b)=>b?gcd(b,a%b):a;detail.textContent="頻率比 "+x/gcd(x,y)+" ∶ "+y/gcd(x,y)+"　共同週期 "+(1/gcd(x,y)).toFixed(3)+" s"}
  inputs.forEach((el,i)=>el.previousElementSibling.textContent=el.value+(i===2?'°':' Hz'))
  const W=canvas.clientWidth,H=canvas.clientHeight,D=devicePixelRatio||1
  if(!W||!H)return
  if(canvas.width!==Math.round(W*D)||canvas.height!==Math.round(H*D)){canvas.width=Math.round(W*D);canvas.height=Math.round(H*D)}
  c.setTransform(D,0,0,D,0,0);c.fillStyle='#092c2b';c.fillRect(0,0,W,H)
  c.translate(W/2,H/2)
  const r=Math.min(W,H)*.39
  for(let i=-16;i<=16;i++){
   c.strokeStyle=i?'#1a4640':'#467866';c.beginPath();let d=i*r/4
   c.moveTo(d,-H);c.lineTo(d,H);c.moveTo(-W,d);c.lineTo(W,d);c.stroke()
  }
  const pos=s=>[r*Math.sin(2*Math.PI*x*s),-r*Math.sin(2*Math.PI*y*s+rad)]
  c.lineWidth=2;c.strokeStyle='#8bf2b6';c.beginPath()
  for(let i=0;i<=1600;i++)c.lineTo(...pos(i/1600))
  c.stroke();c.fillStyle='#ffc67d';c.beginPath();c.arc(...pos(t),5,0,2*Math.PI);c.fill()
  c.fillStyle='#aedac6';c.font='12px monospace';c.fillText('Y',7,16-H/2);c.fillText('X',W/2-15,-6)
 }
 function stop(){cancelAnimationFrame(frame);frame=0;button.textContent='追蹤光點'}
 function tick(now){render((now-start)/1000);frame=requestAnimationFrame(tick)}
 button.onclick=()=>{if(frame)return stop();start=performance.now();frame=requestAnimationFrame(tick);button.textContent='暫停'}
 function save(){try{sessionStorage.setItem(key,JSON.stringify(inputs.map(el=>el.value)))}catch{}}
 inputs.forEach(el=>el.oninput=()=>{save();stop();render()})
 panel.querySelector('.reset').onclick=()=>{stop();inputs.forEach(el=>el.value=el.defaultValue);save();render()}
 new ResizeObserver(()=>render()).observe(canvas)
 panel.addEventListener('suspend',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 render()
})()
