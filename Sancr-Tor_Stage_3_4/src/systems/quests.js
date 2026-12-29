const has=(id,n=1)=>S.inventory[id]>=n
function give(id,n=1){Bags.change(id,n);if(n>0)questStep()}
function spend(n){if(S.resources.gold<n)throw Error('gold');S.inventory.gold=S.resources.gold-=n}
const note=(s)=>{S.addJournal(s);notice(s)}
function quests(){
 const f=S.flags,q=[]
 if(f.beerStarted){
  const beer=D.quests.beer_for_hird
  for(const [id,b] of Object.entries(beer.branches)){
   const a=S.quests.beer_for_hird[id]
   let step=id==='raid'?(!f.letterPending&&!f.letterReceived?0:!f.letterReceived?1:!f.kegsSwapped?2:3):(!f.kegsInspected?0:!f.ingredients?1:!f.coldCellarReady?2:3)
   q.push({id,title:beer.title+' · '+b.title,detail:a.complete?'Ветвь завершена':f.beerTurnedIn?'Снабжение завершено другим способом':!a.started?'Узнать у Тардина':id==='raid'&&!f.raidAccepted?'Расспросите Грудо в зале таверны':b.steps[step]+(step===1&&id==='raid'?' в Приюте':''),done:a.complete||f.beerTurnedIn})
  }
  if(f.beerRaidComplete||f.beerHerrickComplete)q.push({id:'supply',title:'Передать припасы Тану',detail:f.beerTurnedIn?'Хирд снабжён':'У прилавка Геррика',done:f.beerTurnedIn})
 }
 if(f.oldMenStarted)q.push({id:"old_men",title:D.quests.old_men.title,detail:D.quests.old_men.description+' '+(f.visitedMinzen?'Лавка найдена. Продолжение переговоров отсутствует в сценарии.':'Найдите Минзена на первом этаже.')})
 if(f.prologue2Complete){
  const left=companions.filter(x=>!met(x)).map(nameOf)
  q.unshift({id:'inn',title:'Собрать отряд в Приюте',done:!left.length,detail:left.length?'Поговорите с героями · '+left.join(', '):'Все пять встреч состоялись.'})
  if(!left.length)q.unshift({id:'depart',title:'Спуститься в катакомбы',done:f.campaignStarted,detail:f.campaignStarted?'Поход начался':S.mapId==='fork'?'Выберите путь':S.mapId==='hall_1f'?'Нажмите «В катакомбы» на нижней панели':'Вернитесь в зал таверны'})
 }
 for(const d of Object.values(D.quests)){
  const r=d.journalRule
  if(r?.episode){
   const rec=S.quests[d.id]
   if(!rec)continue
   const detail=[d.description,...r.steps.map((t,i)=>(rec.steps.includes(i)?'✓ ':'○ ')+t.text+(t.optional?' · дополнительно':''))]
   if(rec.result)detail.push(rec.result==='win'?'Завершено':'Провалено')
   q.push({id:d.id,title:(r.category==='main'?'Главное':'Дополнительно')+' · '+d.title,done:!!rec.result,detail:detail.join(' · ')})
   continue
  }
  if(!r||!branchTest(r.start,S.story.flags))continue
  const done=branchTest(r.finish,S.story.flags)&&r.steps.every(t=>t.optional||branchTest(t.when,S.story.flags))
  const steps=r.steps.map(t=>(branchTest(t.when,S.story.flags)?'✓ ':'○ ')+t.text+(t.optional?' · дополнительно':''))
  q.push({id:d.id,title:d.title,done,detail:[d.description,...steps,...(done?['Завершено']:[])].join(' · ')})
 }
 const links=D.episodes.episodes.find(e=>e.id===S.mapId)?.items
 if(links?.length)q.push({id:'@items',title:'Предметы эпизода',done:false,detail:links.map(k=>(has(k)?'✓ ':'○ ')+D.items.items.find(i=>i.id===k).name).join(' · ')})
 return q
}
const companions=['katarina','tan','bronn','pyrokar','xand']
function meet(id){
 S.flags['talked'+id[0].toUpperCase()+id.slice(1)]=true
 if(id==='pyrokar')S.flags.pyrokarSpoken=true
 const left=companions.filter(x=>!met(x))
 if(!left.length&&!S.flags.prologue3Complete){complete(3);S.flags.chapter1Unlocked=true;note('Отряд в сборе. В таверне открыт путь в катакомбы.')}
 if(!left.length&&(!S.tracked||S.tracked==='inn'))S.tracked='depart'
 S.objective=left.length?'Познакомьтесь с отрядом · '+left.map(i=>nameOf(i).split(' ')[0]).join(', '):'Пять встреч завершены. В зале таверны нажмите «В катакомбы».'
}
const met=id=>S.flags['talked'+id[0].toUpperCase()+id.slice(1)]
function complete(n){S.flags['prologue'+n+'Complete']=true;S.done.push('prologue_'+n)}
function beerQuest(){
 S.flags.beerStarted=true;S.quests.beer_for_hird={raid:{},herrick:{}}
 note('Получено задание «Пиво для Хирда». Поговорите с Тардином.')
}
function branchDone(route){
 S.quests.beer_for_hird[route].complete=true
 S.flags[route==='raid'?'beerRaidComplete':'beerHerrickComplete']=true
 note(D.quests.beer_for_hird.branches[route].title+' · вернитесь к Тану.')
}
const cargoReady=()=>S.flags.kegsSwapped&&has('beer_keg',2)
function passed(){
 if(!cargoReady()||S.flags.patrolPassed)return false
 S.flags.patrolPassed=true;enter('hall_1f');branchDone('raid')
}
function repair(id){
 const f=S.flags
 if((id==='fix_sediment'||id==='fix_all')&&!f.repairSediment)f.repairSediment=true
 if((id==='fix_sparkle'||id==='fix_all')&&!f.repairSparkle){give(has('honey')?'honey':'young_wort',-1);f.repairSparkle=true}
 if((id==='fix_flavour'||id==='fix_all')&&!f.repairFlavour){give('fresh_hops',-1);give(has('wormwood')?'wormwood':'juniper',-1);f.repairFlavour=true}
 if(f.repairSediment&&f.repairSparkle&&f.repairFlavour){f.beerRepaired=true;branchDone('herrick')}else note('Геррик подготовил часть запасов.')
}
function beerAction(id){
 const f=S.flags,q=S.quests.beer_for_hird
 switch(id){
 case 'unlock_herrick_route':q.herrick.started=f.herrickRoute=true;return note('Поговорите с Герриком у стойки.')
 case 'unlock_grudo_route':q.raid.started=f.raidRoute=true;return note('Обратитесь к Грудо в зале таверны.')
 case 'grudo_doubt':return talk('grudoDoubt',true)
 case 'accept_raid':q.raid.started=f.raidRoute=f.raidAccepted=true;return note('Найдите Хиллми в лагере беженцев.')
 case 'ask_balin':return talk('balin')
 case 'pay_hillmi':spend(15);f.letterPending=true;return note('Хиллми пришлёт письмо. Вернитесь в Приют.')
 case 'ordinary_offering':case 'katarina_offering':
  give('bread',-1);give(id==='ordinary_offering'?'alcohol_flask':'meat',-1);f.ancestorOffering=true;if(id==='katarina_offering')conduct('katarina','offering',{tradition:true});f.katarinaBlessing=id==='katarina_offering';return note('Подношение оставлено у алтаря.')
 case 'patrol_bribe':if(f.katarinaJoined)conduct('katarina','patrol',{breach:true,gain:true});spend(20);return passed()
 case 'patrol_sleep':f.patrolAsleep=true;return passed()
 case 'patrol_fake':give('decoy_keg',-2);return passed()
 case 'patrol_market':return passed()
 case 'patrol_fight':return startBattle('patrol_road_battle')
 case 'fix_all':case 'fix_sparkle':case 'fix_sediment':case 'fix_flavour':return repair(id)
 case 'supply':
  if(f.beerTurnedIn||!(f.beerRaidComplete||f.beerHerrickComplete))return
  if(f.beerRaidComplete&&has('beer_keg',2))give('beer_keg',-2)
  f.beerTurnedIn=q.turnedIn=true;f.feast=S.resources.ancestorReputation>10
  return narrate('tan',f.feast?'Тан поднимает кружку. За ним поднимается вся двадцатка. «За сержанта, что понимает в пиве больше, чем в уставе».':'Тан оглядывает бочонки и кивает. Этого хватит, чтобы двадцатка встретила поход вместе. Он поднимает кружку за сержанта Норд-Альт.')
 default:throw Error('Unknown action '+id)
 }
}
function beerHint(){
 const f=S.flags
 if(!f.beerStarted||f.beerTurnedIn)return ''
 if(f.beerRaidComplete||f.beerHerrickComplete)return 'Передайте припасы Тану в зале таверны.'
 if(f.letterPending)return 'Вернитесь в Приют за письмом.'
 if(f.kegsSwapped)return 'Выведите телегу на горную дорогу.'
 if(f.letterReceived)return 'Расщелина в лагере ведёт к схрону.'
 if(f.raidAccepted)return 'Найдите Хиллми в лагере беженцев.'
 if(f.raidRoute&&!f.raidAccepted)return 'Обратитесь к Грудо в таверне.'
 if(f.herrickRoute)return !f.kegsInspected?'Обратитесь к Геррику за стойкой.':!f.ingredients?'Возьмите припасы на кухне.':!f.coldCellarReady?'Подготовьте холодный подвал.':'Вернитесь к Геррику.'
 return 'Поговорите с Тардином в зале таверны.'
}

function questStep(kind='',ref='',answer=''){
 if(!S?.quests||!S.story)return
 for(const d of Object.values(D.quests)){
  const r=d.journalRule
  if(!r?.episode)continue
  let rec=S.quests[d.id]
  if(!rec){
   if(r.episode!=='E0'&&S.mapId!==r.episode||!branchTest(r.start,S.story.flags))continue
   rec=S.quests[d.id]={steps:[],result:''}
  }
  if(rec.result)continue
  if(r.fail?.length&&branchTest(r.fail,S.story.flags)){rec.result='fail';continue}
  let open=true,spent=false
  for(const [i,t] of r.steps.entries()){
   if(rec.steps.includes(i))continue
   const a=t.event,instant=a&&a.kind!=='Have_an_objects'
   const matches=!a||(instant?!spent&&kind===a.kind&&ref===(a.dialog||a.map||a.target)&&(!a.option||answer===a.option):has(a.item))
   if(matches&&branchTest(t.when,S.story.flags)){rec.steps.push(i);if(instant)spent=true}
   else if(!t.optional){open=false;break}
  }
  if(open&&branchTest(r.finish,S.story.flags))rec.result='win'
 }
}
