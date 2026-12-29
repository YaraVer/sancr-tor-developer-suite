// UI state remains part of a version 3 snapshot. No DOM dependencies.
const Loadout={
 defaults:()=>({tab:'all',docked:false,positions:{},actions:{},rows:{},paths:{},banks:{}}),
 valid(s){
  const r=s.rpg
  if(r===undefined)return true
  const obj=o=>o&&typeof o==='object'&&!Array.isArray(o)
  if(!obj(r)||!Object.hasOwn(D.interface.tabs,r.tab)||typeof r.docked!=='boolean'||!obj(r.positions)||!obj(r.actions))return false
  for(const [key,p] of Object.entries(r.positions))if(!['profile','bag','pair'].includes(key)||!Array.isArray(p)||p.length!==2||!p.every(v=>Number.isFinite(v)&&v>=0&&v<=1))return false
  if(r.rows&&(!obj(r.rows)||!Object.values(r.rows).every(v=>Array.isArray(v)&&v.length===3&&[0,1,2].every(k=>v.includes(k)))))return false
  return Paths34.valid(s)&&Object.entries(r.actions).every(([id,a])=>Object.hasOwn(s.characters,id)&&Array.isArray(a)&&[4,15].includes(a.length)&&a.every((k,i)=>k===null||typeof k==='string'&&(this.allowed(id,a.length===4&&i>=2?i+3:i,k)||!r.paths&&Object.hasOwn(D.retired,k)&&D.retired[k]===D.interface.keys[a.length===4&&i>=2?i+3:i])&&a.indexOf(k)===i))
 },
 get(id){return S.rpg.actions[id]||Array(15).fill(null)},
 allowed(id,index,k){
  const a=D.abilities?.[k]
  return !!a&&a.kind===D.interface.keys[index]&&(!a.hero||a.hero===id)&&(!a.deity||rules.traditions[id]?.name===a.deity)
 },
 set(id,i,k,from=null){
  if(!Bags.roster().includes(id)||!Number.isInteger(i)||i<0||i>=15||k!==null&&!this.allowed(id,i,k))return false
  const row=Math.floor(i/5),path=Paths34.current(id,row)
  if(k){
   const key=path||Paths34.candidates(id,row).find(d=>Paths34.matches(id,d,k))
   if(!key||!Paths34.matches(id,key,k))return false
   if(!path&&!Paths34.choose(id,key))return false
  }
  const list=this.get(id).slice(),old=list.indexOf(k)
  if(k&&old>=0)list[old]=old===from?list[i]:null
  list[i]=k;S.rpg.actions[id]=list
  if(S.battle?.selected===id&&S.battle.action&&!list.includes(S.battle.action))S.battle.action=''
  return true
 }
}
