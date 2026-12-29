#!/usr/bin/env python3
"""sancrkit — разбор и сборка одно-файловой HTML-игры «Крипты Санкр-Тор».

  split      игра.html -> папка проекта (src/*.js, data/*.json, media/..., page/...)
  pack       папка проекта -> игра.html  (с проверкой и резервной копией)
  check      проверка JSON и синтаксиса JS (нужен Node.js)
  roundtrip  проверка «разобрать и собрать = тот же файл»
  info       что из чего состоит
  dev        режим разработки: автосборка при сохранении + локальный сервер с автообновлением
  refs       проверка ссылок между данными, кодом и ресурсами
  find       поиск по src/, data/, page/
  api        карта Sancr.*: кто что объявляет и кто использует
  diff       чем отличаются две версии игры (модули, данные, ресурсы)
  pull-data  забрать правки данных из файла, сохранённого в HTMLRed
  vscode     создать .vscode/tasks.json и settings.json

Только стандартная библиотека Python 3.8+. Для проверки JS нужен node в PATH.
"""
import argparse
import base64
import difflib
import hashlib
import http.server
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

MANIFEST = "manifest.json"
VERSION = 1
SCRIPT_OPEN = re.compile(r"<script\b([^>]*)>", re.I)
SCRIPT_CLOSE = re.compile(r"</script\s*>", re.I)
MARKER = re.compile(r"^\s*/\*\s*(src/[\w./-]+\.js)\s*\*/")
ID_ATTR = re.compile(r"""\bid\s*=\s*["']([^"']+)["']""", re.I)
TYPE_ATTR = re.compile(r"""\btype\s*=\s*["']([^"']+)["']""", re.I)
DATA_URI = re.compile(r"data:[\w/+.-]+;base64,[A-Za-z0-9+/]{4000,}={0,2}")
PLACEHOLDER = re.compile(r"\{\{inline:([^}]+)\}\}")
SHORT_GAP = 300
KEEP_BACKUPS = 5

# Все входные файлы и папки проекта располагаются рядом с этим скриптом.
BASE_DIR = Path(__file__).resolve().parent


def local_item(name, label="имя файла или папки", allow_dot=False):
    """Преобразует короткое имя в путь рядом со скриптом; пути запрещены."""
    value = str(name or "").strip().strip('"').strip("'")
    if allow_dot and value in ("", "."):
        return BASE_DIR
    if not value:
        raise Fail(f"Не указано {label}.")
    if Path(value).is_absolute() or "/" in value or "\\\\" in value or value in (".", "..") or ":" in value:
        raise Fail(f"Укажи {label} без пути. Файл/папка должен находиться рядом со скриптом: {BASE_DIR}")
    return BASE_DIR / value
STYLES = [(a, s, e) for a in (False, True) for s in ((",", ":"), (", ", ": ")) for e in (False, True)]


DEV_JS = r"""(function(){var box;function show(t){if(!box){box=document.createElement('pre');box.style.cssText='position:fixed;left:6px;bottom:6px;z-index:99999;max-width:92vw;max-height:40vh;overflow:auto;margin:0;padding:8px 10px;background:#300;color:#ffb4b4;font:12px/1.4 monospace;border:1px solid #f66;white-space:pre-wrap;cursor:pointer';box.title='клик — скрыть';box.onclick=function(){box.remove();box=null};document.body.appendChild(box)}box.textContent+=t+'\n'}
window.addEventListener('error',function(e){var s=(e.error&&e.error.stack)||'';show('✗ '+e.message+(s?'\n'+s.split('\n').slice(0,4).join('\n'):' @'+e.filename+':'+e.lineno))});
window.addEventListener('unhandledrejection',function(e){show('✗ promise: '+(e.reason&&e.reason.stack||e.reason))});
if(/^https?:/.test(location.protocol)){var rev=null;setInterval(function(){fetch('/__rev',{cache:'no-store'}).then(function(r){return r.text()}).then(function(t){if(rev===null)rev=t;else if(t!==rev)location.reload()}).catch(function(){})},1000)}})();"""


class Fail(Exception):
    pass


# ---------------------------------------------------------------- утилиты
def read_text(p):
    return Path(p).read_bytes().decode("utf-8")


def write_text(p, s):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(s.encode("utf-8"))


def write_bytes(p, b):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_bytes(b)


def sniff(b):
    if b[:4] == b"RIFF" and b[8:12] == b"WEBP": return "webp"
    if b[:4] == b"RIFF" and b[8:12] == b"WAVE": return "wav"
    if b[:8] == b"\x89PNG\r\n\x1a\n": return "png"
    if b[:3] == b"\xff\xd8\xff": return "jpg"
    if b[:4] == b"GIF8": return "gif"
    if b[:4] == b"OggS": return "ogg"
    if b[:3] == b"ID3" or b[:2] in (b"\xff\xfb", b"\xff\xf3"): return "mp3"
    return "bin"


def dump(obj, st):
    a, s, e = st
    out = json.dumps(obj, ensure_ascii=a, separators=tuple(s))
    return out.replace("</", "<\\/") if e else out


def detect_style(raw, obj):
    for st in STYLES:
        if dump(obj, st) == raw:
            return list(st), True
    return [False, [",", ":"], True], False


def pretty(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2) + "\n"


def safe_rel(key):
    k = key.replace("\\", "/").lstrip("/")
    parts = k.split("/")
    if not k or any(p in ("", ".", "..") or ":" in p for p in parts):
        return None
    return k


def load_json_file(p):
    try:
        return json.loads(read_text(p))
    except json.JSONDecodeError as e:
        raise Fail(f"{p}: ошибка JSON, строка {e.lineno}, столбец {e.colno}: {e.msg}")


