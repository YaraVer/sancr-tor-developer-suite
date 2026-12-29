from pathlib import Path
import json
data=Path(__file__).resolve().parents[1]/'data'
maps={}
def room(id,title,w,h,spawn,style='room',tile=1):
 global m
 m=maps[id]=dict(id=id,title=title,w=w,h=h,spawn=spawn,style=style,tile=tile,objects=[],walls=[])
def obj(asset,x,y,width=80,id='',label='',cells=None,z=0,solid=True,flip=False):
 o=dict(asset=asset,x=x,y=y,width=width,id=id,label=label,z=z,solid=solid,flip=flip)
 if cells:o['cells']=cells
 m['objects'].append(o)
def npc(id,x,y,dir=1):
 obj('@'+id,x,y,80,id,chars[id]['name']);m['objects'][-1]['dir']=dir
def wall(a,side,n,w=75,z=0,id='',label=''):
 m['walls'].append(dict(asset=a,side=side,n=n,width=w,z=z,id=id,label=label))
 if id:obj('',n if side=='r' else 0,n if side=='l' else 0,0,id,label,solid=False)
def bed(id,label):obj('bed',2.45,2.7,175,id,label,[[2,0],[2,1],[2,2],[2,3]])
def bedroom(char):
 room(char+'_room','Комната '+{'charles':'Шарля','celestina':'Селестины','katarina':'Катарины'}[char],9,9,[4,4,2])
 wall('wooden_door','l',6,91,0,'room_door' if char=='charles' else 'back_corridor','В коридор')
 wall('shutter_window','r',5,76,.8)
 wall('wall_banner','l',2.3,55,1.45)
 for s,n in [('r',3.4),('r',6.5),('l',7.6)]:wall('wall_sconce',s,n,41,1.34)
 bed('bed_charles' if char=='charles' else 'rest' if char=='celestina' else '', 'Шарль' if char=='charles' else 'Прилечь')
 obj('bedside_cabinet',3,0,50);obj('floor_candlestick',1,1,39)
 obj('wardrobe',0,1,81,cells=[[0,0],[0,1]]);obj('bookshelf',0,3.55,77,cells=[[0,3],[0,4]]);obj('room_chest',1,7,85,'chest' if char=='charles' else '','Сундук Шарля',flip=True)
 obj('writing_desk',7,2,122,'table_potion' if char=='charles' else '','Лечебное зелье',[[7,1],[7,2],[7,3]])
 obj('chair',6,3,44);obj('washstand',7,0,78)
 obj('room_rug',4,4.7,300,solid=False)
 obj('barrel',7,6,56);obj('crate',8,6,66);obj('floor_candlestick',6,7,40)
 if char=='katarina':npc('katarina',3,4,0)
chars=json.loads((data/'characters.json').read_text())
bedroom('charles')
bedroom('celestina');bedroom('katarina')
room('corridor_2f','Второй этаж',10,10,[2,3,0],tile=0);m['carpet']=True
for s,ls in [('l',[('charles','Шарля'),('katarina','Катарины'),('celestina','Селестины')]),('r',[('pyrokar','Пирокара'),('aylin','Айлин'),('iledai','Иледэй')])]:
 for n,(a,b) in enumerate(ls):wall('wooden_door',s,1+3*n,86,0,'door_'+a,'Комната '+b)
 for n in (2.5,5.5,8.5):wall('wall_sconce',s,n,36,1.3)
obj('#11',8,8,124,'stairs_down','В таверну');obj('floor_candlestick',1,8,43)
room('hall_1f','Последний Приют',17,17,[8,7,0],'hall',1);m['carpet']=True
for s in ('l','r'):
 for i in ([1,5,11,13] if s=='r' else [1,5,9,13]):wall('wall_banner' if i%3==0 else 'shutter_window',s,i,68,1)
 for i in ([3,6.35,9.7] if s=='r' else [3,7,11,15]):wall('wall_sconce',s,i,40,1.35)
wall('wooden_door','r',15,96,0,'kitchen_door','На кухню')
obj('#11',1,1,132,'stairs_up','На второй этаж');obj('#11',15,14,132,'stairs_cellar','В подвал')
obj('#7',8,16,128,'front_door','В лагерь беженцев')
obj('#14',8,0,139,'hearth','Очаг',[[7,0],[8,0],[9,0]],flip=True)
for x in [2,5,11,14]:
 for y in (4,8,12):
  obj('#12',x,y,104)
  for a,b in [(0,1),(0,-1),(1,0),(-1,0)]:obj('inn_chair',x+a,y+b,37,flip=a<0 or b>0)
obj('#13',4,15,162,'counter','Прилавок Геррика',[[3,15],[4,15],[5,15]])
for a,x,y,d in [('tan',6,13,2),('bronn',7,11,3),('pyrokar',10,6,1),('xand',12,10,1),('herrick',3,14,0),('tardin',5,6,0),('grudo',3,6,0),('balin',13,2,1),('dvalin',15,2,1),('minzen',11,14,1),('katarina',7,6,0)]:
 npc(a,x,y,d)
 if a=='katarina':m['objects'][-1]['until']='talkedKatarina'
