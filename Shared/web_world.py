"""Non-Native project edits. Only validated deltas are compiled to an export."""
from core import require,enc,sha,Path
import json,re,base64,io
from PIL import Image

EXTRA={'@cells','@sprites','@png'}
def world(index):
 return next((s['index']['world'] for s in index['scripts'] if s.get('index',{}).get('world')),None) if index['adapter']=='grid3d' else None
def fields(a,state):
 return {**{k:f['value'] for k,f in a['fields'].items()},**state['patch'].get(a['id'],{})}
def grids(index,state):
 levels=[[['#']*290 for _ in range(30)] for _ in range(2)]
 areas={a['operation']:fields(a,state) for a in index['entities'] if 'operation'in a}
 for n,(level,x,z,x2,z2,ch) in enumerate(world(index)['ops']):
  if n in areas:x,z,x2,z2=(int(areas[n][k]) for k in ('X1','Z1','X2','Z2'))
  for j in range(z,z2+1):
   levels[level][j][x:x2+1]=[ch]*(x2-x+1)
 return levels
def sprite_keys(index):
 return {f'{i}/{g}' for i,_ in enumerate(world(index)['characters']) for g in range(2)} if world(index) else set()
def png_keys(index):
 return {a['file'] for a in index['assets'] if a['file'].lower().endswith('.png') and a.get('kind')=='image/png'}
def check(index,state):
 patch=state['patch']
 for kind in EXTRA&patch.keys():
  changes=patch[kind]
  require(isinstance(changes,dict) and len(changes)<=18000,'Неверный формат изменений')
  if kind=='@cells':
   require(world(index),'Нет привязки сетки')
   levels=grids(index,state)
   for key,t in changes.items():
    require(re.fullmatch(r'[01]/\d{1,3}/\d{1,2}',key) and t in ('#','.'),'Некорректная клетка')
    a,x,z=map(int,key.split('/'))
    require(0<x<289 and 0<z<29 and levels[a][z][x] in ('#','.'),'Край, дверь или служебная клетка · '+key)
    levels[a][z][x]=t
   for a in index['entities']:
    if a['group']=='actors':
     v=fields(a,state)
     require(levels[0][int(v['Z до смещения']+8)][int(v['X'])] not in ('#','H','R'),'Старт героя перекрыт · '+a['name'])
   for o in state['objects']:require(levels[o['area']][int(o['y'])][int(o['x'])]!='#','В клетке размещён предмет')
  else:
   allowed=sprite_keys(index) if kind=='@sprites' else png_keys(index)
   for key,v in changes.items():
    require(key in allowed and isinstance(v,dict) and set(v)=={'image','layers'} and len(enc(v))<12000000,'Проверьте источник рисунка')
    require(isinstance(v['layers'],dict) and v['layers'].get('kind')=='SancrPixels','Проверьте документ слоёв')
    data=base64.b64decode(v['image'],validate=True)
    if kind=='@sprites':require(len(data)==64*80*4,'Ожидается спрайт 64 × 80')
    else:
     with Image.open(io.BytesIO(data)) as im:
      require(im.format=='PNG' and im.width*im.height<=16000000,'Недопустимый PNG')
      im.verify()
def apply(out,index,state):
 patch=state['patch']
 for path,v in patch.get('@png',{}).items():
  data=base64.b64decode(v['image'],validate=True)
  with Image.open(io.BytesIO(out[path])) as orig,Image.open(io.BytesIO(data)) as result:
   require(orig.size==result.size and not getattr(orig,'is_animated',False),'Сохраните исходные размеры статичной картинки')
  out[path]=data
 if not ('@sprites' in patch or '@cells' in patch):return
 k,=index['codefiles'];code=out[k].decode('utf8')
 def after(marker,js):
  nonlocal code
  require(code.count(marker)==1,'Изменилось место подключения правок · '+marker)
  code=code.replace(marker,marker+'\n'+js+'\n')
 if patch.get('@cells'):
  data=[[int(x) for x in k.split('/')]+[v] for k,v in patch['@cells'].items()]
  after('function build(){','for(const [a,x,z,t] of '+json.dumps(data,indent=1)+')if(a===+!!L2)map[z][x]=t;')
 if patch.get('@sprites'):
  code_rows=[]
  for key,val in patch['@sprites'].items():
   i,g=map(int,key.split('/'))
   code_rows.append([i,'gearImg' if g else 'img',[val['image'][j:j+4096]for j in range(0,len(val['image']),4096)]])
  marker=re.findall(r'(?m)^ H=defs\.map\([^\n]+;',code)
  require(len(marker)==1,'Привязка спрайтов изменилась')
  after(marker[0],"for(const [i,slot,b]of "+json.dumps(code_rows,indent=1)+"){const p=Uint8ClampedArray.from(atob(b.join('')),c=>c.charCodeAt(0));H[i][slot].getContext('2d').putImageData(new ImageData(p,64,80),0,0)}")
 out[k]=code.encode()
