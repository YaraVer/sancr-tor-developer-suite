extends SceneTree
# Run in a generated project with a pickup and a container. Input: version 3 HTML,
# one item picked and one of three from the container, within reach of both.
func _initialize():call_deferred("run_test")
func run_test():
 var w=load("res://scenes/World.tscn").instantiate()
 root.add_child(w)
 await process_frame
 var input=FileAccess.get_file_as_string(OS.get_cmdline_user_args()[0])
 var snap=w.Exchange.parse(input)
 assert(snap and snap.stock51)
 w.apply_save(snap)
 var m=w.model
 var o=m.stock.defs.objects[1]
 assert(m.stock.visible(m).size()==1)
 assert(m.stock.remaining(o)[0].qty==2)
 w.render()
 assert(w.hits.any(func(row):return row[1].id==o.id))
 await w.walk_to(w.hits.filter(func(row):return row[1].id==o.id)[0][1])
 await process_frame
 var win=w.get_children().filter(func(node):return node is AcceptDialog and node.visible)[0]
 var list=win.get_child(0).get_child(0)
 var buttons=list.get_children().filter(func(node):return node is Button)
 assert(buttons.size()>=2)
 buttons[1].pressed.emit()
 await process_frame
 assert(m.stock.remaining(o)[0].item=="$gold")
 assert(not m.stock.take(m,o.id,o.rows[0].id,1))
 print("Writing ",OS.get_user_data_dir()," ",w.data().mode)
 assert(w.Store.store(9501,w.data()))
 var saved=w.Store.load_slot(9501)
 w.apply_save(saved)
 assert(w.model.stock.remaining(o)[0].item=="$gold")
 var coded=w.Exchange.encode(w.data())
 assert(coded)
 assert(w.Exchange.parse(coded).stock51.objects[o.id].taken[o.rows[0].id]==3)
 var file=FileAccess.open(OS.get_cmdline_user_args()[1],FileAccess.WRITE)
 file.store_string(coded)
 file.close()
 win.queue_free()
 w.queue_free()
 await process_frame
 await process_frame
 print("GODOT51 OK")
 quit()
