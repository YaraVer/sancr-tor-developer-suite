// Sandboxed live scene. Events cross the existing dev Bridge only in this preview.
;(()=>{
 let opts=null,view=null,down=null,id=null
 const send=(type,payload)=>parent.postMessage({sancr:1,type,payload},'*')
 const stop=e=>{if(e.cancelable)e.preventDefault();e.stopImmediatePropagation()}
 function paint(c){
  if(!opts?.on||!document.getElementById('field'))return
  camera={x:c.x,y:c.y,k:c.k}
  ground.style.transform=`translate(${c.x}px,${c.y}px) scale(${c.k})`
  send('scale',{k:c.k,x:c.x,y:c.y})
 }
 function bounds(){
  if(!opts?.on||!S)return
  const m=currentMap(),wall=m.wallHeight||160,free=innerWidth-(opts.dock||0),w=(m.w+m.h)*48
  return {x:(m.w-m.h)*24,y:(m.w+m.h-2)*12-wall/2,cx:free/2,cy:innerHeight/2-12,width:w+104,height:w/2+wall+40,w:free,h:innerHeight-172}
 }
 function overlay(){
  if(!S||!opts)return
  document.body.classList.toggle('editingGeometry',opts.on)
  ground.querySelectorAll('.measure').forEach(n=>n.remove())
  ground.querySelectorAll('.focusGeom').forEach(n=>n.classList.remove('focusGeom'))
  if(!opts.on){view?.destroy();view=null;id=null;frameCamera(true);return}
  if(!view)view=new ViewportController(document.documentElement,paint,bounds,{shift:sign=>send('width',sign)})
  const m=currentMap()
  if(id!==m.id){id=m.id;view.fit()}else if(view.auto)view.fit();else view.paint()
  for(let n of ['grid','numbers','frames','blocks'])ground.classList.toggle('gm-'+n,opts[n])
  for(let t of ground.querySelectorAll('.tile')){
   const [x,y]=t.dataset.xy.split(',').map(Number)
   t.classList.toggle('taken',m.objects.some(o=>o.solid!==false&&Iso.occupied(o,x,y)))
  }
  for(const n of ground.querySelectorAll('[data-object],[data-wall]')){
   const g=n.dataset.wall!=null?'walls':'objects',i=+(n.dataset.wall??n.dataset.object),o=m[g][i]
   if(!o)continue
   n.dataset.ref=o.id||o.asset+' · '+(i+1)
   const hit=opts.g===g&&opts.i===i
   n.classList.toggle('focusGeom',hit)
   const x=o.x??(o.side==='r'?o.n:-.5),y=o.y??(o.side==='l'?o.n:-.5)
   const [u,v]=Iso.project(x,y,o.z)
   if(opts.frames||hit){
    let label=document.createElement('span');label.className='measure pinG'+(hit?' pickG':'')
    label.style.left=u+'px';label.style.top=v+'px';label.textContent='⊕';ground.append(label)
   }
  }
  if(opts.grid){
   for(let [axis,width,deg,c] of [['X',m.w*53.66,26.565,'#ff8480'],['Y',m.h*53.66,153.435,'#85e3a8'],['Z',m.wallHeight||160,-90,'#7ec6ff']]){
    let el=document.createElement('span');el.className='measure axisG'
    el.style.cssText=`width:${width}px;transform:rotate(${deg}deg);color:${c}`
    el.innerHTML=`<b style="transform:rotate(${-deg}deg)">${axis}${axis==='Z'?' '+width:''}</b>`;ground.append(el)
   }
  }
 }
 addEventListener('load',()=>{
  let css=document.createElement('style');css.textContent=`
  .editingGeometry #field .piece:not(.player) .body,.editingGeometry #field .decor{pointer-events:auto!important;cursor:grab}
  .editingGeometry #field .piece{opacity:1!important}.editingGeometry #field .player{pointer-events:none}
  .editingGeometry #field .label{display:none!important}
  .editingGeometry .gm-frames .piece:not(.player) .body,.editingGeometry .gm-frames .decor{outline:1px solid #78bdec99}
  .editingGeometry #field.gm-frames [data-ref]::after{all:unset;content:attr(data-ref);font:600 10px/1.1 'Segoe UI',sans-serif;color:#b1ddff;position:absolute;bottom:100%;left:0;text-shadow:1px 1px 2px black,-1px -1px 2px black;white-space:nowrap;pointer-events:none;background:#071328a0}
  .editingGeometry #field .focusGeom .body,.editingGeometry #field .decor.focusGeom{outline:2.5px solid #ffca76!important}
  .editingGeometry .gm-grid .tile:before{content:'';position:absolute;inset:0;background:#b9d1db8c;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%,50% 0,50% 3%,2% 50%,50% 97%,98% 50%,50% 3%)}
  .editingGeometry .gm-numbers .tile:after{content:attr(data-xy);display:grid;place-items:center;height:100%;color:#e4e6ed;font:bold 10px sans-serif;text-shadow:1px 1px 2px #000}
  .editingGeometry .gm-blocks .tile.taken{box-shadow:inset 0 0 0 80px #da493a64}
  .measure{pointer-events:none;position:absolute;z-index:19000;text-shadow:0 1px 3px #000;font:600 13px sans-serif}
  .axisG{left:0;top:0;transform-origin:0 0;border-top:2px solid currentColor}.axisG b{position:absolute;left:103%;top:-8px;white-space:nowrap}
  .pinG{color:#8edfff;transform:translate(-50%,-50%);font-size:17px}.pickG{font-size:25px;color:#ffd88b}
  `;document.head.append(css)
 })
 addEventListener('message',e=>{
  if(e.source!==parent||e.data?.sancr!==1)return
  if(e.data.type==='geometry'){opts=e.data.payload;overlay()}
  if(e.data.type==='view')view?.command(e.data.payload)
 })
 for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','click','contextmenu','dblclick'])addEventListener(kind,e=>{
  if(!opts?.on||!view||view.drag||view.space||e.button===1)return
  stop(e)
  const p=tileAt(e.clientX,e.clientY)
  if(kind==='pointerdown'){
   const n=e.target.closest('[data-object],[data-wall]'),d=n?.dataset
   down={g:d?.wall!=null?'walls':'objects',i:n?+(d.wall??d.object):-1,x:e.clientX,y:e.clientY,p,alt:e.altKey,shift:e.shiftKey}
   document.documentElement.setPointerCapture?.(e.pointerId)
  }
  if(kind==='pointermove')send('cursor',p)
  if(kind==='pointerup'&&down){
   send('geo',{...down,to:p,move:Math.hypot(e.clientX-down.x,e.clientY-down.y)>4,dh:(down.y-e.clientY)/view.k/48});down=null
  }
  if(kind==='pointercancel')down=null
 },true)
 addEventListener('keydown',e=>{
  if(e.target.closest('input,textarea,select'))return
  if(e.key==='F2'||e.key==='F8'){stop(e);if(e.key==='F2')send('geoKey',{key:'F2'});return}
  if(!opts?.on||e.code==='Space'||ViewportController.keys(e))return
  stop(e);send('geoKey',{key:e.code,ctrl:e.ctrlKey,shift:e.shiftKey})
 },true)
 addEventListener('resize',()=>requestAnimationFrame(()=>{if(view)view.auto?view.fit():view.paint()}))
})()
