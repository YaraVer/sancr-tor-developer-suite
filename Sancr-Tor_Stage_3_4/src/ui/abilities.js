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
