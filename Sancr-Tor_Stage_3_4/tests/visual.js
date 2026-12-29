(()=>{
 const one=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)]
 const check=(q,s)=>{if(!q)throw Error(s)}
 const sizes=[[1920,1080],[1366,768],[1024,700],[768,800],[460,700],[390,844],[320,640]]
 window.vcase=(window.vcase||0)+1
 try{
  if(vcase===1){
   window.onerror=m=>window.uiFault=m
   fresh();let count=0
   for(const [id,m] of Object.entries(D.maps)){
    const lights=m.walls.filter(w=>w.asset==='wall_sconce')
    if(!lights.length)continue
    enter(id);redraw(true)
    const brackets=all('.decor.bracket')
    check(brackets.length===lights.length,id)
    for(const node of brackets){
     check(!node.querySelector('.wick')&&node.querySelectorAll('.ember').length===1,'wick')
     const side=node.dataset.plane
     const expected=lights.find(w=>w.side===side&&Math.abs(Iso.project(w.x,w.y,w.z)[0]-parseFloat(node.style.left))<.01)
     check(expected&&+node.style.zIndex===Iso.depth(expected.x,expected.y)+expected.depthOffset,'depth '+id+' '+node.style.left+' '+node.style.zIndex)
     const t=getComputedStyle(node.querySelector('img')).transform
     check(t==='matrix('+(side==='l'?-1:1)+', 0, 0, 1, 0, 0)','tilt '+t)
     count++
    }
   }
   fresh();enter('charles_room');redraw(true)
   check(!one('[data-a=chronicle]'),'chronicle')
   return count+' brackets'
  }
  if(vcase<=sizes.length*2+1){
   const i=Math.floor((vcase-2)/2),[w,h]=sizes[i]
   if(vcase%2===0)return 'resize '+w+' '+h
   if(innerWidth!==w||innerHeight!==h){vcase--;return 'waiting resize'}
   const verify=()=>{
    const hot=one('.rpg-hot'),bar=one('.bar'),boxes=all('.rpg-hot button'),titles=all('.rpg-hot small')
    check(hot.scrollWidth<=hot.clientWidth+1&&bar.scrollWidth<=bar.clientWidth+1,'overflow '+w+' '+bar.scrollWidth+' '+hot.scrollWidth)
    check(titles.map(n=>n.textContent).join('|')==='Тактика|Поддержка|Связь с Богом','labels')
    check(new Set(titles.map(n=>Math.round(n.getBoundingClientRect().top))).size===1,'title row')
    check(boxes.length===15,'button count')
    const rects=boxes.map(b=>b.getBoundingClientRect())
    if(w>=460)check(new Set(rects.map(r=>r.top)).size===1,'row')
    for(const r of rects)check(r.width>=26&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1,'visibility '+JSON.stringify(r))
   }
   verify()
   S.flags.campaignStarted=true;S.currentEpisode='E4';startBattle('cauldron_hall');redraw(true);verify()
   fresh();enter('charles_room');redraw(true);biography('celestina')
   check(!one('[data-a=chronicle],.chronicle34')&&one('.rpg-identity img')&&!one('#modal').textContent.includes('Биография'),'profile')
   const body=one('.rpg-scroll');check(body.scrollWidth<=body.clientWidth+1,'profile overflow '+body.scrollWidth+'/'+body.clientWidth)
   closePanel()
   return 'snap-width'+w+'.png'
  }
  if(vcase===16)return 'resize 1440 900'
  if(vcase===18){
   if(innerWidth!==1440){vcase--;return 'waiting'}
   handler('bio:celestina');handler('kit')
   const click=k=>{const e=one('[data-a="'+k+'"]');check(e&&!e.disabled,k);e.click()}
   const wear=(key,slot)=>{
    click('pocket:shared');click('item:'+S.pack.items.find(o=>o.id===key).uid);click('put:celestina/'+slot)
    check(one('[data-drop="celestina/'+slot+'"] [data-item="'+key+'"]')&&one('.worn [data-item="'+key+'"]'),'mount '+key)
   }
   wear('ring34','ring1');wear('bandFit','ring2');wear('collarFit','neck')
   check(Store.write(1),'save')
   Store.restore(Store.read(1));inventory('celestina')
   for(const k of ['ring1','ring2','neck'])check(one('.doll34 .'+k)&&one('#hero .'+k),'loaded '+k)
   click('item:'+Bags.worn('celestina').find(o=>o.slot==='ring1').uid);click('put:celestina')
   check(!one('.doll34 .ring1')&&!one('#hero .ring1'),'ring taken off')
   click('pocket:celestina');click('item:'+S.pack.items.find(o=>o.id==='ring34').uid);click('put:celestina/ring1')
   check(one('.doll34 .ring1'),'ring on')
   return 'accessories OK'
  }
  if(vcase===20){
   closePanel();enter('charles_room');redraw(true)
   const hero=one('#hero .actor')
   position({...S.player,dir:2},true)
   check(hero.dataset.dir==='2'&&hero.gait,'turn')
   window.oldRig=hero;return 'world walk'
  }
  if(vcase===22){
   check(+oldRig.dataset.frame>0&&oldRig.querySelector('.ring1'),'walk accessory')
   position(S.player,false);check(+oldRig.dataset.frame===0&&!oldRig.gait,'stop')
   check(!window.uiFault,window.uiFault)
   return 'DONE visual'
  }
  return 'waiting'
 }catch(e){return 'FAIL '+vcase+' '+e+' '+e.stack}
})()
