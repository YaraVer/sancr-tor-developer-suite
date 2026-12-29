// --- локации из HTML игры ---
const DATA=/(<script type="application\/json" id="data-maps">)([\s\S]*?)(<\/script>)/;
function newProp(x,y){let a=asset.slice(5);if(!asset.startsWith('game:')){a='me:'+asset;game.added[a]=asset;game.pics['game:'+a]=img(asset).src}
 const src={id:a+'_'+Date.now(),type:a,asset:a,drawWidth:100,x,y,label:''};return toItem(src,'prop')}
function toItem(src,kind,title){if(kind=='prop'&&src.placement=='wall')kind='wall';const k=src.asset&&'game:'+src.asset;
 const o={src,kind,id:src.id||'',title:title||src.label||src.type||src.id,asset:k&&game.pics[k]?k:null,x:src.x,y:src.y,z:kind=='wall'?Math.round(wallH()*(src.wallY??.58)):0,
  width:kind=='npc'||kind=='start'?74:src.drawWidth||(kind=='wall'?76:k&&game.pics[k]?100:58),rot:src.rotation||0,tilt:src.tilt||0,flip:!!src.flip,name:src.label||'',action:src.action||'',loot:src.loot,solid:!!src.blocks};o.was={...o,src:0};return o}
// в исходный объект пишутся только изменённые поля
function fromItem(o){const s=o.src,w=o.was,put=(k,f)=>{if(o[f]!==w[f])s[k]=o[f]};s.x=o.x;s.y=o.y;put('drawWidth','width');put('rotation','rot');put('id','id');put('tilt','tilt');put('flip','flip');put('label','name');put('action','action');put('loot','loot');put('blocks','solid');
 if(o.kind=='wall'&&o.z!==w.z&&wallH())s.wallY=+(o.z/wallH()).toFixed(3);return s}
function commit(){const m=game.maps[game.id],it=layers[0].items;m.props=it.filter(o=>o.kind=='prop'||o.kind=='wall').map(fromItem);it.filter(o=>o.kind=='npc'||o.kind=='start').forEach(fromItem);
 m.blocked=Object.keys(holes).map(k=>k.split(',').map(Number))}
function openLoc(id){game.id=id;const m=game.maps[id];game.wall=m.walls&&m.walls.style!='none'?m.walls.height||132:0;const{props:_p,npcs:_n,blocked:_b,playerStart:_s,...meta}=m;room={wall:game.wall,north:!!m.walls?.north,west:!!m.walls?.west,meta};
 $('mode').value='iso';$('tw').value=64;$('th').value=32;$('cols').value=m.width;$('rows').value=m.height;
 layers=[{name:'Локация',type:'obj',on:true,items:[...(m.props||[]).map(p=>toItem(p,'prop')),...(m.npcs||[]).map(n=>toItem(n,'npc',n.id)),...Object.entries(m.playerStart||{}).map(([n,p])=>toItem(p,'start','старт: '+n))]}];
 holes=Object.fromEntries((m.blocked||[]).map(c=>[c+'',1]));cur=0;sel=null;undo=[];zoom=1;pan={x:cv.getBoundingClientRect().width/2,y:game.wall+60};setTool('select');ui()}
function drawWalls(){const h=wallH(),face=(a,b,c_)=>{g.fillStyle=c_;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(b[0],b[1]-h);g.lineTo(a[0],a[1]-h);g.fill()},top=pos(0,0);
 if(room.north)face(top,pos(num('cols'),0),'#3d4a47');if(room.west)face(top,pos(0,num('rows')),'#34403d')}
