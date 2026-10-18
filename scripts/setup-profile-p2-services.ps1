# Portable disposable P2 dependencies; no Windows installation/services/provider configuration.
$ErrorActionPreference = 'Stop'
$p2Project = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$p2Output = Join-Path $p2Project 'output\qa\p2-services'
New-Item -ItemType Directory -Path $p2Output -Force | Out-Null

function Get-P2Archive($Url, $File, $Hash, $Destination) {
  if (-not (Test-Path -LiteralPath $File)) { Invoke-WebRequest -Uri $Url -OutFile $File }
  if ((Get-FileHash -LiteralPath $File -Algorithm SHA256).Hash -ne $Hash) { throw 'Official archive checksum mismatch' }
  Expand-Archive -LiteralPath $File -DestinationPath $Destination -Force
}

Get-P2Archive 'https://go.dev/dl/go1.27.2.windows-amd64.zip' (Join-Path $p2Output 'go.zip') '1314008898bd40df77af4b014f777f08873dbdfbcd3d92308728ee03304fe04f' (Join-Path $p2Output 'toolchain')
Get-P2Archive 'https://github.com/PostgREST/postgrest/releases/download/v16.4/postgrest-v16.4-windows-x86-64.zip' (Join-Path $p2Output 'postgrest.zip') '29a5b56e5a09b7168bb552ef14aa7ade40bf0a81dd0687cffa86610187b89d78' (Join-Path $p2Output 'postgrest')

foreach ($p2Source in @(
  @{ Name='auth'; Url='https://github.com/supabase/auth.git'; Tag='v2.197.0'; Commit='4eee58f296d9698a1c2c0ae14d7a0b379c7622d3' },
  @{ Name='storage'; Url='https://github.com/supabase/storage.git'; Tag='v1.81.5'; Commit='03a68fa7d4871ac4c87b46d003863f0bee2b5337' }
)) {
  $p2Folder = Join-Path $p2Output $p2Source.Name
  if (-not (Test-Path -LiteralPath $p2Folder)) {
    & git clone --depth 1 --branch $p2Source.Tag $p2Source.Url $p2Folder
    if ($LASTEXITCODE -ne 0) { throw 'Official source fetch failed' }
  }
  $p2Actual = & git -C $p2Folder rev-parse HEAD
  if ($p2Actual.Trim() -ne $p2Source.Commit) { throw 'Existing ignored service source has a different revision; inspect instead of resetting it' }
}

Push-Location $p2Project
try {
  & node scripts/prepare-profile-p2-native.mjs
  if ($LASTEXITCODE -ne 0) { throw 'Native startup preparation failed' }
} finally { Pop-Location }

$env:GOCACHE = Join-Path $env:TEMP 'infirals-p2-go-cache'
$env:GOMODCACHE = Join-Path $env:TEMP 'infirals-p2-go-mod'
$env:CGO_ENABLED = '0'
Push-Location (Join-Path $p2Output 'auth')
try {
  & (Join-Path $p2Output 'toolchain\go\bin\go.exe') build -o (Join-Path $p2Output 'auth.exe') .
  if ($LASTEXITCODE -ne 0) { throw 'Portable Auth build failed' }
} finally { Pop-Location }

Push-Location (Join-Path $p2Output 'storage')
try {
  & npm ci --force --ignore-scripts
  if ($LASTEXITCODE -ne 0) { throw 'Disposable Storage dependency installation failed' }
  & npm install --no-save --force --ignore-scripts s3rver@3.7.1
  if ($LASTEXITCODE -ne 0) { throw 'Local object backing-store installation failed' }
  & node build.js
  if ($LASTEXITCODE -ne 0) { throw 'Storage build failed' }
  & npm exec -- resolve-tspaths
  if ($LASTEXITCODE -ne 0) { throw 'Storage alias resolution failed' }
} finally { Pop-Location }
Write-Output 'Disposable P2 service dependencies prepared. Run npm run test:profile:p2:services.'
