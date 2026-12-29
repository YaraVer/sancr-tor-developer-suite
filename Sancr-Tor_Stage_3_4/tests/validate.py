"""Integrity checks, no browser required."""
from pathlib import Path
from base64 import b64decode
import json,re,hashlib
from html.parser import HTMLParser
class Page(HTMLParser):
 def handle_starttag(self,k,attrs):
  assert k!='canvas'
  for a,v in attrs:assert a not in ['src','href']
html=Path('index.html').read_text(encoding='utf8')
Page().feed(html)
assert html.count('<script>')==html.count('<script id="rpg-ui-bridge">')==1 and html.count('</script>')==2
assets=json.loads(html.split(', A=',1)[1].split(';\n',1)[0])
for path,src in assets.items():
 assert src.startswith('data:')
 assert b64decode(src.split(',',1)[1],validate=True)==(Path('assets')/path).read_bytes(),path
for path in ('atlas/terrain0.webp','atlas/terrain1.webp','atlas/terrain2.webp','atlas/terrain3.webp','environment/title.webp','atlas/rest.png','enemies/enemies-skeleton2_idle.png'):
 assert path in assets
for p in Path('data').glob('*.json'):json.loads(p.read_text(encoding='utf8'))
assert not any('research' in p.name for p in Path('.').rglob('*.json') if p.parent.name!='data')
print(len(assets),'embedded files byte-verified')
assert 'test_sword' not in html and 'Контрольный клинок' not in html
for name in ['keydown','dragstart','dragover','drop','dragend']:
 assert html.count("document.addEventListener('"+name+"'")==1,name
for path in ['styles/rpg-ui.css','src/ui/rpg-panels.html','src/ui/rpg-ui-bridge.js']:
 assert Path(path).read_text(encoding='utf8') in html
for key,item in json.loads(Path('data/abilities.json').read_text(encoding='utf8')).items():
 assert item['icon'] in assets,key
tabs=json.loads(Path('data/interface.json').read_text(encoding='utf8'))['tabs']
for it in json.loads(Path('data/items.json').read_text(encoding='utf8'))['items']:
 assert it['id']=='gold' or it['category'] in tabs,it['id']
for line in Path('docs/history/Visual_Fixes/SHA256SUMS').read_text(encoding='utf8').splitlines():
 digest,name=line.split('  ',1)
 if name.startswith(('assets/','art/')):
  assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest,name
print('UI sources, categories, events and original art OK')
items=json.loads(Path('data/items.json').read_text())['items']
for item in items:assert item['image'].removeprefix('assets/') in assets,item['id']
for name in ('fireball-impact','blade-beam-slash','heavy-cleave','healing-rain','healing-circle','arcane-burst','magic-motes','candle-flame'):
 assert 'vfx/'+name+'.png' in assets
for id,body in json.loads(Path('data/anchors.json').read_text()).items():
 assert len(body['directions'])==4 and all(len(d['frames'])==5 for d in body['directions'])
 for pose in ('idle','walk','shutdown'):
  assert 'characters/pixel/'+id+'_'+pose+'.png' in assets
 for pose in ('idle','walk'):assert 'characters/wardrobe/'+id+'_'+pose+'.png' in assets
maps=json.loads(Path('data/maps.json').read_text())
lights=[w for m in maps.values() for w in m['walls'] if w['asset']=='wall_sconce']
for w in lights:
 assert w['width']>0 and w['z']>0 and (w['x'] if w['side']=='l' else w['y'])==-.5
print(len(items),'item icon references, 6 rigs, effect assets and',len(lights),'wall anchors OK')
assert len({it['image'] for it in items})==len(items)
print('Unique item art OK')
