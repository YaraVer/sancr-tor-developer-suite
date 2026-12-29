// Actual game commands enter an existing battle with the travel kit equipped.
(()=>{
 window.turnFit=(window.turnFit||0)+1
 const check=(q,s)=>{if(!q)throw Error(s)}
 const node=()=>document.querySelector('#unit-celestina .actor')
 try{
  if(turnFit===1){
   window.onerror=m=>window.bug=m
   fresh();enter('charles_room');issueKit()
   const id='celestina'
   Bags.transfer(Bags.worn(id)[0].uid,id)
   for(const [k,s] of Object.entries({blade34:'right',mail34:'armor',ring34:'ring1',shield34:'left',collarFit:'neck'}))check(!Bags.transfer(S.pack.items.find(o=>o.id===k).uid,id,s),k)
   S.flags.campaignStarted=true;S.currentEpisode='E4'
   startBattle('cauldron_hall');S.zoom=1.45;redraw(true)
   window.eventsFit=new Set()
   window.record=(n)=>{
    const blade=n.querySelector('.right')
    check(blade.dataset.anchor===n.querySelector('.right-fist').dataset.anchor,'palm')
    eventsFit.add(n.dataset.pose)
   }
   window.obsFit=new MutationObserver(()=>{const n=node();if(n)record(n)})
   obsFit.observe(document.getElementById('field'),{childList:true,attributes:true,subtree:true,attributeFilter:['data-pose','data-frame']})
   const path=pathTo(unit(),foes()[0],true)
   check(path?.length,'path')
   act(path[Math.min(3,path.length)-1]);redraw()
   return 'combat move'
  }
  if(turnFit===5){
   check(eventsFit.has('walk'),'missing walk '+[...eventsFit])
   act('guard');redraw();check(node().dataset.pose==='guard','stance')
   return 'stance OK'
  }
  if(turnFit===7)return 'stance observed'
  if(turnFit===9){
   endTurn();redraw()
   const a=allies()[0],target=foes().find(t=>!attackBlock(a,t))
   check(target,'adjacent target')
   act(a);const hp=target.hp;act(target);redraw()
   check(target.hp<hp,'damage')
   return 'attack OK'
  }
  if(turnFit>=13){
   if(turnFit<40&&(!eventsFit.has('attack')||node().dataset.pose!=='idle'))return 'waiting for frame'
   check(!window.bug,window.bug);check(eventsFit.has('attack')&&eventsFit.has('guard')&&node().dataset.pose==='idle','missing event '+[...eventsFit])
   obsFit.disconnect()
   return 'DONE field '+[...eventsFit]
  }
  return 'waiting'
 }catch(e){return 'FAIL step '+turnFit+' '+e+' '+e.stack}
})()