# ---------------------------------------------------------------- split
def split(src, out, force=False):
    text = read_text(src)
    out = Path(out)
    if out.exists() and any(out.iterdir()) and not force:
        raise Fail(f"Папка «{out}» не пуста. Укажи другую или добавь --force.")
    out.mkdir(parents=True, exist_ok=True)
    if "{{inline:" in text:
        raise Fail("В файле уже есть текст «{{inline:» — он используется утилитой как метка.")

    inline, used, parts = {}, set(), []
    stats = {"inexact": []}

    def uniq(rel):
        base, n = rel, 2
        while rel.lower() in used:
            stem, dot, ext = base.rpartition(".")
            rel = f"{stem}_{n}.{ext}" if dot else f"{base}_{n}"
            n += 1
        used.add(rel.lower())
        return rel

    def store_text(rel, s):
        """Пишет кусок страницы; большие data:-картинки выносит в файлы."""
        def repl(m):
            uri = m.group(0)
            head, _, b64 = uri.partition(",")
            try:
                raw = base64.b64decode(b64, validate=True)
            except Exception:
                return uri
            if base64.b64encode(raw).decode() != b64:
                return uri
            f = uniq(f"media/_page/{len(inline) + 1:03d}.{sniff(raw)}")
            write_bytes(out / f, raw)
            inline[f] = head + ","
            return "{{inline:%s}}" % f
        write_text(out / rel, DATA_URI.sub(repl, s))

    def gap(entry, key, s, rel):
        if len(s) <= SHORT_GAP and not DATA_URI.search(s):
            entry[key] = s
        else:
            entry[key + "_file"] = uniq(rel)
            store_text(entry[key + "_file"], s)

    pos, idx, n_code = 0, 0, 0
    while True:
        m = SCRIPT_OPEN.search(text, pos)
        if not m:
            break
        c = SCRIPT_CLOSE.search(text, m.end())
        if not c:
            raise Fail("Не найден закрывающий </script>.")
        idx += 1
        attrs, content = m.group(1), text[m.end():c.start()]
        sid = (ID_ATTR.search(attrs) or [None, None])[1]
        stype = ((TYPE_ATTR.search(attrs) or [None, ""])[1] or "").lower()
        entry = {"open": m.group(0)}
        gap(entry, "before", text[pos:m.start()], "page/head.html" if idx == 1 else f"page/before_{idx}.html")

        if "json" in stype:
            lead = content[:len(content) - len(content.lstrip())]
            trail = content[len(content.rstrip()):]
            raw = content.strip()
            try:
                obj = json.loads(raw)
            except json.JSONDecodeError:
                obj = None
            if obj is None:
                entry.update(kind="raw", file=uniq(f"page/raw_{idx}.txt"))
                write_text(out / entry["file"], content)
            else:
                style, exact = detect_style(raw, obj)
                entry.update(style=style, exact=exact, id=sid)
                if lead: entry["lead"] = lead
                if trail: entry["trail"] = trail
                is_assets = (isinstance(obj, dict) and len(raw) > 1_000_000 and
                             all(isinstance(v, str) and v.startswith("data:") for v in obj.values()))
                if is_assets:
                    entry["kind"] = "assets"
                    entry["file"] = uniq("media/index.json")
                    index = split_assets(obj, out, used)
                    lines = [f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}" for k, v in index.items()]
                    write_text(out / entry["file"], "{\n" + ",\n".join(lines) + "\n}\n")
                else:
                    name = re.sub(r"^data-", "", sid) if sid else f"block_{idx}"
                    entry.update(kind="json", file=uniq(f"data/{name}.json"))
                    write_text(out / entry["file"], pretty(obj))
                if not exact:
                    stats["inexact"].append(sid or f"#{idx}")
        else:
            mk = MARKER.match(content)
            if mk:
                rel = mk.group(1)
            elif sid:
                rel = f"src/_{re.sub(r'[^A-Za-z0-9_.-]', '_', sid)}.js"
            else:
                n_code += 1
                rel = f"src/_script_{n_code}.js"
            entry.update(kind="code", file=uniq(rel))
            write_text(out / entry["file"], content)
        parts.append(entry)
        pos = c.end()

    manifest = {"version": VERSION, "source_name": Path(src).name, "parts": parts}
    tail = {}
    gap(tail, "tail", text[pos:], "page/tail.html")
    manifest.update(tail)
    if inline:
        manifest["inline"] = inline
    write_text(out / MANIFEST, json.dumps(manifest, ensure_ascii=False, indent=1) + "\n")
    return manifest, stats


def split_assets(obj, out, used):
    index = {}
    for k, v in obj.items():
        ok, rel = False, safe_rel(k)
        m = re.match(r"data:([^;,]*)((?:;[^;,]*)*),(.*)$", v, re.S)
        if m and ";base64" in m.group(2) and rel:
            try:
                raw = base64.b64decode(m.group(3), validate=True)
                ok = base64.b64encode(raw).decode() == m.group(3)
            except Exception:
                ok = False
        path = ("media/" + rel) if rel else None
        if ok and path.lower() not in used:
            used.add(path.lower())
            write_bytes(out / path, raw)
            index[k] = {"file": path, "prefix": v[:v.index(",") + 1]}
        else:
            index[k] = {"inline": v}
    return index


