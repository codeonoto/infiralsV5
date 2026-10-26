$ErrorActionPreference = 'Stop'
$opsRoot = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$nodeBinary = 'C:/Users/onoto/AppData/Local/Programs/node/node.exe'
$pythonBinary = 'C:/Users/onoto/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
$backupRoot = Join-Path $opsRoot 'backups'
$logRoot = Join-Path $opsRoot 'logs'
New-Item -ItemType Directory -Path $logRoot -Force | Out-Null
$logFile = Join-Path $logRoot 'last-run.log'
try {
  & $nodeBinary (Join-Path $PSScriptRoot 'oracle-backup-database.mjs') daily `
    --root $opsRoot --data-root 'S:/CoreProjects/infiralsV5' `
    --dependencies-root 'S:/CoreProjects/infiralsV5' --backup-root $backupRoot `
    --python $pythonBinary *> $logFile
  $resultCode = $LASTEXITCODE
} catch {
  [IO.File]::WriteAllText($logFile, '{"ok":false,"code":"PC_BACKUP_LAUNCH_FAILED","rawDetailsWithheld":true}')
  $resultCode = 1
}
exit $resultCode
