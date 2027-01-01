"""Independent, non-executing HTML project reader. Native and Tilemap have separate contracts."""
from core import HOME,HERE,WIN,Path,require,sha,atomic,enc,load,lock,now
import re, json, shutil, uuid, tempfile, subprocess, zipfile, stat, html, base64, mimetypes, threading, secrets, math, posixpath
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote,quote
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import io,web_world
DIR=HERE/'htmlkit'
MAN='devsuite.project.json'
LIMIT=150_000_000
TYPES={'.html','.htm'}
def safe(s):
 require(isinstance(s,str) and 0<len(s)<1024 and not re.search(r'[\\:\x00-\x1f<>?"*|]',s) and all(t not in ('','.','..') and t==t.rstrip(' .') and not re.fullmatch(r'(?i)(nul|prn|con|aux|com\d|lpt\d)(\..*)?',t) for t in s.split('/')),'Недопустимый путь '+str(s)[:160])
 return s
def path(p,k):
 f=p/safe(k)
 require(f.resolve()==f.absolute() and f.resolve().is_relative_to(p.resolve()),'Ссылки за пределами проекта запрещены')
 return f
def collect(p,attachment=None):
 files={};seen=set();size=0
 def add(name,n,read):
  nonlocal size
  k=safe(name);size+=n
  require(k.casefold() not in seen and len(files)<8000 and size<=LIMIT,'Повтор пути или превышен лимит 150 МБ / 8000 файлов')
  seen.add(k.casefold());files[k]=read()
 if attachment is not None:
  require(isinstance(attachment,bytes) and 0<len(attachment)<=LIMIT,'Пустой или слишком большой файл')
  require(safe(str(p))==p.name and '/' not in str(p),'Укажите одно имя файла')
  if p.suffix.lower() in TYPES:
   add(p.name,len(attachment),lambda:attachment)
   return files
  require(p.suffix.lower()=='.zip','Выберите HTML, HTM или ZIP')
 if (attachment is not None or p.is_file()) and p.suffix.lower()=='.zip':
  with zipfile.ZipFile(io.BytesIO(attachment) if attachment is not None else p) as z:
   for a in z.infolist():
    require(not stat.S_ISLNK(a.external_attr>>16) and not a.flag_bits&1,'Ссылки и шифрованные записи в ZIP не поддерживаются')
    if a.is_dir():safe(a.filename.rstrip('/'));continue
    add(a.filename,a.file_size,lambda:z.read(a))
  first={k.split('/')[0] for k in files}
  if len(first)==1 and all('/' in k for k in files):files={k.split('/',1)[1]:b for k,b in files.items()}
 elif p.is_file():
  require(p.suffix.lower() in TYPES,'Укажите HTML или ZIP')
  add(p.name,p.stat().st_size,p.read_bytes)
 else:
  require(p.is_dir(),'Папка не найдена')
  for f in p.rglob('*'):
   require(not f.is_symlink() and f.resolve()==f.absolute(),'Обнаружена символическая ссылка')
   if f.is_file():add(f.relative_to(p).as_posix(),f.stat().st_size,f.read_bytes)
 return dict(sorted(files.items()))
def treehash(files):return {k:sha(b) for k,b in sorted(files.items())}
def put(p,files):
 for name,b in files.items():
  f=path(p,name);f.parent.mkdir(exist_ok=True,parents=True);f.write_bytes(b)
def stage(dest,fn):
 require(dest.parent.is_dir() and not dest.exists(),'Нужна новая папка в существующем каталоге. Замена рабочих файлов запрещена.')
 with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
  d=Path(tmp)/'stage';d.mkdir()
  fn(d)
  require(not dest.exists(),'Папка уже существует')
  d.rename(dest)
