extends RefCounted
# Optional v1 records. No stock document is synthesized for projects without placements.
var defs={}
var ledger={}

func setup(m):
 if not FileAccess.file_exists("res://data/stock51.json"):return
 defs=m.read_data("stock51")
 for v in defs.variants:
  var template=m.item_defs[v.baseId].duplicate(true)
  template.slots=m.allowed_slots(v.baseId)
  template.merge(v.overrides,true)
  template.merge({"id":v.id,"initial":0,"optional":true},true)
  m.item_defs[v.id]=template

func valid(value):
 if not value is Dictionary:return false
 if not value:return true
 if not defs:return false
 for section in ["objects","read","crafted"]:
  if not value.get(section) is Dictionary:return false
 for n in value.crafted.values():
  if typeof(n) not in [TYPE_INT,TYPE_FLOAT] or n!=int(n) or n<0:return false
 for n in value.read.values():
  if not n is bool:return false
 for id in value.objects:
  var row=value.objects[id]
  if not row is Dictionary or not row.get("taken") is Dictionary:return false
  for n in row.taken.values():
   if typeof(n) not in [TYPE_INT,TYPE_FLOAT] or n!=int(n) or n<0 or n>999:return false
 return true

func remaining(o):
 var prior=ledger.get("objects",{}).get(o.id,{}).get("taken",{})
 var rows=o.rows.duplicate(true)
 if o.gold:rows.append({"id":"$gold","item":"$gold","qty":o.gold})
 for r in rows:r.qty=int(r.qty)-int(prior.get(r.id,0))
 return rows.filter(func(r):return r.qty>0)

func visible(m):
 var out=[]
 for row in defs.get("objects",[]):
  if row.area!=m.area or (row.require and not m.flags.get(row.require)):continue
  if row.kind=="pickup" and not remaining(row):continue
  var o=row.duplicate()
  if o.get("bind"):
   for target in m.maps[m.area].objects:
    if target.get("id")==o.bind:
     o.x=target.x
     o.y=target.y
  o.label=o.title
  o.stock51=true
  o.solid=Vector2i(o.x,o.y)!=m.tile
  out.append(o)
 return out

func current(m,id):
 for o in visible(m):
  if o.id==id and m.tile.distance_squared_to(Vector2i(o.x,o.y))<=2:return o
 return {}

func take(m,id,key,n):
 var o=current(m,id)
 if not o or n<1 or n!=int(n):return false
 for r in remaining(o):
  if r.id!=key or n>r.qty:continue
  if r.item=="$gold":
   if m.resources.gold+n>999:return false
   m.resources.gold+=n
   m.bag.gold=m.resources.gold
  else:
   if not m.item_defs.has(r.item) or m.bag.get(r.item,0)+n>999 or m.carried.size()+n>3000:return false
   m.grant(r.item,int(n))
  if not ledger:ledger={"objects":{},"read":{},"crafted":{}}
  var counts=ledger.objects.get_or_add(o.id,{"taken":{}}).taken
  counts[key]=counts.get(key,0)+int(n)
  if o.setFlag:m.flags[o.setFlag]=true
  m.quest_step()
  return true
 return false

func draw_on(view):
 var m=view.model
 for o in visible(m):
  var xy=m.iso(o.x,o.y,o.z)
  var path="assets/props/room/room_chest.png" if o.kind=="container" else m.item_defs[o.rows[0].item].get("image","")
  var art=null
  if path and not o.noImage:
   var key=path.trim_prefix("assets/")
   art=view.sprite("res://assets/"+view.studio.images.get(key,key),xy,48,m.depth(o.x,o.y,o.z)+1)
  if not art:
   var label=Label.new()
   label.text=o.title
   label.position=xy-Vector2(45,28)
   label.z_index=3900
   label.mouse_filter=Control.MOUSE_FILTER_IGNORE
   view.get_node("Floor").add_child(label)
  view.hits.push_front([xy,o])

func use(m,uid,action):
 if not defs:return ""
 for obj in m.carried:
  if obj.uid!=uid or obj.owner=="chest":continue
  var it=m.item_defs[obj.id]
  if not ledger:ledger={"objects":{},"read":{},"crafted":{}}
  if action=="read" and it.get("pages"):
   ledger.read[it.id]=true
   if it.get("readFlag"):m.flags[it.readFlag]=true
   m.quest_step()
   return it.name+"\n"+it.get("author","")+"\n\n"+it.pages
  if action=="craft" and it.has("recipe"):
   var rule=it.recipe
   var pool=m.carried.filter(func(v):return v.id==rule.need and v.owner!="chest" and not v.slot and not v.get("enchant"))
   if pool.size()<rule.amount or m.bag.get(rule.result,0)>=999:return "Недостаточно материалов или места."
   for entry in pool.slice(0,int(rule.amount)):m.carried.erase(entry)
   m.bag[rule.need]-=int(rule.amount)
   m.grant(rule.result)
   if it.get("craftFlag"):m.flags[it.craftFlag]=true
   ledger.crafted[it.id]=ledger.crafted.get(it.id,0)+1
   m.quest_step()
   return "Создано · "+m.item_defs[rule.result].name
 return ""
