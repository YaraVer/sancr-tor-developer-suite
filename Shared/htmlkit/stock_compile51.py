"""Expand only the matching Stage 3.4 module signatures during an opt-in build."""
def expand51(root,parts,bridge):
 def splice(key,replacement):
  matches=[(rows,i) for rows in (parts[3:],bridge) for i,s in enumerate(rows) if key in s]
  if len(matches)!=1 or matches[0][0][matches[0][1]].count(key)!=1:raise ValueError('Несовместимый модуль · '+key)
  for rows,start in ((parts,3),(bridge,0)):
   for i in range(start,len(rows)):
    if key in rows[i]:rows[i]=rows[i].replace(key,replacement);return
 splice('ground.className=m.style','if(!battle)html+=WorldItems.render();ground.className=m.style')
 splice('function handler(key){','function handler(key){\n if(WorldItems.action(key))return;')
 splice('function interact(id){','function interact(id){\n if(WorldItems.interact(id))return;')
 splice('actions+=workshop(bagHero,chosen)','actions+=workshop(bagHero,chosen)+WorldItems.options(chosen)')
 for name in ('transfer51','stock51'):
  parts.insert(-1,(root/('src/inventory/'+name+'.js')).read_text(encoding='utf8'))
 return parts,bridge
