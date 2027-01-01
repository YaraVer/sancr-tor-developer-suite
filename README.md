# Санкр-Тор · DeveloperSuite CP51.3

31 декабря 2026 года · Stage 3.4

Комплект разработки и игры «Санкр-Тор»: мастерская `Manager.exe`, семь инструментов,
эталонная HTML-игра, данные и ассеты, нативная сборка Godot 4.8 для Windows.

## С чего начать

- `START_RU.txt` — краткая инструкция по запуску и составу комплекта.
- `CP51_REPORT.md` — отчёт о проверках CP51, границах приёмки и ограничениях.
- `CONTINUATION_STATE.md` — контрольная точка и следующая операция.
- `WINDOWS_ACCEPTANCE.md` — приёмка на Windows x64, включая проверку игры.
- `Sancr-Tor_Stage_3_4/index.html` — эталонная HTML-игра; `Sancr-Tor_Stage_3_4/` — исходники и данные.
- `Manager.exe` — мастерская; `Tools/` — семь самостоятельных инструментов; `Shared/` — общие модули и встроенный runtime.

Целостность поставки проверяется по `SUITE_SHA256SUMS.txt` (манифест пересчитан по фактическому составу CP50).
Версии инструментов зафиксированы в `VERSION.json`.

## Что изменилось в CP51.3

Поддержка внешних HTML-проектов в Manager и семи инструментах: общий выбор активного проекта
(`Manager/active-html.json`, `Shared/html_projects.py`, `Shared/active_project.py`), общий модуль
`Shared/htmlkit/` для анализа и редактирования, предметный контракт (`Shared/inventory51.py`,
`Shared/schemas/stock51.json`, `Shared/schemas/html-changes51.json`), перенос остатков между HTML и Godot,
новые проверки в `tests/`. Версии инструментов обновлены в `VERSION.json` (toolVersion 1.5.4).
Подробности — в `CP51_REPORT.md`, `WORK_LOG.md` и `CONTINUATION_STATE.md`.

## Что изменилось в CP50

| Инструмент | Новое в CP50 |
|---|---|
| `QuestMaker_ST` | Режим «Граф»: одна верхняя строка, граф с направленными связями, редактирование реплик по исходному пути данных, сохранение через «Сравнить и сохранить». Сохранены «Эпизоды», импорт DOCX, дерево и симуляция. |
| `SancrAssetStudio` | Новая раскладка: выбор картинки сверху, масштаб и инструменты слева, кадры/слои/параметры справа, полный экран и экспорт PNG. |
| `MapEditor` | В свойствах обычной двери появился раздел «Переход» (карта, точка, ракурс); двусторонняя пара — через «Локации». Защита сюжетных действий сохранена. |
| `Manager` | Обработчик «Адаптеры» и пояснения с клавиатуры и мыши; требования к Git for Windows уточнены. |

Подробности — в `CP50_REPORT.md`; карта функций — в `FUNCTIONS_CP50.md`; правила запросов и привязки полей — в `QUESTMAKER_ST_*.md`, `MAP_EDITOR_GUIDE.md`, `SANCRASSETSTUDIO_GUIDE.md`.

Для повторного прогона проверки графа после изменения его кода:

```powershell
python3 tests/cp50_graph.py
```

Требуются Python с Playwright, Chromium и Node.js (зависимости в комплект не включены).

## О сборке Windows и `SancrTor.exe`

`Builds/Windows/SancrTor-20261229T145344005897Z/SancrTor.exe` (104 544 768 байт) **включён в репозиторий через Git LFS**:
в Git хранится только небольшой указатель, а сам бинарник лежит в LFS-хранилище.
Это обходит ограничение GitHub на обычный blob больше 100 МБ — клонируйте репозиторий с установленным
[Git LFS](https://git-lfs.com/) (`git lfs install`).

Тот же файл публикуется как вложение релиза через **GitHub Actions**:
- workflow: `.github/workflows/release-sancrtor.yml` (срабатывает на тег `v*` или вручную),
- релиз CP51.3: https://github.com/YaraVer/sancr-tor-developer-suite/releases/tag/v1.1.0.

Рядом с `SancrTor.exe` оставьте `SancrTor.pck` и сохраните дерево папок
(аудио читается из `Sancr-Tor_Stage_3_4/assets/audio`). Полная структура PE/PCK,
контрольные суммы и инструкция по восстановлению EXE — в [SANCRTOR_EXE_STRUCTURE.md](SANCRTOR_EXE_STRUCTURE.md).

## Структура репозитория

- **[PROJECT_STRUCTURE.md](PROJECT_STRUCTURE.md)** — подробный перечень файлов (составлен для CP48; актуальные изменения CP49/CP50 перечислены в `CP50_REPORT.md` и `SUITE_SHA256SUMS.txt`).
- **[SANCRTOR_EXE_STRUCTURE.md](SANCRTOR_EXE_STRUCTURE.md)** — структура `SancrTor.exe`, каталог `SancrTor.pck`, функционал игры и инструкция по восстановлению.
- `CP47_REPORT.md`, `CP48_REPORT.md`, `CP49_REPORT.md`, `CP50_REPORT.md` — история ревизий.
- `WORK_LOG.md`, `COMPATIBILITY_MATRIX.md`, `TOOLS_COMPATIBILITY.md`, `DIAGNOSTICS_GUIDE.md` — вспомогательная документация.
