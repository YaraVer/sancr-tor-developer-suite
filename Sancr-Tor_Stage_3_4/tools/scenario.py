"""Compile the numbered DOCX transcript. Custom transitions are explicit in graph."""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def write(name,d):(root/'data'/(name+'.json')).write_text(json.dumps(d,ensure_ascii=False,indent=2))
def read(name):return json.loads((root/'data'/(name+'.json')).read_text())
raw={int(k):t.strip() for k,t in (s.split(' ',1) for s in (root/'docs/author.txt').read_text().splitlines() if s.strip())}
def parse(text):
 ref=re.match(r'^\[(\d+)\]\s*–\s*',text)
 if ref:text=text[ref.end():]
 head,_,tail=text.partition('[')
 head=head.strip()
 n=re.match(r'^(\d+)\)\s*',head)
 if n:head=head[n.end():]
 optional=head.startswith('*')
 head=head.lstrip('*').strip()
 step=head.startswith('(') and head.endswith(')')
 if step:head=head[1:-1]
 return dict(text=head.removeprefix('- ').strip(),optional=optional,step=step,exclusive=int(n[1]) if n else None,ref=int(ref[1]) if ref else None,directive=tail.rstrip(']'),end='СЦЕНА ЗАВЕРШЕНА' in text.upper())
def lines(ids,who):
 result=[]
 for i in ids:
  t=parse(raw[i])['text']
  for j,part in enumerate(t.split('|')):
   part=part.strip()
   if not part:continue
   if part[0] in ',.':
    result[-1]['text']+=part[0]
    part=part[1:].strip()
   if not part:continue
   voice='narrator' if i in (31,33,35,51,77,84,95,112,121,129,140) or (i,j) in [(89,1),(93,1),(109,1),(113,1),(115,0),(124,1),(126,1),(130,1),(132,1),(137,1),(137,3),(158,1)] else 'charles' if i in [44,46,48,54,55,56,57,58,60,61,62,86,88,114,141,143,145,151,153,155,159,161,172] else who
   result.append(dict(speaker=voice,text=part,source=i))
 return result
def opt(i,to,cond='',code='',label=None):
 p=parse(raw[i]) if isinstance(i,int) else {}
 return dict(id=str(i),label=label or p.get('text',i),to=to,condition=cond,code=code or ('interest' if p.get('optional') else ''),optional=p.get('optional',False),exclusive=p.get('exclusive'),ref=p.get('ref'))
graph={}
def node(key,who,seq,*choices):
 graph[key]=dict(speaker=who,lines=lines(seq,who),options=list(choices))
def done(to):return opt('Завершить разговор','!'+to)
c='celestina';k='katarina'
node('awake',c,[31,32,33,34,35],opt('Помочь Шарлю','!heal'))
node('healed',c,[37],opt('Подойти к столу','!table'))
node('recover',c,[44,45,46,47,48,49,51,52],opt(53,'memory'),opt(67,'orders'))
node('memory','charles',[54,55,56,57,58,60,61,62],opt(63,'more'),opt(64,'orders'))
node('more','charles',[],opt('Хватит вспоминать','orders'))
graph['more']['lines']=[dict(speaker='charles',text=s) for s in ['Я не считал себя героем. Я знал людей, которые шли за мной, и отвечал за то, чтобы их решение не оказалось напрасным.','Теперь я здесь. Две недели выпали из памяти, а война не остановилась.']]
node('orders',c,[69],opt(70,'reply'),opt(72,'!restRoom'))
node('reply',c,[71],opt(72,'!restRoom'))
node('sleep',c,[77],opt(80,'!slept'))
kopts=[opt(90,'cheer'),opt(92,'paladin'),opt(94,'god'),opt(97,'delain'),opt(102,'future')]
node(k,k,[84,85,86,87,88,89],*kopts)
for key,ids in [('cheer',[91]),('paladin',[93]),('god',[95,96]),('delain',[98,99,100,101])]:node(key,k,ids,*kopts)
node('future',k,[103],opt(104,'mood'))
node('mood',k,[105],opt(106,'around'))
node('around',k,[107,109],done(k))
node('invite',k,[],opt('Пойдём со мной. Нам пригодится твоя помощь.','!join','alone'),done('close'))
node('tan','tan',[112,113,114,115],opt(116,'beer'),opt(118,'!acceptBeer','','help_tan'))
node('beer','tan',[117],opt(118,'!acceptBeer','','help_tan'))
node('tanAgain','tan',[],opt(170,'aboutBronn','bronn','interest'),opt('Передать припасы хирду','!supply','ready'),done('close'))
node('aboutBronn','tan',[171,172,173],done('close'))
node('bronn','bronn',[121,122],opt(123,'angry'),opt(127,'!bronn'))
node('angry','bronn',[124],opt(125,'apology','','relationship_repair'),opt(127,'!bronn'))
node('apology','bronn',[126],done('apologized'))
node('pyrokar','pyrokar',[129,130],opt(131,'home'),opt(136,'fight'),done('pyrokar'))
node('home','pyrokar',[132],opt(134,'listen','','listening'),opt(136,'fight','','business'))
node('listen','pyrokar',[135],done('pyrokar'))
node('fight','pyrokar',[137],done('pyrokar'))
node('xand','xand',[140,141,142,143,144,145,146],opt(147,'yes','pyro'),opt(149,'no'))
for key,i in [('yes',148),('no',150)]:node(key,'xand',[i,151,152,153,154,155,156],opt(157,'potions'))
node('potions','xand',[158,159,160,161,162],opt(163,'thanks','','help_xand'))
node('thanks','xand',[164],done('xand'))
for key in ['tardin','grudo','balin','herrick','hillmi','patrol','hideout_grudo']:
 old=read('dialogues')[key];who=old['speaker'];node(key,who,[])
 n=graph[key];n['lines']=[dict(speaker=('narrator' if key in ['hideout_grudo','patrol'] and i==(1 if key=='patrol' else 0) else who),text=t) for i,t in enumerate(old['lines'])]
 for o in old['choices']:
  a=o['action']
  n['options'].append(opt(a,'!'+a,o.get('condition',''),o.get('layerB',''),o['label']))
 if key in ['grudo','herrick','hideout_grudo']:n['options'].append(done('close'))
