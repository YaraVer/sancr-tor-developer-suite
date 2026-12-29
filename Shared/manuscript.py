"""Offline DOCX reader and conservative authoring suggestions. No paths or external relationships are opened."""
import re,zipfile,io,hashlib,collections,xml.etree.ElementTree as ET
from difflib import SequenceMatcher
W='{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'
def digest(b):return hashlib.sha256(b).hexdigest()
def norm(t):return ' '.join(t.casefold().replace('ё','е').split())
def read_document(name,raw):
 if not raw or len(raw)>12000000:raise ValueError('Нужен непустой документ до 12 МБ')
 ext=name.rsplit('.',1)[-1].lower()
 if ext in ['md','txt']:
  return [dict(raw=x,style='текст',table='',runs=[],number='') for x in raw.decode('utf-8-sig').splitlines()],[]
 if ext!='docx':raise ValueError('Поддерживаются DOCX, TXT, MD')
 warnings=[];rows=[]
 with zipfile.ZipFile(io.BytesIO(raw)) as z:
  names=z.namelist()
  if len(names)>2000 or len(names)!=len(set(names)) or any('vbaproject' in x.lower() for x in names):raise ValueError('Некорректный архив или макрос')
  def part(key):
   if z.getinfo(key).file_size>6000000:raise ValueError('Слишком большой XML')
   xml=z.read(key)
   if b'\0' in xml or re.search(br'<!\s*(DOCTYPE|ENTITY)',xml,re.I):raise ValueError('DTD и сущности недопустимы')
   return ET.fromstring(xml)
  def val(x,path):
   y=x.find('/'.join(W+k for k in path.split('/')))
   return y.get(W+'val','') if y is not None else ''
  lists={};counter=collections.Counter()
  if 'word/numbering.xml' in names:
   ns=part('word/numbering.xml')
   for n in ns.findall(W+'num'):
    for ab in ns.findall(W+'abstractNum'):
     if ab.get(W+'abstractNumId')==val(n,'abstractNumId'):
      for l in ab.findall(W+'lvl'):
       lists[n.get(W+'numId'),l.get(W+'ilvl')]=(val(l,'numFmt'),val(l,'lvlText'),int(val(l,'start') or 1))
  body=part('word/document.xml').find(W+'body')
  if body is None:raise ValueError('Нет основного текста Word')
  if any(k.startswith(('word/media/','word/comments','word/footnotes','word/header')) for k in names):warnings.append('Рисунки, колонтитулы, комментарии и сноски не импортированы. Сверьте оригинал.')
  def walk(parent,where='',depth=0):
   if depth>20:raise ValueError('Слишком глубокая вложенность')
   for i,x in enumerate(parent):
    tag=x.tag.split('}')[-1]
    if tag in ('tbl','tr','tc','sdt','sdtContent','ins','customXml'):walk(x,where+'/'+tag+str(i+1),depth+1)
    if tag!='p':continue
    runs=[];text=''
    for r in x.iter(W+'r'):
     seg=''.join((v.text or '') if v.tag==W+'t' else '\t' if v.tag==W+'tab' else '\n' if v.tag in (W+'br',W+'cr') else '' for v in r)
     if not seg:continue
     props=r.find(W+'rPr')
     attrs={} if props is None else {v.tag.split('}')[-1]:v.get(W+'val','1') for v in props}
     runs.append([len(text),len(seg),attrs]);text+=seg
    number='';pair=(val(x,'pPr/numPr/numId'),val(x,'pPr/numPr/ilvl') or '0')
    if pair[0]:
     fmt,pattern,start=lists.get(pair,('','',1));counter[pair]+=1
     number=pattern.replace('%'+str(int(pair[1])+1),str(start+counter[pair]-1)) if fmt=='decimal' else '•'
    rows.append(dict(breaks=[v.get(W+'type','line') if v.tag==W+'br' else 'renderedPage' for v in x.iter() if v.tag in (W+'br',W+'lastRenderedPageBreak')],raw=text,style=val(x,'pPr/pStyle'),table=where,runs=runs,number=number))
  walk(body)
  if any(r['table'] for r in rows):warnings.append('Содержимое таблиц разобрано по ячейкам. Сверьте строки и объединённые ячейки вручную.')
  if any(r['breaks'] for r in rows):warnings.append('Явные разрывы сохранены. Печатные номера страниц зависят от разметки Word.')
  if body.find('.//'+W+'del') is not None:warnings.append('Удалённые фрагменты в режиме исправлений исключены. Сверьте историю правок.')
 return rows,warnings
