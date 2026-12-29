// Stable ordering. Enemy movement and damage go through the same command path.
function decide(a){
 const plans=[]
 for(const t of allies()){
  const path=pathTo(a,t,true)
  
  const threat=t.attack+(growth(t.id)?.mana>=4?3:0)+(near(t,objective().reach)?4:0)
  const priority=threat+(t.status.curse?2:0)+10*(1-t.hp/t.maxHp)
  for(const mode of ['attack','heavy']){
   if(legal(a,mode,t))continue
   const n=damage(a,t,mode)
   plans.push({mode,t,score:100+priority+n+(mode==='attack'&&a.ap>=2&&n*2>damage(a,t,'heavy')?n:0)+(n>=t.hp?60:0)+(flank(a,t)?3:0)+(mode==='heavy'&&a.id.startsWith('pale')?3:0)})
  }
  if(path?.length&&a.steps&&a.ap){
   const dest=path[Math.min(a.steps,path.length)-1]
   const risk=allies().filter(x=>x.reaction&&Iso.distance(a,x)===1&&path.slice(0,a.steps).some(p=>Iso.distance(p,x)>1))
   const retaliation=risk.reduce((sum,x)=>sum+damage(x,a,'reaction'),0)
   if(retaliation>=a.hp&&!legal(a,'guard'))continue
   const flankPlan=foes().some(x=>x!==a&&x.x+dest.x===2*t.x&&x.y+dest.y===2*t.y&&Iso.distance(t,dest)===1)
   const support=foes().some(x=>x!==a&&Iso.distance(x,dest)<=2)
   plans.push({mode:'move',t:dest,score:50+priority-path.length*6+(coverAt(dest)?3:0)+(support?2:0)+(flankPlan?9:0)-retaliation*3})
  }
 }
 if(!legal(a,'guard'))plans.push({mode:'guard',score:a.hp<=a.maxHp/4?55:1})
 return plans.sort((l,r)=>r.score-l.score||String(l.t?.id||'').localeCompare(String(r.t?.id||'')))[0]
}
function endTurn(){
 const b=S.battle
 if(S.phase!=='battle'||b.won)return
 b.action=''
 for(const a of foes()){
  for(let i=0;i<rules.ap&&a.ap&&a.hp;i++){
   const p=decide(a)
   if(!p||!performTurn(a,p.mode,p.t))break
   if(finishCheck())return
  }
 }
 b.turn++
 for(const a of b.units)if(a.hp)refreshUnit(a)
 if(!finishCheck())b.selected=allies().find(o=>o.ap)?.id||null
}
