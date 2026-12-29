(()=>{
 window.fitStep=(window.fitStep||0)+1
 const check=(v,m)=>{if(!v)throw Error(m)}
 const heroes=['celestina','charles','katarina','pyrokar','tan','bronn']
 const equip=(id,item,slot)=>{
  const o=S.pack.items.find(o=>o.id===item&&!o.slot)
  if(!o)throw Error('missing '+item)
  const why=Bags.transfer(o.uid,id,slot)
  check(!why,id+' '+item+' '+slot+' '+why)
 }
 const show=(extra=false)=>{
  const hero='celestina'
  fresh();enter('charles_room');redraw(true);issueKit()
  for(const id of heroes){
   if(!S.party.includes(id))S.party.push(id)
   const suit=Bags.worn(id).find(o=>o.slot==='armor')
   check(!Bags.transfer(suit.uid,id),'unequip')
   for(const [item,slot] of Object.entries({mail34:'armor',collarFit:'neck',ring34:'ring1',bandFit:'ring2',...(extra?{helmetFit:'head',capeFit:'cloak',waistFit:'belt',bootsFit:'feet'}:{})})){
    if(id!==hero)give(item)
    equip(id,item,slot)
   }
   if(id==='tan')equip(id,'stout34','right')
   if(['celestina','katarina','charles'].includes(id)){
    if(id!==hero)give('blade34')
    equip(id,'blade34','right')
    if(extra){if(id!==hero)give('shield34');equip(id,'shield34','left')}
   }
  }
  // Browser proof board. Uses the same actor renderer and real registered items.
  let grid=document.getElementById('proof')
  if(!grid){
   grid=document.createElement('div');grid.id='proof';document.body.append(grid)
   grid.style.cssText='position:fixed;inset:0;background:#211e1a;display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(4,1fr);place-items:center;z-index:500'
  }
  grid.innerHTML=Array.from({length:4},(_,d)=>heroes.map(id=>actor(id,d)).join('')).join('')
  for(const el of grid.children)el.style.cssText+=';transform:scale(2);transform-origin:center;animation:none'
 }
 try{
  switch(fitStep){
   case 1:window.onerror=m=>window.fitFault=m;show();return 'equipped'
   case 4:return 'snap-line.png'
   case 6:show(true);return 'complete wardrobe'
   case 9:return 'snap-full.png'
   case 11:
    for(const node of document.querySelectorAll('#proof .actor'))stride(node,+node.dataset.dir,true)
    return 'walking'
   case 13:return 'snap-step.png'
   case 16:
    for(const node of document.querySelectorAll('#proof .actor')){
     const id=node.dataset.hero,d=+node.dataset.dir
     check(node.gait&&+node.dataset.frame>0,'animation')
     stride(node,d,false)
     for(const f of [0,1,2,3,4]){
      applyPose(node,d,f,f?'walk':'idle')
      const body=getComputedStyle(node.querySelector('.base-fit'))
      check(body.backgroundPositionX===-80*Math.max(0,f-1)+'px'&&body.backgroundPositionY===-112*d+'px','cell '+body.backgroundPosition)
      const anchor=D.anchors[id].directions[d].frames[f]
      check(node.querySelector('.armor').dataset.anchor===[anchor.chest[0],anchor.chest[1]-1].join(','),'torso')
      if(node.querySelector('.right')){
       const grip=node.querySelector('.right'),palm=node.querySelector('.right-fist')
       check(grip.dataset.anchor===palm.dataset.anchor,'grip')
      }
     }
     applyPose(node,d,0,'attack')
    }
    return 'poses OK'
   case 18:return 'snap-attack.png'
   case 20:
    document.getElementById('proof').remove()
    fresh();enter('charles_room');issueKit();redraw(true)
    const id='celestina'
    Bags.transfer(Bags.worn(id)[0].uid,id)
    for(const [k,s] of Object.entries({blade34:'right',mail34:'armor',ring34:'ring1',bandFit:'ring2',collarFit:'neck'}))equip(id,k,s)
    redraw();inventory(id);return 'outfit'
   case 23:return 'snap-inventory.png'
   case 25:
    check(!window.fitFault,window.fitFault)
    for(const slot of ['right','armor','neck','ring1','ring2'])check(document.querySelector('.doll34 .'+slot)&&document.querySelector('#hero .'+slot),'doll '+slot)
    return 'DONE fittings'
  }
  return 'waiting'
 }catch(e){return 'FAIL step '+fitStep+' '+e+' '+e.stack}
})()
