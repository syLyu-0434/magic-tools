(()=>{
 const panel=document.querySelector('.scope'), canvas=panel.querySelector('canvas'),c=canvas.getContext('2d')
 const inputs=Array.from(panel.querySelectorAll('input')),button=panel.querySelector('.run')
 const detail=document.getElementById('trace'),key='v5.scope',rate=panel.querySelector('.rate select')
 const gcd=(a,b)=>b?gcd(b,a%b):a
 try{
  const saved=JSON.parse(sessionStorage.getItem(key))
  if(Array.isArray(saved)){
   inputs.forEach((el,i)=>{if(Number.isFinite(+saved[i]))el.value=saved[i]})
   if(Array.from(rate.options).some(opt=>opt.value===saved[3]))rate.value=saved[3]
  }
 }catch{}
 const controls=inputs.map((el,i)=>{
  const group=document.createElement('div'),row=document.createElement('div'),head=document.createElement('div')
  const label=el.parentElement,out=label.querySelector('output'),title=label.firstChild.textContent
  group.className='control';head.className='readout';row.className='adjust'
  label.replaceWith(group);head.append(title,out);group.append(head,row)
  function step(up){
   const btn=document.createElement('button')
   btn.textContent=up?'＋':'−'
   btn.setAttribute('aria-label',title+(up?'增加':'減少')+(i===2?' 1°':' 0.01 Hz'))
   btn.onclick=()=>{if(up)el.stepUp();else el.stepDown();el.dispatchEvent(new Event('input'))}
   return btn
  }
  const less=step(false),more=step(true)
  row.append(less,el,more)
  return {less,more,out}
 })
 let time=0,previous=0,frame=0,x,y,rad,period,span
 function update(){
  const [a,b,p]=inputs.map((el,i)=>Math.round(+el.value*(i===2?1:100)))
  const g=gcd(a,b)
  x=a/100;y=b/100;rad=p*Math.PI/180;period=100/g
  span=Math.min(period,8/Math.max(x,y))
  if(detail)detail.textContent='頻率比 '+a/g+' ∶ '+b/g+'　共同週期 '+period.toFixed(3)+' s'+(span<period?'　局部軌跡 '+span.toFixed(3)+' s':'　完整軌跡')
  inputs.forEach((el,i)=>{
   const {out,less,more}=controls[i]
   out.textContent=i===2?el.value+'°':Number(el.value).toFixed(2)+' Hz'
   less.disabled=+el.value<=+el.min;more.disabled=+el.value>=+el.max
   el.setAttribute('aria-valuetext',out.textContent)
  })
  render()
 }
 function render(){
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
  const left=span<period?time-span/2:0
  for(let i=0;i<=1000;i++)c.lineTo(...pos(left+span*i/1000))
  c.stroke();c.fillStyle='#ffc67d';c.beginPath();c.arc(...pos(time),5,0,2*Math.PI);c.fill()
  c.fillStyle='#aedac6';c.font='12px monospace';c.fillText('Y',7,16-H/2);c.fillText('X',W/2-15,-6)
 }
 function stop(){cancelAnimationFrame(frame);frame=0;button.textContent='追蹤光點'}
 function tick(now){
  time=(time+Math.max(0,now-previous)*Number(rate.value)/1000)%period
  previous=now;render();frame=requestAnimationFrame(tick)
 }
 button.onclick=()=>{if(frame)return stop();previous=performance.now();frame=requestAnimationFrame(tick);button.textContent='暫停'}
 function save(){try{sessionStorage.setItem(key,JSON.stringify([...inputs.map(el=>el.value),rate.value]))}catch{}}
 rate.onchange=save
 inputs.forEach(el=>el.oninput=()=>{time=0;save();update()})
 panel.querySelector('.reset').onclick=()=>{stop();time=0;inputs.forEach(el=>el.value=el.defaultValue);rate.value='.05';save();update()}
 new ResizeObserver(render).observe(canvas)
 panel.addEventListener('suspend',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 update()
})()
