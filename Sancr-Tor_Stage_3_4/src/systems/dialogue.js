function reason(o){
 const f=S.flags,k=o.id
 const lock={
  heardDeath:!S.seen['92']&&'Обсудите подготовку паладинов',
  heardDelain:!S.seen['94']&&'Расспросите о покровителе',
  heardAncestors:!S.seen['123']&&'Бронн ещё не рассказывал об угрозе',
  afterBeer:!f.beerTurnedIn&&'Сначала помогите хирду',pyro:!f.pyrokarSpoken&&'Вы ещё не говорили с Пирокаром',bronn:!f.bronnBranch&&'Сначала примиритесь с Бронном',ready:f.beerTurnedIn?'Уже передано':!(f.beerRaidComplete||f.beerHerrickComplete)&&'Нужны припасы',alone:f.katarinaJoined&&'Уже в отряде',market_info:!f.marketInfo&&'Изучите торговые ряды',katarina_joined:!f.katarinaJoined&&'Пригласите Катарину',kegs_swapped:!f.kegsSwapped&&'Нужна подмена',ancestor_reputation_high:'Недостаточно репутации у Предков'}
 if(k.startsWith('patrol_')&&(!cargoReady()||f.patrolPassed))return 'Нет груза для перевозки'
 if(k==='patrol_fake'&&!has('decoy_keg',2))return 'Нужны подставные бочонки'
 if(['unlock_herrick_route','unlock_grudo_route','accept_raid','pay_hillmi'].includes(k)&&f.beerTurnedIn)return 'Припасы уже переданы'
 if(lock[o.condition])return lock[o.condition]
 if(k==='pay_hillmi'&&(f.letterPending||f.letterReceived))return 'Уже оплачено'
 if(k==='pay_hillmi'&&S.resources.gold<15||k==='patrol_bribe'&&S.resources.gold<20)return 'Не хватает золота'
 if(k.endsWith('_offering')&&(!has('bread')||!has(k==='ordinary_offering'?'alcohol_flask':'meat')))return 'Нужны припасы с кухни'
 if(k.startsWith('fix_')){
  if(f.beerRepaired||({fix_sediment:f.repairSediment,fix_sparkle:f.repairSparkle,fix_flavour:f.repairFlavour})[k])return 'Выполнено'
  if((k==='fix_all'||k==='fix_sediment')&&!f.coldCellarReady)return 'Подготовьте подвал'
  if((k==='fix_all'||k==='fix_sparkle')&&!f.repairSparkle&&!has('honey')&&!has('young_wort'))return 'Нужны мёд или сусло'
  if((k==='fix_all'||k==='fix_flavour')&&!f.repairFlavour&&(!has('fresh_hops')||!has('wormwood')&&!has('juniper')))return 'Нужны хмель и травы'
 }
 return ''
}
function present(key,speaker,rows,options,keep=false,prompt=''){
 if(!keep)S.log=[]
 const from=S.log.length
 S.log.push(...rows)
 S.talk={key,speaker,options,from,prompt,page:0,textPage:0,history:false}
}
function talk(key,keep=false){
 const n=D.scenario[key],opts=clone(n.options)
 for(const o of opts){
  o.why=reason(o);o.read=!!S.seen[o.id]&&o.optional
  if(o.id==='149'&&S.flags.pyrokarSpoken)o.check='Ложь'
  if(o.id==='147')o.check='Пирокар'
  if(o.id==='patrol_market')o.check='Полевые заметки'
  if(o.id==='patrol_sleep')o.check='Сон'
 }
 const prompt=({invite:S.flags.katarinaJoined?'Катарина в отряде':'Катарина · Вторая дверь налево',tanAgain:'О чём спросить Тана?',bronnAgain:'О чём спросить Бронна?'})[key]
 present(key,n.speaker,n.lines,opts,keep,prompt)
}
function narrate(id,text){present('note',id,[{speaker:'narrator',text}],[{label:'Вернуться',id:'close',to:'!close'}])}
function pick(index){
 const t=S.talk,o=t?.options[index]
 if(!o||o.why||D.scenario[t.key]&&reason(o))return
 if(study)observe(t,o,index)
 if(D.scenario[t.key]){
  const source=D.scenario[t.key].options.find(x=>x.id===o.id)
  for(const f of source?.flags||[])S.story.flags[f]=true
  questStep('dia_npc_name',t.key,o.id)
 }
 if(o.optional)S.seen[o.id]=true
 if(o.id==='plans')S.flags.heardTardin=true
 if(o.id==='cache')S.flags.heardGrudo=true
 S.log.push({speaker:S.flags.prologue2Complete&&!S.flags.campaignStarted?'charles':S.activeCharacter,text:o.label,kind:'answer'});S.talk=null
 if(o.to.startsWith('!'))perform(o.to.slice(1),o)
 else{
  talk(o.to,true)
  if(['cheer','paladin','god','delain'].includes(o.to)||o.to.startsWith('revisit_')&&o.id!=='questions')S.talk.page=Math.floor((index+1)/2)
 }
}
function perform(a,o){
 const f=S.flags
 switch(a){
 case 'stones':emit('stones');return
 case 'close':case 'close_dialogue':return
 case 'heal':f.tutorialStarted=true;S.objective='Селестина · выберите «Исцеление», затем укажите Шарля.';return
 case 'table':S.objective='Заберите лечебное зелье с письменного стола.';return
 case 'restRoom':complete(1);S.activeCharacter='celestina';enter('celestina_room');S.objective='Прилягте на пару минут.';return
 case 'slept':complete(2);S.activeCharacter='charles';enter('charles_room');S.objective='Выйдите в коридор и спуститесь по лестнице в таверну.';return
 case 'apologized':f.bronnBranch=true;return meet('bronn')
 case 'katarina':case 'bronn':case 'pyrokar':return meet(a)
 case 'join':f.katarinaJoined=true;Party.sync();return note('Катарина в отряде.')
 case 'xand':meet('xand');f.oldMenStarted=true;S.quests.old_men={started:true};return note('Получено задание «Два принципиальных старика».')
 case 'acceptBeer':meet('tan');return beerQuest()
 case 'chapter':case 'charles':case 'episode':case 'next':case 'final':case 'return':return campaign(a,o)
 default:return beerAction(a)
 }
}
