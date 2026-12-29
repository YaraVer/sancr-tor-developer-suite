"""Generate read-only media inventory. Requires Pillow and a built index.html."""
from pathlib import Path
from PIL import Image
import csv,hashlib,json
root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text(encoding='utf8')
assets=json.loads(html.split(', A=',1)[1].split(';\n',1)[0])
previous={s.split('  ',1)[1] for s in (root/'docs/history/Visual_Fixes/SHA256SUMS').read_text().splitlines()}
rows=[]
for folder in ('art','assets'):
 for p in sorted((root/folder).rglob('*')):
  if not p.is_file():continue
  name=p.relative_to(root).as_posix()
  key=p.relative_to(root/folder).as_posix()
  info=['']*4
  anchor=grid=''
  if p.suffix.lower() in ('.png','.webp','.jpg','.jpeg'):
   with Image.open(p) as im:
    im.load()
    info=[im.width,im.height,im.mode,im.getchannel('A').getextrema()[0] if 'A' in im.getbands() else '']
    if key.startswith('characters/') and im.height==448:
     grid='4 x 4' if im.width==320 else '1 x 4'
     anchor='80 x 112, y=105' if im.width==320 else '80 x 112'
    if key.startswith('vfx/'):grid='8 x 2 CSS'
    if key.startswith('ui/'):grid='1'
  status='исходник' if folder=='art' else 'встроен' if key in assets else 'внешний резерв'
  rows.append([name,p.suffix[1:],*info,grid,anchor,status,'Visual Fixes' if name in previous else 'Stage 3.4 revision',p.stat().st_size,hashlib.sha256(p.read_bytes()).hexdigest()])
with (root/'docs/ASSET_CATALOG.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f)
 w.writerow(['Путь','Формат','Ширина','Высота','Каналы','Мин. альфа','Столбцы x строки','Кадр и опора','Поставка','Версия в сравнении','Байт','SHA256'])
 w.writerows(rows)
print(len(rows),'files,',len(assets),'embedded,',sum(r[9]=='Stage 3.4 revision' for r in rows),'new')
