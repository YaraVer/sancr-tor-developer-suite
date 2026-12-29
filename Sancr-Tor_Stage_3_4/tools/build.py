"""Static offline builder. Python 3.9+, no dependencies."""
from pathlib import Path
import base64,json,sys,os
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from contract import bundle
root=Path(__file__).resolve().parents[1]
if (root/'data/episode-files').exists():
 import episode_tree
 episode_tree.build(root)
def pack(p):
 return 'data:'+{'.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg'}[p.suffix]+';base64,'+base64.b64encode(p.read_bytes()).decode()
data={p.stem:json.loads(p.read_text(encoding="utf8")) for p in sorted((root/'data').glob('*.json'),key=lambda p:p.name)}
if (root/'data/episode-files').exists():data['quests']=episode_tree.runtime_quests(data)
# items/<prefix>.../index.json is the authoritative folder membership.
prefixes=[k for k in data['interface']['tabs'] if k.startswith('#')]
membership={}
for path in sorted((root/'data/items').glob('*/index.json'),key=lambda p:p.parts):
 prefix,=[k for k in prefixes if path.parent.name.startswith(k)]
 for key in json.loads(path.read_text(encoding="utf8")):
  if key in membership:raise ValueError('Duplicate item '+key)
  membership[key]=prefix
for it in data['items']['items']:
 if it['id']!='gold':it['category']=membership.pop(it['id'])
if membership:raise ValueError(membership)
assets={str(p.relative_to(root/'assets').as_posix()):pack(p) for p in sorted((root/'assets').rglob('*'),key=lambda p:p.parts) if p.is_file() and (p.suffix not in ['.mp3','.ogg','.webp'] or p.name in data['tracks'].values() or p.name.startswith(('title.', 'terrain')) or 'studio' in p.parts)}
def js(obj):return json.dumps(obj,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
parts=['"use strict"','const D='+js(data)+', A='+js(assets)]
api,snapshot=bundle(root,data,assets)
parts.append('const SANCR_CONTRACT='+js(api))
for line in (root/'src/modules.txt').read_text().split():
 parts.append('\n// '+line+'\n'+(root/'src'/line).read_text(encoding='utf8'))
def source(p):return (root/p).read_text(encoding="utf8")
bridge=['"use strict"']+['// '+line+'\n'+source('src/'+line) for line in source('src/rpg-modules.txt').split()]
html=source('src/layout.html').replace('/*STYLE*/',source('styles/game.css')+'\n'+source('styles/rpg-ui.css'))
html=html.replace('<!--PANELS-->',source('src/ui/rpg-panels.html')).replace('/*RPG*/',';\n'.join(bridge)).replace('/*APP*/',';\n'.join(parts))
html=html.replace('<body>','<body><template id="sancr-snapshot">'+snapshot+'</template>')
tmp=root/('.index-%s.tmp'%os.getpid())
try:
 tmp.write_bytes(html.encode('utf8'))
 tmp.replace(root/'index.html')
finally:tmp.unlink(missing_ok=True)
