// grid3d · inventory credit uses the game's own equipment factory, slots and save system.
const Field51=(()=>{
 const defs=FieldRules51.items,views=new Map(),near=document.createElement('div'),page=document.createElement('dialog')
 for(const v of FieldRules51.variants)defs[v.id]={...defs[v.baseId],...v.overrides}
 near.id='take51';near.style='position:fixed;bottom:21%;left:40%;z-index:101'
 page.style='max-width:85vw;background:#191612;color:#ffe7b0;border:1px solid #c09e68;padding:22px'
 document.body.append(near,page)
 const book=()=>flags.kit51??={}, enabled=o=>o.area===+!!L2&&(!o.require||!!flags[o.require]||!!flags.kit51?.$set?.[o.require])
 const closeEnough=o=>enabled(o)&&step==='play'&&Math.hypot(H[sel].x-o.x,H[sel].y-o.y)<1.55
 function button(host,label,cb){
  const el=document.createElement('button');el.textContent=label;el.onclick=cb;host.append(el)
 }
 function sprite(o){
  let g=new THREE.Group();S.add(g)
  g.position.set(o.x,floorH(o.x,o.y)+o.z,o.y)
  if(o.noImage)mesh(cyl(.13,.13,.025),gold,0,.025,0,g)
  else if(o.kind==='container'){
   mesh(bx(.67,.4,.45),wood,0,.2,0,g)
   for(let x of [-.22,.22])mesh(bx(.044,.412,.46),iron,x,.2,0,g)
   mesh(bx(.075,.10,.03),gold,0,.29,.232,g)
  }else{
   const slot=defs[o.rows[0].item].s
   if(slot==='wpn'){
    mesh(bx(.055,.54,.055),wood,0,.27,0,g)
    mesh(bx(.26,.17,.052),iron,.08,.42,0,g)
   }else if(slot==='helm'){
    mesh(new THREE.SphereGeometry(.21,12,8,0,Math.PI*2,0,Math.PI/2),iron,0,.07,0,g)
    mesh(cyl(.22,.22,.06),gold,0,.06,0,g)
   }else{
    mesh(cyl(.19,.19,slot==='armor'?.36:.09),slot==='armor'?iron:cloth,0,slot==='armor'?.19:.06,0,g)
    mesh(bx(.09,.08,.05),gold,0,.08,.19,g)
   }
  }
  return g
 }
 function credit(id,n){
  if(id==='$gold')flags.gold=(flags.gold||0)+n
  else{
   const t=defs[id],bag=flags.bag??=[]
   if(bag.length+n>3000)return false
   for(let i=0;i<n;i++)bag.push(item(t.name,t.s,t.d,t.a,t.h))
  }
  return true
 }
 function list(o,first){
  if(!closeEnough(o))return
  const rows=first?Transfer51.open(book(),o):Transfer51.left(book(),o)
  page.replaceChildren();page.append(rows.length?o.title:o.empty)
  for(const r of rows){
   const line=document.createElement('p');line.append((defs[r.item]?.name||'Золото')+' × '+r.qty+' ')
   for(const n of new Set([1,r.qty]))button(line,n===1?'Взять':'Все',()=>{
    if(!page.open||!closeEnough(o))return
    if(Transfer51.take(book(),o,r.id,n,credit)){
     if(o.setFlag){flags[o.setFlag]=true;(book().$set??={})[o.setFlag]=true}
     if(o.kind==='pickup'&&!Transfer51.left(book(),o).length)page.close()
     else list(o,false)
     sync()
    }else page.append('Недостаточно места')
   })
   page.append(line)
  }
  button(page,'Закрыть',()=>page.close())
  if(first){paused=true;page.showModal()}
 }
 page.onclose=()=>{paused=false;sync()}
 page.onkeydown=e=>e.stopPropagation()
 let last=''
 function sync(){
  const found=[]
  for(const o of FieldRules51.objects){
   let g=views.get(o.id)
   if(g&&!g.parent){S.add(g)}
   if(o.area!==+!!L2){if(g)g.visible=false;continue}
   if(!g){g=sprite(o);views.set(o.id,g)}
   g.visible=enabled(o)&&(o.kind==='container'||Transfer51.left(flags.kit51,o).length>0)
   if(g.visible&&!paused&&closeEnough(o))found.push(o)
  }
  const key=found.map(o=>o.id).join('/')
  if(last===key)return
  last=key;near.replaceChildren()
  for(const o of found)button(near,o.title||'Осмотреть',()=>list(o,true))
 }
 return {sync}
})()
