param([string]$OutputApk, [switch]$Tablet, [string]$Toolchain)
$ErrorActionPreference = 'Stop'
$base = $PSScriptRoot
if (!$OutputApk) {
    $filename = if ($Tablet) { 'jarvis-tablet.apk' } else { 'mix3-usb-mic.apk' }
    $OutputApk = Join-Path $base $filename
}
$android = if ($Toolchain) { $Toolchain } else { Join-Path $base 'android-build' }
$java = (Get-ChildItem $android -Directory -Filter 'jdk-17*' | Where-Object { Test-Path "$($_.FullName)\bin\javac.exe" } | Select-Object -First 1).FullName
$sdk = Join-Path $android 'android-35-ext15\android.jar'
$tools = Join-Path $android 'android-15'
$env:JAVA_HOME = $java
$source = Join-Path $base 'micmini\app\src\main'
$output = Join-Path $base 'android-build/out'
New-Item -ItemType Directory -Force $output,"$output\classes","$output\dex" | Out-Null

function Check-Exit { if ($LASTEXITCODE -ne 0) { throw "Android build failed with exit code $LASTEXITCODE" } }

$versionCode = if ($Tablet) { 115 } else { 110 }
$versionName = if ($Tablet) { '2.4-tablet' } else { '1.9-panel' }
& "$tools\aapt2.exe" link -o "$output\base.apk" -I $sdk --manifest "$source\AndroidManifest.xml" --rename-manifest-package com.apethor.micmini --min-sdk-version 23 --target-sdk-version 29 --version-code $versionCode --version-name $versionName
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
$key = Join-Path $base 'android-build/local-build.p12'
if ($env:JARVIS_ANDROID_KEYSTORE) { $key = $env:JARVIS_ANDROID_KEYSTORE }
if (!(Test-Path $key)) {
    & "$java\bin\keytool.exe" -genkeypair -keystore $key -storetype PKCS12 -storepass android -keypass android -alias mix3voice -dname 'CN=MIX 3 Voice Local Build' -keyalg RSA -keysize 2048 -validity 3650
    Check-Exit
}
& "$tools\apksigner.bat" sign --ks $key --ks-pass pass:android --out $OutputApk "$output\aligned.apk"
Check-Exit
& "$tools\apksigner.bat" verify $OutputApk
Check-Exit
