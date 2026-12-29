function arcana(id,key='fire'){
 const p=growth(id),book=p.spells[key],spell=D.abilities[key],gear=gearStats(id)
 const school=tier(p.school.xp,rules.schoolThresholds),rank=tier(book.xp,rules.spellThresholds)
 const chance=limit((rank===5?spell.chanceV:rank===4?70:90)+2*(school-1)+gear.chance-10*book.boost-(p.exhaustion>=2?10:0),5,95)
 const power=Math.ceil((spell.base+rank-1+book.boost*2)*(10+Math.min(school,spell.cap))/10)
 return {rank,school,chance,power}
}
function talent(id){
 const p=growth(id),s=p.school,book=p.spells.fire
 const spare=s.xp-rules.schoolThresholds[arcana(id).school-1]
 if(spare<200||book.boost>=2)return false
 s.xp-=200;s.talents++;book.boost++;return true
}
function magicBlock(a,spell){
 const p=growth(a.id)
 if(!p?.school||p.school.id!==spell.school)return 'Школа не изучена.'
 if(p.mana<spell.mana&&(!spell.emergency||p.exhaustion>=3||p.stamina<2*(spell.mana-p.mana)))return 'Недостаточно маны и выносливости.'
 return ''
}
function castFire(a,b){
 const p=growth(a.id),spell=D.abilities.fire,paid=Math.min(p.mana,spell.mana),c=arcana(a.id)
 p.mana-=paid
 if(paid<spell.mana){p.stamina-=2*(spell.mana-paid);p.exhaustion++}
 const battle=S.battle
 battle.seed=(Math.imul(1664525,battle.seed)+1013904223)>>>0
 emit('spellCastAttempted',{id:a.id,key:'fire'})
 if(battle.seed/4294967296*100>=c.chance){
  p.mana+=Math.floor(paid/2);combatNote('Огонь не сформирован · возвращено маны '+Math.floor(paid/2));return
 }
 const dealt=hit(a,b,'fire')
 if(b.hp&&dealt)addStatus(b,'burn',2,2,a.id)
 claim(battle.id+'/fire/'+battle.seq,()=>{
  p.school.xp+=25;p.spells.fire.xp+=20+(!b.hp&&dealt>=b.maxHp/4?15:0)
 })
 emit('spellCastSucceeded',{id:a.id,key:'fire'})
}
function drink(id,uid){
 const o=Bags.find(uid),it=o&&Bags.item(o.id),p=growth(id),u=S.battle?.units.find(x=>x.id===id)
 if(!p?.school||!it?.potion||!['shared',id].includes(o.owner)||S.talk||!['world','battle'].includes(S.phase))return 'Недоступное зелье.'
 if(S.battle&&(!u||unit()!==u||!u.ap||!u.hp||S.battle.won))return 'Нет действия.'
 if(it.potion==='small'&&arcana(id).school>=3)return 'С III ранга малое зелье не действует.'
 if(p.mana>=maxMana(id))return 'Мана уже полна.'
 const n=u&&it.potion==='medium'?Math.floor(it.restore*.75):it.restore
 if(u&&it.potion!=='large')u.pending=(u.pending||0)+n
 else p.mana=Math.min(maxMana(id),p.mana+n)
 S.preferredItem=uid;Bags.change(o.id,-1);emit('potionConsumed',{id,uid})
 if(u){combatNote(u.name+' · '+it.name+(u.pending?' · со следующего хода':''));spendAP(u,1);afterAction()}
 return ''
}
function meditate(id){
 const p=growth(id)
 if(S.phase!=='world'||S.talk||!p?.school)return false
 const source=Bags.worn(id).some(o=>Bags.item(o.id).source===id)||currentMap().power
 if(arcana(id).school===5&&!source)return false
 p.mana=Math.min(maxMana(id),p.mana+Math.floor(maxMana(id)*(arcana(id).school===5?.25:source?1:.5)))
 if(p.exhaustion===1)p.exhaustion=0
 return true
}
