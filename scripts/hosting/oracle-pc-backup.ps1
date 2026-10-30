$ErrorActionPreference = 'Stop'
$opsRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$nodeBinary = 'C:/Users/onoto/AppData/Local/Programs/node/node.exe'
$pythonBinary = 'C:/Users/onoto/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
$backupRoot = Join-Path $opsRoot 'backups'
$logRoot = Join-Path $opsRoot 'logs'
New-Item -ItemType Directory -Path $logRoot -Force | Out-Null
$logFile = Join-Path $logRoot 'last-run.log'
try {
  $databaseOutput = & $nodeBinary (Join-Path $PSScriptRoot 'oracle-supabase-pull.mjs') (Join-Path $backupRoot 'supabase') 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'DATABASE_BACKUP_PULL_FAILED' }
  $database = $databaseOutput | ConvertFrom-Json
  if (-not $database.ok -or -not $database.ciphertextOnly) { throw 'DATABASE_BACKUP_PULL_INVALID' }
  $verificationOutput = & $pythonBinary (Join-Path $PSScriptRoot 'oracle-supabase-backup.py') verify-snapshot-dpapi `
    --archive $database.filename `
    --dpapi-source (Join-Path $env:USERPROFILE '.ssh/infirals-oracle-migration-20261026') `
    --dpapi (Join-Path $env:USERPROFILE '.ssh/infirals-oracle-migration-20261026.dpapi') 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'DATABASE_BACKUP_AUTHENTICATION_FAILED' }
  $verification = $verificationOutput | ConvertFrom-Json
  if (-not $verification.verified) { throw 'DATABASE_BACKUP_AUTHENTICATION_FAILED' }
  $mediaOutput = & $pythonBinary (Join-Path $PSScriptRoot 'oracle-backup-pull.py') pull --folder $backupRoot --keep 14 2>$null
  if ($LASTEXITCODE -ne 0) { throw 'MEDIA_BACKUP_PULL_FAILED' }
  $media = $mediaOutput | ConvertFrom-Json
  [IO.File]::WriteAllText($logFile, (@{ ok = $true; checkedAt = [DateTime]::UtcNow.ToString('o'); database = $database; authenticatedArchive = $verification; media = $media; restoreDrillSeparate = $true } | ConvertTo-Json -Depth 6))
  $resultCode = 0
} catch {
  [IO.File]::WriteAllText($logFile, '{"ok":false,"code":"PC_BACKUP_FAILED","rawDetailsWithheld":true}')
  $resultCode = 1
}
exit $resultCode