function leaveGame(){if(!game)return;game=null;lock(false);layers=blank();holes={};reset();scan()}
$('gopen').onclick=()=>$('gfile').click();
$('gfile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||dirty&&!confirm('Есть несохранённые изменения. Продолжить?'))return;
 const html=await f.text(),m=html.match(DATA);if(!m){say('В файле нет блока data-maps');return}
 const data=JSON.parse((html.match(/id="data-assets">([\s\S]*?)<\/script>/)||[0,'{}'])[1]),pics={},url=p=>data[p]||new URL(p,location.href).href;
 const block=n=>(html.match(new RegExp('const '+n+'\\s*=\\s*\\{([\\s\\S]*?)\\}'))||[0,''])[1].matchAll(/(\w+)\s*:\s*'([^']+)'/g);
 for(const[,k,p]of block('propPaths'))pics['game:'+k]=url(p);for(const[,k,p]of block('roomPaths'))pics['game:'+k]=url('assets/props/room/'+p+'.png');
 const stored={};for(const id of['data-custom-props','me-assets']){const x=html.match(new RegExp('<script type="application/json" id="'+id+'">([\\s\\S]*?)</'+'script>'));if(x)Object.assign(stored,JSON.parse(x[1]))}
 for(const k in stored)pics['game:'+k]=stored[k].startsWith('data:')?stored[k]:url(stored[k]);
 const block2=n=>JSON.parse((html.match(new RegExp('id="'+n+'">([\\s\\S]*?)</'+'script>'))||[0,'{}'])[1]);
 game={items:block2('data-items'),trans:block2('data-transitions'),inter:block2('data-interactions'),fresh:[],html,added:{},stored,maps:JSON.parse(m[2]),pics,file:f.name};imgs={};dirty=false;lock(true);
 $('loc').replaceChildren(...Object.entries(game.maps).map(([id,v])=>new Option(v.name||id,id)));openLoc($('loc').value);syncLib();scan()};
$('loc').onchange=e=>{commit();openLoc(e.target.value)};
async function saveGame(){commit();const bad=problems();if(bad.length&&!confirm(bad.join('\n')+'\n\nВсё равно сохранить?'))return;let text=game.html.replace(DATA,(_,a,b,c)=>a+JSON.stringify(game.maps).replace(/</g,'\\u003c')+c),name=game.file.replace(/\.html$/,'')+'_edited.html';
// свои картинки встраиваются в HTML, надстройка учит игру отражать и разворачивать объекты
 const used=new Set(Object.values(game.maps).flatMap(m=>(m.props||[]).map(p=>p.asset))),pack={};
 try{for(const k of used){if(!k?.startsWith('me:'))continue;if(game.stored[k]){pack[k]=game.stored[k];continue}const p=game.added[k],blob=local?files[p]:await(await fetch('/assets/'+enc(p))).blob();
  pack[k]=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)})}}catch{say('Не сохранено: не прочитана своя картинка');return}
 text=text.replace(/<script type="application\/json" id="me-assets">[\s\S]*?<\/script><script id="me-shim">[\s\S]*?<\/script>/,'');
 const put=(id,v)=>text=text.replace(new RegExp('(id="'+id+'">)[\\s\\S]*?(</'+'script>)'),(_,a,b)=>a+JSON.stringify(v).replace(/</g,'\\u003c')+b);put('data-interactions',game.inter);put('data-items',game.items);
 const tj=JSON.stringify(game.trans).replace(/</g,'\\u003c');
 text=text.replace(/(id="data-transitions">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+tj+b);
 const end=text.lastIndexOf('</body>'),tag='<script type="application/json" id="me-assets">'+JSON.stringify(pack)+'</'+'script><script id="me-shim">('+shim+')(window.Sancr)</'+'script>';
 text=text.slice(0,end)+tag+text.slice(end);
 // исходные значения обновляются, чтобы повторное сохранение было верным
 layers[0].items.forEach(o=>o.was={...o,src:0,was:0});
 if(window.showSaveFilePicker){try{const h=await showSaveFilePicker({suggestedName:name}),w=await h.createWritable();await w.write(text);await w.close()}catch{say('Не сохранено');return}}
 else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/html'}));a.download=name;a.click()}
 dirty=false;say('Игра сохранена')}
$('gsave').onclick=saveGame;
