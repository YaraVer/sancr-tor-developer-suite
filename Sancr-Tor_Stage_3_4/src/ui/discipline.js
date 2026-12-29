const schoolTitle=(id,j)=>['Тактика','Поддержка','Связь с Богом'][j]
const rowsOf=id=>S.rpg.rows[id]||[0,1,2]
const abilityCost=a=>a.ap?a.ap+' ОД'+(a.energy?' · '+a.energy+' БЭ':a.mana?' · '+a.mana+' М':''):'Сюжет'
function rotateRow(id,j){
 const rows=rowsOf(id).slice()
 rows.splice(rows.indexOf(j),1);rows.unshift(j)

 S.rpg.rows[id]=rows;Desk.draw();hud();Store.write()
}
function discipline(id){
 const p=growth(id),h=rules.heroes[id],u=S.battle?.units.find(x=>x.id===id)
 if(!p)return ''
 const f=p.priest,g=gearStats(id)
 const stats=`<div class="vital34"><span>Здоровье <b>${u?.hp??p.hp}/${u?.maxHp??h.hp}</b></span><span>Уровень <b>${p.level}</b></span><span>Выносливость <b>${p.stamina}/${h.stamina}</b></span><span>Опыт <b>${p.xp}/${p.level*100}</b></span><span>Мана <b>${p.school?p.mana+'/'+maxMana(id):'—'}</b></span>${f?'<span>Бож. энергия <b>'+f.energy+'/'+maxEnergy(f)+'</b></span>':''}</div>`
 const skills=Object.entries(rules.families).map(([k,t])=>'<p>'+t+' · '+(p.skills[k]==null?'—':p.skills[k]+'% · '+rules.rankNames[rankOf(p.skills[k])])+'</p>').join('')
 const magic=p.school?`<p>Огонь · школа ${arcana(id).school} · ${p.school.xp} опыта<br>Заклинание · ранг ${arcana(id).rank} · ${p.spells.fire.xp} опыта · ${arcana(id).chance}%<br>Таланты · ${p.school.talents} · усиление +${2*p.spells.fire.boost}</p>`:''
 return stats+'<small>Параметры баланса 3.4 · сила +'+(h.strength+g.strength)+' · броня '+(h.armor+g.armor)+'</small>'+magic+
 talents(id)+`<details class="rpg-history"><summary>Навыки и ремёсла</summary><div class="craft34"><div>${skills}</div><div>Готовка еды · —<p>Рыбалка · —</p>Алхимия · —<p>Зачарование · ${p.craft?.rank||'—'}</p></div></div>${(p.craft?.journal||[]).map(t=>'<p>'+esc(t)+'</p>').join('')}</details>`+(f?faithPanel(id):'')
}
function faithPanel(id){
 const p=priest(id),n=devotion(p),left=visitsLeft(p)
 const unavailable=S.battle?'В бою обращения недоступны':!left?'Лимит визита исчерпан':''
 return `<details class="rpg-history faith34"><summary>Связь с Богом · ${p.sense}/100 · ${rules.tiers[n-1]}</summary>
 ${p.name==='Мелиокс'?'<img src="'+img('codex/meliox.png')+'" width="122" alt="Мелиокс"><p>Бог Света. Покровитель паладинов, доблести, закона и порядка. Звёздное отражение — драконье крыло.</p>':''}
 <p>Покровитель · ${p.name}</p><p>Энергия ${p.energy}/${maxEnergy(p)} · осталось обращений ${left}</p>
 <p>${n>=3?(S.battle&&!p.free?'Ответ использован.':'Один бесплатный ответ за бой. '):''}${n>=4?'Аура защиты +1. ':''}${n===5?'Благословение +2 к силе действий.':''}</p>
 <p>Проектные варианты до конца следующего боя</p>
 ${btn('vow:'+id+'/virtue','Добродетель · защита +'+(n+1)+' · −2 выносл.',unavailable|| (growth(id).stamina<2?'Мало выносливости':''))}
 ${btn('vow:'+id+'/tempt','Искушение · сила +'+(n+1)+' · броня −'+n,unavailable)}
 ${p.history.map(e=>'<p>'+esc(e.reason)+' · '+(e.change>0?'+':'')+e.change+'</p>').join('')}</details>`
}