# ---------------------------------------------------------------- pack
def build_text(project, dev=False):
    project = Path(project)
    man = load_json_file(project / MANIFEST)
    inline = man.get("inline", {})

    def get_text(entry, key):
        if key + "_file" in entry:
            s = read_text(project / entry[key + "_file"])
            def repl(m):
                f = m.group(1)
                if f not in inline:
                    raise Fail(f"Метка {{{{inline:{f}}}}} не описана в {MANIFEST}.")
                p = project / f
                if not p.exists():
                    raise Fail(f"Нет файла {f}")
                return inline[f] + base64.b64encode(p.read_bytes()).decode()
            return PLACEHOLDER.sub(repl, s)
        return entry.get(key, "")

    out, banner = [], False
    for e in man["parts"]:
        out.append(get_text(e, "before"))
        if dev and e["kind"] == "code" and not banner:
            out.append("<script>" + DEV_JS + "</script>\r\n")
            banner = True
        out.append(e["open"])
        kind = e["kind"]
        if kind in ("code", "raw"):
            body = read_text(project / e["file"])
            if kind == "code" and SCRIPT_CLOSE.search(body):
                raise Fail(f"{e['file']}: внутри кода встречается «</script>» — разбей строку, например '<' + '/script>'.")
            if dev and kind == "code":
                body += f"//# sourceURL={e['file']}\r\n"
        elif kind == "json":
            body = dump(load_json_file(project / e["file"]), e["style"])
        elif kind == "assets":
            index = load_json_file(project / e["file"])
            data = {}
            for k, v in index.items():
                if "inline" in v:
                    data[k] = v["inline"]
                else:
                    p = project / v["file"]
                    if not p.exists():
                        raise Fail(f"Нет файла {v['file']} (ресурс «{k}»)")
                    data[k] = v["prefix"] + base64.b64encode(p.read_bytes()).decode()
            body = dump(data, e["style"])
        else:
            raise Fail(f"Неизвестный тип части: {kind}")
        out.append(e.get("lead", "") + body + e.get("trail", "") if kind in ("json", "assets") else body)
        out.append("</script>")
    out.append(get_text(man, "tail"))
    return "".join(out), man


def pack(project, output=None, check_first=True, backup=True, dev=False):
    project = Path(project)
    if check_first:
        errs = check(project, quiet=True)
        if errs:
            print("\n".join(errs))
            raise Fail("Сборка остановлена: исправь ошибки выше (или собери с --no-check).")
    text, man = build_text(project, dev)
    out = Path(output) if output else project / "dist" / ("dev" if dev else "") / man["source_name"]
    out.parent.mkdir(parents=True, exist_ok=True)
    if backup and not dev and out.exists():
        bdir = project / "backups"
        bdir.mkdir(exist_ok=True)
        stamp = time.strftime("%Y%m%d-%H%M%S")
        shutil.copy2(out, bdir / f"{out.stem}.{stamp}{out.suffix}")
        for old in sorted(bdir.glob(f"{out.stem}.*{out.suffix}"))[:-KEEP_BACKUPS]:
            old.unlink()
    tmp = out.with_suffix(out.suffix + ".tmp")
    tmp.write_bytes(text.encode("utf-8"))
    tmp.replace(out)
    return out


# ---------------------------------------------------------------- check
def check(project, quiet=False):
    project = Path(project)
    errs = []
    try:
        man = load_json_file(project / MANIFEST)
    except (Fail, OSError) as e:
        return [f"✗ {e}"]
    node = shutil.which("node")
    if not node:
        errs.append("⚠ Node.js не найден в PATH — синтаксис JS не проверен.") if not quiet else None
    n_js = n_json = 0
    indexed = set()
    for e in man["parts"]:
        f = e.get("file")
        if f and not (project / f).exists():
            errs.append(f"✗ Нет файла {f}")
            continue
        if e["kind"] == "json":
            n_json += 1
            try:
                load_json_file(project / f)
            except Fail as ex:
                errs.append(f"✗ {ex}")
        elif e["kind"] == "assets":
            try:
                idx = load_json_file(project / f)
                for k, v in idx.items():
                    if "file" in v:
                        indexed.add(v["file"])
                        if not (project / v["file"]).exists():
                            errs.append(f"✗ Нет файла {v['file']} (ресурс «{k}»)")
            except Fail as ex:
                errs.append(f"✗ {ex}")
        elif e["kind"] == "code" and node:
            n_js += 1
            r = subprocess.run([node, "--check", str(project / f)], capture_output=True, text=True, timeout=60)
            if r.returncode:
                lines = [l for l in r.stderr.strip().splitlines() if l.strip()][:5]
                errs.append(f"✗ Синтаксис JS в {f}:\n    " + "\n    ".join(lines))
    media = project / "media"
    if media.exists():
        extra = [p.relative_to(project).as_posix() for p in media.rglob("*")
                 if p.is_file() and p.name != "index.json" and not p.relative_to(project).as_posix().startswith("media/_page/")]
        for x in sorted(set(extra) - indexed):
            errs.append(f"⚠ Файл {x} не внесён в media/index.json и в игру не попадёт.")
    if not quiet and not [x for x in errs if x.startswith("✗")]:
        print(f"✓ Проверка пройдена: JSON-блоков {n_json}, JS-модулей {n_js if node else 'не проверялись'}.")
    return [x for x in errs if x] if not quiet else [x for x in errs if x.startswith("✗")]


# ---------------------------------------------------------------- roundtrip / info
def roundtrip(src):
    orig = Path(src).read_bytes()
    with tempfile.TemporaryDirectory() as d:
        proj = Path(d) / "p"
        t0 = time.time()
        man, stats = split(src, proj)
        text, _ = build_text(proj)
        new = text.encode("utf-8")
    ok = new == orig
    print(f"Исходный файл: {len(orig):,} байт, sha256 {hashlib.sha256(orig).hexdigest()[:16]}")
    print(f"После круга:   {len(new):,} байт, sha256 {hashlib.sha256(new).hexdigest()[:16]}   ({time.time() - t0:.1f} с)")
    if ok:
        print("✓ ПОБАЙТОВО ИДЕНТИЧНО.")
    else:
        i = next((i for i, (a, b) in enumerate(zip(orig, new)) if a != b), min(len(orig), len(new)))
        print(f"✗ Различие с байта {i}: было {orig[i - 30:i + 40]!r}, стало {new[i - 30:i + 40]!r}")
    if stats["inexact"]:
        print("Блоки, у которых форматирование JSON не удалось повторить точно:", ", ".join(stats["inexact"]))
    return ok