def portraits(files,index,state):
 # Run only in the same opaque preview sandbox as the game, after explicit consent.
 w=world(index);k,=index['codefiles'];raw=files[k].decode()
 src='\n'.join(raw[a:b] for a,b in w['slices'].values())
 args=[]
 for i,a in enumerate(e for e in index['entities'] if e['group']=='actors'):
  v=fields(a,state)
  args.append([v['Кожа'],v['Одежда'],v['Волосы'],w['characters'][i]])
 require(len(args)==len(w['characters']) and len(w['slices'])==3,'Изменена функция рисования спрайтов')
 js=src+'\nconst data='+json.dumps(args)+';const pics={};data.forEach((v,i)=>{for(let g of [0,1]){const c=sprite(...v,g);pics[i+"/"+g]=c.toDataURL()}});parent.postMessage({portraits:pics},"*")'
 return ('<!doctype html><meta charset="utf-8"><script>'+js+'</script>').encode()


def godot(index,m,state,rev):
 w=world(index)
 require(w,'Не найдены данные сетки для Godot')
 grid=grids(index,state)
 for key,v in state['patch'].get('@cells',{}).items():
  a,x,z=map(int,key.split('/'))
  grid[a][z][x]=v
 points=[];quests=[];actors=[]
 for a in index['entities']:
  fields_now=fields(a,state);g=a['group']
  if g=='quests':quests.append(dict(id=a['id'],fields=fields_now,rule=a.get('rule')))
  if g not in ('map','actors','npc','enemies') or 'X' not in fields_now:continue
  x=fields_now['X'];z=fields_now.get('Z')
  title=fields_now.get('Имя',a['name'])
  def point(level,x,z):
   if x is not None and z is not None:points.append(dict(id=a['id'],title=title,area=level,x=x,z=z))
  if g=='actors':
   z=fields_now['Z до смещения']+8
   actors.append([x,z]);point(0,x,z)
  elif g=='enemies':point(int(a['context'].split(' · ')[1]),x,z)
  elif a['context'].startswith('Локальные'):
   for r in w['rooms']:
    if any(title.startswith(t+' · ') for t in [r['title'],*r['shared']]):
     point(1,x+r['at'][0],z+r['at'][1])
  else:point(int(g=='npc' or a['context'].startswith('prop · ') and a['context']!='prop · script'),x,z)
 require(actors,'Не определён старт')
 for v in state['objects']:points.append(dict(id=v['id'],title=v.get('title') or v['id'],area=v['area'],x=v['x'],z=v['y']))
 spawns=[actors[0],[76.6,6.4]]
 require(all(grid[i][int(z)][int(x)] not in '#HRBoYZ' for i,(x,z) in enumerate(spawns)),'Старт в непроходимой клетке')
 data=dict(title=m['name'],project=m['id'],revision=rev,levels=[[''.join(row) for row in rows] for rows in grid],points=points,quests=quests,party=actors,spawns=spawns)
 return {'world.json':enc(data),'main.gd':(Path(__file__).parent/'htmlkit/grid_project.gd').read_bytes(),
 'project.godot':b'config_version=5\n[application]\nconfig/name="Grid 3D"\nrun/main_scene="res://main.tscn"\n[rendering]\nrenderer/rendering_method="gl_compatibility"\n',
 'main.tscn':b'[gd_scene load_steps=2 format=3]\n[ext_resource path="res://main.gd" type="Script" id="1"]\n[node name="World" type="Node3D"]\nscript=ExtResource("1")\n'}

