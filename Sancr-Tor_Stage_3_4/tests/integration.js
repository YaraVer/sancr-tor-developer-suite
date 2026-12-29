assert.equal(study,null)
const click=(s)=>handler(s)
click('play');click('awaken');click('pick:0');click('bio:celestina');click('arm:heal')
const delay=setTimeout;setTimeout=(f,ms)=>{if(ms===180)f()}
click('go:bed_charles');assert.equal(S.talk.key,'healed');click('pick:0');click('arm:heal');assert(has('healing_potion'))
click('inventory');click('use:healing_potion');click('go:bed_charles');assert.equal(S.talk.key,'recover')
click('slots');click('save:1');click('menu');assert($('curtain').innerHTML.includes('Продолжить'));click('load:1')
assert.equal(S.talk.key,'recover');click('pick:1');choose(72);visit('rest');pick(0);visit('room_door');visit('stairs_down')
choose(102);choose(104);choose(106);pick(0);visit('stairs_up');visit('door_katarina');visit('katarina');pick(0)
assert(S.flags.katarinaJoined);visit('back_corridor');visit('stairs_down');visit('xand')
assert(S.talk.options[0].why);pick(0);assert.equal(S.talk.key,'xand');choose(149);choose(157);choose(163);pick(0)
visit('pyrokar');choose(136);pick(0);visit('bronn');choose(127);visit('tan');choose(118)
visit('tardin');choose('plans');choose('unlock_grudo_route');visit('grudo');choose('cache');choose('grudo_doubt');pick(0);visit('front_door');visit('hillmi');pick(0)
visit('back_to_tavern');visit('kitchen_door');visit('shelf_ingredients');visit('back_hall');visit('front_door');visit('mountain_gate');visit('ancestor_altar');choose('katarina_offering')
assert(S.flags.katarinaBlessing);visit('barrels_hidden');visit('road_exit')
assert(S.talk.options[1].why)
const checkpoint=clone(S)
choose('patrol_sleep');assert(S.flags.patrolAsleep)
Store.restore({version:3,state:clone(checkpoint)});choose('patrol_fake');assert(!has('decoy_keg'))
Store.restore({version:3,state:clone(checkpoint)});choose('patrol_fight');assert.equal(allies().length,3)
act('guard');assert(allies()[0].guarding);let hp=allies()[0].hp
assert.equal(damage(foes()[0],allies()[0]),0)
Store.write(3);endTurn();click('load:3');assert(allies()[0].guarding);win()
fork();choose('chapter');campaignTest('G');assert.equal(S.story.ending,'grey-water')
handler('replay');assert.equal(S.mapId,'fork');assert(!S.flags.campaignStarted)
assert.equal(S.episodeIndex,0)
setTimeout=delay
for(const [id,m] of Object.entries(D.maps)){
 for(const o of m.objects)if(o.asset)assert(img(o.asset.startsWith('@')?D.characters[o.asset.slice(1)].idleSprite:props(o.asset)),o.asset)
 for(const o of m.walls)assert(img(props(o.asset)))
 for(const [w,h] of [[1920,1080],[1366,768],[1024,768],[390,844]]){
  innerWidth=w;innerHeight=h;S.talk=null;enter(id);frameCamera(true)
  for(const [x,y] of [[0,0],[S.player.x,S.player.y],[m.w-1,m.h-1]]){
   const [u,v]=Iso.project(x,y)
   assert.equal(tileAt(camera.x+u*camera.k,camera.y+v*camera.k).join(),[x,y].join())
  }
 }
}
for(const [id,edges] of Object.entries(D.transitions))for(const e of Object.values(edges)){
 assert(D.maps[id].objects.some(o=>o.id===e.trigger))
 if(!e.map)continue
 const m=D.maps[e.map],[x,y]=e.spawn
 assert(Iso.inside(m,x,y)&&!m.objects.some(o=>o.solid&&Iso.occupied(o,x,y)),id+e.trigger)
}
for(const [key,n] of Object.entries(D.scenario)){
 for(const l of n.lines)assert(!/[\[\]*|]/.test(l.text),key)
 for(const o of n.options)if(!o.to.startsWith('!'))assert(D.scenario[o.to])
}
for(const track of Object.values(D.tracks))assert(img('audio/'+track))
for(const c of Object.values(D.characters))for(const key of ['sprite','portrait','idleSprite'])if(c[key])assert(img(c[key]))
for(const item of D.items.items)if(item.image)assert(img(item.image))
for(const e of D.episodes.episodes)for(const [i,opt] of e.choice.options.entries()){
 fresh();S.episodeIndex=e.order-1;enter(e.id);S.resources.faith=0;S.resources.unity=0;showEpisode();pick(i)
 assert.equal(S.story[e.id],opt.id);assert.equal(S.story.tags[opt.tag],1)
 if(e.check)assert(S.lastCheck)
}
handler('menu');const previous=JSON.stringify([...storage])
handler('consent');handler('agree');assert.equal(study,null)
$('adult').checked=$('agree').checked=true;handler('agree');assert(study)
handler('answer:3');handler('previous');assert(!study.answers.length)
for(let i=0;i<10;i++)handler('answer:1')
assert.equal(S.phase,'intro');assert.equal(study.answers.length,10)
handler('awaken');handler('abort');assert.equal(study,null);assert.equal(previous,JSON.stringify([...storage]))
console.log('Integration OK')
