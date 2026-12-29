# Крипты Санкр-Тор · итог этапа 3.2

25 декабря 2026 г. • Версия для локального запуска

**Результат.** Обновлена сохранённая модульная версия 3.1. Автономный index.html работает с локального диска в WebKitGTK. В файле 173 встроенных ресурса, включая 166 изображений и семь звуковых файлов. В проекте 24 карты, 24 исполняемых JS-модуля, 52 узла основного графа диалогов, три встречи, десять эпизодов и три исхода. Рост числа узлов связан с разделением разговоров и повторным доступом к вопросам. Новых сюжетных развязок нет.

## Источники и решения

Присланный result1.zip полностью распакован. Это четыре каталога с материалами Gothic 2 и NWN2. Проект Sancr-Tor восстановлен из рабочей копии предыдущего этапа с проверкой тождества автономному HTML. Подробности и фактические границы модулей приведены в PROJECT_AUDIT.md и ARCHITECTURE.md. Сторонний код в игру не перенесён. Ранее выданные файлы 3.1 сохранены отдельно.

## Изменения

- Состав рассчитывается по сюжетной фазе. После сна Селестины Шарль идёт один, пока не пригласит Катарину наверху согласно §109. Спутники идут по клеткам за ведущим. Из карточки можно передать управление.
- Для Тардина и Грудо нужны отдельные обращения. Из разговора о подготовке Катарины открывается вопрос 94, затем 97. Повторный разговор возвращает пропущенные вопросы. Учтена связь с Бронном и Таном, Пирокаром и Ксандом. В истории имена не повторяются подряд. Видны максимум два ответа. Длинные реплики можно дочитать перед решением.
- В журнале разделены сбор отряда и спуск. Цель закрепляется справа сверху. Телега требует подмены и двух бочонков. Маршрут в катакомбы доступен в зале и в списке E после пяти встреч.
- В бою Пирокар стреляет по прямой при отсутствии преград. Принята настраиваемая дальность 5 клеток по сумме смещений. В исходнике нет числа и расходуемой маны. Подробности открываются ПКМ. При нуле здоровья бойцы выбывают до конца встречи. Подтверждённые итоги хранятся в снимке.
- Вещь получила уникальный ID, владельца и место. Пояс позволяет быстро применять подходящие вещи. Есть общие запасы, личные сумки, сундук Шарля, передача через перетаскивание и кнопки. Игровые данные не задают носимое оружие или бонусы брони. Показаны только имеющиеся роли, состояния и параметры боя.
- Отделены сон, падение и покрывало. Заменены стулья, восстановлено мерцание огня, поправлено расположение мебели и окон. Подключены новые листы Бледного Стража. Сведения по каждой карте находятся в ASSET_AUDIT.md.
- Шаг PgUp и PgDn равен 0,12 множителя масштаба. Вида от первого лица нет. В «Камешках» повторный щелчок отменяет выбор до начала серии. Обязательное взятие и продолжение после превращения сохранены.

## Проверки

|Метод|Результат|
|---|---|
|Реальный WebKitGTK 4.1 с виртуальным дисплеем Wayland|Локальный HTML, главное меню, тестовое согласие и PSS до пролога, обычная игра, масштаб, лечение, перенос зелья событием DragEvent, карточка, расход с пояса, localStorage и восстановление разговора, отдых, коридор, таверна, вопросы и метка. В подготовленных сценах проверены присоединение Катарины, первый ход и ответ, переход со спутником, ПКМ, огонь и отключение цели. Декодированы 166 изображений, внешние запросы ресурсов не обнаружены|
|Проверка представления|Снимки всех 24 карт из отдельных состояний. Основной размер 1366×768. Дополнительные окна 1024×768 и 390×844 для разговора, комнаты, сумок, группы и боя. По результатам исправлены перекрытия|
|16 наборов Node.js с тестовым DOM|Пройдены маршруты, 44 шага спутника от комнаты до лагеря, 27 шагов отряда по главе, ветки пива, пять исходов патруля, три победы, поражение и повтор, три финала, смена персонажа, слоты, шашки и экспорт на синтетике. У 129 из 130 вариантов действие исполнено в подходящем тестовом состоянии. У секретного варианта проверен запрет. Это не 129 полных прохождений|
|Статические проверки|173 ресурса сверены побайтно. 144 кадра проверены по размеру, альфа-границам и различиям внутри направления. Не обнаружены Canvas 2D и сетевой загрузчик|
|Психологическая модель|pss10, codebook, episodes, checks, finale и endings побайтно совпадают с 3.1. Разделены слои и режимы. Без подтверждения не вызывается экспорт. Шашки и предметы не начисляют показатели|
|Поставка|Проверка CRC, сверка SHA256SUMS, тестирование из распакованной копии и пересборка HTML из исходников. HTML из ZIP и отдельно поставленный HTML совпадают. SHA-256 указан ниже|

