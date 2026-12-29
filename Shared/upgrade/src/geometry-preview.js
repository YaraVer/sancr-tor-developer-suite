function geometryPreview(opts){
 if(!authorDev)return
 window.geo=opts
 S.zoom=opts.zoom||1
 frameCamera(true)
 if(!$('geocss')){
  const css=document.createElement('style');css.id='geocss'
  css.textContent='.geo .tile:before{content:attr(data-xy);display:grid;place-items:center;width:100%;height:100%;line-height:1;background:#314a5f55;color:#c8ece8;font-size:12px}.geo .tile.taken:before{background:#d96c4e78}.geo .tile.spawn:before{background:#74d7ae99}.geo .tile.axis:before{color:gold}.geo .piece .body,.geo .decor{outline:1px dashed #ffc98680;pointer-events:auto}.piece.is-selected .body,.decor.is-selected{outline:2px solid #5dffe3}.geo .piece.is-selected{opacity:1}.geo .piece.is-selected:after{content:"✛";color:#ffda81;font-size:24px;position:absolute;left:50%;bottom:0}'
  document.head.append(css)
  const send=(type,payload)=>parent.postMessage({sancr:1,type,payload},'*')
  let down
  for(const kind of ['pointerdown','pointermove','pointerup','click','wheel','contextmenu'])addEventListener(kind,e=>{
   if(!window.geo)return
   e.stopImmediatePropagation()
   if(e.cancelable)e.preventDefault()
   const o=e.target.closest('[data-object],[data-wall]'),p=tileAt(e.clientX,e.clientY)
   if(kind==='pointerdown')down={o,x:e.clientX,y:e.clientY}
   if(kind==='pointermove'&&down)send('cursor',p)
   if(kind==='pointerup'&&down){
    const node=down.o
    const sel=node?.dataset
    send('geo',{p,group:sel?.wall!=null?'walls':'objects',index:node?Number(sel.wall??sel.object):-1,move:!!node&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5,alt:e.altKey})
    down=null
   }
   if(kind==='wheel')send('wheel',{ctrl:e.ctrlKey,sign:-Math.sign(e.deltaY)})
  },{capture:true,passive:false})
 }
 const m=currentMap()
 ground.classList.toggle('geo',opts.grid)
 for(const node of ground.querySelectorAll('.tile')){
  let [x,y]=node.dataset.xy.split(',').map(Number)
  node.classList.toggle('taken',m.objects.some(o=>o.solid!==false&&Iso.occupied(o,x,y)))
  node.classList.toggle('spawn',m.spawn[0]===x&&m.spawn[1]===y)
  node.classList.toggle('axis',x===0||y===0)
 }
 for(const el of ground.querySelectorAll('[data-object],[data-wall]'))if(+(opts.group==='objects'?el.dataset.object:el.dataset.wall)===opts.idx)el.classList.add('is-selected')
}
