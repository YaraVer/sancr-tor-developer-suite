"""Read-only discovery and conservative Stage family patch adapter."""
import os,sys,re,json,hashlib,base64,io,math,datetime,copy,html,zipfile,tempfile,shutil,subprocess,contextlib,uuid
from pathlib import Path
from PIL import Image
from contract import catalog
import mapguard,domains,map_assets
HERE=Path(__file__).resolve().parent
HOME=HERE.parent
DEFAULT=HOME/'Sancr-Tor_Stage_3_4'
LOG=HERE/'logs'
BACK=HERE/'backups'
WIN=os.name=='nt'
def read(f):return f.read_text(encoding='utf-8-sig')
def load(f):return json.loads(read(f))
def enc(obj):return (json.dumps(obj,ensure_ascii=False,indent=2,allow_nan=False)+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def now():return datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
def require(v,msg):
 if not v: raise ValueError(msg)
def atomic(f,b):
 f.parent.mkdir(exist_ok=True,parents=True)
 with tempfile.NamedTemporaryFile(dir=f.parent,delete=False) as h:
  t=Path(h.name)
  try:h.write(b);h.flush();os.fsync(h.fileno())
  except Exception:h.close();t.unlink(missing_ok=True);raise
 try:
  require(t.read_bytes()==b,'Не удалось проверить '+f.name)
  if f.suffix=='.json':load(t)
  os.replace(t,f)
 finally:t.unlink(missing_ok=True)
def under(p,path):
 f=p/path
 require(not Path(path).is_absolute() and f.resolve().is_relative_to(p.resolve()) and '..' not in f.parts and not f.is_symlink(),'Некорректный путь '+str(path))
 return f
def sources(p):
 for d in ['data','assets','src','styles','tools']:
  for f in under(p,d).rglob('*'):
   if f.is_file() and '__pycache__' not in f.parts and f.suffix!='.pyc':yield under(p,f.relative_to(p))
def revision(p):
 h=hashlib.sha256()
 for f in sorted(sources(p),key=lambda f:f.relative_to(p).parts)+[p/'sancr-project.json']:
  if f.is_file():h.update(f.relative_to(p).as_posix().encode()+b'\0'+hashlib.sha256(f.read_bytes()).digest())
 return h.hexdigest()
REG=load(HERE/'schemas/registry.json')
VER=load(HOME/'VERSION.json')
BASE=load(HERE/'schemas/default.json')
BUILTIN=load(HERE/'adapters/stage.json')
def plugins():
 approved=load(HERE/'approved.json') if (HERE/'approved.json').exists() else {}
 for f in (HERE/'adapters').glob('*.json'):
  if f.name=='stage.json':continue
  digest=sha(f.read_bytes())
  try:
   x=load(f)
   require(x['api']==1 and x['model']=='dom34' and x['origin'] and x['version'] and x['id'] and type(x['major'])==int and type(x['minMinor'])==int and x['bridge']==1 and x['schemas']==REG['versions'] and set(x['capabilities'])<=set(REG['capabilities']),'Несовместимый пакет')
   extensions=x.get('preserveSchema',{})
   require(isinstance(extensions,dict) and all(k in ['maps','studio','animation','scenario'] and type(v)==int and v>REG['versions'][k] for k,v in extensions.items()),'Только проверяемые расширения базовой схемы')
   if extensions:require(x.get('unknown')=='preserve' and x.get('fixture') and 'patch' in x.get('operations',[]),'Нужно указать тест расширения, patch и preserve')
   yield {'file':f.name,'hash':digest,'enabled':approved.get(f.name)==digest,'package':x}
  except Exception as e:yield {'file':f.name,'hash':digest,'enabled':False,'error':str(e)}
def major(v):return int(str(v).split('.')[0])
def adapter(m):
 a,b=map(int,m['projectVersion'].split('.')[:2])
 compatible=[x for x in [BUILTIN]+[q['package'] for q in plugins() if q['enabled']] if a==x['major'] and b>=x['minMinor'] and major(m['bridgeApiVersion'])==x['bridge'] and major(m['toolPluginApiVersion'])==x['api']]
 specific=[x for x in compatible if x.get('preserveSchema') and all(m.get('dataSchemaVersion',{}).get(k)==v for k,v in x['preserveSchema'].items())]
 return specific or [x for x in compatible if not x.get('preserveSchema')]
def actions(p):
 out=set()
 for file in ('dialogue','quests'):
  s=read(p/('src/systems/'+file+'.js'))
  out.update(re.findall(r"case\s+['\"]([^'\"]+)",s))
 return sorted(out)
def visual(a,assets):
 if not a or a.startswith('@'):return None
 if a.startswith(('studio/','atlas/','objects/','props/','characters/pixel/')):return a
 if a.startswith('#'):return 'atlas/'+a[1:]+'.png'
 if a=='reagents34':return 'props/dungeon/flasks_3_1.png'
 return ('atlas/room/' if 'atlas/room/'+a+'.png' in assets else 'props/room/')+a+'.png'
def snapshot(f):
 if not f.exists():return {}
 with f.open('rb') as h:b=h.read(2**21)
 tag=b'<template id="sancr-snapshot">'
 if tag not in b:return {}
 return json.loads(base64.b64decode(b.split(tag,1)[1].split(b'</template>',1)[0],validate=True))
def detect(f):
 if f.is_dir():
  if (f/'sancr-project.json').exists():return 'native'
  if (f/'manifest.json').is_file():
   old=load(f/'manifest.json')
   if old.get('version')==1 and any(v.get('kind')=='json' and v.get('id')=='data-dialogues' for v in old.get('parts',[])):
    for v in old['parts']:
     if v.get('file'):under(f,v['file'])
    return 'legacy-folder'
  return 'unknown'
 if snapshot(f):return 'bridge'
 if sha(f.read_bytes())==BASE['baselineSha256']:return 'baseline'
 from html.parser import HTMLParser
 class Probe(HTMLParser):
  found=False
  def handle_starttag(self,k,a):
   if k=='script' and dict(a).get('type')=='application/json' and dict(a).get('id')=='data-dialogues':self.found=True
 pr=Probe();pr.feed(read(f))
 return 'legacy-html' if pr.found else 'unknown'
TOOLS={'maps':'HTMLRed / MapEditor','animation':'SancrAssetStudio','assets':'SancrAssetStudio','studio':'SancrAssetStudio','anchors':'SancrAssetStudio','build':'SancrKit','godot':'SancrGodot'}
def inspect(p):
 scenery={};issues=[];data={};assets={};blocked=set();m={};candidates=[];reg=[];rev='';legacy=False
 def issue(domain,code,path,found,want,fix,level='Ошибка'):
  if code=='MAP-VERSION' and str(path).count('/')==3:level='Только чтение карты'
  if level in ('Ошибка','Блокирующая'):blocked.add(domain)
  issues.append(dict(code='ST-'+code,level=level,domain=domain,tool=TOOLS.get(domain,'Все' if domain=='project' else 'SancrText'),file=path,found=str(found)[:300],expected=want,impact=('Запись заблокирована для '+domain+' из-за риска потери данных' if domain in blocked else 'Проверить перед выпуском'),safe='Диагностика, сравнение и экспорт отчёта',action=fix,automatic=False,confidence='не определена' if level=='Не проверено' else 'подтверждено',evidence=path+' · '+str(found)[:120]))
 try:
  require(p.is_dir(),'Каталог отсутствует')
  rev=revision(p);f=under(p,'sancr-project.json')
  if not f.exists():
   legacy=(p/'index.html').is_file() and sha((p/'index.html').read_bytes())==BASE['baselineSha256'] and (p/'src/modules.txt').exists()
   issue('project','REG34' if legacy else 'NO-MANIFEST',f.name,'Эталонный HTML 3.4' if legacy else 'Нет паспорта', 'Паспорт и API 1','Открыть план подключения 3.4' if legacy else 'Укажите корень исходников. Для legacy HTML используйте отдельный импорт.','Блокирующая')
  else:
   m=load(f);require(isinstance(m,dict),'Ожидается объект')
   require(m['projectId']==BASE['projectId'] and m['paths']==BASE['paths'] and m['buildType']=='offline-dom' and type(m['revision'])==int and isinstance(m['dataSchemaVersion'],dict) and isinstance(m['capabilities'],list) and all(type(k)==str for k in m['capabilities']),'Нет ID, ревизии или расходятся каталоги, тип сборки, схемы либо функции')
   candidates=adapter(m)
   if len(candidates)!=1:issue('project','ADAPTER','sancr-project.json#/projectVersion',[m.get('projectVersion'),m.get('bridgeApiVersion'),len(candidates)],'Один адаптер. В комплекте 3.4+ в ветке 3, Bridge и Plugin API 1','Проверьте реестр. При нуле совпадений нужен проверенный адаптер, при нескольких отключите лишний.','Блокирующая')
 except Exception as e:
  if not isinstance(m,dict):m={}
  issue('project','MANIFEST','sancr-project.json',e,'Корректный паспорт sancr-tor-web','Сравните паспорт с резервной копией и проверьте путь.','Блокирующая')
 if len(candidates)==1:
  ad=candidates[0]
  for k,v in REG['versions'].items():
   got=m['dataSchemaVersion'].get(k)
   if got!=v and k in ad.get('preserveSchema',{}) and got==ad['preserveSchema'][k]:
    issue(k,'EXTENSION','sancr-project.json#/dataSchemaVersion/'+k,got,'Проверенное расширение v'+str(v),'Адаптер '+ad['id']+' изменяет только поля базовой модели.','Информация')
   elif type(got)!=int or got!=v:issue(k,'SCHEMA','sancr-project.json#/dataSchemaVersion/'+k,got,'Схема '+k+' v'+str(v),'Нужна поддержка схемы '+str(got)+' для '+k+'. Остальные совместимые разделы доступны.')
  for k in m['dataSchemaVersion'].keys()-REG['versions'].keys():issue(k,'EXTRA','sancr-project.json#/dataSchemaVersion/'+k,'дополнительный домен','не описан','Оставьте его без изменений.','Информация')
  for cap,k in zip(REG['capabilities'],['scenario','maps','animation','studio','assets','godot','build','tilemap']):
   if cap not in m['capabilities'] or cap not in ad['capabilities']:issue(k,'FEATURE','sancr-project.json#/capabilities','Нет '+cap,cap,'Согласуйте поддержку с автором адаптера.')
  for k in set(REG['versions'])-{'assets','animation','saves'}:
   try:data[k]=load(under(p,'data/'+k+'.json'))
   except Exception as e:issue(k,'JSON','data/'+k+'.json',e,'Читаемый JSON v1','Сравните файл с копией до последней операции.')
  for f in under(p,'assets').rglob('*'):
   if f.suffix.lower() in ('.png','.webp','.gif'):
    a=f.relative_to(p/'assets').as_posix()
    try:
     with Image.open(f) as im:
      assets[a]=dict(w=im.width,h=im.height,alpha='A' in im.getbands() or 'transparency' in im.info,hash=sha(f.read_bytes()))
      im.verify()
    except Exception as e:issue('assets','IMAGE','assets/'+a,e,'Читаемая картинка','Восстановите ресурс из исходного архива.')
  def check(k,test):
   if k in blocked:return
   try:test(data[k])
   except Exception as e:issue(k,'SHAPE','data/'+k+'.json',str(e),'Структура '+k+' v1','Сверьте поле с исходной схемой. При смене структуры нужен адаптер.')
  def maps(ms):
   for i,t in ms.items():
    path='data/maps.json#/'+i
    require(t['id']==i and all(type(t[x])==int and 0<t[x]<=512 for x in ('w','h')) and len(t['spawn'])==3 and isinstance(t['walls'],list) and isinstance(t['objects'],list),path+' w, h, spawn, walls, objects')
    require(0<=t['spawn'][0]<t['w'] and 0<=t['spawn'][1]<t['h'] and t['spawn'][2] in range(4),path+'/spawn')
    for group in ['objects','walls']:
     ids=set()
     for j,o in enumerate(t[group]):
      at=path+'/'+group+'/'+str(j);a=o.get('asset','')
      if o.get('id'):require(o['id'] not in ids,at+'/id');ids.add(o['id'])
      for key in (['x','y'] if group=='objects' else ['n']):
       require(type(o.get(key)) in (float,int),at+'/'+key+' требуется число')
      if group=='objects':
       for x,y in o.get('cells',[]):require(0<=x<t['w'] and 0<=y<t['h'],at+'/cells')
      if a and ((a.startswith('@') and a[1:] not in data.get('characters',{})) or (not a.startswith('@') and visual(a,assets) not in assets)):
       issue('maps','ASSET',at+'/asset',a,'Ресурс или персонаж','Проверьте ID и восстановите файл соответствующего спрайта.')
    for key,r in data.get('transitions',{}).get(i,{}).items():
     require(not r.get('map') or r['map'] in ms,i+'/'+key+' → '+str(r.get('map')))
  if 'maps' in data:
   try:mapguard.precise(under(p,'data/maps.json').read_bytes())
   except Exception as e:
    reason=str(e);issue('maps','MAP-PARSE',reason[reason.index('data/maps.json#'):] if 'data/maps.json#' in reason else 'data/maps.json#',reason,'Однозначные поля и конечные числа','Уточните повторяющееся поле или диапазон числа в исходной версии. Перезапись может уничтожить одно из значений.')
    data.pop('maps')
   else:mapguard.audit(data['maps'],issue)
  check('maps',maps)
  if 'maps' in data and 'characters' in data and not {'maps','characters','studio'}&blocked:
   try:scenery=map_assets.index(data,assets,issue)
   except (ValueError,TypeError,KeyError,AttributeError) as e:
    issue('maps','SPRITE-INDEX','data/characters.json + data/maps.json',str(e),'Ссылки на статичные ресурсы Stage 3.4','MapEditor · проверьте структуру персонажей, инвентаря и боевых позиций.')

  try:reg=actions(p)
  except Exception as e:issue('scenario','ACTIONS','src/systems/dialogue.js',e,'Реестр perform','Проверьте modules.txt и исходники.')
  def narrative(s):
   for k,n in s.items():
    for j,l in enumerate(n['lines']):
     require(isinstance(l['text'],str),k+'/lines/'+str(j))
     if l.get('speaker') not in {'narrator',*data.get('characters',{})}:issue('scenario','SPEAKER','data/scenario.json#/'+k+'/lines/'+str(j)+'/speaker',l.get('speaker'),'ID героя или narrator','Проверьте реестр персонажей и привязку сцены.')
    for j,opt in enumerate(n['options']):
     cond=opt.get('condition')
     if cond and cond not in {'katarina_joined','alone','kegs_swapped','ready','pyro','bronn','market_info','heardDelain','ancestor_reputation_high','heardAncestors','afterBeer','heardDeath'}:issue('scenario','CONDITION','data/scenario.json#/'+k+'/options/'+str(j)+'/condition',cond,'Условие из reason()','Согласуйте с src/systems/dialogue.js до открытия ветки.')
    for j,o in enumerate(n['options']):
     to=o['to']
     if to=='!ancestor_memory' and o.get('condition')=='ancestor_reputation_high' and to[1:] not in reg:
      issue('scenario','LOCKED','data/scenario.json#/'+k+'/options/'+str(j)+'/to',to+' без обработчика, условие закрыто','Ветка закрыта, пока нет обработчика','Сохраните условие. До открытия реализуйте действие и проверьте tests/graph.js.','Предупреждение');continue
     require(type(o['label'])==str and o['id'] and (to in s or to.startswith('!') and to[1:] in reg),k+'/options/'+str(j)+'/to → '+to)
  check('scenario',narrative)
  for k in ['characters','dialogues','quests','anchors','studio','interactions','intro','episodes','items','battles']:
   check(k,lambda x:require(type(x)==dict,'тип '+str(type(x))))
  for k,field in [('items','items'),('episodes','episodes'),('intro','opening')]:
   check(k,lambda x:require(type(x[field])==list,'/'+field))
  for k in ['characters','anchors','items','studio']:
   def extra(x):
    if k=='characters':
     for i,v in x.items():require(isinstance(v['name'],str) and (not v.get('sprite') or v['sprite'].removeprefix('assets/') in assets),i+'/sprite, name')
    if k=='items':
     ids=[v['id'] for v in x['items']]
     require(len(set(ids))==len(ids),'повторяющийся id')
     for i,v in enumerate(x['items']):require(v['image'].removeprefix('assets/') in assets,'items/'+str(i)+'/image')
    if k=='anchors':
     for i,v in x.items():
      require(len(v['directions'])==4 and all(len(z['frames'])==5 for z in v['directions']),i+'/directions')
      for pose,wh in [('idle',(80,448)),('walk',(320,448))]:
       a='characters/pixel/'+i+'_'+pose+'.png';b=assets[a];require((b['w'],b['h'])==wh,a)
    if k=='studio':validate_studio(x,data,assets)
   check(k,extra)
  if (p/'data/stock51.json').is_file():
   try:
    import inventory51
    data['stock51']=inventory51.native(p,data['items'],data['maps'],assets)
   except Exception as e:
    issue('maps','ST-STOCK','data/stock51.json',str(e),'Схема 1','Проверьте варианты и ссылки на карты.')
    blocked.update(('items','godot','project'))
  try:
   s=snapshot(p/'index.html')
   require('tools-bridge.js' in read(p/'src/modules.txt') and 'SancrToolsBridge' in read(p/'src/tools-bridge.js') and s['info']['bridgeApiVersion']==m['bridgeApiVersion'],'Нет ожидаемого контракта HTML')
   if rev!=s['info']['sourceHash']:issue('preview','STALE','index.html',s['info']['sourceHash'],rev,'Пересоберите HTML перед предпросмотром.')
  except Exception as e:issue('preview','BRIDGE','index.html',e,'Bridge и индекс данных версии 1','Соберите игру проверенным сборщиком.')
  if (p/'data/episode-files').exists():
   try:
    import episode_tree as tree
    fs=tree.sources(p);tree.check_cache(p,fs)
    model=tree.project(p,fs,data)
    require(all(model[k]==data[k] for k in tree.OUT),'Авторские данные изменены. Пересоберите tools/build.py')
   except Exception as e:issue('project','EPISODES','data/episode-files',e,'Согласованный реестр и производные данные','Восстановите файл или пересоберите проверенную версию.')
  if not (p/'tools/build.py').is_file():issue('build','BUILDER','tools/build.py','Отсутствует','Сборщик Stage','Верните исходный сборщик.')
 else:ad={}
 if 'build' in blocked:blocked.add('project')
 if 'animation' in blocked or 'anchors' in blocked or 'assets' in blocked:blocked.add('studio')
 if 'transitions' in blocked:blocked.add('maps')
 if 'characters' in blocked:blocked.update(['studio','scenario'])
 if 'maps' in blocked:blocked.add('godot')
 if 'dialogues' in blocked:blocked.add('scenario')
 writable=[k for k in REG['text']+['studio'] if k in data and k not in blocked and 'project' not in blocked]
 status=('Требуется миграция' if legacy else 'Повреждён/неполон manifest' if any(i['code'] in ('ST-MANIFEST','ST-NO-MANIFEST') for i in issues) else 'Требуется адаптер' if len(candidates)!=1 else 'Доступен только просмотр' if not writable else 'Совместим частично' if blocked else 'Совместим')
 report=dict(date=now(),status=status,manifest=m,versions=VER,revision=rev,adapter=ad,issues=issues,writable=writable,blocked=sorted(blocked),actions=reg,
  operations={'Чтение':bool(data),'Запись':bool(writable),'Сборка':'project' not in blocked,'Preview':not {'project','preview'}&blocked,'Godot':not {'project','godot'}&blocked,'Регистрация':legacy},next=list(dict.fromkeys(q['action'] for q in issues))[:3] or ['Проверьте изменения в игре перед выпуском.'],untested=['Полный сюжетный паритет','Ручная проверка всех сочетаний экипировки','Windows на целевом компьютере'])
 report['scenery']=scenery
 report['features']={k:bool(ad and k in ad['capabilities'] and k in m.get('capabilities',[]) and not {'project',dom}&blocked) for k,dom in zip(REG['capabilities'],['scenario','maps','animation','studio','assets','godot','build','tilemap'])}
 report['coverage']={'graphics':len(assets),'domainsRead':len(data),'syntaxOnly':[k for k in data if k not in REG['text']+['studio','anchors']],'nativeChecks':['ID объектов и переходы','спрайты и опоры','ссылки на предметы','options.to и speaker','известные condition','hash исходников и Bridge']}
 return report,data,assets
def protect_studio(old,new):
 fields={'profiles':set('hero slot pose dir frame asset x y width px py angle z opacity flip'.split()),'clips':{'asset','frames','mode'}}
 frame_keys=set('dir x y w h px py dx dy ms'.split())
 for group,known in fields.items():
  for key,prior in old[group].items():
   value=new[group].get(key,{})
   ptr='data/studio.json#/'+group+'/'+key
   mapguard.protect(prior,value,known,ptr)
   if group!='clips':continue
   # Opaque frame metadata must never migrate to another cell by array index.
   for j,f in enumerate(prior['frames']):
    if set(f)<=frame_keys:continue
    rows=value.get('frames',[])
    require(j<len(rows) and all(f[k]==rows[j].get(k) for k in ['x','y','w','h','dir']),'ST-STUDIO-OPAQUE · '+ptr+'/frames/'+str(j)+' · неизвестный маркер требует адаптера')
    mapguard.protect(f,rows[j],frame_keys,ptr+'/frames/'+str(j))
def validate_studio(x,d,assets):
 require(x['version']==1 and all(type(x[k])==dict for k in ['images','profiles','clips']),'studio v1')
 def num(v,lo=-8192,hi=8192):return type(v) in (int,float) and lo<=v<=hi
 for a,b in x['images'].items():require(a in assets and b in assets and (assets[a]['w'],assets[a]['h'])==(assets[b]['w'],assets[b]['h']),a+' размер')
 for key,v in x['profiles'].items():
  require(0<=v['px']<=1 and 0<=v['py']<=1,key+' pivot от 0 до 1')
  require(v['slot'] in ['head','neck','right','left','ring1','ring2','belt','chest'] and v['hero'] in d['anchors'] and v['asset'] in assets and v['slot'] in d['anchors'][v['hero']]['directions'][0]['frames'][0] and v['pose'] in ['idle','walk','attack','guard','*'] and v['dir'] in range(-1,4) and v['frame'] in range(-1,5),key+' привязка')
  require(all(num(v[k]) for k in ['x','y','width','angle','px','py','z','opacity']) and 0<v['width']<=800 and 0<=v['opacity']<=1 and type(v['flip'])==bool,key+' параметры')
 for k,v in x['clips'].items():
  a=assets[v['asset']]
  require(v['frames'] and v['mode'] in ['loop','once','ping'] and len(v['frames'])<=2048,k+' кадры')
  for f in v['frames']:
   require(all(num(f[h]) for h in ['x','y','w','h','ms','dx','dy','px','py','dir']) and f['ms']>=10 and 0<f['w']<=a['w']-f['x'] and 0<f['h']<=a['h']-f['y'] and f['dir'] in range(16) and min(f['x'],f['y'])>=0,k+' выход кадра за границы')
def run(p,args,timeout=200):
 env=dict(os.environ,PYTHONDONTWRITEBYTECODE='1',PYTHONUTF8='1',PYTHONIOENCODING='utf-8')
 if WIN:env['PATH']=str(HERE/'runtime')+os.pathsep+env.get('PATH','')
 cmd=[str(a) for a in args]
 if cmd[0]=='python':cmd[0:1]=[str(HERE/'runtime/python.exe') if WIN else sys.executable,'-X','utf8','-B']
 if cmd[0]=='node' and WIN:cmd[0]=str(HERE/'runtime/node.exe')
 res=subprocess.run(cmd,cwd=p,capture_output=True,encoding='utf8',errors='replace',timeout=timeout,env=env,creationflags=0x08000000 if WIN else 0)
 t=res.stdout+res.stderr
 require(not res.returncode,' '.join(map(str,args))+'\n'+t[-3500:])
 return t
def backup(p):
 z=BACK/(now()+'.zip');z.parent.mkdir(parents=True,exist_ok=True)
 require(not z.is_relative_to(p),'Папка набора не может быть корнем проекта')
 with zipfile.ZipFile(z,'x',zipfile.ZIP_DEFLATED,compresslevel=1) as w:
  for f in sorted(p.rglob('*')):
   if f.is_file() and not {'__pycache__','.git','node_modules','.godot'}.intersection(f.parts):
    w.write(under(p,f.relative_to(p)),f.relative_to(p),compress_type=zipfile.ZIP_STORED if f.suffix in ['.png','.ogg','.webp','.mp3','.zip'] else zipfile.ZIP_DEFLATED)
 with zipfile.ZipFile(z) as w:require(not w.testzip() and 'index.html' in w.namelist(),'Повреждён архив')
 atomic(z.with_suffix('.sha256'),sha(z.read_bytes()).encode())
 return z
def restore(z,dest):
 z=under(BACK,z)
 require(not dest.exists() and sha(z.read_bytes())==read(z.with_suffix('.sha256')),'Хеш копии не совпал или каталог занят')
 with zipfile.ZipFile(z) as a:
  for k in a.namelist():under(dest,k)
  a.extractall(dest)
 return dest
def write_many(p,files):
 saved={}
 try:
  for k,b in files.items():
   f=under(p,k)
   if f.exists() and f.read_bytes()==b:continue
   saved[f]=f.read_bytes() if f.exists() else None
   if b is None:f.unlink(missing_ok=True)
   else:atomic(f,b)
 except Exception:
  for f,b in reversed(saved.items()):
   if b is None:f.unlink(missing_ok=True)
   else:atomic(f,b)
  raise
@contextlib.contextmanager
def lock(p):
 name=HERE/('busy-'+sha(os.path.normcase(str(p.resolve())).encode())[:16]+'.lock')
 try:name.mkdir()
 except FileExistsError:raise ValueError('Другая операция записи. Дождитесь завершения и проверьте ревизию.')
 try:yield
 finally:name.rmdir()
def locate(d,key):
 keys=key.split('/')[1:];v=d
 for k in keys[:-1]:v=v[int(k) if type(v)==list else k]
 return v,int(keys[-1]) if type(v)==list else keys[-1]
def validate_map(old,new,assets):
 require(new,'Нужна хотя бы одна карта')
 for key,m in new.items():
  prev=old.get(key,{'objects':[],'walls':[],'id':key})
  require(key==m['id'] and (key in old or domains.ident(key)),'ID локации')
  if not mapguard.same(prev,m):
   require(all(type(m[k]) is int and 1<=m[k]<=512 for k in ('w','h')) and len(m['spawn'])==3 and 0<=m['spawn'][0]<m['w'] and 0<=m['spawn'][1]<m['h'] and m['spawn'][2] in range(4),key+'/spawn · координаты за границей')
  meta=m.get('editorMeta',{}) if mapguard.owned(m.get('editorMeta')) else {}
  prior=prev.get('editorMeta',{}) if mapguard.owned(prev.get('editorMeta')) else {}
  if m==prev:continue
  def allowed(a,b,fields):
   for k in a.keys()|b.keys():
    require(k in fields or k in a and k in b and a[k]==b[k],key+' недоступное поле '+k)
  allowed(prev,m,mapguard.TOP|{'editorMeta'})
  require(m['style'] in [v['style'] for v in old.values()] and type(m['tile'])==int and type(m['title'])==str and len(m['spawn'])==3 and all(type(x)==int for x in m['spawn']),'Карта '+key)
  for group in ('walls','objects'):
   previous=prev[group];rows=m[group]
   require(all(not v.get('id') or v['id'] in prior.get('authored',[]) or any(x.get('id')==v['id'] for x in rows) for v in previous),'Нельзя удалить связанный ID. Сначала перенесите переход.')
   fields={'height','asset','x','y','z','solid','width','n','side','flip','depthOffset','dir','cells','label','angle','pivotX','pivotY'}
   for j,o in enumerate(rows):
    if o in previous:continue
    if o.get('id'):
     v=next((x for x in previous if x.get('id')==o['id']),None)
     if v is not None:allowed(v,o,fields)
     else:require(domains.ident(o['id']) and o['id'] in meta.get('authored',[]),'Новый ID не подтверждён')
    else:
     require(any(all(k in fields or k in v and k in o and v[k]==o[k] for k in v.keys()|o.keys()) for v in previous if not v.get('id')) or set(o)<=fields|{'id'},'Неизвестные поля')
    for k in ['x','y','z','width','height','n','angle','depthOffset','dir','pivotX','pivotY']:
     if k in o:require(type(o[k]) in (int,float) and abs(o[k])<8192,k)
    require(o.get('side','l') in ['l','r'] and o.get('dir',0) in range(4) and 0<=o.get('width',0)<=2048 and type(o.get('label',''))==str and type(o.get('solid',True))==bool and type(o.get('flip',False))==bool,'Параметры объекта')
    if group=='objects':require(-.5<=o['x']<m['w'] and -.5<=o['y']<m['h'],'Объект за границей')
    if group=='walls':require(0<=o['n']<(m['w'] if o['side']=='r' else m['h']),'За пределами стены')
    require(re.fullmatch(r'[\w#@./-]*',o['asset']) and '..' not in o['asset'],'Ресурс')
def apply(p,q,app=None):
 if app:domains.scope(app,q)
 with lock(p):
  r,d,assets=inspect(p);rev=r['revision']
  require(q.get('revision')==rev,'Конфликт ревизии. Экспортируйте патч и сравните со свежим проектом.')
  require(q.get('confirm')==True and r['operations']['Сборка'],'Требуется подтверждение или исправление диагностики.')
  allowed=r['writable'];catalogue=catalog(d)
  files={};changed=set()
  for key,v in q.get('text',{}).items():
   k=key.split('/')[1];require(k in allowed and key in catalogue and isinstance(v,str) and v.strip() and len(v)<=30000,'Нет разрешения или неверный текст '+key)
   if v==catalogue[key]:continue
   if k=='maps':
    require('maps' not in q and re.fullmatch(r'/maps/[^/]+/(title|(?:objects|walls)/[0-9]+/label)',key),'ST-MAP-OPAQUE · '+key+' · правка поля за пределами текстовой схемы Native запрещена')
   a,b=locate(d,key);a[b]=v;changed.add(k)
  for name,val in q.get('images',{}).items():
   require('assets' not in r['blocked'] and 'studio' in allowed,'Запись графики отключена')
   b=base64.b64decode(val.split(',')[-1],validate=True)
   require(name=='studio/'+sha(b)+'.png' and len(b)<=20_000_000,'Имя или размер PNG')
   with Image.open(io.BytesIO(b)) as im:
    require(im.format=='PNG' and im.width*im.height<=16777216,'Требуется PNG до 16 Мп');im.verify()
   files['assets/'+name]=b
   assets[name]={}
  if 'items' in q:
   require('items' in allowed and 'maps' in allowed,'Запись предметов недоступна')
   domains.item_patch(p,d['items'],q['items'],assets,files);changed.add('items')
  if 'captions' in q:
   for key in q['captions']:
    k=key.split('/')[1];require(k in allowed,'Реплика только для чтения');changed.add(k)
   domains.captions(d,q['captions'])
  if 'maps' in q:
   require('maps' in allowed,'Запись карт недоступна')
   if app=='HTMLRed':domains.geo(d['maps'],q['maps'])
   prior_maps=d['maps']
   safe=mapguard.merge(prior_maps,q['maps'])
   if app=='MapEditor':domains.added_passages(d,safe)
   for mid,row in safe.items():
    if not mapguard.same(row,d['maps'].get(mid)):domains.metadata(row,d['maps'].get(mid,{}),assets,{v['id'] for v in d['items']['items']})
   for mid in d['maps'].keys()-safe.keys():
    for k,item in d.items():
     if k!='maps':require('"'+mid+'"' not in json.dumps(item),'Карта используется в '+k)
   validate_map(d['maps'],safe,assets)
   d['maps']=safe;changed.add('maps')
  if q.get('routes') or q.get('parents'):
   import episode_tree as tree
   require('maps' in allowed and tree.enabled(p) and app=='MapEditor','Нужен адаптер дерева MapEditor')
   if q.get('parents'):
    require(all(type(v)==dict for v in q['parents'].values()) or 'maps' in changed,'Родитель только для новой карты')
   if q.get('routes'):
    domains.doors(d,q['routes'])
    changed.add('transitions')
  if 'studio' in q:
   require('studio' in allowed,'Студия в режиме просмотра')
   x=q['studio']
   for k in set(x)|set(d['studio']):
    if k not in ['images','profiles','clips']:require(x[k]==d['studio'][k],'Неизвестное поле '+k)
   protect_studio(d['studio'],x)
   d['studio']=x;changed.add('studio')
  for op in q.get('lines',[]):
   require('scenario' in allowed,'Нет доступа к репликам')
   rows=d['scenario'][op['scene']]['lines'];i=op['i'];require(0<=i<len(rows),'Строка')
   if op['type']=='delete':require(len(rows)>1,'Последняя реплика');rows.pop(i)
   elif op['type']=='move':
    dest=op['dest'];require(0<=dest<len(rows),'Позиция');rows.insert(dest,rows.pop(i))
   elif op['type']=='duplicate':rows.insert(i+1,copy.deepcopy(rows[i]))
   elif op['type']=='add':
    require(op['speaker'] in [*d['characters'],'narrator'] and op['text'].strip(),'Говорящий или текст')
    rows.insert(i+1,{'speaker':op['speaker'],'text':op['text']})
   else:raise ValueError('Операция')
   changed.add('scenario')
  if 'stock51' in q:
   require(app=='MapEditor' and {'maps','items'}<=set(allowed),'Запись библиотеки недоступна')
   import inventory51
   inventory51.write_native(p,q['stock51'],d,assets,files)
  if 'stock51' in d and 'stock51' not in q and changed&{'maps','items'}:
   import inventory51
   inventory51.native(p,d['items'],d['maps'],assets)
  for k in changed:
   fn='data/'+k+'.json'
   if d[k]!=load(p/fn):files[fn]=mapguard.encode_native((p/fn).read_bytes(),d[k],sources=q.get('nativeSources')) if k=='maps' else enc(d[k])
  import episode_tree as tree
  if tree.enabled(p) and (changed.intersection(set(tree.OUT)|{'quests'}) or q.get('parents')):
   derived=tree.sync(p,d,changed,q.get('parents'))
   for path,content in derived.items():
    if path.endswith('/map.json') and content and 'maps' in changed:
     mid=json.loads(content)['id']
     # A tree move can change just the path. Keep the exact source bytes from sync.
     if not q.get('parents') or not mapguard.same(prior_maps.get(mid),d['maps'][mid]):
      content=mapguard.encode_native((p/'data/maps.json').read_bytes(),d['maps'],mid,sources=q.get('nativeSources'))
    if path not in files:files[path]=content
  if 'maps' in changed:
   map_snapshot(p,q.get('mapId'),d['maps'])
  if not files and not q.get('build'):return {'revision':rev,'message':'Без изменений'}
  if files:
   m=r['manifest'];m['revision']+=1;files['sancr-project.json']=enc(m)
  with tempfile.TemporaryDirectory() as folder:
   t=Path(folder)
   for src in sources(p):
    dst=t/src.relative_to(p);dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(src,dst)
   shutil.copyfile(p/'sancr-project.json',t/'sancr-project.json')
   write_many(t,files)
   run(t,['python','tools/build.py'])
   rr,dd,_=inspect(t)
   require(not set(rr['blocked'])-set(r['blocked']) and rr['operations']['Preview'],'Сборка отклонена '+str([(i['file'],i['found']) for i in rr['issues']]))
   if (p/'tests/launch.cjs').exists():
    shutil.copytree(p/'tests',t/'tests')
    run(t,['node','tests/launch.cjs','tests/geometry.js'])
   files['index.html']=(t/'index.html').read_bytes()
   if not any(not (p/f).exists() or (p/f).read_bytes()!=b for f,b in files.items()):return {'revision':rev,'message':'Сборка идентична · '+sha(files['index.html'])}
   z=backup(p);require(revision(p)==rev,'Конфликт перед заменой')
   write_many(p,files)
   return {'revision':revision(p),'backup':z.name,'message':'Собрано · '+sha(files['index.html'])+' · копия '+z.name}
def map_folder(p):
 return BACK/'maps'/sha(os.path.normcase(str(p.resolve())).encode())[:16]
def map_snapshot(p,mid,maps):
 raw=under(p,'data/maps.json').read_bytes()
 old=json.loads(raw)
 require(mapguard.same(old,json.loads(enc(old))),'Повторное чтение JSON даёт другие данные')
 if mid:require(mid in old or mid in maps,'Карта отсутствует')
 name=now()+'-'+sha(raw)+'.json';f=map_folder(p)/name
 atomic(f,raw)
 require(mapguard.same(old,load(f)) and sha(f.read_bytes())==sha(raw),'Снимок не прошёл сверку')
 return f
