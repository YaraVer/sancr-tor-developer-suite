# SancrTor.exe · полная структура и функционал

Документ описывает исполняемый файл `Builds/Windows/SancrTor-20261229T145344005897Z/SancrTor.exe` и упакованный с ним ресурс `SancrTor.pck`, который вместе образует нативную Windows-игру «Санкр-Тор» Stage 3.4.

## 1. Почему EXE нет в репозитории

Размер файла — **104 544 768 байт** (> 100 000 000 байт). GitHub отклоняет отправку любого blob крупнее 100 МБ, поэтому бинарник исключён через `.gitignore`. В репозитории сохранены:

- `Builds/Windows/SancrTor-20261229T145344005897Z/SancrTor.pck` (16 583 316 байт) — все игровые данные, скрипты и ресурсы;
- `Builds/Windows/SancrTor-20261229T145344005897Z/build.json`, `SHA256SUMS.txt`, `accept_game.ps1`, `Godot-LICENSE.txt` — паспорт сборки, контрольные суммы и сценарий приёмки;
- `Sancr-Tor_Stage_3_4/` — полный HTML-эталон и исходные данные/ассеты;
- настоящий документ — полная структура EXE, PCK и описание функционала.

Контрольные суммы для сверки при восстановлении файла из исходного комплекта CP48:

| Файл | Размер, байт | SHA-256 |
|---|---:|---|
| `SancrTor.exe` | 104,544,768 | `582330ed96d4981bc408e6db5cf2c46033c5e46c43254f229a6ab1ee1711f9eb` |
| `SancrTor.pck` | 16,583,316 | `910265a8986a792f52681f417aed32e85abd50543b41d77bad34189398907838` |

Восстановление: взять `SancrTor.exe` из оригинального архива `SancrTor_DeveloperSuite_CP48.zip` и положить рядом с `SancrTor.pck`, 
либо пересобрать экспорт в Godot 4.8.stable (Windows Desktop x64 export template, без отладочных символов) из сгенерированного Godot-проекта. Проверить SHA-256 по таблице выше и запустить `accept_game.ps1` из папки сборки.

## 2. Что представляет собой EXE

Это **не отдельная игра со вшитым кодом**, а стандартный неотладочный экспортный бинарник **Godot Engine 4.8.stable.official (6b1d9928d), Windows x64** (PE32+, GUI-подсистема), запускающий проект из соседнего файла `SancrTor.pck` и общих аудиодорожек из `Sancr-Tor_Stage_3_4/assets/audio`. В PE-секции `pck` хранится только 8-байтовый якорь встроенного пакета; весь игровой контент лежит во внешнем PCK. Движок поддерживает рендеринг Vulkan / D3D12 / OpenGL 3, DirectWrite, UI Automation, High-DPI, raw input, звук Windows Multimedia, сеть Winsock и работу с ZIP/DEFLATE (minizip/zlib).

### PE-заголовок

| Параметр | Значение |
|---|---|
| Машина | `0x8664` (AMD64 / x86-64) |
| Формат | PE32+ (Optional Header `0x20b`), GUI (`subsystem=2`) |
| Точка входа | RVA `0x64f0` |
| ImageBase | `0x140000000` |
| Секций | 14 |
| Characteristics | `0x0026` (EXECUTABLE_IMAGE \| LARGE_ADDRESS_AWARE \| ... ) |
| Экспорт / Импорт / Ресурсы / Сертификат | `(106029056, 180)` / `(106033152, 28180)` / `(106065920, 144144)` / `(0, 0)` (подпись отсутствует) |
| Время сборки (PE timestamp) | 1796899525 |

### Секции PE

| Имя | Виртуальный размер | RVA | Физический размер | Смещение в файле | Атрибуты |
|---|---:|---:|---:|---:|---|
| `.text` | 81,507,328 | `0x1000` | 81,507,328 | `0x400` | `0x60000020` |
| `.data` | 455,168 | `0x4dbd000` | 455,168 | `0x4dbb800` | `0xc0000040` |
| `.rdata` | 17,894,008 | `0x4e2d000` | 17,894,400 | `0x4e2aa00` | `0x40000040` |
| `.buildid` | 53 | `0x5f3e000` | 512 | `0x5f3b600` | `0x40000040` |
| `pck` | 8 | `0x5f3f000` | 512 | `0x5f3b800` | `0x40000040` |
| `.pdata` | 1,995,684 | `0x5f40000` | 1,995,776 | `0x5f3ba00` | `0x40000040` |
| `.xdata` | 2,075,844 | `0x6128000` | 2,076,160 | `0x6122e00` | `0x40000040` |
| `.bss` | 2,075,008 | `0x6323000` | 0 | `0x0` | `0xc0000080` |
| `.edata` | 180 | `0x651e000` | 512 | `0x631dc00` | `0x40000040` |
| `.idata` | 28,180 | `0x651f000` | 28,672 | `0x631de00` | `0x40000040` |
| `.tls` | 16 | `0x6526000` | 512 | `0x6324e00` | `0xc0000040` |
| `.rsrc` | 144,144 | `0x6527000` | 144,384 | `0x6325000` | `0x40000040` |
| `.reloc` | 405,716 | `0x654b000` | 406,016 | `0x6348400` | `0x42000040` |
| `/4` | 44 | `0x65af000` | 512 | `0x63ab600` | `0x42000040` |

### Импортируемые библиотеки (основные)

`KERNEL32.dll`, `USER32.dll`, `GDI32.dll`, `ADVAPI32.dll`, `dxgi.dll`, `DWrite.dll`, `dwmapi.dll`, `SHELL32.dll`, `SHCORE.dll`, `WINMM.dll`, `WS2_32.dll` / `WSOCK32.dll`, `HID.DLL`, `IMM32.dll`, `CRYPT32.dll`, `bcrypt.dll`, `AVRT.dll`, `combase.dll`, `ole32.dll`, `OLEAUT32.dll`, `uiautomationcore.dll`, `IPHLPAPI.DLL`, `msvcrt.dll`, `ntdll.dll` и API-SET-заглушки (`api-ms-win-core-*`, `api-ms-win-security-*`). Всего 28 DLL, 28 180 байт таблицы импорта.

## 3. Структура игрового пакета `SancrTor.pck`

Формат **GDPC version 4** (Godot 4.5+), флаги `0x04` (относительный file_base), движок `4.0.0` в заголовке пакета, 104-байтовый заголовок, каталог в конце файла, **618 записей**, каталог не зашифрован, файлы не зашифрованы (flags=0).

| Группа | Файлов | Суммарный размер, байт |
|---|---:|---:|
| `.godot/imported` | 258 | 15,312,618 |
| `data/items.json` | 1 | 214,013 |
| `(корень)` | 2 | 127,335 |
| `data/anchors.json` | 1 | 122,928 |
| `data/visual-map.json` | 1 | 97,680 |
| `data/scenario.json` | 1 | 95,918 |
| `data/maps.json` | 1 | 67,572 |
| `scripts/world.gdc` | 1 | 46,012 |
| `scripts/game.gdc` | 1 | 44,378 |
| `scripts/exchange.gdc` | 1 | 32,130 |
| `scripts/model.gdc` | 1 | 29,262 |
| `data/episodes.json` | 1 | 26,397 |
| `data/dialogues.json` | 1 | 22,318 |
| `ui/player_pack.gdc` | 1 | 19,713 |
| `scripts/combat.gdc` | 1 | 18,115 |
| `scripts/combat_link.gdc` | 1 | 15,169 |
| `assets/characters` | 69 | 13,740 |
| `.godot/uid_cache.bin` | 1 | 13,691 |
| `scripts/episode_link.gdc` | 1 | 12,724 |
| `ui/tactics.gdc` | 1 | 12,578 |
| `ui/pack.gdc` | 1 | 11,629 |
| `data/intro.json` | 1 | 10,650 |
| `assets/ui` | 48 | 9,414 |
| `assets/atlas` | 48 | 9,355 |
| `compat/html34.json` | 1 | 7,122 |
| `ui/desk.gdc` | 1 | 7,045 |
| `data/codebook.json` | 1 | 6,155 |
| `assets/props` | 31 | 6,128 |
| `data/endings.json` | 1 | 5,244 |
| `data/characters.json` | 1 | 5,115 |
| `ui/ornament.gdc` | 1 | 4,900 |
| `data/abilities.json` | 1 | 4,787 |
| `data/battles.json` | 1 | 4,743 |
| `scripts/save_states.gdc` | 1 | 4,429 |
| `data/transitions.json` | 1 | 4,422 |
| `data/interactions.json` | 1 | 4,120 |
| `scripts/wardrobe.gdc` | 1 | 4,101 |
| `scripts/paths.gdc` | 1 | 3,705 |
| `scripts/study.gdc` | 1 | 3,595 |
| `scripts/stones.gdc` | 1 | 3,396 |
| `scripts/branches.gdc` | 1 | 3,391 |
| `scripts/progression.gdc` | 1 | 3,263 |
| `assets/enemies` | 15 | 3,193 |
| `assets/portraits` | 16 | 3,122 |
| `data/tactics.json` | 1 | 3,035 |
| `assets/vfx` | 15 | 3,021 |
| `data/directives.json` | 1 | 2,729 |
| `data/pss10.json` | 1 | 2,585 |
| `compat/glossary.json` | 1 | 2,295 |
| `scripts/legacy_tile.gdc` | 1 | 2,294 |
| `scripts/grid.gdc` | 1 | 2,212 |
| `scripts/party.gdc` | 1 | 2,205 |
| `ui/help.txt` | 1 | 2,159 |
| `data/quests.json` | 1 | 1,979 |
| `assets/objects` | 10 | 1,977 |
| `ui/glossary.gdc` | 1 | 1,689 |
| `.godot/exported` | 2 | 1,640 |
| `data/checks.json` | 1 | 1,553 |
| `scripts/storage.gdc` | 1 | 1,468 |
| `ui/panel.gdc` | 1 | 1,405 |
| `ui/consent.txt` | 1 | 1,356 |
| `data/grips.json` | 1 | 1,264 |
| `data/bios.json` | 1 | 1,079 |
| `data/tailoring.json` | 1 | 958 |
| `data/disciplines.json` | 1 | 841 |
| `data/vfx.json` | 1 | 816 |
| `assets/environment` | 4 | 799 |
| `data/finale.json` | 1 | 727 |
| `data/interface.json` | 1 | 714 |
| `data/items` | 7 | 640 |
| `data/equipment.json` | 1 | 290 |
| `data/tracks.json` | 1 | 218 |
| `assets/tiles` | 1 | 197 |
| `assets/codex` | 1 | 194 |
| `data/fixtures.json` | 1 | 156 |
| `scenes/World.tscn.remap` | 1 | 98 |
| `scenes/Game.tscn.remap` | 1 | 97 |
| `data/studio.json` | 1 | 68 |
| `data/retired.json` | 1 | 60 |
| `scripts/episode_link.gd.remap` | 1 | 47 |
| `scripts/combat_link.gd.remap` | 1 | 46 |
| `scripts/legacy_tile.gd.remap` | 1 | 46 |
| `scripts/progression.gd.remap` | 1 | 46 |
| `scripts/save_states.gd.remap` | 1 | 46 |
| `scripts/branches.gd.remap` | 1 | 43 |
| `scripts/exchange.gd.remap` | 1 | 43 |
| `scripts/wardrobe.gd.remap` | 1 | 43 |
| `scripts/storage.gd.remap` | 1 | 42 |
| `scripts/combat.gd.remap` | 1 | 41 |
| `scripts/stones.gd.remap` | 1 | 41 |
| `ui/player_pack.gd.remap` | 1 | 41 |
| `scripts/model.gd.remap` | 1 | 40 |
| `scripts/party.gd.remap` | 1 | 40 |
| `scripts/paths.gd.remap` | 1 | 40 |
| `scripts/study.gd.remap` | 1 | 40 |
| `scripts/world.gd.remap` | 1 | 40 |
| `scripts/game.gd.remap` | 1 | 39 |
| `scripts/grid.gd.remap` | 1 | 39 |
| `ui/glossary.gd.remap` | 1 | 38 |
| `ui/ornament.gd.remap` | 1 | 38 |
| `ui/tactics.gd.remap` | 1 | 37 |
| `ui/panel.gd.remap` | 1 | 35 |
| `ui/desk.gd.remap` | 1 | 34 |
| `ui/pack.gd.remap` | 1 | 34 |
| `compat/shared_audio.json` | 1 | 20 |
| `.godot/global_script_class_cache.cfg` | 1 | 8 |

### Полный каталог PCK

Путь внутри пакета, размер в байтах, смещение данных от начала PCK, MD5 содержимого.

