(()=>{
 const get=id=>document.getElementById(id),win=get('window'),task=get('restore')
 function open(show){
  win.hidden=!show
  task.setAttribute('aria-expanded',String(show))
  if(!show)win.querySelector('.scope').dispatchEvent(new Event('suspend'))
  ;(show?get('mini'):task).focus()
 }
 task.setAttribute('aria-expanded','true')
 task.onclick=()=>open(win.hidden)
 get('mini').onclick=()=>open(false)
 get('close').onclick=()=>{win.querySelector('.reset').click();open(false)}
 get('max').onclick=e=>{let big=win.classList.toggle('big');e.target.setAttribute('aria-pressed',String(big));e.target.setAttribute('aria-label',big?'還原視窗':'放大視窗')}
 get('journal').onclick=()=>get('logs').showModal()
 const ball=get('logo-container')
 ball.tabIndex=0;ball.setAttribute('role','button');ball.setAttribute('aria-label','水晶球')
 ball.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();ball.click()}}
 const time=()=>get('desk-clock').textContent=new Date().toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Taipei'})
 time();setInterval(time,15000)
 document.querySelectorAll('#tool-grid canvas').forEach((el,i)=>{
 const c=el.getContext('2d'),black='#102934',gold='#f8ba54',white='#fff4ce',green='#68c99e',blue='#77b5e5',red='#ea765a'
 function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function block(x,y,w,h,color){rect(x,y,w,h,black);rect(x+2,y+2,w-4,h-4,color)}
 if(i===0){
 block(10,2,12,5,white);block(11,5,10,11,white)
 for(let y=12;y<27;y++){let d=3+Math.floor((y-12)*.66);rect(14-d,y,4+2*d,1,black);rect(16-d,y,2*d,1,y<17?white:green)}
 rect(3,27,26,2,black);rect(10,20,3,3,white);rect(17,18,2,2,white);rect(20,23,2,2,white)
 }else if(i===1){
 block(4,4,24,26,gold);block(4,2,24,25,red);rect(9,4,2,21,black);rect(13,8,11,6,white);rect(15,10,7,1,black);rect(7,27,18,1,white)
 }else if(i===2){
 block(5,4,22,26,white);block(10,1,12,7,gold)
 for(let y of [11,17,23]){rect(9,y,3,3,green);rect(14,y,9,2,black)}
 }else if(i===3){
 for(let y=-12;y<=12;y++){let w=Math.round(Math.sqrt(144-y*y));rect(15-w,14+y,w*2+1,1,black);if(w>4)rect(17-w,14+y,2*w-3,1,blue)}
 rect(6,9,9,5,green);rect(10,13,7,5,green);rect(14,17,3,6,green);rect(21,8,4,7,green);rect(9,28,14,2,black)
 }else{
 block(1,6,30,21,white);for(let j=0;j<12;j++){let y=8+Math.floor(j*.72);rect(3+j,y,2,2,black);rect(27-j,y,2,2,black)}
 rect(13,15,6,5,red)
 }
 })
})()
// Keep the title bar reachable after a drag, zoom, or a viewport change.
;(()=>{
 const panel=document.getElementById('window'),handle=panel.querySelector('.bar')
 let drag
 function center(){panel.style.translate='';drag=null}
 handle.onpointerdown=e=>{
  if(e.target.closest('button')||innerWidth<881||panel.classList.contains('big')||e.button!==0)return
  const rect=panel.getBoundingClientRect(),area=panel.parentNode.getBoundingClientRect()
  const [left,top]=panel.style.translate.split(' ').map(parseFloat)
  drag={x:e.clientX-rect.left,y:e.clientY-rect.top,ox:rect.left-(left||0),oy:rect.top-(top||0),area,rect}
  handle.setPointerCapture(e.pointerId)
 }
 handle.onpointermove=e=>{
  if(!drag||!handle.hasPointerCapture(e.pointerId))return
  const {x,y,ox,oy,area,rect}=drag
  panel.style.translate=(Math.max(area.left,Math.min(e.clientX-x,area.right-rect.width-12))-ox)+'px '+(Math.max(area.top,Math.min(e.clientY-y,area.bottom-rect.height-8))-oy)+'px'
 }
 handle.onlostpointercapture=()=>drag=null
 handle.ondblclick=center
 addEventListener('resize',center)
 for(const id of ['max','close'])document.getElementById(id).addEventListener('click',center)
})()
