param([string]$OutputApk, [switch]$Tablet)
$ErrorActionPreference = 'Stop'
$base = $PSScriptRoot
if (!$OutputApk) { $OutputApk = Join-Path $base 'mix3-usb-mic.apk' }
$android = Join-Path $base 'android-build'
$java = (Get-ChildItem $android -Directory -Filter 'jdk-17*' | Where-Object { Test-Path "$($_.FullName)\bin\javac.exe" } | Select-Object -First 1).FullName
$sdk = Join-Path $android 'android-35-ext15\android.jar'
$tools = Join-Path $android 'android-15'
$env:JAVA_HOME = $java
$source = Join-Path $base 'micmini\app\src\main'
$output = Join-Path $android 'out'
New-Item -ItemType Directory -Force $output,"$output\classes","$output\dex" | Out-Null

function Check-Exit { if ($LASTEXITCODE -ne 0) { throw "Android build failed with exit code $LASTEXITCODE" } }

$versionCode = if ($Tablet) { 117 } else { 110 }
$versionName = if ($Tablet) { '2.4-tablet' } else { '1.9-panel' }
$manifest = "$source\AndroidManifest.xml"
if ($Tablet) {
    $xml = [xml](Get-Content -Raw -LiteralPath $manifest)
    $permission = $xml.CreateElement('uses-permission')
    [void]$permission.SetAttribute('name', 'http://schemas.android.com/apk/res/android', 'com.apethor.padwifirecovery.permission.START_RECOVERY')
    [void]$xml.DocumentElement.InsertBefore($permission, $xml.manifest.application)
    $queries = $xml.CreateElement('queries')
    $helper = $xml.CreateElement('package')
    [void]$helper.SetAttribute('name', 'http://schemas.android.com/apk/res/android', 'com.apethor.padwifirecovery')
    [void]$queries.AppendChild($helper)
    [void]$xml.DocumentElement.InsertBefore($queries, $xml.manifest.application)
    $manifest = "$output\tablet-manifest.xml"
    $xml.Save($manifest)
}
& "$tools\aapt2.exe" link -o "$output\base.apk" -I $sdk --manifest $manifest --rename-manifest-package com.apethor.micmini --min-sdk-version 23 --target-sdk-version 29 --version-code $versionCode --version-name $versionName
Check-Exit
$sources = (Get-ChildItem "$source\java" -Recurse -Filter '*.java' | Where-Object Name -ne 'BootReceiver.java').FullName
& "$java\bin\javac.exe" -encoding UTF-8 --release 8 -classpath $sdk -d "$output\classes" $sources
Check-Exit
& "$java\bin\jar.exe" cf "$output\code.jar" -C "$output\classes" .
Check-Exit
& "$tools\d8.bat" --min-api 23 --lib $sdk --output "$output\dex" "$output\code.jar"
Check-Exit
Copy-Item "$output\base.apk" "$output\unsigned.apk" -Force
& "$java\bin\jar.exe" uf "$output\unsigned.apk" -C "$output\dex" classes.dex
Check-Exit
& "$tools\zipalign.exe" -f 4 "$output\unsigned.apk" "$output\aligned.apk"
Check-Exit
$key = Join-Path $android 'local-build.p12'
if (!(Test-Path $key)) {
    & "$java\bin\keytool.exe" -genkeypair -keystore $key -storetype PKCS12 -storepass android -keypass android -alias mix3voice -dname 'CN=MIX 3 Voice Local Build' -keyalg RSA -keysize 2048 -validity 3650
    Check-Exit
}
& "$tools\apksigner.bat" sign --ks $key --ks-pass pass:android --out $OutputApk "$output\aligned.apk"
Check-Exit
& "$tools\apksigner.bat" verify $OutputApk
Check-Exit
