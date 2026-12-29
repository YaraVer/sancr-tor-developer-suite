(()=>{
 window.stageTest=(window.stageTest||0)+1
 const el=q=>document.querySelector(q),click=k=>{const b=el('[data-a="'+k+'"]');if(!b||b.disabled)throw Error(k);b.click()}
 const check=(v,why)=>{if(!v)throw Error(why)}
 const pickItem=id=>click('item:'+S.pack.items.find(o=>o.id===id).uid)
 try{
  if(window.fault34)throw Error(fault34)
  switch(stageTest){
   case 1:
    window.onerror=(m,u,l)=>window.fault34=m+' '+l
    console.error=(...a)=>window.fault34=a.join(' ')
    fresh();enter('charles_room');redraw(true);click('bio:celestina');click('kit')
    click('dock');click('section:celestina/2');click('path:celestina/prayer');click('slot:celestina/10');click('choose:celestina/shelter')
    click('slot:celestina/11');click('choose:celestina/valor')
    click('section:celestina/0');click('path:celestina/tactics');click('slot:celestina/0');click('choose:celestina/heavy')
    click('section:celestina/1');click('path:celestina/support');click('slot:celestina/5');click('choose:celestina/heal')
    check(!el('.chronicle34,[data-a=chronicle]')&&D.bios.celestina,'bio data preserved')
    return 'no biography panel, loadout OK'
   case 3:return 'snap-profile.png'
   case 5:
    pickItem('suit_celestina');click('put:celestina');click('pocket:shared')
    check(!costume('celestina').named,'outfit removal')
    pickItem('plan34');click('forge:study');pickItem('mail34')
    for(const k of ['inspect','prepare','learn','finish'])click('forge:'+k)
    click('put:celestina/armor');check(gearStats('celestina').armor===3,'craft')
    pickItem('blade34');click('put:celestina/right')
    check(el('#hero .gear34.right')&&el('.doll34 .gear34.right'),'equipment sync')
    el('#toast').textContent=''
    return 'craft and synchronization OK'
   case 7:return 'snap-gear.png'
   case 9:
    click('dismiss:bag');el('.faith34 summary').click();click('vow:celestina/virtue');click('vow:celestina/tempt')
    check(!visitsLeft(priest('celestina'))&&el('.faith34').open,'calls')
    el('.faith34').scrollIntoView();return 'faith OK'
   case 11:return 'snap-faith.png'
   case 13:
    closePanel();S.flags.prologue2Complete=true;S.flags.charlesRecovered=true;S.flags.katarinaJoined=true;enter('corridor_2f');redraw(true)
    return 'second floor'
   case 15:return 'snap-steps.png'
   case 17:
    enter('hall_1f');redraw(true);return 'inn'
   case 19:return 'snap-inn.png'
   case 21:
    enter('cellar');redraw(true);return 'cellar'
   case 23:return 'snap-cellar.png'
   case 25:
    S.flags.kegsSwapped=true;give('beer_keg',2);startBattle('patrol_road_battle');redraw(true)
    click('bio:katarina');click('section:katarina/2');click('path:katarina/prayer');click('slot:katarina/10');click('choose:katarina/shelter');click('unit:katarina')
    click('invoke:katarina/10');el('#unit-charles .body').click()
    check(allies()[0].status.ward&&unit().ap===1&&priest('katarina').energy===7,'paladin')
    return 'Katarina OK'
   case 27:return 'snap-patrol.png'
   case 29:
    click('turn');check(S.battle.turn===2,'next round')
    return 'turn OK'
   case 31:return 'snap-ai.png'
   case 33:
    fresh();S.flags.campaignStarted=true;S.currentEpisode='E4';startBattle('cauldron_hall');redraw(true)
    click('bio:pyrokar');click('section:pyrokar/1');click('path:pyrokar/fire');click('slot:pyrokar/5');click('choose:pyrokar/fire');click('unit:pyrokar')
    click('invoke:pyrokar/5');check(S.battle.action==='fire','fire aim')
    return 'Pyrokar OK'
   case 35:return 'snap-fire.png'
   case 37:
    fresh();S.flags.campaignStarted=true;S.currentEpisode='E10';startBattle('reagent_hall');redraw(true);return 'reagents'
   case 39:return 'snap-reagent.png'
   case 41:
    check(!performance.getEntriesByType('resource').some(r=>/^https?:/.test(r.name)),'external')
    return 'DONE 3.4'
  }
  return 'waiting'
 }catch(e){return 'FAIL step '+stageTest+' '+e+' '+e.stack}
})()
