// WebKitGTK acceptance scenario. Repeat in an isolated profile.
(()=>{
 const el=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
 const check=(v,why)=>{if(!v)throw Error(why)}
 const click=a=>{const b=el('[data-a="'+a+'"]');check(b&&!b.disabled,a);b.click()}
 const key=code=>document.body.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}))
 const rect=e=>e.getBoundingClientRect()
 const bounds=e=>{const r=rect(e);check(r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,'bounds '+JSON.stringify(r))}
 const ptr=(target,type,x,y)=>target.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:1,button:0,clientX:x,clientY:y}))
 const move=(kind,x,y,snap=false)=>{
  const head=el('[data-window='+kind+'] header'),r=rect(head)
  ptr(head,'pointerdown',r.left+47,r.top+10);ptr(head,'pointermove',x,y)
  if(snap)check(el('.rpg-snap.show')&&el('.rpg-target'),'snap preview')
  ptr(head,'pointerup',x,y)
 }
 const hover=(selector,text,x=innerWidth-1,y=innerHeight-1)=>{
  const obj=el(selector);check(obj,'hover '+selector)
  ptr(obj,'pointermove',x,y);const tip=el('#tip')
  check(tip.textContent.includes(text),text+' missing in '+tip.textContent);bounds(tip)
 }
 const drop=(item,area)=>{
  const dataTransfer=new DataTransfer()
  for(const [type,selector] of [['dragstart',item],['dragover',area],['drop',area]]){
   const b=el(selector);check(b,selector);b.dispatchEvent(new DragEvent(type,{bubbles:true,cancelable:true,dataTransfer}))
  }
 }
 const layout=()=>{
  const wins=all('[data-window]');check(wins.length===2,'pair')
  wins.forEach(w=>{bounds(w);const body=w.querySelector('.rpg-scroll');check(body.scrollWidth<=body.clientWidth+1,'overflow '+w.dataset.window+' '+body.scrollWidth+' '+body.clientWidth)})
  const [a,b]=wins.map(rect)
  check(a.right<=b.left||a.bottom<=b.top,'overlap')
 }
 const id='celestina',choices=()=>Loadout.get(id)
 window.rpgStep=(window.rpgStep||0)+1
 try{
  if(window.fault)throw Error(fault)
  switch(rpgStep){
   case 1:{
    window.onerror=(message,uri,line)=>window.fault=message+' at '+line
    console.error=(...args)=>window.fault=args.join(' ')
    fresh();enter('charles_room');redraw(true)
    for(const k of ['bread','bread','healing_potion','beer_keg','honey','fresh_hops','field_notes','wormwood','meat','contact_letter'])give(k)
    key('KeyB');check(panel==='profile'&&choices().every(k=>k===null),'B')
    check(el('.rpg-identity').textContent.includes(nameOf(id))&&el('.vital34').textContent.includes(growth(id).hp+'/'+rules.heroes[id].hp),'profile')
    click('section:celestina/0');click('path:celestina/tactics');click('slot:celestina/0');hover('[data-ability=heavy]','Урон',1,1);click('section:celestina/1');click('path:celestina/support');click('slot:celestina/5');hover('[data-ability=heal]','Требования',1,innerHeight-1)
    move('profile',73,54);bounds(el('[data-window]'))
    key('KeyB');check(!panel,'close B');key('KeyB')
    check(Math.abs(rect(el('[data-window]')).left-Math.min(22,innerWidth-el('[data-window]').offsetWidth))<2,'position '+JSON.stringify(S.rpg.positions)+' '+rect(el('[data-window]')).left)
    click('slot:celestina/0');drop('[data-ability=heavy]','[data-a="slot:celestina/0"]')
    click('section:celestina/1');click('slot:celestina/5');drop('[data-ability=heal]','[data-a="invoke:celestina/5"]')
    check(choices()[0]==='heavy'&&choices()[5]==='heal','assign')
    click('section:celestina/0');click('slot:celestina/0');click('choose:celestina/guard');check(choices()[0]==='guard','replace')
    click('slot:celestina/0');click('clear:celestina');check(!choices()[0],'remove')
    click('slot:celestina/0');click('choose:celestina/heavy')
    key('KeyI');check(panel==='bag'&&el('.rpg-grid'),'I')
    check(all('.rpg-figure .rpg-mount').length===10&&el('.rpg-coins').textContent.includes(S.resources.gold),'doll gold')
    const r=rect(el('[data-window=bag]'))
    move('profile',r.left+80,r.top+65,true);check(Desk.pair(),'merge');layout()
    return 'open, move, assign, replace, merge OK'
   }
   case 2:{
    move('bag',80,72);layout();check(S.rpg.positions.pair,'pair position')
    click('section:celestina/1');hover('.hex34 [data-ability=heal]','Требования',innerWidth-2,2)
    return 'snap-panels.png'
   }
   case 4:{
    click('dock');check(!Desk.pair(),'undock');click('dock');layout()
    const before=JSON.stringify(S.pack)
    for(const k of Object.keys(D.interface.tabs))click('filter:'+k)
    check(before===JSON.stringify(S.pack),'filters')
    click('filter:#food');hover('[data-item=bread]','Припасы')
    drop('.rpg-grid [data-item=bread]','[data-drop="celestina/pouch"]')
    check(Bags.worn(id).filter(o=>o.slot==='pouch').length===1,'belt');hover('.rpg-mount [data-item=bread]','Хлеб')
    check(Store.write(2),'write');const beforeRpg=JSON.stringify(S.rpg)
    key('Escape');hover('[data-a="invoke:celestina/5"]','Исцеление')
    const prior=JSON.stringify(S);click('invoke:celestina/5');check(JSON.stringify(S)===prior&&armed==='heal','armed')
    el('[data-a="invoke:celestina/5"]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}))
    check(!choices()[5],'clear spell')
    handler('menu');handler('load:2');check(JSON.stringify(S.rpg)===beforeRpg&&Bags.worn(id).filter(o=>o.slot==='pouch').length===1,'restore')
    key('KeyI');key('KeyB');layout();check(Desk.pair(),'restored merge')
    return 'filters, equip, tooltips, restore OK'
   }
   case 5:return 'resize 1024 700'
   case 7:if(innerWidth!==1024||innerHeight!==700){rpgStep--;return 'waiting resize'}layout();return 'resize 390 844'
   case 9:if(innerWidth!==390||innerHeight!==844){rpgStep--;return 'waiting resize'}layout();return 'snap-small.png'
   case 11:return 'resize 1366 768'
   case 13:{
    if(innerWidth!==1366||innerHeight!==768){rpgStep--;return 'waiting resize'}
    layout();click('dismiss:profile');click('dismiss:bag')
    check(!panel,'close')
    key('KeyI');click('filter:all')
    const fixtures=window.gearFixtures
    if(!fixtures)throw Error('Use tests/prepare-web.py to supply isolated fixtures')
    D.items.items.push(...fixtures)
    for(const it of fixtures){S.inventory[it.id]=0;give(it.id)}
    click('filter:#weapon')
    hover('[data-item=test_sword]','Урон');check(el('#tip').textContent.includes('7'),'damage')
    drop('[data-item=test_sword]','[data-drop="celestina/right"]')
    check(el('.locked')&&Bags.locked(id,'left'),'locked');hover('.locked','двуручным')
    click('filter:#armor');click('pocket:shared');hover('[data-item=test_shield]','Защита')
    drop('[data-item=test_shield]','[data-drop="celestina/left"]')
    check(!Bags.worn(id).some(o=>o.slot==='left'),'reject')
    click('item:'+Bags.worn(id).find(o=>o.slot==='right').uid);click('put:celestina')
    check(!el('.locked')&&!Bags.locked(id,'left'),'unlock')
    click('pocket:shared');drop('[data-item=test_shield]','[data-drop="celestina/left"]')
    check(Bags.worn(id).some(o=>o.slot==='left'),'equip shield')
    key('KeyI');check(!panel,'close I');D.items.items.splice(-fixtures.length)
    Store.restore(window.legacyFixture);check(S.inventory.bread===3&&Bags.worn(id).filter(o=>o.slot==='pouch').length===1&&choices().every(k=>k===null),'3.2 migration')
    talk('awake');showTalk();key('KeyB');key('KeyI');check(!panel,'hotkey conflict')
    return 'hands, migration, dialogue block OK'
   }
   case 14:return 'DONE RPG '+innerWidth+'x'+innerHeight
  }
  return 'waiting'
 }catch(e){return 'FAIL step '+rpgStep+' '+e+' '+e.stack}
})()
