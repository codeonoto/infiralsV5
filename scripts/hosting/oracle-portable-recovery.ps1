$ErrorActionPreference = 'Stop'
$opsRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$pythonBinary = 'C:/Users/onoto/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
$env:PYTHONPATH = 'S:/CoreProjects/infiralsV5/output/oracle-migration-20261026/python-packages'
$archive = Get-ChildItem -LiteralPath (Join-Path $opsRoot 'backups') -Filter 'backup-*.infbackup' -File |
  Sort-Object Name | Select-Object -Last 1
if (-not $archive) { throw 'No encrypted server backup is available to verify.' }
Write-Host 'INFIRALS portable backup recovery key'
Write-Host 'Enter a NEW recovery passphrase twice below (16 or more characters).'
Write-Host 'Keep it in your password manager. Do not paste it in chat.'
Write-Host 'The new encrypted key and backup will be verified before the key is saved.'
& $pythonBinary (Join-Path $PSScriptRoot 'oracle-backup.py') portable-key `
  --source (Join-Path $env:USERPROFILE '.ssh/infirals-oracle-migration-20261026') `
  --dpapi (Join-Path $env:USERPROFILE '.ssh/infirals-oracle-migration-20261026.dpapi') `
  --output (Join-Path $env:USERPROFILE '.ssh/infirals-oracle-backup-portable.pem') `
  --verify-archive $archive.FullName
$resultCode = $LASTEXITCODE
if ($resultCode -eq 0) {
  Write-Host 'Verified encrypted portable key saved in your .ssh folder.'
} else {
  Write-Host 'Export was not completed. The existing recovery key remains available.'
}
Read-Host 'Press Enter to close this window'
exit $resultCode
