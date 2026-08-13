$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$smokeRoot = Join-Path $projectRoot 'work\engine-smoke'

Push-Location $projectRoot
try {
  pnpm build
  if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
  $env:LOCALPDF_ENGINE_SMOKE = $smokeRoot
  $electron = Join-Path $projectRoot 'node_modules\electron\dist\electron.exe'
  $process = Start-Process -FilePath $electron -ArgumentList ('"' + $projectRoot + '"') -PassThru -Wait -WindowStyle Hidden
  if ($process.ExitCode -ne 0) { throw "Electron engine smoke test failed with exit code $($process.ExitCode)." }
  $reportPath = Join-Path $smokeRoot 'report.json'
  if (-not (Test-Path $reportPath)) { throw 'Smoke test report was not created.' }
  $report = Get-Content -Raw $reportPath | ConvertFrom-Json
  Get-Content $reportPath
  $failed = @($report | Where-Object { -not $_.ok })
  if ($failed.Count -gt 0) { throw ('Engine smoke tests failed: ' + (($failed | ForEach-Object { $_.toolId }) -join ', ')) }
} finally {
  Pop-Location
}
