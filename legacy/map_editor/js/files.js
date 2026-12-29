let legacySource={},legacyOriginal='',tileRedo=[];
const ids=['mode','tw','th','cols','rows'];
function mapData(){const pics={};for(const l of layers)for(const o of l.items||[]){const k=o.asset;if(!k?.startsWith('game:'))continue;const u=game?.pics[k]||embedded[k];
  if(u?.startsWith('data:'))pics[k]=u;else{const i=img(k),c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;try{c.getContext('2d').drawImage(i,0,0);pics[k]=c.toDataURL()}catch{}}}
 const data={version:3,...legacySource,layers,holes:Object.keys(holes),room,pics:{...embedded,...pics}};ids.forEach(i=>data[i]=i=='mode'?$(i).value:num(i));return JSON.stringify(data)}
const mapName=()=>(game?game.id:$('name').value).replace(/[^\p{L}\p{N}_\- ]/gu,'_');
async function saveAs(){if(!game)return safeLegacy();const text=mapData(),name=mapName()+'.json';
 if(window.showSaveFilePicker){try{const h=await showSaveFilePicker({suggestedName:name}),w=await h.createWritable();await w.write(text);await w.close()}catch(e){if(e.name!='AbortError')say('Не сохранено');return}}
 else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click()}
 if(!game)dirty=false;say('Карта сохранена в файл')}
function loadMap(d,n){
 if(!d||!Number.isInteger(d.cols)||!Number.isInteger(d.rows)||!Array.isArray(d.layers)||'objects' in d||'walls' in d||d.layers.some(l=>!l.cells&&!l.items)){say('Несовместимая карта. Файл не изменён. Native открывается в главном окне.');return}
 if(d.version!=null&&d.version!==3){say('Версия Tilemap '+d.version+' недоступна для записи.');return}
 leaveGame();legacySource=structuredClone(d);legacyOriginal=JSON.stringify(d);tileRedo=[];embedded=d.pics||{};imgs={};room=d.room||null;labels(!!room);ids.forEach(i=>$(i).value=d[i]);layers=d.layers;holes=Object.fromEntries((d.holes||[]).map(k=>[k,1]));cur=0;sel=null;undo=[];dirty=false;zoom=1;pan=room?{x:cv.getBoundingClientRect().width/2,y:room.wall+60}:null;$('name').value=n;ui()}
async function save(){if(!game)return safeLegacy();const text=mapData(),name=mapName();
 try{if(!local){const r=await fetch('/api/map/'+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':'application/json'},body:text});if(!r.ok)throw 0;say('Сохранено в maps')}
  else if(root){const d=await root.getDirectoryHandle('maps',{create:true}),f=await d.getFileHandle(name+'.json',{create:true}),w=await f.createWritable();await w.write(text);await w.close();mapFiles[name]=await f.getFile();say('Сохранено в maps')}
  else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name+'.json';a.click();say('Карта скачана: переложите в maps')}
  if(!game)dirty=false;maps()}catch{say('Не сохранено: проверьте доступ к папке или запущен ли map_editor.py')}}
$('open').onchange=async e=>{const n=e.target.value;if(!n||dirty&&!confirm('Есть несохранённые изменения. Открыть другую карту?'))return;
 const d=local?JSON.parse(await mapFiles[n].text()):await(await fetch('/api/map/'+encodeURIComponent(n))).json();
 loadMap(d,n)};
$('save').onclick=save;$('saveas').onclick=saveAs;$('jopen').onclick=()=>$('jfile').click();
$('jfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||dirty&&!confirm('Есть несохранённые изменения. Открыть другую карту?'))return;try{loadMap(JSON.parse(await f.text()),f.name.replace(/\.json$/,''))}catch{say('Это не файл карты')}};$('rescan').onclick=scan;
const add=l=>{snap();layers.push(l);cur=layers.length-1;sel=null;ui()};
$('add').onclick=()=>add({name:'Слой '+(layers.length+1),on:true,cells:{}});$('addo').onclick=()=>add({name:'Слой '+(layers.length+1),type:'obj',on:true,items:[]});
ids.forEach(i=>$(i).onchange=()=>{if(i=='mode')$('th').value=iso()?num('tw')/2:num('tw');draw()});
$('png').onclick=()=>{const w=num('tw'),h=num('th'),C=num('cols'),R=num('rows'),o=document.createElement('canvas'),top=256;
 o.width=iso()?(C+R)*w/2:C*w;o.height=(iso()?(C+R)*h/2:R*h)+top;const c=o.getContext('2d');c.translate(iso()?R*w/2:0,top);paint(c);
 const a=document.createElement('a');a.download=$('name').value+'.png';a.href=o.toDataURL();a.click()};

function safeLegacy(){
 const content=mapData(),name=mapName()||'tilemap'
 const a=document.createElement('a')
 const emit=(s,tag)=>{a.href=URL.createObjectURL(new Blob([s],{type:'application/json'}));a.download=name+'-'+tag+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
 const before=legacyOriginal||content
 const delta=Object.keys(JSON.parse(content)).filter(k=>JSON.stringify(JSON.parse(before)[k])!==JSON.stringify(JSON.parse(content)[k]))
 if(!confirm('Legacy Tilemap. Изменённые разделы — '+(delta.join(', ')||'нет')+'. Скачать отдельную копию без замены источника?'))return
 try{localStorage.setItem('st-map-backup-'+Date.now(),before)}catch{emit(before,'backup')}
 emit(content,'copy');dirty=false
}