def info(project):
    project = Path(project)
    man = load_json_file(project / MANIFEST)
    print(f"Исходное имя: {man['source_name']}\n")
    print(f"{'#':>2} {'тип':7} {'файл':42} {'размер':>10}")
    for i, e in enumerate(man["parts"], 1):
        f = e.get("file", "")
        size = (project / f).stat().st_size if f and (project / f).exists() else 0
        print(f"{i:>2} {e['kind']:7} {f:42} {size:>10,}")
    for key in ("before_file", "tail_file"):
        pass
    heads = [e["before_file"] for e in man["parts"] if "before_file" in e] + ([man["tail_file"]] if "tail_file" in man else [])
    print("\nКуски страницы:", ", ".join(heads) or "—")
    media = project / "media"
    if media.exists():
        files = [p for p in media.rglob("*") if p.is_file() and p.name != "index.json"]
        print(f"Ресурсов: {len(files)}, всего {sum(p.stat().st_size for p in files) / 1048576:.1f} МБ")


# ---------------------------------------------------------------- вспомогательное для данных
def load_project(project):
    project = Path(project)
    man = load_json_file(project / MANIFEST)
    data = {e["id"]: load_json_file(project / e["file"]) for e in man["parts"] if e["kind"] == "json" and e.get("id")}
    code = {e["file"]: read_text(project / e["file"]) for e in man["parts"] if e["kind"] == "code"}
    media = set()
    for e in man["parts"]:
        if e["kind"] == "assets":
            media = set(load_json_file(project / e["file"]))
    return man, data, code, media


def walk_strings(o, path=""):
    if isinstance(o, str):
        yield path, o
    elif isinstance(o, dict):
        for k, v in o.items():
            yield from walk_strings(v, f"{path}.{k}" if path else str(k))
    elif isinstance(o, list):
        for i, v in enumerate(o):
            yield from walk_strings(v, f"{path}[{i}]")


def _short(x):
    t = json.dumps(x, ensure_ascii=False)
    return t if len(t) <= 40 else t[:37] + "…"


def dig(a, b, path, out):
    """Описывает отличия двух JSON-значений строками «+ / − / ~ путь»."""
    if a == b:
        return
    j = lambda p, k: f"{p}.{k}" if p else str(k)
    if isinstance(a, dict) and isinstance(b, dict):
        for k in a:
            if k not in b:
                out.append(f"− {j(path, k)}")
        for k in b:
            if k not in a:
                out.append(f"+ {j(path, k)}")
            else:
                dig(a[k], b[k], j(path, k), out)
    elif (isinstance(a, list) and isinstance(b, list) and (a or b)
          and all(isinstance(x, dict) and "id" in x for x in a + b)):
        ia, ib = {x["id"]: x for x in a}, {x["id"]: x for x in b}
        for i in ia:
            if i not in ib:
                out.append(f"− {path}[{i}]")
        for i in ib:
            if i not in ia:
                out.append(f"+ {path}[{i}]")
            else:
                dig(ia[i], ib[i], f"{path}[{i}]", out)
    else:
        out.append(f"~ {path}: {_short(a)} → {_short(b)}")


def print_changes(lines, indent="    ", cap=40):
    for l in lines[:cap]:
        print(indent + l)
    if len(lines) > cap:
        print(f"{indent}… и ещё {len(lines) - cap}")


