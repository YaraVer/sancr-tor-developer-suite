"""Run in a disposable copy. The external test is opt-in. Usage: python3 -B tests/items51.py [file.html]"""
import sys,tempfile,shutil,subprocess
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Shared'))
import core,inventory51 as inv,html_projects as web
def cases(area,item,variant,extra):
 obj=dict(id='pick51',area=area,x=4,y=4,z=0,kind='pickup',title='Тест',empty='Пусто',rows=[dict(id='first51',item=variant,qty=1)],gold=0,noImage=False,once=True,require='',setFlag='pickedTest')
 box=dict(obj,id='box51',title='Ящик',x=5,kind='container',rows=[dict(id='fruit51',item=item,qty=3)],gold=2,require='pickedTest',setFlag='openedTest')
 return dict(schemaVersion=1,objects=[obj,box],variants=[dict(id=variant,area=area,baseId=item,overrides=extra)])
def native(p):
 st=cases('charles_room','bread','v51',dict(name='Запись',pages='Страница первая',author='Тест',readFlag='readTest',recipe=dict(need='bread',result='honey',amount=2),craftFlag='craftTest'))
 a=core.apply(p,dict(confirm=True,revision=core.revision(p),stock51=st),'MapEditor')
 assert (core.BACK/a['backup']).exists()
 assert core.inspect(p)[1]['stock51']==st
 for k in ('maps','quests','interactions','transitions','items'):
  f='data/'+k+'.json'
  assert (p/f).read_bytes()==(core.DEFAULT/f).read_bytes()
 subprocess.run(['node','tests/launch.cjs',str(Path(__file__).resolve().with_suffix('.js'))],cwd=p,check=True)
 print('Native · OK')
def grid(f):
 files,m,i,s=web.plan(dict(input=str(f.resolve())))
 lib=web.grid_items(i,s)
 print('library',list(lib))
 k=next(iter(lib))
 st=cases(0,k,'v51',dict(name='Предмет 51',a=7))
 for n,o in enumerate(st['objects']):o.update(x=7.5+n*.25,y=11.9)
 s.update(st)
 return web.build(files,m,i,s)[m['entry']]
if __name__=='__main__':
 with tempfile.TemporaryDirectory() as t:
  root=Path(t);core.BACK=root/'backup'
  p=root/'Проверка'
  shutil.copytree(core.DEFAULT,p)
  native(p)
 if len(sys.argv)>1:assert b'FieldRules51' in grid(Path(sys.argv[1]))
