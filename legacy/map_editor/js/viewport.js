// Companion to the existing Legacy renderer. The camera never enters mapData().
;(()=>{
 if(!window.ViewportController)return
 cv.onwheel=null
 const apply=state=>{zoom=state.k;pan={x:state.x,y:state.y};draw()}
 const view=new ViewportController(cv,apply,()=>{
  const w=num('tw'),h=num('th'),cols=num('cols'),rows=num('rows'),wall=wallH()||0
  return iso()?{width:(cols+rows)*w/2+24,height:(cols+rows)*h/2+wall+24,x:(cols-rows)*w/4,y:(cols+rows)*h/4-wall/2}:
  {width:cols*w+24,height:rows*h+24,x:cols*w/2,y:rows*h/2}
 })
 window.legacyCamera=view
 let nav=document.createElement('div')
 nav.innerHTML=viewKeys('legacyCamera.command')
 document.querySelector('aside').prepend(nav)
 const repaint=draw
 draw=()=>{repaint();if(pan){view.x=pan.x;view.y=pan.y;view.k=zoom}nav.querySelector('output').textContent=Math.round(zoom*100)+'%'}
 view.fit()
})()
