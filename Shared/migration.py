from core import *
def chain(edges,start,end):
 queue=[(start,[])];seen=set()
 while queue:
  v,path=queue.pop(0)
  if v==end:return path
  if v in seen:continue
  seen.add(v)
  for e in edges:
   if e['fromVersion']==v:queue.append((e['toVersion'],path+[e]))
 raise ValueError('Не найден путь миграции')
def plan(p):
 require(not (p/'sancr-project.json').exists() and sha((p/'index.html').read_bytes())==BASE['baselineSha256'],'Только исходный 3.4 без паспорта')
 schema=load(HERE/'schemas/registration.json')
 for k,digest in schema['source'].items():
  f=under(p,k)
  require((f.is_file() and sha(f.read_bytes())==digest) if digest else not f.exists(),'Отличается исходник '+k+' · автоматическая регистрация недоступна')
 return {'steps':chain(REG['migrations'],0,1),'files':schema['replace']+['index.html'],'risk':'Только для неизменённой поставки 3.4. Существующие данные и ассеты остаются. Модули и сборщик получают Bridge 1.','restore':'Восстановление в отдельную папку из Shared/backups'}
def register(p,q):
 with lock(p):
  result=plan(p)
  if not q.get('confirm'):return result
  require(q['revision']==revision(p),'Конфликт ревизии')
  with tempfile.TemporaryDirectory() as temp:
   tmp=Path(temp)/'copy';shutil.copytree(p,tmp)
   files={k:under(HERE/'upgrade',k).read_bytes() for k in result['files'] if k!='index.html'}
   m=json.loads(files['sancr-project.json']);m['migrations']=['register34'];files['sancr-project.json']=enc(m)
   write_many(tmp,files);run(tmp,['python','tools/build.py'])
   r=inspect(tmp)[0];require(not r['blocked'],'Проверка после миграции не прошла')
   run(tmp,['node','tests/all.cjs'])
   files['index.html']=(tmp/'index.html').read_bytes()
   result['backup']=backup(p).name;require(revision(p)==q['revision'],'Конфликт при регистрации')
   write_many(p,files);atomic(LOG/(now()+'-migration.json'),enc(result))
  return result
