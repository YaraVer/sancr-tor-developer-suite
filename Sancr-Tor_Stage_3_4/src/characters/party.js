// The narrative speaker remains Charles in the inn even if another member leads.
const Party={
 roster(){
  if(S.battle)return allies().map(o=>o.id)
  if(S.flags.campaignStarted)return ['celestina','tan','bronn','pyrokar']
  if(!S.flags.prologue2Complete)return [S.activeCharacter]
  return S.flags.katarinaJoined?['charles','katarina']:['charles']
 },
 sync(reset=false){
  S.party=this.roster()
  const asleep=S.flags.prologue2Complete&&!S.flags.campaignStarted
  Object.assign(S.characters.celestina,{status:asleep?'Спит':'На ногах',canMove:!asleep})
  S.characters.katarina.canMove=S.flags.katarinaJoined
  if(S.battle){S.followers={};return}
  if(!S.party.includes(S.activeCharacter))S.activeCharacter=S.party[0]
  const used=[S.player],old=reset?{}:S.followers||{},newPos={}
  const m=currentMap(),solid=m.objects.filter(o=>visible(o)&&o.solid!==false)
  if(solid.some(o=>Iso.occupied(o,S.player.x,S.player.y))){
   const [x,y,dir]=m.spawn
   S.player={x,y,dir};used[0]=S.player
  }
  for(const id of S.party){
   if(id===S.activeCharacter)continue
   const available=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&Iso.inside(m,p.x,p.y)&&![...solid,...used].some(u=>Iso.occupied(u,p.x,p.y))
   let p=old[id]
   if(!available(p)){
    const spawn=m.objects.find(o=>o.asset==='@'+id)
    const candidates=used.flatMap(q=>Iso.steps.map(([dx,dy])=>({x:q.x+dx,y:q.y+dy,dir:S.player.dir})))
    const room=p=>Math.min(...used.map(q=>Math.abs(p.x-p.y-q.x+q.y)))-(solid.some(o=>o.x-o.y===p.x-p.y&&o.x+o.y>p.x+p.y&&o.x+o.y<p.x+p.y+5)?2:0)
    candidates.sort((a,b)=>room(b)-room(a))
    p=available(spawn)&&Iso.distance(spawn,S.player)<=1?{x:spawn.x,y:spawn.y,dir:spawn.dir}:candidates.find(available)
   }
   if(!p)throw Error('Нет места для '+id)
   newPos[id]=p;used.push(p)
  }
  S.followers=newPos
 },
 lead(id){
  const pos=S.followers?.[id]
  if(!pos||S.battle||S.talk||!S.party.includes(id))return
  S.followers[S.activeCharacter]=S.player;delete S.followers[id]
  S.player=pos;S.activeCharacter=id
 },
 step(next){
  const members=Object.entries(S.followers||{}),solid=currentMap().objects.filter(visible)
  // Prefer paths around party members. In narrow corridors the train can reverse.
  const trail=[S.player,...members.map(([,p])=>p)]
  const crossing=members.findIndex(([,p])=>Iso.distance(p,next)===0)
  if(crossing>=0){
   const queue=[[null,S.player]],seen=new Set()
   for(const chain of queue){
    const [key,p]=chain.slice(-2)
    if(key===members[crossing][0]){
     for(let i=chain.length-2;i>0;i-=2){
      const a=chain[i+1],b=chain[i-1]
      S.followers[chain[i]]={x:b.x,y:b.y,dir:Iso.dir(b.x-a.x,b.y-a.y)}
     }
     S.player=next;return
    }
    for(const [k,q] of members)if(!seen.has(k)&&Iso.distance(p,q)===1){seen.add(k);queue.push([...chain,k,q])}
   }
   return false
  }
  S.player=next
  let front=next
  for(const [i,[id,p]] of members.entries()){
   const blocks=solid.concat([next],Object.values(S.followers).filter(q=>q!==p))
   let move
   if(Iso.distance(p,front)>1){
    const path=Iso.route(currentMap(),p,front,blocks,true)
    move=path?.[0]||Iso.route(currentMap(),p,trail[i],blocks)?.[0]
   }
   front=S.followers[id]=move||p
  }
 }
}
bus.addEventListener('enter',()=>Party.sync(true))
