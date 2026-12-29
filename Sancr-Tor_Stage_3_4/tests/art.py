from pathlib import Path
from PIL import Image
for p in Path('assets/characters').rglob('*_walk.png'):
 im=Image.open(p).convert('RGBA');assert im.size==(320,448)
 for d in range(4):
  row=[]
  for f in range(4):
   a=im.crop((80*f,112*d,80*f+80,112*d+112));box=a.getbbox()
   assert box and box[0]>0 and box[2]<80 and box[1]>0 and box[3]==106,(p,d,f,box)
   row.append(a.tobytes())
  assert len(set(row))==4
 print(p.stem,'OK')
icons=list(Path('assets/ui').glob('*/*.png'))
assert len(icons)>=16
unique=set()
for p in icons:
 im=Image.open(p)
 assert im.mode=='RGBA' and im.size==(64,64)
 alpha=im.getchannel('A')
 x,y,a,b=alpha.getbbox()
 assert x>=2 and y>=2 and a<=62 and b<=62,p
 unique.add(im.tobytes())
assert len(unique)==len(icons)
print(len(unique),'distinct icons OK')
