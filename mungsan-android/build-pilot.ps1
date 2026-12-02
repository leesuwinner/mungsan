$ErrorActionPreference = 'Stop'
$previousLocation = Get-Location
$previousGradleHome = $env:GRADLE_USER_HOME
try {
    Set-Location -LiteralPath $PSScriptRoot
    node prepare-pilot-key.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Pilot key preparation failed.' }
    node generate.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Project generation failed.' }
    $env:GRADLE_USER_HOME = Join-Path $PSScriptRoot '.tools/gradle'
    Set-Location -LiteralPath (Join-Path $PSScriptRoot 'project')
    & '.\gradlew.bat' --no-daemon assembleRelease bundleRelease lintRelease
    if ($LASTEXITCODE -ne 0) { throw 'Android build or lint failed.' }
    $outputFolder = Join-Path $PSScriptRoot 'artifacts'
    New-Item -ItemType Directory -Path $outputFolder -Force | Out-Null
    Copy-Item -LiteralPath 'app/build/outputs/apk/release/app-release.apk' -Destination (Join-Path $outputFolder 'mungsan-pilot-0.1.0.apk')
    Copy-Item -LiteralPath 'app/build/outputs/bundle/release/app-release.aab' -Destination (Join-Path $outputFolder 'mungsan-pilot-0.1.0.aab')
} finally {
    $env:GRADLE_USER_HOME = $previousGradleHome
    Set-Location -LiteralPath $previousLocation
}
