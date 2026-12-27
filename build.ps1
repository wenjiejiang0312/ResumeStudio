# © 2026 wenjiejiang0312 · ResumeStudio · See COPYRIGHT.txt
# Run with PowerShell 7 on Windows x64.
param(
    [switch]$Test,
    [switch]$Private,
    [string]$HtmlPath,
    [string]$LegacySource
)
$ErrorActionPreference = 'Stop'
if ($Private) {
    if (!$HtmlPath -or !$LegacySource) { throw 'Pass both -HtmlPath and -LegacySource for private builds.' }
    $html = (Resolve-Path -LiteralPath $HtmlPath).Path
    $source = Get-Content -Raw -LiteralPath $LegacySource -Encoding utf8
    if ($source -notmatch 'const string Home\s*=\s*"(https://[a-z0-9.-]+\.example/[\w.-]+\.html)"') {
        throw 'Cannot find the legacy editor URL.'
    }
    $homeUrl = $Matches[1]
    if ($source -notmatch 'LocalApplicationData\),\s*"([a-z0-9_-]+)",\s*"WebView"') {
        throw 'Cannot find the legacy profile name.'
    }
    $profileName = $Matches[1]
} elseif ($HtmlPath -or $LegacySource) {
    throw 'Custom HTML and profiles are for private builds only.'
}
Set-Location $PSScriptRoot
if (!$Private) {
    node build.cjs
    if ($LASTEXITCODE) { throw 'Failed to build the HTML editor.' }
    $html = 'dist/ResumeStudio.html'
}
$version = '1.0.2903.40'
$cache = '.cache'
New-Item -ItemType Directory -Force $cache | Out-Null
$zip = "$cache/webview.zip"
if (!(Test-Path $zip)) {
    Invoke-WebRequest "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $zip
}
if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74') {
    throw 'Unexpected WebView2 package hash.'
}
$sdk = "$cache/sdk-$version"
if (!(Test-Path $sdk)) { Expand-Archive -LiteralPath $zip -DestinationPath $sdk }
$lib = "$sdk/lib/net462"
$compiler = "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe"
$outputDir = if ($Private) { "$cache/private" } else { 'dist' }
$work = if ($Private) { "$cache/private/native" } else { "$cache/native" }
New-Item -ItemType Directory -Force $outputDir,$work | Out-Null
$config = 'static class BuildInfo { public const string SdkVersion = "' + $version + '"; }'
if ($Private) {
    $config += ' static class Legacy { public const string Home = "' + $homeUrl + '", Profile = "' + $profileName + '"; }'
}
Set-Content -LiteralPath "$work/BuildInfo.cs" -Value $config -Encoding utf8
$sources = @('src/NativeHost.cs','src/Studio.cs',"$work/BuildInfo.cs") | ForEach-Object { (Resolve-Path -LiteralPath $_).Path }
$flags = @('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/win32icon:src/app.ico',
    "/r:$lib/Microsoft.Web.WebView2.Core.dll","/r:$lib/Microsoft.Web.WebView2.WinForms.dll",
    "/resource:$html,ResumeStudio.html","/resource:COPYRIGHT.txt,COPYRIGHT.txt")
if ($Private) { $flags += '/define:PRIVATE' }
foreach ($file in @("$lib/Microsoft.Web.WebView2.Core.dll","$lib/Microsoft.Web.WebView2.WinForms.dll",
    "$sdk/runtimes/win-x64/native/WebView2Loader.dll","$sdk/LICENSE.txt","$sdk/NOTICE.txt")) {
    $flags += "/resource:$file,$([IO.Path]::GetFileName($file))"
}
& $compiler @flags "/out:$outputDir/ResumeStudio.exe" @sources
if ($LASTEXITCODE) { throw 'Failed to build ResumeStudio.exe.' }
if (!$Private) {
    Copy-Item -Path "$sdk/LICENSE.txt","$sdk/NOTICE.txt",'COPYRIGHT.txt' -Destination dist -Force
    $package = 'dist/ResumeStudio.exe','dist/ResumeStudio.html','dist/COPYRIGHT.txt','dist/LICENSE.txt','dist/NOTICE.txt'
    Compress-Archive -LiteralPath $package -DestinationPath dist/ResumeStudio-Windows-x64.zip -Force
}
if ($Test) {
    # A unique directory prevents stale test results and isolates every profile and shortcut.
    $testDir = Join-Path $PSScriptRoot "$work/test-$([Guid]::NewGuid().ToString('N'))"
    New-Item -ItemType Directory -Path "$testDir/test-desktop" -Force | Out-Null
    $existing = "$testDir/test-desktop/简历工作台.lnk"
    Set-Content -LiteralPath $existing -Value 'preserve' -NoNewline
    & $compiler @flags /define:TEST "/out:$testDir/SmokeTest.exe" @sources
    if ($LASTEXITCODE) { throw 'Test build failed.' }
    $app = Start-Process -FilePath "$testDir/SmokeTest.exe" -WorkingDirectory $testDir -WindowStyle Hidden -PassThru
    if (!$app.WaitForExit(45000)) { $app.Kill(); throw "Test timed out. Check $testDir." }
    if ($app.ExitCode -ne 0 -or !(Test-Path "$testDir/native.pdf") -or
        (Get-Item "$testDir/native.pdf").Length -lt 1024 -or
        (Get-Content -Raw "$testDir/native.md") -cne "# 简历测试`n`n- UTF-8 ✓" -or
        (Get-Content -Raw "$testDir/native.json") -cne '{}' -or
        (Get-Content -LiteralPath $existing -Raw) -cne 'preserve') {
        throw "Native test failed. Check $testDir."
    }
    $link = (New-Object -ComObject WScript.Shell).CreateShortcut("$testDir/test-desktop/简历工作台 - ResumeStudio.lnk")
    $target = if ($Private) { "$testDir/SmokeTest.exe" } else { "$testDir/test-data/Windows/ResumeStudio.exe" }
    if ($link.TargetPath -ne [IO.Path]::GetFullPath($target) -or !(Test-Path -LiteralPath $link.TargetPath)) {
        throw "Shortcut test failed. Check $testDir."
    }
    Write-Host "PDF, Markdown, JSON and desktop shortcut tests passed in $testDir"
}
