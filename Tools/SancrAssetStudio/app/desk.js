'use strict'
const ArtDesk=(()=>{
 const {button,make,menu,top,group}=Workbench
 const labels={x:'X',y:'Y',w:'Ширина',h:'Высота',dir:'Ракурс',ms:'Время, мс',px:'Опора X',py:'Опора Y',Cols:'Столбцы',Rows:'Строки',W:'Ширина',H:'Высота',X:'Начало X',Y:'Начало Y',GapX:'Интервал X',GapY:'Интервал Y',FPS:'Кадров/с',angle:'Угол',width:'Ширина',z:'Порядок',opacity:'Видимость'}
 const keys=[['Колесо','Масштаб под курсором'],['Пробел + мышь','Сдвиг холста'],['F / C / 1','Вписать, центр, 100%'],['F11 / Esc','Полный экран / выход'],['Tab / T','Панели / шкала'],['[ / ]','Соседние кадры'],['P','Пуск / пауза'],['Ctrl + Z / Y','Отменить / вернуть'],['Ctrl + S','Сохранить проект']]
 const help='<p>Выберите картинку. На листе можно править все кадры, в режиме «Кадр» — только выбранный. В режиме «Анимация» рисование выключено.</p><p>«Копия PNG» подготовит новую картинку. «Привязать версию» изменит привязку в проекте. Сохраните клип кнопкой «В проект». Затем выберите «Сохранить проект» и проверьте сравнение. Для переноса слоёв на другой компьютер выберите «Скачать слои».</p>'
 function properties(){
  if(!frames[pos])return
  stopPlayback()
  const at=pos,cur=frames[at],fields=Object.keys(cur).filter(k=>Number.isFinite(cur[k])&&/^[a-z0-9_]+$/i.test(k))
  popup('Свойства кадра · '+(at+1),'<fieldset class="wbFields"><legend>Область и время</legend>'+fields.map(k=>'<label>'+h(labels[k]||k)+'<input type="number" step="any" id="frame50_'+k+'" value="'+cur[k]+'"></label>').join('')+'<p class="bad" id="error50"></p></fieldset>',[['Применить',()=>{
   const next={...cur}
   for(let k of fields)next[k]=$('frame50_'+k).valueAsNumber
   if(!validFrame(next)||!fields.every(k=>Number.isFinite(next[k]))){$('error50').textContent='Проверьте границы кадра, ракурс и время.';return}
   if(fields.some(k=>next[k]!==cur[k])){stash(false);frames[at]=next;frameDirty=true;timeline()}
   $('modal').close()
  }]])
 }
 function validFrame(f){
  return ['w','h','x','y','dir','ms'].every(k=>Number.isInteger(f[k]))&&f.w>0&&f.h>0&&f.x>=0&&f.y>=0&&f.x+f.w<=layers[0].c.width&&f.y+f.h<=layers[0].c.height&&f.ms>=10&&f.ms<=8192&&f.dir>=0&&f.dir<=15
 }
 function imageList(el){
  const count=new Map()
  for(let o of el.options){o.value=o.value;let name=o.value.split('/').pop();count.set(name,(count.get(name)||0)+1)}
  for(let o of el.options){
   const parts=o.value.split('/'),n=parts.pop()
   o.title=o.value;o.text=n+(count.get(n)>1?' · '+(parts.at(-1)==='pixel'?'Пиксельная графика':parts.at(-1)||'Общий набор'):'')
  }
 }
 function update(){
  if($('asset'))$('asset').title=source||'Новая картинка'
  if($('assetInfo'))$('assetInfo').textContent=source||'Новая картинка'
 }
 function install(){
  const bar=$('assetBar'),tools=$('toolPane'),view=$('viewBar'),right=$('previewPane'),fit=$('fit')
  const [graphics,tryOn,pick,load,copy,attach,pngButton]=bar.children
  const uploads=tools.querySelector('[onclick="exportLayers()"]').parentElement
  const [exp,imp]=uploads.children,add=tools.querySelector('[onclick="raster(\'new\')"]'),layersNav=add.parentElement
  const layerTitle=layersNav.previousElementSibling
  const note=tools.querySelector('p.muted:last-child'),audit=tools.querySelector('[onclick="rigAudit()"]')
  const [undoPx,redoPx]=tools.querySelector('[onclick="restorePx(false)"]').parentElement.children
  const [downloadFrame,downloadSheet]=[...$('clipOps').querySelectorAll('button')].slice(4,6)
  downloadFrame.textContent='Скачать кадр';downloadSheet.textContent='Скачать лист'
  exp.textContent='Скачать слои'
  const importFile=button('Импорт картинки…',()=>load.querySelector('input').click())
  const importLayers=button('Открыть слои…',()=>imp.querySelector('input').click())
  load.hidden=true;imp.hidden=true;tools.append(load,imp)
  const lbl=make('label','','Картинка')
  imageList(pick);imageList($('fitAsset'));lbl.append(pick)
  let info=make('small');info.id='assetInfo';info.hidden=true
  const file=button('Сведения о картинке',()=>popup('Картинка','<p>'+h(source)+'</p><p>'+h($('sizeInfo').textContent)+'</p><pre>'+h($('uses48').textContent)+'</pre>'))
  const tabs=[$('tabLeft'),$('tabRight'),$('tabBottom'),$('fullBtn')]
  ;['Инструменты','Свойства','Шкала','Экран'].forEach((t,i)=>tabs[i].textContent=t)
  let project=button('Сохранить проект',()=>{const b=$('savebar').querySelector('button.primary');if(b&&!b.disabled)return save();if(!R.writable.includes('studio'))return diagnose();say('Нет подготовленных изменений.')})
  const header=top({pick:[lbl],add:menu('+ Добавить',[button('Новый слой',()=>raster('new')),button('Картинку из файла…',()=>load.querySelector('input').click()),button('Дубликат кадра',()=>rearrange('copy'))]),save:[project,copy,attach,pngButton,downloadFrame,downloadSheet,exp,button('Патч',exportPatch),button('Отменить в проекте',()=>historyStep(false)),button('Вернуть в проекте',()=>historyStep(true))],keys,help,extra:[importFile,importLayers,file],tail:[info,...tabs]})
  bar.replaceWith(header);header.id='assetBar'
  const full=make('div','wbFull')
  full.append($('focusTools'),button('−',()=>$('scaleDown').click()),button('100%',()=>zoomAt(1)),button('+',()=>zoomAt(ViewportController.step(zoom,true,.015625,128))),button('Вписать',fitArt),button('Выйти · Esc',toggleFocus))
  header.after(full)
  let holder=make('div','wbGroup'),scale=$('scaleDown'),plus=$('scaleValue').nextElementSibling,fitBtn=plus.nextElementSibling,center=fitBtn.nextElementSibling
  holder.append(scale,$('scaleValue'),plus,fitBtn,center)
  const modes=view.querySelector('.seg')
  const newLeft=make('section')
  newLeft.append(holder)
  group(newLeft,'Вид',[modes,graphics,tryOn])
  graphics.textContent='Графика';tryOn.textContent='Примерка';graphics.classList.add('active')
  const show=make('div','wbGroup');show.append(...view.children);newLeft.append(show)
  const oldHead=tools.querySelector('h3')
  oldHead.replaceChildren(make('b','','Рисование'))
  $('transform48').open=false
  const brush=$('brush'),ink=brush.parentElement
  ink.prepend(make('span','','Цвет'));brush.before(make('span','','Кисть'))
  ink.querySelectorAll('button').forEach((b,j)=>{b.textContent=['Чёрный','Белый'][j]})
  undoPx.textContent='Отменить';redoPx.textContent='Вернуть'
  for(const [k,t] of [['flipX','По горизонтали'],['flipY','По вертикали'],['rotate','Повернуть 90°']])tools.querySelector('[onclick="raster(\''+k+'\')"]').textContent=t
  const files=$('uses48').closest('details')
  tools.append($('transform48'),files,audit,note)
  tools.prepend(view)
  view.append(newLeft)
  const layerGroup=make('section','wbLayers')
  for(const [n,b] of [...layersNav.children].entries())b.textContent=['Новый','Копия','↑','Удалить'][n]
  layerGroup.append(layerTitle,layersNav,$('layerList'))
  right.querySelector('#time').after(button('Свойства кадра',properties),layerGroup)
  const params=$('frameMeta').closest('details')
  params.open=false
  $('loop').querySelectorAll('option').forEach((o,j)=>{o.value=o.value;o.text=['По кругу','Один раз','Туда и обратно'][j]})
  $('speed').querySelectorAll('option').forEach(o=>{o.value=o.value;o.text=o.value+'×'})
  const [prev,playBtn,next]=$('transport').children
  prev.textContent='Назад';next.textContent='Вперёд';playBtn.textContent='Пуск'
  $('timeBar').firstElementChild.textContent='Свернуть'
  const fitTools=fit.querySelector('.pane'),props=make('aside','pane wbFit')
  const start=$('fitAsset')
  props.append(make('h3','','Свойства экипировки'))
  while(start.nextSibling)props.append(start.nextSibling)
  fit.append(props)
  const fitBack=button('Графика и клипы',()=>fitView(false))
  fitTools.prepend(fitBack)
  for(const id of ['hero','targetHero','slot','pose']){
   for(let o of $(id).options){
    o.value=o.value
    o.text=state.data.characters[o.value]?.name||({right:'Правая рука',left:'Левая рука',neck:'Шея',head:'Голова',chest:'Грудь',belt:'Пояс',ring1:'Кольцо 1',ring2:'Кольцо 2',idle:'Стойка',walk:'Ходьба',guard:'Защита',attack:'Атака'})[o.value]||o.value
   }
  }
  $('tabRight').onclick=()=>fit.style.display==='none'?fold('Right'):props.hidden=!props.hidden
  $('tabLeft').onclick=()=>fit.style.display==='none'?fold('Left'):fitTools.hidden=!fitTools.hidden
  update();setLayout()
 }
 return {install,properties,labels,validFrame,update}
})()
