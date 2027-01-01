extends Node3D
# A native spatial projection. No HTML or JavaScript is evaluated here.
var model: Dictionary
var area := 0
var scene: Node3D
var actor := CharacterBody3D.new()
var camera := Camera3D.new()
var label := Label.new()
var blocks := 0
var distance := 10.0

func _ready() -> void:
 model = JSON.parse_string(FileAccess.get_file_as_string("res://world.json"))
 add_child(actor)
 var shape := CollisionShape3D.new()
 var capsule := CapsuleShape3D.new()
 capsule.radius = 0.19
 capsule.height = 0.78
 shape.shape = capsule
 actor.add_child(shape)
 var body := MeshInstance3D.new()
 var mesh := CylinderMesh.new()
 mesh.top_radius = 0.16
 mesh.bottom_radius = 0.18
 mesh.height = 0.78
 body.mesh = mesh
 body.material_override = material(Color("8cf3dd"))
 actor.add_child(body)
 add_child(camera)
 camera.current = true
 var light := DirectionalLight3D.new()
 light.rotation_degrees = Vector3(-65,-25,0)
 light.light_energy = 1.15
 add_child(light)
 var env := Environment.new()
 env.background_mode = Environment.BG_COLOR
 env.background_color = Color("101818")
 env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
 env.ambient_light_color = Color.WHITE
 env.ambient_light_energy = 0.46
 camera.environment = env
 var hud := CanvasLayer.new()
 add_child(hud)
 hud.add_child(label)
 label.position = Vector2(18,16)
 label.add_theme_color_override("font_color", Color("ffe6aa"))
 load_area(0)
 if "--test-grid" in OS.get_cmdline_user_args():
  for i in [0,1]:
   load_area(i)
   assert(blocks > 10)
   assert(model.levels[i].size() == 30)
   assert(model.levels[i][int(actor.position.z)][int(actor.position.x)] != "#")
   print("GRID OK ",i," bodies ",blocks," start ",actor.position)
  get_tree().quit()

func material(tint:Color) -> StandardMaterial3D:
 var m := StandardMaterial3D.new()
 m.albedo_color = tint
 return m

func box_at(p:Vector3, size:Vector3, mat:Material) -> void:
 var obj := StaticBody3D.new()
 var mesh := BoxMesh.new()
 var visual := MeshInstance3D.new()
 var collision := CollisionShape3D.new()
 var shape := BoxShape3D.new()
 shape.size = size
 mesh.size = size
 visual.mesh = mesh
 visual.material_override = mat
 collision.shape = shape
 obj.add_child(collision)
 obj.add_child(visual)
 scene.add_child(obj)
 obj.position = p
 blocks += 1

func load_area(next_area:int) -> void:
 if scene:
  scene.free()
 scene = Node3D.new()
 add_child(scene)
 area = next_area
 blocks = 0
 var stone := material(Color("394940"))
 var floor_mat := material(Color("a7845b"))
 var special := material(Color("c8af70"))
 var grid:Array = model.levels[area]
 for z in range(grid.size()):
  var x := 0
  var row:String = grid[z]
  while x < row.length():
   var first := x
   var cell := row[x]
   while x < row.length() and row[x] == cell:
    x += 1
   var wall := cell in ["#","H","R","B","o","Y","Z"]
   var width := x-first
   var pos := Vector3(first+width*0.5, 0.48 if wall else -0.07, z+0.5)
   box_at(pos,Vector3(width,0.96 if wall else 0.14,1),stone if wall else floor_mat if cell=="." else special)
 for item in model.points:
  if item.area != area:
   continue
  var pin := Marker3D.new()
  scene.add_child(pin)
  pin.position = Vector3(item.x,0,item.z)
  pin.set_meta("source_id",item.id)
  pin.set_meta("title",item.title)
  var text := Label3D.new()
  text.text = item.title
  text.pixel_size = 0.0025
  text.billboard = BaseMaterial3D.BILLBOARD_ENABLED
  text.position.y = 0.66
  pin.add_child(text)
 var spawn:Array=model.spawns[area]
 actor.position=Vector3(spawn[0],0.4,spawn[1])
 actor.velocity=Vector3.ZERO
 label.text = str(model.title,"     /     ",area+1,"     ·     WASD   движение     ·     Tab   уровень     ·     колесо   масштаб")
 update_camera()

func update_camera() -> void:
 camera.position = actor.position+Vector3(0,distance,distance*0.52)
 camera.look_at(actor.position)

func _physics_process(delta:float) -> void:
 var movement:=Vector3(float(Input.is_key_pressed(KEY_D))-float(Input.is_key_pressed(KEY_A)),0,float(Input.is_key_pressed(KEY_S))-float(Input.is_key_pressed(KEY_W))).normalized()
 actor.velocity = Vector3(movement.x*3.0,actor.velocity.y-15.0*delta,movement.z*3.0)
 actor.move_and_slide()
 update_camera()

func _unhandled_input(event:InputEvent) -> void:
 if event is InputEventKey and event.pressed and not event.echo and event.keycode==KEY_TAB:
  load_area(1-area)
 if event is InputEventMouseButton and event.pressed:
  if event.button_index==MOUSE_BUTTON_WHEEL_UP:distance=maxf(3.0,distance*0.85)
  if event.button_index==MOUSE_BUTTON_WHEEL_DOWN:distance=minf(42.0,distance*1.17)

