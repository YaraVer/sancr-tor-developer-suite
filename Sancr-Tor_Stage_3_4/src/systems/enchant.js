// Workshop uses existing item instances, including the reagent consumed on success.
const Forge={
 accessible(id,key){return S.pack.items.some(o=>o.id===key&&['shared',id].includes(o.owner))},
 inspect(id,uid){
  const o=Bags.find(uid),g=growth(id)
  if(!o||!g||!['shared',id].includes(o.owner)||S.phase!=='world'||S.talk||!S.party.includes(id))return 'Недоступный предмет.'
  if(!['plan34','mail34'].includes(o.id))return 'Нужны чертёж или походная броня.'
  const c=g.craft??={rank:'Новичок',known:[],analyzed:[],journal:[]}
  if(!c.analyzed.includes(uid)){
   c.analyzed.push(uid)
   if(o.id==='plan34'){c.known.push('reinforce');c.journal.push('Изучена схема защитного потока.')}
   else c.journal.push('Основа · простая броня. '+(o.enchant?'Магический след.':'Ячейка свободна.'))
  }
  return c.journal.at(-1)
 },
 check(id,uid){
  const o=Bags.find(uid),c=growth(id)?.craft
  if(S.talk||S.phase!=='world'||!S.party.includes(id)||o?.id!=='mail34'||!['shared',id].includes(o.owner))return 'Основа недоступна.'
  if(o.enchant)return 'Место зачарования занято.'
  if(!c?.known.includes('reinforce'))return 'Сначала изучите чертёж укрепления.'
  if(!c.analyzed.includes(uid))return 'Осмотрите походную броню.'
  if(!this.accessible(id,'tool34'))return 'Нужен чеканный молоток.'
  if(!this.accessible(id,'shard34'))return 'Нужен зелёный кристалл.'
  if(!['hall_1f','charles_room'].includes(S.mapId))return 'Для работы нужен стол в комнате Шарля или в таверне.'
  return ''
 },
 prepare(id,uid){
  const why=this.check(id,uid);if(why)return why
  const p=growth(id),c=p.craft
  if(p.stamina<1)return 'Не хватает выносливости.'
  if(c.prepared!==uid){
   c.prepared=uid;p.stamina--;c.journal.push('Основа подготовлена. Записана схема потока.')
  }
  return ''
 },
 apprentice(id){
  const c=growth(id)?.craft
  if(!c?.prepared||this.check(id,c.prepared)||c.rank!=='Новичок')return false
  c.rank='Подмастерье';c.journal.push('Проектная ступень · Подмастерье.');return true
 },
 commit(id,uid){
  const why=this.check(id,uid);if(why)return why
  const p=growth(id),c=p.craft
  if(c.prepared!==uid||c.rank!=='Подмастерье'||p.stamina<2)return 'Проверьте подготовку, ступень и выносливость.'
  const o=Bags.find(uid)
  const shard=S.pack.items.find(x=>x.id==='shard34'&&['shared',id].includes(x.owner))
  S.preferredItem=shard.uid;Bags.change('shard34',-1)
  p.stamina-=2;o.enchant={armor:1,source:id,recipe:'reinforce'};c.prepared=null
  c.journal.push('Укрепление · броня +1. Расход 1 кристалл и 2 выносливости.')
  emit('enchantmentCompleted',{uid,id});return ''
 }
}
