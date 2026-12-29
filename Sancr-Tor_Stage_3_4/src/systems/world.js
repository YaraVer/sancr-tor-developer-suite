function interact(id){
 const f=S.flags,tr=D.transitions[S.mapId]?.[id]
 if(tr){
  if(tr.closed)return notice('Дверь закрыта.')
  if(tr.map==='patrol_road'&&!cargoReady())return notice('Сначала замените два бочонка.')
  if(!tr.map)return notice('Дверь заперта.')
  if(tr.require&&!f[tr.require])return notice(({room_door:'Сначала помогите Шарлю.',stairs_down:'Селестине нужен отдых.',mountain_gate:'Нужно письмо Хиллми.',road_exit:'Сначала подмените бочонки.'})[id])
  if(!f.prologue2Complete&&S.mapId==='celestina_room')return notice('Сначала прилягте на кровать.')
  if(tr.map==='patrol_road'&&f.patrolPassed)return notice('Телега уже доставлена.')
  if(tr.lock){
   const l=tr.lock,k=l.stateId||'unlocked'
   if(!l.keep||!f[k]){
    if(!has(l.item))return notice(l.stateId?l.text:'Попросите ключ у Геррика.')
    if(l.consume)give(l.item,-1)
    if(l.keep)f[k]=true
   }
  }
  if(tr.setFlag)f[tr.setFlag]=true
  enter(tr.map,tr.spawn)
  if(tr.map==='hall_1f'){
   if(!met('katarina'))return talk('katarina')
   if(f.letterPending){f.letterPending=false;f.letterReceived=true;give('contact_letter');note('Получено письмо Хиллми. Теперь доступна расщелина в лагере.')}
  }
  if(tr.map==='patrol_road')return cargoReady()&&!f.patrolPassed?talk('patrol'):notice('Телега недоступна.')
  return
 }
 if(S.mapId==='fork')return campaign(id==='charles'?'charles':'chapter')
 if(id==='advance')return showEpisode()
 if(id==='bed_charles'){
  if(armed==='heal'&&!f.charlesSpellHealed){armed='';f.charlesSpellHealed=true;S.characters.charles.status='Раны затягиваются';talk('healed');emit('heal');return}
  if(armed==='potion'&&has('healing_potion')&&f.charlesSpellHealed){
   armed='';give('healing_potion',-1);f.charlesRecovered=true;questStep('Use_an_object_on','bed_charles')
   Object.assign(S.characters.charles,{canMove:true,status:'Восстановлен магией и зельем',healthLabel:'Может двигаться'})
   S.activeCharacter='charles';S.objective='Спустя несколько минут…';talk('recover');emit('fade');return
  }
  return notice(S.objective)
 }
 if(id==='table_potion'){
  if(!f.charlesSpellHealed||f.potionTaken)return notice(S.objective)
  give('healing_potion');f.potionTaken=true;S.objective='Выберите зелье и укажите Шарля.';return note('Получено лечебное зелье.')
 }
 if(id==='rest'){if(!f.prologue2Complete)talk('sleep');else notice('Селестина спит.');return}
 if(companions.includes(id)){
  if(id==='katarina')return talk(met(id)?'invite':id)
  if(met(id)){
   if(id==='tan')return talk('tanAgain')
   if(id==='bronn')return talk('bronnAgain')
   return narrate(id,D.bios[id])
  }
  return talk(id)
 }
 if(id==='minzen'){f.visitedMinzen=true;return narrate(id,'Минзен торгует зельями на первом этаже.')}
 if(id==='chest')return Bags.chest()?inventory('charles'):notice('Шарлю пока не до сборов.')
 if(id==='hearth')return notice('Очаг Последнего Приюта')
 if(id==='shelf_ingredients'){
  if(f.ingredients)return notice('Припасы уже взяты.')
  for(const k of ['honey','young_wort','fresh_hops','wormwood','juniper','bread','meat','alcohol_flask'])give(k)
  f.ingredients=true;return note('В сумке теперь есть припасы для пива и подношения.')
 }
 if(id==='cold_cellar'){f.coldCellarReady=true;return note('Подвал подготовлен. Вернитесь к Геррику.')}
 if(id==='market_crates'){if(!f.marketInfo)give('field_notes');f.marketInfo=true;return note('Полевые заметки · книги заказов и разносчики.')}
 if(id==='barrels_hidden'){if(!f.letterReceived||!f.raidAccepted||f.beerTurnedIn)return notice('Проверьте задание у Тана.');if(f.kegsSwapped)return notice('Бочонки уже заменены.');f.kegsSwapped=true;questStep('Put_an_object','barrels_hidden');give('beer_keg',2);give('decoy_keg',2);return note('Два бочонка заменены. Выведите телегу на дорогу.')}
 if(['wagon','patrol_guard'].includes(id))return cargoReady()&&!f.patrolPassed?talk('patrol'):notice('Телега недоступна.')
 if(id==='ancestor_altar'||id==='grudo'&&S.mapId==='hideout')return f.ancestorOffering?notice('Подношение уже сделано.'):talk('hideout_grudo')
 if(id==='dvalin')return talk('askBrothers')
 if(id==='balin')return talk('balin')
 if(!f.beerStarted)return notice('Сначала поговорите с Таном.')
 if(id==='tardin')return talk('tardin')
 if(id==='grudo')return f.raidRoute?talk('grudo'):notice('Сначала спросите Тардина о рейде.')
 if(id==='hillmi')return f.raidAccepted?talk('hillmi'):notice('Обсудите схрон с Грудо.')
 if(['herrick','counter'].includes(id)){
  if(!f.herrickRoute)return notice('Расспросите Тардина о запасах.')
  if(!f.kegsInspected){f.kegsInspected=true;give('Key002-Pdvl');note('Геррик передал ключ от подвала.')}
  return talk('herrick')
 }
}
