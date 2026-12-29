"""Manager Git transactions. Private bare repository, no checkout, hooks, user token or branch rewrites."""
from core import *
import threading,fnmatch,secrets
REMOTES={'html':'https://github.com/YaraVer/sancr-tor.git','godot':'https://github.com/YaraVer/sancr-tor-godot.git'}
SKIP={'.git','.godot','.import','.idea','__pycache__','node_modules','.cache','.vs','.venv','logs','backups','backup','saves','debug','tmp','temp','cache','studioUser'.lower(),'.questmaker','.github'}
PATTERNS=['*.zip','*.tar*','*.7z','*.rar','*.tmp','*.temp','*.dmp','*.pyc','*.bak*','*.log','*.pdb','*.exe','*.pck','*.dll','*.sav','*.save','*.user','*~','.env*','*.pfx','*.pem','*.key','id_rsa*','credentials*','*token.txt','thumbs.db','.ds_store','*.debug.*','*.debug','*.import~']
def ignored(k):
 parts=k.lower().split('/')
 if k in ('tests/save32.json','tests/save33.json'):return False
 return bool(SKIP.intersection(parts)) or any(fnmatch.fnmatchcase(parts[-1],p) for p in PATTERNS) or bool(re.fullmatch(r'(?:save|slot|autosave|quicksave)[-_]?\d*\.json',parts[-1]))
def valid(k):
 require(k and re.fullmatch(r'[^\\:\x00-\x1f<>|?*"]+',k) and all(v and v not in ('.','..') and v.lower()!='.git' and v==v.rstrip('. ') and not re.fullmatch(r'(?i)(?:aux|prn|con|nul|com\d|lpt\d)(?:\..*)?',v) for v in k.split('/')),'Недопустимый путь '+k)
def check_names(files):
 names=set()
 for k in files:
  valid(k);v=k.casefold()
  require(v not in names,'Повтор пути без учёта регистра '+k);names.add(v)
 for k in names:
  require(not any(f.as_posix() in names for f in Path(k).parents),'Совпадают файл и папка '+k)
