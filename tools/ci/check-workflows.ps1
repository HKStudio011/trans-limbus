[CmdletBinding()]
param(
  [string]$ReleasePath = (Join-Path $PSScriptRoot '../../.github/workflows/release.yml'),
  [string]$ValidatePath = (Join-Path $PSScriptRoot '../../.github/workflows/validate.yml')
)

$ErrorActionPreference = 'Stop'
$release = Get-Content -Raw -Path $ReleasePath
$validate = Get-Content -Raw -Path $ValidatePath

if ($release -match 'group: release-\$\{\{') { throw 'Concurrency group still depends on unnormalized input/ref' }
if ($release -match '\$version = .*github\.event\.inputs\.version') { throw 'Raw dispatch input is interpolated into PowerShell' }
if ($release -match '\$version = .*github\.ref_name') { throw 'Raw tag ref is interpolated into PowerShell' }

foreach ($required in @('VERSION_INPUT:', 'REF_NAME:', 'REF_TYPE:', 'id: package', 'steps.package.outputs.count', 'count=$($archive.Entries.Count)')) {
  if (-not $release.Contains($required)) { throw "Missing release requirement: $required" }
}
if (-not $release.Contains('--require-complete')) { throw 'Release completion gate is missing' }
if ($validate.Contains('--require-complete')) { throw 'PR validation must not require completed translation progress' }

Write-Host 'PASS: release and validate workflow invariants hold'
