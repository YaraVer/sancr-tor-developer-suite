"""Local editor preferences and lossless 8-bit PNG transport. No game-file writes."""
from core import *
import zlib
ROOT=HERE/'StudioUser'
def handle(q,layout_root=ROOT):
 op=q['op']
 if op=='studioLayout':
  f=layout_root/'layout.json'
  if 'layout' in q:
   o=q['layout']
   require(isinstance(o,dict) and len(enc(o))<8192 and o.get('schema')==1,'Настройки интерфейса')
   if f.exists() and f.read_bytes()!=enc(o):atomic(f.with_suffix('.bak'),f.read_bytes())
   atomic(f,enc(o))
  return load(f) if f.exists() else {}
 if op=='studioDocument':
  key=q['key']
  require(re.fullmatch('[0-9a-f]{64}',key),'Идентификатор документа')
  f=ROOT/'layers'/key[:2]/(key+'.json')
  if 'doc' in q:
   o=q['doc']
   require(o.get('kind')=='SancrPixels' and o.get('schema')==1 and isinstance(o.get('layers'),list) and o['layers'],'Документ слоёв')
   b=enc(o)
   if f.exists() and f.read_bytes()!=b:
    before=f.read_bytes()
    atomic(f.parent/'history'/(sha(before)+'.json'),before)
   atomic(f,b)
  return load(f) if 'doc' not in q and f.is_file() else None
 data=base64.b64decode(q['b64'],validate=True)
 if op=='studioDecode':
  with Image.open(io.BytesIO(data)) as im:
   require(im.format in ['PNG','WEBP','GIF'] and im.width*im.height<=16777216,'Изображение до 16 Мп')
   require(not (im.format=='PNG' and data[24]==16),'PNG 16 бит на канал. Сведение в 8 бит заблокировано.')
   return dict(w=im.width,h=im.height,b64=base64.b64encode(im.convert('RGBA').tobytes()).decode())
 if op=='studioEncode':
  w,h=q['w'],q['h']
  require(type(w)==type(h)==int and min(w,h)>0 and w*h<=16777216,'Размер слоя')
  stream=zlib.decompressobj()
  raw=stream.decompress(data,4*w*h+1)
  require(len(raw)==4*w*h and stream.eof and not stream.unused_data,'Размер RGBA')
  output=io.BytesIO()
  Image.frombytes('RGBA',(w,h),raw).save(output,format='PNG')
  b=output.getvalue()
  return dict(url='data:image/png;base64,'+base64.b64encode(b).decode(),key='studio/'+sha(b)+'.png')
 raise ValueError('Неизвестная операция Studio')