Контрольная сумма index.html — `ad34986426b9361f18f5d49d3900a303c222170884d5f9525a9aa10056c95016`.

## Что не удалось подтвердить

Chromium установлен неполно, попытка Playwright завершилась кодом 127. Браузерный прогон выполнен в WebKitGTK с программными событиями DOM. Не подтверждены физические жесты, звук через устройство, системное скачивание и импорт через файловый диалог, частота кадров на компьютере игрока, совместимость всех пользовательских сохранений и других браузеров. Проверка снимков и маршрутов не охватывает каждую возможную позицию. У статичного патрульного нет отдельного цикла шага. Длительный баланс требует живых прохождений.

Авторские пробелы остались в продолжении Шарля после развилки, решении задания Ксанда у Минзена и способе получения репутации. Встреча после E10 сохранена согласно исходным данным. Новую версию ветки отхода нужно согласовать с автором. Исследовательский режим предназначен только для вымышленных ответов. Реальный сбор не проводился. Перенос в Godot описан отдельно и не выполнялся.

## Изменённые и новые файлы относительно 3.1

- ARCHITECTURE.md
- ASSET_AUDIT.md
- BUG_TRACKER.md
- FINAL_REPORT.md
- GODOT_MIGRATION.md
- IMPLEMENTATION_PLAN.md
- PROJECT_AUDIT.md
- README.md
- WORK_LOG.md
- art/source/guard.png
- art/source/poses.png
- assets/atlas/balin.png
- assets/atlas/dvalin.png
- assets/atlas/grudo.png
- assets/atlas/hillmi.png
- assets/atlas/minzen.png
- assets/atlas/patrol_guard.png
- assets/atlas/room/barrel.png
- assets/atlas/room/bed.png
- assets/atlas/room/bedside_cabinet.png
- assets/atlas/room/bookshelf.png
- assets/atlas/room/coverlet.png
- assets/atlas/room/crate.png
- assets/atlas/room/inn_chair.png
- assets/atlas/room/room_chest.png
- assets/atlas/room/shutter_window.png
- assets/atlas/room/stool.png
- assets/atlas/room/wall_banner.png
- assets/atlas/room/wooden_door.png
- assets/atlas/tardin.png
- assets/atlas/zereks.png
- assets/characters/pixel/bronn_shutdown.png
- assets/characters/pixel/celestina_lying.png
- assets/characters/pixel/celestina_shutdown.png
- assets/characters/pixel/charles_lying.png
- assets/characters/pixel/charles_shutdown.png
- assets/characters/pixel/katarina_shutdown.png
- assets/characters/pixel/pale_guard_idle.png
- assets/characters/pixel/pale_guard_shutdown.png
- assets/characters/pixel/pale_guard_walk.png
- assets/characters/pixel/patrol_guard_shutdown.png
- assets/characters/pixel/pyrokar_shutdown.png
- assets/characters/pixel/tan_shutdown.png
- assets/portraits/balin.png
- assets/portraits/dvalin.png
- assets/portraits/grudo.png
- assets/portraits/hillmi.png
- assets/portraits/minzen.png
- assets/portraits/patrol_guard.png
- assets/portraits/tardin.png
- assets/portraits/zereks.png
- data/battles.json
- data/equipment.json
- data/maps.json
- data/scenario.json
- docs/GRAPH.md
- docs/INTERFACE.md
- docs/RESEARCH.md
- docs/SCENARIO.md
- docs/history/AUDIT_REPORT.md
- docs/history/CHANGELOG.md
- docs/history/PROJECT_STRUCTURE.md
- docs/history/README.md
- docs/history/TEST_REPORT.md
- index.html
- src/characters/party.js
- src/core/state.js
- src/core/store.js
- src/inventory/items.js
- src/modules.txt
- src/systems/combat.js
- src/systems/dialogue.js
- src/systems/episodes.js
- src/systems/quests.js
- src/systems/research.js
- src/systems/world.js
- src/ui/bag.js
- src/ui/combat.js
- src/ui/conversation.js
- src/ui/input.js
- src/ui/profile.js
- src/ui/stones.js
- src/ui/view.js
- src/world/render.js
- styles/game.css
- tests/all.cjs
- tests/check_browser.py
- tests/check_webkit.sh
- tests/combat.js
- tests/containers.js
- tests/fire.js
- tests/gates.js
- tests/graph.js
- tests/integration.js
- tests/interface.js
- tests/layouts.js
- tests/party.js
- tests/prologue.js
- tests/routes.js
- tests/scenes.js
- tests/views.js
- tests/webkit.c
- tests/webkit.js
- tools/build.py
- tools/pack.mjs
- tools/poses.sh
- tools/props.sh
- tools/rooms.py
- tools/scenario.py
- SHA256SUMS
