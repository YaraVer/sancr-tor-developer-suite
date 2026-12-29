// доступ к файлам: сервер, выбранная папка с записью или только чтение
async function walk(dir,path){for await(const h of dir.values()){const p=path+h.name;if(h.kind=='directory')await walk(h,p+'/');else addFile(p,await h.getFile())}}
function addFile(p,f){const m=p.match(/(?:^|\/)maps\/([^/]+)\.json$/),a=p.match(/(?:^|\/)assets\/(.+)$/);if(m)mapFiles[m[1]]=f;else if(ext.test(p))files[a?a[1]:p]=f}
let groups=[],closed={};try{groups=(JSON.parse(localStorage.getItem('groups'))||[]).map(v=>typeof v=='string'?{dir:v,kind:'obj'}:v)}catch{}
const keep=()=>{try{localStorage.setItem('groups',JSON.stringify(groups))}catch{}},dirOf=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';
async function scan(){imgs={};let list;
 if(local){if(root){files={};mapFiles={};await walk(root,'')}list=Object.keys(files).sort()}else list=await(await fetch('/api/assets')).json();
 const box_=$('assets');box_.textContent='';
 const thumb=(p,to,kind)=>{const i=document.createElement('img');i.className='a';i.src=img(p).src;i.title=p;i.dataset.p=p;i.onclick=()=>{select(p);if(kind)toLayer(kind);if(tool!='fill')setTool('brush')};to.append(i)};
 const base=game?Object.keys(game.pics).filter(k=>!k.startsWith('game:me:')):list.filter(p=>!dirOf(p));base.forEach(p=>thumb(p,box_));
 const shown=groups.filter(v=>!game||v.kind=='obj');for(const{dir,kind}of shown){const d=document.createElement('details');d.className='g';d.open=!closed[dir];d.ontoggle=()=>closed[dir]=!d.open;
  const h=document.createElement('summary'),x=document.createElement('button');h.textContent=(kind=='tile'?'Тайлы: ':'Объекты: ')+dir+' ';x.textContent='×';x.title='Убрать группу';
  x.onclick=e=>{e.preventDefault();groups=groups.filter(v=>v.dir!=dir);keep();scan()};h.append(x);d.append(h);list.filter(p=>dirOf(p)==dir).forEach(p=>thumb(p,d,kind));box_.append(d)}
 allDirs=[...new Set(list.map(dirOf))].filter(d=>d&&!groups.some(v=>v.dir==d));
 const all=[...base,...list.filter(p=>shown.some(v=>v.dir==dirOf(p)))];select(all.includes(asset)?asset:all[0]);await maps();draw()}
let allDirs=[],newKind='obj';
// выбор ассета из группы переключает на подходящий слой
function toLayer(kind){const fits=l=>(l.type=='obj')==(kind=='obj');if(fits(layers[cur]))return;let i=layers.findIndex(l=>fits(l)&&l.on);
 if(i<0){snap();i=layers.push(kind=='obj'?{name:'Объекты',type:'obj',on:true,items:[]}:{name:'Тайлы',on:true,cells:{}})-1}cur=i;sel=null;ui()}
$('gadd').onclick=()=>{$('q').hidden=false;$('gl').hidden=true;$('kt').disabled=!!game;$('kt').title=game?'В комнатах игры тайлы по клеткам не поддерживаются':'';$('gdlg').showModal()};
$('gx').onclick=()=>$('gdlg').close();
function ask(kind){newKind=kind;$('q').hidden=true;$('gl').hidden=false;$('grp').replaceChildren(new Option(allDirs.length?'выберите…':'нет новых папок в assets',''),...allDirs.map(d=>new Option(d,d)))}
$('kt').onclick=()=>ask('tile');$('ko').onclick=()=>ask('obj');
$('grp').onchange=e=>{if(e.target.value){groups.push({dir:e.target.value,kind:newKind});keep();$('gdlg').close();scan()}};
async function maps(){const n=local?Object.keys(mapFiles):await(await fetch('/api/maps')).json();$('open').replaceChildren(new Option('Открыть…',''),...n.map(n=>new Option(n,n)))}
$('folder').hidden=!local;
$('folder').onclick=async()=>{if(!window.showDirectoryPicker)return $('dir').click();try{root=await showDirectoryPicker({mode:'readwrite'})}catch{return}scan()};
$('dir').onchange=e=>{files={};mapFiles={};for(const f of e.target.files)addFile(f.webkitRelativePath.split('/').slice(1).join('/'),f);scan()};
