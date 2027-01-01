"""Shared typed placements. Declared next to project data, never in the mapguard format."""
import re,json,math,uuid
from pathlib import Path
from domains import ident,check
from core import enc,load,under,sha,read,HERE
RUN=HERE/'htmlkit'
def empty():return dict(schemaVersion=1,objects=[],variants=[])
def number(v,hi,lo=0):return type(v)in(int,float) and math.isfinite(v) and lo<=v<=hi
def qty(n,lo=1):return type(n)==int and lo<=n<=999
def tag(k):return k=='' or (ident(k) and 'ancestor_memory' not in k.lower() and k not in ('ancestor_reputation_high','kit51','gold','bag','constructor','prototype','__proto__','toString','valueOf','hasOwnProperty'))
def validate(state,items,maps,assets=None):
 check(state['schemaVersion']==1 and type(state['variants'])==list and type(state['objects'])==list,'Формат предметов')
 def area(a):return a in maps if maps is not None else type(a)==int and a in (0,1)
 scopes={};ids=set(items)
 if maps:
  ids.update(a.get('id') for m in maps.values() for g in ('objects','walls') for a in m.get(g,[]))
 ids.update(['toString','valueOf','hasOwnProperty','isPrototypeOf','toLocaleString','propertyIsEnumerable','__defineGetter__','__defineSetter__','__lookupGetter__','__lookupSetter__'])
 def unique(k):check(ident(k) and k not in ids,'Повтор или неверный ID · '+str(k));ids.add(k)
 for v in state['variants']:
  check(set(v)=={'id','area','baseId','overrides'} and v['baseId'] in items and area(v['area']),'Нет шаблона или размещение из другой карты')
  check(maps is None or all(maps[v['area']].get(k,1)==1 for k in ('schemaVersion','mapSchemaVersion')),'Версия карты')
  unique(v['id']);scopes[v['id']]=v['area'];base=items[v['baseId']]
  for k,x in v['overrides'].items():
   if maps is None:check(k in ('d','a','h','name'),'Неподдерживаемое поле 3D · '+k)
   if k in ['d','a','h','damage','defense']:check(k in base and qty(x,0),'Характеристика '+k)
   elif k=='image':check(assets is not None and x.removeprefix('assets/') in assets,'Изображение '+str(x))
   elif k in ('readFlag','craftFlag'):check(tag(x),'Флаг '+x)
   elif k in ('name','description','pages','author'):check(type(x)==str and len(x)<= (20000 if k=='pages' else 1500) and (k!='name' or x.strip()) and (maps is not None or not re.search('[<>]',x)),'Текст варианта')
   elif k=='recipe':
    check(maps is not None and set(x)=={'need','result','amount'} and x['need']in items and x['result']in items and qty(x['amount']) and x['need']!=x['result'] and x['result']!=v['baseId'] and not any(items[t].get('type','').startswith('quest') for t in (x['need'],v['baseId'])),'Рецепт или защищённая вещь')
   else:check(False,'Неизвестный параметр варианта '+k)
 for a in state['objects']:
  unique(a['id']);where=a['area'];name='Размещение '+str(where)+' / '+a['id']
  check(set(a)<={'id','area','kind','title','x','y','z','require','setFlag','empty','rows','gold','noImage','once','bind'} and area(where) and a['kind'] in ('pickup','container'),name)
  check(all(type(a[k])==str and len(a[k])<=512 for k in ('title','empty')) and type(a['noImage'])==bool and type(a['once'])==bool and tag(a['setFlag']) and tag(a['require']),name+' · параметры')
  m=maps[where] if maps is not None else None
  w,h=(m['w'],m['h']) if m else (290,30)
  check(number(a['x'],w-.001) and number(a['y'],h-.001) and number(a['z'],20) and (not m or all(type(a[c])==int for c in ('x','y'))),name+' · координаты')
  check(not m or all(m.get(k,1)==1 for k in ('schemaVersion','mapSchemaVersion')),name+' · версия карты')
  check(m or not a.get('bind'),name+' · привязка без карты')
  if m and a.get('bind'):
   check(a['kind']=='container' and any(v.get('id')==a['bind'] for v in m['objects']) and a['bind'] in m.get('editorMeta',{}).get('authored',[]),name+' · привязка требует созданного объекта')
  check(qty(a['gold'],0) and type(a['rows'])==list and (a['rows'] or a['gold']) and (a['kind']=='container' or len(a['rows'])==1 and not a['gold'] and a['once']),name+' · количество или повторный подбор')
  for row in a['rows']:
   unique(row['id'])
   check(set(row)=={'id','item','qty'} and (row['item'] in items or scopes.get(row['item'])==where) and qty(row['qty']),name+' · ссылка или количество')
