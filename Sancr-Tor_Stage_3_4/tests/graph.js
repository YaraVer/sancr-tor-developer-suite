{
 let passed=0,locked=0
 for(const [key,node] of Object.entries(D.scenario))for(const [i,opt] of node.options.entries()){
  fresh();enter('hall_1f')
  Object.assign(S.flags,{prologue2Complete:true,charlesRecovered:true,pyrokarSpoken:true,bronnBranch:true,beerStarted:true,beerRaidComplete:true,marketInfo:true,raidRoute:true,kegsSwapped:true,letterReceived:false,coldCellarReady:true,katarinaJoined:opt.condition!=='alone',beerTurnedIn:opt.condition==='afterBeer'})
  S.quests.beer_for_hird={raid:{started:true},herrick:{started:true}}
  S.seen={92:true,94:true,123:true}
  for(const id of ['beer_keg','decoy_keg','bread','meat','honey','wormwood','fresh_hops','alcohol_flask'])give(id,2)
  talk(key)
  if(opt.condition==='ancestor_reputation_high'){assert(S.talk.options[i].why);locked++;continue}
  assert(!S.talk.options[i].why,key+' '+opt.id)
  const before=S.talk;pick(i);assert.notEqual(S.talk,before)
  if(!opt.to.startsWith('!'))assert.equal(S.talk.key,opt.to)
  passed++
 }
 console.log('Isolated choices',passed,'locked',locked)
}
