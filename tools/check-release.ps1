param(
  [string]$Version = "",
  [switch]$SkipDashboardContract,
  [switch]$SkipLiveDashboardContract,
  [switch]$RunFixtureBrowserChecks,
  [switch]$RunSignedInBrowserChecks,
  [switch]$RequireLiveVideo
)

$ErrorActionPreference = "Stop"

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$extensionRoot = Join-Path $repoRoot "extension"
$manifestPath = Join-Path $extensionRoot "manifest.json"
$manifest = Get-Content $manifestPath -Raw | ConvertFrom-Json

if (-not $Version) {
  $Version = [string]$manifest.version
}
$plainVersion = $Version.TrimStart("v")
$tagVersion = "v$plainVersion"

$requiredFiles = @(
  "CHANGELOG.md",
  "releases\$tagVersion.md",
  "INSTALL.md",
  "docs\RELEASE_PROCESS.md",
  "docs\LOCAL_DEPLOYMENT.md",
  "docs\LIVE_TEST_VIDEO_STANDARD.md",
  "docs\MASTER_FEATURE_MATRIX.md",
  "docs\DISCORD_RESEARCH.md",
  "docs\PRODUCT_RESEARCH_DESK.md",
  "docs\GUIDE_CATALOG.json",
  "docs\FEATURE_GUIDE.md",
  "extension\manifest.json",
  "extension\README.txt",
  "extension\dashboard-default.json",
  "extension\companion-setup.html",
  "extension\companion-setup-background.js",
  "extension\ebay-messages.html",
  "extension\ebay-messages.css",
  "extension\ebay-messages.js",
  "extension\ebay-messages-core.js",
  "extension\ebay-messages-reader.js",
  "extension\ebay-price-core.js",
  "extension\ebay-price-background.js",
  "extension\ebay-price-increase.js",
  "extension\offer-review-core.js",
  "extension\offer-review-background.js",
  "extension\offer-review-reader.js",
  "extension\offer-review-inline.js",
  "extension\offer-review-inline.css",
  "extension\offer-review-launcher.js",
  "extension\offer-review.html",
  "extension\offer-review.css",
  "extension\offer-review.js",
  "extension\orders-left-core.js",
  "extension\orders-left-background.js",
  "extension\orders-left-reader.js",
  "extension\orders-left.js",
  "extension\order-links-core.js",
  "extension\order-links-background.js",
  "extension\order-links-reader.js",
  "extension\order-links.js",
  "tools\gldn-order-links.ps1",
  "tests\order-links-router-fixture.ps1",
  "extension\guide.html",
  "extension\workflow-guide-data.js",
  "extension\workflow-guide.js",
  "extension\workflow-guide.css",
  "extension\onboarding.html",
  "extension\sniping-review.html",
  "extension\sniping-review.css",
  "extension\sniping-review.js",
  "extension\listing-preflight.html",
  "extension\listing-preflight.css",
  "extension\listing-preflight-core.js",
  "extension\listing-preflight.js",
  "extension\listing-preflight-rules.json",
  "extension\product-research-output.json",
  "extension\policy-listing-audit.html",
  "extension\policy-listing-audit.css",
  "extension\policy-listing-audit-core.js",
  "extension\policy-listing-audit.js",
  "extension\violation-history.html",
  "extension\violation-history.css",
  "extension\violation-history.js",
  "extension\violation-history-core.js",
  "extension\violation-history-reader.js",
  "extension\violation-history-background.js",
  "extension\order-audit.html",
  "extension\order-audit.css",
  "extension\order-audit-core.js",
  "extension\order-audit-background.js",
  "extension\order-audit.js",
  "extension\profit-progress.html",
  "extension\profit-progress.css",
  "extension\profit-progress.js",
  "tools\listing-preflight\publish-reviewed-rules.ps1",
  "tools\build-local-package.ps1",
  "tools\local-extension-manager.ps1",
  "tools\update.ps1",
  "tools\gldn-update-core.ps1",
  "tools\gldn-update-agent.ps1",
  "tools\restart-update-agent.ps1",
  "tools\install-update-agent.ps1",
  "tests\local-install-fixture.ps1",
  "tests\one-time-installer-fixture.ps1",
  "tests\local-updater-fixture.ps1",
  "tests\poshmark-daily-history.test.js",
  "tests\poshmark-profit-audit.test.js",
  "tests\ebay-profit-audit.test.js",
  "tests\dashboard-profit-upsert.test.js",
  "tests\reload-wiring.test.js",
  "tests\listing-preflight.test.js",
  "tests\policy-listing-audit.test.js",
  "tests\feature-guide-contract.test.js",
  "tools\test-workflow-guides.cjs"
)

