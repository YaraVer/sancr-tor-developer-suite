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
  detail:it?`<strong>${authorItem(it,'name')}</strong> · ${esc(bagLabel(chosen.owner))}<p>${authorItem(it,it.description?'description':'text')}</p>`:'Выберите вещь или перенесите её в рюкзак.',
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
