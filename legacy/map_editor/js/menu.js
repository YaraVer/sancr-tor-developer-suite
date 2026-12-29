// --- контекстное меню объекта ---
let target=null;const hideMenu=()=>$('ctx').hidden=true;
function menu(o,e){target=o;const m=$('ctx');m.hidden=false;m.style.left=Math.min(e.clientX,innerWidth-m.offsetWidth)+'px';m.style.top=Math.min(e.clientY,innerHeight-m.offsetHeight)+'px'}
addEventListener('pointerdown',e=>{if(!$('ctx').contains(e.target))hideMenu()},true);addEventListener('keydown',e=>{if(e.key=='Escape')hideMenu()});addEventListener('wheel',hideMenu,true);
$('cprop').onclick=()=>{hideMenu();openProps(target)};
$('cdel').onclick=()=>{hideMenu();snap();const l=layers[cur];l.items.splice(l.items.indexOf(target),1);sel=null;ui()};
// копия получает новый ID и не наследует переход
const movable=o=>o&&o.kind!='npc'&&o.kind!='start';
function clone(from,x,y){if(layers[cur].type!='obj')toLayer('obj');const l=layers[cur];if(!l.on){say('Слой скрыт');return}snap();
 const o=JSON.parse(JSON.stringify(from)),used=new Set(l.items.map(i=>i.id));o.x=x;o.y=y;
 if(o.id){const stem=o.id;let n=2;while(used.has(o.id))o.id=stem+'_'+n++}if(o.src){o.src.id=o.id;o.was={...o,src:0,was:0,id:''}}if(o.action=='transition')o.action='';l.items.push(o);sel=o;ui()}
$('cdup').onclick=()=>{hideMenu();clone(target,target.x+1<num('cols')?target.x+1:target.x-1,target.y)};
let clip=null;
addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||['INPUT','SELECT'].includes(e.target.tagName)||document.querySelector('dialog[open]'))return;
 if(e.code=='KeyC'&&movable(sel)){e.preventDefault();clip={o:JSON.stringify(sel),game};say('Объект скопирован')}
 else if(e.code=='KeyV'&&clip){e.preventDefault();if(clip.game!==game){say('Объект скопирован из другого файла, вставить нельзя');return}
  const c=JSON.parse(clip.o),[x,y]=hover&&inside(...hover)?hover:[c.x,c.y];if(!free(x,y)){say('Сюда вставить нельзя: клетка вырезана');return}clone(c,x,y)}});