$missing = @()
foreach ($file in $requiredFiles) {
  $path = Join-Path $repoRoot $file
  if (-not (Test-Path $path)) { $missing += $file }
}
if ($missing.Count) {
  throw "Missing release files: $($missing -join ', ')"
}

$versionFiles = @(
  "extension\README.txt",
  "CHANGELOG.md",
  "releases\$tagVersion.md"
)

$releaseNotePath = Join-Path $repoRoot "releases\$tagVersion.md"
$releaseNoteText = Get-Content -Raw -LiteralPath $releaseNotePath
$changelogText = Get-Content -Raw -LiteralPath (Join-Path $repoRoot "CHANGELOG.md")
$matrixText = Get-Content -Raw -LiteralPath (Join-Path $repoRoot "docs\MASTER_FEATURE_MATRIX.md")
$guideCatalog = Get-Content -Raw -LiteralPath (Join-Path $repoRoot "docs\GUIDE_CATALOG.json") | ConvertFrom-Json

$versionMisses = @()
foreach ($file in $versionFiles) {
  $path = Join-Path $repoRoot $file
  $text = Get-Content $path -Raw
  if ($text -notmatch [regex]::Escape($plainVersion)) {
    $versionMisses += $file
  }
}
if ($versionMisses.Count) {
  throw "Version $plainVersion not found in: $($versionMisses -join ', ')"
}

if ($releaseNoteText -notmatch '(?m)^## Verification\s*$') {
  throw "Release $tagVersion is missing its Verification section."
}
if ($changelogText -notmatch "(?m)^##\s+$([regex]::Escape($tagVersion))\s+-") {
  throw "CHANGELOG.md is missing the current $tagVersion release heading."
}
if ($matrixText -notmatch "Current local manifest:\s*$([regex]::Escape($plainVersion))\b") {
  throw "MASTER_FEATURE_MATRIX.md does not identify current manifest $plainVersion."
}
if ([string]$guideCatalog.version -ne $plainVersion) {
  throw "GUIDE_CATALOG.json identifies $($guideCatalog.version), not current manifest $plainVersion."
}
if ($matrixText -notmatch '(?m)^\| F-14 \|') {
  throw "MASTER_FEATURE_MATRIX.md is missing the F-14 release-discipline gate."
}
Write-Host "ok - release notes, changelog and matrix identify $tagVersion"

if ($RequireLiveVideo) {
  $driveLinkMatches = @([regex]::Matches(
    $releaseNoteText,
    'https://drive\.google\.com/file/d/[^/\s]+/view(?:\?[^\s)]*)?'
  ))
  if (-not $driveLinkMatches.Count) {
    throw "Release $tagVersion is missing a Google Drive proof-video view link."
  }

  $matrixHasReleaseProof = $false
  foreach ($match in $driveLinkMatches) {
    if ($matrixText.Contains($match.Value)) {
      $matrixHasReleaseProof = $true
      break
    }
  }
  if (-not $matrixHasReleaseProof) {
    throw "MASTER_FEATURE_MATRIX.md does not cite any proof-video link from release $tagVersion."
  }

  $versionPattern = [regex]::Escape("v$plainVersion")
  $liveVideos = @(Get-ChildItem -LiteralPath (Join-Path $repoRoot "evidence") -Recurse -File -Filter "*.mp4" |
    Where-Object { $_.Name -match $versionPattern -and $_.Length -gt 0 })
  if (-not $liveVideos.Count) {
    throw "Release $tagVersion is missing a non-empty local MP4 proof video under evidence."
  }
  Write-Host "ok - live proof video, Drive link and matrix citation"
}

