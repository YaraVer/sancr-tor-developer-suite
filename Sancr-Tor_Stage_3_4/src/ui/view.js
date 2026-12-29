const portrait=id=>img(D.characters[id]?.portrait||'portraits/'+id+'.png')
const face=(id,cls='')=>`<img class="face ${cls}" src="${portrait(id)}" alt="${esc(nameOf(id))}">`
const line='<div class="rule">✦</div>'
const glossary={'Санкр-Тор':'Крепость перед Талькр-Тиром. Под ней лежат древние катакомбы.','Последний Приют':'Дом Геррика и перевалочный пункт Сопротивления.','Норд-Альт':'Легион, объединивший остатки армейских частей, авантюристов и подкрепления.','Мелиокс':'Покровитель паладинов Селестины и Катарины.','Зерекс':'Некромант, которого преследует отряд Селестины.','Горм':'Горм, сын Дори.','Ларс':'Разведчик отряда.','хирд':'Отряд дварфов под командованием Тана.'}
for(const [id,c] of Object.entries(D.characters))glossary[id==='tan'?'Тан':c.name.split(' ')[0]]=c.role
const terms=new RegExp('(?<![а-яё])('+Object.keys(glossary).filter(Boolean).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')[а-яё]*(?![а-яё])','giu')
function rich(s,plainTerms=[],offset=0){
 let out='',from=0
 for(const m of s.matchAll(terms)){
  const [word,key]=m,i=m.index,plain=plainTerms.some(v=>v.at===i+offset&&v.word===word)
  out+=esc(s.slice(from,i))+(plain?esc(word):'<u data-tip="'+esc(glossary[Object.keys(glossary).find(k=>k.toLowerCase()===key.toLowerCase())])+'">'+esc(word)+'</u>')
  from=i+word.length
 }
 return out+esc(s.slice(from))
}
function menu(){
 motion++;study=null;S=null;panel=armed='';ground.innerHTML='';$('hud').innerHTML=$('story').innerHTML=$('modal').innerHTML=$('toast').textContent=''
 music('title')
 $('curtain').innerHTML=`<div class="cover"><div class="title"><div class="sigil">✧</div><div class="over">К Р И П Т Ы</div><h1>Санкр-Тор</h1>${line}<nav>${Store.read()?btn('load:auto','Продолжить'):''}${btn('play','Новая игра')}${btn('slots','Загрузить игру')}${btn('help','Управление')}${btn('volume',volume?'Музыка · вкл':'Музыка · выкл')}</nav><div class="study">${btn('consent','Участие в исследовании')}<small>Тестовый режим · 18+</small></div></div></div>`
}
function page(title,body,buttons='',top='Последний Приют'){
 $('curtain').innerHTML=`<div class="veil"><article class="frame page"><div class="over">${top}</div><h2>${esc(title)}</h2>${line}<div class="copy">${body}</div><footer>${buttons}</footer></article></div>`
}
function introductory(){page('Мир, каким его знали',D.intro.opening.map((t,i)=>'<p>'+authorField('/intro/opening/'+i,rich(t))+'</p>').join(''),btn('awaken','Открыть глаза　›')+(study?btn('abort','Прервать'):btn('menu','В меню')),'Пролог　·　Последний Приют')}
const canDepart=()=>S.mapId==='hall_1f'&&S.flags.prologue3Complete&&companions.every(met)&&!S.talk
function tracker(){
 const q=quests().find(q=>q.id===S.tracked)
 if(!q||S.talk||S.battle)return ''
 return '<button class="tracker" data-a="journal"><b>'+(q.done?'✓ ':'◇ ')+authorQuest(q,esc(q.title))+'</b><br>'+authorQuest(q,esc(q.detail))+'</button>'
}
function hud(){
 const m=currentMap(),f=S.flags
 let actions=''
 if(!S.talk&&!S.battle){actions+=quickSlots()
  if(S.mapId==='charles_room'&&!f.charlesRecovered)actions+=btn('arm:'+(f.potionTaken?'potion':'heal'),f.potionTaken?'Применить зелье':f.charlesSpellHealed?'Взять зелье':'✧ Исцеление','','primary')
  if(canDepart())actions+=btn('depart','В катакомбы　›','','primary')
  if(S.mapId==='fork')actions+=btn('branch','Выбрать путь')
  if(S.currentEpisode)actions+=btn('go:advance','Дальше　›','','primary')
  actions+=btn('targets','Рядом　E')
 }
 const ids=S.battle?S.battle.units.filter(o=>!o.enemy).map(o=>o.id):S.party
 $('hud').innerHTML=tracker()+`<div class="topbar"><div class="place"><small>${S.currentEpisode?'Глава I　·　'+S.currentEpisode:S.mapId==='fork'?'Глава I':'Пролог'}</small><h3>${authorField('/maps/'+S.mapId+'/title',esc(m.title))}</h3></div><div class="objective">${esc(S.battle?battlePrompt():armed?'Укажите Шарля на кровати':S.objective)}</div><nav>${btn('zoom:-1','−')}${btn('center','◎')}${btn('zoom:1','+')}${btn('pause','Меню')}${study?btn('abort','Прервать'):''}</nav></div>
 ${S.talk?'':`<div class="bar"><div class="party">${ids.map(id=>btn('bio:'+id,face(id)+'<small>'+esc(nameOf(id).split(' ')[0])+'</small>','',id===(S.battle?.selected||S.activeCharacter)?'active':'')).join('')}</div>${hotActions()}<nav>${S.battle?combatBar():actions}</nav><nav>${btn('inventory','Сумка　I')}${btn('journal','Журнал　J')}${study?'':btn('slots','Запись')}</nav></div>`}`
}
function redraw(reset=false){
 if(!S)return;Party.sync();Bags.init()
 $('tip').textContent='';$('curtain').innerHTML=''
 music(S.battle?'battle':S.phase==='ending'?'end':({hall:'hall',winter:'winter',crypt:'crypt'})[currentMap().style]||'room')
 drawMap(reset);hud();showTalk()
 if(S.phase==='intro')introductory()
 if(S.phase==='ending')endingScreen()
 if(S.phase==='defeat')defeatScreen()
 Store.write()
}
function closePanel(){Desk.reset();panel='';$('modal').innerHTML='';$('tip').textContent=''}
function popup(title,body,buttons='',type=''){
 panel=type||title
 $('modal').innerHTML=`<div class="shade"><article class="frame window ${type}"><header id="handle"><h2>${esc(title)}</h2>${btn('close','×')}</header><div class="copy">${body}</div>${buttons?'<footer>'+buttons+'</footer>':''}</article></div>`
}
function targets(){
 const opts=currentMap().objects.filter(o=>o.id&&visible(o)&&!(o.id==='table_potion'&&S.flags.potionTaken||o.id==='bed_charles'&&S.flags.charlesRecovered))
 opts.sort((a,b)=>Iso.distance(a,S.player)-Iso.distance(b,S.player))
 popup('В этой локации','<div class="list">'+(canDepart()?btn('depart','В катакомбы','','primary'):'')+opts.map(o=>btn('go:'+o.id,esc(o.id==='rest'&&S.flags.prologue2Complete?'Селестина спит':o.label),o.id==='road_exit'&&(!cargoReady()||S.flags.patrolPassed)?'Сначала замените бочонки':'')).join('')+'</div>')
}
function journal(){
 popup('Журнал',`<h3>${esc(S.objective)}</h3><p>${esc(beerHint())}</p>${S.mode==='play'&&S.currentEpisode?'<p>Вера '+S.resources.faith+'　Сплочённость '+S.resources.unity+'　Мороз '+S.resources.frost+'</p>':''}${quests().map(q=>'<p class="task">'+btn('track:'+q.id,S.tracked===q.id?'Снять метку':'Следить')+'<strong>'+(q.done?'✓ ':'◇ ')+authorQuest(q,esc(q.title))+'</strong><br>'+authorQuest(q,esc(q.detail))+'</p>').join('')}${line}${S.done.map(id=>'<small>✓ '+esc(D.intro.scenes.find(e=>e.id===id)?.title||D.episodes.episodes.find(e=>e.id===id)?.title||id)+'</small><br>').join('')}${S.journal.map(j=>'<p>'+esc(j.text)+'</p>').join('')}`,'','journal')
}
function slots(){
 if(study)return
 popup('Сохранения',['auto',1,2,3].map(n=>{
 const v=Store.read(n)
 return '<p><strong>'+(n==='auto'?'Автосохранение':'Запись '+n)+'</strong><br>'+(v?esc(D.maps[v.state.mapId].title)+' · '+esc(v.date):'Свободно')+'</p>'+(v?btn('load:'+n,'Загрузить'):'')+(S&&n!=='auto'?btn('save:'+n,v?'Перезаписать':'Сохранить'):'')
 }).join(''),(S?btn('export','Скачать JSON'):'')+'<label class="file">Открыть JSON<input type="file" id="import" accept=".json"></label>','saves')
}
function help(){popup('Управление','<p>Щёлкните по полу, чтобы идти. Нажмите на предмет или героя, чтобы подойти и взаимодействовать. Клавиша E открывает список целей. Tab показывает подписи.</p><p>Колесо и PgUp / PgDn меняют масштаб. Перетаскивайте карту мышью. Кнопка ◎ возвращает камеру. W A S D перемещают героя вдоль осей пола.</p><p>B или портрет открывает карточку. Перетаскивайте её за заголовок. I открывает инвентарь, J — журнал. Перетащите заголовок на соседнее окно и отпустите для объединения. Повторное нажатие B или I закрывает одну панель. ПКМ снимает назначение навыка или заклинания. Цифры 1 и 2 выбирают ответ. Стрелки вправо и влево листают варианты, с Shift — страницы речи. Esc закрывает окно или открывает меню.</p><p>В бою выберите союзника, затем свободную клетку или соседнего врага. В начале раунда у бойца 2 ОД. Движение до трёх клеток и обычный удар стоят по 1 ОД. Нажмите B, выберите шестигранник, назначьте действие и закройте окно. Для применения нажмите значок внизу и выберите цель. «Огонь» Пирокара требует свободной линии до пяти клеток, 4 маны и 1 ОД. Клавиша E показывает цель боя и последние события. В галерее встаньте рядом с реагентами и нажмите «Обезвредить». ПКМ по бойцу открывает подробности. После действий отряда завершите раунд.</p>')}
