"use strict";
// ui/discipline.js
const schoolTitle=(id,j)=>['Тактика','Поддержка','Связь с Богом'][j]
const rowsOf=id=>S.rpg.rows[id]||[0,1,2]
const abilityCost=a=>a.ap?a.ap+' ОД'+(a.energy?' · '+a.energy+' БЭ':a.mana?' · '+a.mana+' М':''):'Сюжет'
function rotateRow(id,j){
 const rows=rowsOf(id).slice()
 rows.splice(rows.indexOf(j),1);rows.unshift(j)

 S.rpg.rows[id]=rows;Desk.draw();hud();Store.write()
}
function discipline(id){
 const p=growth(id),h=rules.heroes[id],u=S.battle?.units.find(x=>x.id===id)
 if(!p)return ''
 const f=p.priest,g=gearStats(id)
 const stats=`<div class="vital34"><span>Здоровье <b>${u?.hp??p.hp}/${u?.maxHp??h.hp}</b></span><span>Уровень <b>${p.level}</b></span><span>Выносливость <b>${p.stamina}/${h.stamina}</b></span><span>Опыт <b>${p.xp}/${p.level*100}</b></span><span>Мана <b>${p.school?p.mana+'/'+maxMana(id):'—'}</b></span>${f?'<span>Бож. энергия <b>'+f.energy+'/'+maxEnergy(f)+'</b></span>':''}</div>`
 const skills=Object.entries(rules.families).map(([k,t])=>'<p>'+t+' · '+(p.skills[k]==null?'—':p.skills[k]+'% · '+rules.rankNames[rankOf(p.skills[k])])+'</p>').join('')
 const magic=p.school?`<p>Огонь · школа ${arcana(id).school} · ${p.school.xp} опыта<br>Заклинание · ранг ${arcana(id).rank} · ${p.spells.fire.xp} опыта · ${arcana(id).chance}%<br>Таланты · ${p.school.talents} · усиление +${2*p.spells.fire.boost}</p>`:''
 return stats+'<small>Параметры баланса 3.4 · сила +'+(h.strength+g.strength)+' · броня '+(h.armor+g.armor)+'</small>'+magic+
 talents(id)+`<details class="rpg-history"><summary>Навыки и ремёсла</summary><div class="craft34"><div>${skills}</div><div>Готовка еды · —<p>Рыбалка · —</p>Алхимия · —<p>Зачарование · ${p.craft?.rank||'—'}</p></div></div>${(p.craft?.journal||[]).map(t=>'<p>'+esc(t)+'</p>').join('')}</details>`+(f?faithPanel(id):'')
}
function faithPanel(id){
 const p=priest(id),n=devotion(p),left=visitsLeft(p)
 const unavailable=S.battle?'В бою обращения недоступны':!left?'Лимит визита исчерпан':''
 return `<details class="rpg-history faith34"><summary>Связь с Богом · ${p.sense}/100 · ${rules.tiers[n-1]}</summary>
 ${p.name==='Мелиокс'?'<img src="'+img('codex/meliox.png')+'" width="122" alt="Мелиокс"><p>Бог Света. Покровитель паладинов, доблести, закона и порядка. Звёздное отражение — драконье крыло.</p>':''}
 <p>Покровитель · ${p.name}</p><p>Энергия ${p.energy}/${maxEnergy(p)} · осталось обращений ${left}</p>
 <p>${n>=3?(S.battle&&!p.free?'Ответ использован.':'Один бесплатный ответ за бой. '):''}${n>=4?'Аура защиты +1. ':''}${n===5?'Благословение +2 к силе действий.':''}</p>
 <p>Проектные варианты до конца следующего боя</p>
 ${btn('vow:'+id+'/virtue','Добродетель · защита +'+(n+1)+' · −2 выносл.',unavailable|| (growth(id).stamina<2?'Мало выносливости':''))}
 ${btn('vow:'+id+'/tempt','Искушение · сила +'+(n+1)+' · броня −'+n,unavailable)}
 ${p.history.map(e=>'<p>'+esc(e.reason)+' · '+(e.change>0?'+':'')+e.change+'</p>').join('')}</details>`
}
;
// ui/abilities.js
const kindLabel={divine:'Связь с Богом',skill:'Навык',spell:'Заклинание'}
let focusSlot=-1,dragAbility=null
function actionSlot(id,i,hudOnly=false){
 const key=Loadout.get(id)[i],kind=D.interface.keys[i],a=D.abilities[key],num=i%5+1
 const label=schoolTitle(id,Math.floor(i/5))+' '+num
 const active=Paths34.current(id,Math.floor(i/5)),pct=key?Paths34.skill(id,key).pct:0
 const tip=a?label+' · '+a.name:label+' · Выбрать'
 return `<button style="--learned:${pct}%" class="rpg-action ${kind} ${!hudOnly&&i===focusSlot?'active':''}" data-a="${hudOnly?'invoke':'slot'}:${id}/${i}" data-assign="${id}/${i}" data-tip="${esc(tip)}" aria-label="${esc(tip)}" ${key?'data-ability="'+key+'" draggable="true"':''}>${a?'<img draggable="false" alt="" src="'+img(a.icon)+'">':num}${hudOnly?'':'<span>'+(a?esc(a.name)+'<br>'+abilityCost(a)+'<br><b>'+Math.floor(pct)+'%</b>':active?'Выбрать умение':'—')+'</span>'}</button>`
}
let disciplineRow=0,choosingPath=false
function talents(id){
 if(!Bags.roster().includes(id))return ''
 const j=disciplineRow,key=Paths34.current(id,j),path=D.disciplines[key],progress=Paths34.progress(id,key)
 const options=Object.entries(D.disciplines).filter(([,d])=>d.row===j)
 const tabs=rowsOf(id).map(r=>{
  const selected=Paths34.current(id,r),meter=Paths34.progress(id,selected)
  return `<button data-a="section:${id}/${r}" class="${r===j?'active':''}" data-tip="${esc(meter.text)}">${schoolTitle(id,r)}<i style="width:${meter.pct}%"></i></button>`
 }).join('')
 const menu=options.map(([k,d])=>{
  const why=Paths34.blocked(id,k)
  return btn('path:'+id+'/'+k,esc(d.name)+(why?' · '+why:''),why,k===key?'active':'')
 }).join('')
 const selected=focusSlot>=0&&Math.floor(focusSlot/5)===j&&!choosingPath
 const choices=(path?.actions||[]).filter(k=>Paths34.matches(id,key,k)).map(k=>{
  const a=D.abilities[k],reason=k==='heavy'&&gearStats(id).weapon?.range>1?'Нужно ближнее оружие':''
  return `<button data-a="choose:${id}/${k}" data-ability="${k}" data-tip="${esc(a.name)}" draggable="true" ${reason?'disabled':''}><img width="23" draggable="false" alt="" src="${img(a.icon)}">${esc(a.name)} · ${reason||abilityCost(a)}</button>`
 }).join('')
 const hint=['Выберите стиль боя','Школа магии или помощь','Выберите направление'][j]
 return `<div class="rpg-caption">Боевые специализации</div><div class="paths34">${tabs}</div>
 <div class="row34"><div class="selection34">
 ${btn('pathMenu:'+id,(path?esc(path.name):hint)+'　▾','','pick34')}
 ${btn('raise:'+id+'/'+j,'В начало')}
 </div>
 ${choosingPath?'<div class="path-list">'+menu+'</div>':''}
 ${path?' <div class="progress34"><i style="width:'+progress.pct+'%"></i><span>'+esc(progress.text)+' · '+Math.floor(progress.pct)+'%</span></div>':''}
 <div class="hex34">${Array.from({length:5},(_,i)=>actionSlot(id,j*5+i)).join('')}</div>
 ${selected&&path?'<div class="choose34">'+choices+btn('clear:'+id,'Снять',Loadout.get(id)[focusSlot]?'':'Ячейка пуста')+btn('unslot','Свернуть')+'</div>':''}
 </div>`
}
function assignAbility(id,i,key,from=null){
 if(key&&!Paths34.current(id,Math.floor(i/5)))return notice('Сначала выберите направление.')
 if(!Loadout.set(id,i,key,from))return notice('Выберите ячейку подходящего типа.')
 focusSlot=-1;Store.write();hud()
 if(Desk.open.has('profile'))Desk.draw()
}
function dispatchAbility(a,k){
 const [id,n]=k.split('/'),i=Number(n)
 if(a==='slot'){
  disciplineRow=Math.floor(i/5)
  choosingPath=!Paths34.current(id,disciplineRow)
  focusSlot=choosingPath?-1:i
  biography(id)
 }
 if(a==='clear')assignAbility(id,focusSlot,null)
 if(a==='choose'){
  if(!D.abilities[n])return
  const first=D.interface.keys.indexOf(D.abilities[n].kind)
  let pick=focusSlot
  if(pick===-1){
   pick=Array.from({length:5},(_,j)=>first+j).find(j=>!Loadout.get(id)[j])
   if(pick==null)return notice('Выберите ячейку для замены.')
   if(Loadout.get(id).includes(n))return notice('Уже назначено.')
  }
  assignAbility(id,pick,n)
 }
}
document.addEventListener('contextmenu',e=>{
 const b=e.target.closest('[data-assign]')
 if(!b)return
 e.preventDefault()
 const [id,i]=b.dataset.assign.split('/')
 assignAbility(id,+i,null)
})
;
// ui/profile.js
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
  name:esc(c.name),role:esc(c.role),face:face(id),place:present?esc(currentMap().title):'Вне сцены',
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
;
// ui/bag.js
const itemImage=it=>img(it.image||({salted_meat:'objects/meat.png','Key01-01':'props/dungeon/keys_1_1.png'})[it.id]||(it.slots?.length?'ui/gear/'+it.slots[0]+'.png':'objects/scroll.png'))
const itemTip=it=>esc(it.name+' · '+(it.description||it.text||''))
const bagLabel=id=>id==='shared'?'Общие запасы':id==='chest'?'Сундук Шарля':nameOf(id)
let bagHero='',movingItem=null
let pocket='shared',packPane='items',dollDir=0
function itemButton(o,active,count=1,cell=null){
 const it=Bags.item(o.id)
 return `<button ${cell==null?'':'data-drop="'+pocket+'" data-cell="'+cell+'"'} data-a="item:${o.uid}" data-uid="${o.uid}" data-item="${esc(it.id)}" draggable="${!S.battle}" class="rpg-cell ${active===o?'active':''}" data-tip="${itemTip(it)}"><img draggable="false" alt="${esc(it.name)}" src="${itemImage(it)}">${count>1?'<b>'+count+'</b>':''}</button>`
}
function quickSlots(){
 return Bags.worn(S.activeCharacter).filter(o=>Object.hasOwn(D.equipment,o.slot)).map(o=>{
  const it=Bags.item(o.id)
  return `<button class="quick" data-item="${esc(it.id)}" data-uid="${o.uid}" data-a="fast:${o.uid}" data-tip="${itemTip(it)}"><img src="${itemImage(it)}" alt="${esc(it.name)}"></button>`
 }).join('')
}
function inventory(hero,selection){
 const people=Bags.roster()
 bagHero=people.includes(hero)?hero:people.includes(S.battle?.selected)?S.battle.selected:people.includes(S.activeCharacter)?S.activeCharacter:people[0]
 if(selection&&Bags.find(selection)&&!Bags.find(selection).slot)pocket=Bags.find(selection).owner
 if(selection)S.inventorySelection=selection
 if(Desk.open.has('profile')){if(profileId!==bagHero)focusSlot=-1;profileId=bagHero}
 Desk.show('bag')
}
function bagBody(selection){
 const people=Bags.roster(),access=['shared',bagHero,...(Bags.chest()?['chest']:[])]
 if(!access.includes(pocket))pocket='shared'
 const worn=Bags.worn(bagHero),tab=S.rpg.tab
 const list=S.pack.items.filter(o=>o.owner===pocket&&!o.slot&&(tab==='all'||Bags.item(o.id).category===tab))
 const selected=selection||S.inventorySelection
 const chosen=[...list,...worn].find(o=>o.uid===selected)||list[0]
 S.inventorySelection=chosen?.uid||''
 const it=chosen&&Bags.item(chosen.id)
 const {cells:layout,index}=Grid34.layout(pocket)
 const size=Math.max(48,Math.ceil((Math.max(-1,...layout.keys())+2)/8)*8)
 const cells=Array.from({length:size},(_,i)=>{
  const g=layout.get(i)
  if(!g)return `<div class="rpg-cell empty" data-drop="${pocket}" data-cell="${i}"></div>`
  const row=g.includes(chosen)?chosen:g[0]
  return tab==='all'||Bags.item(row.id).category===tab?itemButton(row,chosen,g.length,i):''
 })
 const vitals=growth(bagHero),base=rules.heroes[bagHero],weapon=gearStats(bagHero).weapon
 const family=weapon?.family
 const power=rawHit(weapon?.damage??base.power,family?proficiency(bagHero,family):0,base.strength+gearStats(bagHero).strength)
 const summary=`<div class="load-stats"><span>Здоровье <b>${vitals.hp}/${base.hp}</b></span><span>Выносливость <b>${vitals.stamina}/${base.stamina}</b></span><span data-tip="До защиты цели и временных эффектов">Удар <b>${power}</b></span><span>Дальность <b>${weapon?.range||1}</b></span></div>`
 const mount=k=>{
  const o=worn.find(o=>o.slot===k),label=D.interface.slots[k]||D.equipment[k].label
  const lock=Bags.locked(bagHero,k),why=lock?'Левая рука занята двуручным оружием. Снимите его с правой руки.':label
  const ghost=D.interface.slots[k]?`<img alt="" draggable="false" src="${img('ui/gear/'+k+'.png')}">`:''
  return `<div class="rpg-mount ${lock?'locked':''}" data-drop="${bagHero}/${k}" data-tip="${why}" aria-disabled="${lock}">${o?itemButton(o,chosen):'<div class="rpg-cell empty">'+ghost+'</div>'}<small>${label}</small></div>`
 }
 let actions=''
 if(it&&!S.battle){
  if(Grid34.mayStack(chosen)){
   if(layout.get(index.get(chosen.uid)).length>1)actions+=btn('split:'+chosen.uid,'Отделить 1')
   if(list.some(row=>Grid34.same(row,chosen)&&index.get(row.uid)!==index.get(chosen.uid)))actions+=btn('merge:'+chosen.uid,'Объединить')
  }
  actions+=workshop(bagHero,chosen)
  if(chosen.owner!=='chest'&&!it.slots&&!it.hands&&(!it.optional||it.potion))actions+=btn('fast:'+chosen.uid+(it.potion?'/'+bagHero:''),'Применить','','primary')
  if(chosen.slot)actions+=btn('put:'+bagHero,'Снять')
  else for(const slot of Bags.allowed(it.id))actions+=btn('put:'+bagHero+'/'+slot,D.interface.slots[slot]||D.equipment[slot].label,fitReason(bagHero,it)||(Bags.locked(bagHero,slot)?'Занято двуручным оружием':worn.some(o=>o.slot===slot)?'Сначала освободите ячейку':it.hands===2&&worn.some(o=>o.slot==='left')?'Сначала освободите левую руку':''))
  for(const key of access)if(chosen.owner!==key)actions+=btn('put:'+key,'В '+(key==='shared'?'запасы':key==='chest'?'сундук':'сумку'))
  for(const key of people)if(key!==bagHero)actions+=btn('put:'+key,'Передать · '+esc(nameOf(key).split(' ')[0]))
 }
 const count=owner=>S.pack.items.filter(o=>!o.slot&&o.owner===owner).length
 return RPGUIBridge.render('bag',{
  people:people.map(k=>`<button data-drop="${k}" data-a="bagHero:${k}" class="${bagHero===k?'active':''}">${face(k)} ${esc(nameOf(k).split(' ')[0])}</button>`).join(''),
  bio:btn('bio:'+bagHero,'Персонаж　B'),
  left:['head','cloak','right','ring1','belt'].map(mount).join(''),right:['neck','armor','left','ring2','feet'].map(mount).join(''),
  model:paperDoll(bagHero,dollDir),defense:summary+outfitDefense(bagHero),pane:packPane,
  belt:Object.keys(D.equipment).map(mount).join(''),
  tabs:Object.entries(D.interface.tabs).map(([k,t])=>btn('filter:'+k,t,'',tab===k?'active':'')).join(''),
  owners:access.map(k=>`<button data-drop="${k}" data-a="pocket:${k}" class="${pocket===k?'active':''}">${k==='shared'?'Общие запасы':k==='chest'?'Сундук':'Личные'} · ${count(k)}</button>`).join(''),
  owner:pocket,tab,items:cells.join(''),
  amount:list.length?'Предметов · '+list.length:tab==='all'?'Пусто':'Нет предметов этой категории',
  gold:`<b><img alt="" src="${itemImage(Bags.item('gold'))}"> Золото　${S.resources.gold}</b>`,
  detail:it?`<strong>${esc(it.name)}</strong> · ${esc(bagLabel(chosen.owner))}<p>${esc(it.description||it.text)}</p>`:'Выберите вещь или перенесите её в рюкзак.',
  actions,guide:S.battle?'Во время боя доступен только осмотр.':'Перетащите стопку в ячейку. Shift — по одной вещи. На портрет — передать одну.'
 })
}
function filterBag(a,k){
 packPane='items'
 if(a==='filter'&&Object.hasOwn(D.interface.tabs,k))S.rpg.tab=k
 if(a==='pocket')pocket=k
 S.inventorySelection='';inventory(bagHero);Store.write()
}
function putItem(dest,uid=S.inventorySelection,origin,cell,one,from){
 const [owner,slot]=dest.split('/')
 const o=Bags.find(uid)
 if(!o||origin&&origin!==o.owner+'/'+o.slot)return notice('Вещь перемещена.')
 const local=cell!=null&&!o.slot&&o.owner===owner
 if(!local&&cell!=null){
  const destRow=Grid34.layout(owner).cells.get(cell)?.[0]
  if(destRow&&(!Grid34.same({...o,slot:''},destRow)))return notice('Ячейка занята другой вещью.')
 }
 if(cell!=null&&(!Number.isSafeInteger(cell)||cell<0||cell>4095))return notice('За пределами сумки.')
 const error=local?Grid34.move(uid,cell,one,from):Bags.transfer(uid,owner,slot,origin)
 if(!error&&cell!=null&&!local)o.cell=cell
 if(error)return notice(error)
 redraw();Store.write()
 inventory(!error&&S.party.includes(owner)?owner:bagHero,uid)
}
function fastItem(key){
 const [uid,hero]=key.split('/')
 const o=Bags.find(uid)
 if(!o||o.owner==='chest'||S.battle||S.talk)return
 if(Bags.item(o.id).potion){const why=drink(o.owner==="shared"&&S.party.includes(hero)?hero:o.owner==="shared"?S.activeCharacter:o.owner,uid);if(why)notice(why);hud();Store.write();return}
 S.preferredItem=uid;useItem(o.id)
}
function workshop(id,o){
 const c=growth(id)?.craft
 if(!['mail34','plan34'].includes(o.id)||S.battle)return ''
 const step=o.id==='plan34'?'study':!c?.analyzed.includes(o.uid)?'inspect':c.prepared!==o.uid?'prepare':c.rank==='Новичок'?'learn':'finish'
 const title={study:'Изучить чертёж',inspect:'Осмотреть',prepare:'Подготовить · 1 выносл.',learn:'Освоить ступень Подмастерья',finish:'Подтвердить · броня +1'}
 if(o.enchant)return '<p>Зачарование · броня +1</p>'
 return `<div class="workshop34"><img width="24" src="${img('ui/kit/forge34.png')}" alt=""> ${btn('forge:'+step,title[step])}${step==='finish'?'<p>Простой поток · без риска при подготовке. Цена — 1 кристалл и 2 выносливости. Повторное наложение исключено.</p>':''}</div>`
}
function workItem(step){
 const uid=S.inventorySelection,id=bagHero
 const result=step==='finish'?Forge.commit(id,uid):step==='prepare'?Forge.prepare(id,uid):step==='learn'?(Forge.apprentice(id)?'':'Нужна подготовленная основа.'):Forge.inspect(id,uid)
 notice(result||growth(id).craft.journal.at(-1));Desk.draw();Store.write()
}
;
// ui/windows.js
// Anchors are fractions of the available travel, independent of resolution.
const Desk={
 open:new Set(),drag:null,
 reset(){
  this.open.clear();this.drag=null;focusSlot=-1;disciplineRow=0;choosingPath=false;clearTransfer()
  pocket='shared';dollDir=0;packPane='items';profileId=bagHero=''
 },
 show(key){
  this.open.add(key);panel=key;this.draw()
 },
 toggle(key){
  if(this.open.has(key))return this.hide(key)
  const id=bagHero||profileId||S.battle?.selected||S.activeCharacter
  if(key==='bag')inventory(id)
  else biography(id)
 },
 hide(key){
  this.open.delete(key)
  if(key==='profile'){focusSlot=-1}
  if(!this.open.size)return closePanel()
  panel=[...this.open][0];this.draw()
 },
 pair(){return this.open.size===2&&S.rpg.docked},
 draw(){
  const both=this.open.size===2,pair=this.pair()
  const old={}
  for(const win of document.querySelectorAll('[data-window]')){
   old[win.dataset.window]=[win.querySelector('.rpg-scroll').scrollTop,[...win.querySelectorAll('details')].map(d=>d.open),win.querySelector('.rpg-grid')?.scrollTop,win.querySelector('.rpg-grid')?.dataset.scope]
  }
  const out=['profile','bag'].filter(k=>this.open.has(k)).map(kind=>{
   const profile=kind==='profile'
   return RPGUIBridge.render('window',{kind,title:profile?'Персонаж':'Инвентарь',key:profile?'B':'I',
    dock:both?btn('dock',pair?'Разделить':'Соединить'):'',
    body:profile?profileBody(profileId):bagBody()})
  }).join('')
  $('modal').innerHTML=`<div class="rpg-layer">${pair?'<div class="rpg-pair">'+out+'</div>':out}<div class="rpg-snap">Отпустите, чтобы соединить окна</div></div>`
  for(const win of document.querySelectorAll('[data-window]')){
   const k=win.dataset.window,t=old[k]
   win.style.zIndex=k===panel?2:1
   if(t){
    win.querySelectorAll('details').forEach((d,i)=>d.open=!!t[1][i])
    win.querySelector('.rpg-scroll').scrollTop=t[0]
    const grid=win.querySelector('.rpg-grid')
    if(grid&&grid.dataset.scope===t[3])grid.scrollTop=t[2]
   }
  }
  this.layout()
 },
 bounds(el){return [Math.max(0,innerWidth-el.offsetWidth),Math.max(0,innerHeight-el.offsetHeight)]},
 place(el,x,y){
  const [w,h]=this.bounds(el)
  el.style.left=Math.max(0,Math.min(w,x))+'px'
  el.style.top=Math.max(0,Math.min(h,y))+'px'
  el.style.setProperty('--desk-x',el.style.left);el.style.setProperty('--desk-y',el.style.top)
 },
 layout(){
  if(!this.open.size)return
  const pair=this.pair(),both=this.open.size===2
  for(const el of document.querySelectorAll(pair?'.rpg-pair':'[data-window]')){
   const k=pair?'pair':el.dataset.window,[w,h]=this.bounds(el)
   const pos=S.rpg.positions[k]
   const left=k==='profile',narrow=innerWidth<1300
   const gap=Math.max(8,(innerWidth-1298)/2)
   let x=w/2,y=h/2
   if(both&&!pair){x=left?gap:w-gap;if(narrow)y=left?8:h-8}
   if(pos){x=w*pos[0];y=h*pos[1]}
   this.place(el,x,y)
  }
 },
 dock(){
  S.rpg.docked=!S.rpg.docked;this.draw();Store.write()
 },
 begin(e){
  const win=e.target.closest('[data-window]')
  if(!win||e.button!==0)return false
  panel=win.dataset.window
  for(const w of document.querySelectorAll('[data-window]'))w.style.zIndex=w===win?2:1
  if(!e.target.closest('.rpg-handle')||e.target.closest('button'))return false
  const el=this.pair()?win.parentElement:win,r=el.getBoundingClientRect()
  this.drag={el,x:e.clientX,y:e.clientY,a:r.left,b:r.top,key:this.pair()?'pair':panel,pid:e.pointerId}
  e.preventDefault();return true
 },
 move(e){
  const d=this.drag
  if(!d||d.pid!==e.pointerId)return false
  const dx=e.clientX-d.x,dy=e.clientY-d.y
  if(!moved&&Math.abs(dx)+Math.abs(dy)<4)return true
  moved=true;this.place(d.el,d.a+dx,d.b+dy)
  if(this.open.size===2&&!this.pair()){
   const other=document.querySelector('[data-window]:not([data-window="'+d.key+'"])')
   const r=other.getBoundingClientRect(),t=d.el.getBoundingClientRect()
   const near=Math.min(Math.abs(t.right-r.left),Math.abs(t.left-r.right))<32&&Math.min(t.bottom,r.bottom)>Math.max(t.top,r.top)+25
   d.snap=near||e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom
   other.classList.toggle('rpg-target',d.snap)
   document.querySelector('.rpg-snap').classList.toggle('show',d.snap)
  }
  return true
 },
 finish(e){
  const d=this.drag
  if(!d||e.pointerId!=null&&e.pointerId!==d.pid)return
  this.drag=null
  if(!moved)return
  if(e.type==='pointerup'){
   const [w,h]=this.bounds(d.el),r=d.el.getBoundingClientRect()
   S.rpg.positions[d.key]=[w?Math.min(1,Math.max(0,r.left/w)):.5,h?Math.min(1,Math.max(0,r.top/h)):.5]
   if(d.snap)return this.dock()
   Store.write()
  }else this.draw()
 }
}
;
// ui/tooltip.js
const Tooltip={
 target:null,
 content(el){
  const {item,ability,tip,assign,drop,uid}=el.dataset
  const obj=item?Bags.item(item):D.abilities[ability]
  if(!obj){
   if(assign)return '<strong>'+esc(tip.split(' · ')[0])+'</strong>Выберите действие в карточке персонажа.'
   if(drop?.includes('/')){
    const [hero,key]=drop.split('/')
    const title=D.interface.slots[key]||D.equipment[key]?.label
    return '<strong>'+esc(title)+'</strong>'+esc(Bags.locked(hero,key)?tip:'Свободная ячейка')
   }
   return esc(tip)
  }
  const typeNames={quest_consumable:'Лечебное средство',resource:'Припасы',quest_item:'Задание',custom:'Особый предмет',loot:'Добыча',weapon:'Оружие',armor:'Броня'}
  const category=item?D.interface.tabs[obj.category]:kindLabel[obj.kind]
  const type=obj.subtype||(obj.family?rules.families[obj.family]:typeNames[obj.type])
  const enchant=uid&&Bags.find(uid)?.enchant
  const entries=[['Урон',obj.damage],['Защита',enchant?(obj.defense||0)+enchant.armor:obj.defense],['Эффект',obj.effect],['Требования',obj.requirements],['Ресурсы',obj.cost]]
  if(obj.range)entries.push(['Дальность',obj.range+' кл.'])
  if(item){
   if(enchant)entries.push(['В том числе зачарование','+'+enchant.armor])
   if(obj.family)entries.push(['Необходимый ранг',rules.rankNames[obj.rank||0]])
   if(obj.models)entries.push(['Кому подходит',obj.models.map(nameOf)])
   if(obj.hands)entries.push(['Рук',obj.hands])
   for(const [k,name] of Object.entries({mana:'Запас маны',chance:'Срабатывание, п. п.',regen:'Мана за раунд',pierce:'Пробивание',strength:'Сила',divine:'Сила молитв',drain:'Урон за раунд',restore:'Восстановление маны'}))if(obj[k])entries.push([name,obj[k]])
   for(const [k,v] of Object.entries(obj.resist||{}))entries.push(['Сопротивление · '+({fire:'огонь',light:'свет',arcane:'магия'}[k]||k),v+'%'])
  }
  if(ability){
   const hero=assign?.split('/')[0]||profileId
   if(growth(hero))entries.push(['Освоение',Paths34.skill(hero,ability).text])
   for(const [label,k] of [['ОД','ap'],['Мана','mana'],['Божественная энергия','energy'],['Перезарядка','cd']])if(obj[k])entries.push([label,obj[k]])
   if(ability==='fire'&&growth('pyrokar')){const c=arcana('pyrokar');entries.push(['Срабатывание',c.chance+'%'],['До защиты',c.power])}
  }
  const format=v=>Array.isArray(v)?v.join(', '):typeof v==='object'?Object.entries(v).map(([k,x])=>k+' '+x).join(', '):v
  const lines=entries.filter(([,v])=>v!=null&&v!=='').map(([label,v])=>'<div><b>'+label+'</b>　'+esc(format(v))+'</div>').join('')
  return `<div class="rpg-tip-head"><img alt="" src="${item?itemImage(obj):img(obj.icon)}"><div><strong>${esc(obj.name)}</strong>${esc([...new Set([category,type].filter(Boolean))].join(' · '))}</div></div>${obj.proposal?'<em>Проектное предложение</em>':''}${lines}${obj.description||obj.text?'<i>'+esc(obj.description||obj.text)+'</i>':''}${assign?'<small>ПКМ · Снять назначение</small>':''}`
 },
 move(e){
  const box=$('tip'),t=e.target.closest('[data-tip]')
  if(!t||movingItem||dragAbility||Desk.drag){this.hide();return}
  if(t!==this.target||!box.textContent){box.innerHTML=this.content(t);this.target=t}
  const x=e.clientX,y=e.clientY,w=box.offsetWidth,h=box.offsetHeight
  const clamp=(v,max)=>Math.max(4,Math.min(v,max-4))
  box.style.left=clamp(x+16+w>innerWidth-4?x-w-16:x+16,innerWidth-w)+'px'
  box.style.top=clamp(y+16+h>innerHeight-4?y-h-12:y+16,innerHeight-h)+'px'
 },
 hide(){this.target=null;$('tip').textContent=''}
}
window.addEventListener('blur',()=>Tooltip.hide())
document.addEventListener('pointerout',e=>{if(!e.relatedTarget||Tooltip.target&&!Tooltip.target.contains(e.relatedTarget))Tooltip.hide()})
document.addEventListener('scroll',()=>Tooltip.hide(),true)
;
// ui/drag.js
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
;
// ui/rpg-ui-bridge.js
// Templates contain static markup. Each renderer escapes its dynamic values.
const RPGUIBridge={
 render(name,values){
  return $('rpg-'+name).innerHTML.replace(/\{\{(\w+)\}\}/g,(_,k)=>values[k]??'')
 }
}
RPGUIBridge.route=function(a,k){
 switch(a){
  case 'pane':packPane=k;Desk.draw();break
  case 'rotateDoll':dollDir=(dollDir+Number(k)+4)%4;Desk.draw();break
  case 'split':case 'merge':{
   const why=Grid34.arrange(k,a==='split')
   if(why)notice(why)
   else {Store.write();Desk.draw()}
   break
  }
  case 'section':case 'pathMenu':case 'path':{
   const [id,value]=k.split('/')
   if(id!==profileId||!Bags.roster().includes(id))break
   focusSlot=-1
   if(a==='section'){disciplineRow=Number(value);choosingPath=!Paths34.current(id,disciplineRow)}
   if(a==='pathMenu')choosingPath=!choosingPath
   if(a==='path'&&Paths34.choose(id,value)){choosingPath=false;disciplineRow=D.disciplines[value].row;hud();Store.write()}
   Desk.draw();break
  }
  case 'raise':{const [id,j]=k.split('/');rotateRow(id,+j);break}
  case 'unslot':focusSlot=-1;Desk.draw();break
  case 'vow':{const [id,path]=k.split('/');if(invokeDeity(id,path)){Store.write();Desk.draw()}break}
  case 'forge':workItem(k);break
  case 'kit':issueKit();Store.write();inventory(profileId);break
  case 'meditate':case 'talent':if(!(a==='meditate'?meditate(k):talent(k)))notice('Нужны источник силы или свободный опыт школы.');Desk.draw();Store.write();break
  case 'invoke':invokeSlot(k);break
  case 'slot':case 'choose':case 'clear':dispatchAbility(a,k);break
  case 'dismiss':Desk.hide(k);break
  case 'dock':Desk.dock();break
  case 'filter':case 'pocket':filterBag(a,k);break
  case 'inventory':inventory(k||profileId);break
  case 'item':inventory(bagHero,k);break
  case 'bagHero':pocket=k;S.inventorySelection='';inventory(k);break
  case 'put':putItem(k);break
  case 'bio':biography(k);break
  default:return false
 }
 return true
}
function hotActions(){
 const id=S.battle?S.battle.selected:S.activeCharacter
 if(!id||!Bags.roster().includes(id))return ''
 return `<div class="rpg-hot" style="--sections:${rowsOf(id).length}">${rowsOf(id).map(j=>'<div data-section="'+j+'"><small>'+schoolTitle(id,j)+'</small>'+Array.from({length:5},(_,i)=>actionSlot(id,j*5+i,true)).join('')+'</div>').join('')}</div>`
}
// Real commands use the same dispatcher as the base HUD.
const gameActions={
 guard(id){
  if(!S.battle||S.battle.won||unit()?.id!==id||unit().spent)return notice('Прикрытие доступно бойцу с действием в бою.')
  handler('guard')
 },
 heal(){
  if(S.battle||S.mapId!=='charles_room'||S.flags.charlesSpellHealed||S.flags.charlesRecovered)return notice('Исцеление доступно в начале пролога у кровати Шарля.')
  handler('arm:heal')
 },
 fire(){if(prepareCommand('fire'))redraw()},
 heavy(){if(prepareCommand('heavy'))redraw()},
 dash(){if(prepareCommand('dash'))redraw()}
}
function invokeSlot(k){
 const [id,n]=k.split('/')
 if(!free()||!Bags.roster().includes(id))return
 const command=D.abilities[Loadout.get(id)[+n]]
 if(!command)return dispatchAbility('slot',k)
 if(S.battle&&unit()?.id!==id)return
 if(command.energy){if(prepareCommand(command.action))redraw();return}
 gameActions[command.action]?.(id)
}
