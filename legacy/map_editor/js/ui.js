// --- меню и размеры ---
function labels(on){const c=document.querySelector('[data-t=cut]'),r=document.querySelector('[data-t=restore]');
 c.textContent=on?'Заблокировать':'Вырез';r.textContent=on?'Разблокировать':'Вернуть';c.title=c.textContent+' — X';r.title=r.textContent+' — R'}
function lock(on){labels(on);if(!on)room=null;$('locbox').hidden=$('ladd').hidden=!on;$('gsave').disabled=$('gclose').disabled=!on;for(const i of['mode','ntw','nth','create'])$(i).disabled=on;
 $('add').hidden=$('addo').hidden=on}
const menus=document.querySelectorAll('header details');
addEventListener('pointerdown',e=>menus.forEach(d=>{if(!$('tour').contains(e.target)&&!d.contains(e.target))d.open=false}),true);
menus.forEach(d=>d.addEventListener('click',e=>{if(e.target.tagName=='BUTTON')d.open=false}));
$('open').addEventListener('change',()=>menus[0].open=false);
$('sizes').onclick=()=>{ids.slice(1).forEach(i=>$('n'+i).value=$(i).value);$('dlg').showModal()};$('dx').onclick=()=>$('dlg').close();
const draft=i=>Math.min(i=='cols'||i=='rows'?200:512,Math.max(i=='cols'||i=='rows'?1:8,Math.round(+$('n'+i).value)||+$(i).value));
function setSizes(){ids.slice(1).forEach(i=>$(i).value=draft(i))}
$('apply').onclick=()=>{const C=draft('cols'),R=draft('rows'),out=(x,y)=>x>=C||y>=R,keys=o=>Object.keys(o||{}).some(k=>out(...k.split(',').map(Number)));
 if((keys(holes)||layers.some(l=>keys(l.cells)||l.items?.some(o=>out(o.x,o.y))))&&!confirm(game?'Часть объектов или блокировок окажется за краем комнаты. Блокировки там будут удалены. Продолжить?':'Часть рисунка окажется за краем и будет скрыта. Продолжить?'))return;
 snap();setSizes();if(game){commit();const m=game.maps[game.id];m.width=C;m.height=R;m.blocked=m.blocked.filter(([x,y])=>!out(x,y));openLoc(game.id);dirty=true}$('dlg').close();draw()};
$('create').onclick=()=>{room=null;labels(false);if(dirty&&!confirm('Есть несохранённые изменения. Создать новую карту?'))return;setSizes();layers=blank();holes={};reset();$('name').value='новая';$('open').value='';$('dlg').close();ui()};
$('gclose').onclick=()=>{if(dirty&&!confirm('Есть несохранённые изменения. Закрыть игру?'))return;leaveGame();$('cols').value=$('rows').value=30;ui()};
