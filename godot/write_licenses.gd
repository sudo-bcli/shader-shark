extends SceneTree

# Export the notices built into the installed engine, alongside the Web build.
func _initialize():
	var root := ProjectSettings.globalize_path("res://").path_join("../docs").simplify_path()
	var out := FileAccess.open(root.path_join("godot-license.txt"), FileAccess.WRITE)
	if not out:
		push_error("Cannot write engine notices: " + error_string(FileAccess.get_open_error()))
		quit(1)
		return
	out.store_line("Godot Engine " + Engine.get_version_info().string)
	out.store_line(Engine.get_license_text())
	out.store_line("\nComponent notices")
	out.store_line("=================")
	for component in Engine.get_copyright_info():
		out.store_line("\n" + component.name)
		for part in component.parts:
			out.store_line("Files: " + ", ".join(part.files))
			for holder in part.copyright:
				out.store_line("Copyright " + holder)
			out.store_line("License: " + part.license)
	var licenses := Engine.get_license_info()
	out.store_line("\nLicense texts")
	out.store_line("=============")
	for license in licenses:
		out.store_line("\n" + license)
		out.store_line(licenses[license])
	out.flush()
	var result := out.get_error()
	out.close()
	quit(0 if result == OK else 1)
