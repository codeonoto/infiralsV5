# Existing current-user task only; no elevation, key argument, deletion or deployment.
param([Parameter(Mandatory=$true)][string]$NodePath)
$ErrorActionPreference = 'Stop'
try {
  $p7TaskRoot = Split-Path -Parent $PSScriptRoot
  Set-Location -LiteralPath $p7TaskRoot
  if (-not (Test-Path -LiteralPath $NodePath -PathType Leaf)) { throw 'NODE_UNAVAILABLE' }
  & $NodePath (Join-Path $PSScriptRoot 'profile-p7-alert-runner.mjs') --run-once --scheduled
  exit $LASTEXITCODE
} catch { [Console]::Error.WriteLine('P7 alert task failed; raw diagnostics withheld.'); exit 1 }