```text
      821   16090336  931e6265917508e49724f0cf1b0ffd76  .godot/exported/133200997/export-57a8a85058368be1f5628ef4b8140bf5-World.scn
      819   16089504  875235811cb0070b46f55ab954b36a09  .godot/exported/133200997/export-ff8ceb9b2bd5b48777d3d52e811276ab-Game.scn
        8   16513840  393edccab1b3701df5cb9b4f4cfc3775  .godot/global_script_class_cache.cfg
    44222     842608  4b04b4aef27861a1f21dbf7515686419  .godot/imported/0.png-c8c0661c5291f965044e252fee0b572d.ctex
    43402     887024  eacf10a9682771e50ccec44add54fc6c  .godot/imported/1.png-b5bb18027ab14e155c47b3b3b4b39196.ctex
    38524    1352784  c73cbf6d7835553f3f516e2357f0bd02  .godot/imported/10.png-fdcc1a804339ffd1b1148818a8040de2.ctex
    52120    1391504  2d114b74e08a1a911db3761c4c095694  .godot/imported/11.png-06b9dac0ef27c2cc49949f6a91f4784b.ctex
    50298    1443824  891162459d31d002b2bc22678b5ef414  .godot/imported/12.png-8ca68d6100f9e73e98109a3e842e1038.ctex
    55512    1494320  3cc62ed6263b0f5f3753a9cac1c2fa2b  .godot/imported/13.png-415de6db6220b5b70f8a3729d53bff93.ctex
    61786    1550032  9d0dbf67ea843ee78e7eeb61dac636d3  .godot/imported/14.png-85bbd2d51a4988f3ac31ec9817385775.ctex
    65734    1612016  45f3cc201d39b7ffef2453dba005b4da  .godot/imported/15.png-b72414a357dfb21381790b4059c605ed.ctex
    49470     930624  9106d6d2b6a9a9b30da2a7aa2d8604c4  .godot/imported/2.png-afc16fc15519984afab8bcc09a95dc9a.ctex
    49996     980288  97d871e9642eb7e2c9c4347c681c3496  .godot/imported/3.png-bbb8eab87c2ccfb6965ceb4b7461413c.ctex
    48870    1030480  e12ecdf89967dc577e91631c02c043eb  .godot/imported/4.png-8d82f3219b6fa9938bf314d4424c5669.ctex
    65498    1079552  ca7650effb392254f6cd7eb4d3bd51a8  .godot/imported/5.png-9000c0420f7fa56457c22e06acd5c07f.ctex
    31868    1145248  920b80d22bc4ec0cd38d01c5dff81f28  .godot/imported/6.png-16b95bc68115772afbe10efc0b1c7f04.ctex
    69546    1177312  3c20a0edb26c4396617d3d5b55b5fb5d  .godot/imported/7.png-9980d2c3b2a7190e1ecf2d65890f0165.ctex
    65668    1247056  e90493cc85c364047d7e7630dabbd146  .godot/imported/8.png-628274dc570209deac45105b578038bd.ctex
    39658    1312928  2838bf8bbc4ebb37a9ed070b9105a0fd  .godot/imported/9.png-22176e2393072e9eade14d0c54eb25fe.ctex
     3968   14800816  7cd3e9d5dc40969e1de1bd6e3b4f067e  .godot/imported/Key002-Pdvl.png-142ca6ef9f84c0a870a2a11ff9168fcc.ctex
     4394   14643568  8de58df8dfa41ea0b78103da06d6c707  .godot/imported/Key01-01.png-fc21f86da8f88016b0d6724995670267.ctex
     3964   14743664  40e26ea74de0ad529f45bf936dd7ebb8  .godot/imported/alcohol_flask.png-3ba3e7641bb4d331e9d92912d295eef4.ctex
   382884   11132992  1f8d71da970b91dce1c0aba4e02f6777  .godot/imported/ale_mug.png-af714ba72c4260bedb8537a1f6e1fb07.ctex
     7646   14611024  dd4656aba92f2055f863c53cd6f984e3  .godot/imported/ancestors.png-9b7a2d55a580384e7cacf747dd995ae7.ctex
    31302   14826560  86428bbb1a339b2d9c4589e0b7fdcb88  .godot/imported/arcane-burst.png-b0eb763dc55055d8f7eecb44a92ed39c.ctex
    10492   14858080  b320ad090c8102dc3038fb9e525968a1  .godot/imported/armor-break-shards.png-a5aff46fd0e9dafd010495e2076dd327.ctex
     6626   14552688  5790654b77acb3828ee33ad975223510  .godot/imported/armor.png-1d469e85556ad2ddce6f89938c29fe3a.ctex
    12440    2534032  fd294ba6b09e6965e2ba9124cb45cfcf  .godot/imported/axe.png-d5e653e31ae0df2e197fd7c6e1885c14.ctex
     7296    1677952  26e11e76eb0ff120cd6cd62b2dd40536  .godot/imported/balin.png-4d26551ae831bc707aa21a8445a45893.ctex
    94490   12159072  c5bcae52196a68bf6a4e934c4f6a0902  .godot/imported/balin.png-eeef2a80354b6015a8eddcb2cfbbb3b4.ctex
      500   13686288  cfdf1a6580d416d4349fe109b75981cf  .godot/imported/banner.png-f1218cda00cf4646dbaee1201658123c.ctex
    34868        112  fd7aada7c3a8f39523f218dff1ce1bda  .godot/imported/barrel.png-52d2ea6e587d5280d3c4cf5c78657649.ctex
    35294   13690800  3c61e86860c86626d1a8b443040c4b80  .godot/imported/barrel.png-b3a38fdbaad94d4bfa3852a302671191.ctex
   186810      35200  a7222db378db0565bd1963f341074a45  .godot/imported/bed.png-1ceca9109c924af86ca6217aabc21c3c.ctex
   220084   13726304  3a68d9ffefeef7bc42f55bd69e5a6227  .godot/imported/bed.png-cd7603bb112a3d9e7699d94cefa90a2b.ctex
    34404   13946592  fe9622e2712e25620aa97957c079bc3f  .godot/imported/bedside_cabinet.png-01cbb5e46836ba9231506b103fe66311.ctex
    30364     222208  4f34d260cce5c11db4fa40140596454b  .godot/imported/bedside_cabinet.png-8f4d991fd60a3d2bee2b50e950324397.ctex
    53234     252784  18e025352fc8ada6187fbe0013d4e647  .godot/imported/beer_cart.png-221d4648080a27c081e4c2ced75bfb1f.ctex
     5700   14747840  f018306fc038154e8c2be55775d2a7c2  .godot/imported/beer_keg.png-92d3b8a2fc91e8e0563eff7ac180297e.ctex
     4874   14559536  1f6334ba6ec417f606ad28f7c83bee64  .godot/imported/belt.png-b51a9c089c84e0b8633c18c8f7cc5977.ctex
     9016    2546672  b0929185a2e8148092d10e335a3fd365  .godot/imported/belt.png-e42fc2ef3ed2b4211a22fdde93ff9e41.ctex
     7608   14868784  980098e0a96aa5edad90f85e530e6908  .godot/imported/blade-beam-slash.png-72fa70de68abc758232d4682e7d9e871.ctex
    43130   13981216  27a0066031766e33727e074a8cd27be7  .godot/imported/bookshelf.png-26f0bacb29d559683dc8f9b2ebd6ac20.ctex
    42766     306240  1ba21395a07425e3782d397c0792d4e9  .godot/imported/bookshelf.png-8106e0f35ff4ebe5b4149e054118ff12.ctex
    17186    2555888  f225758c32db69626794c27881df7ef5  .godot/imported/boot.png-e25682c1c57efe6fa20bca6f3ea19446.ctex
    11906    2573296  03ef181c45777277f7b7773d64da0f0f  .godot/imported/bootRear.png-708bf10d9bed8be6bb7ac4adaa243dec.ctex
     7108    2585424  b219fde3bba49e180f651ab0e89b5e54  .godot/imported/bow.png-224e94ab5d9e5ee24d6182972c5467f3.ctex
      424   11516096  ecd8a41052bf2dc0303aff9618a92e05  .godot/imported/bread.png-e620295811913353bf2d5ede2530b53a.ctex
    21104    2592736  bc718787bd706afc35f0c7a24f939339  .godot/imported/broadBack.png-ceeb6ad70683802819024bd5af12597b.ctex
    23300    2614048  1d4174196312e09d47864243b6f834e0  .godot/imported/broadFront.png-f9eb2c60def7aa8b2aa29edb7bcabba2.ctex
    98544   12253776  7fcd31ef3abb01b9443c2e5b7c741676  .godot/imported/bronn.png-051b178c0364b3a1afb6594e734ca38c.ctex
     6630    2816608  505edf169646f7095060e2a1e3109fad  .godot/imported/bronn.png-a49433962e8f0d84eca1c4bc28acab1f.ctex
    19708    4595232  bb6a16763b2a3b3ecb656244107f0843  .godot/imported/bronn_idle.png-ce60cfa1970f82b4fda29805e8a28e28.ctex
    24514    2823456  467898e484cac4138a9e62816df7ff86  .godot/imported/bronn_idle.png-d09a1a3530cf539beb3618b3b7e80aac.ctex
    22892    2848192  120df708e24447c07ade13ce91840c2a  .godot/imported/bronn_shutdown.png-41229e16f8920ca8a2bf0fd2e3b2e8c9.ctex
   102920    2871296  ccae3e6188b3da5a1293709bf5aeb91b  .godot/imported/bronn_walk.png-15c65e99c4678db3390d5378e2c7f685.ctex
    47978    4615152  8046709bcba09a9aba01bc78ea17792f  .godot/imported/bronn_walk.png-f4c14c4a6af16b9cb4eedbe039168e53.ctex
    20854   14876608  0e3e7878a483d508e5faf860cc9ec0fd  .godot/imported/campfire-sparks.png-990676dea1d94b6f0f185eb9609ae7b6.ctex
     4320   14897680  120533f9442a958f90463933d5cf0ccd  .godot/imported/candle-flame.png-4d23dd0efd1eb954bd3df7b09b7cd6d7.ctex
    92912   12352512  274745a215c677828eca7769b4b2fa3e  .godot/imported/celestina.png-7cb60dc7bd868a5834f41fdf37024012.ctex
     5684    2974432  177234f3cb44edd72b6f54f52ad3a273  .godot/imported/celestina.png-ec2afcf0386e80fe4382ebb9386705af.ctex
    29192    2980336  694d844a2dcdac04b2df8a6a4542a109  .godot/imported/celestina_idle.png-8d9465b7b89df46b6c96a7f78beee236.ctex
    21956    4663344  39208fbd91d32a2bdabd23512a300dcb  .godot/imported/celestina_idle.png-a5a1df76e61dd4513fadfba53038f9b6.ctex
    23920    3009744  a3a2d2c696837d067810475724910236  .godot/imported/celestina_lying.png-52ed551a064ba1d02a0b0a2f15979594.ctex
    27820    3033872  31df1cad7e8038a7562f172d7fc8e3e2  .godot/imported/celestina_shutdown.png-d72acaeb65eaafce727d25993fc44fb3.ctex
   131768    3061904  39e410107e7abd34416674864cdc9946  .godot/imported/celestina_walk.png-2363669ced8ba6dafcf7a222d9467529.ctex
    57872    4685520  ea15111f5f4f1845edac6eca343f1768  .godot/imported/celestina_walk.png-a7946a256be62a95b117172c09a620ac.ctex
    29250   14024560  7cfa3848dcbeb3e6076497ee4b25e29d  .godot/imported/chair.png-ef4b256c8e8863b4487cfdc7aaba1253.ctex
     5528    3193888  cbf892ef14d286df3bd7b00dc44442e1  .godot/imported/charles.png-c09c4a37d75a2e37b4f6f5c6795ba7dc.ctex
    90392   12445632  2d90fb6cc64d97d329f06b369ebb68c2  .godot/imported/charles.png-e37cb3fc3fad0233786ac37a16531358.ctex
    87558   14054032  9dd5521cd2d6633e9d2c41152a9d0f28  .godot/imported/charles_blanket.png-49eadbab8b7b89eba3878de4030ac7d5.ctex
    22216    4743600  dd1b44238639ab5db57ac677729fe29f  .godot/imported/charles_idle.png-0d37760709188a54056346bd5d90d380.ctex
    28246    3199632  a5a2e3259c740808890f165b9bd35a96  .godot/imported/charles_idle.png-4f95f602e8b7f61adf5cec06c7590d9c.ctex
    21704    3228096  53a31d36b798929bbc6373cc323c47c4  .godot/imported/charles_lying.png-8e8bea8263da2cb3c6f01203160fd2ec.ctex
    28274    3250016  48bdeba21926f0ab02408b9d2a883d2d  .godot/imported/charles_shutdown.png-4a4053b33ce191c56fe2d9265d35b905.ctex
    53190    4766032  c3d5c4f02dc04052d453e434e9cf0318  .godot/imported/charles_walk.png-66c8fc4b1014a19fed4273fbd656421e.ctex
   130936    3278512  88703802d50e13022bc4408f8c427dd2  .godot/imported/charles_walk.png-e62ea784d1a391061cbf9efe2a5fd886.ctex
      230   13683376  1f56cb667901b2db01eada0a02682792  .godot/imported/chest_1.png-096714d0ff823f43f300cad2016cd24a.ctex
    11888   14902208  9cf470140828252fc679c203a4d4495b  .godot/imported/chimney-smoke.png-c2bee3512b4d93a794160c8fb5175204.ctex
   732772    5227872  2f068d5154c23faa032d70ee2609971f  .godot/imported/citadel_gate.webp-bae3b4265dab270b398d870b5561d109.ctex
  1275744    5960864  411354293c62b68ac338ded191b8683e  .godot/imported/citadel_keep.webp-a40a292e2a0860173986b48741f9a5c0.ctex
     5764   14618880  49993b51cdacf958706ba1f0060c8381  .godot/imported/cleanse.png-d3c1d8b3e90501b18df984ea8dba350d.ctex
     5702   14564624  99ad4bcd1157f75b2faa172cec0c6386  .godot/imported/cloak.png-3499267c53f13687a41f56907afee299.ctex
    20376    2637568  c0c3e7953f88def9c424944a2c4605f9  .godot/imported/cloak.png-a0cd1f1c8b4a22cc068ca93c5200f133.ctex
     1274   13687008  6a94830670f52d362567bae0f653bb78  .godot/imported/closed-door.png-e10b075777c2453e97b75c1a383d464e.ctex
      186   13683824  6026c024015b1be7d613b6cef49bcab5  .godot/imported/coin_1.png-66a10c1efe68cd3327cde9c5d5b5c6e5.ctex
     4402   14753760  3427aac60843b32b1fe125659e2017a7  .godot/imported/collarFit.png-9a92f2ae69c260f7977db0a3ae03244a.ctex
     4418   14758384  b1959332a38f31f32bed8aa6bad7801e  .godot/imported/contact_letter.png-e69f85a0aeee9e4a4ca149f2de495be6.ctex
    22068     349216  a2ef2bbf6a820e6bf5dce5a0f3224a02  .godot/imported/coverlet.png-bc1782506eaaff762fb4027a8024dea6.ctex
    40120   14141808  e702074ed5fed8f20ff25ec181823c45  .godot/imported/crate.png-3df6e9fecedc6fde3cc6f252624098ba.ctex
    39466     371504  482324a0e46fec77d993f5b7827c444d  .godot/imported/crate.png-8f56bc206ef11b6d531cefcfd5985131.ctex
    11804    2658160  cbcd2c78fcd58e426173bbdff5557f7a  .godot/imported/crossbow.png-fb5ec880836bdbc4414a8b92ce792168.ctex
     8048    2670176  d61b8e989b211850bbc411ebf2745c42  .godot/imported/dagger.png-7a047a83ab3839efc2c17ec66d5fa633.ctex
     5792   14624864  a7065c821479b7f4e3f4afd039fa5720  .godot/imported/dash.png-63775ce8da3ea107dd14901f62eb2e18.ctex
     5872   14763024  565caa10058b8d9cf402e43e36964f1e  .godot/imported/decoy_keg.png-09f1f4424aee5f0be0880ea3b3b10d0a.ctex
      912   13688496  a47edc11edc8fb369e7c8b9a64e50c94  .godot/imported/door.png-1adfd71034d507e54721154f9ee71faa.ctex
    41040   14914304  3e1aa48bfff468289bf97e919dfe9530  .godot/imported/dust-motes.png-c8f5c49009ce22584ac15382b6af40cd.ctex
    97250   12536240  55c3f8c9d46e63e9bc8b0db9419d45e1  .godot/imported/dvalin.png-01a5a5720beff744292d0a7903d3d9aa.ctex
     8214    1685456  235e13d8f3fdcab759b405cd806c4914  .godot/imported/dvalin.png-148c6a4cac2bdb49cdbab543c3f4ac03.ctex
     1168    5210048  198cac0b5fdf4aa865d06f09842472d3  .godot/imported/enemies-skeleton1_attack.png-28176d2b6594246be7be873b3902c0de.ctex
     1418    5211440  896a9d929b52c741e1f86a13afba5c6c  .godot/imported/enemies-skeleton1_death.png-91ae70b3218731bd1834a308e799bb52.ctex
      406    5213088  cc5daaa53714c63aa6be16c230a0af2d  .godot/imported/enemies-skeleton1_idle.png-d675e12661a9db7a7c6c2de62adb516a.ctex
      808    5213728  f70d14c5099e1369a6ade25f367623d6  .godot/imported/enemies-skeleton1_movement.png-abadd144568f080812881c4f2b8e98f6.ctex
      562    5214768  39b9ec70aee554fc35d9e70e7f2de558  .godot/imported/enemies-skeleton1_take_damage.png-22cc3ffe66cdafaf81011d99788cc80c.ctex
     1518    5215568  5853712c77cbc83ebf391350647ad7d8  .godot/imported/enemies-skeleton2_attack.png-61c11ec488709f46e44e64e86f394354.ctex
     1524    5217312  758d68fea21e969bf18077077fdd734c  .godot/imported/enemies-skeleton2_death.png-406261039954ea9f1f9ad76e2567c53f.ctex
      436    5219072  dc3463d78dd03372d86240626f3c5b43  .godot/imported/enemies-skeleton2_idle.png-9fe6403e73635fada730b0e65724b6de.ctex
      918    5219744  017d0705d524dcd2c2453f6764b2717e  .godot/imported/enemies-skeleton2_movemen.png-5134de26f865c9fea03cce05b523c402.ctex
      654    5220896  2ccb99e0443302ebe28e579d83c73a24  .godot/imported/enemies-skeleton2_take_damage.png-85d12ce86736ac3f6a60f79c0ba74fab.ctex
     2020    5221776  2857ca832e52bf34b79a229deb1b3c7b  .godot/imported/enemies-vampire_attack.png-aad0c55d5eef790eeddb0d6bf4c24335.ctex
     1152    5224032  11a3abe7af34db9376aba15d477ebc5c  .godot/imported/enemies-vampire_death.png-ed8d72527614ca570d70c75750c4f177.ctex
      402    5225408  17073327be973f18bb39a39d2229f7c8  .godot/imported/enemies-vampire_idle.png-fd4b3ac6de27aa8683ee156177dc97c5.ctex
      760    5226048  f5c22d826922c6a84f0104bdb53a889c  .godot/imported/enemies-vampire_movement.png-524c4f080297987842ef540d7f4cc1c9.ctex
      604    5227040  6be280ec1aba15d5d7c5448215a8e8d5  .godot/imported/enemies-vampire_take_damage.png-fb5fe4baf436a02176097fd7a624a4f1.ctex
     5688   14570544  1f9a606d31346a7a3e7f3408f8959d6e  .godot/imported/feet.png-faa1d784af048d5fe47e1cd74f854496.ctex
     6452   14630864  fe3c8479fc90d2f6f7c4400f8230eaab  .godot/imported/field_notes.png-0d2000a2438172613fe57f4604285490.ctex
     6436   14716304  e8b88a48b4d1ec0984176b5267211165  .godot/imported/fire.png-0b76de18549e688bec49d4ea93be94b8.ctex
     4708   14769104  5206eef13ea0740a8a8cfa28a1a85e19  .godot/imported/fire_age_potion.png-16fc677a97506814d4209d343d4308fd.ctex
    15550   14955552  83ef5177347566ee40b866ada87f62bc  .godot/imported/fireball-impact.png-5914c28e8e44b4c3d665e703d91303f3.ctex
    27398   14971312  5f37dd9e5bc9d054a176f28b0d69be3b  .godot/imported/fireflies.png-c1cbc0a0759551aaa2b182879a8d9fc0.ctex
      320   13689616  3eb0b574b58133905b348bd0625289ce  .godot/imported/flag.png-8a8855db077e42b36bec33eb1912ed73.ctex
      194   13684224  c39af00e66b9ba60cfa9b127ec3ff183  .godot/imported/flasks_1_1.png-bac95d2bfac8c57110532647f831e21c.ctex
      198   13684640  22b50eaf165503941f07238e7be5d889  .godot/imported/flasks_2_1.png-92d7a7f505c501bd585fd9035fcc9fc6.ctex
      200   13685056  719a21220fe7257cb6c0c7cf09da2912  .godot/imported/flasks_3_1.png-a19b6efc53779eb281a02780155f984d.ctex
      200   13685472  64f6ddbed32574dcf4b73db5f60b89e6  .godot/imported/flasks_4_1.png-53bca4fb8d22067b01a8b2c0aa4a2a53.ctex
    18662   14182144  1fafbd1df3fb3a277637687df9f2e57f  .godot/imported/floor_candlestick.png-73cdb164bb8151eefff00ff5430d12be.ctex
     5812   14637536  92b58a004d621591785053475b932b72  .godot/imported/forge34.png-11ec9fa7b872b9c96f740ff3c6e18ed2.ctex
     5228   14774032  47ca0fba9f022a8a02b2be10f7bd6de6  .godot/imported/fresh_hops.png-32e88dbbe34e6fdd0c0698647bf51942.ctex
     4594   14779472  4a2fc844173b8a84cd3c0a25a6a305d4  .godot/imported/gold.png-ca82c054e00fe4dff9dae9501b3782ed.ctex
     6748    2678432  9711a0d136ac7a88971456b8617f2408  .godot/imported/greatsword.png-fb2d27ae17d7e7477417a36cc16e48e7.ctex
    94246   12633712  54330cc2de6999399bae80b6f246eec0  .godot/imported/grudo.png-dd8a0ebb26e05343f7d69d4272edc5e1.ctex
     8028    1693888  3bacab9bbf6c34deed3ff8d167156b2a  .godot/imported/grudo.png-e46c8c1166f4d5afeb13893da6b1ad1f.ctex
     6822   14701728  24a6e2903c18d319d3babc9f5c12b983  .godot/imported/guard.png-4be5e0773be80a8c62647b563092558c.ctex
    13934    2685392  99516e6ab68839438753c84972c2f194  .godot/imported/hammer.png-e8cbe3ad8b16e2d22779f9b6fbfb4821.ctex
     5264   14576448  f8575777ef766833f16292060d05cce4  .godot/imported/head.png-cfa4ecae6286a808772d5a0c3fa97c3f.ctex
     7130   14722960  65e10c561faa1f1220cc5af2971785a1  .godot/imported/heal.png-242c6b1d7bf4bfe6795d500c288159ad.ctex
    56516   14998928  50425e321e7cd459ac5f022be3ec49f6  .godot/imported/healing-circle.png-4ddc3baed6d944793b71463dca3bfb6a.ctex
    65716   15055664  22a4178fcdd932967e6638e7f0bb5606  .godot/imported/healing-rain.png-fc20213f56bce8cb5f1695c84d986bea.ctex
     4656   14784288  0f1409315fd943d32a142a9dba1086de  .godot/imported/healing_potion.png-49c6635d1f0ab3a60646cb37674a58e6.ctex
     9760   15121600  0b9890dd2156ee930dafe212601eba11  .godot/imported/heavy-cleave.png-c48d21bf29f93e6d749d9beff5c15689.ctex
    18420    2699536  2ba6154dcc4533b78dd34439a8ca055d  .godot/imported/helm.png-05e0576d15cd7c662a7d9eed8bd22a8d.ctex
    20224    2718176  e4bef6c9c2d779b109cbb757270b1c0e  .godot/imported/helmRear.png-edfdd0f47611ac73f2b6963efabe2a70.ctex
      608   11516736  1961827b9ca265ff08445a16a725073f  .godot/imported/herb_bundle.png-85dfbc16c716a4dd7f47296db0ae6c19.ctex
   460232   11517552  256dce40a4c20a511225960e79954925  .godot/imported/herb_emblem.png-ccc463d7b11ba97eb36d0ceea7ec11b0.ctex
    92372   12728176  a37c75bd8e591b5b18da7ba4ec438855  .godot/imported/herrick.png-654e1028dfd8b0cef59476e4f9d4e63e.ctex
     5352    3409664  98ca914a510354f797295d447bc91b69  .godot/imported/herrick.png-bc85d1d38d5107adda6e9704b7b83770.ctex
    23246    3415232  be5830e7958d0468b074cd8d23f0dcee  .godot/imported/herrick_idle.png-7e5140f1012455e01203698920b9d2a5.ctex
    95520    3438688  564058700bea293f9d1077be3de3d3db  .godot/imported/herrick_walk.png-51c45772725b620c272a63bc28ee6efb.ctex
     7610    1702128  b725c3fed03e238e160c69e1928aaeb0  .godot/imported/hillmi.png-470ea733230f2ee7e700a394f2882fae.ctex
    99472   12820768  dd846fb2796edc17f2d4ca1e4164b528  .godot/imported/hillmi.png-519ca9ed4686391bd5545f2b38891b61.ctex
     5566   14789152  173466547817ca9bf86ff0e63e355f47  .godot/imported/honey.png-108bfe73aed5a2a5e31010b431db0f82.ctex
      274   11978000  dbe4cb2ff84c19b14c3645c584eb6452  .godot/imported/honey_jar.png-ecabe1bb8712eccfe3c52a0e24b6df59.ctex
    35462     411184  5659135581c4980227d05beb3e380fc6  .godot/imported/inn_chair.png-99663878c0657a3e41c44d25298868bd.ctex
     1710   14550768  bcacdbe83c0af9f848d13c97456702e0  .godot/imported/iso_tiles.png-b86c7dcc861e20f9cff5b735ce8c9162.ctex
     5676   14794928  c41e0b2b4aea93774c191d6cdc0a0898  .godot/imported/juniper.png-042b14ef5a8bb5a5339339341319e291.ctex
     5738    3534416  0928bc452b1372e1ae2e075a84bc671e  .godot/imported/katarina.png-0c59b3e93a2c15309e576ebe3663a9f4.ctex
    95896   12920448  b8bcfa0bcddd71ff6106f259d5e1fe39  .godot/imported/katarina.png-ce5668be76b155572fdb0e7d33eba4ff.ctex
    21440    4819440  50da6089e95fe0adff50bbca437c01e0  .godot/imported/katarina_idle.png-881c621a1d741a6b554ce3437a1969a1.ctex
    30078    3540368  b5f860ae56188ef58bb92fb890bbcf1a  .godot/imported/katarina_idle.png-e91e69f2fb48879f3ae910b5ae6d1ea9.ctex
    22088    3570656  862bf3b67bb7b7353755707b84b51a43  .godot/imported/katarina_shutdown.png-a43e42332fdaf2db47d7cf4bbd5dbe33.ctex
   132672    3592960  9f25bcfef48453267b710c1e4aab5322  .godot/imported/katarina_walk.png-385d86c71fba69d607e96c811dd42d48.ctex
    58564    4841088  111f05f5578dea29d7d47dd5ac7be711  .godot/imported/katarina_walk.png-49a2a25993ed54c5ab1490bb54fe6fb2.ctex
      184   13685888  745e92cfc159ed6f39da256fe6a6e0b3  .godot/imported/keys_1_1.png-cbaf2b19b63483f0d6136b8711c1eee0.ctex
     5536   14581904  789cea1fcccadeb74ea220c0012dd7b7  .godot/imported/left.png-fbcbd7c23e57d9e3164029d3f3e5c9b0.ctex
     6936   14730304  291eaae32370622abe915dbcfe698052  .godot/imported/lesson.png-0bfc68e46228e1876a032988b083e0e1.ctex
    32758     446864  024436547af979a985abc9fc58a6f3c7  .godot/imported/linen_celestina.png-87964a10cb99632ba8a93645d3cb27db.ctex
    30068     479840  ef164d86045cc61a0aae50937e4f2edf  .godot/imported/linen_charles.png-6cc7b6f5076bfa9e038011cd344840b0.ctex
    63410   15131568  27a5f49d9ec81e49ce23e2b543e9cf09  .godot/imported/magic-motes.png-791315d908e7ba6ecd717fa6628d383a.ctex
     5656   14648176  9e4690c903956a6e801b6bd1b8ac1d85  .godot/imported/mana_large.png-2b3b7c33aba4555dd9c9d8bf44f5bd39.ctex
     5666   14654048  c39f9390f31a037e16c96bd050ba15b0  .godot/imported/mana_medium.png-80af8a09d62591135cef2e5aaa692378.ctex
     4412   14659936  c1a8266f8cb7d3be6a073ae8cc2aba56  .godot/imported/mana_small.png-08747b881399a7bfac65480a9a0463b1.ctex
      444   11978496  213d97d26e2099e380d40be7febfddfe  .godot/imported/meat.png-5189c041a52eabfe817e01cc895288b3.ctex
     4808   14804992  614f84cb66d6e40b8449c59aadd6d10d  .godot/imported/meat.png-7df81ae2494fb75dc104473238d2a58d.ctex
   149930    5059904  4be021bf2a18a1e397039fb8d27bfab7  .godot/imported/meliox.png-fe9aef1840dc67d488f03f94a880f216.ctex
    11556    1709952  d82bdd069e64731aef3eba9f33bbf61e  .godot/imported/minzen.png-75a40eb680d673d1dd64bd0ece55e581.ctex
   102024   13016560  ac4982427ae978e1bd4526f6bcddaa29  .godot/imported/minzen.png-d91337da3729bed17dee397115a502ef.ctex
     5104   14587648  bdd9ee04f1111eb7318eb36001c7fb6f  .godot/imported/neck.png-fb8a3ffdf34a711530316dce569b919e.ctex
    53884     510128  f3eb5ac746baa0e8071b585660fc8b1d  .godot/imported/oak_flight.png-8b438af033e50e3220d11788cdc652bb.ctex
    22878    3725840  99708a1f589b6c30eb598c580a8cb958  .godot/imported/pale_guard_idle.png-bd626af738cfa4bc7efe832a0ff9292b.ctex
    27780    3748928  24665a3c567dbae0da1515f7c39d5374  .godot/imported/pale_guard_shutdown.png-a6237bcac1b25ec748c4f3de3137a726.ctex
    96558    3776928  e0ae9122898143bbecda894d27490523  .godot/imported/pale_guard_walk.png-e5c15a9951be73a36f50fc8f3d233d8a.ctex
     8094    1721728  816a6aa9af2e5acd0577add45558d502  .godot/imported/patrol_guard.png-051cdde233af86fe64d639c1d220e3ec.ctex
    96746   13118800  f66f1573f42dd5fbf6951eb3099b6bbd  .godot/imported/patrol_guard.png-495ffdb6dd25b280d781ef36e78abeeb.ctex
    25624    3873696  20b15b5045cdecb15c01cf64501e0425  .godot/imported/patrol_guard_idle.png-bd4c8d938131a1ad1987a2ccc29a054b.ctex
    36074    3899536  57dd582f05e76f3fdf46736900b81ed3  .godot/imported/patrol_guard_shutdown.png-4dd4b0037594fe2d4d72a636c7faf2db.ctex
   102892    3935840  ff43e84467fb4aae16a453e53fb0d7d3  .godot/imported/patrol_guard_walk.png-369f9d03ec0bc07a3e281e76acaa1b57.ctex
     6744   14664560  9a8174fcbb6d5ee008b703f1ed4e8bab  .godot/imported/plan34.png-5185f581d175b97ad1795f896d764795.ctex
     6234    4038944  db132f91897948a01552605ba727859c  .godot/imported/pyrokar.png-03774158b28b0f8ea187fefc923a2242.ctex
   100948   13215760  776e883fcad2675d0231723892a9e9d0  .godot/imported/pyrokar.png-b969e8834dc7c5d1aa4a43887b6a2419.ctex
    35448    4045392  40feeb21c7101649c9d54f25faa662db  .godot/imported/pyrokar_idle.png-5db88b6972598f1fb8f9b4d89536812e.ctex
    23228    4899872  4970a80d60b9c9ee18d437351d117bc0  .godot/imported/pyrokar_idle.png-93726743bc3ecdc46817d701f324e37d.ctex
    32446    4081056  11a97aa54ff5d5008d0b2aacd2b822ba  .godot/imported/pyrokar_shutdown.png-dbe6239287aeab2ec52c2352e2a218b3.ctex
   152496    4113712  8a878d964371a3b02ef5d99b6d71132f  .godot/imported/pyrokar_walk.png-0fd382360ce911bfd2d044fb7a9f983b.ctex
    62170    4923312  adbec6a4f20715763d01ab73f21858f5  .godot/imported/pyrokar_walk.png-f54026fff18fe7ff9adf05a44f79f458.ctex
    38038     564224  c70ed1aa371177189001d274d1299411  .godot/imported/quilt34.png-a99d10a43a8399e264f1e9b09dc32189.ctex
   142926   11979152  4caf2ed6742eeec64e7949362268a37c  .godot/imported/ration_plate.png-277766e5cc13a0c64e9c77cb8d6f4321.ctex
     7380    1730032  be4599ec3810d80aeb48c872b8452f29  .godot/imported/rest.png-84bbe6d9219fc3f5a687de27dba17901.ctex
     3280   14592960  c46bebb9a5903102ee1b30e866089904  .godot/imported/right.png-fe5bdddb007e2e8bac848266e482f227.ctex
     7132   14596448  47c70f9740641b2c6e62d2e1d2fd4758  .godot/imported/ring1.png-91b75f4717516385c49c833deaed61ab.ctex
     7022   14603792  c0f87cf001a45992a79430b549e6088b  .godot/imported/ring2.png-e6d19d6642a15bff0f219ab309a824db.ctex
    33216     602480  6bb9177c32d9c2b55e53fe5b925bd501  .godot/imported/room_chest.png-7597535317fbd8f6ba058969badc2da8.ctex
    34402   14201024  6e1870d191703e896485767d5e1a7bbd  .godot/imported/room_chest.png-df1d76c23e93f0324898e54c8ab236d6.ctex
    34864   14235648  a5f13c20c436a831d9de6dc11da03e64  .godot/imported/room_rug.png-bd49d3e6930f45513ee1ca2776bba6e1.ctex
     4032   14671520  ff830450671584e3dc02b14ac13fe995  .godot/imported/salted_meat.png-0b678135fe99cd356b8ca36fd7da136d.ctex
     5592   14810016  d1fdd062c5472b189d518653e82bae6e  .godot/imported/scrl01-molit.png-83b5689c82bc1539325b2f0f9de308f4.ctex
      402   12122288  3342a1f95b4541fc41b1415bf0e54100  .godot/imported/scroll.png-41f7d84a31c8f7b29100d2a8a42ffb30.ctex
     5210   14675760  ff9dd2edaa1e74f0f5ef361c604679fc  .godot/imported/shard34.png-af1a1efa6fa9b6f867b8bc012120b52a.ctex
     6524   14681184  15af6374b613de8aab07c6e57c5a8efc  .godot/imported/shelter.png-744661c18ba3b40a5753b3bfd4f06e44.ctex
    20580    2738608  5cf928953550a3e275ff6ad2307ddff3  .godot/imported/shield.png-98cb0cc4d842c0cf970814edda4b2094.ctex
    37268     635904  7e56572dff2cc1a6107e8a5c5f9c5d64  .godot/imported/shutter_window.png-350f604473f23b8d4b3e76ea432e56a9.ctex
    41848   14270720  ac6b7a8ec30c8086762a249bb3a41142  .godot/imported/shutter_window.png-83f2102db68f3084e871d0ab2917e646.ctex
  2294032    7236816  8e32da83935b435465c7458006f7c4b7  .godot/imported/snow_sunset.webp-4cfb4d3abe2d8f5f74cd4b5f6e35ca33.ctex
   162324   15195200  2cf857be409deca0f86fe573e43d7270  .godot/imported/snowfall.png-526e6aad0bf4d4f25468a150757e1368.ctex
     3968    2759408  7b1eca084902e889a271c4c2cf0a7ebb  .godot/imported/spear.png-1201b197e0af12935d9f4684d4f8f534.ctex
    10054   15357744  c2630b46a4b8d5f048b4df7a00b23f7d  .godot/imported/stagger-flash.png-9332777c7d1493249df995b2795e9736.ctex
    42668     673392  b157ef3b947fc2717c5295854644ab4b  .godot/imported/stairwell.png-f9b9fae755724bf55aa30bd09ed483b8.ctex
    23042    2763584  80f3745ecc75de6c29d6939dc3df86e4  .godot/imported/steelBack.png-e49824cdf34c7af974db0e85f328f3b4.ctex
    23210    2786848  9c0167d940fa06d1c93cdbc642c555f1  .godot/imported/steelFront.png-51992fb2b46addd30cc2d2b52dde3752.ctex
    57170     716272  1b81d61d2a37547e7df074610a27bde6  .godot/imported/stone_flight.png-36ea6b263088f297b553f27e35651066.ctex
    35682   14312784  315d2b05aee49429433661fa7e67cb45  .godot/imported/stool.png-2fae8206f8976751cbfbb98bd1b7a2e2.ctex
    35386     773664  69151ee60a00bf3157a15d8847987234  .godot/imported/stool.png-c4a72672957a22bc215f33f501b909d0.ctex
     3538   14687920  232a0214e2f72e4c4ff97bb21b1b5d94  .godot/imported/stout34.png-99582cd40042d7ede0c5bd23ea925f52.ctex
     7328   14708768  a1332aeccd469ea5705695ddc8ba4199  .godot/imported/strike.png-1168575edd3a07c77984fb55f566fbbd.ctex
     6116    2810272  85492f6a4cbce586dc1aed14ed8863f0  .godot/imported/sword.png-caf2750caaf90c41c6358cf33ff14fad.ctex
    97980   13316928  2d4087b3c8bb02416595053775e67a92  .godot/imported/tan.png-917b6a57bf58f098541dde51301acf70.ctex
     6020    4266416  c1018b181a4ef87a2b9dfb4339de4b93  .godot/imported/tan.png-ca88a3f91c0bbe5e429672167598ea83.ctex
    20384    4985696  1aa2f26a827e934821295c81112d51f5  .godot/imported/tan_idle.png-340e5a947c541224bfe84a4e706cb88c.ctex
    27164    4272640  0a1f60670151b33c4349c0fc4e9c213e  .godot/imported/tan_idle.png-f161d3c39a004b9c9894096476945040.ctex
    35240    4300016  4873fe2a060fc5490378c533cc37bb48  .godot/imported/tan_shutdown.png-4da4b9c97c712f7e9e57ba00ee793f93.ctex
    53404    5006288  00a981c4b04374ff71785e85fb2c0400  .godot/imported/tan_walk.png-471373ad10ab568edf80a7177ad6f124.ctex
   113878    4335472  2a91c551b3d1007022114301c24b5318  .godot/imported/tan_walk.png-d9aa9fd6409114b8eeeaa93b1587cbb0.ctex
    96250   13415104  5a086d05e57cfc2fded39465e1adaeaa  .godot/imported/tardin.png-1cd677f4b514cbc37401e7d85da9cf0d.ctex
     7622    1737632  d9773971d352de4b7d7f7103c5e777a2  .godot/imported/tardin.png-af0db2ea39c3a848f0a0edf489bbb294.ctex
   203008    1745472  d68e9524492a9612ea7939ba731558b2  .godot/imported/terrain0.webp-2de5ed7e9f7cf2ebd072509cbc508329.ctex
   203790    1948688  5fe782cf097dc58e3bf59b05c8876a3f  .godot/imported/terrain1.webp-621978509b0f4e73d795333fcceb8d8e.ctex
   190302    2152688  c382e02aa0fe32ea23a8cebbe219c560  .godot/imported/terrain2.webp-3e50f0b447e4267f5f41ed430f400809.ctex
   179930    2343200  df8555208d330040d2d497f2f5c7955e  .godot/imported/terrain3.webp-e0a4e16612cfc49b58428fea3b961383.ctex
  1601720    9531056  e197980dcbcf52a793ecb544fce11b04  .godot/imported/title.webp-d9ceb161fb05eb572c575d6fc695f8af.ctex
     3782   14691680  a58e536cfd31b3fa36c3463edab49e29  .godot/imported/tool34.png-5dcdc251b7c6a583bd8e5de649746f37.ctex
     5834   14695680  5f1e457eece247c8400fde9d2a071890  .godot/imported/valor.png-a5f65e780757dfbf5ac9ac5c0addcfb4.ctex
    32018     809264  bcc694742efdd0d7dfd804f9d3c71dce  .godot/imported/wall_banner.png-044aa4ccbaf8ac712c27ac87adef6b8b.ctex
    33568   14348672  4b3530b3f255824d00c6880135f56a3d  .godot/imported/wall_banner.png-9db05f126c7d84d41da523528181c384.ctex
    36392   14382448  481c1f71773ff2aff67291470b8340f1  .godot/imported/wall_sconce.png-0a2e5b71914bb124b915dfed6ab50eeb.ctex
     5996   14737456  a627b35adda8c9d7e6a05982de8a1bb0  .godot/imported/ward.png-a9097a589bf198c7e9e2a0c7bbd30c2f.ctex
    40554   14419056  2a35a11d75ce56b63d2a78c6e627b3ee  .godot/imported/wardrobe.png-51a450b450d2ef6503b3d916f4cdfb43.ctex
      380   14459824  d0c8b106dddd7a4dd220a95198629039  .godot/imported/warm_masonry_tile.png-d9565741e91efcc5a2ab22af362d120f.ctex
    44928   14460416  4b000437f27ef34b99849c1634eb5eb5  .godot/imported/washstand.png-896c90e11c030edba0205245442e2d15.ctex
      444   13690144  7515194240656747a21f34186e45d3fd  .godot/imported/window.png-19ff5ae1f4c828d27895f92e1dc7fbac.ctex
      422   12122912  83e9be9496e22cb7388aa66f6be89961  .godot/imported/wooden_barrel.png-caf2480bc53bb368e710d56bd1b78171.ctex
      892     841504  ebd60f08ca25c3539724ff81a091547f  .godot/imported/wooden_door.png-761db54ce30cd5bf9e64ee855e3092b4.ctex
      948   14505552  ef8e1c81f12b138a22d9bf6c7fc7bb08  .godot/imported/wooden_door.png-a0cb719d93a1f89b456b6f553436cebb.ctex
    35302   12123552  917d4fad80fcf92d010e74a5aee1c780  .godot/imported/wooden_table.png-7e573a7a28d2534702134aa6aab0ad42.ctex
     5318   14815824  c574b38c8684a9d0e710b276563460d1  .godot/imported/wormwood.png-a1f7e20552e1046e182fd8fda3af84a6.ctex
    43840   14506720  efd67c474ad2264f1d6ddebbbba1ffa3  .godot/imported/writing_desk.png-099ee05d90c296c50deda17b635addc1.ctex
     5270    4449568  0581249a26c3c34c42be99f82baff289  .godot/imported/xand.png-37cf9d337e63065a0a5e1a78e1081127.ctex
    83732   13511568  3ca5ebf771aef41ec84e0010eb89ae0d  .godot/imported/xand.png-ec69815f5ca7ebf5852e50abfd8cf767.ctex
    26822    4455056  0f2e0868e67fbbed82ecea7fcd190017  .godot/imported/xand_idle.png-2e2a8127bdc88d7b4b7ea35ea2b19fba.ctex
   112922    4482096  b3843aeab1a810f071162467b71e8c36  .godot/imported/xand_walk.png-af906a82fabd325e87b41b03f951cd1c.ctex
     4980   14821360  00a603cb5cffd2a437d3dc6d4101aa1f  .godot/imported/young_wort.png-752ae02f99dce5a17eec60b96638287e.ctex
    87642   13595520  ca76a3fd746ef7d1a4cc2965ac94e7f6  .godot/imported/zereks.png-1fde750778f942b446977039872d9274.ctex
    10466    2523344  0d3b34690c1a197099c00b74811c2938  .godot/imported/zereks.png-2b85b3880bf91d136cf19f221d183a9c.ctex
    13691   16513856  db613cffe121c25a8baf47f5a5b89dce  .godot/uid_cache.bin
      190     886832  9a09af28c8c4b9208ffb0f561a66e895  assets/atlas/0.png.import
      189     930432  8dbef3686ce65472fa9a60faa20fed9b  assets/atlas/1.png.import
      191    1391312  ea186c17d431925224794285466cb628  assets/atlas/10.png.import
      191    1443632  caa0ff61b954b72cd6f407522d9c6735  assets/atlas/11.png.import
      191    1494128  a32774e5d8fa70f1e98ced78bb841b7b  assets/atlas/12.png.import
      191    1549840  2f28a55633dbcb36b18302c67f47e052  assets/atlas/13.png.import
      191    1611824  684d77d415abb853db0fc6727bdd4c43  assets/atlas/14.png.import
      191    1677760  96817ebabd0f333d1ebbd15c917deef3  assets/atlas/15.png.import
      190     980096  fa2266ff139a6aff987db09539ee28f4  assets/atlas/2.png.import
      189    1030288  94d99c8f96616048cb1ad4e2d2f13d90  assets/atlas/3.png.import
      190    1079360  5b01d199528dfe9426b920ab55f68b11  assets/atlas/4.png.import
      188    1145056  821adf317dfedb1c746934bd074ccd69  assets/atlas/5.png.import
      190    1177120  1c4010a2d056deb645523e5d1406c2e1  assets/atlas/6.png.import
      190    1246864  9d1aea0e3ac619b3b27ebe89bb92c093  assets/atlas/7.png.import
      190    1312736  fca4048245651e48c82a5d1f8fda6be9  assets/atlas/8.png.import
      190    1352592  4172d953fc5b16bdca2c52d89e7ce246  assets/atlas/9.png.import
      194    1685248  4d3de271cf12e2b474f5ba5d51856066  assets/atlas/balin.png.import
      195    1693680  3d1a4afdfde884c555fb78cefb55c259  assets/atlas/dvalin.png.import
      194    1701920  5c879160705f0dcf85d42c325d62fb81  assets/atlas/grudo.png.import
      195    1709744  a80bff3dc55f71cc4e63e0fa07ccc162  assets/atlas/hillmi.png.import
      194    1721520  b897f1cdae062828e5f9b05c7fe8a7e4  assets/atlas/minzen.png.import
      201    1729824  ebcc68fdc81616f7c321e50030caa946  assets/atlas/patrol_guard.png.import
      193    1737424  cf8414064a611a965dd5143eac8a8210  assets/atlas/rest.png.import
      195      34992  f4359017a7b6c0f3a79e74635603e3c3  assets/atlas/room/barrel.png.import
      192     222016  ec7f45f5683e3b1cc728f4746fb6738b  assets/atlas/room/bed.png.import
      204     252576  8d6ff212ea4e5a7697bf239795fd66e6  assets/atlas/room/bedside_cabinet.png.import
      197     306032  221d7e2fe8eab386ab477c80c2b7d100  assets/atlas/room/beer_cart.png.import
      198     349008  e20cc35de65a668ec509c79c0cd7631a  assets/atlas/room/bookshelf.png.import
      197     371296  1c1c9ee6a3f383e1ab225a867b627eaa  assets/atlas/room/coverlet.png.import
      194     410976  c9816ade1425d36cb481362b3ebc00fd  assets/atlas/room/crate.png.import
      198     446656  487c54655ed04d7c094701f559ff3b83  assets/atlas/room/inn_chair.png.import
      204     479632  7916df3e933653f9a3a25d70b1ed8c81  assets/atlas/room/linen_celestina.png.import
      202     509920  a20a8af0bc3e577794adfc6df31c3773  assets/atlas/room/linen_charles.png.import
      199     564016  f7d9804e32fe594170d1f7105f708f4a  assets/atlas/room/oak_flight.png.import
      196     602272  a8da672f987cc838a924f726252eaf56  assets/atlas/room/quilt34.png.import
      198     635696  0144bff32f1fb09fdb6eec206c34c6da  assets/atlas/room/room_chest.png.import
      203     673184  a767c90de42c7ae787ac169f8f4f1d8e  assets/atlas/room/shutter_window.png.import
      197     716064  e40e7002c2e9fcf0670fe1ead0ea5b94  assets/atlas/room/stairwell.png.import
      200     773456  57db5fd0a6c141ed0013ba4a671953f4  assets/atlas/room/stone_flight.png.import
      194     809056  7aa224a9f9b4c80e002e259ca1f94a2f  assets/atlas/room/stool.png.import
      200     841296  e4fbf7619d71405b3250823568e9d3d2  assets/atlas/room/wall_banner.png.import
      199     842400  2a27a4afd647ef44245ee106c1a3a1f9  assets/atlas/room/wooden_door.png.import
      194    1745264  d468c8ef224d87ab56f6f103392f1d46  assets/atlas/tardin.png.import
      197    1948480  6aae8f82475f6efafd1aa4fb72b5e415  assets/atlas/terrain0.webp.import
      198    2152480  c07404e98c9baac10c428246fc912fd2  assets/atlas/terrain1.webp.import
      198    2342992  cfe37facf13093e315f26f3d176bdcf7  assets/atlas/terrain2.webp.import
      198    2523136  286436e71364791409a543f6401505b7  assets/atlas/terrain3.webp.import
      195    2533824  492865b1f0388d446d8458b2c79c561f  assets/atlas/zereks.png.import
      191    2546480  e0cf00ca67b8957fecfea36d99ea574a  assets/characters/fittings/axe.png.import
      192    2555696  8ba68fee01b6a570de07b76c27c2b81b  assets/characters/fittings/belt.png.import
      193    2573088  daba5c6fa7025cb71ebcf3ea6b43b941  assets/characters/fittings/boot.png.import
      196    2585216  c501822587523ffd28637cb7423d68e9  assets/characters/fittings/bootRear.png.import
      192    2592544  3f04317ce394821b4111cfb97f637ef1  assets/characters/fittings/bow.png.import
      198    2613840  5139e3dca159e14ba957c16a8081378c  assets/characters/fittings/broadBack.png.import
      198    2637360  eaeeb651147915b4cc4b21188d54b27b  assets/characters/fittings/broadFront.png.import
      194    2657952  86cc8f14183655fd399e378089eff9ca  assets/characters/fittings/cloak.png.import
      197    2669968  f323ae5cb1fb28e689a7d37b49be2e7c  assets/characters/fittings/crossbow.png.import
      195    2678224  6827e490f377e9d0eea82d25ef02539a  assets/characters/fittings/dagger.png.import
      199    2685184  2ed83ac3842d6024dcd438c7f00d96bf  assets/characters/fittings/greatsword.png.import
      195    2699328  cf7f1ab0501a899b95d1f75b794f71f7  assets/characters/fittings/hammer.png.import
      193    2717968  7e1f6ee464d00b90e9b454f7ec957134  assets/characters/fittings/helm.png.import
      196    2738400  79525fc0a44a4d3d9e637163aaf92931  assets/characters/fittings/helmRear.png.import
      194    2759200  bf8cc41343c1b3713999984d2e03e4c4  assets/characters/fittings/shield.png.import
      194    2763376  218079de85485e472a283e5319bb4c5a  assets/characters/fittings/spear.png.import
      198    2786640  3412617c1ba0cb591d258508364c8831  assets/characters/fittings/steelBack.png.import
      199    2810064  7752c4f7a73f47dacbd1df38c0416c54  assets/characters/fittings/steelFront.png.import
      194    2816400  040b4b7cb0a85500c7ff2beed12e9a9a  assets/characters/fittings/sword.png.import
      194    2823248  5ba810585877ec86a66d845326474c07  assets/characters/pixel/bronn.png.import
      199    2847984  ac5f22a67b96bc85f4634a3712bcb6f9  assets/characters/pixel/bronn_idle.png.import
      203    2871088  7b43e10d706b473a1fd718362bf84795  assets/characters/pixel/bronn_shutdown.png.import
      199    2974224  72cd53064fa4d3384f882f84b067b08e  assets/characters/pixel/bronn_walk.png.import
      198    2980128  1b32a7f0b73caace81a2f97c2dd5c0a5  assets/characters/pixel/celestina.png.import
      203    3009536  15c1150ffa43df104c7f5eacd1949c6d  assets/characters/pixel/celestina_idle.png.import
      204    3033664  3a4c602632677dcf295d7fa6ff51a4cd  assets/characters/pixel/celestina_lying.png.import
      207    3061696  23a53a98963381e728b8f2c2c27c1366  assets/characters/pixel/celestina_shutdown.png.import
      203    3193680  c2efe211a8f0198f9ca5032e02da6dee  assets/characters/pixel/celestina_walk.png.import
      196    3199424  0745d05c357c1e222a58b060c99666b4  assets/characters/pixel/charles.png.import
      201    3227888  242181f9497b1eaa19a7922ec808d090  assets/characters/pixel/charles_idle.png.import
      202    3249808  89ea8ba724f993a3cea028d0175cbefc  assets/characters/pixel/charles_lying.png.import
      205    3278304  84fc7143bb31ff025ce69597d5295602  assets/characters/pixel/charles_shutdown.png.import
      201    3409456  333ee7d737c0ed8cf7b17b05074519db  assets/characters/pixel/charles_walk.png.import
      195    3415024  db9cfda3c95d8f41234593b3ade10d6b  assets/characters/pixel/herrick.png.import
      201    3438480  de1f46ff2e29d3c264408e4e0c83e801  assets/characters/pixel/herrick_idle.png.import
      201    3534208  590295b0d4eec713a42489d209d2eb0b  assets/characters/pixel/herrick_walk.png.import
      197    3540160  4235af5eb970d658b9e2d7a0a995ac7d  assets/characters/pixel/katarina.png.import
      202    3570448  0b15c768a77ddae27f19528a095d3e4a  assets/characters/pixel/katarina_idle.png.import
      205    3592752  cd1338ec0d35f9d89a0fd4c7d08e7c54  assets/characters/pixel/katarina_shutdown.png.import
      202    3725632  4064f98a958bd9bea7ff1173f109b460  assets/characters/pixel/katarina_walk.png.import
      204    3748720  511e9296522bc3167ad1edfa50e5f9b0  assets/characters/pixel/pale_guard_idle.png.import
      207    3776720  247c1c21450e924e741267af919422c7  assets/characters/pixel/pale_guard_shutdown.png.import
      204    3873488  c086fa59bf2f92b07aebf62e59831247  assets/characters/pixel/pale_guard_walk.png.import
      205    3899328  1205a28217e67a0e752bf6929c4b32ff  assets/characters/pixel/patrol_guard_idle.png.import
      209    3935616  fb75be393895213fb7b424583b356e38  assets/characters/pixel/patrol_guard_shutdown.png.import
      206    4038736  17b7e8a2a3291d216e574b638d593bbe  assets/characters/pixel/patrol_guard_walk.png.import
      196    4045184  5284954310ab84c17c3fc03395e08069  assets/characters/pixel/pyrokar.png.import
      201    4080848  764796310ec3d180706a32a86f0accde  assets/characters/pixel/pyrokar_idle.png.import
      204    4113504  c6e3312d496d8edd32b7d3828572ced9  assets/characters/pixel/pyrokar_shutdown.png.import
      201    4266208  05169cf4664f78a0f9fb37f4819c4f6d  assets/characters/pixel/pyrokar_walk.png.import
      191    4272448  0413fb92a53b0438f96fce6c32374e8b  assets/characters/pixel/tan.png.import
      197    4299808  c593a31bfdb3828f0d9eac6c4e328cf1  assets/characters/pixel/tan_idle.png.import
      200    4335264  c1691f928c505f85a95be4aaefebb221  assets/characters/pixel/tan_shutdown.png.import
      197    4449360  e4b530fa81816106ebe543c57d313edc  assets/characters/pixel/tan_walk.png.import
      193    4454848  2610e80f4ae009d8489f0103e028d640  assets/characters/pixel/xand.png.import
      197    4481888  797b0a7f22e5dbb5a4557a5d18c8db47  assets/characters/pixel/xand_idle.png.import
      198    4595024  ac0bed1776bb5142585db2a400a2cd64  assets/characters/pixel/xand_walk.png.import
      199    4614944  849f31216ef2ab8e9a94d925a4c61c39  assets/characters/wardrobe/bronn_idle.png.import
      199    4663136  a384acd48f2f6a0e3392b7fd0234c31e  assets/characters/wardrobe/bronn_walk.png.import
      203    4685312  a4c5fc56c6ff69a833745801187a22cd  assets/characters/wardrobe/celestina_idle.png.import
      202    4743392  037bf589f5003e248e5cf47b92c961d4  assets/characters/wardrobe/celestina_walk.png.import
      201    4765824  eafbf2d8b33752231c894aceb7f414ab  assets/characters/wardrobe/charles_idle.png.import
      201    4819232  81dea459b1a33a16f152c6e92d9477d5  assets/characters/wardrobe/charles_walk.png.import
      202    4840880  c97122c45a39b8fdd7421babf6bce8c1  assets/characters/wardrobe/katarina_idle.png.import
      202    4899664  dcb99e4c02c8d31089c6bf282b60cfd2  assets/characters/wardrobe/katarina_walk.png.import
      201    4923104  328e8d3e56ccdc6f60e3154dadebc069  assets/characters/wardrobe/pyrokar_idle.png.import
      201    4985488  d06b8b69cc10fb697c522a2af1ba47bc  assets/characters/wardrobe/pyrokar_walk.png.import
      196    5006080  5708b67a9a63d62b4b5f1d08606ff315  assets/characters/wardrobe/tan_idle.png.import
      197    5059696  c61518838c2a36f2b7c572fc0b0c7bbb  assets/characters/wardrobe/tan_walk.png.import
      194    5209840  8334482f46afb4a875e0f02475d5615b  assets/codex/meliox.png.import
      213    5211216  a250d23e818319f49d28807cb2d0ec1e  assets/enemies/enemies-skeleton1_attack.png.import
      211    5212864  37755c321ee992e56265def652f6fae1  assets/enemies/enemies-skeleton1_death.png.import
      211    5213504  1425c99774cf1303bc2e4a9d85cdefb6  assets/enemies/enemies-skeleton1_idle.png.import
      215    5214544  02ef562e05e872f21dd3bc8890c61239  assets/enemies/enemies-skeleton1_movement.png.import
      218    5215344  803cf684cf4aec44b0f412ce93fe5204  assets/enemies/enemies-skeleton1_take_damage.png.import
      213    5217088  a247a6e9c19d8e92ec427dec8e114a66  assets/enemies/enemies-skeleton2_attack.png.import
      212    5218848  ecd92c2830b457b0187cebc8ec558395  assets/enemies/enemies-skeleton2_death.png.import
      211    5219520  44dd241fc261c429a74ced7cf01b8dac  assets/enemies/enemies-skeleton2_idle.png.import
      213    5220672  5b4e42dc87bd62c47df43563da76981f  assets/enemies/enemies-skeleton2_movemen.png.import
      218    5221552  238fe64c022493ca787b48b83e3bd63e  assets/enemies/enemies-skeleton2_take_damage.png.import
      211    5223808  0fe1c839e592b6d792573addc3c0d7a0  assets/enemies/enemies-vampire_attack.png.import
      210    5225184  da0572ae4b1aed961093e901609d86d6  assets/enemies/enemies-vampire_death.png.import
      209    5225824  4eea6b49aa0b7fd43afce9bc4ceceb6c  assets/enemies/enemies-vampire_idle.png.import
      212    5226816  795515a6401c408cd57a6fe9cd1c52f6  assets/enemies/enemies-vampire_movement.png.import
      216    5227648  8a714b1d7603636c0a66d205f389ff53  assets/enemies/enemies-vampire_take_damage.png.import
      202    5960656  b5a8565a86bea49b766e049005ce2b50  assets/environment/citadel_gate.webp.import
      202    7236608  ba812ebd270be91bcc82e3bb9412d956  assets/environment/citadel_keep.webp.import
      201    9530848  9a829238a87b6a6b1a8a8f50a00d2b9d  assets/environment/snow_sunset.webp.import
      194   11132784  cccad37df633d28fc3ada3fb59e007e6  assets/environment/title.webp.import
      195   11515888  fe37323acd84db22aae9d7f5415b26d7  assets/objects/ale_mug.png.import
      194   11516528  80ec99c2ad827e8603b96bd56b059740  assets/objects/bread.png.import
      200   11517344  96521e3e89e61adab0b8ffdedcdf4d2b  assets/objects/herb_bundle.png.import
      199   11977792  5b88b87fb5a8819891ebf246c701151c  assets/objects/herb_emblem.png.import
      198   11978288  90800c98a72737efade32848b86e7864  assets/objects/honey_jar.png.import
      193   11978944  cf548a7b24370a991ad9f537f0a23213  assets/objects/meat.png.import
      201   12122080  c6bd4b156f179b5eef4a471c7a9135fa  assets/objects/ration_plate.png.import
      195   12122704  21e347c30b760c309cd5415bff98928b  assets/objects/scroll.png.import
      201   12123344  44b7aa8132e7d6a076731c3cbe070995  assets/objects/wooden_barrel.png.import
      201   12158864  35f27f360ccbff7715bcb6d5bc80f282  assets/objects/wooden_table.png.import
      194   12253568  55611a5efe7eee91c4c3134f5d4e88f4  assets/portraits/balin.png.import
      192   12352320  02376398397605917d6496a4da06f9cd  assets/portraits/bronn.png.import
      197   12445424  519e25f1b1d97c293ecbc36c6829123d  assets/portraits/celestina.png.import
      196   12536032  a0e9d4dfa2d27afb3e96c644c9b58686  assets/portraits/charles.png.import
      195   12633504  a60a755897409f53830b319889352bb8  assets/portraits/dvalin.png.import
      194   12727968  6a212dddd9e35d0f6d13c0c11005b5d5  assets/portraits/grudo.png.import
      196   12820560  827e8d2d83dd9dd0c477dad199af5642  assets/portraits/herrick.png.import
      194   12920240  b5ed8a865975c1c7b7b017150b2b1ea0  assets/portraits/hillmi.png.import
      197   13016352  0a6cb04a5a48c4fbbe0e1dbed1de6fd1  assets/portraits/katarina.png.import
      195   13118592  55c3a736a83c57648bd27d203c8c34e7  assets/portraits/minzen.png.import
      201   13215552  96c141a1c7a34befd1200afa8897157c  assets/portraits/patrol_guard.png.import
      196   13316720  b390432817f44b3c675bd3a9653ec644  assets/portraits/pyrokar.png.import
      192   13414912  449dc50fa30d7d9e7b255f85a1f8d7fc  assets/portraits/tan.png.import
      195   13511360  ee47588ac63f72365c1dbaa685904271  assets/portraits/tardin.png.import
      193   13595312  1dfc93cc59a1fa5d87e7f5b8254f3503  assets/portraits/xand.png.import
      195   13683168  6c997377bc9b936563377b9ed285be29  assets/portraits/zereks.png.import
      195   13683616  52fd56218c89a3a3446d5af62c6d9119  assets/props/dungeon/chest_1.png.import
      195   13684016  a181bbdbe4750ca0b0721d3764ef92e2  assets/props/dungeon/coin_1.png.import
      199   13684432  bfd2d7c7731e54578ab39d96bbae0074  assets/props/dungeon/flasks_1_1.png.import
      199   13684848  f7e9eee99ab0c3cd04c6a86a98ad3375  assets/props/dungeon/flasks_2_1.png.import
      199   13685264  e07207c569d2149986935477f9200115  assets/props/dungeon/flasks_3_1.png.import
      199   13685680  ce21d32377679bc9cab4e12021a4fc6f  assets/props/dungeon/flasks_4_1.png.import
      196   13686080  1950750150ad3b2f1ac15337b63eb1eb  assets/props/dungeon/keys_1_1.png.import
      194   13686800  2bb7f2d3643164852ace073782e9adae  assets/props/fort/banner.png.import
      199   13688288  ba9c78c7d23b2f18915a038e7c5528f1  assets/props/fort/closed-door.png.import
      193   13689408  a2aea19ca4a60507d5e523fa4697608f  assets/props/fort/door.png.import
      193   13689936  c08801a943b455ec132025f09eca1d0d  assets/props/fort/flag.png.import
      195   13690592  b70e3030ca6582e70acf46a1afdeb433  assets/props/fort/window.png.import
      194   13726096  46499c0840c3b8401c19eb3d3ac67314  assets/props/room/barrel.png.import
      192   13946400  610f3e7b183fb6a2bc5fb3b1700e8ebe  assets/props/room/bed.png.import
      203   13981008  6a94a89d1f5037b75d900f7f4fd979b4  assets/props/room/bedside_cabinet.png.import
      198   14024352  94a575e9c5c469477449c124ae2b21ee  assets/props/room/bookshelf.png.import
      194   14053824  b28ad0236929ae4dd334a54576f8acc9  assets/props/room/chair.png.import
      204   14141600  9f7f9dbcecbfca4dc353ce8b4fa6f625  assets/props/room/charles_blanket.png.import
      193   14181936  dd58cc8624c58d9e50f367b06af74e09  assets/props/room/crate.png.import
      205   14200816  96d7a0080c550176ffd07b97b7a75439  assets/props/room/floor_candlestick.png.import
      198   14235440  002f357937bbae90e74bccf5acbcd886  assets/props/room/room_chest.png.import
      197   14270512  555e527524b59efab8c5b67d06f357f3  assets/props/room/room_rug.png.import
      203   14312576  8d714102b1efc465d63c7b1905101cb7  assets/props/room/shutter_window.png.import
      191   14348480  3207b7ee3640f18997ff9369722dfe9f  assets/props/room/stool.png.import
      200   14382240  d3f5362f6dc119b4c6bffefb907c016f  assets/props/room/wall_banner.png.import
      200   14418848  56e7b3eede113da56ece3aa7d68fa9a7  assets/props/room/wall_sconce.png.import
      197   14459616  24431d75d5746798316cb1c79ab9ce2f  assets/props/room/wardrobe.png.import
      205   14460208  c7ba830610d7658c64606f73ed1b2334  assets/props/room/warm_masonry_tile.png.import
      198   14505344  7b43f4bd06a5e7e8a926b4e6e54f2050  assets/props/room/washstand.png.import
      199   14506512  ccacb5278ad19f07b8e8db53e322405a  assets/props/room/wooden_door.png.import
      201   14550560  f37b828c174cae28aa31085d5bf76587  assets/props/room/writing_desk.png.import
      197   14552480  53fd62c29f9bc513ddd3a079b34712eb  assets/tiles/iso_tiles.png.import
      194   14559328  ffbc4baccf2e7dbae950c413165ad1a0  assets/ui/gear/armor.png.import
      193   14564416  576df86e8152e238fea070abeee8b968  assets/ui/gear/belt.png.import
      194   14570336  915c1473520f43fd6f2c696205836c14  assets/ui/gear/cloak.png.import
      193   14576240  8da8509cc1408b9dc77978e970c7882b  assets/ui/gear/feet.png.import
      192   14581712  a61e7c00fc21fa24d14f298f923431dc  assets/ui/gear/head.png.import
      193   14587440  635be4896ed663bba44d6f0748bd9f2f  assets/ui/gear/left.png.import
      193   14592752  3a22306d6833bb63067575a7fefae2c2  assets/ui/gear/neck.png.import
      193   14596240  29c062758bfcb0669a01fc0492ce3cdf  assets/ui/gear/right.png.import
      193   14603584  ae18a470b1ba29fe2f2ea24df75d1cb1  assets/ui/gear/ring1.png.import
      194   14610816  1265b988a8e963fadc1df714327d4a42  assets/ui/gear/ring2.png.import
      197   14647968  2750636ad35815319dcb0bbe05266d47  assets/ui/kit/Key01-01.png.import
      198   14618672  c8902689767abff6ae8f1062392b50fc  assets/ui/kit/ancestors.png.import
      196   14624656  1ea09b4720ef0b26645e0598d4c19ef0  assets/ui/kit/cleanse.png.import
      193   14630656  8025d582c29deba1c2c9e67cb4719568  assets/ui/kit/dash.png.import
      200   14637328  6a5c5ba60b01da4f045a13f41c5d8ebf  assets/ui/kit/field_notes.png.import
      195   14643360  07a5aa80404a3b7aaa30baadba1a7793  assets/ui/kit/forge34.png.import
      199   14653840  ee28e522a1dc83184e2207d47a8d5c87  assets/ui/kit/mana_large.png.import
      200   14659728  7eb07b44e947bba545870cb83d7cf33e  assets/ui/kit/mana_medium.png.import
      198   14664352  dafa2c4a6d6a3e37eaa3af297a399d85  assets/ui/kit/mana_small.png.import
      194   14671312  47eaddec9fc05f24f041c47cc0ae227e  assets/ui/kit/plan34.png.import
      200   14675552  7d39386f6d07c6abd9e18c59a2e5c56d  assets/ui/kit/salted_meat.png.import
      196   14680976  548a65c66286f9c9fe7ef3a195183d99  assets/ui/kit/shard34.png.import
      196   14687712  d4348b7529be517892cf5b8f8e7c83b6  assets/ui/kit/shelter.png.import
      195   14691472  ea85a690c05e4154fd225efc557d5bbc  assets/ui/kit/stout34.png.import
      195   14695472  751f2d0243d369181550935d3447b079  assets/ui/kit/tool34.png.import
      194   14701520  695e864b6e5607afa705820d0e092613  assets/ui/kit/valor.png.import
      194   14708560  647ef14dd5998efd38e13256eb68745c  assets/ui/skills/guard.png.import
      195   14716096  2956cac10c940c4fa1c21b1d41d386f1  assets/ui/skills/strike.png.import
      193   14722752  d36701ae4e06932cb4e7c73483d05b1c  assets/ui/spells/fire.png.import
      193   14730096  396f37a6cabd7a62534a3518992ebd7f  assets/ui/spells/heal.png.import
      195   14737248  b95e4bfd33cb46b70ae2ed25ce7ec735  assets/ui/spells/lesson.png.import
      193   14743456  609e1993dfadb21d890f4b6d29c2e84a  assets/ui/spells/ward.png.import
      200   14804784  eff6495563759e94b085959259245e15  assets/ui/stock/Key002-Pdvl.png.import
      202   14747632  d1800c2f029b940086b11ce048570279  assets/ui/stock/alcohol_flask.png.import
      197   14753552  cd2abb7939e03601d8be3aca55b34e95  assets/ui/stock/beer_keg.png.import
      198   14758176  47386c758ab56d65b71133fa6465fd00  assets/ui/stock/collarFit.png.import
      202   14762816  b93ae9688affe3101fa2756049b84b6d  assets/ui/stock/contact_letter.png.import
      197   14768896  779854b970f8ad0353f2673af91e4a54  assets/ui/stock/decoy_keg.png.import
      204   14773824  b63924d6dd2705aa24c83ac9ea7da57c  assets/ui/stock/fire_age_potion.png.import
      199   14779264  62f83a43c3301d34e0ad84ac68654a20  assets/ui/stock/fresh_hops.png.import
      193   14784080  edcd5e0a11245ae003cddd8515ac0b07  assets/ui/stock/gold.png.import
      202   14788944  2a109189911af3317e85416c21dbb6e8  assets/ui/stock/healing_potion.png.import
      194   14794720  572b25084f9e0bcdfe924e115b129d51  assets/ui/stock/honey.png.import
      196   14800608  c691e79cb0cf7f4866e54b85c5c6b413  assets/ui/stock/juniper.png.import
      193   14809808  b63cbf663c0bc01751da92bc2167f014  assets/ui/stock/meat.png.import
      201   14815616  da28364d7b2618aa2e390060474b5681  assets/ui/stock/scrl01-molit.png.import
      196   14821152  dd80cda7a9d0282c435e41a0b5e099da  assets/ui/stock/wormwood.png.import
      199   14826352  574f18ffab24492c3602d22e8fbcfd63  assets/ui/stock/young_wort.png.import
      200   14857872  38098cc77deeff39e3b6675c83bdf15a  assets/vfx/arcane-burst.png.import
      206   14868576  035b197630c70802f6c273a1ba7a22e0  assets/vfx/armor-break-shards.png.import
      205   14876400  b813d7271152f0fc7969519783b8ab97  assets/vfx/blade-beam-slash.png.import
      204   14897472  eae4fd706e8d6f3d085c4bba55765237  assets/vfx/campfire-sparks.png.import
      200   14902000  89a730cde0ca6387c622720fd33fc239  assets/vfx/candle-flame.png.import
      201   14914096  cb9673bf20e8bb3b4c1c324d1d546220  assets/vfx/chimney-smoke.png.import
      199   14955344  84196490d89e1f69d69becc5767766f6  assets/vfx/dust-motes.png.import
      204   14971104  b654ddd230e0b1081393c6239a4a9d70  assets/vfx/fireball-impact.png.import
      198   14998720  93b4ca15aabcbf1013104c7ee5c18dba  assets/vfx/fireflies.png.import
      203   15055456  a2a3bb685c1e3c2670afaf3007cecc0d  assets/vfx/healing-circle.png.import
      201   15121392  49a6282cb74236734a2a040abe197dda  assets/vfx/healing-rain.png.import
      201   15131360  77d8f5056e738d6f82ace62e415b14a4  assets/vfx/heavy-cleave.png.import
      200   15194992  d09e32d442c92d481cab410b405a9184  assets/vfx/magic-motes.png.import
      197   15357536  6cec55761ca79870768429a5e176eb1d  assets/vfx/snowfall.png.import
      202   15367808  449d46cb6882884afa9eda57a21d4afb  assets/vfx/stagger-flash.png.import
     2295   15368016  6ceda6d926aeb093402841952b440cb3  compat/glossary.json
     7122   15370320  61e9b33c9bb60f79996f4d31f5499c74  compat/html34.json
       20   15377456  a803d7105810cf81702e306b87b47475  compat/shared_audio.json
     4787   15378176  df62b1462c4b53a6492ca384e6e9318f  data/abilities.json
   122928   15382976  30768d2ad4c06e5d021a8b20ba900076  data/anchors.json
     4743   15505904  d0531b399171b4a01df5b806d6726081  data/battles.json
     1079   15510656  4d67ca01f4870d284d477ba143f46551  data/bios.json
     5115   15511744  c6811dc1533077c2853a9327e5ddc4ba  data/characters.json
     1553   15516864  72271a018f9a0fe7ee718730bf30a8b7  data/checks.json
     6155   15518432  e771249974e5e3cee41bb8920a1ad947  data/codebook.json
    22318   15524592  c7018401519686671a2fc5198b6cf706  data/dialogues.json
     2729   15546912  12d5b32bee64d6b38ef68dfdf798c5d7  data/directives.json
      841   15549648  8f6e0e138503096da1ea0e0297393dea  data/disciplines.json
     5244   15550496  62dcb6c5748d2c1b6f00d68de4701862  data/endings.json
    26397   15555744  aa157d3aacd8a3ac9e562d6b02a376bb  data/episodes.json
      290   15582144  8160e272c4ba3ef4a7f5771f4422041d  data/equipment.json
      727   15582448  cc459859679cfdb00d8fce225db45785  data/finale.json
      156   15583184  7b06f35e7a447f3e919b32fde16a4202  data/fixtures.json
     1264   15583344  49141d43cd7f3d8f409a3e8d4e9b41ce  data/grips.json
     4120   15584608  50ae8574695190f9ecfb1deeb3dba543  data/interactions.json
      714   15588736  5a1ae3099633684bc8eb567f36894017  data/interface.json
    10650   15589456  f923ce94bff21c2b50431ddfa58dcc0a  data/intro.json
   214013   15600112  333811885890373d37059916ba514ad1  data/items.json
      227   15377488  6e5d1b8a3b08395c4b616cd4e365c47f  data/items/#armor/index.json
       32   15377728  a3c8bdc09e2f8ff50d5fba3a8b622364  data/items/#books/index.json
      120   15377760  d320e59b65dc85762aac5c9fd2561626  data/items/#food/index.json
       87   15377888  209269efb13b92919ef566c1a603ac86  data/items/#materials/index.json
      124   15377984  05cd4fb317940fe96bee8b63e2c42e62  data/items/#quest/index.json
       21   15378112  11bce19ec3e32d79b26d5c361ebf2e81  data/items/#spells/index.json
       29   15378144  e12ffcccf218e2f0ee8e820cd65f6b63  data/items/#weapon/index.json
    67572   15814128  7cca5d7389524788090fa810805d02a8  data/maps.json
     2585   15881712  15b1a53090cfdeaf37d8d10b07203112  data/pss10.json
     1979   15884304  18a2b6a5043a1dd90ee6131b6c89540a  data/quests.json
       60   15886288  621c182abda6bb56739792cea026f266  data/retired.json
    95918   15886352  c64bb83fafc84ab4c85429646f07f03c  data/scenario.json
       68   15982272  6542c3c1bb93692c10b5d929045d3ecb  data/studio.json
     3035   15982352  948fdfe7e76374a1cce6b4b980916138  data/tactics.json
      958   15985392  0be12823c39bfb7d60f8ca531c38120f  data/tailoring.json
      218   15986352  9b3df876d4aec97321ef08287a8e240e  data/tracks.json
     4422   15986576  efedf96edb9d5e9e62ee3671c0d4c582  data/transitions.json
      816   15991008  b1633b58e26a0f59f23afcc6579a16d8  data/vfx.json
    97680   15991824  3bea3d598a5e6095c8d1083b8c409058  data/visual-map.json
   126709   16335744  19b010b8ea1ede9b6766e44f560d3c16  migration.json
      626   16527552  51be95037d959523d3b839b93c907756  project.binary
       97   16512416  3bdc3626e513ee3796b54091a09c545f  scenes/Game.tscn.remap
       98   16512528  c032383bdbf50edd7a386e0ed25d4f88  scenes/World.tscn.remap
       43   16512640  d29e5e23d6f234aa30f4179a184cde62  scripts/branches.gd.remap
     3391   16091168  edb5b23b73b226aa106a40840315f423  scripts/branches.gdc
       41   16512688  3db75fd85a74ad2cfa9c341022f0af4f  scripts/combat.gd.remap
    18115   16094560  360c890473ce8ba8b3c8bd536f58fa5a  scripts/combat.gdc
       46   16512736  1214ff8af93e1074031a93496ca0c133  scripts/combat_link.gd.remap
    15169   16112688  efc64709aacfc0a3ade3860e415705d4  scripts/combat_link.gdc
       47   16512784  2ceb3a07ffdf3ec8b58915b191cc59a7  scripts/episode_link.gd.remap
    12724   16127872  388df0362510636ee2dc0f5d8406aae3  scripts/episode_link.gdc
       43   16512832  47a79192309a12bdd39e31d1a4228c85  scripts/exchange.gd.remap
    32130   16140608  e36a0a90613a0b6f117d05eec86fba40  scripts/exchange.gdc
       39   16512880  d09d7499784225fd170969c0c7fc2cff  scripts/game.gd.remap
    44378   16172752  b37a08c80c29d8b11bcb47e980fabd4d  scripts/game.gdc
       39   16512928  6e6e97549df03ee9ef8d806dc7f8f65c  scripts/grid.gd.remap
     2212   16217136  778c53d257bca7140c313bdfc5975e4f  scripts/grid.gdc
       46   16512976  6d874462d089e6e7139b9d59707fa140  scripts/legacy_tile.gd.remap
     2294   16219360  090fa94a3567755ffab2d9068fc14121  scripts/legacy_tile.gdc
       40   16513024  64c25f1f83949ff74c9c7e5242a3a1f0  scripts/model.gd.remap
    29262   16221664  ed9375a39500d2761dce83052f695d9f  scripts/model.gdc
       40   16513072  4f48d4c70f04d9d95798bc557d69ac67  scripts/party.gd.remap
     2205   16250928  8c4d3c18e1805b94d18ebb1820a48d45  scripts/party.gdc
       40   16513120  101bd8352e16b5bc7a3db505acb1f234  scripts/paths.gd.remap
     3705   16253136  de68daf2910968617d7986b090ed3c22  scripts/paths.gdc
       46   16513168  57c57a2365a59aeb311e2ab2d97e5bda  scripts/progression.gd.remap
     3263   16256848  0066244dcb85fe14f316779580e9e9c2  scripts/progression.gdc
       46   16513216  256032106f81bc13d996ceb86ed57145  scripts/save_states.gd.remap
     4429   16260112  9531c6e8a82a3d46ddd138b6c13e0793  scripts/save_states.gdc
       41   16513264  605ebad3e78ec6a09129a24752b58d3c  scripts/stones.gd.remap
     3396   16264544  d0285ee3c2b3f81169664b2b8f7e5644  scripts/stones.gdc
       42   16513312  ac71da12bb3168bf7b472efb12eacb47  scripts/storage.gd.remap
     1468   16267952  1a08f8d7efa477a08c85077f6710d01a  scripts/storage.gdc
       40   16513360  6013a5853dd17037ab516e86b12d7d0a  scripts/study.gd.remap
     3595   16269424  ca4b9c9ec7db6c8f2c5a754e657951e4  scripts/study.gdc
       43   16513408  4d1b19bc05d456769605a44e699a1f85  scripts/wardrobe.gd.remap
     4101   16273024  7b9af1a3247e4dfd670a2bea8fc67114  scripts/wardrobe.gdc
       40   16513456  c9f57af2423a717be95e578b14718917  scripts/world.gd.remap
    46012   16277136  f1122cd58645b57bb119eafd5b277329  scripts/world.gdc
     1356   16489920  dfca597bacde69491b7446111ffd8676  ui/consent.txt
       34   16513552  124ef5f0124a096470427634d4ef3c43  ui/desk.gd.remap
     7045   16462464  d40c981d999816034a21370a18f5464f  ui/desk.gdc
       38   16513600  5ff35f30cecc95c845ae21f40861384c  ui/glossary.gd.remap
     1689   16471680  47afb1d82d225874c9b472fff2c823b5  ui/glossary.gdc
     2159   16469520  2b09d98dc966032600af3037439b85bf  ui/help.txt
       38   16513648  3b5f9b087e45f541d6aba47ac0ffe7f2  ui/ornament.gd.remap
     4900   16473376  721520b6811b2259add3074e909e9c20  ui/ornament.gdc
       34   16513696  834e07c95043c548828e84b5a4d539f0  ui/pack.gd.remap
    11629   16478288  1cb922a6506db8cc2e70860ef6ca59da  ui/pack.gdc
       35   16513744  bb254310d98cedc0cbc4e1e4d1ce375a  ui/panel.gd.remap
     1405   16491280  0e4a68b5d5d763bd691d4ef54fa5a759  ui/panel.gdc
       41   16513792  70dd9edde14a49d21e045dfe4b712e53  ui/player_pack.gd.remap
    19713   16492688  d4a6c267825c5502babc754e8653492f  ui/player_pack.gdc
       37   16513504  3f4af317b54fc80c81574fa2c0cc7735  ui/tactics.gd.remap
    12578   16323152  d5aaf87874581ebfe786454edabfca81  ui/tactics.gdc
```