def native(p,items,maps,assets):
 f=under(p,'data/stock51.json');v=load(f)if f.exists()else empty()
 check(set(v)==set(empty()),'Неподдерживаемая версия каталога')
 catalog={o['id']:o for o in items['items']if o['id']!='gold'}
 validate(v,catalog,maps,assets)
 return v
def local(p,catalog,maps,assets):
 # Offer a reviewed import, never fold unrecognised data into the native save implicitly.
 rows=[];problems=[]
 for part in ('','data/'):
  for f in (p/part/'maps').glob('*/items/**/*.json'):
   try:
    name=f.relative_to(p).as_posix()
    u=load(under(p,name));area=f.relative_to(p/part/'maps').parts[0]
    diff=u.get('overrides',u.get('diff',{k:value for k,value in u.items()if k not in ('base','id','baseId')}))
    row=dict(id=u['id'],baseId=u.get('baseId',u.get('base')),area=area,overrides=diff)
    validate({**empty(),'variants':[row]},catalog,maps,assets)
    rows.append(row)
   except Exception as e:problems.append(str(f.name)+' · '+str(e))
 return dict(rows=rows,issues=problems)
def write_native(p,st,d,assets,files):
 check(set(st)==set(empty()),'Схема размещения')
 items={o['id']:o for o in d['items']['items']if o['id']!='gold'}
 validate(st,items,d['maps'],assets)
 previous=native(p,d['items'],load(p/'data/maps.json'),assets)
 for v in previous['variants']:
  check(any(a['id']==v['id'] and a['baseId']==v['baseId'] for a in st['variants']),'Удаление варианта нарушит старые сохранения')
 for a in st['objects']:
  if a.get('bind'):
   k=a['bind'];where=a['area']
   check(not d['interactions'].get(where,{}).get(k) and not d['transitions'].get(where,{}).get(k),'Сюжетное действие защищено')
 if previous==st:return
 files['data/stock51.json']=enc(st)
 # Install a versioned build step on the working project only after explicit confirmation.
 dest='tools/build.py';src=under(p,dest).read_bytes()
 mark=b"from stock_compile51 import expand51\nparts,bridge=expand51(root,parts,bridge)\n"
 if mark not in src:
  check(sha(src)==BUILD_HASH and src.count(b"html=source('src/layout.html')")==1,'Нет подтверждённого адаптера сборки. Изменения заблокированы.')
  files[dest]=src.replace(b"html=source('src/layout.html')",mark+b"html=source('src/layout.html')")
 else:check(sha(src.replace(mark,b''))==BUILD_HASH,'Файл сборки изменён')
 for k,n in [('tools/stock_compile51.py','stock_compile51.py'),('src/inventory/stock51.js','native.js'),('src/inventory/transfer51.js','transfer.js')]:
  data=(RUN/n).read_bytes()
  check(not (p/k).exists() or under(p,k).read_bytes()==data,'Конфликт существующего модуля · '+k)
  if not (p/k).is_file():files[k]=data
def grid(src,state,items):
 code=src.decode()
 rules=dict(objects=state['objects'],items=items,variants=state['variants'])
 lib=(RUN/'transfer.js').read_text('utf8')+'\n'+(RUN/'grid.js').read_text('utf8')
 prelude='const FieldRules51='+json.dumps(rules,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')+';\n'+lib+'\n'
 check('const FieldRules51=' not in code,'В экспортированной игре уже есть предметы. Откройте редактируемый проект, а не выпуск.')
 for a,b in [('function render3(){','function render3(){\n Field51.sync();'),('bag:flags.bag||[],gold:flags.gold||0,miners:','bag:flags.bag||[],gold:flags.gold||0,kit51:flags.kit51,miners:'),('flags={bag:rec.bag,gold:rec.gold}','flags={bag:rec.bag,gold:rec.gold,kit51:rec.kit51}'),('build();decor();furnish();life1();reset();',prelude+'build();decor();furnish();life1();reset();')]:
  check(code.count(a)==1,'Адаптер исполнения · точка подключения изменилась · '+a)
  code=code.replace(a,b)
 return code.encode()

BUILD_HASH='7e1aad5b587789456b31517d0cd6cad03354a2b17a817bab082d523e0bd14c25'
