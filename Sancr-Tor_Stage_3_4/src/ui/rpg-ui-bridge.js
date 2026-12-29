// Templates contain static markup. Each renderer escapes its dynamic values.
const RPGUIBridge={
 render(name,values){
  return $('rpg-'+name).innerHTML.replace(/\{\{(\w+)\}\}/g,(_,k)=>values[k]??'')
 }
}
RPGUIBridge.route=function(a,k){
 switch(a){
  case 'pane':packPane=k;Desk.draw();break
  case 'rotateDoll':dollDir=(dollDir+Number(k)+4)%4;Desk.draw();break
  case 'split':case 'merge':{
   const why=Grid34.arrange(k,a==='split')
   if(why)notice(why)
   else {Store.write();Desk.draw()}
   break
  }
  case 'section':case 'pathMenu':case 'path':{
   const [id,value]=k.split('/')
   if(id!==profileId||!Bags.roster().includes(id))break
   focusSlot=-1
   if(a==='section'){disciplineRow=Number(value);choosingPath=!Paths34.current(id,disciplineRow)}
   if(a==='pathMenu')choosingPath=!choosingPath
   if(a==='path'&&Paths34.choose(id,value)){choosingPath=false;disciplineRow=D.disciplines[value].row;hud();Store.write()}
   Desk.draw();break
  }
  case 'raise':{const [id,j]=k.split('/');rotateRow(id,+j);break}
  case 'unslot':focusSlot=-1;Desk.draw();break
  case 'vow':{const [id,path]=k.split('/');if(invokeDeity(id,path)){Store.write();Desk.draw()}break}
  case 'forge':workItem(k);break
  case 'kit':issueKit();Store.write();inventory(profileId);break
  case 'meditate':case 'talent':if(!(a==='meditate'?meditate(k):talent(k)))notice('Нужны источник силы или свободный опыт школы.');Desk.draw();Store.write();break
  case 'invoke':invokeSlot(k);break
  case 'slot':case 'choose':case 'clear':dispatchAbility(a,k);break
  case 'dismiss':Desk.hide(k);break
  case 'dock':Desk.dock();break
  case 'filter':case 'pocket':filterBag(a,k);break
  case 'inventory':inventory(k||profileId);break
  case 'item':inventory(bagHero,k);break
  case 'bagHero':pocket=k;S.inventorySelection='';inventory(k);break
  case 'put':putItem(k);break
  case 'bio':biography(k);break
  default:return false
 }
 return true
}
function hotActions(){
 const id=S.battle?S.battle.selected:S.activeCharacter
 if(!id||!Bags.roster().includes(id))return ''
 return `<div class="rpg-hot" style="--sections:${rowsOf(id).length}">${rowsOf(id).map(j=>'<div data-section="'+j+'"><small>'+schoolTitle(id,j)+'</small>'+Array.from({length:5},(_,i)=>actionSlot(id,j*5+i,true)).join('')+'</div>').join('')}</div>`
}
// Real commands use the same dispatcher as the base HUD.
const gameActions={
 guard(id){
  if(!S.battle||S.battle.won||unit()?.id!==id||unit().spent)return notice('Прикрытие доступно бойцу с действием в бою.')
  handler('guard')
 },
 heal(){
  if(S.battle||S.mapId!=='charles_room'||S.flags.charlesSpellHealed||S.flags.charlesRecovered)return notice('Исцеление доступно в начале пролога у кровати Шарля.')
  handler('arm:heal')
 },
 fire(){if(prepareCommand('fire'))redraw()},
 heavy(){if(prepareCommand('heavy'))redraw()},
 dash(){if(prepareCommand('dash'))redraw()}
}
function invokeSlot(k){
 const [id,n]=k.split('/')
 if(!free()||!Bags.roster().includes(id))return
 const command=D.abilities[Loadout.get(id)[+n]]
 if(!command)return dispatchAbility('slot',k)
 if(S.battle&&unit()?.id!==id)return
 if(command.energy){if(prepareCommand(command.action))redraw();return}
 gameActions[command.action]?.(id)
}