# ---------------------------------------------------------------- refs
def refs(project):
    man, D, code_by_file, media = load_project(project)
    code = "\n".join(code_by_file.values())
    E, W, I = [], [], []
    g = lambda k: D.get("data-" + k) or {}
    maps, trans, inter, chars, dlg = g("maps"), g("transitions"), g("interactions"), g("characters"), g("dialogues")
    items, quests, checks, eps, battles = g("items"), g("quests"), g("checks"), g("episodes"), g("battles")
    word = lambda name: bool(re.search(r"(?<![\w$])" + re.escape(str(name)) + r"(?![\w$])", code))
    inside = lambda x, y, m: 0 <= x < m.get("width", 0) and 0 <= y < m.get("height", 0)

    for mid, m in maps.items():
        if m.get("id") != mid:
            E.append(f"maps.{mid}: id «{m.get('id')}» не совпадает с ключом")
        blocked = {tuple(b) for b in m.get("blocked", [])}
        seen = set()
        for p in m.get("props", []):
            pid = p.get("id")
            if pid in seen:
                E.append(f"maps.{mid}: повторяется id объекта «{pid}»")
            seen.add(pid)
            if not inside(p.get("x", -1), p.get("y", -1), m):
                E.append(f"maps.{mid}.{pid}: клетка ({p.get('x')},{p.get('y')}) вне карты {m.get('width')}×{m.get('height')}")
            if p.get("asset") and not word(p["asset"]) and p["asset"] not in (D.get("data-custom-props") or {}):
                W.append(f"maps.{mid}.{pid}: спрайт «{p['asset']}» не найден в коде (не нарисуется?)")
            if p.get("action") and not word(p["action"]):
                W.append(f"maps.{mid}.{pid}: действие «{p['action']}» не найдено в коде")
        for n in m.get("npcs", []):
            if n.get("id") not in chars:
                E.append(f"maps.{mid}: NPC «{n.get('id')}» нет в characters")
        for who, st in (m.get("playerStart") or {}).items():
            if not inside(st.get("x", -1), st.get("y", -1), m):
                E.append(f"maps.{mid}.playerStart.{who}: старт вне карты")
            elif (st["x"], st["y"]) in blocked:
                E.append(f"maps.{mid}.playerStart.{who}: старт в заблокированной клетке ({st['x']},{st['y']})")

    def check_block(name, block):
        for mid, objs in block.items():
            if mid not in maps:
                E.append(f"{name}.{mid}: такой карты нет")
                continue
            pids = {p.get("id") for p in maps[mid].get("props", [])}
            for pid, t in objs.items():
                if pid not in pids:
                    E.append(f"{name}.{mid}.{pid}: на карте нет такого объекта")
                if t.get("action") and not word(t["action"]):
                    W.append(f"{name}.{mid}.{pid}: действие «{t['action']}» не найдено в коде")
                if "map" in t:
                    tm = maps.get(t["map"])
                    if not tm:
                        E.append(f"{name}.{mid}.{pid}: ведёт на несуществующую карту «{t['map']}»")
                    elif isinstance(t.get("spawn"), dict):
                        sx, sy = t["spawn"].get("x", -1), t["spawn"].get("y", -1)
                        if not inside(sx, sy, tm):
                            E.append(f"{name}.{mid}.{pid}: точка входа ({sx},{sy}) вне карты «{t['map']}»")
                        elif [sx, sy] in [list(b) for b in tm.get("blocked", [])]:
                            E.append(f"{name}.{mid}.{pid}: точка входа ({sx},{sy}) в заблокированной клетке «{t['map']}»")
    check_block("transitions", trans)
    check_block("interactions", inter)

    others = json.dumps({k: v for k, v in D.items() if k != "data-dialogues"}, ensure_ascii=False)
    for did, d in dlg.items():
        sp = d.get("speaker")
        if sp and sp not in chars:
            W.append(f"dialogues.{did}: говорящий «{sp}» нет в characters")
        for c in d.get("choices", []):
            a = c.get("action")
            if a and not (word(a) or a in dlg):
                W.append(f"dialogues.{did}: действие «{a}» не найдено ни в коде, ни среди диалогов")
        if f'"{did}"' not in others and not word(did):
            I.append(f"dialogues.{did}: нигде не упоминается (возможно, не используется)")

    for qid, q in quests.items():
        if isinstance(q, dict) and q.get("id") not in (None, qid):
            E.append(f"quests.{qid}: id «{q.get('id')}» не совпадает с ключом")
    ep_ids = {e.get("id") for e in (eps.get("episodes") or []) if isinstance(e, dict)}
    for c in checks.get("checks", []):
        if ep_ids and c.get("episode") not in ep_ids:
            E.append(f"checks.{c.get('id')}: эпизода «{c.get('episode')}» нет в episodes")
    seen = set()
    for it in items.get("items", []):
        if it.get("id") in seen:
            E.append(f"items: повторяется id «{it.get('id')}»")
        seen.add(it.get("id"))
    for bm in battles.get("maps", []):
        for k, v in bm.items():
            if isinstance(v, list) and v and all(isinstance(u, dict) and "x" in u and "y" in u for u in v):
                for u in v:
                    if not inside(u["x"], u["y"], bm):
                        E.append(f"battles.{bm.get('id')}.{k}[{u.get('id')}]: клетка ({u['x']},{u['y']}) вне поля")

    path_re = re.compile(r"assets/[A-Za-z0-9_./ -]+?\.(?:png|webp|jpe?g|gif|ogg|mp3|wav)", re.I)
    used = set()
    for bid, blob in D.items():
        for where, sv in walk_strings(blob):
            for pth in path_re.findall(sv):
                used.add(pth)
                if pth not in media:
                    E.append(f"{bid[5:] if bid.startswith('data-') else bid}.{where}: нет ресурса «{pth}»")
    for f, txt in code_by_file.items():
        for pth in path_re.findall(txt):
            used.add(pth)
            if pth not in media:
                E.append(f"{f}: ссылка на отсутствующий ресурс «{pth}»")
    unused = sorted(k for k in media if k not in used)
    if unused:
        I.append(f"ресурсов, на которые нет прямых ссылок: {len(unused)} (часть может грузиться по шаблону имени), например: " + ", ".join(unused[:4]))

    for title, rows in (("ОШИБКИ", E), ("ПРЕДУПРЕЖДЕНИЯ", W), ("ИНФО", I)):
        if rows:
            print(f"\n{title} ({len(rows)}):")
            for r in rows:
                print("  " + {"ОШИБКИ": "✗", "ПРЕДУПРЕЖДЕНИЯ": "⚠", "ИНФО": "ℹ"}[title] + " " + r)
    if not (E or W):
        print("\n✓ Ссылки в порядке." if not I else "")
    print(f"\nИтого: ошибок {len(E)}, предупреждений {len(W)}, информационных {len(I)}.")
    return not E


# ---------------------------------------------------------------- find / api
def find(project, pattern, regex=False, case=False, context=0):
    project = Path(project)
    flags = 0 if case else re.I
    rx = re.compile(pattern if regex else re.escape(pattern), flags)
    files = [p for d in ("src", "data", "page") if (project / d).exists() for p in sorted((project / d).rglob("*")) if p.is_file()]
    total, per = 0, {}
    for p in files:
        try:
            lines = read_text(p).splitlines()
        except UnicodeDecodeError:
            continue
        rel = p.relative_to(project).as_posix()
        for i, ln in enumerate(lines):
            if rx.search(ln):
                total += 1
                per[rel] = per.get(rel, 0) + 1
                for k in range(max(0, i - context), min(len(lines), i + context + 1)):
                    t = lines[k].strip()
                    print(f"{rel}:{k + 1}: {t[:200] + '…' if len(t) > 200 else t}")
                if context:
                    print("--")
    print(f"\nНайдено: {total} в {len(per)} файлах." + ("  " + ", ".join(f"{f} ×{n}" for f, n in per.items()) if per else ""))