def zipfiles(files):
 stream=io.BytesIO()
 with zipfile.ZipFile(stream,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for name,data in files.items():z.writestr(safe(name),data)
 with zipfile.ZipFile(stream) as z:require(not z.testzip() and all(z.read(k)==b for k,b in files.items()),'Ошибка сверки ZIP')
 return stream.getvalue()
class Page(HTMLParser):
 def __init__(self,s):
  super().__init__(convert_charrefs=False)
  self.src=s;self.tag='';self.attr={};self.dom=[];self.refs=[];self.script=[];self.styles=[];self.text=[]
  self.lines=[0]+[m.end()for m in re.finditer('\n',s)]
  self.feed(s);self.close()
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  self.tag=tag;self.attr=a
  self.dom.append(dict(tag=tag,id=a.get('id'),line=self.getpos()[0],events=[k for k in a if k.startswith('on')],cls=a.get('class'),data={k:v for k,v in a.items()if k.startswith('data-')}))
  for k in ['src','href','poster','data-src']:
   if a.get(k):self.refs.append(a[k])
 def handle_endtag(self,tag):self.tag=''
 def handle_data(self,s):
  line,col=self.getpos();pos=self.lines[line-1]+col
  if self.tag=='script':
   if not self.attr.get('src'):self.script.append((pos,s,(self.attr.get('type') or '').lower()))
  elif self.tag=='style':self.styles.append((pos,s))
  elif self.tag not in ('noscript','template','svg','textarea') and s.strip() and len(s)<8000:
   a=pos+len(s)-len(s.lstrip());self.text.append(dict(group='ui',name=s.strip()[:95],line=line,fields={'Текст':dict(value=s.strip(),range=[a,a+len(s.strip())])},context=self.tag,kind='html'))
def classify(s,k):
 if sha(s.encode())=='9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2':return 'Three.js r128'
 if re.search(r'(?i)(\.min\.[mc]?js$|(^|/)(vendor|node_modules|lib)/)',k):return 'Библиотека или сжатый код'
 if len(s)>40000 and (re.search(r'@license|three\.js authors|jquery v|pixijs|phaser v',s[:2400],re.I) or max(map(len,s.splitlines()),default=0)>20000):return 'Сторонний или сжатый код'
 return ''
def rpg(s):
 return all(t in s for t in ('function chestLoot()','const defs=[','function events2()','const ROOMS=','function startLevel2()','new THREE.Scene','const item=(n,s,d=0,a=0,hp=0,o)','function saveK('))
def utf(s):
 # Babel offsets count UTF-16 code units, including astral characters.
 import bisect
 doubles=[i+n for n,i in enumerate(i for i,c in enumerate(s)if ord(c)>65535)]
 return lambda i:i-bisect.bisect_left(doubles,i)
def analyze(files,entry):
 records=[];parts=[];diagnostics=[];dom={};css=[];links=[];tech=set();scripts=[];assets=[];role='web';codefiles=[]
 def dep(k,v):
  if not v or v.startswith('#'):return
  if v.startswith('data:'):assets.append(dict(file=k,kind=v[:55].split(',')[0],bytes=len(v)));return
  ext=v.startswith(('//','http:','https:','blob:','javascript:','mailto:'))
  key=posixpath.normpath(posixpath.join(posixpath.dirname(k),unquote(v.split('#')[0].split('?')[0]))) if not ext else v[:256]
  links.append([k,key,'external' if ext else 'ok' if key in files else 'unresolved'])
 def style(k,s,line):
  for v in re.findall(r'''(?:url\(|@import\s+)['"]?([^'")\s]+)''',s,re.I):dep(k,v)
  css.append(dict(file=k,line=line,selectors=[v.strip()[:140] for v in re.findall(r'([^{}]+)\{',s)][:1000]))
 for k,b in sorted(files.items()):
  ext=Path(k).suffix.lower()
  if ext not in TYPES|{'.css','.js','.mjs','.cjs','.ts','.tsx','.jsx','.json'}:
   assets.append(dict(file=k,kind=mimetypes.guess_type(k)[0] or 'неопределённый',bytes=len(b)));continue
  try:s=b.decode('utf8')
  except UnicodeError:diagnostics.append([k,'Кодировка отличается от UTF-8. Сохранено без правок.']);continue
  spans=[]
  if ext in TYPES:
   page=Page(s);dom[k]=page.dom
   for m in page.text:records.append(dict(m,file=k))
   for pos,val in page.styles:style(k,val,s.count('\n',0,pos)+1)
   for v in page.refs:dep(k,v)
   for pos,code,typ in page.script:
    if typ not in ('','text/javascript','application/javascript','module','application/json','application/ld+json','text/typescript','importmap'):
     diagnostics.append([k,'Неизвестный тип script '+typ]);continue
    spans.append((pos,code,typ))
   if any(x['tag']=='canvas' for x in page.dom):tech.add('Canvas')
  elif ext=='.css':style(k,s,1)
  else:spans=[(0,s,ext)]
  for pos,code,typ in spans:
   line=s.count('\n',0,pos)+1;lib=classify(code,k);game=rpg(code)
   info=dict(file=k,line=line,offset=pos,hash=sha(code.encode()),length=len(code),library=lib)
   scripts.append(info)
   if lib:continue
   if len(code)>3500000:diagnostics.append([k,'Крупный скрипт только для чтения']);continue
   if game:role='grid3d';codefiles.append(k)
   for t,p in [('THREE.','Three.js'),('WebGL','WebGL'),('localStorage','localStorage'),('AudioContext','Web Audio'),('getContext','Canvas'),('PIXI.','PixiJS'),('Phaser.','Phaser')]:
    if t in code:tech.add(p)
   parts.append((info,dict(code=code,game=game,ts=typ in ('.ts','.tsx','text/typescript'),jsx=typ in ('.jsx','.tsx'),json=typ.endswith('json') or typ=='importmap')))
 if role=='grid3d' and len(codefiles)!=1:role='web';diagnostics.append([entry,'Неоднозначная модель 3D'])
 if parts:
  node=str(HERE/'runtime/node.exe') if WIN else shutil.which('node')
  require(node,'Для разбора требуется Node.js')
  proc=subprocess.run([node,'--max-old-space-size=640',str(DIR/'analyze.cjs')],input=json.dumps([v for _,v in parts],ensure_ascii=False).encode(),capture_output=True,timeout=55,creationflags=0x08000000 if WIN else 0,cwd=DIR)
  require(proc.returncode==0,'Не удалось завершить статический разбор. Входные файлы оставлены без изменений.')
  for (info,req),result in zip(parts,json.loads(proc.stdout)):
   k=info['file'];line=info['line']
   if 'error'in result:diagnostics.append([k,str(line)+' · '+result['error']]);continue
   convert=utf(req['code'])
   if result.get('world'):
    for key,pair in result['world']['slices'].items():
     result['world']['slices'][key]=[info['offset']+convert(x) for x in pair]
   for v in result.pop('entities'):
    v.update(file=k,kind='json' if req['json'] else 'js',line=line+v['line']-1)
    for f in v['fields'].values():f['range']=[info['offset']+convert(x) for x in f['range']]
    records.append(v)
   for a in result['functions']:a.update(line=a['line']+line-1,end=a['end']+line-1)
   for v in result['imports']:dep(k,v)
   info['index']=result
 duplicate=set();counts={};entities=[]
 for v in records:
  for name in list(v['fields']):
   f=v['fields'][name];ref=(v['file'],*f['range'])
   if ref in duplicate:del v['fields'][name]
   duplicate.add(ref)
  if not v['fields']:continue
  key=v['file']+'|'+v['group']+'|'+v['context'][:60]
  n=counts.get(key,0);counts[key]=1+n
  v['id']=sha((key+'|'+str(n)).encode())[:24];entities.append(v)
 for f,n,kind in links:
  if kind!='ok':diagnostics.append([f,'Внешняя зависимость · '+n if kind=='external' else 'Нет локального файла · '+n])
 return dict(schemaVersion=1,adapter=role,entry=entry,technologies=sorted(tech),scripts=scripts,entities=entities,ui=dom,styles=css,assets=assets,dependencies=links,diagnostics=diagnostics,codefiles=codefiles)

def isolated(files,profile=False):
 for key in files:
  marker=key.rsplit('/',1)[-1].casefold()
  require(marker not in ('sancr-project.json','suite_sha256sums.txt') and (marker!=MAN or (profile and key==MAN)),'В одном источнике найдены разные проекты. Выберите отдельную игру · '+key)
def outside(p):
 require(not p.is_relative_to(HOME) and not any((d/'sancr-project.json').exists() or (d/MAN).exists() or (d/'SUITE_SHA256SUMS.txt').exists() for d in p.parents),'Папка игры должна быть вне DeveloperSuite и других проектов.')
def original(src,template,title,entry,attachment=None):
 if template in ['empty','2d','iso','3d']:
  return template_files(template,title),'index.html',None
 files=collect(src,attachment);state=None
 isolated(files,True)
 require('sancr-project.json' not in files,'Папка Native открывается штатным способом. Для импорта внешней игры выберите её отдельную папку.')
 if MAN in files:
  m=json.loads(files[MAN]);require(m.get('schemaVersion')==1 and m.get('type')=='html-game','Неизвестный профиль')
  state=json.loads(files['changes.json']);entry=m['entry']
  require(state['project']==m['id'],'Профиль другого проекта')
  files={k[7:]:b for k,b in files.items()if k.startswith('source/')}
  require(treehash(files)==m['files'],'Контрольная сумма проекта в архиве не совпадает')
 possible=[k for k in files if Path(k).suffix.lower()in TYPES]
 if not entry:entry='index.html' if 'index.html' in possible else possible[0] if len(possible)==1 else None
 require(entry in possible,'Укажите точку входа · '+', '.join(possible[:35]))
 return files,entry,state
def template_files(t,name):
 title=html.escape(name);files={}
 if t=='empty':return {'index.html':('<!doctype html><html lang="ru"><meta charset="utf-8"><title>'+title+'</title><body></body></html>').encode()}
 files['index.html']=('<!doctype html><html lang="ru"><meta charset="utf-8"><title>'+title+'</title><link rel="stylesheet" href="style.css"><body><h1>'+title+'</h1><canvas width="800" height="480"></canvas><script src="main.js"></script></body></html>').encode()
 files['style.css']=b'body{background:#152521;color:#ece3cd;text-align:center;font:16px sans-serif}canvas{max-width:100%;image-rendering:pixelated}'
 if t=='3d':
  # Minimal native perspective projection; no copy of an engine.
  script="""const c=document.querySelector('canvas'),g=c.getContext('2d')
const size=100,speed=0.01
let angle=0
function draw(){
 g.clearRect(0,0,800,480)
 const points=Array.from({length:8},(_,i)=>{
 const x=i&1?size:-size,z=i&2?size:-size,y=i&4?size:-size
 const scale=420/(450+z*Math.cos(angle)-x*Math.sin(angle))
 return [400+scale*(x*Math.cos(angle)+z*Math.sin(angle)),240+scale*y]})
 g.strokeStyle='#e3b764'
 for(let i=0;i<8;i++)for(let j of [1,2,4])if(!(i&j)){g.beginPath();g.moveTo(...points[i]);g.lineTo(...points[i|j]);g.stroke()}
 angle+=speed;requestAnimationFrame(draw)
}
draw()"""
 else:
  script="""const c=document.querySelector('canvas'),g=c.getContext('2d')
const size=42,columns=8,rows=8,light='#78ad96',dark='#507a6e'
g.translate(400,45)
"""+('g.scale(1,.7);g.rotate(Math.PI/4)'if t=='iso'else'g.translate(-size*columns/2,0)')+"""
for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){g.fillStyle=(x+y)%2?light:dark;g.fillRect(size*x,size*y,size-1,size-1)}
"""
 files['main.js']=script.encode()
 return files
def session_index(session,files,entry,hashes):
 # Only reuse a server-generated index of the exact bytes in this session.
 cache=getattr(session,'last_html_analysis',None)
 if cache and cache[:2]==(entry,hashes):return cache[2]
 index=analyze(files,entry)
 if session is not None:session.last_html_analysis=(entry,hashes,index)
 return index
def plan(q,session=None,attachment=None):
 template=q.get('template','import');title=q.get('title','').strip()
 require(template in ['empty','2d','iso','3d','import'],'Неизвестный шаблон')
 require(template!='import' or q.get('input','').strip(),'Выберите источник')
 src=Path(q.get('input','') or '.')
 if attachment is None:src=src.resolve()
 else:require(template=='import' and safe(q['input'])==src.name,'Ожидается имя HTML или ZIP без пути')
 require(template=='import' or 0<len(title)<=130,'Укажите название')
 files,entry,existing=original(src,template,title,q.get('entry','').strip(),attachment)
 if not title:
  doc=files[entry].decode('utf8','replace')
  name=re.search(r'<title\b[^>]*>([^<>]+)</title>',doc,re.I)
  title=(html.unescape(name[1])if name else src.stem)[:130]
 hashes=treehash(files)
 model=session_index(session,files,entry,hashes)
 identifier=str(uuid.uuid4())
 manifest=dict(schemaVersion=1,type='html-game',id=identifier,name=title,entry=entry,template=template,files=hashes,
  source={'root':'source','preserveOriginal':True},model='model/index.json',schema='model/profile.schema.json',adapter=model['adapter'],technologies=model['technologies'],
  adapters={'script':'babel@7.28.5','world':'grid3d@1' if model['adapter']=='grid3d' else 'view','texts':'literal@1','assets':'parameter@1','saves':'original','godot':None},
  compatibility={'coverage':'partial','unknown':'preserve','godot':'unsupported','diagnostics':model['diagnostics']})
 if web_world.world(model):
  manifest['adapters']['godot']='grid3d-geometry@1'
  manifest['compatibility']['godot']='geometry-only'
 state=existing or dict(schemaVersion=1,patch={},objects=[],variants=[])
 state['project']=identifier
 checkstate(state,manifest,model)
 return files,manifest,model,state
def summary(m,model,state=None):
 return dict(title=m['name'],entry=m['entry'],files=len(m['files']),entities=len(model['entities']),adapter=m['adapter'],issues=model['diagnostics'][:50],tech=model['technologies'],functions=sum(len(s.get('index',{}).get('functions',[]))for s in model['scripts']),dependencies=len(model['dependencies']),stamp=sha(enc([m['files'],m['entry'],m['name'],m['template'],{k:v for k,v in (state or {}).items() if k!='project'}])))
def create(p,files,m,index,state):
 outside(p)
 isolated(files)
 def save(d):
  put(d/'source',files)
  atomic(d/MAN,enc(m));atomic(d/'model/index.json',enc(index));atomic(d/'changes.json',enc(state))
  atomic(d/'model/profile.schema.json',enc({'type':'object','required':list(m),'properties':{'schemaVersion':{'const':1},'type':{'const':'html-game'},'files':{'type':'object'},'id':{'type':'string'},'adapter':{'enum':['grid3d','web']}}}))
  (d/'README.txt').write_text('Откройте эту папку в SancrKit через «HTML-проекты».\nОригинал · source/'+m['entry']+'\nНе редактируйте source вручную. Изменения хранятся отдельно в changes.json. Для запуска текущей версии выберите «Экспорт игры».\n'+m['name'],encoding='utf8')
  require(treehash(collect(d/'source'))==m['files'],'Не удалось восстановить исходники')
  require(load(d/'changes.json')==state,'Ошибка чтения проекта')
 stage(p,save)
def snapshot(p):
 outside(p)
 require(not (p/'sancr-project.json').exists(),'Паспорт Native не допускает смешивания проектов')
 m=load(path(p,MAN));state=load(path(p,'changes.json'))
 require(m.get('type')=='html-game' and m.get('schemaVersion')==1 and state.get('schemaVersion')==1 and m['id']==state['project'],'Неизвестная схема или чужой файл изменений')
 files=collect(path(p,'source'))
 isolated(files)
 require(treehash(files)==m['files'] and m['entry'] in files,'Изменены исходники. Откройте новую версию отдельно и сравните изменения.')
 return files,m,state,sha(enc([m,state]))
def verify(v,f,key,group):
 t=f['value'];require(type(v)==type(t) or type(t)in(int,float)and type(v)in(int,float),'Неверный тип · '+key)
 if type(v) in (float,int):
  require(math.isfinite(v) and f.get('min',-1e20)<=v<=f.get('max',1e20),'Значение вне диапазона · '+key)
  if group=='geometry' or key in ('Здоровье','Урон','Броня'):require(v==int(v),'Нужно целое число')
 if type(v)==str:
  require(len(v)<=24000 and '\0' not in v and (group in ('values','ui') or v.strip()),'Ошибка текста')
  if group in ('colors','actors') and key in ('Цвет','Кожа','Волосы','Одежда'):require(re.fullmatch(r'#[\da-fA-F]{6}',v),'Цвет в формате #RRGGBB')
  if group not in ('ui',):require(not re.search('[<>]',v) or v==t,'HTML-разметка не допускается')
def checkstate(state,m,index):
 require(set(state)=={'schemaVersion','project','patch','objects','variants'}and state['schemaVersion']==1 and state['project']==m['id'],'Неизвестная схема изменений')
 ids={a['id']:a for a in index['entities']}
 for uid,patch in state['patch'].items():
  if uid in web_world.EXTRA:continue
  require(uid in ids and type(patch)==dict,'Нет однозначной привязки '+uid)
  a=ids[uid]
  for k,v in patch.items():
   require(k in a['fields'],'Поле недоступно · '+k)
   verify(v,a['fields'][k],k,a['group'])
   if a['fields'][k].get('identifier'):
    require(re.fullmatch(r'[A-Za-z_$][A-Za-z0-9_$]*',v) and any(t[0]==v and not t[2] for s in index['scripts'] for t in s.get('index',{}).get('flags',[])),'Выберите существующий флаг игры')
   if k=='Опыт' or a['group']=='quests' and k in ('X','Z'):require(int(v)==v,'Нужно целое число')
  if a['group']=='geometry':
   r={k:patch.get(k,f['value']) for k,f in a['fields'].items()}
   require(r['X1']<=r['X2'] and r['Z1']<=r['Z2'],'Границы области перепутаны')
 if state['objects'] or state['variants']:
  require(index['adapter']=='grid3d','Для проекта нет адаптера размещения')
  import inventory51
  inventory51.validate(state,grid_items(index,state),None)
 web_world.check(index,state)
def grid_items(index,state):
 items={}
 for a in index['entities']:
  if a['group']!='items':continue
  slot=re.search(r" · '(helm|armor|wpn|belt|ring|cloak)' · ",a['context'])
  if not slot or 'chestLoot' in a['context'] or 'reset' in a['context'] or a['context'].split(' · ')[0] not in ('hm','camp','dr','boss'):continue
  v={k:f['value']for k,f in a['fields'].items()};v.update(state['patch'].get(a['id'],{}))
  items[a['id']]=dict(id=a['id'],name=v['Название'],type='equipment',category=slot[1],s=slot[1],d=v.get('Урон',0),a=v.get('Броня',0),h=v.get('Здоровье',0))
 return items
def build(files,m,index,state,verify_output=True):
 checkstate(state,m,index);changes={};out=dict(files)
 for a in index['entities']:
  for k,v in state['patch'].get(a['id'],{}).items():
   f=a['fields'][k]
   if v==f['value']:continue
   text=html.escape(v,quote=False) if a['kind']=='html' else json.dumps(v,ensure_ascii=False,allow_nan=False).replace('<','\\u003c').replace('\u2028','\\u2028').replace('\u2029','\\u2029')
   if f.get('identifier'):text=v
   changes.setdefault(a['file'],[]).append((*f['range'],text))
 for k,ops in changes.items():
  s=files[k].decode('utf8');bound=len(s)
  for start,end,v in sorted(ops,reverse=True):
   require(0<=start<end<=bound,'Конфликт диапазонов')
   s=s[:start]+v+s[end:];bound=start
  if Path(k).suffix.lower()=='.json':json.loads(s)
  out[k]=s.encode()
 if state['objects']:
  import inventory51
  k,=index['codefiles'];out[k]=inventory51.grid(out[k],state,grid_items(index,state))
 web_world.apply(out,index,state)
 if verify_output and out!=files:
  verified=analyze(out,m['entry'])
  require(not any(a not in index['diagnostics'] for a in verified['diagnostics']),'После изменения обнаружена ошибка разбора')
  require(verified['adapter']==index['adapter'],'После изменения потеряна привязка адаптера')
  require([(a['file'],a['hash']) for a in index['scripts'] if a['library']]==[(a['file'],a['hash']) for a in verified['scripts'] if a['library']],'Изменилась встроенная библиотека')
 return out
def public(index,m,state,rev,p):
 return dict(model=index,project=m,state=state,revision=rev,path=str(p),library=grid_items(index,state),backups=sorted([f.name for f in path(p,'backups').glob('*.zip')],reverse=True))
def versions(p,m,state):
 files={MAN:enc(m),'changes.json':enc(state)}
 for k in ['model/index.json','model/profile.schema.json','README.txt']:
  if path(p,k).is_file():files[k]=path(p,k).read_bytes()
 for k,b in collect(path(p,'source')).items():files['source/'+k]=b
 require({k[7:]:sha(v) for k,v in files.items() if k.startswith('source/')}==m['files'],'Изменились файлы проекта')
 return files
def backup(p,m,state):
 data=zipfiles(versions(p,m,state))
 f=path(p,'backups/'+now()+'-'+sha(data)+'.zip')
 atomic(f,data);require(f.read_bytes()==data,'Ошибка резервирования');return f
def newdir(q):
 base=Path(q['parent']).resolve();name=safe(q['folder'].strip())
 require('/' not in name and base.is_dir(),'Выберите существующую родительскую папку и введите имя новой')
 return base/name
def update_source(q,old,idx,session=None,attachment=None):
 files,m,new,st=plan(q,session,attachment)
 require(not st['patch'] and not st['objects'] and not st['variants'],'Повторный импорт нужен для чистого нового исходника')
 before={a['id']:a for a in idx['entities']};after={a['id']:a for a in new['entities']};conflicts=[]
 for k,fields in old['patch'].items():
  if k in web_world.EXTRA:
   require(idx['scripts']==new['scripts'] and idx['assets']==new['assets'],'Проверьте изменённую сетку и рисунки в новой копии')
   st['patch'][k]=fields
   continue
  left,right=before[k],after.get(k)
  if not right or left['name']!=right['name'] or set(left['fields'])!=set(right['fields']):conflicts.append(left['name']);continue
  for key,val in fields.items():
   v=right['fields'][key]['value']
   if v==val:continue
   if v!=left['fields'][key]['value']:conflicts.append(left['name']+' / '+key)
   else:st['patch'].setdefault(k,{})[key]=val
 require(not conflicts,'Конфликт обновления. Старый проект сохранён · '+', '.join(conflicts[:20]))
 st.update(objects=old['objects'],variants=old['variants'])
 if st['objects'] or st['variants']:
  require(grid_items(idx,old)==grid_items(new,st),'Изменились используемые определения предметов')
 build(files,m,new,st)
 return files,m,new,st

def preview(session,files,m,index,mode):
 # Opaque iframe, isolated static-only port. Never route a project script to the desktop origin.
 if not hasattr(session,'screens'):
  session.screens={}
  class Viewer(BaseHTTPRequestHandler):
   def log_message(self,*args):pass
   def do_GET(self):
    try:
     if self.headers.get('Host')!=self.server.host:raise KeyError()
     token,k=unquote(urlsplit(self.path).path[1:]).split('/',1);content=session.screens[token][k]
     typ={'.html':'text/html','.htm':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css'}.get(Path(k).suffix.lower(),mimetypes.guess_type(k)[0] or 'application/octet-stream')
    except Exception:self.send_error(404);return
    self.send_response(200)
    self.send_header('Content-Type',typ+('; charset=utf-8'if typ.startswith('text/')else ''))
    self.send_header('Access-Control-Allow-Origin','null')
    self.send_header('Content-Security-Policy',"sandbox allow-scripts; default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; form-action 'none'; frame-src 'none'; base-uri 'self'; connect-src 'self'")
    self.send_header('Referrer-Policy','no-referrer');self.send_header('Content-Length',str(len(content)))
    self.end_headers();self.wfile.write(content)
  srv=ThreadingHTTPServer(('127.0.0.1',0),Viewer)
  srv.host='127.0.0.1:'+str(srv.server_port);session.viewer=srv
  threading.Thread(target=srv.serve_forever,daemon=True).start()
 doc=m['entry']
 if mode=='scene':
  require(index['adapter']=='grid3d','Нет подходящего адаптера 3D')
  s=files[doc].decode()
  s=re.sub(r'(?i)<script\b',lambda mo:'<script>window.requestAnimationFrame=()=>1</script>'+mo[0],s,count=1)
  pos=s.lower().rfind('</body>');pos=len(s)if pos<0 else pos
  files[doc]=(s[:pos]+'<script>'+(DIR/'camera.js').read_text('utf8')+'</script>'+s[pos:]).encode()
 elif mode=='texts':
  s=files[doc].decode()
  hook=(DIR/'text_hook.js').read_text('utf8')
  files[doc]=(s+'<script>'+hook+'</script>').encode()
 token=secrets.token_urlsafe(24)
 session.screens[token]=files
 while len(session.screens)>3:session.screens.pop(next(iter(session.screens)))
 return 'http://'+session.viewer.host+'/'+token+'/'+quote(doc)
def choose(session,q):
 import kit_worker
 require(q.get('folder') is True,'Для выбора HTML или ZIP обновите окно SancrKit.')
 require(session.pick_lock.acquire(False),'Диалог выбора папки уже открыт')
 try:return kit_worker.pick(True,session.p)
 finally:session.pick_lock.release()
def handle(session,q,attachment=None):
 op=q['op'];app=session.app
 require(app in ('Manager','SancrKit','MapEditor','SancrAssetStudio','SancrText','QuestMaker_ST','HTMLRed','SancrGodot'),'Для этого инструмента нет адаптера HTML')
 default=session.p if session.p and (session.p/MAN).is_file() else None
 if op=='webHome':return dict(app=app,root=str(default or ''))
 if op=='webPick':return choose(session,q)
 if op in ('webPlan','webImport'):
  files,m,model,st=plan(q,session,attachment)
  r=summary(m,model,st)
  if op=='webPlan':return r
  require(q.get('confirm') and q['stamp']==r['stamp'],'Исходный набор изменился, повторите анализ')
  p=newdir(q)
  if attachment is None and q['template']=='import':
   src=Path(q['input']).resolve()
   if src.is_dir():require(not p.is_relative_to(src),'Новая папка должна находиться вне исходной')
  build(files,m,model,st);create(p,files,m,model,st)
  return str(p)
 if op=='webOpen':
  p=Path(q['root']).resolve()
  if p.is_file():p=p.parent
  files,m,state,rev=snapshot(p)
  model=session_index(session,files,m['entry'],m['files']);checkstate(state,m,model)
  require(model['adapter']==m['adapter'],'Другой адаптер. Проведите повторный импорт.')
  if not hasattr(session,'projects'):session.projects={}
  token=secrets.token_urlsafe(20)
  session.projects[token]=(p,m['id'],model,m['files'])
  return dict(public(model,m,state,rev,p),token=token)
 require(q.get('token') in getattr(session,'projects',{}),'Откройте проект заново')
 p,identity,model,orig=session.projects[q['token']]
 with lock(p):
  files,m,state,rev=snapshot(p)
  require(m['id']==identity and m['files']==orig and rev==q.get('revision'),'Конфликт. Другой редактор уже записал изменения. Сохраните патч и перечитайте проект.')
  if op=='webRestore':
   f=path(p,'backups/'+safe(q['file']));require(f.name.endswith(sha(f.read_bytes())+'.zip'),'Повреждённая копия')
   with zipfile.ZipFile(f) as z:
    require(not z.testzip() and json.loads(z.read(MAN))==m,'Снимок другого проекта')
    st=json.loads(z.read('changes.json'));checkstate(st,m,model);return st
  if op in ('webRecheck','webUpdate'):
   a,b,c,d=update_source(q,state,model,session,attachment)
   for k in state['patch'].get('@png',{}):
    require(orig[k]==b['files'].get(k),'Исходный PNG изменился. Проверьте рисунок в отдельной копии · '+k)
   info=summary(b,c,d)
   info['diff']=[k for k in sorted(set(orig)|set(b['files']))if orig.get(k)!=b['files'].get(k)]
   def fx(md,fs):
    return {(r['file'],f['scope'],f['name'],i):sha(b'\n'.join(fs[r['file']].splitlines()[f['line']-1:f['end']])) for r in md['scripts'] for i,f in enumerate(r.get('index',{}).get('functions',[]))}
   old=fx(model,files);new=fx(c,a)
   info['functionsChanged']=sorted(set(k[2] for k in old.keys()|new.keys()if old.get(k)!=new.get(k)))
   if op=='webRecheck':return info
   require(q['confirm'] and info['stamp']==q['stamp'],'Повторите сравнение')
   target=newdir(q);require(not target.is_relative_to(p),'Выберите новую папку вне старого проекта')
   create(target,a,b,c,d);return str(target)
  if op=='webExport':
   out=build(files,m,model,state)
   folder=path(p,'exports/'+now())
   folder.parent.mkdir(exist_ok=True)
   data=zipfiles(out)
   def emit(d):
    put(d/'game',out);atomic(d/'game.zip',data)
    if q.get('bundle'):atomic(d/'project.zip',zipfiles(versions(p,m,state)))
    require(collect(d/'game')==out,'Экспорт не совпадает с проектом')
   stage(folder,emit)
   return dict(entry=str(folder/'game'/m['entry']),zip=str(folder/'game.zip'),project=str(folder/'project.zip')if q.get('bundle') else '',equal=treehash(out)==orig)
  if op=='webFolder':
   from host import open_local
   open_local(path(p,'exports') if path(p,'exports').is_dir() else p);return True
  if op=='webGodot':
   project=web_world.godot(model,m,state,rev)
   dest=path(p,'exports/Godot-'+now())
   dest.parent.mkdir(exist_ok=True,parents=True)
   def save_scene(d):
    put(d,project)
    require(collect(d)==project,'Проверка экспорта Godot')
   stage(dest,save_scene)
   return dict(path=str(dest/'project.godot'))
  if op=='webFind':
   term=q.get('term','').strip().casefold();require(0<len(term)<=240,'Введите до 240 символов')
   rows=[]
   for f,data in build(files,m,model,q['state'],False).items():
    if Path(f).suffix.lower() not in TYPES|{'.css','.js','.json','.ts','.mjs'}:continue
    for i,line in enumerate(data.decode('utf8','replace').splitlines(),1):
     hit=line.casefold().find(term)
     if hit>=0:
      rows.append([f,i,line[max(0,hit-70):hit+120]])
      if len(rows)>=200:return rows
   return rows
  if op=='webArt':
   key=q['key'];require(key in web_world.png_keys(model),'Ресурс не найден')
   require(len(files[key])<12000000,'Для холста нужен PNG меньше 12 МБ')
   return base64.b64encode(files[key]).decode()
  if op=='webView' and q.get('mode')=='portraits':
   checkstate(q['state'],m,model)
   return preview(session,{m['entry']:web_world.portraits(files,model,q['state'])},m,model,'portraits')
  draft=q['state'];out=build(files,m,model,draft,op!='webView')
  if op=='webView':return preview(session,out,m,model,q.get('mode'))
  ticket=sha(enc([rev,draft,treehash(out)]))
  if op=='webCheck':return dict(stamp=ticket,files=[k for k,v in out.items()if orig[k]!=sha(v)])
  require(op=='webSave' and q.get('confirm') and ticket==q.get('stamp'),'Нужны сравнение и подтверждение')
  saved=backup(p,m,state)
  require(snapshot(p)[3]==rev,'Проект изменился во время проверки')
  atomic(p/'changes.json',enc(draft))
  return dict(backup=saved.name,revision=sha(enc([m,draft])))

