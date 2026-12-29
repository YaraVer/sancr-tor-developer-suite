// --- переходы между локациями ---
let tr=null,pickSpawn=null;
const links=()=>game.trans[game.id]||{};
function marks(){g.lineWidth=2/zoom;const L=links();for(const o of layers[0]?.items||[]){if(o.loot&&o.action=='loot'){const q=box(o);g.strokeStyle='#ffa033';g.strokeRect(q.a-q.w/2,q.b-q.h,q.w,q.h)}const t=L[o.id];if(!t)continue;const b=box(o);outline(g,Math.round(o.x),Math.round(o.y),'#4da3ff','#4da3ff55');g.setLineDash(t.action?[6,4]:[]);g.strokeStyle='#4da3ff';g.strokeRect(b.a-b.w/2,b.b-b.h,b.w,b.h);g.setLineDash([])}
 for(const m of Object.values(game.trans))for(const t of Object.values(m))if(t.map==game.id&&t.spawn){const[a,b]=pos(t.spawn.x,t.spawn.y),c=b+num('th')/2;g.fillStyle='#4da3ff';g.beginPath();g.moveTo(a,c-6);g.lineTo(a+10,c);g.lineTo(a,c+6);g.lineTo(a-10,c);g.fill()}g.lineWidth=1/zoom}
function rename(o,id){const old=o.id;if(id==old)return true;if(!/^[\w-]+$/.test(id)){say('ID: только латиница, цифры, _ и -');return false}
 if(layers.some(l=>l.items?.some(x=>x!=o&&x.id==id))){say('Такой ID в этой локации уже есть');return false}
 const I=game?.inter[game.id],story=I?.[old]&&I[old].action!='transition';if(story&&!confirm('С ID «'+old+'» связано действие или сюжет игры. После переименования связь пропадёт. Переименовать?'))return false;
 snap();o.id=id;if(I?.[old]&&!story){I[id]=I[old];delete I[old]}const L=game&&game.trans[game.id];if(L?.[old]){L[id]=L[old];delete L[old]}return true}
const doors=id=>(game.maps[id]?.props||[]).map(p=>p.id);
function fillBack(){$('tback').replaceChildren(new Option('не создавать',''),...doors($('tmap').value).map(i=>new Option(i,i)))}
let kind='',loot=[];
const storyAct=o=>{const a=game?.inter[game.id]?.[o.id]?.action||o.action;return a&&a!='transition'&&a!='loot'?a:''};
function show(k){kind=k;$('ftr').hidden=k!='tr';$('floot').hidden=k!='loot';$('tplus').hidden=!!k||!game||!!storyAct(tr.o);$('tkinds').hidden=true;if(k=='loot'&&!loot.length){loot.push({id:'',n:1});lootRows()}}
function lootRows(){$('lrows').replaceChildren(...loot.map((r,n)=>{const d=document.createElement('label'),sl=document.createElement('select'),q=document.createElement('input'),x=document.createElement('button');
 sl.replaceChildren(new Option('— выберите предмет —',''),...game.items.items.map(i=>new Option((i.icon||'')+' '+i.name,i.id)));sl.value=r.id;sl.onchange=()=>r.id=sl.value;q.type='number';q.min=1;q.value=r.n;q.style.width='64px';q.onchange=()=>r.n=Math.max(1,Math.round(+q.value)||1);x.textContent='×';x.onclick=()=>{loot.splice(n,1);lootRows()};d.append(sl,q,x);return d}))}
function openProps(o){tr={o};$('tid').value=o.id;$('tname').value=o.name;const act=game?storyAct(o):'';$('tlock').textContent=act?'У объекта уже есть сюжетное действие «'+act+'», заменить его нельзя.':'';
 let k='';loot=[];if(game){commit();const t=links()[o.id]||{},a=game.inter[game.id]?.[o.id]?.action||o.action;if(!act)k=a=='transition'?'tr':a=='loot'?'loot':'';
  $('tmap').replaceChildren(...Object.entries(game.maps).filter(([i])=>i!=game.id).map(([i,m])=>new Option((m.name||i)+' ('+i+')',i)));if(t.map)$('tmap').value=t.map;
  $('tsx').value=t.spawn?.x??1;$('tsy').value=t.spawn?.y??1;$('tclosed').checked=!!t.action;fillBack();tr.from=game.id;const k_=t.lock||{};$('tlock_on').checked=!!t.lock;$('tkey').replaceChildren(new Option('— выберите —',''),...game.items.items.filter(i=>i.id!='healing_potion'&&i.id!='gold'&&!i.text).map(i=>new Option((i.icon||'')+' '+i.name,i.id)));$('tkey').value=k_.item||'';$('tuse').checked=!!k_.consume;$('tkeep').checked=k_.keep??true;$('tltext').value=k_.text||'Заперто.';showLock();
  const L=o.loot||{};loot=(L.items||[]).map(r=>({...r}));$('lgold').value=L.gold||0;$('lonce').checked=L.once??true;$('lempty').value=L.empty||'Здесь больше ничего нет.';lootRows()}
 show(k);$('tdlg').showModal()}
