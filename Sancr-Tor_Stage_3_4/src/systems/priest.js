const priest=id=>growth(id)?.priest
const devotion=p=>tier(p.sense,rules.devotion)
const maxEnergy=p=>p.base+(devotion(p)>=2?2:0)
function faithLog(id,reason,delta=0){
 const p=priest(id)
 if(!p)return
 const prev=p.sense;p.sense=limit(prev+delta,0,100);p.energy=Math.min(p.energy,maxEnergy(p))
 p.history.unshift({visit:S.visit,location:S.mapId,reason,change:p.sense-prev})
}
function conduct(id,event,context){
 const p=priest(id)
 if(!p||p.name!=='Мелиокс')return
 // Only explicit motives are evaluated. A breach alone says nothing about necessity.
 const result=context.protect&&context.breach?[4,'Исключение ради защиты невиновных']:context.protect?[5,'Товарищество · защита союзника']:context.training?[3,'Воинская подготовка']:context.gain&&context.breach?[-4,'Личная выгода при нарушении порядка']:context.tradition?[4,'Уважение к традиции']:null
 if(result)claim('ethic/'+id+'/'+event,()=>faithLog(id,result[1],result[0]))
}
function visitsLeft(p){return p.visit===S.visit?2-p.calls:2}
function invokeDeity(id,path){
 const p=priest(id)
 if(!p||S.phase!=='world'||S.talk||!S.party.includes(id)||!visitsLeft(p)||!['virtue','tempt'].includes(path))return false
 const g=growth(id),rank=devotion(p)
 if(path==='virtue'&&g.stamina<2)return false
 if(p.visit!==S.visit){p.visit=S.visit;p.calls=0}
 p.calls++
 if(path==='virtue'){
  g.stamina-=2;p.blessing=rank+1;faithLog(id,'Добродетель · защита до конца следующего боя, −2 выносливости',5)
 }else{
  p.burden=rank;p.fervor=rank+1
  faithLog(id,'Искушение · дополнительная сила, уязвимость до конца следующего боя',-3)
  p.energy=Math.min(maxEnergy(p),p.energy+rank+2)
 }
 emit('deityInvocationChosen',{id,path,visit:S.visit})
 return true
}
function aura(b){
 if(b.enemy||!S.battle)return 0
 return Math.max(0,...allies().map(a=>priest(a.id)&&devotion(priest(a.id))>=4&&Iso.distance(a,b)<=2?1:0))
}
function divineBlock(a,key,t){
 const p=priest(a.id),skill=D.abilities[key]
 if(!p||!Loadout.allowed(a.id,10,key))return 'Другая традиция.'
 if(!p.free&&p.energy<skill.energy)return 'Недостаточно Божественной энергии.'
 if(!t)return ''
 if(!S.battle.units.includes(t)||!t.hp||Iso.distance(a,t)>skill.range)return 'Выберите живую цель в пределах '+skill.range+' клеток.'
 const barrier=sightBlock(a,t);if(barrier)return barrier
 if(t.enemy&&!(key==='cleanse'&&t.id.startsWith('pale')))return 'Нужен союзник или подходящая цель.'
 if(key==='cleanse'&&!t.enemy&&!t.status.curse)return 'На союзнике нет скверны.'
 if(key==='mend'&&t.hp===t.maxHp&&!t.status.burn)return 'Лечение не требуется.'
 return ''
}
function divinePower(a,key){
 const p=priest(a.id)
 return D.abilities[key].power+(devotion(p)===5?2:0)+(p.fervor||0)+gearStats(a.id).divine
}
function divineCast(a,key,t){
 const p=priest(a.id),s=D.abilities[key],n=divinePower(a,key)
 if(p.free)p.free=false
 else p.energy-=s.energy
 a.cool[key]=s.cd
 let result='',dealt
 if(t.enemy){dealt=wound(t,reduction(t,n,'light'));result=dealt?' −'+dealt:' · поглощено'}
 else{
  if(key==='mend'){
   const v=Math.min(t.maxHp-t.hp,n);t.hp+=v;growth(t.id).hp=t.hp;result=' +'+v
   delete t.status.burn
  }
  if(key==='cleanse'||key==='ancestors')delete t.status.curse
  if(key==='shelter'||key==='ancestors')addStatus(t,'ward',2,n,a.id)
  if(key==='valor'){addStatus(t,'valor',2,n,a.id);delete t.status.fear}
  if(t!==a)conduct(a.id,S.battle.id+'/help',{protect:true})
 }
 combatNote(a.name+' · '+s.name+' → '+t.name+result)
 emit('divine',{target:{x:t.x,y:t.y},enemy:t.enemy,skill:key,dealt,battle:S.battle})
}
