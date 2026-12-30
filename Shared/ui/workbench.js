'use strict'
// Only the two authoring workspaces load this module. Controls keep their original commands.
const Workbench=(()=>{
 const make=(tag,cls='',text='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
 function button(text,fn,c=''){
  const b=make('button',c,text);b.type='button'
  b.onclick=e=>{e.stopPropagation();close();Promise.resolve().then(()=>fn(e)).catch(fail)}
  return b
 }
 function close(except){for(const v of document.querySelectorAll('.wbMenu[open]'))if(v!==except)v.open=false}
 function menu(label,items){
  const d=make('details','wbMenu'),s=make('summary','',label+' ▾'),list=make('div','wbList')
  list.append(...items.filter(Boolean));d.append(s,list)
  d.ontoggle=()=>{if(d.open){close(d);list.style.left='0';let dx=innerWidth-list.getBoundingClientRect().right-10;if(dx<0)list.style.left=dx+'px'}}
  d.addEventListener('click',e=>{if(e.target.closest('button'))d.open=false})
  return d
 }
 document.addEventListener('pointerdown',e=>close(e.target.closest('.wbMenu')))
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const s=document.querySelector('.wbMenu[open] summary');close();s?.focus()}})
 function top({pick,add,save,keys,help,extra=[],tail=[]}){
  document.body.classList.add('wb')
  let bar=make('nav','wbTop'),project=button('О проекте',()=>popup('Проект','<p>'+h(state.app)+'</p><p>'+h(state.path)+'</p><p>'+h($('status').innerText||$('status').textContent)+'</p>'))
  bar.append(menu('Файл',[button('Открыть проект…',()=>connect()),button('Обновить',()=>refresh(true)),...extra,button('Проверить совместимость',diagnose),project]),...pick,add,menu('Сохранить',save),menu('Клавиши',keys.map(([a,b])=>{let l=make('div','wbKey');l.append(make('kbd','',a),make('span','',b));return l})),button('?',()=>popup('Как пользоваться',help),'wbHelp'),...tail)
  bar.querySelector('.wbHelp').title='Справка'
  return bar
 }
 function group(parent,label,children){let v=make('div','wbGroup');v.append(make('b','',label),...children);parent.append(v);return v}
 function advanced(el,title='Дополнительно'){let d=make('details','wbAdvanced');d.append(make('summary','',title),el);return d}
 new MutationObserver(()=>{
  if(!$('modal').open||$('modal').querySelector('.wbClose'))return
  const x=button('×',()=>$('modal').close(),'wbClose');x.setAttribute('aria-label','Закрыть окно');$('subject').append(x)
 }).observe($('modal'),{attributes:true,attributeFilter:['open'],subtree:true,childList:true})
 return {make,button,menu,top,group,advanced}
})()
