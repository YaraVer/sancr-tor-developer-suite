function choose(id){
 const i=S.talk.options.findIndex(o=>o.id===String(id))
 assert(i>=0,S.talk.key+' '+id);assert(!S.talk.options[i].why,S.talk.options[i].why);pick(i)
}
function visit(id){
 const t=currentMap().objects.find(o=>o.id===id&&visible(o));assert(t,S.mapId+' '+id)
 const r=routeTo(t);assert(r,'unreachable '+id);if(r.length)S.player=r.at(-1)
 interact(id);redraw(true)
}
function prologue(){
 enter('charles_room');talk('awake');pick(0);armed='heal';visit('bed_charles');pick(0);visit('table_potion');armed='potion';visit('bed_charles')
 assert(!has('healing_potion'));choose(53);choose(63);pick(0);choose(70);choose(72)
 visit('rest');choose(80);visit('room_door');visit('stairs_down')
 for(const n of [90,92,94,97,102,104,106])choose(n)
 pick(0);visit('tan');choose(116);choose(118);visit('bronn');choose(123);choose(125);pick(0);visit('tan');choose(170);pick(0)
 visit('pyrokar');choose(131);choose(134);pick(0);visit('xand');choose(149);choose(157);choose(163);pick(0)
 assert(S.flags.prologue3Complete);assert(S.flags.oldMenStarted)
 visit('minzen');pick(0)
}
function raid(){
 visit('tardin');choose('plans');choose('unlock_herrick_route');visit('herrick');assert(reason(S.talk.options[0]));pick(4)
 visit('stairs_cellar');visit('cold_cellar');visit('stairs_hall');visit('kitchen_door');visit('shelf_ingredients');visit('back_hall');visit('herrick');choose('fix_all')
 assert(!has('honey'));assert(S.flags.beerHerrickComplete)
 visit('tardin');choose('plans');choose('unlock_grudo_route');visit('grudo');choose('cache');choose('accept_raid');visit('front_door');visit('market_crates');visit('hillmi');choose('pay_hillmi');visit('back_to_tavern');visit('front_door');visit('mountain_gate');visit('ancestor_altar');choose('ordinary_offering');visit('barrels_hidden');visit('road_exit')
}
fresh();prologue();raid();choose('patrol_market');visit('tan');pick(1);assert(!has('beer_keg'));assert.equal(S.resources.gold,20);fork();choose('charles');choose('chapter');pick(0);pick(0);assert.equal(S.mapId,'E2');assert(Store.write());console.log('Prologue OK')
