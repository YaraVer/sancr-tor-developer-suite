// Same lens over the conversation, including intro and live F8 preview.
;(()=>{
 let view
 const send=(type,payload)=>parent.postMessage({sancr:1,type,payload},'*')
 addEventListener('load',()=>{
  document.documentElement.style.height='100%'
  document.body.style.height='100%';document.body.style.transformOrigin='0 0'
  view=new ViewportController(document.documentElement,c=>{
   document.body.style.transform=c.k===1&&c.x===0&&c.y===0?'':`translate(${c.x}px,${c.y}px) scale(${c.k})`
   send('scale',{x:c.x,y:c.y,k:c.k})
  },()=>({width:innerWidth,height:innerHeight,x:innerWidth/2,y:innerHeight/2}),{skip:e=>!!e.target.closest?.('#feed,.answers,.scroll,.authorbox')&&e.type==='wheel'&&e.target.closest('#feed,.answers,.scroll,.authorbox').scrollHeight>e.target.closest('#feed,.answers,.scroll,.authorbox').clientHeight})
  send('terms',{source:terms.source,keys:Object.keys(glossary)})
 })
 // Inline attribution editor lives only in the SancrText preview.
 const rowAt=k=>k.split('/').slice(1,-1).reduce((a,n)=>a[n],D)
 const pathOf=n=>n?.closest?.('p')?.querySelector('[data-author]')?.dataset.author
 const isLine=k=>/^\/(scenario\/[^/]+\/lines|episodes\/episodes\/\d+\/beats)\/\d+\/text$/.test(k||'')
 let panel=null,line='',before,chosen='',pending=null
 const stop=e=>{e.preventDefault();e.stopImmediatePropagation()}
 const active=()=>document.body?.classList.contains('editing')
 const close=()=>{panel?.remove();panel=null;line=''}
 const selection=()=>document.querySelector('#feed .picked')?.dataset.author
 function reveal(k){
  if(!isLine(k)||!S?.talk)return
  const page=passages(S.talk).findIndex(rows=>rows.some(r=>r.authorPath===k))
  if(page>=0&&page!==S.talk.textPage){S.talk.textPage=page;showTalk()}
  window.rebindSancrLine?.(k)
 }
 function update(cmd,fields={}){
  send('inlineAttr',{key:line,cmd,...fields})
 }
 function linkControls(){
  const row=rowAt(line),links=panel.querySelector('nav')
  links.replaceChildren()
  for(const match of row.text.matchAll(new RegExp(terms.source,'giu'))){
   const at=match.index,word=match[0],linked=!row.plainTerms?.some(v=>v.at===at&&v.word===word)
   const b=document.createElement('button')
   b.dataset.at=at;b.dataset.on=linked?'1':'0'
   b.textContent=word+' · '+(linked?'Удалить связь':'Вернуть связь')
   links.append(b)
  }
  links.hidden=!links.children.length
 }
 function openLine(k,at){
  if(!isLine(k)||!active()||document.querySelector('.authorbox'))return
  close();line=k;chosen=k
  window.rebindSancrLine?.(k);send('selected',k)
  const row=rowAt(k)
  panel=document.createElement('section');panel.id='inlineAttribution'
  panel.style.cssText='position:fixed;z-index:2147483647;top:10px;left:12px;width:min(470px,95vw);max-height:44vh;overflow:auto;pointer-events:auto;background:#152733;color:#eedfc5;padding:12px;border:1px solid #d5ab61;border-radius:8px;font:14px/1.5 system-ui;box-shadow:0 6px 24px #0008'
  panel.innerHTML='<style>#inlineAttribution button,#inlineAttribution input{margin:3px;padding:5px 8px;border:1px solid #6d807d;border-radius:4px;background:#243a40;color:#fff;font:inherit;user-select:text}#inlineAttribution :focus{outline:2px solid #f5ca75}#inlineAttribution input{background:#101a24;width:48%}#inlineAttribution nav:not([hidden]){display:flex;flex-wrap:wrap}</style><b>Имя говорящего</b> <input aria-label="Имя говорящего" placeholder="Без имени"><nav></nav><button data-act="clear">Убрать имя</button><button data-act="narrator">Без говорящего</button><button data-act="close">Готово</button>'
  const name=panel.querySelector('input')
  name.maxLength=250;name.disabled=row.speaker==='narrator'
  for(const n of panel.querySelectorAll('[data-act=clear],[data-act=narrator]'))n.disabled=name.disabled
  before=row.speakerDisplay
  name.value=before??(name.disabled?'':nameOf(row.speaker))
  name.oninput=()=>update('name',{name:name.value})
  name.onfocus=()=>before=rowAt(k).speakerDisplay
  document.body.append(panel);linkControls()
  if(at!=null||name.disabled)(panel.querySelector('[data-at="'+at+'"]')||panel.querySelector('nav button')||panel.lastElementChild).focus()
  else{name.focus();name.select()}
 }
 function activate(b){
  if(!b||b.disabled)return
  const el=panel.querySelector('input')
  if(b.dataset.act==='clear'){el.focus();el.value='';update('name',{name:''})}
  else if(b.dataset.act==='narrator'){update('unassign');close()}
  else if(b.dataset.act==='close')close()
  else if(b.dataset.at!=null){
   const r=rowAt(line),at=+b.dataset.at,word=[...r.text.matchAll(new RegExp(terms.source,'giu'))].find(x=>x.index===at)?.[0]
   if(word){pending=at;update('link',{at,word,disable:b.dataset.on==='1'})}
  }
 }
 addEventListener('keydown',e=>{
  if(!active())return
  if(e.key==='F8'){close();return}
  if(panel){
   const el=panel.querySelector('input'),b=e.target.closest('button')
   if(e.key==='Escape'){
    stop(e)
    if(e.target===el&&el.value!==(before??nameOf(rowAt(line).speaker)))update('cancelName',{name:before})
    close();return
   }
   if(e.ctrlKey&&['KeyS','KeyZ','KeyY'].includes(e.code)){
    stop(e);send(e.code==='KeyS'?'save':e.code==='KeyY'||e.shiftKey?'redo':'undo');close();return
   }
   if(e.key==='Tab'){
    const a=[...panel.querySelectorAll('input:enabled,button:enabled')],i=a.indexOf(e.target)+(e.shiftKey?-1:1)
    if(a[i]){stop(e);a[i].focus();return}
    close();return
   }
   if(e.target===el&&e.ctrlKey&&e.key==='Delete'){stop(e);update('unassign');close();return}
   if(b&&['Delete','Backspace'].includes(e.key)){stop(e);if(!e.repeat&&b.dataset.on==='1')activate(b);return}
   if(e.key==='Enter'){stop(e);if(b)activate(b);else close();return}
   e.stopImmediatePropagation();return
  }
  const k=selection()
  if(!isLine(k)||document.querySelector('.authorbox'))return
  if(e.key==='Tab'&&!e.shiftKey&&!e.ctrlKey&&chosen!==k&&rowAt(k).speaker!=='narrator'){stop(e);openLine(k)}
  else if(e.ctrlKey&&e.code==='KeyI'){stop(e);openLine(k)}
  else if(['Delete','Backspace'].includes(e.key)&&!e.repeat&&rowAt(k).speaker!=='narrator'){
   stop(e);openLine(k);const input=panel.querySelector('input');input.value='';update('name',{name:''})
  }else if(e.key==='Tab')chosen=''
 },true)
 for(const type of ['pointerdown','pointerup','click','dblclick'])addEventListener(type,e=>{
  if(!active())return
  if(panel?.contains(e.target)){
   e.stopImmediatePropagation()
   if(type==='click'&&e.target.closest('button')){e.preventDefault();activate(e.target.closest('button'))}
   return
  }
  if(type!=='click')return
  if(panel)close()
  const n=e.target.closest('#feed p strong,#feed p u'),k=pathOf(n)
  if(!isLine(k)||document.querySelector('.authorbox'))return
  stop(e)
  let at=null
  if(n.tagName==='U'){
   const span=n.closest('[data-author]'),range=document.createRange()
   range.selectNodeContents(span);range.setEndBefore(n)
   const part=passages(S.talk)[S.talk.textPage||0]?.find(r=>r.authorPath===k)
   at=(part?.partOffset||0)+range.toString().length
  }
  openLine(k,at)
 },true)
 addEventListener('message',e=>{
  if(e.source!==parent||e.data?.sancr!==1)return
  if(e.data.type==='edit')close()
  if(e.data.type==='highlight'||e.data.type==='reveal'){close();reveal(e.data.payload)}
 })


 const original=new Map()
 addEventListener('message',e=>{
  if(e.source!==parent||e.data?.sancr!==1)return
  let {type,payload:v}=e.data
  if(type==='view')view?.command(v)
  if(type==='captions'){
   const k=line||selection()
   for(let path of new Set([...original.keys(),...Object.keys(v)])){
    let row=path.split('/').slice(1,-1).reduce((a,k)=>a[k],D)
    if(!original.has(path))original.set(path,{speaker:row.speaker,speakerDisplay:row.speakerDisplay,plainTerms:row.plainTerms})
    for(let k of ['speaker','speakerDisplay','plainTerms']){
     const value=v[path]?.[k]??original.get(path)[k]
     if(value===undefined)delete row[k];else row[k]=value
    }
   }
   if(S?.talk){
    Tooltip.hide();showTalk();if(k)window.rebindSancrLine?.(k)
    if(panel){
     const key=pending??document.activeElement?.dataset.at
     linkControls()
     if(key!=null)panel.querySelector('[data-at="'+key+'"]')?.focus()
     pending=null
    }
   }
  }
 })
})()

;new MutationObserver(records=>{
 for(const change of records)for(const el of change.addedNodes){
  if(el.nodeType===1&&el.matches('.authorbox')&&el.firstChild?.nodeType===3)el.firstChild.data='Правка текста'
 }
}).observe(document.documentElement,{subtree:true,childList:true})