$('tmap').onchange=fillBack;$('tx').onclick=()=>$('tdlg').close();$('tadd').onclick=()=>$('tkinds').hidden=false;
$('ktr').onclick=()=>show('tr');$('kloot').onclick=()=>show('loot');$('rtr').onclick=$('rloot').onclick=()=>show('');
$('irow').onclick=()=>{if(game.items.items.length){loot.push({id:'',n:1});lootRows()}};
$('inew').onclick=()=>openItem(id=>{const empty=loot.find(r=>!r.id);if(empty)empty.id=id;else loot.push({id,n:1});lootRows()});
const showLock=()=>$('tlockbox').hidden=!$('tlock_on').checked;$('tlock_on').onchange=showLock;
$('tpick').onclick=()=>{$('tdlg').close();commit();pickSpawn=$('tmap').value;$('loc').value=pickSpawn;openLoc(pickSpawn);say('Щёлкните по клетке появления героя (Esc — отмена)')};
function back(){commit();$('loc').value=tr.from;openLoc(tr.from);sel=layers[0].items.find(o=>o.id==tr.o.id)||null;tr.o=sel;pickSpawn=null;props();draw();say('')}
function donePick(x,y){back();$('tsx').value=x;$('tsy').value=y;$('tdlg').showModal()}
addEventListener('keydown',e=>{if(e.key=='Escape'&&pickSpawn){back();$('tdlg').showModal()}});
$('tok').onclick=()=>{const o=tr.o;if(!rename(o,$('tid').value.trim())){alert($('msg').textContent||'ID не изменён');return}
 snap();o.name=$('tname').value;if(!game||storyAct(o)){$('tdlg').close();draw();return}
 const I=game.inter[game.id]?.[o.id];if(I?.action=='transition'&&kind!='tr')delete game.inter[game.id][o.id];
 if(kind!='tr')delete links()[o.id];if(kind!='loot')o.loot=undefined;o.action={tr:'transition',loot:'loot'}[kind]||'';if(kind)delete o.src.decor;
 if(kind=='loot')o.loot={items:loot.filter(r=>r.id),gold:Math.max(0,+$('lgold').value||0),once:$('lonce').checked,empty:$('lempty').value};
 if(kind=='tr'){const to=$('tmap').value,closed=$('tclosed').checked;(game.trans[game.id]||={})[o.id]=closed?{action:'room_unavailable'}:{map:to,spawn:{x:+$('tsx').value,y:+$('tsy').value},label:o.name};if(!closed&&$('tlock_on').checked)game.trans[game.id][o.id].lock={item:$('tkey').value,consume:$('tuse').checked,keep:$('tkeep').checked,text:$('tltext').value};
  let door=$('tback').value;const was=game.trans[to]?.[door];if(was&&was.map!=game.id&&!confirm('Дверь «'+door+'» уже настроена. Заменить на обратный переход?'))door='';
  if(door&&!closed){const m=game.maps[to],p=m.props.find(p=>p.id==door),M=game.maps[game.id],free_=(x,y)=>x>=0&&y>=0&&x<M.width&&y<M.height&&!holes[x+','+y],X=Math.round(o.x),Y=Math.round(o.y),near=[[X,Y+1],[X+1,Y],[X-1,Y],[X,Y-1],[X+1,Y+1]].find(c=>free_(...c))||[X,Y];
   (game.trans[to]||={})[door]={map:game.id,spawn:{x:near[0],y:near[1]}};p.action='transition';delete p.decor}}
 $('tdlg').close();props();draw();say('Свойства записаны. Сохраните игру')};
$('tgo').onclick=()=>{const to=$('tmap').value;$('tdlg').close();commit();$('loc').value=to;openLoc(to)};
function problems(){const out=[],ins=new Set();for(const[from,L]of Object.entries(game.trans))for(const[id,t]of Object.entries(L)){if(!t.map)continue;if(t.lock&&!t.lock.item)out.push(from+'/'+id+': дверь заперта, но предмет не выбран');const m=game.maps[t.map];if(!m){out.push(from+'/'+id+': локации «'+t.map+'» нет');continue}ins.add(t.map);
  const{x,y}=t.spawn||{};if(!(x>=0&&y>=0&&x<m.width&&y<m.height)||(m.blocked||[]).some(c=>c[0]==x&&c[1]==y))out.push(from+'/'+id+': появление вне комнаты или на заблокированной клетке')}
 for(const id of game.fresh)if(!ins.has(id))out.push('В локацию «'+id+'» нет ни одного входа');return out}
