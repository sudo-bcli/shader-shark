extends TextureRect

# Capture Godot's shader diagnostics synchronously, while the candidate is compiled.
class ShaderLog extends Logger:
	var message := ""

	func _log_error(_function, _file, line, code, rationale, _notify, kind, _traces):
		if kind == ERROR_TYPE_SHADER and message.is_empty():
			message = "第 %d 行 · %s" % [line, rationale if rationale else code]


var host
var callbacks := {} # Keep JavaScriptBridge callbacks alive.
var clock_name := ""
var elapsed := 0.0
var tick_interval := 0.0
var playing := true
var uniform_types := {}
var image_texture: ImageTexture


func _ready():
	_set_texture([""])
	if OS.has_feature("web"):
		host = JavaScriptBridge.get_interface("window")
		_bind("gdCompile", _compile)
		_bind("gdParam", _param)
		_bind("gdPlay", _play)
		_bind("gdResetTime", _reset_time)
		_bind("gdTexture", _set_texture)
		host.labReady()


func _bind(key: String, method: Callable):
	callbacks[key] = JavaScriptBridge.create_callback(method)
	host[key] = callbacks[key]


func _compile(args: Array):
	var result := compile_source(str(args[0]))
	host.labCompiled(JSON.stringify(result))


func _error(message: String) -> Dictionary:
	return {"ok": false, "error": message, "uniforms": []}


func compile_source(source: String) -> Dictionary:
	# Ignore comments when locating the declaration. The injected uniform
	# occupies the same line to keep Godot diagnostics aligned with the editor.
	var pattern := RegEx.create_from_string(r"(?s)/\*.*?\*/|//[^\n]*|\b(shader_type\s+canvas_item\s*;)")
	var position := -1
	for found in pattern.search_all(source):
		if found.get_string(1):
			position = found.get_end()
			break
	if position == -1:
		return _error("请声明 shader_type canvas_item; 当前预览仅支持 2D 着色器。")

	var clock := "_lab_clock"
	while source.contains(clock):
		clock += "_"
	var code := source.insert(position, " uniform float %s;" % clock)
	code = RegEx.create_from_string(r"\bTIME\b").sub(code, clock, true)

	var log_capture := ShaderLog.new()
	var shader := Shader.new()
	OS.add_logger(log_capture)
	shader.code = code
	var params := shader.get_shader_uniform_list()
	OS.remove_logger(log_capture)
	if log_capture.message:
		return _error(log_capture.message)
	# The injected clock is present even on shaders without user parameters.
	if not params.any(func(p): return p.name == clock):
		return _error("着色器编译失败，请检查语法。")

	var next := ShaderMaterial.new()
	next.shader = shader
	next.set_shader_parameter(clock, elapsed)
	var controls := []
	uniform_types.clear()
	for info in params:
		if info.name == clock:
			continue
		var value = RenderingServer.shader_get_parameter_default(shader.get_rid(), info.name)
		var descriptor := describe(info, value)
		if not descriptor.is_empty():
			controls.append(descriptor)
			uniform_types[info.name] = info.type
	clock_name = clock
	material = next
	return {"ok": true, "error": "", "uniforms": controls}


func describe(info: Dictionary, value) -> Dictionary:
	var row := {"name": info.name}
	match info.type:
		TYPE_FLOAT:
			row.type = "float"
			row.value = value if value != null else 0.0
		TYPE_INT:
			row.type = "int"
			row.value = value if value != null else 0
		TYPE_BOOL:
			row.type = "bool"
			row.value = value if value != null else false
		TYPE_COLOR:
			var rgb: bool = info.hint == PROPERTY_HINT_COLOR_NO_ALPHA
			var color: Color = value if value != null else Color.BLACK
			row.type = "vec3" if rgb else "vec4"
			row.color = true
			row.value = [color.r, color.g, color.b]
			if not rgb:
				row.value.append(color.a)
		TYPE_VECTOR2, TYPE_VECTOR3, TYPE_VECTOR4:
			var size: int = {TYPE_VECTOR2: 2, TYPE_VECTOR3: 3, TYPE_VECTOR4: 4}[info.type]
			row.type = "vec%d" % size
			row.value = []
			for i in size:
				row.value.append(value[i] if value != null else 0.0)
		_:
			return {}
	if info.hint == PROPERTY_HINT_RANGE:
		var limits := str(info.hint_string).split_floats(",")
		if limits.size() >= 2:
			row.min = limits[0]
			row.max = limits[1]
		if limits.size() >= 3 and limits[2] > 0:
			row.step = limits[2]
	return row


func _param(args: Array):
	var key := str(args[0])
	if not uniform_types.has(key):
		return
	var value = JSON.parse_string(str(args[1]))
	var kind: int = uniform_types[key]
	match kind:
		TYPE_INT, TYPE_FLOAT:
			if typeof(value) not in [TYPE_INT, TYPE_FLOAT]:
				return
			if kind == TYPE_INT:
				value = int(value)
		TYPE_BOOL:
			if typeof(value) != TYPE_BOOL:
				return
		TYPE_COLOR, TYPE_VECTOR2, TYPE_VECTOR3, TYPE_VECTOR4:
			if not value is Array or not value.all(func(v): return typeof(v) in [TYPE_FLOAT, TYPE_INT]):
				return
			match kind:
				TYPE_COLOR:
					if value.size() not in [3, 4]:
						return
					value = Color(value[0], value[1], value[2], value[3] if value.size() == 4 else 1.0)
				TYPE_VECTOR2:
					if value.size() != 2:
						return
					value = Vector2(value[0], value[1])
				TYPE_VECTOR3:
					if value.size() != 3:
						return
					value = Vector3(value[0], value[1], value[2])
				TYPE_VECTOR4:
					if value.size() != 4:
						return
					value = Vector4(value[0], value[1], value[2], value[3])
	material.set_shader_parameter(key, value)


func _play(args: Array):
	playing = bool(args[0])


func _reset_time(_args: Array):
	elapsed = 0.0
	if material:
		material.set_shader_parameter(clock_name, elapsed)


func _process(delta: float):
	if playing and material:
		elapsed = fmod(elapsed + delta, 3600.0)
		material.set_shader_parameter(clock_name, elapsed)
	if host:
		tick_interval += delta
		if tick_interval >= 0.1:
			tick_interval = fmod(tick_interval, 0.1)
			host.labTick(elapsed, Engine.get_frames_per_second())


func _set_texture(args: Array):
	var url := str(args[0])
	var image := Image.new()
	if url.is_empty():
		image = Image.create(1, 1, false, Image.FORMAT_RGBA8)
		image.fill(Color.WHITE)
	elif url.begins_with("data:image/png;base64,"):
		if image.load_png_from_buffer(Marshalls.base64_to_raw(url.get_slice(",", 1))) != OK:
			return
	elif url.begins_with("data:image/jpeg;base64,"):
		if image.load_jpg_from_buffer(Marshalls.base64_to_raw(url.get_slice(",", 1))) != OK:
			return
	else:
		return
	image_texture = ImageTexture.create_from_image(image)
	texture = image_texture
