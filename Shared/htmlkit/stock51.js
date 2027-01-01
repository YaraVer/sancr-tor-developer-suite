'use strict'
// One library component for iso and grid3d, with host-specific data and history.
const Stock51=(()=>{
 const e=x=>String(x??'').replace(/[<>"'&]/g,t=>'&#'+t.charCodeAt(0)+';'),$=k=>document.getElementById('st51'+k)
 const label=o=>o.title+' · '+o.x+', '+o.y,uid=()=> 's_'+crypto.randomUUID().replaceAll('-','')
 const input=(k,name,v,type='text')=>`<label>${name} <input id="st51${k}" type="${type}" value="${e(v)}"></label>`
 const check=(k,name,on)=>`<label><input id="st51${k}" type="checkbox" ${on?'checked':''}> ${name}</label>`
 const options=(xs,k)=>xs.map(t=>`<option value="${e(t.id)}" ${t.id===k?'selected':''}>${e(t.name||t.id)}${t.baseId?' · вариант':''}</option>`).join('')
 function make(v,pt,n=1,noImage=false,box=false){
  return {id:uid(),area:pt.area,x:pt.x,y:pt.y,z:0,kind:box?'container':'pickup',title:box?'Сундук':v.name,once:true,noImage,gold:0,empty:'Пусто',rows:[{id:uid(),item:v.id,qty:n}],require:'',setFlag:''}
 }
 function instance(c){
  const {grid,at,dialog,change,close,base,data}=c
  const pack=(area=at().area)=>{
   const stock=base()
   return stock.concat(data().variants.filter(v=>v.area===area).map(v=>({...stock.find(t=>t.id===v.baseId),...v.overrides,id:v.id,baseId:v.baseId})))
  }
  function apply(key,obj){
   close()
   change(s=>{let i=s[key].findIndex(x=>x.id===obj.id);if(i<0)s[key].push(obj);else s[key][i]=obj})
  }
  function variant(t){
   const b=base().find(o=>o.id===(t.baseId||t.id)),v=data().variants.find(x=>x.id===t.id)||{id:uid(),area:at().area,baseId:b.id,overrides:{}}
   const diff=v.overrides,fields={name:'Название',...grid?{}:{description:'Описание',image:'Рисунок',author:'Автор',pages:'Книга или записка',readFlag:'Флаг чтения',craftFlag:'Флаг рецепта'}}
   for(let [k,n] of Object.entries(grid?{d:'Урон',a:'Броня',h:'Здоровье'}:{damage:'Урон',defense:'Защита'}))if(typeof b[k]==='number')fields[k]=n
   const r=diff.recipe
   const html=Object.entries(fields).map(([k,n])=>`<p>${k==='pages'?'<label>'+n+'<textarea id="st51pages" rows="6">'+e(diff.pages)+'</textarea></label>':input(k,n,diff[k],typeof b[k]==='number'?'number':'text')} <small>${e(b[k])}</small></p>`).join('')
   dialog('Вариант · '+b.name,'<p>Пустые поля наследуются. Изменения действуют только в этой локации.</p>'+html+(grid?'':`<div id="st51suggest"></div><details ${r?'open':''}><summary>Комбинирование</summary>${check('recipe','Рецепт',!!r)}<p>Расход <select id="st51need">${options(base(),r?.need)}</select>${input('amount','Штук',r?.amount??1,'number')}</p>Результат <select id="st51result">${options(base(),r?.result)}</select></details>`),[['Применить',()=>{
    let overrides={}
    for(let k in fields)if($(k).value!=='')overrides[k]=typeof b[k]==='number'?+$(k).value:$(k).value
    if(!grid&&$('recipe').checked)overrides.recipe={need:$('need').value,result:$('result').value,amount:+$('amount').value}
    apply('variants',{...v,overrides});if(!grid)c.reopen()
   }]])
   if(!grid){
    function suggest(){
     $('suggest').replaceChildren()
     for(const k of c.suggest(b,$('name').value)){
      const opt=document.createElement('button');opt.innerHTML=c.icon(k)+' '+e(k.split('/').pop());opt.title=k
      opt.onclick=()=>{$('image').value=k};$('suggest').append(opt)
     }
    }
    $('name').oninput=suggest;suggest()
   }
  }
  function form(item){
   let o=structuredClone(item),box=o.kind==='container',xs=pack(o.area)
   const actions=[['Применить',()=>{
    collect();for(let k of ['x','y','z'])o[k]=+$(k).value
    for(let k of ['title','require','setFlag','empty'])o[k]=$(k).value
    o.gold=+$('gold').value;o.once=$('once').checked;o.noImage=$('no').checked
    if(!o.title.trim()||o.rows.some(v=>!Number.isInteger(v.qty)||v.qty<=0||v.qty>999)||!o.rows.length&&!o.gold)return alert('Укажите название и количество от 1 до 999.')
    apply('objects',o)
   }]]
   if(data().objects.some(t=>t.id===o.id)){
    if(grid)actions.push(['Показать',()=>{close();c.focus(o)}])
    actions.push(['Удалить',()=>{if(confirm('Убрать это размещение с карты?')){close();change(s=>s.objects=s.objects.filter(v=>v.id!==o.id))}}])
   }
   const order=(i,n)=>{collect();const j=i+n;if(j>=0&&j<o.rows.length){o.rows.splice(j,0,o.rows.splice(i,1)[0]);list()}}
   dialog(box?'Содержимое контейнера':'Свойства предмета',`${input('title','Название',o.title)}<p>${input('x','X',o.x,'number')}${input('y',grid?'Z':'Y',o.y,'number')}${input('z','Высота',o.z,'number')}</p><div id="st51rows"></div><div ${box?'':'hidden'}><button id="st51add">Добавить предмет</button>${input('gold','Золото',o.gold,'number')}${input('empty','Пустой',o.empty)}${check('once','Однократно',o.once)}</div>${check('no',grid?'Без модели предмета':'Без рисунка',o.noImage)}<details><summary>Связи с заданием</summary>${input('require','Нужен флаг',o.require)}${input('setFlag','Установить при получении',o.setFlag)}<p>${e(o.id)}</p></details>`,actions)
   function collect(){o.rows.forEach((r,i)=>{r.item=$('id'+i).value;r.qty=+$('qty'+i).value})}
   function list(){
    $('rows').innerHTML=o.rows.map((r,i)=>`<p><select id="st51id${i}">${options(xs,r.item)}</select>${input('qty'+i,'Количество',r.qty,'number')}${box?'<button id="st51up'+i+'">↑</button><button id="st51down'+i+'">↓</button><button id="st51del'+i+'">Удалить</button>':''}</p>`).join('')
    if(box)o.rows.forEach((r,i)=>{$('up'+i).onclick=()=>order(i,-1);$('down'+i).onclick=()=>order(i,1);$('del'+i).onclick=()=>{collect();o.rows.splice(i,1);list()}})
   }
   list();$('add').onclick=()=>{collect();o.rows.push({id:uid(),item:xs[0].id,qty:1});list()}
  }
  function library(root){
   const xs=pack()
   root.innerHTML=`<h3>Предметы</h3><select id="st51cat"><option value="">Все категории</option>${options([...new Set(xs.map(t=>t.category).filter(Boolean))].map(id=>({id})))}</select>${input('q','Поиск','')}<p>${input('n','Количество',1,'number')}${check('blank',grid?'Без модели':'Без рисунка',false)}</p><p id="st51place"></p><div id="st51list"></div>`
   position(at())
   function paint(){
    let cat=$('cat').value,q=$('q').value.trim().toLowerCase()
    $('list').replaceChildren()
    for(const t of xs)if((!cat||t.category===cat)&&JSON.stringify(t).toLowerCase().includes(q)){
     const row=document.createElement('div')
     row.style='border-top:1px solid #576761;padding:8px 0'
     row.innerHTML=(c.icon?.(t.image)||'')+'<strong>'+e(t.name)+'</strong> <small>'+e(t.category)+(t.baseId?' · вариант':'')+'</small><br>'
     function add(name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;row.append(b)}
     let drop=box=>form(make(t,at(),+$('n').value,$('blank').checked,box))
     add('Разместить',()=>drop(false));add('В контейнер',()=>drop(true))
     if(c.brush)add('Кисть',()=>{const n=+$('n').value;if(Number.isInteger(n)&&n>0&&n<=999)c.brush(t,n,$('blank').checked)})
     add(t.baseId?'Изменить вариант':'Вариант',()=>variant(t))
     if(!t.baseId&&c.editBase)add('Шаблон',()=>c.editBase(t.id))
     $('list').append(row)
    }
   }
   $('q').oninput=$('cat').onchange=paint;paint()
  }
  function position(v){if($('place'))$('place').textContent='Точка '+v.x+', '+v.y+(grid?' · уровень '+(v.area+1)+'. Выберите место щелчком по сцене.':'')}
  return {library,position,pack,edit:id=>form(data().objects.find(o=>o.id===id)),form}
 }
 return {instance,make,label}
})()
