function profileBody(id){
 const c=D.characters[id],u=S.battle?.units.find(x=>x.id===id),s=S.characters[id]
 if(!c||!s)return
 const present=S.party.includes(id)||u||currentMap().objects.some(o=>o.id===id&&visible(o))
 const state=u?!u.hp?'Без сознания':u.guarding?'Прикрытие':u.spent?'Действие потрачено':'Готов к действию':S.activeCharacter===id?'Ведёт отряд':S.party.includes(id)?'В отряде':'Вне отряда'
 const skill=id==='celestina'&&!S.flags.charlesRecovered?'Исцеление · помощь раненому Шарлю':id==='katarina'&&!S.flags.patrolPassed?'Сон · отвлечь патруль':id==='pyrokar'?'Огонь · до '+D.battles.rules.projectiles.pyrokar.range+' клеток':''
 const gear=Bags.worn(id).map(o=>{
  const it=Bags.item(o.id)
  return `<span data-item="${esc(it.id)}" data-uid="${o.uid}" data-tip="${itemTip(it)}"><img src="${itemImage(it)}" alt=""> ${esc(it.name)}</span>`
 }).join('')||'<small>Нет надетых вещей</small>'
 let controls=btn('inventory:'+id,'Снаряжение')
 if(u)controls+=btn('unit:'+id,'Выбрать бойца',u.hp&&!u.spent&&!S.battle.won?'':'Нет действия')
 if(!u&&S.followers?.[id])controls+=btn('lead:'+id,'Вести отряд')
 if(!u&&!S.talk&&id==='celestina'&&S.mapId==='charles_room'&&!S.flags.charlesRecovered&&!S.flags.charlesSpellHealed)controls+=btn('arm:heal','Исцеление')
 if(!u&&id==='katarina'&&S.flags.katarinaJoined&&!S.flags.campaignStarted)controls+=btn('stones','Камешки')+btn('chatKat','Поговорить')
 if(!S.battle&&S.mode==='play'&&(!S.receipts.kit34||!S.receipts.fit34))controls+=btn('kit',S.receipts.kit34?'Получить вещи для примерки':'Получить проектный комплект')
 if(growth(id)?.school&&!S.battle)controls+=btn('meditate:'+id,'Медитация')+btn('talent:'+id,'Усилить огонь · 200 опыта школы')
 const r=S.resources
 return RPGUIBridge.render('profile',{
  name:authorField('/characters/'+id+'/name',esc(c.name)),role:authorField('/characters/'+id+'/role',esc(c.role)),face:face(id),place:present?esc(currentMap().title):'Вне сцены',
  state:esc(state)+(u?'':' · '+esc([...new Set([s.status,s.healthLabel].filter(Boolean))].join(' · '))),
  combat:u?`<div class="rpg-line">Здоровье <b>${u.hp} / ${u.maxHp}</b>　Атака <b>${u.attack}</b>　Защита <b>${u.defense}</b></div>`:'',
  party:S.mode==='play'&&S.currentEpisode?`<div class="rpg-line">Отряд · Вера ${r.faith} · Сплочённость ${r.unity} · Мороз ${r.frost}</div>`:'',
  talents:discipline(id)+(skill? '<p>'+esc(skill)+'</p>':''),gear,controls
 })
}
let profileId=''
function biography(id){
 if(!S.characters[id])return
 if(profileId&&id!==profileId)focusSlot=-1
 profileId=id
 if(Desk.open.has('bag')&&Bags.roster().includes(id))bagHero=id
 Desk.show('profile')
}