room('kitchen','Кухня',8,7,[4,4,0]);wall('wooden_door','l',4,85,0,'back_hall','В зал')
obj('#14',2,0,137,cells=[[1,0],[2,0],[3,0]],flip=True);obj('bookshelf',5,0,94,'shelf_ingredients','Припасы',[[5,0],[6,0]],flip=True);obj('washstand',0,1,88);obj('#12',5,4,133);obj('barrel',6,2,74)
room('cellar','Холодный подвал',10,9,[4,4,3],'cellar',0);obj('#11',1,6,125,'stairs_hall','В таверну')
for x in (1,3,5,7):
 for y in (1,7):obj('barrel' if y==1 else 'crate',x,y,70)
obj('barrel',7,4,92,'cold_cellar','Подготовить бочонки');obj('floor_candlestick',4,1,42);obj('wardrobe',0,3,90,cells=[[0,2],[0,3]])
def snow():
 for x,y in [(0,2),(2,0),(0,7),(9,1),(8,9),(3,9),(0,9)]:obj('#0',x,y,152)
 obj('#1',6,0,123);obj('#1',9,7,119)
room('refugee_camp','Лагерь беженцев',10,10,[4,5,1],'winter',3);snow()
obj('#7',1,4,160,'back_to_tavern','В Приют');obj('#15',4,1,186,'market_crates','Торговые ряды');npc('hillmi',6,4)
obj('#2',2,7,164);obj('#9',5,6,60);obj('#11',8,5,138,'mountain_gate','К схрону')
room('hideout','Схрон братьев',10,9,[4,5,3],'crypt',4);obj('#11',1,6,110,'cave_exit','В лагерь')
obj('#5',2,1,173,'ancestor_altar','Алтарь Предков');obj('#3',8,5,166,'road_exit','На дорогу')
for x in [5,6,7,8]:obj('barrel',x,1,68)
obj('barrel',6,2,72,'barrels_hidden','Поменять бочонки');npc('grudo',3,3,0)
room('patrol_road','Горная дорога',10,10,[4,5,0],'winter',3);snow()
obj('#3',3,3,170,'wagon','Телега с бочонками');npc('patrol_guard',6,5);obj('#11',1,6,106,'road_back','В лагерь')
room('fork','Санкр-Тор · Развилка',9,9,[4,5,3],'crypt',4);obj('#7',2,1,182,'charles','Шарль · К выходу');obj('#11',7,2,150,'celestina','Селестина · В глубину');obj('#9',4,1,67)
for i,e in enumerate(json.loads((data/'episodes.json').read_text())['episodes']):
 room(e['id'],e['location'],10,10,[4,5,3],'winter' if i<2 else 'crypt',3 if i<2 else 4)
 if i<2:snow()
 else:
  for x,y in [(1,1),(1,7),(8,1),(8,7)]:obj('#6',x,y,87)
 a=[9,7,4,4,4,8,6,10,10,7][i]
 obj('#'+str(a),5,2,180 if a!=9 else 70,'advance','Продолжить путь')
 obj('#9',2,4,61);obj('#9',7,4,61)
 npc('tan',5,6,3);npc('bronn' if i!=3 else 'pyrokar',3,6,3)
 for o in m['objects'][-2:]:o['id']=''
 if i in (5,6,7,8,9):obj('#8' if i in (5,9) else '#10',6,7,132)
 if i in (7,8,9):npc("zereks",7,1,1);m["objects"][-1]["id"]=""
for i,b in enumerate(json.loads((data/'battles.json').read_text())['maps']):
 room(b['id'],b['title'],9,8,[2,4,0],'winter' if i==0 else 'crypt',3 if i==0 else 0)
 for x,y in [(4,2),(4,5),(0,0),(8,0),(0,7),(8,7)]:obj('#1' if not i else '#6',x,y,78)
 obj(['#3','#4','#8'][i],3,0,145)
 m['allies']=[[2,4],[2,3],[1,5]];m['foes']=[[6,3],[6,4],[7,5]]
tr=json.loads((data/'transitions.json').read_text())
tr['corridor_2f']['door_katarina']['map']='katarina_room'
tr['katarina_room']={'back_corridor':{'map':'corridor_2f'}}
tr['celestina_room'].pop('rest_celestina',None);tr['corridor_2f'].pop('attic_door',None)
for name,edges in tr.items():
 for key,v in edges.items():
  v.update(source=name,trigger=key)
  if 'map' in v:
   v.update(spawn=maps[v['map']]['spawn'],require={'room_door':'prologue1Complete','stairs_down':'prologue2Complete','mountain_gate':'letterReceived','road_exit':'kegsSwapped'}.get(key),setFlag='entered_'+v['map'])
   if v['map']=='corridor_2f':v['spawn']=[7 if name=='hall_1f' else 1,{'charles_room':1,'katarina_room':4,'celestina_room':7}.get(name,8),0]
for k,v in [('transitions',tr),('maps',maps)]:(data/(k+'.json')).write_text(json.dumps(v,ensure_ascii=False,indent=1))
import scene34
