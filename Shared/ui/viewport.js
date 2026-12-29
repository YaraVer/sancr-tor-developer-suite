// Coordinates are CSS pixels in the viewport. Never write camera state to project data.
;(()=>{
class ViewportController {
 static step(scale,up,min=.1,max=16){return Math.max(min,Math.min(max,(Number.isFinite(scale)&&scale>0?scale:1)*(up?1.2:1/1.2)))}
 static anchor(x,y,k,u,v,next){return [u-(u-x)*next/k,v-(v-y)*next/k]}
 static keys(e){
  if(e.target?.closest?.('input,select,textarea,[contenteditable=true]')||!e.ctrlKey)return ''
  return ({Digit0:'fit',Numpad0:'fit',Equal:'in',Minus:'out',NumpadAdd:'in',NumpadSubtract:'out'})[e.code]||''
 }
 constructor(el,render,fit,opts={}){
  this.el=el;this.render=render;this.bounds=fit;this.x=this.y=0;this.k=1;this.auto=true;this.min=opts.min||.1;this.max=opts.max||16
  const stop=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}
  const events=new AbortController();this.destroy=()=>{events.abort();this.observer?.disconnect()}
  const on=(t,n,f)=>t.addEventListener(n,f,{capture:true,passive:false,signal:events.signal})
  const blocked=e=>e.target.closest?.('input,textarea,select,[contenteditable=true],dialog,.authorbox')||document.querySelector('dialog[open]')||opts.skip?.(e)
  on(el,'wheel',e=>{
   if(blocked(e)||!e.deltaY)return
   stop(e)
   if(e.shiftKey&&opts.shift)return opts.shift(e.deltaY<0?1:-1)
   const [u,v]=this.point(e);this.scale(ViewportController.step(this.k,e.deltaY<0,this.min,this.max),u,v)
  })
  on(window,'keydown',e=>{
   if(blocked(e))return
   if(e.code==='Space'){this.space=true;stop(e)}
   const c=ViewportController.keys(e);if(c){stop(e);this.command(c)}
  })
  on(window,'keyup',e=>{if(e.code==='Space')this.space=false})
  on(window,'blur',()=>{this.space=false;this.drag=null})
  on(el,'pointerdown',e=>{
   if(blocked(e)||!(e.button===1||this.space&&e.button===0))return
   stop(e);this.drag=[e.clientX-this.x,e.clientY-this.y];el.setPointerCapture?.(e.pointerId)
  })
  on(el,'pointermove',e=>{if(this.drag){stop(e);this.x=e.clientX-this.drag[0];this.y=e.clientY-this.drag[1];this.auto=false;this.paint()}})
  for(let n of ['pointerup','pointercancel'])on(el,n,e=>{if(this.drag){stop(e);this.drag=null;this.suppress=true;setTimeout(()=>this.suppress=false,0)}})
  on(el,'click',e=>{if(this.suppress)stop(e)})
  this.observer=new ResizeObserver(()=>{if(this.auto)this.fit()});this.observer.observe(el)
 }
 point(e){let r=this.el.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 world(e){const [u,v]=this.point(e);return [(u-this.x)/this.k,(v-this.y)/this.k]}
 paint(){this.render(this)}
 fit(){let b=this.bounds();if(!b)return;this.auto=true
  this.k=Math.max(this.min,Math.min(this.max,b.k||Math.min((b.w||this.el.clientWidth)/b.width,(b.h||this.el.clientHeight)/b.height)))
  this.x=(b.cx??this.el.clientWidth/2)-this.k*b.x;this.y=(b.cy??this.el.clientHeight/2)-this.k*b.y;this.paint()}
 scale(k,u=this.el.clientWidth/2,v=this.el.clientHeight/2){
  if(!Number.isFinite(k))return
  k=Math.max(this.min,Math.min(this.max,k));[this.x,this.y]=ViewportController.anchor(this.x,this.y,this.k,u,v,k)
  this.k=k;this.auto=false;this.paint()
 }
 command(c){if(c==='fit')this.fit();else this.scale(c==='one'?1:ViewportController.step(this.k,c==='in',this.min,this.max))}
}
window.ViewportController=ViewportController
window.viewKeys=(method='cameraView.command')=>['out','one','in','fit'].map((c,i)=>'<button data-zoom="'+c+'" title="'+['Уменьшить','Масштаб 1:1','Увеличить','Подогнать под окно · Ctrl+0'][i]+'" onclick="'+method+'(\''+c+'\')">'+['−','100%','+','Вписать'][i]+'</button>').join('')+'<output id="viewScale"></output>'
})();
