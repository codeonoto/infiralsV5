# Review/install only own new current-user local task; never replace unrelated tasks.
param([ValidateSet('Review','Install','Verify')][string]$Mode = 'Review')
$ErrorActionPreference = 'Stop'
$p7Name = 'INFIRALS-P7-Profile-Alerts'
$p7Root = Split-Path -Parent $PSScriptRoot
$p7Evidence = Join-Path $p7Root 'docs/accounts/profile/evidence/p7-alert-schedule-20261014.json'
try {
  Set-Location -LiteralPath $p7Root
  $p7Node = (Get-Command node -ErrorAction Stop).Source
  $p7PowerShell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
  $p7Script = Join-Path $PSScriptRoot 'profile-p7-alert-task.ps1'
  $p7Arguments = '-NoProfile -NonInteractive -WindowStyle Hidden -File "' + $p7Script + '" -NodePath "' + $p7Node + '"'
  $p7Existing = Get-ScheduledTask -TaskName $p7Name -ErrorAction SilentlyContinue
  $p7NowUtc = [datetime]::UtcNow
  $p7StartUtc = $p7NowUtc.Date.AddHours($p7NowUtc.Hour).AddMinutes(10)
  if ($p7StartUtc -le $p7NowUtc) { $p7StartUtc = $p7StartUtc.AddHours(1) }
  if ($Mode -eq 'Install') {
    & $p7Node (Join-Path $PSScriptRoot 'profile-p7-alert-runner.mjs') --check | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'ALERT_CONFIGURATION_REQUIRED' }
    if ($p7Existing) { throw 'OWN_TASK_ALREADY_EXISTS_REVIEW_REQUIRED' }
    $p7Action = New-ScheduledTaskAction -Execute $p7PowerShell -Argument $p7Arguments -WorkingDirectory $p7Root
    $p7Trigger = New-ScheduledTaskTrigger -Once -At $p7StartUtc.ToLocalTime() -RepetitionInterval (New-TimeSpan -Hours 1)
    $p7Identity = [Security.Principal.WindowsIdentity]::GetCurrent().Name
    $p7Principal = New-ScheduledTaskPrincipal -UserId $p7Identity -LogonType Interactive -RunLevel Limited
    $p7Settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 2)
    Register-ScheduledTask -TaskName $p7Name -Action $p7Action -Trigger $p7Trigger -Principal $p7Principal -Settings $p7Settings -Description 'INFIRALS P7 owner alerts; aggregate DB reads only, no media cleanup or deployment. PC must be on, signed in and online.' | Out-Null
    $p7Existing = Get-ScheduledTask -TaskName $p7Name
  }
  if ($Mode -ne 'Review') {
    if (-not $p7Existing -or $p7Existing.Actions.Count -ne 1 -or $p7Existing.Actions[0].Execute -ne $p7PowerShell -or $p7Existing.Actions[0].Arguments -ne $p7Arguments -or $p7Existing.Principal.RunLevel -ne 'Limited' -or $p7Existing.Principal.LogonType -ne 'Interactive') { throw 'OWN_TASK_CONFIGURATION_DRIFT' }
  }
  if ($Mode -eq 'Verify') {
    $p7Before = [datetime]::UtcNow
    Start-ScheduledTask -TaskName $p7Name
    $p7Verified = $false
    for ($p7Attempt=0; $p7Attempt -lt 8; $p7Attempt++) {
      Start-Sleep -Seconds 3
      $p7Info = Get-ScheduledTaskInfo -TaskName $p7Name
      $p7LatestPath = Join-Path $p7Root 'output/qa/p7-release/alert-latest.json'
      if (Test-Path -LiteralPath $p7LatestPath) {
        $p7Latest = Get-Content -LiteralPath $p7LatestPath -Raw | ConvertFrom-Json
        if ([datetimeoffset]::Parse($p7Latest.date).UtcDateTime -ge $p7Before -and $p7Latest.status -eq 'SKIPPED' -and $p7Latest.reason -eq 'HEALTHY' -and $p7Latest.invokedByScheduler -and (Get-ScheduledTask -TaskName $p7Name).State -ne 'Running' -and $p7Info.LastTaskResult -eq 0) { $p7Verified = $true; break }
      }
    }
    if (-not $p7Verified) { throw 'ACTUAL_SCHEDULED_INVOCATION_NOT_VERIFIED' }
  }
  $p7Result = [ordered]@{date=[datetimeoffset]::UtcNow.ToString('o'); mode=$Mode; status=if($Mode -eq 'Verify'){'PASS_ACTUAL_TASK_INVOCATION'}elseif($Mode -eq 'Install'){'PASS_CONFIG_RUNTIME_PENDING'}else{'REVIEWED_NOT_INSTALLED'}; task=$p7Name; accountScope='Existing current user, interactive sign-in, limited privileges; no password stored'; schedule='Hourly at UTC minute 10 / IST minute 40'; independentOfWebsite=$true; pcMustBeOnSignedInAndOnline=$true; wakeComputer=$false; multipleInstances='IgnoreNew'; runtimeEvidence='Ignored output/qa/p7-release only; tracked candidate hashes are not rewritten by scheduled runs'; keysInArguments=$false; cleanup=$false; deployment=$false; paidChanges=$false}
  [System.IO.File]::WriteAllText($p7Evidence, ($p7Result | ConvertTo-Json -Depth 5) + [Environment]::NewLine, [System.Text.UTF8Encoding]::new($false))
  [pscustomobject]@{status=$p7Result.status; task=$p7Name; mode=$Mode} | ConvertTo-Json -Compress
} catch { [Console]::Error.WriteLine('P7 local schedule operation failed; raw diagnostics withheld.'); exit 1 }
