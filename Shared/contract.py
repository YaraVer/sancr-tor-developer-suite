"""Contract shared by offline builder and desktop adapter. Paths are JSON pointers."""
from pathlib import Path
import re,hashlib,json,base64,struct
def catalog(data):
 out={}
 def visit(v,path,kind):
  if isinstance(v,dict):
   for k,t in v.items():visit(t,path+[k],kind)
  elif isinstance(v,list):
   for i,t in enumerate(v):visit(t,path+[str(i)],kind)
  elif isinstance(v,str) and ('/' not in ''.join(path)) and (
    path[-1] in ('title','subtitle','name','role','description','label','text','outcome','prompt','summary','location','detail','caption') or
    (len(path)==2 and kind=='bios') or (path[-1].isdigit() and path[-2] in ('opening','lines','steps'))):
   out['/'+ '/'.join(path)]=v
 for k in ('scenario','intro','episodes','characters','items','quests','bios','maps','interactions','dialogues','finale','endings'):
  if k in data:visit(data[k],[k],k)
 return out
def bundle(root,data,assets):
 m=json.loads((root/'sancr-project.json').read_text(encoding='utf8'))
 paths=sorted((f for folder in ['data','assets','src','styles','tools'] for f in (root/folder).rglob('*') if f.is_file() and '__pycache__' not in f.parts and f.suffix!='.pyc'),key=lambda f:f.relative_to(root).parts)
 rev=hashlib.sha256()
 for f in paths+[root/'sancr-project.json']:
  rev.update(f.relative_to(root).as_posix().encode()+b'\0'+hashlib.sha256(f.read_bytes()).digest())
 m['sourceHash']=rev.hexdigest()
 c=catalog(data)
 dims={}
 for a in assets:
  b=(root/'assets'/a).read_bytes()
  if b.startswith(b'\x89PNG'):dims[a]=struct.unpack('>II',b[16:24])
 return {'info':m,'keys':list(c),'dimensions':dims},base64.b64encode(json.dumps({'info':m,'text':c},ensure_ascii=False).encode()).decode()
