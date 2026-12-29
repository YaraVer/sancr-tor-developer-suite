const allies=()=>S.battle.units.filter(o=>!o.enemy&&o.hp>0)
const foes=()=>S.battle.units.filter(o=>o.enemy&&o.hp>0)
const unit=()=>allies().find(o=>o.id===S.battle.selected)
const blocks=()=>currentMap().objects.concat(S.battle.units.filter(o=>o.hp))
const objective=()=>rules.objectives[S.battle.id]
const near=(a,point)=>point&&Iso.distance(a,{x:point[0],y:point[1]})<=1
const sides=a=>a.enemy?allies():foes()
const coverAt=b=>currentMap().objects.some(o=>o.solid&&Iso.distance(o,b)===1)
const flank=(a,b)=>a&&b&&Iso.distance(a,b)===1&&sides(b).some(u=>u!==a&&u.x+a.x===2*b.x&&u.y+a.y===2*b.y)
function reduction(b,n,type,pierce=0,ranged=false){
 const gear=gearStats(b.id),physical=['cut','pierce','blunt'].includes(type)
 const armor=physical?Math.max(0,b.defense+gear.armor+(priest(b.id)?.blessing||0)-(priest(b.id)?.burden||0))+(b.guarding?2:0)+(ranged&&coverAt(b)?2:0):0
 const r=(rules.heroes[b.id]?.resist?.[type]||0)+(gear.resist[type]||0)+(b.resist?.[type]||0)-(b.vulnerable?.[type]||0)
 return absorbed(n,armor+aura(b)+(b.status?.ward?.value||0),r,pierce,b.immune?.includes(type))
}
function damage(a,b,mode='attack'){
 const r=gearStats(a.id),w=r.weapon,p=growth(a.id)
 if(mode==='fire')return reduction(b,arcana(a.id).power,'fire')
 const family=w?.family,skill=family?proficiency(a.id,family):0
 const bonus=(mode==='heavy'?3:0)+(a.status?.valor?.value||0)
 const base=rawHit(w?.damage??a.attack,skill,(rules.heroes[a.id]?.strength||0)+r.strength,bonus)
 const pct=(p?.exhaustion===3?20:p?.exhaustion===2?10:0)+(a.status?.curse?10:0)
 const n=Math.floor(base*(100-pct)/100)
 return reduction(b,n,w?.damageType||a.damageType||'cut',r.pierce+(mode==='heavy'?2:0)+(flank(a,b)?1:0),Iso.distance(a,b)>1)
}
function attackBlock(a,b,mode='attack'){
 if(!a||!b||a.enemy===b.enemy||a.hp<=0||b.hp<=0||!S.battle.units.includes(b))return 'Недоступная цель.'
 const range=mode==='fire'?D.abilities.fire.range:mode==='heavy'?1:gearStats(a.id).weapon?.range||1
 const d=Iso.distance(a,b)
 if(d===1)return ''
 if(!d||d>range)return 'Вне дальности · до '+range+' клеток.'
 return sightBlock(a,b)
}
function sightBlock(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy)
 const occupied=(x,y)=>blocks().some(o=>o!==a&&o!==b&&o.solid!==false&&Iso.occupied(o,x,y))
 const wall='Линия огня перекрыта.'
 for(let x=a.x,y=a.y;x!==b.x||y!==b.y;){
  const u=(2*Math.abs(x-a.x)+1)*Math.abs(dy),v=(2*Math.abs(y-a.y)+1)*Math.abs(dx)
  if(u===v&&occupied(x+sx,y)&&occupied(x,y+sy))return wall
  if(u<=v)x+=sx
  if(v<=u)y+=sy
  if(occupied(x,y))return wall
 }
 return ''
}
function startBattle(id){
 const def=D.battles.maps.find(o=>o.id===id)
 if(!def)return
 const retry=S.battle?.id===id&&S.phase==='defeat'?S.battle.retry:null
 if(retry)Object.assign(S,clone(retry))
 const snapshot=clone({characters:S.characters,inventory:S.inventory,pack:S.pack,receipts:S.receipts,visit:S.visit,preferredItem:S.preferredItem||''})
 enter(id)
 const make=(arr,enemy)=>arr.flatMap((v,i)=>{
  if(v.id==='katarina'&&!S.flags.katarinaJoined)return []
  const [x,y]=currentMap()[enemy?'foes':'allies'][i],h=rules.heroes[v.id],p=growth(v.id)
  const hp=h?Math.max(1,p.hp):v.hp
  return [{...v,hp,maxHp:h?.hp||v.maxHp,attack:h?.power||v.attack,defense:h?.armor??v.defense,x,y,enemy,dir:enemy?2:0,guarding:false,spent:false,state:'ready',status:{},cool:{},reaction:true,steps:rules.steps,ap:rules.ap}]
 })
 S.battle={id,engine:34,retry:snapshot,seed:124+S.visit,seq:0,action:'',secured:false,units:[...make(def.playerUnits,false),...make(def.enemyUnits,true)],turn:1,selected:def.playerUnits[0].id,message:rules.objectives[id].goal,log:[]}
 S.phase='battle';Party.sync()
 for(const a of allies()){growth(a.id).hp=a.hp;const p=priest(a.id);if(p)p.free=devotion(p)>=3;refreshUnit(a,false)}
}
function pathTo(a,b,adjacent=false){return Iso.route(currentMap(),a,b,blocks(),adjacent)}
function combatNote(t){
 S.battle.log.unshift(t);S.battle.log.length=Math.min(48,S.battle.log.length);S.battle.message=t
}
function addStatus(a,id,duration,value,source){
 if(!a.hp||a.immune?.includes(id))return
 const resist=limit((gearStats(a.id).resist[id]||0)+(a.resist?.[id]||0),0,80)
 const old=a.status[id]
 a.status[id]={id,source,turns:Math.max(old?.turns||0,duration),value:Math.max(old?.value||0,Math.ceil(value*(100-resist)/100))}
}
function wound(b,n){
 const dealt=Math.min(b.hp,n)
 b.hp-=dealt
 if(!b.enemy)growth(b.id).hp=b.hp
 if(!b.hp){
  b.state='shutdown';b.guarding=b.reaction=false;b.spent=true;b.ap=0
  if(b.enemy)emit('enemyDefeated',{id:b.id})
 }
 return dealt
}
function hit(a,b,mode='attack'){
 if(!a.hp||!b.hp)return 0
 a.dir=Iso.dir(b.x-a.x,b.y-a.y)
 const n=wound(b,damage(a,b,mode))
 if(n&&mode!=='fire'&&!a.enemy)practice(a.id,gearStats(a.id).weapon?.family)
 if(n&&mode!=='fire'&&!a.enemy&&gearStats(a.id).weapon)conduct(a.id,S.battle.id+'/training',{training:true})
 if(!b.enemy&&mode!=='fire'&&b.guarding&&Bags.worn(b.id).some(o=>Bags.item(o.id).family==='shield'))practice(b.id,'shield')
 if(n&&b.hp&&a.enemy&&a.id.startsWith('pale')&&mode==='heavy')addStatus(b,'curse',2,1,a.id)
 combatNote((mode==='reaction'?'Ответ · ':mode==='heavy'?'Сильный удар · ':mode==='fire'?'Огонь · ':'')+a.name+' → '+b.name+(n?' −'+n:' · поглощено')+(b.hp?'':' · без сознания'))
 emit('impact',{battle:S.battle,a:{...a},b:{...b},mode,n})
 emit('attackResolved',{attacker:a.id,target:b.id,mode,n})
 return n
}
function finishCheck(){
 const b=S.battle,m=objective()
 if(!allies().length){S.phase='defeat';b.selected=null;return true}
 if(m.type==='secure'){
  if(!b.secured||foes().length&&b.turn<m.round)return false
 }else if(foes().length)return false
 if(m.type==='cargo'&&!cargoReady()){b.message='Для выхода нужны два подменённых бочонка.';return false}
 b.won=true;b.selected=null;b.message='Победа · продолжите путь'
 return true
}
function leaveBattle(){
 const b=S.battle
 if(!b?.won||!finishCheck()||S.phase!=='battle')return
 if(b.id==='patrol_road_battle'&&(!cargoReady()||S.flags.patrolPassed))return
 S.battleHistory??={}
 S.battleHistory[b.id]={turn:b.turn,secured:b.secured,units:b.units.map(({id,hp,state,ap,status})=>({id,hp,state,ap,status})),log:b.log}
 claim('won/'+b.id,()=>{for(const a of b.units.filter(u=>!u.enemy))award(a,50)})
 for(const a of b.units.filter(u=>!u.enemy)){
  const p=growth(a.id)
  if(p.priest){const f=p.priest;f.free=false;f.blessing=f.fervor=f.burden=0;f.energy=maxEnergy(f)}
  p.hp=Math.max(1,a.hp);p.stamina=rules.heroes[a.id].stamina;p.exhaustion=0
  if(a.pending)p.mana=Math.min(maxMana(a.id),p.mana+a.pending)
 }
 S.flags[b.id]=true;S.battle=null;S.phase='world'
 S.addJournal(D.battles.maps.find(v=>v.id===b.id).victory)
 if(b.id==='patrol_road_battle')passed()
 else{enter(S.currentEpisode);nextEpisode()}
 return true
}
function spendAP(a,cost){
 if(!a?.hp||cost<1||cost>a.ap)return false
 a.ap-=cost;a.spent=!a.ap;S.battle.seq++;return true
}
function afterAction(){
 const b=S.battle;b.action=''
 if(finishCheck())return
 if(!unit()?.ap)b.selected=allies().find(q=>q.ap)?.id||null
}
function moveUnit(a,path){
 const points=[{...a}]
 for(const p of path){
  for(const enemy of sides(a)){
   if(enemy.reaction&&Iso.distance(a,enemy)===1&&Iso.distance(p,enemy)>1){
    enemy.reaction=false;hit(enemy,a,'reaction')
    if(!a.hp)break
   }
  }
  if(!a.hp)break
  Object.assign(a,p);points.push(p)
 }
 if(points.length>1)emit('moveUnit',{id:a.id,points})
}
function refreshUnit(a,tick=true){
 const p=growth(a.id),s=a.status,g=gearStats(a.id),m=objective()
 if(tick){
  const pulses=[['Горение',s.burn?.value,'fire'],['Носимый урон',g.drain,'curse'],['Зона риска',!a.enemy&&!S.battle.secured&&near(a,m.hazard)?2:0,m.damage]]
  for(const [name,n,type] of pulses)if(a.hp&&n)combatNote(a.name+' · '+name+' −'+wound(a,reduction(a,n,type)))
  if(!a.hp)return
  if(p){p.mana=Math.min(maxMana(a.id),p.mana+(a.pending||0)+g.regen);a.pending=0}
  for(const key of Object.keys(a.cool))if(--a.cool[key]<=0)delete a.cool[key]
 }
 a.ap=Math.max(0,rules.ap-(s.stun?.value||0)-(p?.exhaustion===3?1:0))
 a.steps=Math.max(0,rules.steps-(s.slow?.value||0)-(p?.exhaustion===1?1:0))
 a.guarding=false;a.reaction=true;a.spent=!a.ap
 if(tick)for(const [id,status] of Object.entries(s))if(--status.turns<=0)delete s[id]
}
function legal(a,mode,t){
 if(!a||!a.hp||S.phase!=='battle'||!S.battle?.units.includes(a)||S.battle.won)return 'Нет действующего бойца.'
 if(!['guard','secure','move','dash','fire','heavy','attack'].includes(mode)&&!D.abilities[mode]?.energy)return 'Неизвестное действие.'
 if(D.abilities[mode]?.energy&&!t)return 'Выберите цель.'
 const cost=D.abilities[mode]?.ap||1
 if(a.ap<cost)return 'Недостаточно ОД.'
 if(a.cool[mode])return 'Восстановление · '+a.cool[mode]
 if(a.status.fear&&['heavy','attack','fire'].includes(mode))return 'Страх мешает атаковать.'
 if(D.abilities[mode]?.energy)return divineBlock(a,mode,t)
 if(a.enemy&&['dash','secure'].includes(mode))return 'Действие отряда.'
 if(mode==='guard')return a.guarding?'Стойка уже принята.':''
 if(mode==='secure')return objective().reach&&!S.battle.secured&&near(a,objective().reach)?'':'Встаньте рядом с реагентами.'
 if(mode==='move'||mode==='dash'){
  const path=t&&pathTo(a,t)
  return path?.length&&path.length<=a.steps*(mode==='dash'?2:1)?'':'Нет доступного пути или движения.'
 }
 if(mode==='heavy'&&gearStats(a.id).weapon?.range>1)return 'Требуется ближнее оружие.'
 if(mode==='fire'){
  const why=magicBlock(a,D.abilities.fire);if(why)return why
 }
 return attackBlock(a,t,mode)
}
function performTurn(a,mode,t){
 const why=legal(a,mode,t)
 if(why){if(!a?.enemy)notice(why);return false}
 if(!spendAP(a,D.abilities[mode]?.ap||1))return false
 if(D.abilities[mode]?.energy)divineCast(a,mode,t)
 else if(mode==='guard'){a.guarding=true;combatNote(a.name+' · прикрытие')}
 else if(mode==='secure'){S.battle.secured=true;combatNote('Реагенты обезврежены.')}
 else if(mode==='move'||mode==='dash'){
  const path=pathTo(a,t);a.steps=Math.max(0,a.steps-path.length);moveUnit(a,path)
  if(a.hp)combatNote(a.name+' · перемещение')
 }else if(mode==='fire')castFire(a,t)
 else hit(a,t,mode)
 if(!a.enemy&&D.abilities[mode]&&mode!=='fire'){
  const counts=growth(a.id).uses??={}
  counts[mode]=(counts[mode]||0)+1
 }
 return true
}
function act(target){
 if(!target||S.phase!=='battle'||S.battle.won)return
 const a=unit(),b=S.battle
 if(D.abilities[b.action]?.energy&&typeof target==='object'){
  if(!commandBlock(a,b.action)&&performTurn(a,b.action,target))afterAction();return
 }
 if(target.id&&!target.enemy){
  if(!allies().includes(target)||!target.ap)return notice('Боец недоступен до следующего раунда.')
  b.selected=target.id;b.action='';return
 }
 const mode=typeof target==='string'?target:b.action||(target.enemy?'attack':'move')
 if(['fire','heavy','dash'].includes(mode)){const why=commandBlock(a,mode);if(why)return notice(why)}
 if(!['attack','move','guard','secure','fire','heavy','dash'].includes(mode))return
 if(performTurn(a,mode,target))afterAction()
}
function commandBlock(a,key){
 const skill=D.abilities[key]
 if(!a||!skill||!Loadout.get(a.id).includes(key))return 'Назначьте действие в карточке персонажа.'
 if(a.ap<skill.ap)return 'Недостаточно ОД.'
 if(a.cool[key])return 'Способность восстанавливается.'
 if(a.status.fear&&['fire','heavy'].includes(key))return 'Страх мешает атаковать.'
 if(key==='dash'&&!a.steps)return 'Шаги исчерпаны.'
 if(skill.energy)return divineBlock(a,key)
 if(key==='fire')return magicBlock(a,skill)
 if(key==='heavy'&&gearStats(a.id).weapon?.range>1)return 'Требуется ближнее оружие.'
 return ''
}
function prepareCommand(key){
 if(S.phase!=='battle'||S.battle.won)return false
 const why=commandBlock(unit(),key)
 if(why){notice(why);return false}
 S.battle.action=S.battle.action===key?'':key
 return true
}