$manifestText = Get-Content (Join-Path $repoRoot "extension\manifest.json") -Raw
if ($manifestText -match '"management"') { throw "Manifest includes management permission." }
if ($manifestText -match 'localhost|127\.0\.0\.1') { throw "Manifest includes external Windows helper host permission." }
if ($manifestText -match '"update_url"') { throw "Manifest includes update_url; Web Store package should not." }

$dynamicVersionFiles = @(
  "extension\foundation.js",
  "extension\popup.js",
  "extension\amazon.js",
  "extension\walmart.js",
  "extension\ebay.js",
  "extension\ecomsniper.js",
  "extension\poshmark.js",
  "extension\start-move99.js",
  "extension\sniping-review.js"
)
foreach ($file in $dynamicVersionFiles) {
  $path = Join-Path $repoRoot $file
  $text = Get-Content $path -Raw
  if ($file -ne "extension\foundation.js" -and $file -ne "extension\start-move99.js" -and $text -notmatch "chrome\.runtime\.getManifest\(\)\.version") {
    throw "Dynamic manifest version display not found in: $file"
  }
}

$node = "C:\Users\afarr\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if (-not (Test-Path $node)) { $node = "node" }

& $node -e @"
const fs = require('fs');
for (const f of ['extension/config.example.js','extension/foundation.js','extension/shared.js','extension/profit-audit.js','extension/sniping-audit.js','extension/subscribe-save.js','extension/sniping-review.js','extension/workflow-guide-data.js','extension/workflow-guide.js','extension/listing-preflight-core.js','extension/listing-preflight.js','extension/policy-listing-audit-core.js','extension/policy-listing-audit.js','extension/order-audit-core.js','extension/order-audit-background.js','extension/order-audit.js','extension/profit-progress.js','extension/ebay.js','extension/amazon.js','extension/walmart.js','extension/ecomsniper.js','extension/poshmark.js','extension/background.js','extension/popup.js','extension/start-move99.js']) {
  new Function(fs.readFileSync(f, 'utf8'));
  console.log('parse ok', f);
}
"@

