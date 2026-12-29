// --- обучение ---
const TOUR=[
['header summary','Файл','Здесь имя карты, открытие карты из папки maps или из любого файла, открытие и закрытие игры, экспорт в PNG.<br>Карта (JSON) — ваша заготовка. Игра (HTML) — сама игра с комнатами.'],
['#sizes','Вид и размеры','Список слева выбирает изометрию или вид сверху. «Размеры»: ширина и высота карты и клетки, применить к текущей или создать новую.'],
['[data-t=brush]','Рисование','Кисть ставит выбранный ассет, ластик стирает, заливка закрашивает область, пипетка берёт ассет с карты. Размер кисти задаётся ниже.'],
['[data-t=select]','Объекты','«Выбрать»: щёлкните по объекту и перетащите его. С Alt он двигается плавно. Delete удаляет.'],
['[data-t=cut]','Сетка','На своей карте «Вырез» убирает клетки, «Вернуть» восстанавливает. В игре эти кнопки блокируют и разблокируют клетки. Shift + щелчок обрабатывает всю область.'],
['#gadd','Ассеты','Положите картинки в папку внутри assets, нажмите «Обновить ассеты», затем «+ Добавить группу» и укажите: тайлы или объекты. При запуске двойным щелчком сначала «Выбрать папку».'],
['#layers','Слои','Тайловые слои для пола, объектные для предметов. Глаз скрывает слой, стрелка меняет порядок, крестик удаляет. На скрытом слое рисовать нельзя.'],
['#c','Поле','Колесо меняет масштаб, правая кнопка с перетаскиванием двигает карту. Ctrl+C и Ctrl+V копируют объект, Ctrl+Z отменяет.'],
['#layers','Геометрия объекта','Левый щелчок по объекту показывает под слоями X, Y, высоту, ширину, наклон, разворот по стене, отражение и проходимость.'],
['#c','Свойства объекта','Короткий правый щелчок по объекту открывает меню: свойства, дублировать, удалить. В свойствах игры через «+ Добавить» назначается переход или содержимое. Переходы обведены синим, тайники оранжевым.'],
['#gopen','Работа с игрой','«Файл» → «Открыть игру (HTML)», затем выберите локацию сверху. «+ Добавить локацию» берёт комнату из JSON. К новой локации не забудьте настроить переход.'],
['#save','Сохранение','«Сохранить»: карту в папку maps, карту в выбранное место или игру. Ctrl+S сохраняет то, с чем вы работаете. Игру лучше сохранять в копию, не поверх оригинала.']];
let step=0;
function endTour(){$('tour').hidden=true;document.querySelectorAll('.hl').forEach(e=>e.classList.remove('hl'));document.querySelectorAll('header details').forEach(d=>d.open=false)}
function showStep(n){endTour();step=n;const[q,title,text]=TOUR[n],el=document.querySelector(q),box_=$('tour');
 // пункт внутри меню: меню раскрывается, чтобы его было видно
 const d=el.closest('header details');if(d)d.open=true;el.scrollIntoView({block:'nearest'});el.classList.add('hl');
 $('ht').textContent=title;$('hp').innerHTML=text;$('hn').textContent=(n+1)+' / '+TOUR.length;$('hprev').disabled=!n;$('hnext').textContent=n==TOUR.length-1?'Готово':'Далее';box_.hidden=false;
 const r=(d?d.querySelector('div'):el).getBoundingClientRect(),W=box_.offsetWidth,H=box_.offsetHeight;
 let x=r.right+12,y=r.top;if(el==cv){x=r.left+16;y=r.top+16}else if(x+W>innerWidth){x=r.left-W-12}if(x<8){x=8;y=r.bottom+12}
 box_.style.left=x+'px';box_.style.top=Math.max(8,Math.min(y,innerHeight-H-8))+'px'}
$('help').onclick=()=>showStep(0);$('hx').onclick=endTour;$('hprev').onclick=()=>showStep(step-1);$('hnext').onclick=()=>step==TOUR.length-1?endTour():showStep(step+1);
addEventListener('keydown',e=>{if(e.key=='Escape'&&!$('tour').hidden)endTour()});
// щелчки по окну обучения не должны закрывать раскрытое меню
$('tour').addEventListener('pointerdown',e=>e.stopPropagation(),true);
