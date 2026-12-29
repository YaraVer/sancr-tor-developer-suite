// Repeated by the host every 350 ms until DONE or FAIL. Use a disposable profile.
(()=>{
 const el=s=>document.querySelector(s)
 const click=a=>{const b=el('[data-a="'+a+'"]');if(!b||b.disabled)throw Error(a+' unavailable');b.click()}
 const key=code=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}))
 const check=(v,why)=>{if(!v)throw Error(why)}
 const read=()=>{for(let n=0;el('.nextText')&&n<60;n++)el('.nextText').click()}
 const wait=()=>{window.stepNo--;return 'waiting '+stepNo}
 window.stepNo=(window.stepNo||0)+1
 try{
  if(window.fault)throw Error(fault)
  switch(stepNo){
   case 1:
    window.onerror=(message,uri,line)=>window.fault=message+' at '+line
    check(el('.title')&&!el('canvas'),'menu')
    window.loadedArt=0
    for(const [path,url] of Object.entries(A)){
     if(path.startsWith('audio/'))continue
     const im=new Image()
     im.onload=()=>window.loadedArt++
     im.onerror=()=>window.fault=path
     im.src=url
    }
    click('consent');el('#adult').click();el('#agree').click();click('agree')
    check(el('.answers')&&!S,'PSS before intro')
    for(let i=0;i<10;i++)click('answer:1')
    check(S.phase==='intro'&&study.answers.length===10,'PSS sequence')
    click('abort');click('play');click('awaken')
    return 'menu, consent and PSS OK'
   case 2:{
    const box=el('.conversation').getBoundingClientRect()
    check(box.left>=0&&box.right<=innerWidth+1&&box.bottom<=innerHeight+1,'dialogue clipping')
    check(el('.quilt')?.naturalWidth&&el('.sleeper img').naturalWidth,'bed')
    read();key('Digit1')
    key('PageUp');check(S.zoom>1,'PageUp');key('PageDown')
    const k=camera.k
    el('#world').dispatchEvent(new WheelEvent('wheel',{deltaY:-90,bubbles:true,cancelable:true}))
    check(camera.k>k,'wheel');click('center')
    click('arm:heal');el('#obj-bed_charles .body').click()
    return 'dialogue, zoom and bed OK'
   }
   case 3:
    if(!S.talk)return wait()
    check(S.flags.charlesSpellHealed,'heal');read();click('pick:0');click('arm:heal')
    return 'heal OK'
   case 4:{
    if(!S.flags.potionTaken)return wait()
    click('inventory')
    const o=S.pack.items.find(o=>o.id==='healing_potion'),item=el('[data-uid="'+o.uid+'"]')
    const event=type=>new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer:transfer})
    const transfer=new DataTransfer()
    item.dispatchEvent(event('dragstart'))
    const zone=el('[data-drop="celestina/flask"]')
    zone.dispatchEvent(event('dragover'));zone.dispatchEvent(event('drop'))
    check(o.slot==='flask'&&o.owner==='celestina','equip')
    click('bio:celestina');check(el('.worn').textContent.includes('Лечебное зелье'),'sync')
    click('dismiss:profile');click('dismiss:bag');el('.quick').click();el('#obj-bed_charles .body').click()
    return 'drag/drop, status, quick slot OK'
   }
   case 5:
    if(!S.talk)return wait()
    check(S.flags.charlesRecovered&&!el('.sleeper')&&!Bags.worn('celestina').some(o=>o.slot==='flask'),'consumption')
    click('pause');click('slots');click('save:1');check(Store.read(1),'localStorage')
    click('close');click('pause');click('menu');click('slots');click('load:1')
    check(S.talk.key==='recover','saved dialogue')
    read();click('pick:1');read();click('pick:1');el('#obj-rest .body').click();return 'save/load OK'
   case 6:
    if(!S.talk)return wait()
    read();click('pick:0');check(S.party.join()==='charles','sleep')
    click('targets');click('go:room_door');return 'rest OK'
   case 7:
    if(S.mapId!=='corridor_2f')return wait()
    click('targets');click('go:stairs_down');return 'corridor OK'
   case 8:
    if(S.mapId!=='hall_1f')return wait()
    read();click('pick:1');read();check(el('[data-a="pick:2"]')&&!el('[data-a="pick:0"]'),'choice paging')
    click('pick:2');read();click('pick:3');read();click('pick:4');read();click('pick:0');read();click('pick:0');read();click('pick:0')
    check(S.flags.talkedKatarina,'dialogue exit')
    click('journal');click('track:inn');click('close');check(el('.tracker'),'tracker')
    enter('katarina_room');redraw(true);el('#obj-katarina .body').click();return 'tavern, questions and journal OK'
   case 9:
    if(!S.talk)return wait()
    click('pick:0');check(el('#follow-katarina'),'companion')
    click('bio:katarina');click('stones');click('stone:40');click('stone:33')
    check(S.stones.history.length===2,'stones')
    click('close');click('targets');click('go:back_corridor')
    return 'join and stones OK'
   case 10:{
    if(S.mapId!=='corridor_2f')return wait()
    check(Iso.distance(S.player,S.followers.katarina)===1,'distance')
    S.flags.campaignStarted=true;S.currentEpisode='E4';startBattle('cauldron_hall');redraw(true)
    const guard=foes()[0];Object.assign(guard,{x:1,y:2,hp:1});redraw()
    el('#unit-pyrokar .body').click();check(unit().id==='pyrokar','select')
    Loadout.set('pyrokar',5,'fire');hud();click('invoke:pyrokar/5')
    const body=el('#unit-'+guard.id+' .body')
    body.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))
    check(el('#modal').textContent.includes('Защита'),'inspect')
    click('close');body.click();check(guard.state==='shutdown'&&el('.fallen img'),'shot')
    return 'follow, context menu, fire and shutdown OK'
   }
   case 11:
    if(!el('.fallen img')?.naturalWidth||loadedArt<Object.keys(A).filter(k=>!k.startsWith('audio/')).length)return wait()
    check(!performance.getEntriesByType('resource').some(r=>/^https?:/.test(r.name)),'external resource')
    return 'DONE '+innerWidth+'x'+innerHeight+' graphics='+loadedArt
  }
 }catch(e){return 'FAIL step '+stepNo+' '+e+' '+e.stack}
})()
