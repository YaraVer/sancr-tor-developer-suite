function feed(rows,last=''){
 return rows.map(({speaker,text,kind,authorPath,speakerDisplay,plainTerms,partOffset})=>{
  const named=speaker&&speaker!=='narrator'&&(speaker!==last||speakerDisplay!==undefined)&&speakerDisplay!==""
  if(speaker&&speaker!=='narrator')last=speaker
  return `<p class="${kind==='answer'?'answer':''} ${speaker==='narrator'?'narrative':''}">${named?'<strong>'+esc(speakerDisplay??nameOf(speaker))+'</strong>　':''}${authorField(authorPath,rich(text,plainTerms,partOffset))}</p>`
 }).join('')
}
function passages(t){
 const pages=[[]]
 let count=0
 for(const row of S.log.slice(t.from)){
  const parts=row.text.match(/.{1,350}(?:\s+|$)|\S+/gs)||[row.text]
  let partOffset=0;for(const text of parts){
   if(count&&count+text.length>380){pages.push([]);count=0}
   pages.at(-1).push({...row,text,partOffset,authorPath:authorLine(row)});partOffset+=text.length;count+=text.length+45
  }
 }
 return pages
}
function pageControls(key,index,total){
 if(total<2)return ''
 return '<span class="pager">'+btn(key+':-1','‹',index===0?'Начало':'')+'<small>'+(index+1)+' / '+total+'</small>'+btn(key+':1','›',index+1>=total?'Конец':'')+'</span>'
}
function flipText(key,dir){
 const t=S.talk
 if(!t)return
 if(key==='archive')t.history=!t.history
 else if(key==='passage'){t.history=false;t.textPage=Math.max(0,Math.min(passages(t).length-1,(t.textPage||0)+dir))}
 else t.page=Math.max(0,Math.min(Math.ceil(t.options.length/2)-1,(t.page||0)+dir))
 showTalk();Store.write()
}
function showTalk(){
 const t=S.talk
 if(!t){$('story').innerHTML='';return}
 const id=t.speaker==='pyrok'?'pyrokar':t.speaker,c=D.characters[id]
 const parts=passages(t),part=t.textPage||0,start=(t.page||0)*2
 const before=S.log[t.from-1],prev=before?.kind==='answer'&&!part?[before]:[]
 const rows=t.history?S.log:prev.concat(parts[part]||[])
 const choices=!t.history&&part<parts.length-1?btn("passage:1","Читать дальше　›","","nextText"):t.options.slice(start,start+2).map((o,i)=>btn('pick:'+(start+i),
   `<b>${i+1}.</b><span>${o.check?'<em>['+esc(o.check)+'] </em>':''}${authorField(authorOption(t,o),esc(o.label))}${o.why?' <small> · '+esc(o.why)+'</small>':''}</span>`,o.why,o.read?'read':'')).join('')
 $('story').innerHTML=`<article class="frame conversation"><aside>${c?face(id):'<div class="seal">✧</div>'}<h3>${authorField('/characters/'+id+'/name',esc(c?.name||t.title||nameOf(id)))}</h3><small>${authorField('/characters/'+id+'/role',esc(c?.role||currentMap().title))}</small></aside><div class="column">
 <div class="reader">${btn('archive',t.history?'К реплике':'История')}${t.history?'':pageControls('passage',part,parts.length)}<span class="fill"></span>${(t.history||part===parts.length-1)&&t.options.length>2?'Ответы '+pageControls('choices',t.page||0,Math.ceil(t.options.length/2)):''}</div>
 <div id="feed">${feed(rows)}${t.prompt?'<strong>'+authorField('/episodes/episodes/'+S.episodeIndex+'/choice/prompt',esc(t.prompt))+'</strong>':''}</div>
 <div class="replies">${choices}</div></div></article>`
 if(t.history)$('feed').scrollTop=$('feed').scrollHeight
}