def api(project):
    man, D, code, media = load_project(project)
    define = re.compile(r"(?<![\w$.])(?:window\.)?(?:root|Sancr)\.([A-Za-z_$][\w$]*)\s*=(?!=)")
    use = re.compile(r"(?<![\w$.])(?:window\.)?(?:root|Sancr)\.([A-Za-z_$][\w$]*)")
    defs, uses = {}, {}
    for f, txt in code.items():
        for m in define.finditer(txt):
            defs.setdefault(m.group(1), []).append(f)
        for m in use.finditer(txt):
            uses.setdefault(m.group(1), {}).setdefault(f, 0)
            uses[m.group(1)][f] += 1
    short = lambda f: f.replace("src/", "")
    print(f"{'Sancr.имя':26} {'объявлено в':32} используется в")
    for n in sorted(set(defs) | set(uses)):
        d = ", ".join(sorted({short(x) for x in defs.get(n, [])})) or "—"
        u = ", ".join(f"{short(f)}×{c}" for f, c in sorted(uses.get(n, {}).items()) if f not in defs.get(n, []) or c > 0)
        print(f"{n:26} {d:32} {u}")
    undefined = sorted(n for n in uses if n not in defs)
    if undefined:
        print("\n⚠ Используются, но нигде не присваиваются (опечатка или задано иначе): " + ", ".join(undefined))
    dup = sorted(n for n, v in defs.items() if len(set(v)) > 1)
    if dup:
        print("⚠ Присваиваются в нескольких модулях: " + ", ".join(dup))


# ---------------------------------------------------------------- diff / pull-data
def _tree(d):
    d = Path(d)
    return {p.relative_to(d).as_posix(): p for p in d.rglob("*") if p.is_file() and p.name != MANIFEST}


def diff(a, b):
    with tempfile.TemporaryDirectory() as tmp:
        pa, pb = Path(tmp) / "a", Path(tmp) / "b"
        split(a, pa)
        split(b, pb)
        ta, tb = _tree(pa), _tree(pb)
        ma, mb = load_json_file(pa / MANIFEST), load_json_file(pb / MANIFEST)
        order = lambda m: [(e["kind"], e.get("file")) for e in m["parts"]]
        if order(ma) != order(mb):
            print("⚠ Состав или порядок частей файла изменился.")
        same = True
        for rel in sorted(set(ta) | set(tb)):
            if rel.startswith("media/") and rel != "media/index.json":
                continue
            if rel not in ta:
                print(f"+ {rel} (новый)"); same = False; continue
            if rel not in tb:
                print(f"− {rel} (удалён)"); same = False; continue
            xa, xb = ta[rel].read_bytes(), tb[rel].read_bytes()
            if xa == xb:
                continue
            same = False
            if rel.endswith(".json"):
                out = []
                dig(json.loads(xa.decode()), json.loads(xb.decode()), "", out)
                print(f"~ {rel}: изменений {len(out)}")
                print_changes(out)
            else:
                la, lb = xa.decode().splitlines(), xb.decode().splitlines()
                add = rem = 0
                for l in difflib.unified_diff(la, lb, lineterm="", n=0):
                    if l.startswith("+") and not l.startswith("+++"): add += 1
                    elif l.startswith("-") and not l.startswith("---"): rem += 1
                print(f"~ {rel}: +{add} −{rem} строк")
        ma_, mb_ = {r for r in ta if r.startswith("media/") and r != "media/index.json"}, {r for r in tb if r.startswith("media/") and r != "media/index.json"}
        for r in sorted(mb_ - ma_): print(f"+ {r} (ресурс)"); same = False
        for r in sorted(ma_ - mb_): print(f"− {r} (ресурс)"); same = False
        for r in sorted(ma_ & mb_):
            if ta[r].read_bytes() != tb[r].read_bytes(): print(f"~ {r} (ресурс изменён)"); same = False
        if same:
            print("✓ Файлы одинаковы по содержимому.")


def pull_data(project, other, yes=False, everything=False):
    project = Path(project)
    man = load_json_file(project / MANIFEST)
    HR = {"data-maps", "htmlred-library", "data-custom-props"}
    with tempfile.TemporaryDirectory() as tmp:
        t = Path(tmp) / "o"
        split(other, t)
        om = load_json_file(t / MANIFEST)
        have = {e.get("id"): e for e in man["parts"] if e["kind"] == "json"}
        have_code = {e["file"]: e for e in man["parts"] if e["kind"] == "code"}
        todo = []
        for e in om["parts"]:
            if e["kind"] == "json" and e.get("id") and (everything or e["id"] in HR):
                old = (project / have[e["id"]]["file"]) if e["id"] in have else None
                new = t / e["file"]
                if old is None:
                    todo.append(("json", e, old, new, ["+ новый блок"]))
                else:
                    ch = []
                    dig(json.loads(old.read_text("utf-8")), json.loads(new.read_text("utf-8")), "", ch)
                    if ch:
                        todo.append(("json", e, old, new, ch))
            elif e["kind"] == "code" and e["file"] == "src/_htmlred-shim.js":
                old = project / e["file"] if e["file"] in have_code else None
                new = t / e["file"]
                if old is None or old.read_bytes() != new.read_bytes():
                    todo.append(("code", e, old, new, ["~ вставка HTMLRed (поворот, свои спрайты)"]))
        pidx = next((e for e in man["parts"] if e["kind"] == "assets"), None)
        oidx = next((e for e in om["parts"] if e["kind"] == "assets"), None)
        new_media = []
        if pidx and oidx:
            pi = load_json_file(project / pidx["file"])
            oi = load_json_file(t / oidx["file"])
            for k, v in oi.items():
                if k not in pi:
                    new_media.append((k, v))
                elif "file" in v and "file" in pi[k] and (t / v["file"]).read_bytes() != (project / pi[k]["file"]).read_bytes():
                    new_media.append((k, v))
        if not todo and not new_media:
            print("✓ Нечего переносить: данные в проекте уже совпадают.")
            return
        for kind, e, old, new, ch in todo:
            print(f"{'~' if old else '+'} {e['file']}: {len(ch)} изменений")
            print_changes(ch)
        for k, v in new_media:
            print(f"+ ресурс {k}")
        if not yes and input("\nПрименить к проекту? Старые версии файлов сохранятся в backups/. [y/N] ").strip().lower() != "y":
            print("Отменено.")
            return
        bdir = project / "backups" / ("pull-" + time.strftime("%Y%m%d-%H%M%S"))
        for kind, e, old, new, ch in todo:
            if old and old.exists():
                write_bytes(bdir / e["file"], old.read_bytes())
            write_bytes(project / e["file"], new.read_bytes())
            if (kind == "json" and e["id"] not in have) or (kind == "code" and e["file"] not in have_code):
                man["parts"].append(e)
        if new_media:
            pi = load_json_file(project / pidx["file"])
            if (project / pidx["file"]).exists():
                write_bytes(bdir / pidx["file"], (project / pidx["file"]).read_bytes())
            for k, v in new_media:
                if "file" in v:
                    write_bytes(project / v["file"], (t / v["file"]).read_bytes())
                pi[k] = v
            lines = [f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}" for k, v in pi.items()]
            write_text(project / pidx["file"], "{\n" + ",\n".join(lines) + "\n}\n")
        write_text(project / MANIFEST, json.dumps(man, ensure_ascii=False, indent=1) + "\n")
        print("✓ Готово. Проверь:  python tools/sancrkit.py check " + str(project))


