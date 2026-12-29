let textKey='/scenario/awake/lines/0/text',keys=[],view='scenario',query='',showing=true
editor=true
const val=k=>P.text?.[k]??state.text[k]
function listText(){if($('section'))$('section').value=view}
function showText(){
 if(!keys.includes(textKey))textKey=keys[0]
 if(!textKey)return
 const k=textKey,a=k.split('/'),native=R.writable.includes(a[1]),line=k.match(/^\/scenario\/([^/]+)\/lines\/(\d+)\/text$/)
 $('field').innerHTML=`<textarea id="edit" aria-label="Выбранный текст" rows="5" ${native?'':'disabled'}>${h(val(k))}</textarea><div id="count"></div>`
 function count(){let v=$('edit').value;$('count').innerHTML='<span class="'+(!v.trim()||v.length>350?'bad':'muted')+'">'+v.length+' зн. '+(!v.trim()?'· пустая строка':v.length>350?'· проверьте переносы и страницы':'')+'</span>'}
 let initial
 $('edit').onfocus=()=>initial=clone(P)
 $('edit').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();change(p=>{for(let k in p)delete p[k];Object.assign(p,initial)})}}
 $('edit').oninput=e=>{
  editWords({[k]:e.target.value})
  count();listText();drawTerms()
 };$('edit').onchange=()=>sync()
 count();listText();drawCaption()
}
function editWords(pairs){
 const stack=undo.slice(),old=clone(P)
 for(const [k,v] of Object.entries(pairs))if(typeof v==='string'&&val(k)!==v)anchorTerms(val(k),v,k)
 patchText(pairs)
 if(str(old)!==str(P))undo=stack.concat([old]).slice(-50)
}
function textImport(){
 popup('Поддерживаемые сборки',`<input type="file" id="htmlInput" accept=".html"><p>Bridge 1 — извлечение текстовых полей. Подлинный исходный HTML 3.4 без Bridge сверяется по SHA-256. Для старого формата откройте отдельный редактор.</p><a href="legacy.html" target="_blank" rel="noopener">SancrText Legacy · script#data-dialogues</a>`)
 $('htmlInput').onchange=async e=>{
  const file=e.target.files[0],doc=new DOMParser().parseFromString(await file.text(),'text/html'),b=doc.querySelector('template#sancr-snapshot')
  if(!b){
   const digest=await hex(await file.arrayBuffer())
   return report('Формат HTML',digest===R.manifest.baselineSha256?'Эталон 3.4 до Bridge. Используйте подключённую версию с Bridge.':doc.querySelector('script#data-dialogues')?'Legacy HTML. Откройте через SancrText Legacy.':'Нет контракта или data-dialogues. Исполняемый код не разбирается.')
  }
  const x=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b.content.textContent),c=>c.charCodeAt(0))))
  if(x.info.projectId!==R.manifest.projectId||x.info.bridgeApiVersion!==R.manifest.bridgeApiVersion)throw Error('Другой проект или API')
  let pairs=Object.fromEntries(Object.entries(x.text).filter(([k,v])=>keys.includes(k)&&state.text[k]!==v&&typeof v==='string'&&x.info.dataSchemaVersion[k.split('/')[1]]===R.manifest.dataSchemaVersion[k.split('/')[1]]))
  editWords(pairs);$('modal').close();showText();save()
 }
}
start=()=>{
 keys=Object.keys(state.text).filter(k=>!/^\/(maps|items)\//.test(k));if(!keys.length){root.innerHTML='Нет доступных текстов';return}
 root.innerHTML=`<div class="center" style="height:100%">
 <div class="tools" id="reading48"><div id="textSide"><button onclick="textImport()">Из HTML</button><input type="hidden" id="section"></div>
 <button class="primary" onclick="send('edit');$('game').focus()">Правка в игре · F8</button>
 <details id="selection48"><summary>Выбранный текст</summary><div id="field"></div></details>
 ${viewKeys()}</div>${frame()}</div>`
 showText()
}
afterChange=()=>{showText();sync();send("captions",P.captions||{})}
gameReady=()=>{showText();sync();send("captions",P.captions||{})}

// Per-occurrence overrides belong to a line, never to the character or global glossary.
let termSource='',globalTerms=[],priorEdit=null
const cameraView={command:v=>send('view',v)}
const canCaption=k=>/^\/(scenario\/[^/]+\/lines|episodes\/episodes\/\d+\/beats)\/\d+\/text$/.test(k)
function captionRow(k=textKey){return {...get(state.data,k.slice(0,-5)),...P.captions?.[k]}}
function patchCaption(values,k=textKey){
 const base=get(state.data,k.slice(0,-5))
 if(!canCaption(k)||!R.writable.includes(k.split('/')[1]))return
 change(p=>{
  const entry=(p.captions??={})[k]??={}
  for(let [field,v] of Object.entries(values)){
   if(str(v)===str(base[field]??(field==='plainTerms'?[]:undefined)))delete entry[field]
   else entry[field]=v
  }
  if(!Object.keys(entry).length)delete p.captions[k]
  if(!Object.keys(p.captions).length)delete p.captions
 },false)
 send('captions',P.captions||{});listText()
}
function focusLine(k){
 if(!keys.includes(k)||textKey===k)return
 textKey=k;view=k.split('/')[1];showText()
}
function linkPatch(k,at,word,disable){
 const current=val(k)
 if(current.slice(at,at+word.length)!==word)return say('Положение слова изменилось. Выберите его заново.',true)
 const items=captionRow(k).plainTerms||[]
 const rest=items.filter(v=>v.at!==at||v.word!==word)
 if(disable&&rest.length===items.length)patchCaption({plainTerms:[...items,{at,word}]},k)
 if(!disable&&rest.length!==items.length)patchCaption({plainTerms:rest},k)
}
function drawTerms(){
 if(!$('links')||!termSource)return
 const row=captionRow(),text=val(textKey),refs=[...text.matchAll(new RegExp(termSource,'giu'))]
 $('links').innerHTML=refs.length?'<small>Связи с глоссарием</small><br>':''
 for(const ref of refs){
  const at=ref.index,word=ref[0],items=row.plainTerms||[],off=items.some(v=>v.at===at&&v.word===word)
  const b=document.createElement('button');const base=globalTerms.find(x=>x.toLowerCase()===ref[1].toLowerCase())||ref[1]
  b.textContent=(off?'○ ':'↗ ')+word+(word!==base?' ('+base+')':'')+' · '+(off?'Вернуть связь':'Удалить связь');b.title=off?'Восстановить ссылку':'Delete или Backspace — оставить обычный текст'
  b.className=off?'off':'';b.dataset.at=at
  const toggle=()=>{
   linkPatch(textKey,at,word,!off)
   drawTerms();$('links').querySelector('[data-at="'+at+'"]')?.focus()
  }
  b.onclick=toggle
  b.onkeydown=e=>{
   if(['Delete','Backspace'].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat&&!off)toggle()}
   if(e.key==='Enter'&&!e.ctrlKey){e.preventDefault();$('edit').focus();$('edit').setSelectionRange(at,at+word.length)}
   if(e.key==='Escape')$('edit').focus()
  }
  $('links').append(b)
 }
}
function unassign(k){
 if(!confirm('Снять атрибуцию только этой реплики? В ней speaker станет narrator. Исходная карточка персонажа сохранится.'))return
 patchCaption({speaker:'narrator',speakerDisplay:''},k);showText()
}
function drawCaption(){
 if(!canCaption(textKey))return
 const row=captionRow(),id=row.speaker
 if(!id||id==='narrator')return
 const named=id!=='narrator'
 $('count').insertAdjacentHTML('afterend',`<section id="captionTools"><label>Имя говорящего<input id="speakerName" ${named?'':'disabled hidden'} placeholder="Без подписи" value="${h(row.speakerDisplay??(named?state.data.characters[id]?.name||'':''))}"></label><div id="links"></div>${named?'<nav id="captionActs"><button id="clearName" title="Оставить ID персонажа и скрыть подпись этой реплики">Убрать имя</button><button id="noActor" title="Заменить говорящего только у этой реплики на narrator">Без говорящего</button></nav>':''}</section>`)
 if(named){
  $('clearName').onclick=()=>{patchCaption({speakerDisplay:''});$('speakerName').value='';$('speakerName').focus()}
  $('noActor').onclick=()=>unassign(textKey)
 }
 let el=$('speakerName')
 el.oninput=()=>patchCaption({speakerDisplay:el.value})
 el.onfocus=()=>priorEdit={value:el.value,display:captionRow().speakerDisplay}
 el.onkeydown=e=>{
  if(e.ctrlKey&&e.key==='Delete'){e.preventDefault();unassign(textKey);return}
  if(e.key==='Escape'){e.preventDefault();el.value=priorEdit.value;patchCaption({speakerDisplay:priorEdit.display});el.blur()}
  if(e.key==='Enter'&&!e.ctrlKey){e.preventDefault();$('links').querySelector('button')?.focus()}
 }
 drawTerms()
 if(!R.writable.includes(textKey.split('/')[1])||!ready)$('captionTools').inert=true
}
addEventListener('message',e=>{
 if(!$('game')||e.source!==$('game').contentWindow||e.data?.sancr!==1)return
 const {type,payload:v}=e.data
 if(type==='selected'&&ready)focusLine(v)
 if(type==='inlineAttr'&&ready&&canCaption(v?.key||'')&&keys.includes(v.key)){
  focusLine(v.key)
  if(v.cmd==='cancelName')patchCaption({speakerDisplay:v.name},v.key)
  if(v.cmd==='name'&&typeof v.name==='string')patchCaption({speakerDisplay:v.name},v.key)
  if(v.cmd==='link')linkPatch(v.key,v.at,v.word,v.disable)
  if(v.cmd==='unassign')unassign(v.key)
  showText()
 }
 if(e.data.type==='terms'){termSource=e.data.payload.source;globalTerms=e.data.payload.keys;drawTerms()}
 if(e.data.type==='scale')$('viewScale').textContent=Math.round(100*e.data.payload.k)+'%'
})
addEventListener('keydown',e=>{
 if($('modal').open)return
 if(e.key==='F8'&&!document.querySelector('#qcanvas')){
  e.preventDefault();send('edit');$('game').focus();return
 }
 let z=ViewportController.keys(e)
 if(z){e.preventDefault();cameraView.command(z);return}
 if(e.ctrlKey&&e.key==='Enter'){e.preventDefault();save();return}
 if(e.ctrlKey&&['KeyY','KeyZ'].includes(e.code)&&e.target.closest('#field')){
  e.preventDefault();e.stopImmediatePropagation();let id=e.target.id;historyStep(e.code==='KeyY'||e.shiftKey);if(id)$(id)?.focus()
 }
},true)
function anchorTerms(old,next,k=textKey){
 if(!canCaption(k)||!captionRow(k).plainTerms?.length)return
 let start=0,end=0
 while(start<old.length&&old[start]===next[start])start++
 while(end<Math.min(old.length,next.length)-start&&old.at(-1-end)===next.at(-1-end))end++
 const fields=captionRow(k).plainTerms.flatMap(r=>r.at+r.word.length<=start?[r]:r.at>=old.length-end?[{...r,at:r.at+next.length-old.length}]:[])
 patchCaption({plainTerms:fields},k)
}

