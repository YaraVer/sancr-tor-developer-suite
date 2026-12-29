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
