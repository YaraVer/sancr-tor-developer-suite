(()=>{
 const el=q=>document.querySelector(q),click=k=>{const b=el('[data-a="'+k+'"]');if(!b||b.disabled)throw Error(k);b.click()}
 const check=(v,key)=>{if(!v)throw Error(key)}
 window.academy=(window.academy||0)+1
 try{
  switch(academy){
   case 1:
    fresh();S.flags.campaignStarted=true;S.currentEpisode='E4';startBattle('cauldron_hall')
    Object.assign(foes()[0],{x:1,y:2})
    redraw(true);click('bio:pyrokar')
    click('section:pyrokar/1');click('path:pyrokar/fire')
    click('slot:pyrokar/6')
    check(document.querySelectorAll('.choose34 [data-ability]').length===1&&!el('.choose34 [data-ability=heal]'),'restricted')
    click('choose:pyrokar/fire');click('unit:pyrokar');click('invoke:pyrokar/6')
    el('#unit-'+foes()[0].id+' .body').click()
    check(growth('pyrokar').school.xp===25,'spell')
    click('bio:pyrokar');click('section:pyrokar/1')
    click('slot:pyrokar/6')
    check(el('.progress34 i').style.width==='5%'&&el('.hex34 .active').style.getPropertyValue('--learned')==='20%','meters')
    el('.row34').scrollIntoView({block:'center'});return '5 and 20 percent'
   case 4:return 'snap-school.png'
   case 5:
    closePanel();fresh();enter('charles_room');redraw(true)
    click('bio:celestina');click('section:celestina/0');click('path:celestina/shield')
    click('slot:celestina/0')
    check(el('.choose34 [data-ability=guard]')&&!el('.choose34 [data-ability=heavy]'),'shield')
    click('choose:celestina/guard');click('pathMenu:celestina');click('path:celestina/one')
    check(!Loadout.get('celestina')[0],'blank')
    click('pathMenu:celestina');click('path:celestina/shield')
    check(Loadout.get('celestina')[0]==='guard','bank')
    click('section:celestina/2');click('path:celestina/prayer');click('slot:celestina/10')
    el('.row34').scrollIntoView({block:'center'});return 'divine'
   case 7:return 'snap-choices.png'
   case 8:return 'DONE academy'
  }
  return 'waiting'
 }catch(e){return 'FAIL '+academy+' '+e+' '+e.stack}
})()
