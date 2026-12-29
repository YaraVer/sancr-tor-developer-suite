const rules=D.tactics
const limit=(v,min,max)=>Math.max(min,Math.min(v,max))
const tier=(value,thresholds)=>thresholds.filter(t=>t<=value).length
const rankOf=value=>tier(limit(value,0,100),rules.ranks)-1
function initialProgress(id){
 const h=rules.heroes[id]
 return {hp:h.hp,stamina:h.stamina,mana:h.mana??0,level:1,xp:0,skills:{...h.skills},practice:{},exhaustion:0,
 school:h.school?{id:h.school,xp:0,talents:0}:null,spells:h.school?{fire:{xp:0,boost:0}}:{}}
}
const growth=id=>S.characters[id]?.progress
function migrateState(s){
 s.rpg??=Loadout.defaults()
 s.rpg.rows??={}
 for(const [id,list] of Object.entries(s.rpg.actions))if(list.length===4){
  const next=Array(15).fill(null);[0,1,5,6].forEach((at,i)=>next[at]=list[i]);s.rpg.actions[id]=next
 }
 Paths34.init(s.rpg)
 s.receipts??={};s.visit??=0
 for(const [id,h] of Object.entries(rules.heroes))if(s.characters[id]){
  s.characters[id].progress??=initialProgress(id)
  const t=rules.traditions[id]
  if(t)s.characters[id].progress.priest??={name:t.name,base:t.energy,energy:t.energy,sense:0,calls:0,visit:-1,history:[],free:false}
 }
 for(const it of D.items.items){
  if(it.suit&&s.inventory[it.id]===undefined&&s.pack&&s.characters[it.suit]){
   const free=!s.pack.items.some(o=>o.owner===it.suit&&o.slot==='armor')
   s.pack.items.push({id:it.id,uid:'it'+s.pack.next++,owner:free?it.suit:'shared',slot:free?'armor':''})
   s.inventory[it.id]=1
  }
  s.inventory[it.id]??=0
 }
 const b=s.battle
 if(b&&!b.engine){
  for(const a of b.units){
   a.ap=a.spent||!a.hp?0:rules.ap;a.steps=a.ap?rules.steps:0;a.reaction=!!a.hp;a.status={};a.cool={}
   a.state=a.hp?'ready':'shutdown'
   if(!a.enemy&&s.characters[a.id]?.progress)s.characters[a.id].progress.hp=a.hp
  }
  Object.assign(b,{engine:34,seed:124,seq:0,action:'',secured:!!b.won})
 }
 return s
}
function progressValid(s){
 for(const [id,h] of Object.entries(rules.heroes)){
  const g=s.characters[id]?.progress
  if(!g)continue
  if(![g.hp,g.stamina,g.mana,g.xp,g.level,g.exhaustion].every(n=>Number.isSafeInteger(n)&&n>=0)||g.exhaustion>3||!g.spells||!g.skills||!g.practice)return false
  if(!Object.values(g.skills).every(x=>Number.isFinite(x)&&x>=0&&x<=100))return false
  if(g.uses&&!Object.entries(g.uses).every(([k,n])=>Object.hasOwn(D.abilities,k)&&Number.isSafeInteger(n)&&n>=0))return false
  const f=g.priest
  if(f&&(!Number.isInteger(f.sense)||f.sense<0||f.sense>100||f.energy<0||!Number.isInteger(f.energy)||f.energy>maxEnergy(f)||!Array.isArray(f.history)||![0,1,2].includes(f.calls)))return false
  if(h.school&&(!g.school||!g.spells.fire||![g.school.xp,g.school.talents,g.spells.fire.xp,g.spells.fire.boost].every(v=>Number.isSafeInteger(v)&&v>=0)))return false
 }
 const b=s.battle
 if(!b?.engine)return true
 if(b.engine!==34||!Array.isArray(b.units)||!b.units.length||new Set(b.units.map(u=>u.id)).size!==b.units.length)return false
 if(b.action&&(!Object.hasOwn(D.abilities,b.action)||!s.rpg?.actions?.[b.selected]?.includes(b.action)))return false
 const m=D.maps[b.id],seen=new Set()
 if(!Number.isInteger(b.seq)||!Number.isInteger(b.seed)||!Number.isInteger(b.turn)||!Array.isArray(b.log))return false
 return b.units.every(u=>{
  const key=u.x+','+u.y
  if(!Number.isInteger(u.x)||!Number.isInteger(u.y)||!Number.isInteger(u.steps)||u.steps<0||u.steps>rules.steps||typeof u.reaction!=='boolean'||(!u.hp&&u.ap))return false
  if(!u.status||!u.cool||!Number.isInteger(u.ap)||u.ap<0||u.ap>rules.ap||u.hp<0||u.hp>u.maxHp||!Iso.inside(m,u.x,u.y)||u.hp&&seen.has(key))return false
  if(!Object.values(u.cool).every(v=>Number.isSafeInteger(v)&&v>0)||!Object.values(u.status).every(v=>v&&Number.isSafeInteger(v.turns)&&v.turns>0&&Number.isFinite(v.value)))return false
  if(u.hp)seen.add(key)
  return true
 })
}
function claim(id,fn){
 if(Object.hasOwn(S.receipts,id))return false
 S.receipts[id]=true;fn();return true
}
function gearStats(id){
 const r={divine:0,armor:0,mana:0,chance:0,regen:0,strength:0,pierce:0,drain:0,resist:{},sources:[]}
 for(const o of Bags.worn(id)){
  const it=Bags.item(o.id)
  if(o.slot==='right'&&it.family)r.weapon=it
  if(it.defense)r.armor+=it.defense
  for(const k of ['divine','mana','chance','regen','strength','pierce','drain'])r[k]+=it[k]||0
  for(const [k,v] of Object.entries(it.resist||{}))r.resist[k]=(r.resist[k]||0)+v
  if(o.enchant)r.armor+=o.enchant.armor
  if(it.slots)r.sources.push(it.name+(o.enchant?' · зачаровано':''))
 }
 return r
}
function proficiency(id,family){
 const p=growth(id)
 return p?.skills[family]??0
}
function fitReason(id,it,progress=growth(id)){
 if(it.models&&!it.models.includes(id))return 'Предмет не подходит этой модели.'
 if(it.family&&(!Object.hasOwn(progress?.skills||{},it.family)||rankOf(progress.skills[it.family])<(it.rank||0)))return 'Требуется владение · '+rules.families[it.family]+' · '+rules.rankNames[it.rank||0]
 return ''
}
function maxMana(id){return (rules.heroes[id]?.mana||0)+gearStats(id).mana}
function practice(id,family){
 const p=growth(id)
 if(!p||!Object.hasOwn(p.skills,family))return
 p.practice[family]=(p.practice[family]||0)+1
 if(p.practice[family]%3===0)p.skills[family]=Math.min(100,p.skills[family]+1)
}
function award(a,n){
 const p=growth(a.id)
 if(!p)return
 p.xp+=n
 while(p.xp>=100*p.level){p.xp-=100*p.level;p.level++}
}
function rawHit(base,skill,strength=0,bonus=0){
 return Math.ceil(base*(200+(rankOf(skill)>0?limit(skill,0,100):0))/200)+strength+bonus
}
function absorbed(n,armor,resist,pierce=0,immune=false){
 return immune?0:Math.floor(Math.max(0,n-Math.max(0,armor-pierce))*(100-Math.min(resist,80))/100)
}
function issueKit(){
 if(S.mode!=='play'||S.talk||S.phase!=='world')return false
 const first=claim('kit34',()=>{for(const it of D.items.items)if(it.optional&&!it.fitting&&(!it.suit||!has(it.id)))give(it.id)})
 const extra=claim('fit34',()=>{for(const it of D.items.items)if(it.fitting)give(it.id)})
 return first||extra
}
