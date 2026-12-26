// Original pixel landscape. Redraw only when the display changes.
function paintSky(){
 const cv=document.getElementById('sky'),w=cv.width=Math.round(cv.clientWidth/3),h=cv.height=Math.round(cv.clientHeight/3),c=cv.getContext('2d')
 let seed=31
 const rand=()=>((seed=seed*16807%2147483647)/2147483647),night=document.documentElement.dataset.theme==='dark'
 const box=(x,y,width,height,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(width),Math.round(height))}
 const disk=(x,y,r,col)=>{for(let j=-r;j<=r;j++){let dx=Math.round(Math.sqrt(r*r-j*j));box(x-dx,y+j,2*dx+1,1,col)}}
 const sky=night?['#101b31','#214364','#376183','#ab7d76']:['#386f84','#70b0b1','#f7d99d','#fa9f75']
 for(let y=0;y<h;y++){
  let v=Math.min(2.99,4*y/h),k=Math.floor(v)
  const rgb=s=>s.match(/\w\w/g).map(a=>parseInt(a,16))
  let a=rgb(sky[k]),b=rgb(sky[k+1])
  box(0,y,w,1,'rgb('+a.map((n,i)=>Math.round(n+(b[i]-n)*(v-k))).join(',')+')')
 }
 const ice=night?'#b4c9d2':'#fff0be',ink=night?'#0b1425':'#173b40',pine=night?'#13283e':'#225356'
 for(let i=0;i<w*h/880;i++){
  let x=rand()*w,y=rand()*h*.48
  box(x,y,1,1,ice)
  if(rand()<.07){box(x-1,y,3,1,ice);box(x,y-1,1,3,ice)}
 }
 let X=Math.round(.855*w),Y=Math.round(.26*h),r=Math.max(8,Math.min(24,Math.floor(w*.043)))
 disk(X,Y,r,'#ffedb4')
 if(night)disk(X-5,Y-4,r-2,'#234765')
 for(let i=0;i<31;i++){
  let x=rand()*w,y=h*(.32+.3*rand())
  for(let j=0;j<6;j++)box(x+rand()*34-18,y+rand()*5,3+rand()*32,1+rand()*2,night?'#55708a':'#f9dfb1')
 }
 for(let j=0;j<3;j++){
  let noise=0
  for(let x=0;x<w;x++){
   noise=noise*.94+rand()*2-1
   let z=x*.037+j*18,y=h*(.59+j*.095+.057*Math.sin(z)+.03*Math.sin(2.6*z)+.019*Math.sin(z*5))+noise
   box(x,y,1,h,[night?'#465576':'#77999a',night?'#293d59':'#477978',pine][j])
   if(j===0&&y<h*.56)box(x,y,1,Math.max(0,(h*.56-y)*.51+2*rand()),ice)
  }
 }
 const a=Math.floor(.87*w),b=Math.floor(.72*h),R=Math.min(22,Math.round(.056*w))
 for(let x=0;x<w;x++)box(x,b+Math.max(0,Math.abs(a-x)-R*1.8)*.33+rand()*2,1,h,ink)
 disk(a,b-R,R,ink)
 disk(a,b-R,R-2,night?'#8493a4':'#e3d8b5')
 for(let i=-R;i<=R;i++){
  let dy=Math.sqrt(R*R-i*i)
  if(i>3)box(a+i,b-R-dy,1,dy+1,night?'#3a5169':'#719497')
  if(i<0&&i>-R+3)box(a+i,b-R-dy+1,1,2,ice)
 }
 box(a-R-1,b-R,R*2+3,R,ink);box(a-R+1,b-R+3,R*2-1,R-4,pine)
 for(let i=-R+4;i<R-3;i+=6)box(a+i,b-R+5,3,Math.max(2,R*.36),'#ffd176')
 box(a+R,b-R*.62,R*.8,R*.7,ink);box(a+R+3,b-R*.62+3,4,4,'#ffbd78')
 for(let i=0;i<R*1.38;i++){box(a-i*.9,b-R-4-i*.71,7,7,ink);box(a-i*.9,b-R-4-i*.71,4,1,'#80a49d')}
 box(a-R*1.25-1,b-R*2-5,9,3,ink)
 for(let i=0;i<w*.42;i++){
  let x=rand()*w,y=h*(.84+.21*rand()),H=(5+rand()*h*.24)*Math.min(1,Math.abs(x-a)/(R*3))
  for(let t=0;t<H;t++){let d=Math.floor((.09+.09*rand())*t);box(x-d,y-H+t,2*d+1,1,ink)}
  box(x,y,1,h,ink)
 }
}
new ResizeObserver(paintSky).observe(document.getElementById('sky'))
addEventListener('magic-theme-change',paintSky)
