// клетка (дробная), над которой находится курсор как точка опоры
function anchor(e){const w=num('tw'),h=num('th'),[X,Y]=world(e);const v=(Y-foot())/h;return iso()?[v+X/w,v-X/w]:[X/w-.5,v]}
function apply(e){const l=layers[cur],[x,y]=cellAt(e);
 if(tool=='cut'||tool=='restore'||tool=='fill'){const cut=tool!='fill',val=tool=='cut';
  if(tool=='fill'&&(l.type=='obj'||!asset||!l.on))return;if(!inside(x,y))return;
  const set=(a,b)=>{const k=a+','+b;if(!cut)l.cells[k]=asset;else if(val)holes[k]=1;else delete holes[k]};
  if(tool=='fill'||e.shiftKey){const state=(a,b)=>(holes[a+','+b]?1:0)+'|'+(l.cells?.[a+','+b]||''),from=state(x,y),seen={},q=[[x,y]];
   if(cut?!!holes[x+','+y]==val:!free(x,y)||l.cells[x+','+y]==asset)return;
   const area=[];while(q.length){const[a,b]=q.pop(),k=a+','+b;if(seen[k]||!inside(a,b)||state(a,b)!=from)continue;seen[k]=1;area.push([a,b]);q.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])}
   area.forEach(t=>set(...t));return}
  brush(x,y,set);return}
 if(!l.on){say('Слой скрыт: включите его, чтобы рисовать');return}
 if(l.type=='obj'){
  if(tool=='brush'&&asset&&free(x,y)){sel=game?newProp(x,y):{asset,x,y,z:0,width:0,rot:0,name:'',action:'',solid:false};l.items.push(sel);props()}
  else if(tool=='erase'){const o=hit(e);if(o&&o.kind!='npc'&&o.kind!='start'){l.items.splice(l.items.indexOf(o),1);if(sel==o)sel=null;props()}}
  return}
 if(tool=='brush'&&asset)brush(x,y,(a,b)=>{if(free(a,b))l.cells[a+','+b]=asset});
 if(tool=='erase')brush(x,y,(a,b)=>delete l.cells[a+','+b])}
function brush(x,y,f){const n=num('size'),s=Math.floor(n/2);for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(inside(x+i-s,y+j-s))f(x+i-s,y+j-s)}
let rdown=null;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);down=e.button==0?1:2;if(e.button==2)rdown=[e.clientX,e.clientY];if(down!=1)return;say('');
 if(pickSpawn){const[x,y]=cellAt(e);down=0;if(inside(x,y))donePick(x,y);return}
 if(tool=='pick'){const o=hit(e),p=o?o.asset:layers[cur].cells?.[cellAt(e)+''];if(p){select(p);setTool('brush')}down=0;return}
 if(tool=='select'){sel=hit(e)||null;drag=false;if(sel){const[u,v]=anchor(e);grab=[u-sel.x,v-sel.y]}props();draw();return}
 snap();apply(e);draw()};
cv.onpointermove=e=>{if(down==2){pan.x+=e.movementX;pan.y+=e.movementY}hover=cellAt(e);
 if(down==1&&tool=='select'&&sel){const[u,v]=anchor(e),x=u-grab[0],y=v-grab[1];const r=v=>e.altKey?Math.round(v*100)/100:Math.round(v);if(free(Math.round(x),Math.round(y))&&(r(x)!=sel.x||r(y)!=sel.y)){if(!drag){snap();drag=true}sel.x=r(x);sel.y=r(y);props()}}
 else if(down==1&&tool!='fill'&&!e.shiftKey&&!(layers[cur].type=='obj'&&tool=='brush'))apply(e);draw()};
cv.onpointercancel=()=>down=0;cv.onpointerup=e=>{down=0;if(e.button!=2||!rdown||Math.hypot(e.clientX-rdown[0],e.clientY-rdown[1])>4)return;
 const o=hit(e);if(o&&(o.kind=='prop'||o.kind=='wall')){sel=o;props();draw();menu(o,e)}};cv.oncontextmenu=e=>e.preventDefault();
cv.onwheel=e=>{e.preventDefault();const z=Math.min(6,Math.max(.15,zoom*(e.deltaY<0?1.15:1/1.15)));pan.x=e.offsetX-(e.offsetX-pan.x)*z/zoom;pan.y=e.offsetY-(e.offsetY-pan.y)*z/zoom;zoom=z;draw()};
function select(p){asset=p;document.querySelectorAll('.a').forEach(e=>e.classList.toggle('on',e.dataset.p==p))}
function setTool(t){tool=t;document.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t==t));draw()}
document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>setTool(b.dataset.t));
