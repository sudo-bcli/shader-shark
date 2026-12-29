param([string] $Godot = "godot")

$ErrorActionPreference = "Stop"
$outputDirectory = Join-Path (Split-Path -Parent $PSScriptRoot) 'docs\engine'
New-Item -ItemType Directory -Force -Path $outputDirectory | Out-Null
& $Godot --headless --path $PSScriptRoot --import
if ($LASTEXITCODE) { throw "Godot import failed ($LASTEXITCODE)" }
& $Godot --headless --path $PSScriptRoot --check-only --script preview.gd
if ($LASTEXITCODE) { throw "Godot GDScript check failed ($LASTEXITCODE)" }
# The debug template keeps detailed diagnostics for user-entered shaders.
& $Godot --headless --path $PSScriptRoot --export-debug Web (Join-Path $outputDirectory 'preview.html')
if ($LASTEXITCODE) { throw "Godot Web export failed ($LASTEXITCODE)" }

& $Godot --headless --path $PSScriptRoot --script write_licenses.gd
if ($LASTEXITCODE) { throw "Godot license export failed ($LASTEXITCODE)" }
& (Join-Path (Split-Path -Parent $PSScriptRoot) 'pack.ps1')
