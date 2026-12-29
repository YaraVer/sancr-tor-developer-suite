// --- карточка предмета и библиотека items ---
let itemDone=null,bg='',snd='';
const own=()=>game.items.items.filter(i=>i.type=='loot'||i.type=='custom');
const csv=v=>v.split(',').map(x=>x.trim()).filter(Boolean);
const getFx=p=>({param:$(p+'param').value,long:!!$(p+'dur').value,dir:+$(p+'dir').value,value:Math.abs(+$(p+'val').value||0),sec:Math.max(1,+$(p+'sec').value||1)});
const setFx=(p,f={})=>{$(p+'param').value=f.param||'health';$(p+'dur').value=f.long?'1':'';$(p+'dir').value=f.dir||1;$(p+'val').value=f.value??10;$(p+'sec').value=f.sec||5};
function showKind(){const k=$('ikind').value;for(const n of['params','link','text'])$('k'+n).hidden=k!=n&&!(n=='text'&&k=='link');
 for(const p of['p','l'])$(p+'sec').parentElement.hidden=!$(p+'dur').value;$('lfx').hidden=!$('lfxon').checked}
function fillItem(){const it=own().find(i=>i.id==$('ipick').value)||{},l=it.link||{};$('iid').value=it.id||'';$('iid').disabled=!!it.id;$('iname').value=it.name||'';$('iicon').value=it.icon||'📦';$('ipre').value=it.prefix||'';$('idesc').value=it.description||'';$('itext').value=it.text||'';
 bg=it.textBg||'';snd=it.sound||'';$('ibg').value=$('isnd').value='';$('inobg').checked=$('inosnd').checked=false;$('iuse').checked=!!it.consume;$('ikind').value=it.kind||(it.text?'text':'');
 $('lneed').replaceChildren(new Option('— выберите —',''),...game.items.items.filter(i=>i.id!=it.id).map(i=>new Option(i.name,i.id)));$('lneed').value=l.need||'';$('lgive').value=(l.give||[]).join(', ');$('ldel').value=(l.remove||[]).join(', ');$('lfxon').checked=!!l.fx;setFx('l',l.fx);setFx('p',it.fx);showKind()}
function openItem(done){if(!game){say('Сначала откройте игру');return}itemDone=done;
 $('ipick').replaceChildren(new Option('— новый —',''),...own().sort((a,b)=>(a.prefix||'').localeCompare(b.prefix||'')).map(i=>new Option((i.prefix?i.prefix+' · ':'')+i.name,i.id)));fillItem();$('idlg').showModal()}
$('ipick').onchange=fillItem;$('ix').onclick=()=>$('idlg').close();$('bitems').onclick=()=>openItem(null);
for(const i of['ikind','pdur','ldur','lfxon'])$(i).onchange=showKind;
const readFile=(e,set)=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>set(r.result);r.readAsDataURL(f)};
$('ibg').onchange=e=>readFile(e,v=>bg=v);$('isnd').onchange=e=>readFile(e,v=>snd=v);
const folderOf=p=>(p||'').replace(/[^\p{L}\p{N}_-]/gu,'')||'other';
async function writeLib(it){const dir=folderOf(it.prefix),text=JSON.stringify(it);
 try{if(!local){const r=await fetch('/api/item/'+encodeURIComponent(dir)+'/'+it.id,{method:'POST',headers:{'Content-Type':'application/json'},body:text});if(!r.ok)throw 0}
  else if(root){const d=await(await root.getDirectoryHandle('items',{create:true})).getDirectoryHandle(dir,{create:true}),w=await(await d.getFileHandle(it.id+'.json',{create:true})).createWritable();await w.write(text);await w.close()}
  else return'только в игру: выберите папку редактора, чтобы писать в items';return'в игру и в items/'+dir}catch{return'только в игру: в items записать не удалось'}}
// предметы из библиотеки доступны в любой открытой игре
async function syncLib(){let list=[];try{if(!local)list=await(await fetch('/api/items')).json();else if(root){const walkItems=async d=>{for await(const h of d.values()){if(h.kind=='directory')await walkItems(h);else if(h.name.endsWith('.json'))list.push(JSON.parse(await(await h.getFile()).text()))}};await walkItems(await root.getDirectoryHandle('items'))}}catch{}
 for(const it of list)if(game&&!game.items.items.some(i=>i.id==it.id))game.items.items.push(it)}
$('isave').onclick=async()=>{const id=$('iid').value.trim(),name=$('iname').value.trim(),old=$('ipick').value,kind=$('ikind').value;
 if(!/^[\w-]+$/.test(id)||!name){alert('Нужны название и ID латиницей');return}if(!old&&game.items.items.some(i=>i.id==id)){alert('Такой ID уже есть');return}
 if(kind=='link'){const unknown=[...csv($('lgive').value),...csv($('ldel').value)].filter(x=>x!=id&&!game.items.items.some(i=>i.id==x));if(!$('lneed').value||unknown.length){alert(unknown.length?'Нет предметов с ID: '+unknown.join(', '):'Выберите нужный предмет');return}}
 snap();let it=game.items.items.find(i=>i.id==id);if(!it){it={id,type:'custom',initial:0};game.items.items.push(it)}
 Object.assign(it,{name,icon:$('iicon').value,prefix:$('ipre').value.trim(),description:$('idesc').value,kind,consume:$('iuse').checked,textBg:$('inobg').checked?'':bg,sound:$('inosnd').checked?'':snd,
  text:kind=='text'||kind=='link'?$('itext').value:'',fx:kind=='params'?getFx('p'):null,link:kind=='link'?{need:$('lneed').value,give:csv($('lgive').value),remove:csv($('ldel').value),fx:$('lfxon').checked?getFx('l'):null}:null});
 $('idlg').close();if(itemDone)itemDone(id);say('Предмет записан '+await writeLib(it)+'. Сохраните игру')};

// --- подбор значка по названию ---
// слева части слов, справа значок; проверяется по порядку, берётся первое совпадение
const ICONS=[['ключ','🗝️'],['записк|письм|свиток|заметк','📜'],['книг|дневник|журнал','📖'],['карт[аыу]','🗺️'],
 ['мяс|солонин|окорок','🍖'],['хлеб|булк','🍞'],['рыб','🐟'],['сыр','🧀'],['яблок','🍎'],['м[её]д','🍯'],
 ['зель|эликсир|снадоб|флакон|фляг','🧪'],['пив|эл[ья]|бочон','🍺'],['вин[оа]','🍷'],['вод[аыу]','💧'],
 ['меч|клинок','🗡️'],['топор|секир','🪓'],['лук$|лука$|стрел','🏹'],['щит','🛡️'],['монет|золот|кошел','🪙'],['кольц|перст','💍'],
 ['камен|самоцвет|кристалл','💎'],['свеч|факел|фонар','🕯️'],['трав|полын|хмел|можжевел|корен','🌿'],['верёвк|веревк','🪢'],['кост|череп','🦴']];
const guessIcon=name=>{const words=name.toLowerCase().split(/[^а-яёa-z]+/);
 const hit=ICONS.find(([part])=>words.some(w=>new RegExp('^('+part+')').test(w)));return hit?hit[1]:'📦'};
// значок, вписанный вручную, не заменяется
let byHand=false;
$('iicon').addEventListener('input',()=>byHand=!!$('iicon').value);
$('iname').addEventListener('input',()=>{if(!$('ipick').value&&!byHand)$('iicon').value=guessIcon($('iname').value)});
$('ipick').addEventListener('change',()=>byHand=false);$('idlg').addEventListener('close',()=>byHand=false);
