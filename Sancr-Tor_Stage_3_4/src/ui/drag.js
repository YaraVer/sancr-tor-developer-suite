// One event path for both payloads. External drops never supply the game state.
const clearTransfer=()=>{
 dragAbility=movingItem=null
 document.body.classList.remove('rpg-assigning')
 document.querySelectorAll('.receiving').forEach(el=>el.classList.remove('receiving'))
}
document.addEventListener('dragstart',e=>{
 const button=e.target.closest('button[data-ability],.rpg-cell[data-uid]')
 if(!S||!button)return
 clearTransfer();Tooltip.hide()
 if(button.dataset.uid){
  if(S.phase!=='world'||!Desk.open.has('bag'))return
  const o=Bags.find(button.dataset.uid)
  if(!o)return
  movingItem={cell:button.dataset.cell==null?null:+button.dataset.cell,one:e.shiftKey,uid:o.uid,origin:o.owner+'/'+o.slot}
 }else{
  const [id,i]=button.dataset.assign?.split('/')||[]
  dragAbility={key:button.dataset.ability,id:id||profileId,from:i===undefined?null:Number(i)}
  document.body.classList.add('rpg-assigning')
 }
 e.dataTransfer.effectAllowed='move'
 e.dataTransfer.setData('text/plain',movingItem?.uid||dragAbility.key)
})
const transferZone=e=>e.target.closest('[data-drop],[data-assign]')
document.addEventListener('dragover',e=>{
 const b=transferZone(e)
 if(!b)return
 if(movingItem&&b.dataset.drop&&Desk.open.has('bag')){
  e.preventDefault()
  const [id,slot]=b.dataset.drop.split('/')
  const o=Bags.find(movingItem.uid),target=Bags.find(b.dataset.uid)
  if(!o)return
  const it=Bags.item(o.id)
  const mount=slot&&!Bags.locked(id,slot)&&Bags.allowed(o.id).includes(slot)&&!fitReason(id,it)&&!Bags.worn(id).some(t=>t!==o&&(t.slot===slot||t.slot==='left'&&it.hands===2))
  if(mount||!slot&&(!target||(!o.slot&&o.owner===id)||Grid34.same({...o,slot:''},target)))b.classList.add('receiving')
 }else if(dragAbility&&b.dataset.assign){
  e.preventDefault()
  const [id,i]=b.dataset.assign.split('/')
  if(id===dragAbility.id&&Paths34.matches(id,Paths34.current(id,Math.floor(+i/5)),dragAbility.key))b.classList.add('receiving')
 }
})
document.addEventListener('dragleave',e=>transferZone(e)?.classList.remove('receiving'))
document.addEventListener('dragend',clearTransfer)
document.addEventListener('drop',e=>{
 const b=transferZone(e),d=dragAbility,m=movingItem
 clearTransfer()
 if(!b||!d&&!m)return
 e.preventDefault()
 if(m&&b.dataset.drop&&Desk.open.has('bag'))return putItem(b.dataset.drop,m.uid,m.origin,b.dataset.cell==null?null:+b.dataset.cell,m.one||e.shiftKey,m.cell)
 if(d&&b.dataset.assign){
  const [id,i]=b.dataset.assign.split('/')
  if(id===d.id)assignAbility(id,+i,d.key,d.from)
  else notice('Выберите ячейку того же персонажа.')
 }
})
