const $=id=>document.getElementById(id),cv=$('c'),g=cv.getContext('2d'),local=location.protocol=='file:',ext=/\.(png|webp|jpe?g|gif)$/i;
// начальные слои новой карты
const blank=()=>[{name:'Земля',on:true,cells:{}},{name:'Объекты',type:'obj',on:true,items:[]}];
// сброс выделения, истории и вида при смене карты
function reset(){legacySource={};legacyOriginal='';tileRedo=[];cur=0;sel=null;undo=[];dirty=false;pan=null}
let imgs={},layers=blank(),holes={},cur=0,asset=null,sel=null,tool='brush',undo=[],zoom=1,pan=null,hover=null,down=0,drag=false,grab=[0,0],dirty=false;
let room=null,embedded={},game=null,files={},mapFiles={},root=null;
const say=t=>$('msg').textContent=t,num=id=>Math.max(1,+$(id).value||1),iso=()=>$('mode').value=='iso',enc=p=>p.split('/').map(encodeURIComponent).join('/');
function img(p){if(!imgs[p]){imgs[p]=new Image();imgs[p].onload=draw;const u=p.startsWith('game:')?game?.pics[p]||embedded[p]:local?files[p]&&URL.createObjectURL(files[p]):'/assets/'+enc(p);if(u)imgs[p].src=u}return imgs[p]}
function pos(x,y){const w=num('tw'),h=num('th');return iso()?[(x-y)*w/2,(x+y)*h/2]:[x*w+w/2,y*h]}
function world(e){const r=cv.getBoundingClientRect();return[(e.clientX-r.left-pan.x)/zoom,(e.clientY-r.top-pan.y)/zoom]}
function cellAt(e){const w=num('tw'),h=num('th'),[X,Y]=world(e);return iso()?[Math.floor(Y/h+X/w),Math.floor(Y/h-X/w)]:[Math.floor(X/w),Math.floor(Y/h)]}
const inside=(x,y)=>x>=0&&y>=0&&x<num('cols')&&y<num('rows'),free=(x,y)=>inside(x,y)&&(!!room||!holes[x+','+y]),foot=()=>room?num('th')/2:num('th'),wallH=()=>room?.wall||0,depth=(x,y)=>iso()?x+y:y;
// прямоугольник объекта относительно точки опоры (низ клетки)
function box(o){const i=o.asset?img(o.asset):{},[a,b]=pos(o.x,o.y),w=o.width||i.width||num('tw'),h=o.kind=='npc'||o.kind=='start'?w*1.5:i.width?i.height*w/i.width:w,g_=b+foot();return{i,a,g:g_,b:g_-o.z+(o.kind=='wall'?h/2:0),w,h}}
const sorted=l=>l.items.filter(o=>room||free(Math.round(o.x),Math.round(o.y))).sort((p,q)=>depth(p.x,p.y)-depth(q.x,q.y));
function hit(e){const l=layers[cur],[X,Y]=world(e);return l.type=='obj'?sorted(l).reverse().find(o=>{const r=box(o);return Math.abs(X-r.a)<=r.w/2&&Y<=r.b&&Y>=r.b-r.h}):null}
