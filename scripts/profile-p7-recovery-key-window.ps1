# Owner-only interactive window. Key enters via stdin, never arguments/logs.
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$p7Payload = ([Console]::In.ReadToEnd() | ConvertFrom-Json)
if ($p7Payload.key -notmatch '^[a-f0-9]{64}$') { throw 'Invalid local key payload' }
$p7Confirmed = $false
$p7Form = New-Object System.Windows.Forms.Form
$p7Form.Text = 'INFIRALS backup recovery'
$p7Form.ClientSize = New-Object System.Drawing.Size(650,460)
$p7Form.StartPosition = 'CenterScreen'
$p7Form.FormBorderStyle = 'FixedDialog'
$p7Form.MaximizeBox = $false
$p7Form.TopMost = $true
$p7Form.ShowInTaskbar = $true
$p7Form.Add_Shown({$p7Form.Activate()})
$p7Form.Font = New-Object System.Drawing.Font('Arial',10)
$p7Help = New-Object System.Windows.Forms.Label
$p7Help.SetBounds(20,20,610,112)
$p7Help.Text = "Encrypted backup kholne ki chaabi. INFIRALS login password nahi.`r`n`r`niPhone Notes mein 'INFIRALS backup recovery key' note banao.`r`nKey save karo, note ko Lock karo, phir saved key neeche dobara enter karo.`r`nKey chat/email mein mat bhejna. Backup files ki alag copy bhi chahiye."
$p7Form.Controls.Add($p7Help)
$p7Key = New-Object System.Windows.Forms.TextBox
$p7Key.SetBounds(20,145,610,55)
$p7Key.Multiline = $false
$p7Key.ReadOnly = $true
$p7Key.UseSystemPasswordChar = $true
$p7Key.Font = New-Object System.Drawing.Font('Consolas',11)
$p7Key.Text = $p7Payload.key
$p7Form.Controls.Add($p7Key)
$p7Reveal = New-Object System.Windows.Forms.CheckBox
$p7Reveal.SetBounds(20,185,610,30)
$p7Reveal.Text = 'Show key on this PC (aap khud iPhone par save karo)'
$p7Reveal.Add_CheckedChanged({$p7Key.UseSystemPasswordChar = -not $p7Reveal.Checked})
$p7Form.Controls.Add($p7Reveal)
$p7Label = New-Object System.Windows.Forms.Label
$p7Label.SetBounds(20,225,610,25)
$p7Label.Text = 'Locked note se saved key dobara enter karo (spaces allowed):'
$p7Form.Controls.Add($p7Label)
$p7Verify = New-Object System.Windows.Forms.TextBox
$p7Verify.SetBounds(20,255,610,32)
$p7Verify.UseSystemPasswordChar = $true
$p7Verify.MaxLength = 100
$p7Form.Controls.Add($p7Verify)
$p7Saved = New-Object System.Windows.Forms.CheckBox
$p7Saved.SetBounds(20,300,610,35)
$p7Saved.Text = 'Maine iPhone par key save karke note Lock kar di hai'
$p7Form.Controls.Add($p7Saved)
$p7Status = New-Object System.Windows.Forms.Label
$p7Status.SetBounds(20,340,610,30)
$p7Status.Text = 'Key browser, clipboard aur screenshots mein automatically copy nahi hogi.'
$p7Form.Controls.Add($p7Status)
$p7Done = New-Object System.Windows.Forms.Button
$p7Done.SetBounds(385,390,245,42)
$p7Done.Text = 'Verify saved key and finish'
$p7Done.Add_Click({
  $p7Entered = ($p7Verify.Text -replace '[\s-]','').ToLowerInvariant()
  if (-not $p7Saved.Checked) { $p7Status.Text = 'Pehle iPhone note save aur Lock karna confirm karo.'; return }
  if ($p7Entered -ne $p7Payload.key) { $p7Status.Text = 'Key match nahi hui. Saved note check karke dobara enter karo.'; return }
  $script:p7Confirmed = $true
  $p7Key.Clear(); $p7Verify.Clear(); $p7Form.Close()
})
$p7Form.Controls.Add($p7Done)
$p7Later = New-Object System.Windows.Forms.Button
$p7Later.SetBounds(20,390,150,42)
$p7Later.Text = 'Baad mein'
$p7Later.Add_Click({$p7Key.Clear();$p7Verify.Clear();$p7Form.Close()})
$p7Form.Controls.Add($p7Later)
[void]$p7Form.ShowDialog()
$p7Key.Clear();$p7Verify.Clear();$p7Payload.key = $null
[Console]::Out.Write((@{confirmed=$p7Confirmed} | ConvertTo-Json -Compress))
