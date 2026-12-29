# Крипты Санкр-Тор · аудит до изменений

Проверен st-edited (3).zip, внутренний каталог st-edited (2). Список вложений и размеры ниже. Исходная копия сохранена отдельно. В manifest.json записана схема обратной сборки HTML, но точка входа утрачена. В page/head.html, WorldScene, AppUI и двух адаптерах остались комментарии. Это согласуется с clear_gui.py и журналом последних страниц истории разработки. В maps остался _notice. В battles нет геометрии, в transitions нет точек входа, в vfx и characters утрачены размеры. LEGACY_UI_LOGIC описывает прежние контракты. Старый рендерер не восстанавливаем из фрагментов.

## Что сохраняется и что требует ремонта

main → GameState, data → GameActions → Dialogue, Inventory, Quest, Episode, Battle, ResearchSession, LocalSave, Audio → AppUI и WorldScene. Прямые обращения к DOM в логике боя, потеря текущего диалога и боя при восстановлении, дублирующийся rest_celestina, вход из первой сцены сразу в коридор, открытие чужой комнаты через дверь Катарины, нет выдачи ключа подвала, Xand «Нет» заблокировано после беседы, дубли Layer B, нет PSS, повторное списание золота, нерасходуемые ингредиенты и дубли золота в двух хранилищах. В движке эпизодов уже есть проверки по ресурсам, но остались поля d20 в данных. В старом бою можно было перескакивать препятствия. В шести наборах движения есть дефекты, четыре листа имеют один ряд. У Шарля и Селестины также встречаются повторные ракурсы.

## Сценарий и конфликты

Введение → Селестина у раненого Шарля → исцеление, стол, зелье → память или пропуск → отдых Селестины → встреча с Катариной → Тан, Бронн, Пирокар и Ксанд. Бронн открывает вопрос у Тана. Разговор с Пирокаром меняет ответы Ксанду. Отдельно доступны две ветви пива через Тардина, схрон с письмом, алтарь, патруль и запасы Геррика. От развилки известна лишь линия Селестины E1–E10, два боя, финальный выбор и три исхода. Патруль является третьим боем по выбору.

* DOCX введения заканчивается дополнительным разговором с Таном (§173, счёт от нуля). §82 даёт задачу Шарля, но не сцены битвы. Редакция 3 §11.1 подтверждает пробел. Предложение автору — добавить узлы выхода, боя и последствия. Не подменять их событиями E1–E10. У §63 нет отдельного продолжения памяти, после него в исходном коде есть две строки дополнительного воспоминания.
* Не прописаны переговоры с Минзеном и развязка «Двух принципиальных стариков». Нет шкал доверия и репутации. Условие >10 сохранить без начисления баллов. Нет правила случайного досмотра или игры в кости. Оставить детерминированные варианты из JSON. Стоимости 15 и 20, старт 35, добровольное присоединение Катарины и характеристики боя взяты из проекта, баланс требует утверждения. Для Тана в патруле действуют значения конкретного боя.
* Сценарий ставит опросник в §78, редакция 3 §8.2 предлагает до пролога с согласия автора. До утверждения следует различать два тестовых протокола. Ни один не согласован для реального сбора. Сохранить сюжетные эффекты с отмеченными в §8.4 смещениями. Письмо mixed исключает оценочные варианты.
* Бруниг / Геррик, Делайн / Дэлейн, Зарекс / Зерекс. В речи сохранить оригинальное написание, в идентификаторах использовать ключи JSON. У Тана прозвище из введения. Отдельного документа «Переработка интерфейса 2.0» нет. Основой служат ТЗ, кадры, CONCLUSIONS, WORK_LOG и ADAPTATION_SPEC.
* Из results.zip изучена структура блоков, отчёты и контракты диалогов. 2199 записей проверены чтением архива, без построчного анализа всего машинного вывода. Код, бинарные проекты и данные сторонней игры в продукт не включаются.

## Поля героев перед проектированием окна

|Источник|Состав|Ограничение|
|---|---|---|
|characters|id, name, role, spriteKey, portrait, idleSprite, sprite, party|Некоторые второстепенные роли делят спрайт. Титул и фракция входят в роль|
|GameState|status, canMove, healthLabel, party, activeCharacter, mapId|Движение Шарля после лечения|
|battles|hp, maxHp, attack, defense, guarding, spent, x, y|Только участники данного боя|
|Введение и действия|ранение, исцеление, сон, инвентарь, открытые сведения|Нет рангов, классов, отдельных слотов доспехов и произвольных статов|

