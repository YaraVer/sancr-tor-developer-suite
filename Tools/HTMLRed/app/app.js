'use strict'
editor='maps'
let mid='charles_room',group='objects',idx=-1,on=true,collapsed=false,keep=true
const maps=()=>P.maps??state.data.maps,room=()=>maps()[mid],sel=()=>room()[group][idx]
const flags={grid:true,blocks:true,frames:true,numbers:true}
const cameraView={command:v=>send('view',v)}
function configure(){
 if(!ready)return
 send('geometry',{on,g:group,i:idx,dock:collapsed?0:$('inspector').offsetWidth+20,...flags})
}
function draw(){if(on)sync({id:mid},room());configure()}
function update(fn){
 if(!on)return
 change(p=>{const m=(p.maps??=clone(state.data.maps))[mid];fn(m,m[group][idx])})
}
function changeSize(o,k,v){
 let old=o[k];if(k==='width'&&keep&&o.height&&old)o.height=Math.round(o.height*v/old)
 if(k==='height'&&keep&&v&&old)o.width=Math.round(o.width*v/old)
 if(v>0&&v<=2048)o[k]=v
}
function move(o,x,y){
 if(o.cells)o.cells=o.cells.map(([a,b])=>[a+Math.round(x)-Math.round(o.x),b+Math.round(y)-Math.round(o.y)])
 Object.assign(o,{x,y})
}
function setProp(k,v){
 if(!sel()||typeof v==='number'&&!Number.isFinite(v))return
 update((m,o)=>{
  if(k==='x'||k==='y')move(o,k==='x'?v:o.x,k==='y'?v:o.y)
  else if(['width','height'].includes(k))changeSize(o,k,v)
  else o[k]=v
  if(k==='n'&&'x'in o){o.x=o.side==='l'?-.5:v;o.y=o.side==='l'?v:-.5}
 })
}
function rotateBy(n){if(sel())setProp('angle',n?+(n+(sel().angle||0)).toFixed(3):0)}
function changeRoom(k){mid=k;group='objects';idx=-1;panel();draw();cameraView.command('fit')}
function panel(){
 const m=room(),o=sel(),wall=group==='walls',npc=o?.asset.startsWith('@')
 let keepScroll=$('inspector').scrollTop
 function number(k,label,v,step=.1,which='obj'){
  return `<label>${label}<input type="number" id="g_${k}" step="${step}" value="${v??''}" onchange="if(this.value!=='')${which==='obj'?"setProp('"+k+"',+this.value)":"update(m=>m."+k+"=+this.value)"}"></label>`
 }
 let html=`<header><b>◩　Редактор геометрии</b><button title="Свернуть" onclick="collapse(true)">⇆</button><button title="В игру · F2" onclick="toggleGeo()">×</button></header>
 <span id="cursor">Курсор · укажите клетку</span>
 <section><label class="line">Локация <select id="geoMap" onchange="changeRoom(this.value)">${Object.entries(maps()).map(([k,v])=>`<option value="${h(k)}" ${k===mid?'selected':''}>${h(v.title)} (${h(k)})</option>`).join('')}</select></label>
 ${number('w','Ширина X',m.w,1,'map')}${number('h','Длина Y',m.h,1,'map')}${number('wallHeight','Стена Z',m.wallHeight??160,1,'map')}
 <div>${Object.keys(flags).map((k,i)=>`<label><input id="show_${k}" type="checkbox" ${flags[k]?'checked':''} onchange="flags.${k}=this.checked;configure()"> ${['сетка','блокировки','рамки','числа'][i]}</label>`).join('')}</div></section>
 <section><select class="full" id="targets" onchange="chooseTarget(this.value)">
 <option value="">Выберите объект в сцене</option>${['objects','walls'].map(g=>m[g].map((r,i)=>`<option value="${g}:${i}" ${g===group&&i===idx?'selected':''}>${g==='walls'?'Стена':'Объект'} · ${h(r.id||r.asset||r.label)} · ${i+1}</option>`).join('')).join('')}</select>`
 if(o){
  const k=Object.keys(state.assets).find(k=>k.endsWith('/'+o.asset+'.png')||k===o.asset||k==='atlas/'+o.asset.slice(1)+'.png'),sz=state.assets[k]
  const ht=o.height??(sz?Math.round(o.width*sz.h/sz.w):'')
  html+=`<div id="geoFields">${wall?number('n',o.side==='r'?'X':'Y',o.n,.05):number('x','X',o.x,.05)+number('y','Y',o.y,.05)}${number('z','Z',o.z||0,.05)}${!npc&&o.asset?number('width','Ширина',o.width,1)+number('height','Высота',ht,1):''}${number('angle','Угол °',o.angle||0,1)}${number('depthOffset','Глубина',o.depthOffset||0,1)}${number('pivotX','Pivot X',o.pivotX??.5,.01)}${number('pivotY','Pivot Y',o.pivotY??1,.01)}</div>
  <nav>${[-15,15,90,0].map(n=>`<button onclick="rotateBy(${n})">${n>0?'+':''}${n}°</button>`).join('')}</nav>
  <label><input type="checkbox" ${keep?'checked':''} onchange="keep=this.checked"> Пропорции</label>
  ${wall?'':`<label><input type="checkbox" ${o.solid!==false?'checked':''} onchange="setProp('solid',this.checked)"> Коллизия</label><label><input type="checkbox" ${o.flip?'checked':''} onchange="setProp('flip',this.checked)"> Зеркало</label><button onclick="cells()">Клетки</button>`}`
 }else html+='<p class="muted">Объект не выбран. Нажмите на предмет, персонажа или элемент стены.</p>'
 $('inspector').innerHTML=html+`</section><div id="viewTools">${viewKeys()}</div>
 <nav><button onclick="historyStep(false)" ${undo.length?'':'disabled'}>↶ Отменить</button><button onclick="historyStep(true)" ${redo.length?'':'disabled'}>↷ Повтор</button><button onclick="restoreGeometry()">Вернуть</button></nav>
 <p>Редактор включён. Игровое управление приостановлено.</p>
 <div class="muted">Клик — выбрать. Перетаскивание — переместить. Shift и движение по стене — высота Z. Колесо — масштаб, Shift + колесо — ширина. Пробел с мышью — панорама. Alt + клик — клетка коллизии выбранного объекта. R — поворот, Shift+R — 15°. Стрелки — X/Y. Ctrl+S — сохранить. F2 — вернуться в игру.</div>
 <nav><button onclick="diagnose()">Диагностика</button><button onclick="connect()">Проект</button><button onclick="exportPatch()">Патч</button></nav>`
 $('inspector').scrollTop=keepScroll
}
function chooseTarget(k){
 if(!k)idx=-1
 else{let [g,i]=k.split(':');group=g;idx=+i}
 panel();configure()
}
function restoreGeometry(){
 const base=state.data.maps[mid],rows=diff(room(),base)
 popup('Восстановить геометрию · '+mid,'<pre>'+h(rows.join('\n')||'Совпадает с проектом')+'</pre>',[['Сбросить черновик локации',()=>{$('modal').close();update(m=>{P.maps[mid]=clone(base)})}],['Из копии',async()=>{
  const versions=await api('mapVersions')
  popup('История геометрии','<select id="prior">'+opt(versions)+'</select>',[['Сравнить',async()=>{
   let old=await api('mapVersion',{file:$('prior').value,id:mid}),cur=clone(room())
   for(let g of ['objects','walls']){
    if(cur[g].length!==old[g].length||cur[g].some((o,i)=>o.id!==old[g][i].id||o.label!==old[g][i].label))return report('Изменилась структура','Верните исходную структуру через MapEditor.')
    cur[g].forEach((o,i)=>{for(let k of ['x','y','n','z','angle','width','height','pivotX','pivotY','depthOffset','flip','solid','cells','asset','dir'])if(k in old[g][i])o[k]=old[g][i][k];else delete o[k]})
   }
   for(let k of ['w','h','wallHeight'])if(k in old)cur[k]=old[k];else delete cur[k]
   popup('Геометрия · сравнение','<pre>'+h(diff(room(),cur).join('\n'))+'</pre>',[['В черновик',()=>{$('modal').close();update(()=>P.maps[mid]=cur)}]])
  }]])
 }]])
}
function library(){
 if(!$('redLib').hidden){$('redLib').hidden=true;return}
 $('redLib').hidden=false
 $('redLib').innerHTML='<header><b>Библиотека</b><button onclick="library()">×</button></header><p>Замена графики выбранного объекта</p><input class="full" placeholder="Поиск ресурса" id="findAsset"><section id="choices"></section>'
 const list=()=>{$('choices').innerHTML=Object.keys(state.assets).filter(k=>/^(atlas\/room|props\/room|studio)\/|^atlas\/\d+\.png$/.test(k)&&k.includes($('findAsset').value)).map(k=>`<button data-k="${h(k)}" title="${h(k)}"><img loading="lazy" src="${asset(k)}">${h(k.split('/').pop())}</button>`).join('')}
 $('findAsset').oninput=list;list()
 $('choices').onclick=e=>{
  let k=e.target.closest('button')?.dataset.k;if(!k)return
  if(!sel()?.asset||sel().asset.startsWith('@'))return say('Выберите существующий графический объект в сцене.',true)
  setProp('asset',k.startsWith('studio/')?k:k.replace(/^atlas\/(\d+)/,'#$1').split('/').pop().slice(0,-4));library()
 }
}
function collapse(v){collapsed=v;$('inspector').hidden=v||!on;$('unfold').hidden=!v||!on;configure()}
function toggleGeo(){
 if(collapsed&&on)return collapse(false)
 on=!on;$('redLib').hidden=true;$('geoBtn').setAttribute('aria-pressed',String(on))
 collapse(false);if(on)draw()
}
function geoKey(key,ctrl,shift){
 if(key==='F2')return toggleGeo()
 if(!on)return
 if(ctrl&&key==='KeyS')return save()
 if(ctrl&&['KeyZ','KeyY'].includes(key))return historyStep(key==='KeyY'||shift)
 if(!sel())return
 if(key==='KeyR'&&!ctrl)return rotateBy(shift?15:1)
 if(key.startsWith('Arrow')){
  const dir=['ArrowLeft','ArrowUp'].includes(key)?-1:1,k=group==='walls'?'n':['ArrowLeft','ArrowRight'].includes(key)?'x':'y'
  setProp(k,+(sel()[k]+dir*(shift?.1:1)).toFixed(2))
 }
}
addEventListener('keydown',e=>{
 if(e.target.closest('input,textarea,select')||$('modal').open)return
 let z=ViewportController.keys(e)
 if(z){e.preventDefault();return cameraView.command(z)}
 if(!e.ctrlKey&&['F2','KeyR','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();geoKey(e.code,false,e.shiftKey)}
})
addEventListener('message',e=>{
 if(!$('game')||e.source!==$('game').contentWindow||e.data?.sancr!==1)return
 const {type,payload:v}=e.data
 if(type==='geoKey')return geoKey(v.key,v.ctrl,v.shift)
 if(!on)return
 if(type==='scale'){$('viewScale').textContent=Math.round(100*v.k)+'%';return}
 if(type==='cursor'){$('cursor').textContent='Курсор · клетка X'+v[0]+' Y'+v[1];return}
 if(type==='width'&&sel()?.asset&&!sel().asset.startsWith('@'))return setProp('width',Math.max(1,sel().width+v*3))
 if(type!=='geo')return
 let [x,y]=v.to
 if(v.alt&&sel()&&group==='objects'){
  if(x<0||y<0||x>=room().w||y>=room().h)return
  update((m,o)=>{let a=o.cells||[[Math.round(o.x),Math.round(o.y)]],j=a.findIndex(p=>p[0]===x&&p[1]===y)
   if(j<0)a.push([x,y]);else a.splice(j,1)
   if(a.length){o.cells=a;o.solid=true}else{delete o.cells;o.solid=false}
  });return
 }
 if(v.i<0||!room()[v.g]?.[v.i])return
 chooseTarget(v.g+':'+v.i)
 if(!v.move)return
 let o=sel()
 if(group==='walls')return v.shift?setProp('z',+((o.z||0)+v.dh).toFixed(2)):setProp('n',o.n+(o.side==='l'?y-v.p[1]:x-v.p[0]))
 update((m,t)=>move(t,+(t.x+x-v.p[0]).toFixed(3),+(t.y+y-v.p[1]).toFixed(3)))
})
start=()=>{
 if(!R.writable.includes('maps')||!R.operations.Preview){
  root.innerHTML='<div class="pad"><h2>Геометрия · только чтение</h2><button onclick="diagnose()">Диагностика</button><button onclick="connect()">Проект</button><pre id="raw"></pre></div>'
  $('raw').textContent=str(state.data.maps||R.issues);return
 }
 if(!room())mid=Object.keys(maps())[0]
 on=true;collapsed=false
 root.innerHTML=`<div id="redbar"><button id="geoBtn" aria-pressed="true" onclick="toggleGeo()">Редактирование геометрии</button><button onclick="if(!on)toggleGeo();library()">Библиотека</button><button onclick="save()">Сохранить работу</button><span title="${h(state.path)}">${h(state.path.split(/[\\/]/).pop())} / index.html</span><button onclick="if(!dirty()||confirm('Закрыть черновик?')){window.close();if(on){collapsed=false;toggleGeo()}}">Закрыть</button></div><div id="playbox">${frame()}<aside id="inspector"></aside><button id="unfold" hidden onclick="collapse(false)">◩ Геометрия</button><aside id="redLib" hidden></aside></div>`
 panel()
}
gameReady=draw
afterChange=()=>{panel();draw()}

function cells(){
 if(group!=='objects')return say('У стены нет поля cells.')
 popup('Занятые клетки',`<textarea id="cells">${h(str(sel().cells||[[sel().x,sel().y]]))}</textarea>`,[['Применить',()=>{let a=JSON.parse($('cells').value);if(!a.length||!a.every(p=>p.length===2&&p.every(Number.isInteger)))throw Error('Нужны пары целых чисел');setProp('cells',a);$('modal').close()}]])
}
