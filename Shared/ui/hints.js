'use strict'
;(()=>{
 const explanations={
  locked:'Вариант ответа намеренно заперт: нужное игровое действие еще не реализовано, поэтому игрок не может его выбрать',
  action:'У этого ответа есть условие, но нет кода, который выполняет действие ancestor_memory (память предков). Не удаляйте условие. Чтобы открыть вариант, программист должен сначала написать действие и проверить граф тестом tests/graph.js',
  legacy:'Прежний тайловый редактор карт. Нужен для карт старого формата и открывается отдельно от нового редактора локаций',
  adapters:'Подключение правил совместимости для других версий игры. Для обычной работы с 3.4 не нужно'
 }
 const tip=document.createElement('div')
 tip.id='help50';tip.role='tooltip';tip.hidden=true
 tip.style.cssText='position:fixed;max-width:min(390px,90vw);border:1px solid #d5b459;color:#fff4d5;background:#16241f;box-shadow:0 6px 24px #0008;padding:10px 12px;font:14px/1.45 "Segoe UI",sans-serif;z-index:5000;pointer-events:none;white-space:normal'
 let anchor
 const hide=()=>{if(anchor){anchor.removeAttribute('aria-describedby');anchor=null}tip.hidden=true}
 function show(e){
  const n=e.target.closest?.('[data-help]')
  if(!n||!Object.hasOwn(explanations,n.dataset.help))return
  hide();anchor=n
  const host=n.closest('dialog')||document.body
  host.append(tip);tip.textContent=explanations[n.dataset.help];tip.hidden=false
  n.setAttribute('aria-describedby',tip.id)
  tip.style.left='0px';tip.style.top='0px'
  const r=n.getBoundingClientRect()
  tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-8,r.left))+'px'
  tip.style.top=Math.max(5,r.bottom+8+tip.offsetHeight>innerHeight?r.top-tip.offsetHeight-7:r.bottom+7)+'px'
 }
 for(const t of ['focusin','pointerover'])document.addEventListener(t,show)
 for(const t of ['focusout','pointerout'])document.addEventListener(t,e=>{if(anchor?.contains(e.target)&&!anchor.contains(e.relatedTarget))hide()})
 for(const t of ['resize','scroll','click','close'])window.addEventListener(t,hide,true)
 window.addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
 const css=document.createElement('style')
 css.textContent='[data-help]:not(button){cursor:help;text-decoration:underline dotted #b9b081;text-underline-offset:3px}[data-help]:focus-visible{outline:2px solid #e6bf60;outline-offset:2px}'
 document.head.append(css)
 // Dynamic reports use the same verified diagnostic as the dashboard.
 new MutationObserver(()=>{
  if(anchor&&!anchor.isConnected)hide()
  for(let n of document.querySelectorAll('#issues summary:not([data-help]),.ea small:not([data-help]),.qwarn:not([data-help])')){
   if(!n.textContent.includes('ST-LOCKED'))continue
   n.dataset.help='locked';n.tabIndex=0
   let msg=n.parentElement.querySelector('p')
   if(msg?.textContent.includes('!ancestor_memory без обработчика')){msg.dataset.help='action';msg.tabIndex=0}
  }
 }).observe(document.body,{childList:true,subtree:true})
})()
