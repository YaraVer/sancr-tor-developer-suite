# Переходы пролога

Ссылки с ! вызывают действие, остальные имена ведут к узлу.

|Узел|Говорящий|Выбор|Условие|Цель|
|---|---|---|---|---|
|awake|celestina|Помочь Шарлю|—|!heal|
|healed|celestina|Подойти к столу|—|!table|
|recover|celestina|Да. Дай минутку|—|memory|
|recover|celestina|Да|—|orders|
|memory|charles|Продолжить Вспоминать|—|more|
|memory|charles|Пока этого достаточно. Нужно не тратить силы|—|orders|
|more|charles|Хватит вспоминать|—|orders|
|orders|celestina|Я теперь подчиняюсь  тебе?|—|reply|
|orders|celestina|Хорошо|—|!restRoom|
|reply|celestina|Хорошо|—|!restRoom|
|sleep|celestina|Уснуть|—|!slept|
|katarina|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|cheer|
|katarina|katarina|А по своей речи ты не очень похожа на паладина.|—|paladin|
|katarina|katarina|Ты уверена, что они убили Бога?|heardDeath|god|
|katarina|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|delain|
|katarina|katarina|Что думаешь дальше делать?|—|future|
|cheer|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|cheer|
|cheer|katarina|А по своей речи ты не очень похожа на паладина.|—|paladin|
|cheer|katarina|Ты уверена, что они убили Бога?|heardDeath|god|
|cheer|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|delain|
|cheer|katarina|Что думаешь дальше делать?|—|future|
|paladin|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|cheer|
|paladin|katarina|А по своей речи ты не очень похожа на паладина.|—|paladin|
|paladin|katarina|Ты уверена, что они убили Бога?|heardDeath|god|
|paladin|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|delain|
|paladin|katarina|Что думаешь дальше делать?|—|future|
|god|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|cheer|
|god|katarina|А по своей речи ты не очень похожа на паладина.|—|paladin|
|god|katarina|Ты уверена, что они убили Бога?|heardDeath|god|
|god|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|delain|
|god|katarina|Что думаешь дальше делать?|—|future|
|delain|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|cheer|
|delain|katarina|А по своей речи ты не очень похожа на паладина.|—|paladin|
|delain|katarina|Ты уверена, что они убили Бога?|heardDeath|god|
|delain|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|delain|
|delain|katarina|Что думаешь дальше делать?|—|future|
|future|katarina|Хороший настрой|—|mood|
|mood|katarina|Тогда пойду осмотрюсь|—|around|
|around|katarina|Завершить разговор|—|!katarina|
|invite|katarina|Пойдём со мной. Нам пригодится твоя помощь.|alone|!join|
|invite|katarina|Сыграть в «Камешки»|—|!stones|
|invite|katarina|Вернуться к вопросам|—|revisit_katTopics|
|invite|katarina|Завершить разговор|—|!close|
|tan|tan|Ты думаешь о…пиве?|—|beer|
|tan|tan|Хорошо, я посмотрю что можно сделать|—|!acceptBeer|
|beer|tan|Хорошо, я посмотрю что можно сделать|—|!acceptBeer|
|tanAgain|tan|А что с Бронном?|bronn|aboutBronn|
|tanAgain|tan|Передать припасы хирду|ready|!supply|
|tanAgain|tan|Как вы отступали?|afterBeer|retreat|
|tanAgain|tan|Завершить разговор|—|!close|
|aboutBronn|tan|Завершить разговор|—|!close|
|bronn|bronn|Ты кажется…Чем то недоволен?|—|angry|
|bronn|bronn|Да…Наверное|—|!bronn|
|angry|bronn|Прошу прощения…|—|apology|
|angry|bronn|Да…Наверное|—|!bronn|
|apology|bronn|Завершить разговор|—|!apologized|
|pyrokar|pyrokar|Где был ваш дом?|—|home|
|pyrokar|pyrokar|То есть вы можете помочь нам в бою?|—|fight|
|pyrokar|pyrokar|Завершить разговор|—|!pyrokar|
|home|pyrokar|продолжать слушать|—|listen|
|home|pyrokar|То есть вы можете помочь нам в бою?|—|fight|
|listen|pyrokar|Завершить разговор|—|!pyrokar|
|fight|pyrokar|Завершить разговор|—|!pyrokar|
|xand|xand|Да|pyro|yes|
|xand|xand|Нет|—|no|
|yes|xand|Я подумаю что можно сделать. А что с зельями?|—|potions|
|no|xand|Я подумаю что можно сделать. А что с зельями?|—|potions|
|potions|xand|Я поищу варианты|—|thanks|
|thanks|xand|Завершить разговор|—|!xand|
|tardin|tardin|Расспросить о пиве для хирда|—|tardinDetails|
|tardin|tardin|Завершить разговор|—|!close|
|grudo|grudo|Узнать о рейде и бочонках|—|grudoDetails|
|grudo|grudo|Завершить разговор|—|!close|
|balin|balin|Поговорить о памяти павших и боевом братстве|ancestor_reputation_high|!ancestor_memory|
|balin|balin|Понял вас|—|!close_dialogue|
|herrick|herrick|Помочь с осадком и мутью|—|!fix_sediment|
|herrick|herrick|Вернуть игристость|—|!fix_sparkle|
|herrick|herrick|Исправить привкус|—|!fix_flavour|
|herrick|herrick|Взяться за всё|—|!fix_all|
|herrick|herrick|Завершить разговор|—|!close|
|hillmi|hillmi|Договорились. Заплатить 15 золотых|—|!pay_hillmi|
|hillmi|hillmi|Пока нет|—|!close_dialogue|
|patrol|patrol_guard|Показать подставные бочонки с мукой и мясом|kegs_swapped|!patrol_fake|
|patrol|patrol_guard|Предъявить книги разносчиков|market_info|!patrol_market|
|patrol|patrol_guard|Заплатить 20 золотых|—|!patrol_bribe|
|patrol|patrol_guard|Катарина наводит сон на стражу|katarina_joined|!patrol_sleep|
|patrol|patrol_guard|Вступить в бой|—|!patrol_fight|
|hideout_grudo|grudo|Сделать, как просит Грудо|—|!ordinary_offering|
|hideout_grudo|grudo|Уступить инициативу Катарине|katarina_joined|!katarina_offering|
|hideout_grudo|grudo|Завершить разговор|—|!close|
|grudoDoubt|grudo|Я подумаю|—|!accept_raid|
|grudoDoubt|grudo|Завершить разговор|—|!close|
|retreat|tan|Завершить разговор|—|!close|
|bronnAgain|bronn|Что угрожает душам Предков?|heardAncestors|ancestors|
|bronnAgain|bronn|Завершить разговор|—|!close|
|ancestors|bronn|Завершить разговор|—|!close|
|askBrothers|dvalin|Поговорить с Балином|—|balin|
|askBrothers|dvalin|Завершить разговор|—|!close|
|tardinDetails|tardin|Поговорить с Герриком о запасах|—|!unlock_herrick_route|
|tardinDetails|tardin|Спросить Грудо о рейде|—|!unlock_grudo_route|
|tardinDetails|tardin|Вернуться|—|!close_dialogue|
|grudoDetails|grudo|Но красть плохо.|—|!grudo_doubt|
|grudoDetails|grudo|Хорошо, я подумаю. Принять квест «Пиво для Хирда»|—|!accept_raid|
|grudoDetails|grudo|Что за парочка упрямцев?|—|!ask_balin|
|grudoDetails|grudo|Завершить разговор|—|!close|
|revisit_katTopics|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|revisit_cheer|
|revisit_katTopics|katarina|А по своей речи ты не очень похожа на паладина.|—|revisit_paladin|
|revisit_katTopics|katarina|Ты уверена, что они убили Бога?|heardDeath|revisit_god|
|revisit_katTopics|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|revisit_delain|
|revisit_katTopics|katarina|Завершить разговор|—|!close|
|revisit_cheer|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|revisit_cheer|
|revisit_cheer|katarina|А по своей речи ты не очень похожа на паладина.|—|revisit_paladin|
|revisit_cheer|katarina|Ты уверена, что они убили Бога?|heardDeath|revisit_god|
|revisit_cheer|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|revisit_delain|
|revisit_cheer|katarina|Завершить разговор|—|!close|
|revisit_paladin|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|revisit_cheer|
|revisit_paladin|katarina|А по своей речи ты не очень похожа на паладина.|—|revisit_paladin|
|revisit_paladin|katarina|Ты уверена, что они убили Бога?|heardDeath|revisit_god|
|revisit_paladin|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|revisit_delain|
|revisit_paladin|katarina|Завершить разговор|—|!close|
|revisit_god|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|revisit_cheer|
|revisit_god|katarina|А по своей речи ты не очень похожа на паладина.|—|revisit_paladin|
|revisit_god|katarina|Ты уверена, что они убили Бога?|heardDeath|revisit_god|
|revisit_god|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|revisit_delain|
|revisit_god|katarina|Завершить разговор|—|!close|
|revisit_delain|katarina|Ты выглядишь как-то более воодушевлённо, чем Селестина.|—|revisit_cheer|
|revisit_delain|katarina|А по своей речи ты не очень похожа на паладина.|—|revisit_paladin|
|revisit_delain|katarina|Ты уверена, что они убили Бога?|heardDeath|revisit_god|
|revisit_delain|katarina|Что случилось у Делайна? Все говорят про какую-то катастрофу|heardDelain|revisit_delain|
|revisit_delain|katarina|Завершить разговор|—|!close|
