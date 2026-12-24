# Optional one-time model installation. No audio or manuscript is uploaded.
$ErrorActionPreference="Stop"
$root=if($env:FRAMEFORGE_AUDIO_ROOT){$env:FRAMEFORGE_AUDIO_ROOT}else{"H:\Frameforge\audio"}
$path=Join-Path $root 'EmotionCritic'
[IO.Directory]::CreateDirectory($path) | Out-Null
$sha="557ba9b4aa8461a60bc7f5c5bd2e34b4de34d4c8ccfa684c438b6cbdc1893c9d"
$tmp=Join-Path $path 'wavlm.safetensors.part'
$dest=Join-Path $path 'wavlm.safetensors'
if(!(Test-Path -LiteralPath $dest)){
 curl.exe --fail --location --retry 3 --silent --show-error -C - -o "$tmp" "https://huggingface.co/3loi/SER-Odyssey-Baseline-WavLM-Multi-Attributes/resolve/00d0e12ba9bf957f5aeea36e8663c8c61cb50ac9/model.safetensors"
 if($LASTEXITCODE -ne 0){throw 'Download failed'}
 if((Get-FileHash -LiteralPath $tmp -Algorithm SHA256).Hash -ne $sha){throw 'Model checksum mismatch'}
 Move-Item -LiteralPath $tmp -Destination $dest
}
if((Get-FileHash -LiteralPath $dest -Algorithm SHA256).Hash -ne $sha){throw 'Invalid weights'}
Write-Output 'Verified local WavLM weights'
