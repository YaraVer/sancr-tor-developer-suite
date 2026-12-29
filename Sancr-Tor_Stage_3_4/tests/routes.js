{
 const clock=setTimeout
 let steps=0
 setTimeout=(f,ms)=>{
  if(ms!==180)return
  const cells=new Set()
  for(const p of [S.player,...Object.values(S.followers)]){
   assert(!cells.has(p.x+','+p.y));cells.add(p.x+','+p.y)
   assert(!currentMap().objects.some(o=>visible(o)&&o.solid&&Iso.occupied(o,p.x,p.y)))
  }
  steps++;f()
 }
 fresh();prologue()
 handler('depart');handler('fork');assert.equal(S.talk.key,'fork')
 choose('chapter');assert.equal(S.party.length,4)
 for(let i=0;i<10;i++){
  if(i)go('advance')
  assert.equal(S.talk.key,'E'+(i+1));pick(0);pick(0)
  if(S.battle)win()
 }
 pick(0);assert(S.story.ending)
 assert.equal(Object.keys(S.battleHistory).length,2)
 setTimeout=clock
 fresh();enter('katarina_room');S.flags.talkedKatarina=true
 visit('katarina');choose('questions');choose(92);choose(94);choose(97);pick(4)
 assert(!S.talk)
 const roles=['charles','celestina','katarina','tan','pyrokar','bronn']
 for(const role of roles){
  fresh();S.flags.katarinaJoined=true
  startBattle(D.battles.maps.find(b=>b.playerUnits.some(o=>o.id===role)).id)
  const member=allies().find(o=>o.id===role)
  member.hp=1;hit(foes()[0],member,'heavy')
  assert.equal(member.state,'shutdown')
  assert(!allies().includes(member));assert(battleHTML().includes(img(art(role+'_shutdown'))))
 }
 console.log('Party routes, alternate topics, six allied states OK',steps)
}
