// Loadout stays authoritative. A bank remembers the last five choices per discipline.
const Paths34={
 blocked(id,key){
  const d=D.disciplines[key],h=rules.heroes[id]
  if(!d||!h)return 'Не изучено'
  if(d.family&&!Object.hasOwn(h.skills,d.family))return 'Нет владения'
  if(d.school&&h.school!==d.school)return 'Школа не изучена'
  if(d.row===2&&!rules.traditions[id])return 'Нет связи'
  return d.actions.some(k=>Loadout.allowed(id,d.row*5,k))?'':'Нет доступных умений'
 },
 matches(id,key,k){
  const d=D.disciplines[key]
  return !!d&&d.actions.includes(k)&&!this.blocked(id,key)&&Loadout.allowed(id,d.row*5,k)
 },
 current(id,row,r=S.rpg){return r.paths?.[id]?.[row]||''},
 candidates(id,row){return Object.keys(D.disciplines).filter(k=>D.disciplines[k].row===row&&!this.blocked(id,k))},
 init(r){
  r.paths??={};r.banks??={}
  for(const [id,a] of Object.entries(r.actions)){
   for(let i=0;i<a.length;i++)if(Object.hasOwn(D.retired,a[i]))a[i]=null
   for(let j=0;j<3;j++){
    const picks=a.slice(j*5,j*5+5).filter(Boolean)
    if(!picks.length||this.current(id,j,r))continue
    const key=this.candidates(id,j).find(k=>picks.every(p=>this.matches(id,k,p)))
    if(key)(r.paths[id]??={})[j]=key
   }
  }
 },
 valid(s){
  const r=s.rpg
  for(const table of [r.paths,r.banks])if(table!==undefined){
   if(!table||typeof table!=='object'||Array.isArray(table))return false
   for(const [id,records] of Object.entries(table)){
    if(!Object.hasOwn(rules.heroes,id)||!records||typeof records!=='object'||Array.isArray(records))return false
    for(const [k,v] of Object.entries(records)){
     if(table===r.paths){
      if(!Object.hasOwn(D.disciplines,v)||String(D.disciplines[v].row)!==k||this.blocked(id,v))return false
      const picked=r.actions[id]?.slice(+k*5,+k*5+5)||[]
      if(!picked.every(x=>x===null||this.matches(id,v,x)))return false
     }else if(!Object.hasOwn(D.disciplines,k)||this.blocked(id,k)||!Array.isArray(v)||v.length!==5||!v.every((x,i)=>x===null||v.indexOf(x)===i&&this.matches(id,k,x)))return false
    }
   }
  }
  return true
 },
 choose(id,key){
  if(!Bags.roster().includes(id)||!Object.hasOwn(D.disciplines,key)||this.blocked(id,key))return false
  const r=S.rpg,row=D.disciplines[key].row,old=this.current(id,row)
  if(old===key)return true
  const bank=r.banks[id]??={},a=Loadout.get(id).slice()
  if(old)bank[old]=a.slice(row*5,row*5+5)
  a.splice(row*5,5,...(bank[key]||Array(5).fill(null)))
  ;(r.paths[id]??={})[row]=key
  r.actions[id]=a
  if(S.battle?.selected===id&&!a.includes(S.battle.action))S.battle.action=''
  return true
 },
 practice(n){
  const stage=n?1+Math.floor((n-1)/3):1,part=n?n-(stage-1)*3:0
  return {pct:100*part/3,text:'Практика · '+n+' применений · цикл '+stage+' · '+part+'/3'}
 },
 rank(n,limits){
  const i=tier(n,limits),max=limits[i],base=limits[i-1]
  return {pct:max?100*(n-base)/(max-base):100,text:'Ранг '+i+' · '+n+(max?' / '+max:' · максимум')+' опыта'}
 },
 skill(id,key){
  const p=growth(id)
  if(p.spells[key])return this.rank(p.spells[key].xp,rules.spellThresholds)
  if(key==='heal')return {pct:S.flags.charlesSpellHealed?100:0,text:S.flags.charlesSpellHealed?'Помощь оказана':'Помощь Шарлю'}
  return this.practice(p.uses?.[key]||0)
 },
 progress(id,key){
  const d=D.disciplines[key],p=growth(id)
  if(!d)return {pct:0,text:'Направление не выбрано'}
  if(d.school)return this.rank(p.school.xp,rules.schoolThresholds)
  if(d.family)return {pct:p.skills[d.family],text:'Владение · '+p.skills[d.family]+'%'}
  if(d.row===2)return {pct:p.priest.sense,text:'Ощущение Божества · '+p.priest.sense+'/100'}
  if(key==='support')return this.skill(id,'heal')
  return this.practice(d.actions.reduce((n,k)=>n+(p.uses?.[k]||0),0))
 }
}
