param([switch]$Remove)
$ErrorActionPreference = 'Stop'
$name = 'com.storyspindle.reader'
$key = "HKCU:\Software\Google\Chrome\NativeMessagingHosts\$name"
$path = Join-Path $PSScriptRoot "$name.json"
if ((Test-Path $key) -and (Get-Item $key).GetValue('') -ne $path) {
    throw "Another copy of the reader is registered. Unregister that copy first."
}
if ($Remove) {
    if (Test-Path $key) { Remove-Item -LiteralPath $key }
    Write-Host 'Story Spindle Reader unregistered.'
    return
}
$audio = if ($env:FRAMEFORGE_AUDIO_ROOT) { $env:FRAMEFORGE_AUDIO_ROOT } else { 'H:\Frameforge\audio' }
foreach ($file in 'venv\Scripts\python.exe', 'kokoro-v1.0.onnx', 'voices-v1.0.bin') {
    if (!(Test-Path -LiteralPath (Join-Path $audio $file) -PathType Leaf)) {
        throw "Missing $file in $audio"
    }
}
$hostManifest = @{
    name = $name
    description = 'Story Spindle local British speech'
    type = 'stdio'
    path = (Join-Path $PSScriptRoot 'reader.cmd')
    allowed_origins = @('chrome-extension://hbenipmjlicigogaplhbikijghdnaobi/')
} | ConvertTo-Json
[IO.File]::WriteAllText($path, $hostManifest, [Text.UTF8Encoding]::new($false))
if (!(Test-Path $key)) { New-Item -Path $key -Force | Out-Null }
Set-Item -LiteralPath $key -Value $path
if ((Get-Item $key).GetValue('') -ne $path) { throw "Unable to verify registration." }
Write-Host "Registered local speech for this Windows account using $audio."
