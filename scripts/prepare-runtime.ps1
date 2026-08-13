$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $PSScriptRoot
$runtimeRoot = Join-Path $projectRoot 'build\runtime'
$installersDir = Join-Path $runtimeRoot 'installers'
$downloadsRoot = Join-Path $projectRoot 'work\runtime-downloads'
New-Item -ItemType Directory -Force -Path $installersDir, $downloadsRoot | Out-Null

# Pinned for reproducible releases. Update URL, version, checksum and notices
# together after reviewing the official LibreOffice release.
$version = '26.2.5'
$fileName = "LibreOffice_${version}_Win_x86-64.msi"
$url = "https://download.documentfoundation.org/libreoffice/stable/$version/win/x86_64/$fileName"
$sha256 = 'f15ba07bfcb0186986cf3171063506f5d207c11f8cc051ba0d135209e9e915f9'
$download = Join-Path $downloadsRoot $fileName
$destination = Join-Path $installersDir $fileName

Write-Host "Preparing LibreOffice $version runtime..."
if (-not (Test-Path $download)) {
  & curl.exe -L --fail --retry 3 --output $download $url
  if ($LASTEXITCODE -ne 0) { throw 'LibreOffice download failed.' }
}

$actual = (Get-FileHash $download -Algorithm SHA256).Hash.ToLowerInvariant()
if ($actual -ne $sha256) {
  throw "LibreOffice checksum mismatch. Expected $sha256, received $actual."
}
Copy-Item -LiteralPath $download -Destination $destination -Force
Write-Host "Verified runtime: $destination"
