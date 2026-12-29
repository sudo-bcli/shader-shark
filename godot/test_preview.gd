extends SceneTree
# Run with godot --headless --path godot --script test_preview.gd.
# One deliberate shader error is printed to verify diagnostics and rollback.
var failed := false

class TestHost:
	var count := 0
	var elapsed := 0.0

	func labTick(seconds, _fps):
		count += 1
		elapsed = seconds


func check(ok: bool, description: String):
	if not ok:
		failed = true
		push_error(description)


func _initialize():
	var preview = preload("res://preview.tscn").instantiate()
	var source := """// shader_type canvas_item;
shader_type canvas_item;
render_mode blend_mix;
uniform float f : hint_range(1., 5., 0.05) = 2.;
uniform vec3 c : source_color = vec3(1.0, 0.2, 0.5);
void fragment() { COLOR = vec4(c, sin(TIME * f)); }"""
	var good: Dictionary = preview.compile_source(source)
	check(good.ok and good.uniforms.size() == 2, "Clock must be hidden")
	if good.ok and good.uniforms.size() == 2:
		var params: Array = good.uniforms
		check(is_equal_approx(params[0].step, 0.05), "Range hint")
		check(params[1].color and params[1].value.size() == 3, "RGB color hint")
		# The headless dummy renderer does not expose shader defaults.
		if DisplayServer.get_name() != "headless":
			check(params[0].value == 2.0 and params[1].value[0] == 1.0, "Uniform defaults")
		var previous: ShaderMaterial = preview.material
		preview._param(["f", "3.5"])
		check(previous.get_shader_parameter("f") == 3.5, "Parameter update")
		preview._process(0.25)
		preview._play([false])
		var host := TestHost.new()
		preview.host = host
		for i in 10:
			preview._process(0.05)
		check(host.count == 5 and host.elapsed == 0.25, "Time callback")
		preview._process(0.25)
		check(previous.get_shader_parameter(preview.clock_name) == 0.25, "Pause")
		preview._reset_time([])
		preview._process(0.1)
		check(host.elapsed == 0.0, "Reset time callback")
		check(previous.get_shader_parameter(preview.clock_name) == 0.0, "Restart")
		var bad: Dictionary = preview.compile_source(source.replace("sin(", "this_is_unknown("))
		check(not bad.ok and "第 6 行" in bad.error, "Error line")
		check(not preview.compile_source("shader_type spatial;").ok, "Unsupported shader")
		check(previous == preview.material, "Previous shader still active")
	preview.free()
	if not failed:
		print("Preview tests passed")
	quit(1 if failed else 0)
