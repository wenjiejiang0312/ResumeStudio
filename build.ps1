# Run with PowerShell 7 on Windows x64.
param([switch]$Test)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
node build.cjs
if ($LASTEXITCODE) { throw 'Failed to build the HTML editor.' }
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
$files = 'ResumeStudio.html','Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll','WebView2Loader.dll','LICENSE.txt','NOTICE.txt'
Copy-Item -Path "$lib/$($files[1])","$lib/$($files[2])","$sdk/runtimes/win-x64/native/WebView2Loader.dll","$sdk/LICENSE.txt","$sdk/NOTICE.txt" -Destination dist -Force
$flags = @('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001',"/r:$lib/$($files[1])","/r:$lib/$($files[2])")
& $compiler @flags /out:dist/ResumeStudio.exe src\Studio.cs
if ($LASTEXITCODE) { throw 'Failed to build ResumeStudio.exe.' }
$package = ($files + 'ResumeStudio.exe') | ForEach-Object { "dist/$_" }
Compress-Archive -LiteralPath $package -DestinationPath dist/ResumeStudio-Windows-x64.zip -Force
if ($Test) {
    & $compiler @flags /define:TEST /out:dist/SmokeTest.exe src\Studio.cs
    if ($LASTEXITCODE) { throw 'Test build failed.' }
    $start = Get-Date
    $app = Start-Process -FilePath "$PSScriptRoot/dist/SmokeTest.exe" -WindowStyle Hidden -PassThru
    if (!$app.WaitForExit(30000)) { throw 'Test timed out.' }
    if ($app.ExitCode -ne 0 -or !(Test-Path dist/native.pdf) -or (Get-Item dist/native.pdf).LastWriteTime -lt $start) {
        throw 'Native export failed. Check dist/failure.log.'
    }
}
