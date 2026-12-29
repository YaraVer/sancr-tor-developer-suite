function win(){
 const b=S.battle
 for(let n=0;n<80&&S.battle&&S.phase==='battle';n++){
  if(b.won){leaveBattle();break}
  let a=unit()
  if(!a){endTurn();continue}
  if(objective().reach&&!b.secured&&!legal(a,'secure')){act('secure');continue}
  if(objective().reach&&!b.secured&&a.steps&&a.id==='celestina'){const q=pathTo(a,{x:5,y:4},true);if(q?.length){act(q[Math.min(q.length,a.steps)-1]);continue}}
  if(!foes().length){const r=pathTo(a,{x:5,y:4},true);if(r?.length&&a.steps)act(r[Math.min(r.length,a.steps)-1]);else if(!a.guarding)act('guard');else endTurn();continue}
  if(a.id==='pyrokar'){const t=foes().find(f=>!legal(a,'fire',f));if(t){Loadout.set(a.id,5,'fire');prepareCommand('fire');act(t);continue}}
  const p=foes().map(e=>[e,pathTo(a,e,true)]).filter(t=>t[1]).sort((l,r)=>l[1].length-r[1].length||l[0].hp-r[0].hp)[0]
  if(!p||p[1].length&&!a.steps){if(!a.guarding)act('guard');else endTurn()}
  else if(p[1].length)act(p[1][Math.min(a.steps,p[1].length)-1])
  else act(p[0])
 }
 if(S.battle)console.log(S.battle.log.join("\n"))
 assert(!S.battle,b.id+' '+S.phase)
 console.log('won',b.id,b.turn)
}
fresh();prologue();raid();choose('patrol_fight');assert.equal(allies().length,2)
const before=clone(S);for(let n=0;n<35&&S.phase==='battle';n++)endTurn()
assert.equal(S.phase,'defeat');Store.restore({state:before,version:3});win()
fork();choose('chapter')
function campaignTest(key){
 for(let i=0;i<10;i++){
  if(!S.talk)visit('advance')
  assert.equal(S.talk.key,'E'+(i+1));pick(S.talk.options.findIndex(o=>episode().choice.options[o.index].tag===key));pick(0)
  if(S.battle){redraw(true);win()}
 }
 choose('wait');redraw();assert.equal(S.phase,'ending')
}
campaignTest('C');assert.equal(S.story.ending,'thaw')
