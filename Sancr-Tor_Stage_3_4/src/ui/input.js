function pause(){
 popup('Крипты Санкр-Тор','<p>Громкость музыки　<input type="range" min="0" max="100" id="sound" value="'+Math.round(100*volume)+'"></p><p>'+esc(currentMap().title)+'</p>',btn('close','Вернуться')+btn('help','Управление')+(study?btn('abort','Прервать без записи'):btn('slots','Сохранения')+btn('menu','Главное меню')))
}
function arm(id){
 if(S.battle||S.talk)return
 if(id==='heal'&&S.flags.charlesSpellHealed)return go('table_potion')
 armed=id;hud();notice('Укажите Шарля на кровати.')
}
function useItem(id){
 if(!has(id)||S.battle||S.talk)return
 const use={healing_potion:'bed_charles',bread:'ancestor_altar',alcohol_flask:'ancestor_altar',meat:'ancestor_altar',beer_keg:'tan',decoy_keg:'wagon',field_notes:'wagon',contact_letter:'mountain_gate','Key002-Pdvl':'stairs_cellar'}
 if(id==='healing_potion')return arm('potion')
 const to=use[id]||(['honey','fresh_hops','young_wort','juniper','wormwood'].includes(id)?'herrick':'')
 if(!to)return notice('Нет доступного действия.')
 if(!currentMap().objects.some(o=>o.id===to))return notice('Используется в другой локации.')
 go(to)
}
function go(id){
 if(S.battle||S.talk||S.phase!=='world')return
 const t=currentMap().objects.find(o=>o.id===id&&visible(o));if(t)walk(t)
}
function zoom(n){
 S.zoom=Math.min(2.4,Math.max(.58,S.zoom+n*.12));frameCamera();Store.write()
}
function handler(key){
 const [a,k]=key.split(':')
 $('tip').textContent=''
 if(RPGUIBridge.route(a,k))return
 if(panel)closePanel()
 switch(a){
 case 'menu':case 'abort':return menu()
 case 'play':fresh();return redraw(true)
 case 'consent':return consent()
 case 'agree':if(!$('adult').checked||!$('agree').checked)return notice('Требуются оба подтверждения.');startStudy();return survey()
 case 'answer':study.answers.push(+k);return survey()
 case 'previous':study.answers.pop();return survey()
 case 'post':return post()
 case 'confirm':return confirmRecord()
 case 'awaken':S.flags.introRead=true;enter('charles_room');talk('awake');break
 case 'chatKat':if(S.party.includes('katarina')&&!S.battle)talk('invite');break
 case 'stones':if(S.party.includes('katarina')&&!S.battle)return board();return
 case 'stone':return board(+k)
 case 'rematch':S.stones=Stones.start();return board()
 case 'close':return
 case 'help':return help()
 case 'pause':return pause()
 case 'volume':volume=volume?0:.28;return menu()
 case 'archive':case 'choices':case 'passage':return flipText(a,+k)
 case 'pick':pick(+k);break
 case 'slots':return slots()
 case 'save':if(Store.write(k))notice('Запись '+k+' сохранена.');return slots()
 case 'load':return Store.restore(Store.read(k))
 case 'export':if(!study)download('sancr-tor-save.json',{version:3,state:S});return
 case 'journal':return journal()
 case 'fast':return fastItem(k)
 case 'use':return useItem(k)
 case 'lead':Party.lead(k);break
 case 'arm':return arm(k)
 case 'targets':return targets()
 case 'go':return go(k)
 case 'zoom':return zoom(+k)
 case 'center':S.zoom=1;frameCamera(true);return Store.write()
 case 'replay':replayChapter();break
 case 'branch':fork();break
 case 'track':S.tracked=k===S.tracked?'':k;hud();Store.write();return journal()
 case 'depart':if(!canDepart())return;return popup('Войти в катакомбы?','После начала похода Селестины вернуться к делам в Приюте уже не получится.',btn('fork','Продолжить')+btn('close','Остаться'))
 case 'fork':if(!canDepart())return;fork();break
 case 'secure':act('secure');break
 case 'elixirs':return elixirs()
 case 'drink':{const reason=drink(unit()?.id,k);if(reason)notice(reason);break}
 case 'guard':act('guard');break
 case 'unit':act(allies().find(o=>o.id===k));break
 case 'victory':leaveBattle();break
 case 'turn':endTurn();break
 case 'combatLog':return popup('Ход боя · '+S.battle.turn,'<p>'+esc(objective().goal)+'</p>'+S.battle.log.map(t=>'<p>'+esc(t)+'</p>').join('')||'Бой начинается.')
 case 'retry':startBattle(S.battle.id);break
 default:return
 }
 redraw(true)
}
let drag=null,moved=false
function free(){return S&&!S.talk&&!panel&&['world','battle'].includes(S.phase)}
document.addEventListener('pointerdown',e=>{
 moved=false
 if(Desk.begin(e)){Tooltip.hide();return}
 const h=e.target.closest('#handle')
 if(h&&!e.target.closest('button')){
  const win=h.parentElement,b=win.getBoundingClientRect()
  drag={win,x:e.clientX,y:e.clientY,a:b.left,b:b.top};return
 }
 if(free()&&e.target.closest('#world'))drag={x:e.clientX,y:e.clientY,a:focus[0],b:focus[1]}
})
document.addEventListener('pointermove',e=>{
 if(Desk.move(e))return
 if(drag){
  const {win,x,y,a,b}=drag,dx=e.clientX-x,dy=e.clientY-y
  if(Math.abs(dx)+Math.abs(dy)<5&&!moved)return
  moved=true
  if(win){win.style.position='fixed';win.style.left=Math.max(0,Math.min(innerWidth-win.offsetWidth,a+dx))+'px';win.style.top=Math.max(0,Math.min(innerHeight-win.offsetHeight,b+dy))+'px'}
  else{focus=[a-dx/camera.k,b-dy/camera.k];frameCamera()}
  $('tip').textContent='';return
 }
 Tooltip.move(e)
})
for(const event of ['pointerup','pointercancel','blur'])window.addEventListener(event,e=>{drag=null;Desk.finish(e)})
document.addEventListener('click',e=>{
 if(moved){moved=false;if(e.detail)return}
 const b=e.target.closest('button[data-a]')
 if(b&&!b.disabled){stop();handler(b.dataset.a);return}
 if(e.target.classList.contains('shade')||e.target.classList.contains('rpg-layer'))return closePanel()
 if(!free()||!e.target.closest('#world'))return
 let [x,y]=tileAt(e.clientX,e.clientY)
 if(S.battle){
  const id=e.target.closest('[data-unit]')?.dataset.unit
  const unitAt=S.battle.units.find(o=>o.hp&&(id?o.id===id:o.x===x&&o.y===y))
  if(unitAt||Iso.inside(currentMap(),x,y)){act(unitAt||{x,y});redraw()}
  return
 }
 const target=e.target.closest('[data-target]')?.dataset.target
 if(target)return go(target)
 if(Iso.inside(currentMap(),x,y))walk({x,y})
})
$('world').addEventListener('wheel',e=>{if(free()){e.preventDefault();zoom(-Math.sign(e.deltaY))}},{passive:false})
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return
 if(e.code==='Escape'){
  if(panel)return closePanel()
  if(S?.battle?.action){S.battle.action='';return redraw()}
  if(study)return popup('Прервать участие?','Временные ответы и прогресс будут удалены.',btn('abort','Прервать')+btn('close','Остаться'))
  if(armed){armed='';hud();return}
  if(S){stop();pause()}return
 }
 if(S&&!S.talk&&(!panel||Desk.open.size)&&!e.repeat&&['battle','world'].includes(S.phase)&&['KeyB','KeyI'].includes(e.code)){
  e.preventDefault();stop();$('tip').textContent='';Desk.toggle(e.code==='KeyB'?'profile':'bag');return
 }
 if(!S||panel||e.repeat||!['battle','world'].includes(S.phase))return
 if(e.code==='PageUp'||e.code==='PageDown'){
  e.preventDefault();zoom(e.code==='PageUp'?1:-1);return
 }
 if(S.talk){
  if(!S.talk.history&&S.talk.textPage<passages(S.talk).length-1&&['Digit1','Digit2','Enter','Space'].includes(e.code)){e.preventDefault();flipText('passage',1);return}
  if(/^Digit[12]$/.test(e.code))handler('pick:'+((S.talk.page||0)*2+Number(e.code.at(-1))-1))
  if(['ArrowRight','ArrowLeft'].includes(e.code))flipText(e.shiftKey?'passage':'choices',e.code==='ArrowRight'?1:-1)
  return
 }
 if(!free())return
 if(e.code==='Tab'){e.preventDefault();document.body.classList.toggle('labels');return}
 const key={KeyJ:'journal',KeyE:S.battle?'combatLog':'targets'}[e.code]
 if(key){stop();handler(key);return}
 const d=['KeyD','KeyS','KeyA','KeyW'].indexOf(e.code)
 if(d>=0&&!S.battle){
  const x=S.player.x+Iso.steps[d][0],y=S.player.y+Iso.steps[d][1]
  if(Iso.inside(currentMap(),x,y)&&!currentMap().objects.some(o=>visible(o)&&o.solid&&Iso.occupied(o,x,y)))walk({x,y})
 }
})
document.addEventListener('input',e=>{if(e.target.id==='sound'){volume=+e.target.value/100;S.volume=volume;music(sound.dataset.wanted||'room');Store.write()}})
document.addEventListener('change',async e=>{
 if(e.target.id!=='import'||study)return
 const f=e.target.files[0];if(!f)return
 try{
  if(f.size>2000000)throw Error()
  const raw=await f.text(),v=JSON.parse(raw),s=v.state
  if(study||!validSave(v))throw Error()
  closePanel();Store.restore(v)
 }catch{notice('Этот файл нельзя открыть как сохранение версии 3.')}
})
window.addEventListener('resize',()=>{if(S){frameCamera(true);Desk.layout()}})
bus.addEventListener('restore',()=>{motion++;closePanel();redraw(true)})
bus.addEventListener('heal',()=>requestAnimationFrame(()=>effect('healing-circle',{x:2,y:2})))
bus.addEventListener('fade',()=>requestAnimationFrame(()=>$('world').animate([{opacity:0},{opacity:1}],1300)))