## 4. Функционал игры (по данным PCK и документации)

### Состав данных (`data/`, `compat/`, `migration.json`)

В пакете находятся 39 JSON-файлов в `data/` (32 основных и 7 индексов категорий предметов): `scenario.json`, `anchors.json`, `maps.json`, `visual-map.json`, `items.json` (включая индексы категорий `#armor`, `#books`, `#food`, `#materials`, #quest`, `#spells`, `#weapon`), `episodes.json`, `dialogues.json`, `intro.json`, `battles.json`, `abilities.json`, `characters.json`, `bios.json`, `checks.json`, `codebook.json`, `directives.json`, `disciplines.json`, `endings.json`, `equipment.json`, `finale.json`, `fixtures.json`, `grips.json`, `interactions.json`, `interface.json`, `pss10.json`, `quests.json`, `retired.json`, `studio.json`, `tactics.json`, `tailoring.json`, `tracks.json`, `transitions.json`, `vfx.json`, `compat/html34.json`, `compat/glossary.json`, `compat/shared_audio.json`, `migration.json` и `project.binary`.

### Скрипты и сцены (GDScript, скомпилированные в `.gdc`)

- Игровой цикл и мир: `scripts/game.gdc`, `scripts/world.gdc`, `scripts/model.gdc`, `scripts/exchange.gdc`, `scripts/paths.gdc`, `scripts/grid.gdc`, `scripts/legacy_tile.gdc`;
- Бои и тактика: `scripts/combat.gdc`, `scripts/combat_link.gdc`, `scripts/party.gdc`, `scripts/progression.gdc`, `scripts/stones.gdc`;
- Сюжет и состояние: `scripts/branches.gdc`, `scripts/episode_link.gdc`, `scripts/study.gdc`, `scripts/save_states.gdc`, `scripts/storage.gdc`, `scripts/wardrobe.gdc`;
- Интерфейс: `ui/player_pack.gdc`, `ui/tactics.gdc`, `ui/pack.gdc`, `ui/desk.gdc`, `ui/ornament.gdc`, `ui/glossary.gdc`, `ui/panel.gdc`;
- Сцены: `scenes/Game.tscn.remap`, `scenes/World.tscn.remap` (исходные `.tscn` в сгенерированном Godot-проекте).

### Что доступно игроку (из `ui/help.txt` внутри PCK)

- Изометрическая карта: клик по полу — перемещение, клик по предмету/герою — подход и взаимодействие; `E` — список целей, `Tab` — подписи; колесо / `PgUp`/`PgDn` — масштаб, перетаскивание мышью, кнопка `◎` — возврат камеры, `WASD` — движение по осям пола.
- Персонаж и интерфейс: `B` — карточка героя (перетаскивается за заголовок), `I` — инвентарь, `J` — журнал; карточка и сумка — вкладки одного окна; ПКМ снимает назначение навыка/заклинания; `1`/`2` — выбор ответа, стрелки влево/вправо — варианты, с `Shift` — страницы речи, `Esc` — закрыть окно / меню.
- Пошаговый бой на шестиугольной сетке: у бойца 2 ОД в начале раунда; движение до 3 клеток и обычный удар — по 1 ОД; назначение действий через карточку (`B` → шестигранник → действие), «Огонь» Пирокара — до 5 клеток по свободной линии, 4 маны и 1 ОД; `E` — цель боя и последние события; в галерее — «Обезвредить» реагенты; ПКМ по бойцу — подробности; завершение раунда после действий отряда.
- Сюжет и системы: пролог и 10 эпизодов (E0–E10), 24 карты, 52 сцены пролога, ветвления Choices/Anchors, диалоги, квесты, инвентарь и экипировка, школы магии и навыки, текстовый дневник, глоссарий, сохранения (текущий и предыдущий слот), обмен состояниями с HTML-версией через JSON, опциональный PSA-опрос (`ui/consent.txt`, только на вымышленных ответах).
- Звук: 7 общих дорожек из `Sancr-Tor_Stage_3_4/assets/audio`, распределение по сценам задано в `data/tracks.json` (`title`, `room`, `hall`, `winter`, `crypt`, `battle`, `end`), хеши — в `build.json`.

### Ресурсы

- `.godot/imported/*.ctex` — скомпилированные текстуры (атласы карт, персонажи, портреты, предметы, эффекты, интерфейс, окружение);
- `assets/**/*.import` — 258 описаний импорта исходных PNG/WebP из `Sancr-Tor_Stage_3_4/assets` (и ещё 258 скомпилированных `.ctex` в `.godot/imported`);
- `.godot/uid_cache.bin` — кеш UID ресурсов Godot.

### Запуск и приёмка

1. Положить `SancrTor.exe` рядом с `SancrTor.pck` в `Builds/Windows/SancrTor-20261229T145344005897Z/` и сохранить дерево папок: аудио читается по относительному пути `Sancr-Tor_Stage_3_4/assets/audio`.
2. Сверить `SHA256SUMS.txt` и `build.json`.
3. Запустить `accept_game.ps1`: скрипт проверит SHA-256 EXE/PCK и 7 дорожек, скопирует сборку в изолированный путь с кириллицей, выполнит headless-проверку (`--headless --quit-after 20 --log-file ...`, ожидается `Godot Engine v4.8` без `ERROR:`) и предложит ручные проверки интерфейса, звука, сохранений, боёв и развилок; протокол пишется в `%TEMP%\ST-Game-...\game.json`.

Ограничения CP48: полный паритет с HTML-версией пока не подтверждён; поддержка всех промежуточных состояний боя при обмене сохранениями не установлена; нативная приёмка Windows для этой поставки остаётся открытой (см. `WINDOWS_ACCEPTANCE.md` и `CP48_REPORT.md`).
