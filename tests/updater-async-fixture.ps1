$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$root = Join-Path $env:TEMP ('gldn-async-update-' + [guid]::NewGuid().ToString('N'))
$install = Join-Path $root 'GLDN Ops'
$chrome = Join-Path $root 'Chrome'
$oldChrome = $env:GLDN_CHROME_USER_DATA
$agent = $null
$feed = $null
$id = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'
$otherId = 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'
$port = Get-Random -Minimum 41000 -Maximum 45000
$feedPort = Get-Random -Minimum 45001 -Maximum 49000
$headers = @{ 'X-GLDN-Updater' = '1'; 'X-GLDN-Extension-Id' = $id; Origin = "chrome-extension://$id" }
function New-Runtime([string]$Path, [string]$Version) {
  New-Item -ItemType Directory -Path $Path -Force | Out-Null
  @{ name = 'GLDN Ops'; version = $Version; manifest_version = 3 } | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $Path 'manifest.json') -Encoding UTF8
  foreach ($file in @('background.js','popup.html','popup.js','foundation.js','shared.js')) { Set-Content -LiteralPath (Join-Path $Path $file) -Value 'fixture' }
}
try {
  New-Runtime (Join-Path $install 'extension') '3.12.56'
  Set-Content -LiteralPath (Join-Path $install 'extension\config.js') -Value 'preserve-this-profile'
  New-Runtime (Join-Path $root 'new') '3.12.65'
  $zip = Join-Path $root 'release.zip'
  Compress-Archive -Path (Join-Path $root 'new\*') -DestinationPath $zip
  $metadata = Join-Path $root 'latest.json'
  @{ version = '3.12.65'; url = "http://127.0.0.1:$feedPort/release.zip"; sha256 = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash } | ConvertTo-Json | Set-Content -LiteralPath $metadata -Encoding UTF8
  $profile = Join-Path $chrome 'Default'
  New-Item -ItemType Directory -Path $profile -Force | Out-Null
  $settings = @{}
  foreach ($extensionId in @($id, $otherId)) { $settings[$extensionId] = @{ location = 4; path = (Join-Path $install 'extension') } }
  @{ extensions = @{ settings = $settings } } | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $profile 'Secure Preferences') -Encoding UTF8
  $env:GLDN_CHROME_USER_DATA = $chrome
  $node = 'C:\Users\afarr\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe'
  if (-not (Test-Path -LiteralPath $node)) { $node = 'node.exe' }
  $feed = Start-Process -FilePath $node -ArgumentList ('"{0}" {1} "{2}" "{3}"' -f (Join-Path $PSScriptRoot 'updater-slow-feed.cjs'),$feedPort,$metadata,$zip) -WindowStyle Hidden -PassThru
  $args = '-NoProfile -ExecutionPolicy Bypass -File "{0}" -InstallRoot "{1}" -Port {2} -MetadataUrl "http://127.0.0.1:{3}/latest.json"' -f (Join-Path $repo 'tools\gldn-update-agent.ps1'),$install,$port,$feedPort
  $agent = Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $args -WindowStyle Hidden -PassThru
  $ready = $false
  for ($i=0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 150
    try { $status = Invoke-RestMethod "http://127.0.0.1:$port/v1/status" -Headers $headers -TimeoutSec 2; if ($status.ok) { $ready = $true; break } } catch {}
  }
  if (-not $ready -or -not $status.asyncUpdates) { throw 'Async helper did not start.' }
  $watch = [Diagnostics.Stopwatch]::StartNew()
  $start = Invoke-RestMethod "http://127.0.0.1:$port/v1/update" -Method POST -Headers $headers -ContentType 'application/json' -Body '{"async":true}' -TimeoutSec 2
  if (-not $start.pending -or $watch.Elapsed.TotalSeconds -ge 2) { throw 'Update start blocked on the slow download.' }
  $duplicate = Invoke-RestMethod "http://127.0.0.1:$port/v1/update" -Method POST -Headers $headers -ContentType 'application/json' -Body '{"async":true}' -TimeoutSec 2
  if ($duplicate.jobId -ne $start.jobId) { throw 'Repeated click launched a duplicate update.' }
  $responsive = Invoke-RestMethod "http://127.0.0.1:$port/v1/status?refresh=1" -Headers $headers -TimeoutSec 2
  if (-not $responsive.updateInProgress -or $responsive.diskVersion -ne '3.12.56') { throw 'Helper blocked or reported unverified files during download.' }
  $wrongHeaders = @{ 'X-GLDN-Updater' = '1'; 'X-GLDN-Extension-Id' = $otherId; Origin = "chrome-extension://$otherId" }
  $rejected = $false
  try { Invoke-RestMethod "http://127.0.0.1:$port/v1/update/status?jobId=$($start.jobId)" -Headers $wrongHeaders -TimeoutSec 2 | Out-Null } catch { $rejected = $true }
  if (-not $rejected) { throw 'Another extension could read the update job.' }
  for ($i=0; $i -lt 100; $i++) {
    $result = Invoke-RestMethod "http://127.0.0.1:$port/v1/update/status?jobId=$($start.jobId)" -Headers $headers -TimeoutSec 2
    if (-not $result.pending) { break }
    Start-Sleep -Milliseconds 150
  }
  if (-not $result.ok -or $result.currentVersion -ne '3.12.65' -or -not $result.updated) { throw "Async update failed: $($result | ConvertTo-Json -Compress)" }
  if ((Get-Content -LiteralPath (Join-Path $install 'extension\config.js') -Raw).Trim() -ne 'preserve-this-profile') { throw 'Update lost config.' }
  $recovered = Invoke-RestMethod "http://127.0.0.1:$port/v1/update/status" -Headers $headers -TimeoutSec 2
  if ($recovered.currentVersion -ne '3.12.65') { throw 'Completed job could not be recovered.' }
  @{ pass = $true; from = '3.12.56'; to = '3.12.65'; slowFeed = $true; startUnderTwoSeconds = $true; helperResponsive = $true; duplicateReused = $true; callerIsolation = $true; settingsPreserved = $true } | ConvertTo-Json -Compress
} finally {
  foreach ($process in @($agent,$feed)) { if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force } }
  $env:GLDN_CHROME_USER_DATA = $oldChrome
  $resolved = [IO.Path]::GetFullPath($root)
  if ($resolved.StartsWith([IO.Path]::GetFullPath($env:TEMP).TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase) -and (Test-Path -LiteralPath $resolved)) { Remove-Item -LiteralPath $resolved -Recurse -Force }
}