node('grudoDoubt','grudo',[],opt('Я подумаю','!accept_raid','','accept_grudo'),done('close'))
graph['grudoDoubt']['lines']=[dict(speaker='grudo',text='Хорошо сказано. Но вдумайся: завтра двадцатка Тана будет держать стену. Подумай, что важнее сейчас.')]
intro=read('intro');intro['opening']=[raw[i] for i in (10,11,12,14,16)];intro['charles_memory']=[r['text'] for r in graph['memory']['lines']];intro['source']='docs/author.txt'
write('intro',intro);write('scenario',graph)
write('directives',{i:parse(t)['directive'] for i,t in raw.items() if '[' in t})
intro['scenes'][1]['description']=raw[77]
intro['scenes'][1]['note']='PSS-10 предъявляется только в исследовательском режиме до пролога по решению автора.'
write('intro',intro)
graph['tanAgain']['options'].insert(-1,opt('retreat','retreat','afterBeer','interest','Как вы отступали?'))
graph['retreat']=dict(speaker='tan',lines=[dict(speaker='tan',text='Отступали не строем, а теми группами, которые ещё могли держаться. У каждого за плечами своя дорога и свои потери. Мы добрались сюда, потому что не бросали тех, кто отставал.')],options=[done('close')])
graph['bronnAgain']=dict(speaker='bronn',lines=[],options=[opt('ancestors','ancestors','','interest','Что угрожает душам Предков?'),done('close')])
graph['ancestors']=dict(speaker='bronn',lines=[dict(speaker='bronn',text='Многие души дварфов и гномов остаются привязаны к земле. Если катакомбы осквернены, опасность касается не только живых.')],options=[done('close')])
graph['tanAgain']['options'][0]['optional']=True
graph['askBrothers']=dict(speaker='dvalin',lines=[dict(speaker='narrator',text='Балин и Двалин в углу таверны.')],options=[opt('balin','balin','','','Поговорить с Балином'),done('close')])
for key in graph:
 for o in graph[key]['options']:
  if o['id']=='134':o['optional']=False
write('scenario',graph)
graph['invite']['options'].insert(1,opt('stones','!stones','','','Сыграть в «Камешки»'))
write('scenario',graph)
# Keep authored lines verbatim. Navigation captions are actions, not spoken text.
for name in ['katarina','cheer','paladin','god','delain']:
 for o in graph[name]['options']:
  if o['id']=='94':o['condition']='heardDeath'
  if o['id']=='97':o['condition']='heardDelain'
graph['bronnAgain']['options'][0]['condition']='heardAncestors'
def gate(key,action,caption,n):
 original=graph[key];dest=key+'Details'
 graph[dest]=dict(speaker=original['speaker'],lines=original['lines'][n:],options=original['options'])
 graph[key]=dict(speaker=original['speaker'],lines=original['lines'][:n],options=[opt(action,dest,'','',caption),done('close')])
gate('tardin','plans','Расспросить о пиве для хирда',1)
gate('grudo','cache','Узнать о рейде и бочонках',1)
write('scenario',graph)

# Later conversations can revisit the four questions without repeating the farewell.
graph['invite']['options'].insert(-1,opt('questions','katTopics','','','Вернуться к вопросам'))
for key in ['katTopics','cheer','paladin','god','delain']:
 target='revisit_'+key
 extra=[dict(o,to='revisit_'+o['to']) for o in graph['katarina']['options'][:4]]
 graph[target]=dict(speaker='katarina',lines=graph[key]['lines'] if key!='katTopics' else [],options=extra+[done('close')])
graph['invite']['options'][-2]['to']='revisit_katTopics'
write('scenario',graph)
