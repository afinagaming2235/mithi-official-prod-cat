$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$deployDirectory = Join-Path $root 'deploy'
$archivePath = Join-Path $root 'mithi-deploy.zip'

Set-Location $root
npm.cmd run build

if (Test-Path -LiteralPath $deployDirectory) {
    Remove-Item -LiteralPath $deployDirectory -Recurse -Force
}
if (Test-Path -LiteralPath $archivePath) {
    Remove-Item -LiteralPath $archivePath -Force
}

New-Item -ItemType Directory -Path $deployDirectory | Out-Null
Get-ChildItem -LiteralPath (Join-Path $root 'dist') -Force | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination $deployDirectory -Recurse -Force
}

Copy-Item -LiteralPath (Join-Path $root 'backend-php') -Destination $deployDirectory -Recurse

foreach ($name in @('.env', '.env.local')) {
    $credentialFile = Join-Path $deployDirectory "backend-php\$name"
    if (Test-Path -LiteralPath $credentialFile) {
        Remove-Item -LiteralPath $credentialFile -Force
    }
}

Compress-Archive -LiteralPath $deployDirectory -DestinationPath $archivePath
Write-Host "Deployment package created at $archivePath"
