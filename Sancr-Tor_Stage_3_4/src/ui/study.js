function consent(){
 page('Участие в исследовании',`<p>Только для проверки на вымышленных ответах. Сбор данных с участниками пока не разрешён.</p><p>Цель — проверить, есть ли связь между восприятием стресса за последний месяц и решениями в игре. Участие добровольное. Сначала десять вопросов о себе, затем пролог и десять эпизодов. Доступны сцены утраты и насилия. Вы можете выйти в любой момент.</p>
 <p>До отдельного подтверждения всё остаётся в памяти. В локальный JSON попадут версии, ответы и суммы шкалы, коды и варианты решений, порядок кнопок, доступность и контрольные ответы. Сети, имени, IP и времени в записи нет. Файл может иметь дату создания. В обезличенной выборке свою запись по имени найти нельзя.</p><p>Если вам некомфортно, прервите участие. Контакты команды поддержки организатор пока не предоставил.</p><label><input id="adult" type="checkbox"> Мне исполнилось 18 лет</label><br><label><input id="agree" type="checkbox"> Условия понятны, согласен на тест с вымышленными данными</label>`,btn('agree','Перейти к PSS-10')+btn('menu','Отказаться'),'Тестовый протокол')
}
function survey(){
 const p=D.pss10,i=study.answers.length
 if(i===10){fresh('research');redraw(true);return}
 page('PSS-10　·　'+(i+1)+' / 10',`<p>${esc(p.instruction)}</p><p>${p.prefix}</p><p><strong>${esc(p.items[i].text)}</strong></p><div class="answers">${p.answers.map((a,j)=>btn('answer:'+j,j+' — '+a)).join('')}</div><small>${p.source}</small>`,(i?btn('previous','Назад'):'')+btn('abort','Прервать без записи'),'Только тестовые ответы　·　до пролога')
}
function post(){
 page('Завершение',`<p>Это первое прохождение?</p><select id="first"><option value="">Выберите</option><option>Да</option><option>Нет</option></select><p>Насколько вы выбирали так, как поступили бы сами? От 1 до 5.</p><select id="self"><option value="">Выберите</option><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select><p>Исследовательская запись ещё не создана. По подтверждению браузер получит один обезличенный файл с тестовыми данными.</p><label><input id="confirm" type="checkbox"> Подтверждаю локальную запись</label>`,btn('confirm','Скачать запись')+btn('abort','Прервать без записи'),'Тестовый протокол')
}
function confirmRecord(){
 const first=$('first').value,self=+$('self').value
 if(!first||!self||!$('confirm').checked)return notice('Ответьте на оба вопроса и подтвердите запись.')
 const record=results({first,self})
 download('sancr-tor-test.json',record)
 const notes=describe(record)
 menu();page('Решения в походе',notes.map(t=>'<p>'+esc(t)+'</p>').join(''),btn('menu','В главное меню'),'Запись передана браузеру')
}
