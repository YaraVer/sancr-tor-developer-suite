"""Independent projects, UTF-16 ranges, ZIP boundaries, stale edit, backup and reimport."""
import sys,tempfile,zipfile,json,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Shared'))
from html_projects import *
from types import SimpleNamespace
def rejects(fn):
 try:fn()
 except ValueError:return
 raise AssertionError('Expected rejection')
with tempfile.TemporaryDirectory() as w:
 d=Path(w);p=d/'Пример'
 p.mkdir()
 files={'index.html':'<title>Тест</title><link rel="stylesheet" href="main.css"><canvas id="view"></canvas><script type=module src="js/app.js"></script>'.encode(),'main.css':b'canvas{background:url(img/a.png)}','img/a.png':b'asset bytes','js/app.js':"import {a} from './other.js'; const hero={name:'🧑',hp:30};function tick(){return hero.hp};".encode(),'js/other.js':b'export const a=3','src/example.ts':b'const hp: number=2;','other.dat':bytes([0,255,1])}
 put(p,files)
 z=d/'исходник.zip';z.write_bytes(zipfiles({'Outer/'+k:v for k,v in files.items()}))
 session=SimpleNamespace(app='SancrKit',p=None)
 def call(op,**args):return handle(session,dict(op=op,**args))
 for t in ['empty','2d','iso','3d','import']:
  q=dict(input=str(z),parent=str(d),folder=t+' проверка',title='Тест',template=t)
  s=call('webPlan',**q)
  assert not s['issues'],s
  folder=call('webImport',**q,stamp=s['stamp'],confirm=True)
  doc=call('webOpen',root=folder)
  ctx=dict(token=doc['token'],revision=doc['revision'])
  x=call('webExport',**ctx)
  assert x['equal']
  if t=='import':assert collect(Path(x['zip']))==files
  print(t,'OK',s['entities'])
 a=next(x for x in doc['model']['entities']if x['file']=='js/app.js'and next(iter(x['fields'].values()))['value']==30)
 import copy
 st=copy.deepcopy(doc['state']);st['patch'][a['id']]={'Значение':41}
 check=call('webCheck',**ctx,state=st)
 new=call('webSave',**ctx,state=st,confirm=True,stamp=check['stamp'])
 rejects(lambda:call('webSave',**ctx,state=st,confirm=True,stamp=check['stamp']))
 ctx.update(revision=new['revision'])
 assert call('webRestore',**ctx,file=new['backup'])==doc['state']
 out=call('webExport',**ctx,bundle=True)
 assert collect(Path(out['zip']))=={**files,'js/app.js':files['js/app.js'].replace(b'30',b'41')}
 after=call('webOpen',root=folder);assert after['state']==st
 q.update(input=str(p),folder='Обновлено')
 (p/'main.css').write_bytes(b'body{}')
 change=call('webRecheck',**ctx,**q);assert change['diff']==['main.css']
 fresh=call('webUpdate',**ctx,**q,stamp=change['stamp'],confirm=True)
 assert call('webOpen',root=fresh)['state']['patch']==st['patch']
 (p/'js/app.js').write_bytes(files['js/app.js'].replace(b'30',b'55'))
 rejects(lambda:call('webRecheck',**ctx,**q))
 rejects(lambda:call('webCheck',**ctx,state=call('webOpen',root=fresh)['state']))
 q.update(input=out['project'],folder='Восстановлен')
 copyname=call('webImport',**q,stamp=call('webPlan',**q)['stamp'],confirm=True)
 cp=call('webOpen',root=copyname)
 assert cp['state']['patch']==st['patch'] and cp['project']['id']!=st['project']
 for key in ['../bad','C:/outside','/root','a\\bad','AUX.txt']:
  with zipfile.ZipFile(z,'w')as f:f.writestr(key,b'x')
  rejects(lambda:collect(z))
 mixed=d/'Смешанный'
 put(mixed,{'index.html':b'html','inner/sancr-project.json':b'{}'})
 rejects(lambda:plan(dict(input=str(mixed))))
 rejects(lambda:outside(Path(folder)/'another'))
 rejects(lambda:outside(HOME/'another'))
 rejects(lambda:outside(mixed/'inner'/'copy'))
 print('PASS: nested project isolation')
 print('PASS: roundtrip, single patch, conflict, restore, update, independent copy and ZIP safety')

