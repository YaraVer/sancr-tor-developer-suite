"""Per-installation selection. No shared editor state and no writes to either game."""
import os,time,json
from core import HOME,DEFAULT,Path,load,atomic,enc,sha,lock,require
import project_picker

SETTINGS=HOME/'Manager'
def config():
 try:return load(SETTINGS/'config.json')
 except FileNotFoundError:return {}
def remember(k,v):
 with lock(SETTINGS/'config.json'):
  cfg=config();cfg[k]=v;atomic(SETTINGS/'config.json',enc(cfg))

def current():
 try:
  data=(SETTINGS/'active-html.json').read_bytes()
 except FileNotFoundError:data=None
 if data is not None:
  try:
   web=json.loads(data)
   require(isinstance(web,dict) and web.get('id') and Path(web['root']).is_absolute(),'Паспорт')
   return dict(kind='html',key=sha(enc(web)),id=web['id'],root=web['root'],name=web['name'])
  except (ValueError,TypeError,KeyError):
   # Do not silently open the Native game if the selection itself is damaged.
   return dict(kind='html',key=sha(data),root='',name='Повреждена запись выбора проекта',id=None)
 root=config().get('project',DEFAULT.name)
 return dict(kind='native',key=sha(enc(['native',root])),root=root,name='Native · '+Path(root).name if root else 'Проект отключён')

def activate(result,expected):
 # Called only after snapshot, schema, state, adapter and content checks.
 p=Path(result['path']);m=result['project']
 info=dict(root=str(p),id=m['id'],name=m['name'],revision=result['revision'])
 with lock(SETTINGS/'active-html.json'):
  old=current()
  if old['key']!=sha(enc(info)):
   require(old['key']==expected,'В другом окне выбран новый проект. Обновите это окно.')
   atomic(SETTINGS/'active-html.json',enc(info))
  return current()

def native(expected,path=None):
 with lock(SETTINGS/'active-html.json'):
  old=current()
  require(old['key']==expected,'В другом окне выбран новый проект. Обновите это окно.')
  if path is not None:remember('project',path)
  (SETTINGS/'active-html.json').unlink(missing_ok=True)
  return current()

def locate(p):
 """Recognize prepared HTML before Native checks. A bare game must still pass import."""
 if p.is_file():
  if p.suffix.lower()=='.zip':return dict(kind='import',path=str(p))
  if p.suffix.lower() in ('.html','.htm') and not any((p.parent/k).exists() for k in ('devsuite.project.json','sancr-project.json',*project_picker.REQUIRED)):
   return dict(kind='import',path=str(p))
  p=p.parent
 if not p.is_dir():return None
 if (p/'devsuite.project.json').exists():
  require(not (p/'sancr-project.json').exists(),'В папке смешаны два проекта. Выберите отдельную игру.')
  return dict(kind='html',path=str(p))
 if any((p/k).is_file() for k in ('sancr-project.json','SUITE_SHA256SUMS.txt',*project_picker.REQUIRED)):return None
 children=[];raw=(p/'index.html').is_file()
 until=time.monotonic()+.35
 with os.scandir(p) as listing:
  for i,e in enumerate(listing):
   if i>=96 or time.monotonic()>until:break
   if e.is_dir(follow_symlinks=False) and (Path(e.path)/'devsuite.project.json').is_file():children.append(e.path)
   if e.is_file(follow_symlinks=False) and e.name.lower().endswith(('.htm','.html')):raw=True
 if children:return dict(kind='children',path=str(p),children=children,message='Выберите вложенную папку HTML-проекта.',ok=False)
 if raw:return dict(kind='import',path=str(p))
 return None

