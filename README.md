# Санкр-Тор · DeveloperSuite CP48

Stage 3.4 · ревизия проекта `e876a25c1d` · 29.12.2026

Комплект разработки и игры «Санкр-Тор»: мастерская `Manager.exe`, семь инструментов,
эталонная HTML-игра, данные и ассеты, нативная сборка Godot 4.8 для Windows.

## С чего начать

- `START_RU.txt` — краткая инструкция по запуску и составу комплекта.
- `CP48_REPORT.md` — отчёт о проверках CP48 и сохраняющихся ограничениях.
- `WINDOWS_ACCEPTANCE.md` — приёмка на Windows x64, включая проверку игры.
- `SANCR-Tor_Stage_3_4/index.html` — эталонная HTML-игра; `Sancr-Tor_Stage_3_4/` — исходники и данные.
- `Manager.exe` — мастерская; `Tools/` — семь самостоятельных инструментов; `Shared/` — общие модули и встроенный runtime.

## Структура репозитория

- **[PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)** — полный перечень всех файлов проекта с размерами и сводкой по разделам.
- **[SANCRTOR_EXE_STRUCTURE.md](SANCRTOR_EXE_STRUCTURE.md)** — полная структура `SancrTor.exe` (PE-заголовок, секции, импорты), полный каталог `SancrTor.pck` (618 записей), функционал игры, контрольные суммы и инструкция по восстановлению EXE.

## О сборке Windows

`Builds/Windows/SancrTor-20261229T145344005897Z/SancrTor.exe` (104 544 768 байт)
не включён в репозиторий: GitHub отклоняет файлы больше 100 МБ. В репозитории
сохранены `SancrTor.pck`, `build.json`, `SHA256SUMS.txt`, `accept_game.ps1`,
`Godot-LICENSE.txt` и подробный документ о структуре и функционале EXE.
Для запуска игры положите оригинальный `SancrTor.exe` рядом с `SancrTor.pck`
и сохраните дерево папок (аудио читается из `Sancr-Tor_Stage_3_4/assets/audio`).