## Карта узлов исходного JSON

- celestina_awake → begin_heal_tutorial, begin_heal_tutorial
- charles_recovered → remember_charles, finish_room_scene
- katarina → katarina_delain, katarina_future, recruit_katarina, close_dialogue
- tan → start_beer_quest, tan_bronn_branch, tan_retreat_story, turn_in_beer
- bronn → bronn_apology, bronn_ancestors, close_dialogue
- pyrokar → pyrokar_continue, pyrokar_join_offer, pyrokar_home, mark_pyrokar_spoken
- xand → xand_honesty_yes, xand_honesty_no, start_old_men_quest, xand_potion_story
- tardin → unlock_herrick_route, unlock_grudo_route, close_dialogue
- grudo → grudo_doubt, accept_raid, ask_balin
- balin → ancestor_memory, close_dialogue
- herrick → fix_sediment, fix_sparkle, fix_flavour, fix_all
- hillmi → pay_hillmi, close_dialogue
- patrol → patrol_fake, patrol_market, patrol_bribe, patrol_sleep, patrol_fight
- minzen → close_dialogue
- celestina_rest → rest_celestina, close_dialogue
- hideout_grudo → ordinary_offering, katarina_offering

## Реестр источника

|Путь|Байт|Размер изображения|
|---|---:|---|
| LEGACY_UI_LOGIC.md | 81923 |  |
| data/battles.json | 2851 |  |
| data/characters.json | 5363 |  |
| data/checks.json | 1682 |  |
| data/codebook.json | 6155 |  |
| data/dialogues.json | 22318 |  |
| data/endings.json | 5244 |  |
| data/episodes.json | 26871 |  |
| data/htmlred-library.json | 35 |  |
| data/interactions.json | 4120 |  |
| data/intro.json | 8139 |  |
| data/items.json | 202820 |  |
| data/maps.json | 88 |  |
| data/me-assets.json | 3 |  |
| data/quests.json | 1823 |  |
| data/research.json | 1567 |  |
| data/transitions.json | 1150 |  |
| data/vfx.json | 816 |  |
| manifest.json | 6755 |  |
| media/_page/001.webp | 344858 | 1050×2048 |
| media/_page/002.webp | 116162 | 1280×720 |
| media/assets/audio/01-Interstellar.ogg | 2650470 |  |
| media/assets/audio/01.Forgive_Me.mp3 | 966380 |  |
| media/assets/audio/02.Fight_Till_Death.mp3 | 871628 |  |
| media/assets/audio/03.Speak_Of_The_Devil.mp3 | 1148588 |  |
| media/assets/audio/04.Frozen_Hearts.mp3 | 1614860 |  |
| media/assets/audio/05.Resurrection.mp3 | 2034860 |  |
| media/assets/audio/06.Interlude_To_Chaos.mp3 | 626348 |  |
| media/assets/audio/07-Electric-Firework.ogg | 2338661 |  |
| media/assets/audio/07.Mastering_Madness.mp3 | 2282156 |  |
| media/assets/audio/08-Synth-Kobra.ogg | 1880211 |  |
| media/assets/audio/08.Doom_Prevails.mp3 | 2875052 |  |
| media/assets/audio/09.Another_Dawn.mp3 | 2137388 |  |
| media/assets/audio/10.Last_Fight.mp3 | 1931708 |  |
| media/assets/characters/pixel/bronn.png | 10001 | 64×96 |
| media/assets/characters/pixel/bronn_idle.png | 13730 | 320×112 |
| media/assets/characters/pixel/bronn_walk.png | 15347 | 320×112 |
| media/assets/characters/pixel/celestina.png | 8774 | 64×96 |
| media/assets/characters/pixel/celestina_idle.png | 44221 | 320×112 |
| media/assets/characters/pixel/celestina_walk.png | 150648 | 320×448 |
| media/assets/characters/pixel/charles.png | 9018 | 64×96 |
| media/assets/characters/pixel/charles_idle.png | 14280 | 320×112 |
| media/assets/characters/pixel/charles_lying.png | 1603749 | 2172×724 |
| media/assets/characters/pixel/charles_walk.png | 1676733 | 1060×1484 |
| media/assets/characters/pixel/herrick.png | 8424 | 64×96 |
| media/assets/characters/pixel/herrick_idle.png | 14254 | 320×112 |
| media/assets/characters/pixel/herrick_walk.png | 15228 | 320×112 |
| media/assets/characters/pixel/katarina.png | 8856 | 64×96 |
| media/assets/characters/pixel/katarina_idle.png | 13504 | 320×112 |
| media/assets/characters/pixel/katarina_walk.png | 151679 | 320×448 |
| media/assets/characters/pixel/pyrokar.png | 9354 | 64×96 |
| media/assets/characters/pixel/pyrokar_idle.png | 13637 | 320×112 |
| media/assets/characters/pixel/pyrokar_walk.png | 15136 | 320×112 |
| media/assets/characters/pixel/tan.png | 9753 | 64×96 |
| media/assets/characters/pixel/tan_idle.png | 14882 | 320×112 |
| media/assets/characters/pixel/tan_walk.png | 210849 | 320×448 |
| media/assets/characters/pixel/xand.png | 7969 | 64×96 |
| media/assets/characters/pixel/xand_idle.png | 12109 | 320×112 |
| media/assets/characters/pixel/xand_walk.png | 13103 | 320×112 |
| media/assets/enemies/enemies-skeleton1_attack.png | 1822 | 288×32 |
| media/assets/enemies/enemies-skeleton1_death.png | 2463 | 544×32 |
| media/assets/enemies/enemies-skeleton1_idle.png | 776 | 192×32 |
| media/assets/enemies/enemies-skeleton1_movement.png | 1356 | 320×32 |
| media/assets/enemies/enemies-skeleton1_take_damage.png | 878 | 160×32 |
| media/assets/enemies/enemies-skeleton2_attack.png | 2541 | 480×32 |
| media/assets/enemies/enemies-skeleton2_death.png | 2590 | 480×32 |
| media/assets/enemies/enemies-skeleton2_idle.png | 857 | 192×32 |
| media/assets/enemies/enemies-skeleton2_movemen.png | 1578 | 320×32 |
| media/assets/enemies/enemies-skeleton2_take_damage.png | 1082 | 160×32 |
| media/assets/enemies/enemies-vampire_attack.png | 4079 | 512×32 |
| media/assets/enemies/enemies-vampire_death.png | 2103 | 448×32 |
| media/assets/enemies/enemies-vampire_idle.png | 782 | 192×32 |
| media/assets/enemies/enemies-vampire_movement.png | 1337 | 256×32 |
| media/assets/enemies/enemies-vampire_take_damage.png | 1015 | 160×32 |
| media/assets/environment/citadel_gate.webp | 116162 | 1280×720 |
| media/assets/environment/citadel_keep.webp | 223164 | 1280×853 |
| media/assets/environment/snow_sunset.webp | 344858 | 1050×2048 |
| media/assets/objects/ale_mug.png | 473906 | 1254×1254 |
| media/assets/objects/bread.png | 602 | 64×64 |
| media/assets/objects/herb_bundle.png | 975 | 64×64 |
| media/assets/objects/herb_emblem.png | 528994 | 1446×2048 |
| media/assets/objects/honey_jar.png | 403 | 64×64 |
| media/assets/objects/meat.png | 701 | 64×64 |
| media/assets/objects/ration_plate.png | 174313 | 1278×852 |
| media/assets/objects/scroll.png | 625 | 64×64 |
| media/assets/objects/wooden_barrel.png | 498 | 64×64 |
| media/assets/objects/wooden_table.png | 57207 | 256×256 |
| media/assets/props/dungeon/chest_1.png | 332 | 16×16 |
| media/assets/props/dungeon/coin_1.png | 283 | 16×16 |
| media/assets/props/dungeon/flasks_1_1.png | 239 | 16×16 |
| media/assets/props/dungeon/flasks_2_1.png | 238 | 16×16 |
| media/assets/props/dungeon/flasks_3_1.png | 244 | 16×16 |
| media/assets/props/dungeon/flasks_4_1.png | 237 | 16×16 |
| media/assets/props/dungeon/keys_1_1.png | 288 | 16×16 |
| media/assets/props/fort/banner.png | 1110 | 48×59 |
| media/assets/props/fort/closed-door.png | 2541 | 96×80 |
| media/assets/props/fort/door.png | 2000 | 96×80 |
| media/assets/props/fort/flag.png | 664 | 16×63 |
| media/assets/props/fort/window.png | 765 | 32×53 |
| media/assets/props/room/barrel.png | 44671 | 129×192 |
| media/assets/props/room/bed.png | 300888 | 472×412 |
| media/assets/props/room/bedside_cabinet.png | 43776 | 192×187 |
| media/assets/props/room/bookshelf.png | 55346 | 138×192 |
| media/assets/props/room/chair.png | 36809 | 118×192 |
| media/assets/props/room/charles_blanket.png | 110338 | 768×120 |
| media/assets/props/room/crate.png | 51214 | 151×192 |
| media/assets/props/room/floor_candlestick.png | 22093 | 82×192 |
| media/assets/props/room/room_chest.png | 43943 | 186×192 |
| media/assets/props/room/room_rug.png | 44857 | 192×140 |
| media/assets/props/room/shutter_window.png | 53241 | 148×192 |
| media/assets/props/room/stool.png | 45472 | 169×192 |
| media/assets/props/room/wall_banner.png | 40883 | 140×192 |
| media/assets/props/room/wall_sconce.png | 44257 | 135×192 |
| media/assets/props/room/wardrobe.png | 52418 | 138×192 |
| media/assets/props/room/warm_masonry_tile.png | 704 | 48×32 |
| media/assets/props/room/washstand.png | 56563 | 165×192 |
| media/assets/props/room/wooden_door.png | 2135 | 96×128 |
| media/assets/props/room/writing_desk.png | 54860 | 192×175 |
| media/assets/tiles/iso_tiles.png | 3040 | 192×64 |
| media/assets/vfx/arcane-burst.png | 33367 | 576×216 |
| media/assets/vfx/armor-break-shards.png | 9760 | 512×128 |
| media/assets/vfx/blade-beam-slash.png | 8013 | 768×128 |
| media/assets/vfx/campfire-sparks.png | 19982 | 384×162 |
| media/assets/vfx/candle-flame.png | 3284 | 96×40 |
| media/assets/vfx/chimney-smoke.png | 15183 | 488×192 |
| media/assets/vfx/dust-motes.png | 35320 | 768×384 |
| media/assets/vfx/fireball-impact.png | 16476 | 768×128 |
| media/assets/vfx/fireflies.png | 34460 | 768×320 |
| media/assets/vfx/healing-circle.png | 55636 | 768×192 |
| media/assets/vfx/healing-rain.png | 45132 | 768×288 |
| media/assets/vfx/heavy-cleave.png | 10114 | 768×160 |
| media/assets/vfx/magic-motes.png | 72157 | 512×192 |
| media/assets/vfx/snowfall.png | 123001 | 1024×1536 |
| media/assets/vfx/stagger-flash.png | 10643 | 512×128 |
| media/index.json | 14706 |  |
| page/head.html | 84 |  |
| src/_htmlred-shim.js | 81 |  |
| src/_me-shim.js | 81 |  |
| src/core/data.js | 1190 |  |
| src/core/game_state.js | 4346 |  |
| src/main.js | 2964 |  |
| src/scenes/world_scene.js | 81 |  |
| src/systems/audio_system.js | 12121 |  |
| src/systems/battle_system.js | 7672 |  |
| src/systems/dialogue_system.js | 3297 |  |
| src/systems/episode_system.js | 6384 |  |
| src/systems/game_actions.js | 24129 |  |
| src/systems/inventory_system.js | 2077 |  |
| src/systems/local_save_system.js | 8906 |  |
| src/systems/quest_system.js | 6172 |  |
| src/systems/research_session.js | 5296 |  |
| src/ui/app_ui.js | 81 |  |

## Принятые решения после аудита

Автор подтвердил PSS-10 до пролога и продолжение по имеющимся материалам. Ветку Шарля после выхода и концовку Ксанда не дописывали. Отдельные NPC получили собственные портреты и статические фигуры. Их внешность, геометрия восстановленных комнат и расстановка мебели — художественная реконструкция. В §109 нет подробного регламента «Камешков». Взяты русские шашки без сюжетного вознаграждения. У E10 выбор отступления сочетается с общей боевой встречей и захватом Зерекса. Сохранена последовательность исходного JSON. Автора стоит отдельно спросить о новом исходе, если отступление должно завершать поход прежде боя.
