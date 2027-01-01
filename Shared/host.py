"""One private loopback session per app. Desktop commands never accept a shell string."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from core import *
from report import export
import project_picker
import argparse,webbrowser,secrets,mimetypes,time,threading,traceback
from urllib.parse import urlparse,unquote
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
import active_project as suite
from active_project import config,remember
def resolve(s):
 return (HOME/s).resolve()
def execute(app,p):
 require(app in VER['tools'],'Неизвестное приложение')
 exe=HOME/'Tools'/app/(app+'.exe') if app!='Manager' else HOME/'Manager.exe'
 return [str(exe),'--project',str(p)] if WIN else [sys.executable,str(HERE/'host.py'),app,'--project',str(p)]
def open_local(f):
 require(f.exists(),'Отсутствует '+str(f))
 if WIN:os.startfile(str(f))
 else:subprocess.Popen(['xdg-open',str(f)])
def pick(folder):
 if WIN:
  script="""[Console]::OutputEncoding=[Text.Encoding]::UTF8;Add-Type -AssemblyName System.Windows.Forms; $d=New-Object System.Windows.Forms."""+('FolderBrowserDialog' if folder else 'OpenFileDialog')+"""; if($d.ShowDialog() -eq 'OK'){Write-Output $d."""+('SelectedPath' if folder else 'FileName')+'}'
  return subprocess.check_output(['powershell.exe','-NoProfile','-STA','-Command',script],encoding='utf8',creationflags=0x08000000).strip()
 from tkinter import filedialog
 return (filedialog.askdirectory if folder else filedialog.askopenfilename)()
def tools():
 studio=[HOME/'Tools/SancrAssetStudio/app'/n for n in ['workspace.js','workspace.css']]+[HERE/'studio_io.py']
 def complete(a):
  if a in ('HTMLRed','MapEditor','SancrText','SancrAssetStudio') and not (HERE/'ui/viewport.js').is_file():return False
  if a in ('HTMLRed','MapEditor','SancrText'):
   folder=HOME/'Tools'/a/'app'
   return (folder/'editor.css').is_file() and (a=='MapEditor' or (folder/'preview.js').is_file())
  return True
 return {a:complete(a) and (a!='SancrAssetStudio' or all(f.is_file() for f in studio)) and all(f.exists() for f in [(HOME/'Manager.exe' if a=='Manager' else HOME/'Tools'/a/(a+'.exe')),(HOME/('Manager' if a=='Manager' else 'Tools/'+a)/'app/app.js')]) for a in VER['tools']}
def godot_bin():
 return config().get('godot') or shutil.which('godot4') or shutil.which('godot')
class Session:
 def __init__(self,app,p):
  self.app=app;self.p=p;self.pick_lock=threading.Lock();self.candidate=None;self.last=time.monotonic();self.busy=0
  self.closing=False
  self.selection=suite.current()
  self.web=bool(p and (p/'devsuite.project.json').is_file())
  self.window=secrets.token_hex(12)
 def follow(self):
  self.selection=suite.current()
  root=self.selection['root']
  self.p=resolve(root) if root else None
  self.web=self.selection['kind']=='html'
  self.focus='';self.candidate=None
  self.projects={}
  self.window=secrets.token_hex(12)
 def open_html(self,q):
  import html_projects
  auto=q.get('automatic')
  if auto:
   require(self.web and self.p==Path(q['root']).resolve(),'Окно проекта устарело.')
   require((self.p/'devsuite.project.json').is_file(),'Папка активного HTML-проекта недоступна. Выберите распакованную папку или вернитесь к Native через «Файл».')
  result=html_projects.handle(self,q)
  if auto:
   if self.selection['kind']=='html' and self.p==Path(self.selection['root']):
    require(self.selection['id']==result['project']['id'],'В этой папке теперь другая игра. Откройте её вручную для подтверждения.')
  else:
   self.selection=suite.activate(result,self.selection['key'])
   self.p=Path(result['path']);self.web=True;self.candidate=None
   self.focus=''
  return dict(result,selection=self.selection['key'])
 def command(self,q,attachment=None):
  p=self.p;op=q['op']
  if op=='suiteStatus':return suite.current()
  if op=='suiteNative':
   self.selection=suite.native(self.selection['key'])
   return True
  if op=='webHome':
   return dict(app=self.app,root=str(p) if self.web and p else '',active=self.selection['kind']=='html',pending=getattr(self,'pendingImport',''),broken=self.web and not p)
  if op in ('webLocate','webNative'):
   target=resolve(q['path'])
   info=suite.locate(target)
   if op=='webLocate' and info:return info
   if target.is_file() and target.name in ('sancr-project.json','index.html'):target=target.parent
   is_native=not info and (target/'sancr-project.json').is_file()
   if op=='webLocate':return dict(kind='native',path=str(target)) if is_native else None
   require(is_native,'Выберите корень Native')
   probe=project_picker.probe(target)
   require(probe['ok'],probe['message'])
   self.selection=suite.native(self.selection['key'],target.relative_to(HOME).as_posix() if target.is_relative_to(HOME) else str(target))
   return True
  if op=='webManagerPick':
   require(self.app=='Manager','Выбор папки в Manager')
   require(self.pick_lock.acquire(False),'Диалог уже открыт')
   try:return project_picker.pick(p,config().get('lastFolder'))
   finally:self.pick_lock.release()
  if op=='webOpen':return self.open_html(q)
  if op=='studioLayout' and self.web:q=dict(q,action='studioLayout');op='webStudio'
  if op=='webStudio':
   import studio_io
   require(q.get('action') in ('studioDecode','studioEncode','studioLayout'),'Команда студии')
   return studio_io.handle(dict(q,op=q['action']),suite.SETTINGS/'html-studio'/sha(enc(str(p)))[:32])
  if op=='webLaunch':
   current=suite.current()
   require(self.web and current['kind']=='html' and current['key']==self.selection['key'] and p==Path(current['root']),'Сначала перейдите к активному проекту.')
   require(q.get('token') in getattr(self,'projects',{}),'Откройте проект заново')
   root,identity,_,_=self.projects[q['token']]
   require(root==p and identity==current['id'] and (p/'devsuite.project.json').is_file(),'Проект изменился. Откройте его заново.')
   a=q['app'];require(tools().get(a),'Нет приложения')
   return subprocess.Popen(execute(a,p),cwd=HOME).pid
  if op.startswith('web'):
   import html_projects
   return html_projects.handle(self,q,attachment)
  if op=='managerGit':
   require(not self.web,'Публикация Native не применяется к HTML-проекту.')
   require(self.app=='Manager','Доступно только в Manager')
   import github_sync
   if q['mode']=='folders':
    import migrate,resync
    auto=resync.output(p) if p else None
    return list(dict.fromkeys([str(v) for v in ([auto] if auto and auto.is_dir() else [])+[x.parent for x in sorted(migrate.OUT.glob('*/project.godot'))]]))
   if not hasattr(self,'repository'):self.repository=github_sync.Repository()
   return self.repository.run(q)
  if op=='ping':return True
  if op=='idle':
   self.last=time.monotonic()-115
   return True
  if self.web or p and (p/'devsuite.project.json').is_file():raise ValueError('У HTML-проекта отдельный редактор')
  if self.app=='SancrKit':
   if op=='kitClose':
    require(self.busy<=1,'Дождитесь окончания операции перед закрытием.')
    require(q.get('confirm'),'Нет подтверждения')
    self.closing=True
    return True
   if op=='pick':
    import kit_worker
    require(self.pick_lock.acquire(False),'Диалог уже открыт')
    try:return kit_worker.pick(q.get('folder',True),p)
    finally:self.pick_lock.release()
  if op=='pick' and self.app=='Manager' and q.get('folder',True):
   require(self.pick_lock.acquire(False),'Диалог выбора уже открыт')
   try:return project_picker.pick(p,config().get('lastFolder'))
   finally:self.pick_lock.release()
  if op=='pick':return pick(q.get('folder',True))
  if op=='probeFolder' and self.app=='Manager':
   root=resolve(q['path'])
   info=suite.locate(root)
   if info:
    if info['kind']=='import':self.pendingImport=info['path']
    return info
   if root.name=='index.html' and root.is_file():root=root.parent
   result=project_picker.probe(root)
   if root.is_dir():remember('lastFolder',str(root))
   return result
  if op=='connect':
   root=q['path']
   if root:
    new=resolve(root)
    info=suite.locate(new)
    if info and info['kind']=='html':
     self.open_html(dict(op='webOpen',root=info['path']))
     return dict(kind='html')
    if info and info['kind']=='import':
     self.pendingImport=info['path']
     return dict(kind='import')
    if info and info['kind']=='children':raise ValueError(info['message'])
    if new.is_file() and new.name=='index.html':new=new.parent
    require(new.is_dir(),'Укажите папку с исходниками')
    if self.app=='Manager':
     info=project_picker.probe(new)
     require(info['ok'],info['message'])
     self.candidate=info
    self.selection=suite.native(self.selection['key'],new.relative_to(HOME).as_posix() if new.is_relative_to(HOME) else str(new))
    self.p=new
   else:
    self.selection=suite.native(self.selection['key'],'');self.p=None
   return dict(kind='native',key=self.selection['key'])
  if op=='state':
   if self.app=='Manager' and q.get('quick') and p and self.candidate and str(p)==self.candidate['path']:
    r,d,a=project_picker.quick_status(self.candidate),{},{}
   elif self.app=='QuestMaker_ST' and p and (p/'data/episode-files/index.json').is_file() and q.get('authorView'):
    import episode_tree as tree
    try:
     d=tree.navigation(p);a={};m=load(p/'sancr-project.json')
     require(m['projectVersion']=='3.4' and len(adapter(m))==1,'Версия проекта')
     r=dict(status='Авторские данные',manifest=m,revision=revision(p),actions=actions(p),issues=[],blocked=[],writable=REG['text'],operations={})
    except Exception:r,d,a=inspect(p)
   else:r,d,a=inspect(p) if p else ({'status':'Проект отключён','issues':[],'writable':[],'blocked':['project'],'manifest':{},'operations':{}},{},{})
   if self.app=='SancrAssetStudio' and 'studio' in d:
    r['consumers']={}
    for mid,mp in d.get('maps',{}).items():
     for g in ['objects','walls']:
      for i,o in enumerate(mp[g]):
       key=visual(o.get('asset',''),a)
       if key in a:r['consumers'].setdefault(key,[]).append('data/maps.json/'+mid+'/'+g+'/'+str(i))
   if self.app=='MapEditor' and p and r.get('scenery'):
    import map_assets
    r['scenery']['roles']=map_assets.spawn_roles(p)
    import inventory51
    if 'items' in d and 'maps' in d:r['local51']=inventory51.local(p,{a['id']:a for a in d['items']['items']if a['id']!='gold'},d['maps'],a)
   if self.app=='MapEditor':
    r['focus']=getattr(self,'focus','')
    import episode_tree as tree
    if p and tree.enabled(p) and 'maps' in r.get('writable',[]):
     book=tree.load(tree.sources(p,True),True,True)[1]
     r['locations']={k:dict(title=v['title'],parent=v['parentId'],episode=book['owners'][k],draft=bool(book['episodes'][book['owners'][k]].get('draft'))) for k,v in book['locations'].items()}
   if 'book' not in d and self.app in ('SancrText','QuestMaker_ST') and p and 'project' not in r['blocked']:
    import episode_tree as tree
    if tree.enabled(p):
     if self.app=='QuestMaker_ST':
      tree.editor(p,d)
      d['maps']={k:dict(id=k,title=t['title'],w=t['w'],h=t['h'],objects=[dict(id=o.get('id')) for o in t['objects']]) for k,t in d['maps'].items()}
      a={}
     else:d['book']=tree.load(tree.sources(p,True),True,True)[1]
   try:cat=catalog({k:v for k,v in d.items() if k not in r['blocked']})
   except Exception:cat={}
   return dict(app=self.app,path=str(p or ''),report=r,text=cat,assets=a,data=d,tools=tools(),backups=sorted([z.name for z in BACK.glob('*.zip')],reverse=True),plugins=list(plugins()),godot=godot_bin(),node=bool(shutil.which('node') or (HERE/'runtime/node.exe').exists()),last=load(LOG/'last.json') if (LOG/'last.json').exists() else {},versions=VER)
  require(p,'Подключите папку проекта')
  if op.startswith('qm'):
   import questwork
   require(self.app in ('SancrText','QuestMaker_ST'),'Авторский раздел')
   if op=='qmAttachable':
    import episode_tree as tree
    require(self.app=='QuestMaker_ST' and tree.enabled(p),'QuestMaker')
    files=tree.sources(p);model,b=tree.load(files,True)
    return {i:m['title'] for i,m in model['maps'].items() if mapguard.created(m) and not any(l['parentId']==i for l in b['locations'].values()) and i not in model['transitions'] and i not in model['interactions']}
   if op in ('qmMap','qmOpenMap'):
    import episode_tree as tree
    require(self.app=='QuestMaker_ST','QuestMaker')
    mid=tree.identity(q['map']);obj=q.get('object','')
    if tree.enabled(p):
     book=tree.load(tree.sources(p,True),True,True)[1]
     mp=load(under(p,tree.BASE+tree.locpath(book,mid)+'map.json'))
    else:mp=load(p/'data/maps.json')[mid]
    require(not obj or any(o.get('id')==obj for o in mp['objects']),'Неизвестный объект')
    if op=='qmMap':return mp
    return subprocess.Popen(execute('MapEditor',p)+['--focus='+mid+('/'+tree.identity(obj) if obj else '')],cwd=HOME).pid
   if op=='qmLayout':
    path=HERE/('layout-'+self.app+'.json')
    if 'value' in q:
     require(len(enc(q['value']))<300000,'Размер настроек');atomic(path,enc(q['value']))
    return load(path) if path.exists() else {}
   if op=='qmLaunch':
    target='SancrText' if self.app=='QuestMaker_ST' else 'QuestMaker_ST'
    focus=q.get('focus','');require(re.fullmatch(r'[A-Za-z0-9_/-]{0,300}',focus),'Контекст')
    return subprocess.Popen(execute(target,p)+['--focus='+focus],cwd=HOME).pid
   return questwork.handle(self,p,q)
  if self.app=='SancrAssetStudio' and op in ['studioLayout','studioDocument','studioDecode','studioEncode']:
   import studio_io
   return studio_io.handle(q)
  if op=='launch':
   require(suite.current()['key']==self.selection['key'],'Выбран другой проект. Дождитесь переключения.')
   a=q['app'];require(not WIN or tools().get(a),'Отсутствует приложение или интерфейс')
   return subprocess.Popen(execute(a,p),cwd=HOME).pid
  if self.app=='MapEditor' and op=='mapPreflight':
   # Same projection and checks as commit, without creating files or changing the session.
   import episode_tree as tree
   r,d,assets=inspect(p)
   require(tree.enabled(p) and 'maps' in r['writable'] and r['revision']==q['revision'],'Проверьте версию и ревизию проекта')
   changed=set()
   if 'maps' in q:
    safe=mapguard.merge(d['maps'],q['maps'])
    domains.added_passages(d,safe)
    validate_map(d['maps'],safe,assets)
    d['maps']=safe;changed.add('maps')
   if q.get('routes'):
    domains.doors(d,q['routes'])
    changed.add('transitions')
   delta=tree.sync(p,d,changed,q.get('parents'))
   return dict(files=sorted(delta))
  if op=='nativeCheck':
   require(self.app=='MapEditor' and q['revision']==revision(p),'Конфликт ревизии')
   old=load(under(p,'data/maps.json'));key=q['id'];v=q['map']
   raw=q['raw'];exact=mapguard.precise(raw)
   require(exact.get('id')==key and not any(exact.get(k,1)!=1 for k in ('mapSchemaVersion','schemaVersion')),key+' · неподдерживаемая версия карты')
   require(not ('editorMeta' in exact and not mapguard.owned(exact['editorMeta'])),key+' · неизвестная версия editorMeta')
   new={**old,key:v};safe=mapguard.merge(old,new)
   validate_map(old,safe,{})
   if key in old:
    candidate=mapguard.encode_native(under(p,'data/maps.json').read_bytes(),safe,key)
    require(mapguard.precise(candidate)==exact,'Импорт изменил бы точность чисел или неизвестные значения. Открыто только для чтения.')
   return True
  if op=='nativeCopy':
   require(q['revision']==revision(p) and 'maps' in inspect(p)[0]['writable'],'Проверьте ревизию и версию карт.')
   source=load(under(p,'data/maps.json'))
   safe=mapguard.merge(source,q.get('maps',source))
   return mapguard.encode_native(under(p,'data/maps.json').read_bytes(),safe,q['id'],q.get('nativeSources')).decode()
  if op=='mapsRaw':
   f=under(p,'data/maps.json');require(f.is_file() and f.stat().st_size<25000000,'Не найден безопасный для просмотра data/maps.json')
   return read(f)
  if op=='mapVersions':
   return [z.name for z in sorted(map_folder(p).glob('*.json'),reverse=True)]
  if op=='mapVersion':
   z=under(map_folder(p),q['file']);require(z.suffix=='.json' and sha(z.read_bytes())==z.stem.split('-')[-1],'Контрольная сумма не совпадает')
   return load(z)[q['id']]
  if op=='report':return export(inspect(p)[0])
  if op=='open':
   target={'folder':p,'logs':LOG,'game':p/'index.html','backups':BACK,'adapters':HERE/'adapters','builds':HOME/'Builds'}[q['target']]
   if q['target']=='game':require(inspect(p)[0]['operations']['Preview'],'Сначала пересоберите HTML')
   open_local(target);return str(target)
  if op=='backup':
   with lock(p):return backup(p).name
  if op=='restore':return str(restore(q['name'],HOME/'Restored'/now()))
  if op=='plugin':
   a=next(x for x in plugins() if x['hash']==q['hash'] and not x.get('error'))
   require(q.get('confirm'),'Подтвердите адаптер')
   f=HERE/'approved.json';x=load(f) if f.exists() else {};x[a['file']]=a['hash'] if not a['enabled'] else None;atomic(f,enc(x));return True
  if op=='apply':
   result=apply(p,q,self.app)
   self.log('build',result['message']);return result
  if op=='godotPath':
   f=Path(q['path']);require(f.is_file() and f.name.lower().startswith('godot') and (not WIN or f.suffix.lower()=='.exe'),'Выберите Godot Editor')
   remember('godot',str(f));return str(f)
  if op=='godot':
   require(self.app=='SancrGodot' or not q.get('job','').startswith('sync'),'Откройте SancrGodot')
   import migrate
   return migrate.action(p,q,godot_bin())
  if op=='kit':
   import kit
   v=kit.action(p,q)
   if q['command']=='tests':self.log('tests',v)
   return v
  if op=='register':
   import migration
   return migration.register(p,q)
  raise ValueError('Команда не разрешена')
 def log(self,k,value):
  f=LOG/'last.json';d=load(f) if f.exists() else {}
  d[k]={'date':now(),'project':str(self.p),'result':str(value)[-400:]}
  atomic(f,enc(d))
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def reply(self,b,typ='application/json',code=200):
  if typ.startswith('text/html') and self.route() in ('','project.html'):
   s=self.bound
   tag=f'<script src="suite.js" data-key="{s.selection["key"]}" data-window="{s.window}"></script>'
   b=b.replace(b'</body>',tag.encode()+b'</body>')
  self.send_response(code)
  self.send_header('Content-Type',typ)
  self.send_header('Cache-Control','no-store')
  self.send_header('Referrer-Policy','no-referrer')
  self.send_header('X-Content-Type-Options','nosniff')
  self.send_header('Content-Length',str(len(b)))
  if typ.startswith('text/html'):
   self.send_header('Content-Security-Policy',"default-src 'self'; connect-src 'self' data:; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-src 'self' blob:" + (" http://127.0.0.1:*" if getattr(self,'webui',False) else "") + "; frame-ancestors 'self'; object-src 'none'; base-uri 'none'; media-src data: blob:")
  self.end_headers();self.wfile.write(b)
 def route(self):
  s=self.server
  require(self.headers.get('Host')==s.netloc and self.path.startswith(s.prefix),'Нет доступа')
  path=unquote(urlparse(self.path).path[len(s.prefix):])
  self.bound=s.session
  if path.startswith('window-'):
   token,_,path=path.partition('/')
   self.bound=s.windows[token]
  return path
 def separate_editor(self,session):
  # MapEditor's File menu opens a second tab on the same origin. Give it
  # its own binding so an unsaved Native map can still use the original API.
  srv=self.server
  token='window-'+secrets.token_urlsafe(20)
  with srv.windows_lock:
   for old,tab in list(srv.windows.items()):
    if not tab.busy and time.monotonic()-tab.last>3600:
     if hasattr(tab,'viewer'):tab.viewer.shutdown();tab.viewer.server_close()
     del srv.windows[old]
   child=Session(session.app,session.p)
   child.focus='';child.pendingImport=getattr(session,'pendingImport','')
   srv.windows[token]=child
  self.send_response(303)
  self.send_header('Location',srv.prefix+token+'/project.html')
  self.send_header('Cache-Control','no-store')
  self.end_headers()
 def do_GET(self):
  try:
   k=self.route();s=self.bound
   if k=='project.html' and s.app=='MapEditor' and not s.web and self.server.session is s:
    return self.separate_editor(s)
   ui=HERE/'ui'
   if not k and urlparse(self.path).query=='follow=1':s.follow()
   if k in ('workroom.js','artlink.js','workroom.css','studio_bridge.js'):
    return self.reply((HERE/'htmlkit'/k).read_bytes(),'text/css' if k.endswith('.css') else 'text/javascript')
   if k=='artdesk.html':
    page=read(ui/'index.html').replace('src="app.js"','src="art-app.js"')
    tail='<link rel="stylesheet" href="art-workspace.css"><link rel="stylesheet" href="workbench.css"><script src="workbench.js"></script><script src="art-workspace.js"></script><script src="art-desk.js"></script><script src="studio_bridge.js"></script>'
    return self.reply(page.replace('</body>',tail+'</body>').encode(),'text/html; charset=utf-8')
   if k in ('art-app.js','art-desk.js','art-workspace.js','art-workspace.css','workbench.js','workbench.css','viewport.js','ui.css','core.js'):
    f=(HOME/'Tools/SancrAssetStudio/app'/k[4:]) if k.startswith('art-') else ui/k
    return self.reply(f.read_bytes(),'text/css' if k.endswith('.css') else 'text/javascript')
   if k=='suite.js':return self.reply((ui/k).read_bytes(),'text/javascript')
   folder=HOME/('Manager' if s.app=='Manager' else 'Tools/'+s.app)/'app'
   files={'':ui/'index.html','ui.css':ui/'ui.css','core.js':ui/'core.js','app.js':folder/'app.js','game.html':(s.p or DEFAULT)/'index.html','legacy.html':next((HOME/'legacy').glob('SancrText*.html')),'viewport.js':ui/'viewport.js'}
   if k in ('project.html','project.js','project.css','stock51.js') or (not k and s.web):
    require(s.app in VER['tools'],'Неизвестный инструмент')
    k=k or 'project.html'
    self.webui=True
    return self.reply((HERE/'htmlkit'/k).read_bytes(),{'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css'}[Path(k).suffix])
   if s.web or s.p and (s.p/'devsuite.project.json').is_file():raise ValueError('Проект изолирован')
   desk=''
   if s.app in ('Manager','QuestMaker_ST','MapEditor'):
    files['hints.js']=ui/'hints.js'
    desk='<script src="hints.js"></script>'
    if not k and s.app=='Manager':return self.reply(read(files['']).replace('</body>',desk+'</body>').encode(),'text/html; charset=utf-8')
   if s.app in ('QuestMaker_ST','SancrAssetStudio'):
    files.update({'workbench.css':ui/'workbench.css','workbench.js':ui/'workbench.js','desk.js':folder/'desk.js'})
    desk+='<link rel="stylesheet" href="workbench.css"><script src="workbench.js"></script><script src="desk.js"></script>'
   if s.app in ('QuestMaker_ST','SancrText'):
    files.update({'quest.js':ui/'quest.js','quest.css':ui/'quest.css'})
    if not k:
     css='<link rel="stylesheet" href="editor.css">' if s.app=='SancrText' else ''
     if s.app=='QuestMaker_ST':
      files['episodes.css']=folder/'episodes.css'
      css='<link rel="stylesheet" href="episodes.css">'
     page=read(files['']).replace('<body>',css+'<link rel="stylesheet" href="quest.css"><body class="'+s.app+'">')
     return self.reply(page.replace('</body>','<script src="quest.js"></script>'+desk+'</body>').encode(),'text/html; charset=utf-8')
   if s.app=='QuestMaker_ST':files['episodes.css']=folder/'episodes.css'
   if s.app in ('MapEditor','HTMLRed','SancrText'):
    if s.app=='MapEditor':
     desk+='<script src="stock51.js"></script><script src="native_ui.js"></script>'
     files['native_ui.js']=HERE/'htmlkit/native_ui.js'
    files.update({'editor.css':folder/'editor.css'})
    if not k:return self.reply(read(files['']).replace('<body>','<link rel="stylesheet" href="editor.css"><body class="'+s.app+'">').replace('</body>',desk+'</body>').encode(),'text/html; charset=utf-8')
    if k=='game.html':
     require(s.app!='MapEditor','Статичная карта')
     page=read(files[k])
     inject=read(ui/'viewport.js')+'\n;'+read(folder/'preview.js')
     return self.reply(page.replace('<body>','<body><script>'+inject+'</script>',1).encode(),'text/html; charset=utf-8')
   if s.app=='SancrAssetStudio':
    files.update({'workspace.js':folder/'workspace.js','workspace.css':folder/'workspace.css'})
    if not k:
     html=read(files['']).replace('</body>','<link rel="stylesheet" href="workspace.css"><script src="workspace.js"></script>'+desk+'</body>')
     return self.reply(html.encode(),'text/html; charset=utf-8')
   if k=='tile/editor.html' and s.app=='MapEditor':return self.reply(read(HOME/'legacy/map_editor/editor.html').replace('../../Shared/ui/viewport.js','../viewport.js').encode(),'text/html; charset=utf-8')
   if k.startswith('tile/'):
    require(s.app=='MapEditor','Только в MapEditor')
    f=under(HOME/'legacy/map_editor',k[5:]);require(f.suffix in ['.js','.css','.html','.png'],'Файл')
    if k=='tile/js/core.js':return self.reply(read(f).replace("location.protocol=='file:'","true").encode(),'text/javascript')
    if k=='tile/js/main.js':return self.reply(("Promise.all(['grass','stone','water'].map(async k=>files[k+'.png']=await(await fetch('assets/'+k+'.png')).blob())).then(()=>scan());"+read(f)).encode(),'text/javascript')
   elif k.startswith('asset/') and s.p:
    f=under(s.p/'assets',k[6:]);require(f.suffix.lower() in ['.png','.webp','.gif'],'Ресурс')
   else:f=files[k]
   typ={'.js':'text/javascript','.html':'text/html; charset=utf-8','.css':'text/css'}.get(f.suffix) or mimetypes.guess_type(f.name)[0] or 'application/octet-stream'
   self.reply(f.read_bytes(),typ)
  except (BrokenPipeError,ConnectionResetError):pass
  except Exception:self.reply(b'{}',code=404)
 def do_POST(self):
  master=self.server.session;master.busy+=1;s=master
  try:
   require(self.route()=='api' and self.headers.get('Origin')=='http://'+self.server.netloc and self.headers.get('X-Sancr')=='1','Нет доступа')
   s=self.bound
   if s is not master:s.busy+=1
   window=self.headers.get('X-Sancr-Window')
   require(not window or window==s.window,'Эта вкладка устарела. Сохраните локальный патч и откройте проект заново.')
   n=int(self.headers['Content-Length']);attachment=None
   if 'X-Sancr-File' in self.headers:
    import html_projects
    require(self.headers.get_content_type()=='application/octet-stream','Неверный тип файла')
    offset=int(self.headers['X-Sancr-File'])
    require(0<offset<=65536 and 0<n-offset<=html_projects.LIMIT,'Файл пуст или больше 150 МБ')
    q=json.loads(self.rfile.read(offset))
    require(q.get('op') in ('webPlan','webImport','webRecheck','webUpdate'),'Недопустимая операция для файла')
    attachment=self.rfile.read(n-offset)
    require(len(attachment)==n-offset,'Файл прочитан не полностью. Выберите его заново.')
   else:
    require(0<n<50000000,'Слишком большой запрос')
    q=json.loads(self.rfile.read(n))
   master.last=s.last=time.monotonic()
   try:res=s.command(q,attachment) if attachment is not None else s.command(q)
   except Exception as e:
    if q.get('op')!='ping':
     (LOG/'errors.log').open('a',encoding='utf8').write(now()+' '+str(q.get('op'))+' '+str(e)[:1000]+'\n')
    raise
   self.reply(enc({'value':res}))
  except Exception as e:self.reply(enc({'error':str(e) or repr(e)}),code=400)
  finally:
   if s is not master:s.busy-=1
   master.busy-=1
def serve(a):
 if a.headless and os.environ.get('SANCR_TEST_SETTINGS'):
  suite.SETTINGS=Path(os.environ['SANCR_TEST_SETTINGS']).resolve()
 p=a.project
 s=ThreadingHTTPServer(('127.0.0.1',0),Handler)
 s.windows={};s.windows_lock=threading.Lock()
 s.session=Session(a.app,resolve(p) if p else None);s.netloc='127.0.0.1:'+str(s.server_port);s.prefix='/'+secrets.token_urlsafe(24)+'/'
 if a.project is None and not a.self_test:s.session.follow()
 s.session.focus=a.focus
 url='http://'+s.netloc+s.prefix
 if a.self_test:
  import urllib.request
  s.session.p=DEFAULT
  thread=threading.Thread(target=s.serve_forever,daemon=True);thread.start()
  try:
   local=urllib.request.build_opener(urllib.request.ProxyHandler({}))
   req=urllib.request.Request(url+'api',data=b'{"op":"state"}',headers={'Origin':'http://'+s.netloc,'X-Sancr':'1'})
   status=json.load(local.open(req,timeout=30))['value']
   require(status['tools'][a.app] and status['report']['operations']['Preview'],'self-test: files or preview')
   require(local.open(url+'app.js',timeout=10).read(),'app.js')
   atomic(LOG/('smoke-'+a.app+'.json'),enc(dict(app=a.app,project=status['report']['revision'],node=run(HOME,['node','--version']),platform=sys.platform)))
  finally:s.shutdown();s.server_close()
  return
 if a.headless:print(url,flush=True)
 else:
  opened=False
  if WIN:
   for var in ['ProgramFiles(x86)','ProgramFiles','LOCALAPPDATA']:
    for path in ['Microsoft/Edge/Application/msedge.exe','Google/Chrome/Application/chrome.exe']:
     binary=Path(os.environ.get(var,''))/path
     if binary.is_file():
      subprocess.Popen([str(binary),'--app='+url,'--no-first-run']);opened=True;break
    if opened:break
  if not opened and not webbrowser.open(url):
   if WIN:
    import ctypes
    ctypes.windll.user32.MessageBoxW(0,'Откройте в локальном браузере '+url,'Санкр-Тор',0)
   else:print(url,flush=True)
 s.timeout=1
 with s:
  while s.session.busy or (not s.session.closing and time.monotonic()-s.session.last< (3600 if a.headless else 125)):s.handle_request()
if __name__=='__main__':
 LOG.mkdir(exist_ok=True,parents=True)
 parser=argparse.ArgumentParser();parser.add_argument('app',choices=VER['tools']);parser.add_argument('--project');parser.add_argument('--focus',default='');parser.add_argument('--headless',action='store_true');parser.add_argument('--self-test',action='store_true')
 try:serve(parser.parse_args())
 except Exception:
  (LOG/'startup.log').write_text(traceback.format_exc(),encoding='utf8')
  if WIN:
   import ctypes
   ctypes.windll.user32.MessageBoxW(0,'Ошибка запуска. Откройте Shared/logs/startup.log','Санкр-Тор',16)
  raise
