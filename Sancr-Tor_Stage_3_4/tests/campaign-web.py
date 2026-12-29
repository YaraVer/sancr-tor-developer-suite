"""Drive existing scenarios in WebKit. Use route endpoints to skip real-time exploration.
Send combat commands to game DOM nodes and compare save/load after each map.
"""
from pathlib import Path
pre=Path('tests/prologue.js').read_text().split('fresh();prologue();')[0]
fight=Path('tests/combat.js').read_text().split('fresh();prologue();')[0]
fight=fight.replace("act(","issue(").replace("leaveBattle()","click('victory')").replace("endTurn()","click('turn')").replace("prepareCommand('fire')","hud();click('invoke:pyrokar/5')").replace("console.log('won',b.id,b.turn)","won.push(b.id)")
print('''(()=>{
 if(window.campPass)return 'DONE '+campPass
 const assert=(v,k)=>{if(!v)throw Error(k||'condition')}
 assert.equal=(a,b)=>assert(a===b,a+' vs '+b)
 const won=[]
 const click=k=>{const b=document.querySelector('[data-a="'+k+'"]');assert(b&&!b.disabled,k);b.click()}
 function issue(t){
  if(typeof t==='string')return click(t)
  if(t.id)return document.querySelector('#unit-'+t.id+' .body').click()
  const [x,y]=Iso.project(t.x,t.y)
  document.getElementById('field').dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:camera.x+x*camera.k,clientY:camera.y+y*camera.k}))
 }
''',pre,fight,'''
 function play(){
  redraw(true)
  const id=S.battle.id
  assert(Store.write(2)&&Store.read(2),'save '+id)
  Store.restore(Store.read(2));redraw(true);win()
  assert(S.flags[id]&&S.receipts['won/'+id]&&S.battleHistory[id],'history '+id)
 }
 try{
  fresh();prologue();raid();choose('patrol_fight');play()
  assert(S.flags.patrolPassed&&S.mapId==='hall_1f','patrol transition')
  fork();choose('chapter')
  for(let i=0;i<10;i++){
   if(!S.talk)visit('advance')
   assert.equal(S.talk.key,'E'+(i+1));pick(S.talk.options.findIndex(o=>episode().choice.options[o.index].tag==='C'));pick(0)
   if(S.battle)play()
  }
  choose('wait');redraw(true)
  assert.equal(won.join(','),'patrol_road_battle,cauldron_hall,reagent_hall')
  assert.equal(S.phase,'ending')
  assert(Store.read('auto').state.battleHistory.reagent_hall.secured,'saved finale')
  window.campPass=won.join(' ')+' '+S.story.ending
  return 'waiting'
 }catch(e){return 'FAIL campaign '+e+' '+e.stack}
})()''')