# ---------------------------------------------------------------- dev / vscode
def _snapshot(project):
    out = []
    for d in ("src", "data", "page", "media"):
        base = project / d
        if base.exists():
            for p in base.rglob("*"):
                if p.is_file():
                    st = p.stat()
                    out.append((str(p), st.st_mtime_ns, st.st_size))
    st = (project / MANIFEST).stat()
    out.append((MANIFEST, st.st_mtime_ns, st.st_size))
    return sorted(out)


def dev(project, port=8000, serve=True):
    project = Path(project)
    man = load_json_file(project / MANIFEST)
    target = project / "dist" / "dev" / man["source_name"]
    state = {"rev": 0}

    def build():
        try:
            pack(project, None, True, False, dev=True)
            state["rev"] += 1
            print(f"{time.strftime('%H:%M:%S')} ✓ собрано (версия {state['rev']}) — {target}")
        except Fail as e:
            print(f"{time.strftime('%H:%M:%S')} {e}")
        except Exception as e:
            print(f"{time.strftime('%H:%M:%S')} ✗ {type(e).__name__}: {e}")

    class H(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            path = self.path.split("?")[0]
            if path == "/__rev":
                body, ctype = str(state["rev"]).encode(), "text/plain"
            elif path in ("/", "/index.html") and target.exists():
                body, ctype = target.read_bytes(), "text/html; charset=utf-8"
            else:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *a):
            pass

    build()
    if serve:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", port), H)
        port = srv.server_port
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        print(f"\nОткрой в браузере: http://localhost:{port}/   (страница обновится сама после сохранения файла)")
    else:
        print(f"\nДев-версия: {target}")
    print("Остановить: Ctrl+C\n")
    last = _snapshot(project)
    try:
        while True:
            time.sleep(0.7)
            cur = _snapshot(project)
            if cur != last:
                time.sleep(0.3)
                last = _snapshot(project)
                build()
    except KeyboardInterrupt:
        print("\nОстановлено.")


