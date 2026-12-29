$ErrorActionPreference='Stop'
if ($env:OS -ne 'Windows_NT') { throw 'Native Windows required' }
$run=Join-Path $env:TEMP ("ST-Game-" + [guid]::NewGuid().ToString('N'))
New-Item -Type Directory -Path $run | Out-Null
$copy=Join-Path $run (([char]0x0418).ToString()+[char]0x0433+[char]0x0440+[char]0x0430+' Sancr Tor')
$config=Get-Content -Raw -LiteralPath "$PSScriptRoot\build.json" | ConvertFrom-Json
if ($config.sharedAudio) {
 if ($config.sharedAudio -cne 'Sancr-Tor_Stage_3_4/assets/audio') {throw 'Unexpected shared audio layout'}
 $root=$copy
 $copy=Join-Path $root 'Builds\Windows\Game'
 $audio=Join-Path $root $config.sharedAudio
 $source=Join-Path "$PSScriptRoot\..\..\.." $config.sharedAudio
 New-Item -ItemType Directory -Path $audio -Force | Out-Null
 $tracks=@($config.audioHashes.PSObject.Properties)
 if ($tracks.Count -ne 7) {throw 'Missing track manifest'}
 foreach ($track in $tracks) {
  $name=$track.Name
  if ($name -notmatch '^[a-zA-Z0-9_.-]+\.(mp3|ogg)$') {throw 'Invalid track name'}
  Copy-Item -LiteralPath (Join-Path $source $name) -Destination $audio
  if ((Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $audio $name)).Hash -ne $track.Value) {throw "Audio mismatch $name"}
 }
}
New-Item -ItemType Directory -Path $copy -Force | Out-Null
$report=[ordered]@{ os=[Environment]::OSVersion.VersionString; utc=[DateTime]::UtcNow; result='PENDING';files=@{};manual=@{} }
function Write-GameReport {
 $report | ConvertTo-Json -Depth 7 | Set-Content -Encoding utf8 -LiteralPath "$run\game.json"
}
Write-Output "Results in $run"
Write-GameReport
foreach ($row in (Get-Content -LiteralPath "$PSScriptRoot\SHA256SUMS.txt")) {
 if ($row -notmatch '^([0-9a-fA-F]{64})  (SancrTor\.(exe|pck))$') {throw 'Bad manifest'}
 $name=$Matches[2]
 $hash=$Matches[1]
 Copy-Item -LiteralPath "$PSScriptRoot\$name" -Destination $copy
 if ((Get-FileHash -Algorithm SHA256 -LiteralPath "$copy\$name").Hash -ne $hash) {throw "Mismatch $name"}
 $report.files[$name]=$hash
}
if ($report.files.Count -ne 2) {throw 'Incomplete package'}
$process=Start-Process -FilePath "$copy\SancrTor.exe" -WorkingDirectory $run -ArgumentList ('--headless --quit-after 20 --log-file "' + $run + '\game-start.log"') -PassThru
if (!$process.WaitForExit(60000)) {throw 'Timeout'}
if ($process.ExitCode -ne 0) {throw "Exit $($process.ExitCode)"}
$log=Get-Content -Raw -LiteralPath "$run\game-start.log"
if (!$log -or $log -notmatch 'Godot Engine v4\.8' -or $log -match 'ERROR:') {throw 'Inspect game-start.log'}
$report.boot='PASS'
Write-GameReport
Write-Output 'Use an isolated Windows test account with unused game slots. Do not overwrite personal saves.'
Start-Process -FilePath "$copy\SancrTor.exe" -WorkingDirectory $run
foreach ($item in @('GUI text and input','Music and volume','Heal and leave room','Write two versions in unused slot, close game')) {
 $report.manual[$item]=Read-Host "$item - type PASS or describe defect"
 Write-GameReport
}
Start-Process -FilePath "$copy\SancrTor.exe" -WorkingDirectory $run
foreach ($item in @('Reload both latest and previous','Inventory and schools','Patrol, cauldron, reagent, ending','HTML fork through E6, E7 and E8, export and continue','Long battle after save and restart','Move support to first row, assign skill, reload')) {
 $report.manual[$item]=Read-Host "$item - type PASS or describe defect"
 Write-GameReport
}
$report.result='PASS'
foreach ($value in $report.manual.Values) {if ($value -cne 'PASS') {$report.result='INCOMPLETE'}}
Write-GameReport
Write-Output "$($report.result) $run"
if ($report.result -ne 'PASS') {exit 1}
