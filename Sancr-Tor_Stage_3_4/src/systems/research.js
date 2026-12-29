function scorePSS(raw){
 if(raw.length!==10||D.pss10.items.some((_,i)=>!Number.isInteger(raw[i])||raw[i]<0||raw[i]>4))throw Error('PSS-10')
 let distress=0,coping=0
 D.pss10.items.forEach((v,i)=>{if(v.reverse)coping+=raw[i];else distress+=raw[i]})
 return {distress,coping,total:distress+16-coping}
}
function startStudy(){
 study={build:'3.4',consent:'test-1',codebook:D.codebook.version,protocol:'pre-prologue',answers:[],A:[],B:[],availability:[],offset:Math.floor(Math.random()*6)}
}
function rotateOrders(opts){
 const order=(study.offset+S.episodeIndex)%6
 if(order%2)opts.reverse()
 opts.push(...opts.splice(0,order%3))
}
function observe(t,o,i){
 const available=t.options.filter(q=>!q.why).map(q=>q.id),order=t.options.map(q=>q.id)
 const base={event:t.key,id:o.id,position:i+1,order,available}
 if(/^E\d+$/.test(t.key)){
  const cats=D.codebook.episodes[t.key]
  study.A.push({...base,code:cats[o.index],offered:[...new Set(cats)]});return
 }
 let code=o.code
 if(t.key==='xand'&&S.flags.pyrokarSpoken)code=o.id==='147'?'honesty_yes':'honesty_no'
 if(t.key==='patrol'){
  const tags={patrol_fake:'PS',patrol_market:'PS',patrol_sleep:'SS',patrol_fight:'CF'}
  study.A.push({...base,code:tags[o.id]||null,offered:[...new Set(available.map(k=>tags[k]).filter(Boolean))]})
  code=({patrol_fake:'influence_dialogue',patrol_market:'influence_dialogue',patrol_fight:'influence_force',patrol_sleep:'trust_companion',patrol_bribe:'influence_payment'})[o.id]
 }
 for(const v of t.options)if(v.optional&&!v.why&&!study.availability.includes(v.id))study.availability.push(v.id)
 if(code&&!study.B.some(b=>b.id===o.id&&b.code===code))study.B.push({...base,code})
}
function results(control){
 const {offset,...record}=study
 if(!record.answers||record.A.filter(r=>r.event.startsWith('E')).length!==10||!control.first||!control.self)throw Error('Неполная сессия')
 const counts={}
 for(const k in D.codebook.layers.A.categories){
  const n=record.A.filter(r=>r.code===k).length,m=record.A.filter(r=>r.offered.includes(k)).length
  counts[k]={n,m,p:m?n/m:null}
 }
 return {...record,control,counts,score:scorePSS(record.answers)}
}
function describe(record){
 const cats=D.codebook.layers.A.categories
 const keys=Object.keys(cats).filter(k=>{const c=record.counts[k];return c.m>=4&&c.n>=3&&c.p>=.6}).slice(0,2)
 const notes=keys.map(k=>{
 const r=record.A.find(o=>o.code===k&&o.event.startsWith('E')),e=D.episodes.episodes.find(e=>e.id===r.event)
 return cats[k].participant+' '+e.location+' — «'+e.choice.options.find(o=>o.id===r.id).label+'»'
 })
 if(!notes.length)notes.push('В разных обстоятельствах вы выбирали разные способы действия.')
 const b=record.B.find(q=>q.code!=='interest'&&D.codebook.layers.B.events[q.code])
 if(b)notes.push(D.codebook.layers.B.events[b.code])
 notes.push('Обстоятельства меняют решения. Что вы сделали бы иначе, если бы у отряда было больше времени?','Это описание поступков в игре. По нему нельзя судить о вашем характере или уровне стресса.')
 return notes
}
