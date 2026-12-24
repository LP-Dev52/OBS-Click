$ErrorActionPreference = 'Stop'

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootDir = Split-Path -Parent $scriptDir
$payloadZip = Join-Path $scriptDir 'obs-click-payload.zip'
$outExe = Join-Path $rootDir 'OBS-Click-Setup.exe'
$logoPath = Join-Path $rootDir 'assets\logo.jpg'
$csPath = Join-Path $scriptDir 'Installer.cs'
$csc = 'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'

if (-not (Test-Path $csc)) {
  throw "Compilador C# não encontrado em $csc"
}

if (Test-Path $payloadZip) { Remove-Item $payloadZip -Force }

# Empacota apenas os arquivos necessários para o plugin rodar no OBS
$tempStage = Join-Path $scriptDir '_stage'
if (Test-Path $tempStage) { Remove-Item $tempStage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $tempStage | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $tempStage 'assets') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $tempStage 'css') | Out-Null
New-Item -ItemType Directory -Force -Path (Join-Path $tempStage 'js') | Out-Null

Copy-Item (Join-Path $rootDir 'obs-click.html') $tempStage
Copy-Item (Join-Path $rootDir 'config.html') $tempStage
Copy-Item (Join-Path $rootDir 'obs-click.lua') $tempStage
Copy-Item (Join-Path $rootDir 'assets\logo.jpg') (Join-Path $tempStage 'assets')
Copy-Item (Join-Path $rootDir 'css\theme.css') (Join-Path $tempStage 'css')
Copy-Item (Join-Path $rootDir 'js\*.js') (Join-Path $tempStage 'js')

Add-Type -AssemblyName System.IO.Compression.FileSystem
[System.IO.Compression.ZipFile]::CreateFromDirectory($tempStage, $payloadZip, [System.IO.Compression.CompressionLevel]::Optimal, $false)
Remove-Item $tempStage -Recurse -Force

& $csc `
  /nologo `
  /target:winexe `
  /optimize+ `
  /out:"$outExe" `
  /r:System.Windows.Forms.dll `
  /r:System.Drawing.dll `
  /r:System.IO.Compression.dll `
  /r:System.IO.Compression.FileSystem.dll `
  /r:System.Web.Extensions.dll `
  /resource:"$payloadZip,obs_click_payload.zip" `
  /resource:"$logoPath,obs_click_logo.jpg" `
  "$csPath"

if ($LASTEXITCODE -ne 0) {
  throw "Falha ao compilar OBS-Click-Setup.exe"
}

Remove-Item $payloadZip -Force
$info = Get-Item $outExe
Write-Output ("Gerado com sucesso: " + $info.FullName + " (" + $info.Length + " bytes)")