def gitid(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def scan(p):
 files={};skip=[]
 for a,ds,fs in os.walk(p):
  for key in ds[:]:
   f=Path(a)/key
   if ignored(key):skip.append(f.relative_to(p).as_posix()+'/');ds.remove(key)
   else:require(not f.is_symlink() and f.resolve().is_relative_to(p),'Каталог-ссылка '+key)
  for n in fs:
   f=Path(a)/n;k=f.relative_to(p).as_posix()
   if ignored(k):skip.append(k);continue
   require(not f.is_symlink() and f.resolve().is_relative_to(p) and f.is_file(),'Ссылка '+k)
   require(f.stat().st_size<100*1024*1024,'Слишком большой файл для GitHub. Проверьте '+k)
   files[k]=gitid(f.read_bytes())
 check_names(files)
 return files,skip
def project(kind,entries):
 main=['project.godot'] if kind=='godot' else ['sancr-project.json','index.html']
 require(all(k in entries for k in main) and any(k.startswith(('src/','scripts/','scenes/')) for k in entries),'Выберите корень полного проекта '+kind)
def repo_data(p,kind,branch):
 return LOG/'ManagerGit'/sha(enc([str(p),kind,branch]))[:20]
def snapshot(p,changed,base,prior):
 name=now()+'.zip';base.mkdir(parents=True,exist_ok=True)
 z=base/name
 with zipfile.ZipFile(z,'x',zipfile.ZIP_DEFLATED,compresslevel=2) as w:
  for k in prior:w.write(under(p,k),k)
 with zipfile.ZipFile(z) as w:require({k:gitid(w.read(k)) for k in w.namelist()}==prior,'Копия не прошла проверку')
 return name
class Repository:
 def __init__(self):
  self.guard=threading.Lock();self.tmp=None;self.pending=None
 def close(self):
  self.pending=None
  if self.tmp:self.tmp.cleanup();self.tmp=None
 def git(self,*args,raw=b'',binary=False):
  exe=shutil.which('git')
  require(exe,'Установите Git for Windows с Git Credential Manager.')
  env={k:v for k,v in os.environ.items() if not k.upper().startswith(('GIT_','GCM_','GH_','GITHUB_','SSH_'))}
  env.update(GIT_CONFIG_NOSYSTEM='1',GIT_CONFIG_GLOBAL=os.devnull,GIT_TERMINAL_PROMPT='0',LC_ALL='C')
  opts=['-c','core.hooksPath='+str(self.folder/'disabled'),'-c','credential.helper=','-c','core.quotepath=false','-c','core.autocrlf=false']
  if WIN:
   opts+=['-c','credential.helper=manager','-c','credential.credentialStore=wincredman','-c','core.longPaths=true']
   env.update(GCM_CREDENTIAL_STORE='wincredman',GCM_INTERACTIVE='auto',GCM_GITHUB_AUTHMODES='browser')
  if self.url.startswith('https:'):
   require(WIN or sys.platform=='darwin','Для входа нужен Git Credential Manager на Windows или macOS')
   if not WIN:
    opts+=['-c','credential.helper=manager'];env.update(GCM_CREDENTIAL_STORE='keychain')
  try:
   result=subprocess.run([exe,*opts,*args],input=raw,cwd=self.folder,env=env,capture_output=True,timeout=420,creationflags=0x08000000 if WIN else 0)
  except subprocess.TimeoutExpired:raise ValueError('Истекло время Git. Проверьте сеть и вход.')
  if result.returncode:
   msg=result.stderr.decode('utf8','replace')
   reason='удалённая ветка изменилась' if 'rejected' in msg or 'non-fast-forward' in msg else 'проверьте установку Git, авторизацию, сеть и права на ветку'
   raise ValueError('Git · '+str(args[0])+' · '+reason)
  return result.stdout if binary else result.stdout.decode('utf8').strip()
 def heads(self):
  return {r.split('\trefs/heads/')[1]:r.split('\t')[0] for r in self.git('ls-remote','--heads',self.url).splitlines() if '\trefs/heads/' in r}
 def run(self,q):
  require(self.guard.acquire(False),'Дождитесь окончания операции Git')
  try:return self.command(q)
  finally:self.guard.release()
 def command(self,q):
  mode=q.get('mode')
  if mode=='cancel':self.close();return True
  if mode=='confirm':return self.commit(q)
  self.close()
  kind=q['kind'];require(kind in REMOTES,'Репозиторий')
  self.url=REMOTES[kind];self.tmp=tempfile.TemporaryDirectory(prefix='sancr-git-');self.folder=Path(self.tmp.name)
  if mode=='login':
   self.git('credential-manager','github','login')
   return 'Вернитесь в Manager и обновите список веток.'
  self.git('init','--bare','--quiet')
  if mode=='branches':return list(self.heads())
  require(mode in ['push','pull','restore'],'Режим Git')
  ref=q['branch'].strip();require(0<len(ref)<=180 and not ref.startswith('-') and not ref.startswith('refs/'),'Имя ветки')
  self.git('check-ref-format','refs/heads/'+ref)
  folder=q['folder'].strip();p=Path(folder).resolve()
  require(folder and p.is_dir() and not p.is_relative_to(HERE) and not HOME.is_relative_to(p) and not (p/'Manager.exe').exists(),'Выберите отдельную папку проекта')
  state=repo_data(p,kind,ref);last=state/'last.json'
  with lock(p):
   if mode=='restore':return self.restore(p,state,last,q)
   return self.preview(p,kind,ref,state,last,mode,q)
 def preview(self,p,kind,ref,state,last,mode,q):
  a,excluded=scan(p)
  if a or mode=='push':project(kind,a)
  history=load(last) if last.is_file() else {}
  heads=self.heads();head=heads.get(ref)
  require(head or mode=='push' and not heads,'Нет такой ветки. Обновите список.')
  remote={};modes={};raw={}
  if head:
   refname='refs/heads/'+ref
   self.git('fetch','--no-tags',self.url,refname)
   require(head==self.git('rev-parse','FETCH_HEAD'),'Ветка изменилась. Повторите анализ.')
   for line in self.git('ls-tree','-rz',head,binary=True).split(b'\0'):
    if not line:continue
    specs,key=line.split(b'\t',1);k=key.decode('utf8');valid(k)
    perms,typ,oid=specs.decode().split()
    if ignored(k):excluded.append('Git · '+k);continue
    require(typ=='blob' and perms in ('100644','100755'),'Неподдерживаемая ссылка или подмодуль '+k)
    modes[k]=perms;remote[k]=oid
   check_names(remote)
   if mode=='pull':project(kind,remote)
  before=history.get('files',{})
  push=mode=='push'
  source,dest=(a,remote) if push else (remote,a)
  changes={};conflicts=[];keep=[]
  for k in sorted(a.keys()|remote.keys()):
   x=source.get(k);y=dest.get(k);base=before.get(k)
   if x==y:continue
   if x==base:
    keep.append(k);continue
   if y!=base and y!=x:
    conflicts.append(k)
   changes[k]='удалить' if x is None else 'добавить' if y is None else 'изменить'
  if push and keep:require(not history or all(before.get(k)==remote.get(k) for k in keep),'Есть новые изменения на сервере. Сначала загрузите их.')
  result={**dest,**{k:source[k] for k in changes if k in source}}
  for k in changes:
   if k not in source:result.pop(k,None)
  check_names(result);project(kind,result)
  if head:self.git('read-tree',head)
  # Direct plumbing preserves exact bytes and never invokes project filters.
  wanted=[k for k in a if a[k]!=remote.get(k)]
  if wanted:
   data=''.join(under(p,k).as_posix()+'\n' for k in wanted).encode()
   actual=self.git('hash-object','--no-filters','-w','--stdin-paths',raw=data).splitlines()
   require(actual==[a[k] for k in wanted],'Файлы изменились во время чтения')
  def index(files,keys):
   lines=[]
   for k in keys:
    line=modes.get(k,'100644')+' '+files[k] if k in files else '0 '+'0'*40
    lines.append(line+'\t'+k+'\0')
   if lines:self.git('update-index','-z','--index-info',raw=''.join(lines).encode())
  if not push:index(a,set(a)|set(remote))
  oldtree=self.git('write-tree')
  index(source,changes)
  tree=self.git('write-tree')
  text=self.git('diff','--no-ext-diff','--no-textconv','--no-color','--unified=2',oldtree,tree,'--','.',':(exclude)index.html',binary=True)
  fullsize=len(text)
  diff=text[:480000].decode('utf8','replace')
  if 'index.html' in changes:diff='index.html · Git blob '+str(dest.get('index.html','—'))+' → '+str(source.get('index.html','—'))+'\n'+diff
  if fullsize>480000:diff+='\n… Показаны первые 480 КБ. Полный список выше.'
  oid=''
  if push and changes and (not conflicts or q.get('resolve')):
   user=q.get('user','').strip();email=q.get('email','').strip();message=q.get('message','').strip()
   require(user and re.fullmatch(r'[^<>\r\n]{1,120}',user) and re.fullmatch(r'[^<>\s]+@[^<>\s]+',email) and 0<len(message)<=800,'Введите имя, почту автора и сообщение коммита')
   oid=self.git('-c','user.name='+user,'-c','user.email='+email,'commit-tree',tree,*(['-p',head] if head else []),'-m',message)
  token=secrets.token_hex(24)
  ready=bool(changes) and (not conflicts or bool(q.get('resolve')))
  if ready:self.pending=dict(token=token,p=p,state=state,last=last,kind=kind,head=head,ref=ref,mode=mode,a=a,changes=changes,remote=remote,oid=oid,result=result,history=history)
  return dict(branch=ref,remote=self.url,head=head,commit=oid,mode=mode,folder=str(p),changes=changes,conflicts=conflicts,kept=keep,excluded=sorted(excluded),diff=diff,token=token if ready else '',localChanges=sorted(k for k in a.keys()|before.keys() if a.get(k)!=before.get(k)))
 def commit(self,q):
  v=self.pending
  require(v and q.get('confirm') and secrets.compare_digest(q.get('token',''),v['token']),'Нужен подтверждённый предпросмотр')
  p=v['p'];a=v['a'];ref=v['ref'];last=v['last'];mode=v['mode']
  try:
   with lock(p):
    require(self.heads().get(ref)==v['head'],'Ветка изменилась. Повторите анализ.')
    require((load(last) if last.is_file() else {})==v['history'] and scan(p)[0]==a,'Локальные данные изменились')
    z=None
    if mode=='push':
     self.git('push','--porcelain',self.url,v['oid']+':refs/heads/'+ref)
     require(self.heads().get(ref)==v['oid'],'Сверьте удалённую ветку после публикации')
     remote=v['result']
    else:
     remote=v['remote'];changed=v['changes']
     keys=[k for k in changed if k in remote]
     b=self.git('cat-file','--batch',raw=''.join(remote[k]+'\n' for k in keys).encode(),binary=True) if keys else b''
     items={k:None for k in changed};cursor=0
     for k in keys:
      end=b.index(b'\n',cursor);oid,typ,size=b[cursor:end].decode().split();cursor=end+1
      chunk=b[cursor:cursor+int(size)];cursor+=int(size)+1
      require(oid==remote[k]==gitid(chunk) and typ=='blob' and not chunk.startswith(b'version https://git-lfs.github.com/spec/'),'Проверьте Git LFS или объект '+k)
      items[k]=chunk
     z=snapshot(p,changed,v['state'],a)
     require(scan(p)[0]==a,'Изменения после резервирования')
     write_many(p,items)
     require(scan(p)[0]==v['result'],'Проверьте запись и восстановите копию '+z)
     atomic(v['state']/'undo.json',enc(dict(archive=z,sha=sha((v['state']/z).read_bytes()),previous=v['history'],changed=list(changed),after=v['result'])))
    atomic(last,enc(dict(files=remote,commit=v['oid'] or v['head'])))
    return dict(commit=v['oid'] or v['head'],backup=str(v['state']/z) if z else '',files=len(v['changes']),message='Ветка проверена' if mode=='push' else 'Файлы загружены и проверены')
  finally:self.close()
 def restore(self,p,state,last,q):
  require(q.get('confirm') and (state/'undo.json').is_file(),'Нет копии для восстановления')
  r=load(state/'undo.json');z=under(state,r['archive']);current=scan(p)[0]
  require(current==r['after'] and sha(z.read_bytes())==r['sha'],'Локальная версия изменилась или копия повреждена')
  with zipfile.ZipFile(z) as w:
   snapshot(p,r['changed'],state,current)
   write_many(p,{k:w.read(k) if k in w.namelist() else None for k in r['changed']})
   require(scan(p)[0]=={k:gitid(w.read(k)) for k in w.namelist()},'Отличия после отката')
  atomic(last,enc(r['previous']));(state/'undo.json').unlink()
  return dict(message='Файлы восстановлены из '+str(z))