def vscode(workspace, project_dir="project", force=False):
    ws = Path(workspace) / ".vscode"
    ws.mkdir(parents=True, exist_ok=True)
    tool = "tools/sancrkit.py"
    task = lambda label, args, **kw: dict({"label": label, "type": "shell", "command": f"python {tool} {args}", "problemMatcher": []}, **kw)
    tasks = {"version": "2.0.0", "tasks": [
        task("Сборка игры (release)", f"pack {project_dir}", group={"kind": "build", "isDefault": True}),
        task("Dev: автосборка + сервер", f"dev {project_dir}", isBackground=True),
        task("Проверка (JSON + синтаксис)", f"check {project_dir}"),
        task("Проверка ссылок", f"refs {project_dir}"),
        task("Карта API", f"api {project_dir}"),
    ]}
    settings = {
        "search.exclude": {"**/*.html": True, "**/media": True, "**/dist": True, "**/backups": True},
        "files.watcherExclude": {"**/dist/**": True, "**/backups/**": True, "**/media/**": True},
        "files.eol": "\r\n",
    }
    for name, content in (("tasks.json", tasks), ("settings.json", settings)):
        p = ws / name
        if p.exists() and not force:
            print(f"⚠ {p} уже есть — не трогаю (добавь --force, чтобы заменить).")
        else:
            p.write_text(json.dumps(content, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"✓ {p}")


# ---------------------------------------------------------------- CLI
def interactive_args():
    """Интерактивный запуск. Скрипт и HTML находятся в одной папке."""
    print("\n" + "=" * 58)
    print(" SANCRKIT — инструменты проекта «Крипты Санкр-Тор»")
    print("=" * 58)
    print(f" Папка проекта: {BASE_DIR}")
    print(" HTML-файлы и скрипт должны находиться здесь же.")
    print(" 1. Разобрать HTML-игру на файлы (split)")
    print(" 2. Собрать HTML-игру из файлов проекта (pack)")
    print(" 3. Проверить проект (check)")
    print(" 4. Проверить разборку/сборку HTML (roundtrip)")
    print(" 5. Информация о проекте (info)")
    print(" 6. Запустить режим разработки (dev)")
    print(" 7. Проверить связи данных и ресурсов (refs)")
    print(" 8. Найти текст в проекте (find)")
    print(" 9. Показать карту API (api)")
    print("10. Сравнить две HTML-версии (diff)")
    print("11. Перенести данные из HTMLRed (pull-data)")
    print("12. Настроить задачи VS Code (vscode)")
    print(" 0. Выход")
    choice = input("\nВыбери действие (номер): ").strip()

    if choice == "0":
        return []
    if choice == "1":
        html = input("Введи только имя HTML-файла (например, st.html): ").strip().strip('"')
        return ["split", html, ".", "--force"] if html else []
    if choice in {"2", "3", "5", "6", "7", "9"}:
        cmd = {"2": "pack", "3": "check", "5": "info", "6": "dev",
               "7": "refs", "9": "api"}[choice]
        return [cmd, "."]
    if choice == "8":
        pattern = input("Что найти: ").strip()
        return ["find", ".", pattern] if pattern else []
    if choice == "4":
        html = input("Введи только имя HTML-файла: ").strip().strip('"')
        return ["roundtrip", html] if html else []
    if choice == "10":
        old = input("Имя первой (старой) HTML-версии: ").strip().strip('"')
        new = input("Имя второй (новой) HTML-версии: ").strip().strip('"')
        return ["diff", old, new] if old and new else []
    if choice == "11":
        html = input("Имя HTML-файла, сохранённого из HTMLRed: ").strip().strip('"')
        return ["pull-data", ".", html] if html else []
    if choice == "12":
        return ["vscode", ".", "--project", "."]
    print("Неизвестный пункт меню.")
    return []

def main():
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser(prog="sancrkit", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("split"); s.add_argument("html"); s.add_argument("folder", nargs="?"); s.add_argument("--force", action="store_true")
    p = sub.add_parser("pack"); p.add_argument("folder"); p.add_argument("-o", "--output"); p.add_argument("--no-check", action="store_true"); p.add_argument("--no-backup", action="store_true"); p.add_argument("--dev", action="store_true", help="dev-сборка: имена файлов в консоли браузера + панель ошибок")
    c = sub.add_parser("check"); c.add_argument("folder")
    r = sub.add_parser("roundtrip"); r.add_argument("html")
    i = sub.add_parser("info"); i.add_argument("folder")
    d = sub.add_parser("dev"); d.add_argument("folder"); d.add_argument("--port", type=int, default=8000); d.add_argument("--no-serve", action="store_true")
    rf = sub.add_parser("refs"); rf.add_argument("folder")
    f = sub.add_parser("find"); f.add_argument("folder"); f.add_argument("text"); f.add_argument("-r", "--regex", action="store_true"); f.add_argument("-c", "--case", action="store_true"); f.add_argument("-C", "--context", type=int, default=0)
    ap_ = sub.add_parser("api"); ap_.add_argument("folder")
    df = sub.add_parser("diff"); df.add_argument("old"); df.add_argument("new")
    pd = sub.add_parser("pull-data"); pd.add_argument("folder"); pd.add_argument("html"); pd.add_argument("-y", "--yes", action="store_true"); pd.add_argument("--all-data", action="store_true")
    vs = sub.add_parser("vscode"); vs.add_argument("workspace", nargs="?", default="."); vs.add_argument("--project", default="project"); vs.add_argument("--force", action="store_true")
    argv = sys.argv[1:]
    if not argv:
        try:
            argv = interactive_args()
        except (EOFError, KeyboardInterrupt):
            print("\nВыход.")
            return
        if not argv:
            return
    a = ap.parse_args(argv)
    # Аргументы-файлы и папки трактуются только как имена рядом со скриптом.
    try:
        if a.cmd == "split":
            a.html = local_item(a.html, "имя HTML-файла")
            a.folder = str(local_item(a.folder, "имя папки проекта", allow_dot=True)) if a.folder else None
        elif a.cmd in ("pack", "check", "info", "dev", "refs", "api"):
            a.folder = local_item(a.folder, "имя папки проекта", allow_dot=True)
            if a.cmd == "pack" and a.output:
                a.output = local_item(a.output, "имя выходного HTML-файла")
        elif a.cmd == "roundtrip":
            a.html = local_item(a.html, "имя HTML-файла")
        elif a.cmd == "diff":
            a.old = local_item(a.old, "имя старого HTML-файла")
            a.new = local_item(a.new, "имя нового HTML-файла")
        elif a.cmd == "pull-data":
            a.folder = local_item(a.folder, "имя папки проекта", allow_dot=True)
            a.html = local_item(a.html, "имя HTML-файла")
        elif a.cmd == "vscode":
            a.workspace = BASE_DIR
            a.project = str(local_item(a.project, "имя папки проекта"))
        elif a.cmd == "find":
            a.folder = local_item(a.folder, "имя папки проекта", allow_dot=True)
    except Fail as e:
        print(f"✗ {e}")
        sys.exit(1)
    try:
        if a.cmd == "split":
            folder = a.folder or str(BASE_DIR / (Path(a.html).stem + "_project"))
            man, st = split(a.html, folder, a.force)
            print(f"✓ Разобрано в «{folder}»: {len(man['parts'])} частей.")
            if st["inexact"]:
                print("⚠ Для блоков", ", ".join(st["inexact"]), "формат JSON при сборке может чуть отличаться (по смыслу то же).")
        elif a.cmd == "pack":
            out = pack(a.folder, a.output, not a.no_check, not a.no_backup, a.dev)
            print(f"✓ Собрано{' (dev)' if a.dev else ''}: {out} ({out.stat().st_size:,} байт)")
        elif a.cmd == "check":
            errs = check(a.folder)
            if errs:
                print("\n".join(errs))
                sys.exit(1)
        elif a.cmd == "roundtrip":
            sys.exit(0 if roundtrip(a.html) else 1)
        elif a.cmd == "info":
            info(a.folder)
        elif a.cmd == "dev":
            dev(a.folder, a.port, not a.no_serve)
        elif a.cmd == "refs":
            sys.exit(0 if refs(a.folder) else 1)
        elif a.cmd == "find":
            find(a.folder, a.text, a.regex, a.case, a.context)
        elif a.cmd == "api":
            api(a.folder)
        elif a.cmd == "diff":
            diff(a.old, a.new)
        elif a.cmd == "pull-data":
            pull_data(a.folder, a.html, a.yes, a.all_data)
        elif a.cmd == "vscode":
            vscode(a.workspace, a.project, a.force)
    except Fail as e:
        print(f"✗ {e}")
        sys.exit(1)
    except BrokenPipeError:
        sys.exit(0)


if __name__ == "__main__":
    main()
