fresh();prologue()
assert.deepEqual(S.party,['charles']);assert(!S.characters.celestina.canMove)
visit('stairs_up');visit('door_katarina');visit('katarina');pick(0)
assert.deepEqual(S.party,['charles','katarina'])
assert(!currentMap().objects.some(o=>o.id==='katarina'&&visible(o)))
const sleepFn=setTimeout
let frames=0,prev={...S.followers.katarina}
setTimeout=(f,ms)=>{
 if(ms!==180)return
 const p=S.followers.katarina
 assert(Iso.distance(p,prev)<=1);assert(Iso.distance(p,S.player)===1)
 assert(!currentMap().objects.some(o=>visible(o)&&o.solid&&Iso.occupied(o,p.x,p.y)))
 prev=p;frames++;f()
}
for(const t of ['back_corridor','stairs_down','kitchen_door','back_hall','front_door']){
 prev=S.followers.katarina;go(t)
}
assert(frames>16);assert.equal(S.mapId,'refugee_camp')
setTimeout=sleepFn
const oldLead=S.player
handler('lead:katarina');assert.equal(S.followers.charles,oldLead)
Store.write(3);handler('menu');handler('load:3');assert.equal(S.activeCharacter,'katarina')
assert(ground.innerHTML.includes('follow-charles'))
handler('lead:charles');assert.equal(S.activeCharacter,'charles')
console.log('Party OK',frames)
{
 fresh();enter('hall_1f')
 const chair=currentMap().objects.find(o=>o.asset==='inn_chair')
 S.player={x:chair.x,y:chair.y,dir:1}
 redraw();assert(!Iso.occupied(chair,S.player.x,S.player.y))
}
