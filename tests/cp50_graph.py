"""CP50 regression on a disposable copy of Stage 3.4. Requires Python Playwright, Chromium and Node."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


def source_fields(path, record):
    """Enumerate existing spoken/displayed fields directly from the game documents."""
    expected = {}

    def add(prefix, obj, key):
        if obj.get(key):
            expected[prefix + '/' + key] = obj[key]

    for kind in ('lines', 'beats'):
        for index, row in enumerate(record.get(kind, [])):
            add(f'{path}/{kind}/{index}', row, 'text')
    if 'choice' in record:
        record = record['choice']
        path += '/choice'
        add(path, record, 'prompt')
    elif 'groups/' in path:
        add(path, record, 'title')
    for index, answer in enumerate(record['options']):
        base = f'{path}/options/{index}'
        for key in ('label', 'outcome'):
            add(base, answer, key)
        for kind, key in [('reply', 'text'), ('outcomeIf', 'outcome')]:
            for n, row in enumerate(answer.get(kind, [])):
                add(f'{base}/{kind}/{n}', row, key)
        if answer.get('later'):
            add(base + '/later', answer['later'], 'text')
    return expected


def check(page, game):
    loc = page.locator
    data = game / 'data'
    scenario = data / 'scenario.json'
    original = scenario.read_bytes()
    scenes = json.loads(original)
    episodes = json.loads((data / 'episodes.json').read_bytes())
    entries = {'Диалог/' + k: ('scenario/' + k, v) for k, v in scenes.items()}
    for n, episode in enumerate(episodes['episodes']):
        entries['Эпизод/' + episode['id']] = (f'episodes/episodes/{n}', episode)
    for n, group in enumerate(episodes.get('branching', {}).get('groups', [])):
        entries['Ветка/' + group['id']] = (f'episodes/branching/groups/{n}', group)

    def visit(nav):
        loc(f'#qtree [data-act="sel:{nav}"]').click()

    def action(name):
        loc(f'[data-act="{name}"]').first.click()

    def button(name):
        page.get_by_role('button', name=name, exact=True).first.click()

    def snapshot():
        return loc('#qworld').evaluate("""world => ({
          fields: Array.from(world.querySelectorAll('[data-line]'), n => [n.dataset.line,n.querySelector('span').textContent]),
          order: Array.from(world.querySelectorAll('button'), n => n.dataset.line || n.title),
          edges: Array.from(world.querySelectorAll('g'), n => [n.querySelector('title').textContent,n.querySelector('path').getAttribute('d')])
        })""")

    loc('#qfind').wait_for()
    loc('#qfind').fill('')
    count = edges = 0
    for nav, (path, record) in entries.items():
        visit(nav)
        expected = source_fields(path, record)
        graph = snapshot()
        got = graph['fields']
        assert len(got) == len(expected) and dict(got) == expected, nav
        count += len(got)
        edges += len(graph['edges'])
    print('Graphs', len(entries), 'fields', count, 'edges', edges, flush=True)

    visit('Диалог/tan')
    field = 'scenario/tan/lines/1/text'
    line = loc(f'[data-line="{field}"]')
    before = snapshot()
    line.focus()
    page.keyboard.press('F2')
    buf = loc('#speech50').input_value()
    assert buf == scenes['tan']['lines'][1]['text']
    button('Применить')
    assert not page.evaluate('dirty()')
    page.keyboard.press('Control+s')
    loc('.qwarn').filter(has_text='Изменений нет').wait_for()
    assert original == scenario.read_bytes() and before == snapshot()
    value = buf + ' (CP50)'
    line.click()
    loc('#speech50').fill(value)
    button('Применить')
    button('Отменить')
    assert before == snapshot()
    button('Вернуть')
    assert line.locator('span').text_content() == value
    loc('.wbTop summary').filter(has_text='Сохранить').click()
    button('Сравнить и сохранить')
    action('confirm')
    assert original == scenario.read_bytes()
    loc('[data-key=ok]').check()
    action('commit')
    loc('[data-act=finish]').wait_for(timeout=120000)
    action('finish')
    page.reload()
    loc('#qfind').fill('')
    visit('Диалог/tan')
    after = snapshot()
    scenes['tan']['lines'][1]['text'] = value
    assert json.loads(scenario.read_bytes()) == scenes
    for entry in before['fields']:
        if entry[0] == field:
            entry[1] = value
    assert after == before, 'Other fields, order or graph links changed'
    saved = False
    for path in (game.parent / 'Shared/backups').glob('*.zip'):
        with ZipFile(path) as archive:
            for name in archive.namelist():
                if name.endswith('data/scenario.json') and archive.read(name) == original:
                    assert archive.testzip() is None
                    saved = True
    assert saved, 'Original scenario not in a verified backup'
    print('No-op, edit, undo/redo, diff, reopen, order, links and backup OK', flush=True)


def run(browser_path):
    root = Path(__file__).resolve().parents[1]
    with tempfile.TemporaryDirectory(prefix='cp50-') as tmp:
        suite = Path(tmp) / 'Санкр Тор'
        shutil.copytree(root, suite, ignore=shutil.ignore_patterns('__pycache__', 'backups', '.git', 'logs'))
        game = suite / 'Sancr-Tor_Stage_3_4'
        assert (game / 'index.html').is_file()
        server = subprocess.Popen([sys.executable, 'Shared/host.py', 'QuestMaker_ST', '--project', str(game), '--headless'],
                                  cwd=suite, stdout=subprocess.PIPE, text=True, env=dict(os.environ, PYTHONDONTWRITEBYTECODE='1'))
        try:
            url = server.stdout.readline().strip()
            assert url.startswith('http://127.0.0.1:')
            with sync_playwright() as pw:
                browser = pw.chromium.launch(executable_path=browser_path)
                page = browser.new_page(viewport=dict(width=1366, height=768))
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
                page.goto(url)
                check(page, game)
                assert not errors, errors
                browser.close()
        finally:
            server.terminate()
            server.wait()
        subprocess.run(['node', 'tests/launch.cjs', 'tests/graph.js'], cwd=game, check=True)


if __name__ == '__main__':
    args = argparse.ArgumentParser()
    args.add_argument('--browser', help='Path to Chromium if not managed by Playwright')
    run(args.parse_args().browser)