def classify(s):
 for k,pat in [('этап квеста',r'этап|шаг задания'),('предмет',r'предмет|инвентар'),('секция',r'секци|раздел'),('условие',r'если|услов|доступн'),('флаг','флаг|flag'),('обучение','обуч|tutorial'),('опрос','опрос|псс|pss'),('квест','квест|задани'),('завершение','заверш|закончи'),('переход','переход|перейти|ведёт|далее|пропуст'),('диалог','диалог|реплик|ответ'),('локация','локац'),('сцена','сцен|эпизод'),('последствие','позже|впоследствии|последств')]:
  if re.search(pat,s,re.I):return k
 return 'Требует классификации'
def parse(name,raw,d,ledger):
 rows,warnings=read_document(name,raw)
 if len(rows)>4000 or sum(len(x['raw']) for x in rows)>600000:raise ValueError('Разделите документ по главам')
 chars={}
 for k,c in d['characters'].items():
  for a in {k,norm(c['name']),norm(c['name']).split()[0]}:chars.setdefault(a,set()).add(k)
 lines=[]
 for k,s in d['scenario'].items():
  for i,r in enumerate(s.get('lines',[])):lines.append((k,i,r))
 for s in d['episodes']['episodes']:
  for i,r in enumerate(s['beats']):lines.append((s['id'],i,r))
 index=collections.defaultdict(list);buckets=collections.defaultdict(set)
 for n,(k,i,r) in enumerate(lines):
  txt=norm(r['text']);index[txt].append(n)
  for word in set(re.findall(r'\w{5,}',txt)):buckets[word].add(n)
 section_hint=[];episode_hint=''
 sections=[(ep,i,x) for ep,e in d.get('book',{}).get('episodes',{}).items() for i,x in enumerate(e['sections'])]
 results=[];used=collections.Counter();legend=False;dialog=False;section='';anchor='';group='';in_note=False
 for no,b in enumerate(rows,1):
  rawline=b['raw'];s=rawline.strip()
  if not s:continue
  key='p_'+digest(norm(s).encode())[:24];used[key]+=1;key+='_'+str(used[key])
  if re.match('синтаксические обозначения',s,re.I):legend=True
  hidden=[];public=''
  for j,part in enumerate(re.split(r'(\[|\])',s)):
   if part=='[':in_note=True
   elif part==']':in_note=False
   elif in_note and part:hidden.append({'kind':classify(part),'text':part})
   else:public+=part
  text=public.strip();role='narrator';kind='Повествование';why=[];confidence='низкая';candidate=[];num='';optional=False;direct=False;matches=[];pos=-1
  if legend:
   kind='Синтаксис';text='';in_note=False
   if re.match('конец синтакс',s,re.I):legend=False
  elif re.match(r'\[?сцена завершена\b',s,re.I):kind='Чекпоинт';text='';dialog=False
  elif re.match(r'\[?новая реплика диалога с персонажем',s,re.I):kind='Условная реплика';text=''
  elif re.match(r'^\[?(?:(?:пролог|эпизод \w+)[. ]+)?(?:сцена|локация|эпизод)\b|^#{1,5} |^введение\.?$|^описание:',s,re.I) or re.match(r'heading|заголовок',b['style'],re.I):
   kind='Структура';section=s;dialog=False;text='';group='';anchor=''
   m=re.search(r'\bE(10|[1-9])\b|эпизод\s+(\d+)',s,re.I)
   if m:anchor='E'+(m[1] or m[2])
  elif not text.strip('. '):kind='Инструкция';text=''
  else:
   label=re.match(r'^([А-ЯЁA-Zа-яёa-z_][\w .-]{0,38}?)\s*[:：]\s*(.+)',text,re.S)
   if label:
    a=chars.get(norm(label[1]),set());role=next(iter(a)) if len(a)==1 else ''
    why.append('Подпись '+label[1]);text=label[2];kind='Диалог';dialog=True;group=''
   if norm(text) in chars and not label:kind='Персонаж';text='';dialog=True
   marker=re.match(r'^(\d+)\)\s*(.+)',text,re.S)
   auto=re.fullmatch(r'(\d+)\)',b['number'])
   if marker or auto:
    num=(marker or auto)[1]
    if marker:text=marker[2]
    if not dialog:kind='Список';why.append('Нет общей реплики')
   optional=text.startswith('*');text=text.lstrip('*').strip() if optional else text
   paren=text.startswith('(') and text.endswith(')')
   action=bool(re.match(r'\((девушка|юноша|мужчина|женщина|пауза|улыба|кива|шарль |она |он )',text,re.I))
   if (num and dialog or optional or paren and not action and (hidden or dialog and len(text)<65)) and kind!='Список':
    kind='Вариант';direct=paren;dialog=True
    if paren:text=text[1:-1].strip()
    if not group or num=='1':group='group_'+key[:10]
    why.append('Взаимоисключение' if num else 'Необязательная тема' if optional else 'Нужно указать цель')
   elif paren:kind='Ремарка';why.append('Проверьте контекст скобок')
   elif text.startswith(('— ','– ')) and not label:role='';kind='Диалог';dialog=True
   if kind in ['Диалог','Повествование']:
    target=norm(text);matches=index[target]
    if not matches and len(target)>14:
     votes=collections.Counter(n for w in set(re.findall(r'\w{5,}',target)) for n in buckets[w])
     for n,_ in votes.most_common(4):
      orig=norm(lines[n][2]['text'])
      if len(orig)<3*len(target) and SequenceMatcher(None,target[:600],orig[:600]).ratio()>.69:matches.append(n)
    if matches:
     candidate=[dict(scene=lines[n][0],at=lines[n][1],speaker=lines[n][2].get('speaker'),sample=lines[n][2]['text'][:150]) for n in matches[:5]]
     if len(matches)==1:
      anchor,pos,line=lines[matches[0]]
      if not label:role=line.get('speaker','narrator')
      confidence='высокая' if index[target] else 'средняя'
      why.append('Есть в проекте' if index[target] else 'Похожая реплика')
      if role!='narrator':kind='Диалог';dialog=True
     else:why.append('Несколько совпадений')
  if 'ответ' in s.lower() and hidden:dialog=True
  hints=re.findall(r'(?:flag|флаг)\s*[:= ]\s*([a-zA-Z_]\w*)',s,re.I)
  goals=re.findall(r'\bE(?:10|[1-9])\b',s)
  if not why:why.append('Соседняя сцена или заголовок' if anchor else 'Укажите привязку вручную')
  if not role:why.append('Неизвестный говорящий')
  if any('vanish' in r[2] for r in b['runs']):kind='Инструкция';text='';why.append('Скрытый текст Word')
  if any('b' in r[2] or 'i' in r[2] for r in b['runs']):why.append('Есть выделение Word')
  if '|' in text:why.append('Проверьте сегменты и исключите служебные ремарки')
  if b['number'] or b['table']:why.append('Проверьте нумерацию и порядок')
  b['relatedQuests']=[k for k,q in d['quests'].items() if k in s or norm(q['title']) in norm(s)]
  if kind!='Синтаксис':
   mark=re.search(r'(?:эпизод\s*№?\s*|\bE)(\d{1,3})\b',s,re.I)
   if mark or re.search(r'\bпролог\b',s,re.I):
    episode_hint='E'+str(int(mark[1])) if mark else 'E0';section_hint=[]
   label=re.match(r'^\[?\s*(секция|раздел|предмет|квест|задание|этап(?: квеста)?|шаг задания)\b\s*(?:[№#]?\d+)?\s*[.:—-]?\s*(.*)',s,re.I)
   if label:
    kind={'секция':'Секция','раздел':'Секция','предмет':'Предмет','квест':'Квест','задание':'Квест'}.get(label[1].lower(),'Этап квеста')
    text=label[2].strip() if not hidden else ''
    why.append('Сверьте назначение поля перед заменой')
   if kind in ('Секция','Структура'):
    section_hint=[f'{ep}/{i}' for ep,i,x in sections if (x['id'] in s or norm(x['title']) in norm(s)) and (not episode_hint or ep==episode_hint)]
   b['episodeHint']=episode_hint;b['sectionHints']=section_hint
   b['itemHints']=[it['id'] for it in d['items']['items'] if re.search(r'(?<!\w)'+re.escape(it['id'])+r'(?!\w)',s) or norm(it['name']) and norm(it['name']) in norm(s)]
  b['relatedPeople']=[k for k,c in d['characters'].items() if norm(c['name']).split()[0] in norm(s).split()]
  b.update(id=key,paragraph=no,kind=kind,section=section,speaker=role,text=text,segments=text.split('|'),hidden=hidden,confidence=confidence,why=why,candidates=candidate,scene=anchor if len(matches)<2 else '',at=pos,duplicate=key in ledger.get('sources',{}),known=bool(index.get(norm(text))),optional=optional,direct=direct,numbering=num,group=group if kind=='Вариант' else '',flags=hints,goals=goals)
  results.append(b)
 if in_note:warnings.append('Незакрытая квадратная скобка. Проверьте скрытые строки.')
 return dict(file=name,sha256=digest(raw),paragraphs=len(rows),blocks=results,warnings=warnings,counts=dict(collections.Counter(b['kind'] for b in results)))