& (Join-Path $repoRoot "tools\universal-release-check.ps1") -BuildPackage -RequireJavaScriptParser
if ($LASTEXITCODE -ne 0) {
  throw "Universal release check failed."
}

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot "tools\build-extension-package.ps1") -Version $plainVersion
if ($LASTEXITCODE -ne 0) {
  throw "Credential-free extension package build failed."
}

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot "tools\build-updater-metadata.ps1") -Version $plainVersion
if ($LASTEXITCODE -ne 0) {
  throw "Stable updater metadata build failed."
}

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot "tools\stage-public-release.ps1") `
  -Version $plainVersion `
  -OutputRoot (Join-Path $repoRoot "dist\public-release-v$plainVersion") `
  -Force
if ($LASTEXITCODE -ne 0) {
  throw "Public release artifact staging failed."
}

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot "tests\local-install-fixture.ps1") -PackagePath (Join-Path $repoRoot "dist\GLDN-Ops-latest.zip")
if ($LASTEXITCODE -ne 0) {
  throw "Local clean-install/update fixture failed."
}

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot "tests\one-time-installer-fixture.ps1")
if ($LASTEXITCODE -ne 0) {
  throw "One-time Setup and running-updater fixture failed."
}

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot "tests\local-updater-fixture.ps1")
if ($LASTEXITCODE -ne 0) {
  throw "Updater update/rollback/checksum/loopback fixture failed."
}

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $repoRoot 'tests\updater-async-fixture.ps1')
if ($LASTEXITCODE -ne 0) { throw 'Asynchronous updater slow-download fixture failed.' }

if (-not $SkipDashboardContract) {
  & (Join-Path $repoRoot "tools\test-dashboard-contract.ps1")
  if ($LASTEXITCODE -ne 0) {
    throw "Dashboard contract check failed."
  }
}

if (-not $SkipLiveDashboardContract) {
  & (Join-Path $repoRoot "tools\test-dashboard-live-contract.ps1")
  if ($LASTEXITCODE -ne 0) {
    throw "Live dashboard contract check failed."
  }
}

$nodeTests = @(Get-ChildItem -LiteralPath (Join-Path $repoRoot "tests") -Filter "*.test.js" -File |
  Sort-Object Name |
  ForEach-Object { $_.FullName })
& $node --test --test-isolation=none @nodeTests
if ($LASTEXITCODE -ne 0) {
  throw "Automated test suite failed."
}
& (Join-Path $repoRoot 'tests\control-pairing-fixture.ps1')
if ($LASTEXITCODE -ne 0) { throw 'Cross-profile pairing fixture failed.' }
& (Join-Path $repoRoot 'tests\chrome-policy-fixture.ps1')
if ($LASTEXITCODE -ne 0) { throw 'Chrome policy fixture failed.' }
& (Join-Path $repoRoot 'tests\order-links-router-fixture.ps1')
if ($LASTEXITCODE -ne 0) { throw 'Same-computer order routing fixture failed.' }

$dashboardHash = (Get-FileHash -Algorithm SHA256 (Join-Path $repoRoot "dashboard\GLDN_Ops_Dashboard_Code.gs")).Hash
$embeddedHash = (Get-FileHash -Algorithm SHA256 (Join-Path $repoRoot "extension\dashboard_apps_script\Code.gs")).Hash
$liveHash = (Get-FileHash -Algorithm SHA256 (Join-Path $repoRoot "apps-script-live\Code.js")).Hash
if ($dashboardHash -ne $embeddedHash -or $dashboardHash -ne $liveHash) {
  throw "Dashboard Apps Script mirrors are not identical."
}

$tasksScript = Get-Content -Raw -LiteralPath (Join-Path $repoRoot "apps-script-live-3\Timestamps.js")
if ($tasksScript -match 'percent\s*<\s*90') { throw "Tasks tracking alert still contains the retired 90% threshold." }
if ($tasksScript -notmatch 'percent\s*<\s*85') { throw "Tasks tracking alert is missing the 85% threshold." }

$secretScanFiles = @(
  "bootstrap-install.ps1",
  "install-latest.ps1",
  "dashboard\GLDN_Ops_Dashboard_Code.gs"
) + @(Get-ChildItem -LiteralPath (Join-Path $repoRoot "tools") -Filter "*.ps1" | ForEach-Object { "tools\$($_.Name)" })
$privateKeyPattern = 'GLDN' + '.Private' + '.Seller' + '.Level' + '.[0-9]'
foreach ($file in $secretScanFiles) {
  if ((Get-Content -Raw -LiteralPath (Join-Path $repoRoot $file)) -match $privateKeyPattern) {
    throw "Private dashboard setup code is embedded in tracked source: $file"
  }
}

if ($RunFixtureBrowserChecks) {
  & (Join-Path $repoRoot "tools\test-extension-health.ps1")
  if ($LASTEXITCODE -ne 0) {
    throw "Fixture browser health check failed."
  }
}

if ($RunSignedInBrowserChecks) {
  & (Join-Path $repoRoot "tools\test-poshmark-computer-guard.ps1")
  if ($LASTEXITCODE -ne 0) {
    throw "Signed-in Poshmark computer guard browser check failed."
  }
}

Write-Host "Release check passed for $tagVersion"
