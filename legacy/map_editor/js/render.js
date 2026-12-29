function outline(c,x,y,color,fill){const w=num('tw'),h=num('th'),[a,b]=pos(x,y);c.strokeStyle=color;c.beginPath();
 if(iso()){c.moveTo(a,b);c.lineTo(a+w/2,b+h/2);c.lineTo(a,b+h);c.lineTo(a-w/2,b+h/2);c.closePath()}else c.rect(a-w/2,b,w,h);if(fill){c.fillStyle=fill;c.fill()}c.stroke()}
function paint(c){for(const l of layers){if(!l.on)continue;
 if(l.type=='obj'){for(const o of sorted(l)){const r=box(o);c.save();const py=room&&o.kind!='wall'?r.g:r.b-r.h/2,f=o.flip?-1:1;c.translate(r.a,py);c.rotate(o.rot*Math.PI/180);c.transform(f,Math.tan((o.tilt||0)*Math.PI/180)*f,0,1,0,0);if(r.i.naturalWidth)c.drawImage(r.i,-r.w/2,r.b-r.h-py,r.w,r.h);else if(room){c.strokeStyle='#8fd0c0';c.strokeRect(-r.w/2,r.b-r.h-py,r.w,r.h);c.fillStyle='#e8eadf';c.font='11px sans-serif';c.textAlign='center';c.fillText(o.name||o.title,0,r.b-py-4)}c.restore()}}
 else Object.entries(l.cells).map(([k,p])=>[...k.split(',').map(Number),p]).filter(t=>free(t[0],t[1])).sort((a,b)=>depth(a[0],a[1])-depth(b[0],b[1]))
  .forEach(([x,y,p])=>{const i=img(p),[a,b]=pos(x,y);if(i.naturalWidth)c.drawImage(i,a-i.width/2,b+num('th')-i.height)})}}
function draw(){const r=cv.getBoundingClientRect();cv.width=r.width;cv.height=r.height;if(!pan)pan={x:r.width/2,y:40};
 g.setTransform(zoom,0,0,zoom,pan.x,pan.y);g.imageSmoothingEnabled=false;if(wallH())drawWalls();paint(g);g.lineWidth=1/zoom;const cutting=tool=='cut'||tool=='restore';
 for(let x=0;x<num('cols');x++)for(let y=0;y<num('rows');y++){if(room)outline(g,x,y,'#ffffff33',holes[x+','+y]&&'#e0705055');else if(!holes[x+','+y])outline(g,x,y,'#ffffff22');else if(cutting)outline(g,x,y,'#e0705066','#e0705022')}
 if(game)marks();
 if(sel){const b=box(sel);g.strokeStyle='#ffd766';g.strokeRect(b.a-b.w/2,b.b-b.h,b.w,b.h)}
 if(hover&&inside(...hover))outline(g,...hover,'#ffd766')}
function snap(){tileRedo=[];undo.push(JSON.stringify([layers,holes,game?.trans,game?.inter,game?.items]));if(undo.length>100)undo.shift();dirty=true}
function ui(){$('layers').replaceChildren(...layers.map((l,i)=>{const d=document.createElement('div');d.className='l';
 const b=(t,f,title)=>{const e=document.createElement('button');e.textContent=t;e.title=title;e.onclick=f;d.append(e);return e};
 b(l.on?'👁':'–',()=>{l.on=!l.on;ui()},'Показать/скрыть');
 const n=b(l.name+(l.type=='obj'?' (объекты)':''),()=>{cur=i;sel=null;ui()},'Выбрать слой');if(i==cur)n.className='on';
 b('↓',()=>{if(i<layers.length-1){snap();[layers[i],layers[i+1]]=[layers[i+1],layers[i]];cur=i+1;ui()}},'Поднять над следующим');
 b('×',()=>{if(layers.length>1&&confirm('Удалить слой '+l.name+'?')){snap();layers.splice(i,1);cur=0;sel=null;ui()}},'Удалить');return d}));props();draw()}
function props(){const box_=$('props');box_.textContent='';if(!sel)return;
 for(const[k,t]of[['x','X'],['y','Y'],['z','Z (высота)'],['width','Ширина, px'],['rot','Наклон, °'],['tilt','Разворот, °'],['flip','Отразить'],['solid','Непроходим']]){if(game&&(sel.kind=='npc'||sel.kind=='start')&&k!='x'&&k!='y')continue;
  const l=document.createElement('label'),i=document.createElement('input');i.type=k=='solid'||k=='flip'?'checkbox':['id','name','action'].includes(k)?'text':'number';
  if(i.type=='checkbox')i.checked=!!sel[k];else i.value=sel[k]??0;i.onchange=()=>{if(k=='id'){rename(sel,i.value.trim());props();draw();return}snap();sel[k]=i.type=='checkbox'?i.checked:i.type=='number'?+i.value||0:i.value;if(k=='tilt')sel[k]=Math.max(-60,Math.min(60,sel[k]));draw()};l.append(t,i);box_.append(l);
  if(k=='tilt')for(const[n,a]of[['К левой стене',-26.6],['Прямо',0],['К правой стене',26.6]]){const b=document.createElement('button');b.textContent=n;b.onclick=()=>{snap();sel.tilt=a;props();draw()};box_.append(b)}}}
