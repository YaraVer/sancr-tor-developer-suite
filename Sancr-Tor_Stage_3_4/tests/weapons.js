// Renderer-only mounts. They must never be appended to the campaign catalog or saved.
(()=>{
 window.weaponCase=(window.weaponCase||0)+1
 const check=(v,s)=>{if(!v)throw Error(s)}
 try{
  if(weaponCase===1){
   fresh();enter('charles_room');redraw(true)
   const grid=document.createElement('div')
   grid.id='weapons';grid.style.cssText='position:fixed;inset:0;z-index:500;display:grid;grid-template-columns:repeat(9,1fr);place-items:center;background:#25201b'
   const ids=['celestina','charles','katarina','pyrokar','tan','bronn']
   document.body.append(grid)
   for(const id of ids){
    const c=costume(id)
    c.named=c.baked=false
    for(const k of Object.keys(D.grips)){
     const slot=k==='shield'?'left':'right'
     c.slots={[slot]:{visual:k,hands:k==='greatsword'?2:1},armor:{id:'mail34'}}
     const actorNode=document.createElement('i')
     actorNode.className='actor fitted-actor'
     actorNode.style.cssText=`--idle:url('${img('characters/wardrobe/'+id+'_idle.png')}');--sy:0px;--sx:0px;transform:scale(1.5);transform-origin:center;animation:none`
     actorNode.preview={...c};actorNode.innerHTML=wearableLayers(c,0)
     grid.append(actorNode)
    }
   }
   return '54 non-persistent examples'
  }
  const nodes=document.querySelectorAll('#weapons .actor')
  if(weaponCase===4)return 'snap-weapons.png'
  if(weaponCase>=5&&weaponCase<=8){
   const d=weaponCase-5
   for(const n of nodes){
    const c=n.preview,slot=c.slots.right?'right':'left'
    n.style.setProperty('--sy',-d*112+'px')
    n.innerHTML=wearableLayers(c,d,0,'guard')
    const prop=n.querySelector('.'+slot)
    check(prop?.naturalWidth&&getComputedStyle(prop).position==='absolute','sprite '+idOf(c,slot))
    if(slot==='right')check(prop.dataset.anchor===n.querySelector('.right-fist').dataset.anchor,'contact')
   }
   return 'rows '+d
  }
  if(weaponCase===10)return 'DONE weapon mounts 6 x 9 x 4'
  return 'waiting'
 }catch(e){return 'FAIL step '+weaponCase+' '+e+' '+e.stack}
 function idOf(c,s){return c.id+'/'+c.slots[s].visual}
})()
