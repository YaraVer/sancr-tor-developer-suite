# Sancr-Tor · итог этапа 3.3

В основной проект встроены два окна и единая панель быстрого доступа. Для запуска достаточно index.html. Доступны исходники, шаблоны, стили, JSON и проверочные сценарии. Управление и границы текущей версии описаны в README.md и docs/INTERFACE.md.

## Что обновлено

1. Сохранены модель GameState, реестр Bags, версия записи 3, три крепления пояса и команды основного игрового процесса. Появились десять ячеек куклы и проверка рук.
2. К 18 предметам добавлены метки category. После удаления этого поля данные каталога совпадают с 3.2. Золото остаётся общим ресурсом. Пустые категории не заполняются тестовыми предметами.
3. Слой представления разделён на профиль, сумку, действия, окна, перенос, подсказки и интеграцию. Отдельно вынесена модель Loadout. В интерфейсе две ячейки навыков и две ячейки заклинаний на героя. На узком экране стык становится вертикальным.
4. Созданы исходный атлас и 16 иконок. Десять обозначают места экипировки, две используются для навыков и четыре для заклинаний. Существующие графика и звук совпадают с манифестом 3.2.
5. Сборка использует два списка модулей. Для получения отдельных фрагментов после сборки выполните python3 tools/export_ui.py. Фрагменты зависят от игрового ядра 3.3.

## Что подтверждено и что осталось

Пройдены 22 группы Node, контроль ресурсов и два сценария в WebKitGTK. Проверялись сохранения, изометрические сцены, диалоги и бой, исследовательский режим, стыковка и изменение размеров окна, фильтры, экипировка и подсказки. Условия и непроверенные среды перечислены в TEST_REPORT.md.

«Учебный удар», «Учебное заклинание» и «Учебная печать» показывают примеры и не наносят урон, не тратят ресурс и не занимают ход. Прикрытие, исцеление и выбор цели огня используют существующие правила. В исходном каталоге нет боевого оружия и брони для куклы. Проверочные предметы находятся только в tests. Бонусы экипировки к формуле боя не добавлялись. Сюжет за Шарля и поручение Ксанда остаются в пределах предоставленных материалов. В исследовательской сессии PSS-10 остаётся до пролога.

## Файлы относительно 3.2

Списки получены сравнением с исходной версией. Полный манифест поставки находится в SHA256SUMS.

### Изменены

- ARCHITECTURE.md
- FINAL_REPORT.md
- README.md
- SHA256SUMS
- WORK_LOG.md
- data/items.json
- docs/INTERFACE.md
- index.html
- src/core/state.js
- src/core/store.js
- src/inventory/items.js
- src/layout.html
- src/modules.txt
- src/ui/bag.js
- src/ui/input.js
- src/ui/profile.js
- src/ui/view.js
- tests/all.cjs
- tests/art.py
- tests/check_browser.py
- tests/check_webkit.sh
- tests/launch.cjs
- tests/layouts.js
- tests/validate.py
- tests/webkit.c
- tests/webkit.js
- tools/build.py

### Добавлены

- BUILD_INSTRUCTIONS.md
- CHANGELOG.md
- TEST_REPORT.md
- UI_AUDIT.md
- art/source/rpg.png
- assets/ui/gear/armor.png
- assets/ui/gear/belt.png
- assets/ui/gear/cloak.png
- assets/ui/gear/feet.png
- assets/ui/gear/head.png
- assets/ui/gear/left.png
- assets/ui/gear/neck.png
- assets/ui/gear/right.png
- assets/ui/gear/ring1.png
- assets/ui/gear/ring2.png
- assets/ui/skills/guard.png
- assets/ui/skills/strike.png
- assets/ui/spells/fire.png
- assets/ui/spells/heal.png
- assets/ui/spells/lesson.png
- assets/ui/spells/ward.png
- data/abilities.json
- data/interface.json
- docs/history/3.2/ASSET_AUDIT.md
- docs/history/3.2/BUG_TRACKER.md
- docs/history/3.2/FINAL_REPORT.md
- docs/history/3.2/IMPLEMENTATION_PLAN.md
- docs/history/3.2/PROJECT_AUDIT.md
- docs/history/3.2/SHA256SUMS
- docs/history/3.2/WORK_LOG.md
- src/rpg-modules.txt
- src/systems/loadout.js
- src/ui/abilities.js
- src/ui/drag.js
- src/ui/rpg-panels.html
- src/ui/rpg-ui-bridge.js
- src/ui/tooltip.js
- src/ui/windows.js
- styles/rpg-ui.css
- tests/backpack.js
- tests/gear.js
- tests/gear.json
- tests/prepare-web.py
- tests/rpg-web.js
- tests/save32.json
- tests/save33.js
- tests/talents.js
- tests/tips.js
- tests/windows.js
- tools/export_ui.py
- tools/icons.mjs

### Перенесены в docs/history/3.2

- ASSET_AUDIT.md
- BUG_TRACKER.md
- IMPLEMENTATION_PLAN.md
- PROJECT_AUDIT.md
