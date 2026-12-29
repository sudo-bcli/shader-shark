$ErrorActionPreference = 'Stop'
$engine = Join-Path $PSScriptRoot 'docs\engine'
$raw = Join-Path $PSScriptRoot 'build'
New-Item -ItemType Directory -Force -Path $raw | Out-Null
foreach ($file in 'preview.wasm','preview.html','preview.png') {
    if (Test-Path -LiteralPath (Join-Path $engine $file)) {
        Move-Item -LiteralPath (Join-Path $engine $file) -Destination (Join-Path $raw $file) -Force
    }
}
# Serve pre-compressed Wasm on static hosts without custom headers.
$inputFile = [IO.File]::OpenRead((Join-Path $raw 'preview.wasm'))
$outputFile = [IO.File]::Create((Join-Path $engine 'preview.bin'))
$gzip = [IO.Compression.GZipStream]::new($outputFile, [IO.Compression.CompressionLevel]::Optimal)
try { $inputFile.CopyTo($gzip) }
finally { $gzip.Dispose(); $outputFile.Dispose(); $inputFile.Dispose() }
$loaderPath = Join-Path $engine 'preview.js'
$loader = [IO.File]::ReadAllText($loaderPath)
$loader = $loader.Replace('preloader.loadPromise(`${loadPath}.wasm`, size, true)', 'window.loadGodotRuntime(loadPath)')
if (!$loader.Contains('window.loadGodotRuntime(loadPath)')) { throw "Incompatible Godot template" }
[IO.File]::WriteAllText($loaderPath, $loader)
