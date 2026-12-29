function combatPreview(a,o){
 const mode=S.battle.action||'attack'
 if(mode==='dash')return {why:'Выберите свободную клетку.'}
 const why=legal(a,mode,o)
 if(why)return {why}
 const skill=D.abilities[mode]
 if(skill?.energy){
  const n=divinePower(a,mode)
  return {text:skill.name+' · '+(o.enemy?'урон '+reduction(o,n,'light'):skill.effect)}
 }
 const chance=mode==='fire'?' · шанс '+arcana(a.id).chance+'%':''
 const details=mode==='fire'?'':(flank(a,o)?' · фланг':'')+(coverAt(o)&&Iso.distance(a,o)>1?' · укрытие':'')
 return {text:'Урон по цели · '+damage(a,o,mode)+chance+details}
}
function battleHTML(){
 const b=S.battle
 return missionHTML()+b.units.map(o=>{
 const guard=o.id.startsWith('guard_')
 if(!o.hp)return downToken(o,guard)
 const body=!o.enemy?actor(o.id,o.dir,o.guarding?'guard':'idle'):actor(guard?'patrol_guard':'pale_guard',o.dir)
 return `<div id="unit-${o.id}" class="piece combat ${unit()&&!combatPreview(unit(),o).why?'inrange':''} ${o.enemy?'foe':''} ${b.selected===o.id?'chosen':''} ${o.spent?'spent':''}" style="${at(o.x,o.y)};--w:80px" data-unit="${o.id}" data-tip="${esc(o.name)} · ПКМ для сведений"><div class="body">${body}</div><span class="meter">${o.guarding?'◇ ':''}${o.hp}/${o.maxHp}${o.enemy?'':' · '+o.ap+' ОД'}${statusText(o)?'<small>'+esc(statusText(o))+'</small>':''}<i style="width:${100*o.hp/o.maxHp}%"></i></span></div>`
 }).join('')
}
function combatBar(){
 const u=unit()
 if(S.battle.won)return btn('combatLog','Итоги')+btn('victory','Продолжить　›','','primary')
 const extra=objective().reach&&!S.battle.secured?btn('secure','Обезвредить · 1',legal(u,'secure')):''
 const potion=u&&growth(u.id).school?btn('elixirs','Зелья · 1'):''
 return btn('combatLog','Раунд '+S.battle.turn)+btn('guard','Стойка · 1',legal(u,'guard'))+potion+extra+btn('turn','Конец раунда','','primary')
}
function highlight(){
 const u=unit();if(!u||u.spent)return
 for(const el of ground.querySelectorAll('.tile')){
  const [x,y]=el.dataset.xy.split(',').map(Number)
  if(['','dash'].includes(S.battle.action)&&!legal(u,S.battle.action||'move',{x,y}))el.classList.add('reach')
 }
}
bus.addEventListener('impact',({detail:{a,b,battle,mode,n}})=>requestAnimationFrame(()=>{
 if(S?.battle!==battle)return
 const sprite=$('unit-'+a.id)?.querySelector('.body')
 const [dx,dy]=Iso.project(b.x-a.x,b.y-a.y)
 const spell=mode==='fire'&&D.battles.rules.projectiles[a.id]
 const burst=()=>{
  if(S?.battle!==battle)return
  if(!n){absorbFlash(b);return}
  effect(spell?.effect||(mode==='heavy'?'heavy-cleave':'blade-beam-slash'),b)
  $('unit-'+b.id)?.querySelector('.body')?.animate([{filter:'brightness(3)'},{filter:'none'}],400)
 }
 if(spell){
  const bolt=document.createElement('i')
  bolt.className='bolt';bolt.style.cssText=at(a.x,a.y,1);ground.append(bolt)
  bolt.animate([{transform:'translate(0,0)'},{transform:'translate('+dx+'px,'+dy+'px)'}],360).onfinish=()=>{bolt.remove();burst()}
 }else{
  const rig=sprite?.querySelector('.fitted-actor')
  if(rig){
   const prior=rig.dataset.pose==='attack'?'idle':rig.dataset.pose
   applyPose(rig,a.dir,0,'attack')
   setTimeout(()=>{if(rig.isConnected&&rig.dataset.pose==='attack')applyPose(rig,a.dir,0,prior)},320)
  }
  sprite?.animate([{transform:'none'},{transform:'translate('+dx*.47+'px,'+dy*.47+'px)'},{transform:'none'}],350)
  burst()
 }
}))
bus.addEventListener('moveUnit',({detail:{id,points}})=>requestAnimationFrame(()=>{
 const el=$('unit-'+id)?.querySelector('.body');if(!el)return
 const last=points.at(-1),a=el.querySelector('.actor');stride(a,points[1].dir,true)
 for(let i=2;i<points.length;i++)setTimeout(()=>{if(a?.isConnected&&a.gait)stride(a,points[i].dir,true)},180*(i-1))
 const action=el.animate(points.map(p=>{const [u,v]=Iso.project(p.x-last.x,p.y-last.y);return {transform:'translate('+u+'px,'+v+'px)'}}),180*(points.length-1))
 action.onfinish=()=>stride(a,last.dir,false)
}))
function defeatScreen(){page('Отряд отступил','Попробуйте заново. Решения перед боем сохранятся.',btn('retry','Повторить бой')+btn(study?'abort':'menu',study?'Прервать':'В главное меню'),'Поражение')}
function downToken(o,guard){
 const key=guard?'patrol_guard':o.enemy?'pale_guard':o.id
 return `<div class="piece fallen" id="unit-${o.id}" style="${at(o.x,o.y)};--w:93px" data-unit="${o.id}"><div class="body"><img width="93" alt="Без сознания" src="${img(art(key+'_shutdown'))}"></div></div>`
}
const stateLabels={burn:'Горение',curse:'Скверна',slow:'Медленно',stun:'Оглушение',fear:'Страх',ward:'Защита',valor:'Доблесть'}
function statusText(o){
 const g=growth(o.id)
 return [...Object.values(o.status).map(s=>(stateLabels[s.id]||s.id)+' '+s.turns),o.pending?'Мана +'+o.pending:'',g?.exhaustion?'Истощение '+g.exhaustion:''].filter(Boolean).join(' · ')
}
function battlePrompt(){
 const u=unit(),b=S.battle,g=u&&growth(u.id)
 const info=u?u.name+' · '+u.ap+' ОД · шаги '+u.steps+(g.school?' · мана '+g.mana:''):'Конец раунда'
 return info+' | '+(b.action?D.abilities[b.action].name+' · укажите цель или Esc':b.message)
}
function missionHTML(){
 const m=objective(),b=S.battle
 return [[m.reach,'Реагенты'],[m.type==='defeat'&&m.hazard,'Скверна'],[m.cargo,'Телега']].filter(([p])=>p).map(([[x,y],label])=>`<div class="mission-pin" style="${at(x,y)}">${b.secured?'Обезврежено':label}</div>`).join('')
}
function elixirs(){
 const u=unit()
 if(!u)return
 const buttons=S.pack.items.filter(o=>['shared',u.id].includes(o.owner)&&Bags.item(o.id).potion).map(o=>btn('drink:'+o.uid,esc(Bags.item(o.id).name))).join('')
 popup('Зелья · 1 ОД',buttons||'Подходящих зелий нет.')
}
document.addEventListener('contextmenu',e=>{
 const id=e.target.closest('[data-unit]')?.dataset.unit
 if(!id||!free()||!S.battle)return
 e.preventDefault()
 const o=S.battle.units.find(o=>o.id===id),a=unit()
 const r=gearStats(o.id).weapon?.range,preview=a&&o.hp?combatPreview(a,o):null
 const details=o.hp?('Здоровье '+o.hp+' / '+o.maxHp+'<br>Атака '+o.attack+'　Защита '+o.defense+'<br>'+(r?'Дальность · до '+r+' клеток':'Ближний бой')+(o.guarding?' · Прикрытие':'')):'Без сознания'
 popup(o.name,'<p>'+details+'<br>'+esc(statusText(o))+'</p>'+(preview&&(o.enemy||D.abilities[S.battle.action]?.energy)?'<p>'+esc(preview.why||preview.text)+(o.enemy?'<br>Урон в ответ с текущей позиции · '+(attackBlock(o,a)?'вне досягаемости':damage(o,a)):'')+'</p>':''))
})
function absorbFlash(b){
 const el=document.createElement('span')
 el.className='absorbed';el.textContent='Поглощено';el.style.cssText=at(b.x,b.y,2)
 ground.append(el);setTimeout(()=>el.remove(),820)
}
bus.addEventListener('divine',({detail:d})=>requestAnimationFrame(()=>{
 if(S?.battle!==d.battle)return
 if(d.enemy&&!d.dealt)return absorbFlash(d.target)
 effect(d.enemy?'arcane-burst':d.skill==='mend'?'healing-rain':d.skill==='valor'?'magic-motes':'healing-circle',d.target)
}))
