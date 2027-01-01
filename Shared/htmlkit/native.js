const WorldItems=(()=>{
 const defs=D.stock51,book=()=>S.stock51??={objects:{},read:{},crafted:{}}
 for(const v of defs.variants){
  const base=Bags.item(v.baseId)
  D.items.items.push({...base,slots:Bags.allowed(v.baseId),...v.overrides,id:v.id,optional:true,initial:0})
 }
 const rows=()=>defs.objects.filter(o=>o.area===S.mapId&&(!o.require||S.flags[o.require]===true)).map(o=>{
  const t=o.bind&&currentMap().objects.find(a=>a.id===o.bind)
  return t?{...o,x:t.x,y:t.y}:o
 })
 const lookup=id=>rows().find(o=>o.id===id)
 const near=o=>Math.max(Math.abs(o.x-S.player.x),Math.abs(o.y-S.player.y))<=1
 function render(){
  return rows().map(o=>{
   if(o.kind==='pickup'&&!Transfer51.left(S.stock51?.objects,o).length)return ''
   const pic=o.noImage?'':o.kind==='container'?img('props/room/room_chest.png'):img(Bags.item(o.rows[0].item).image||'')
   return `<button data-a="fieldGo:${o.id}" title="${esc(o.title)}" style="position:absolute;${at(o.x,o.y,o.z)};transform:translate(-50%,-90%);padding:1px;pointer-events:auto;background:#20160977">${pic?'<img style="max-width:48px;max-height:44px" src="'+pic+'" alt="'+esc(o.title)+'">':esc(o.title)}</button>`
  }).join('')
 }
 function interact(id,again=false){
  const o=lookup(id);if(!o)return false
  if(S.talk||S.phase!=='world'||!near(o))return true
  const rest=(again?Transfer51.left:Transfer51.open)(book().objects,o)
  if(o.kind==='pickup'&&!rest.length){closePanel();return true}
  popup(o.title,rest.map(r=>{
   const name=r.item==='$gold'?'Золото':Bags.item(r.item).name
   const grab='fieldTake:'+id+':'+r.id+':'
   return '<p>'+esc(name)+' × '+r.qty+' '+btn(grab+'1','Взять')+(r.qty>1?btn(grab+r.qty,'Все'):'')+'</p>'
  }).join('')||esc(o.empty),btn('close','Закрыть'),'fieldStock')
  return true
 }
 function credit(id,n){
  if(id==='$gold'){
   if(S.resources.gold+n>999)return false
   S.inventory.gold=S.resources.gold+=n
  }else{
   if(S.pack.items.length+n>3000||(S.inventory[id]||0)+n>999)return false
   give(id,n)
  }
  return true
 }
 function options(o){
  if(o.owner==='chest'||S.battle)return ''
  const it=Bags.item(o.id)
  return (it.pages?btn('fieldRead:'+o.uid,book().read[it.id]?'Перечитать':'Читать'):'')+(it.recipe?btn('fieldCraft:'+o.uid,'Изготовить'):'')
 }
 function action(k){
  if(!k.startsWith('field'))return false
  if(!S||S.battle||S.phase!=='world'||S.talk)return true
  const [cmd,id,row,n]=k.split(':'),o=lookup(id)
  if(o&&cmd==='fieldGo'){
   if(near(o))interact(id);else walk({...o,solid:true})
  }else if(o&&cmd==='fieldTake'&&panel==='fieldStock'&&near(o)){
   if(!Transfer51.take(book().objects,o,row,+n,credit))notice('Нет места или содержимое изменилось.')
   else{
    if(o.setFlag)S.flags[o.setFlag]=true
    questStep();redraw();interact(id,true)
   }
  }else if(cmd==='fieldRead'||cmd==='fieldCraft'){
   const obj=Bags.find(id)
   if(!obj||obj.owner==='chest')return true
   const it=Bags.item(obj.id),r=it.recipe
   if(cmd==='fieldRead'&&it.pages){
    book().read[it.id]=true;if(it.readFlag)S.flags[it.readFlag]=true
    popup(it.name,'<b>'+esc(it.author)+'</b><div style="white-space:pre-wrap">'+esc(it.pages)+'</div>',btn('close','Закрыть'))
   }else if(cmd==='fieldCraft'&&r){
    const material=S.pack.items.filter(v=>v.id===r.need&&v.owner!=='chest'&&!v.slot&&!v.enchant)
    if(material.length<r.amount||S.inventory[r.result]>=999){notice('Нужно '+r.amount+' × '+Bags.item(r.need).name+' и место для результата.');return true}
    for(const m of material.slice(0,r.amount)){S.preferredItem=m.uid;Bags.change(r.need,-1)}
    give(r.result);book().crafted[it.id]=(book().crafted[it.id]||0)+1
    if(it.craftFlag)S.flags[it.craftFlag]=true
    closePanel();notice('Создано · '+Bags.item(r.result).name)
   }
   questStep();redraw()
  }else return false
  return true
 }
 return {options,render,interact,action}
})()
