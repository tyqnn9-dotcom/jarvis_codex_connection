param(
    [Parameter(Mandatory)][ValidatePattern('^[a-zA-Z0-9_. -]{1,32}$')][string]$Ssid,
    [Parameter(Mandatory)][ValidatePattern('^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$')][string]$Bssid,
    [Parameter(Mandatory)][string]$OutputApk,
    [ValidatePattern('^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$')][string]$AlternateBssid
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$android = Join-Path (Split-Path $PSScriptRoot) 'android-build'
$jdk = (Get-ChildItem $android -Directory -Filter 'jdk-17*' | Select-Object -First 1).FullName
$env:JAVA_HOME = $jdk
$sdk = Join-Path $android 'android-35-ext15/android.jar'
$tools = Join-Path $android 'android-15'
$build = Join-Path $android 'pad-wifi-recovery-out'
New-Item -ItemType Directory -Force $build,"$build/classes","$build/dex" | Out-Null
@"
package com.apethor.padwifirecovery;
final class TrustedHome {
    static final String SSID = "\"$Ssid\"";
    static final String BSSID = "$Bssid";
    static boolean allows(String bssid) {
        return BSSID.equalsIgnoreCase(bssid) || (!"$AlternateBssid".isEmpty()
                && "$AlternateBssid".equalsIgnoreCase(bssid));
    }
}
"@ | Set-Content -LiteralPath "$build/TrustedHome.java" -Encoding utf8NoBOM
& "$tools/aapt2.exe" link -o "$build/base.apk" -I $sdk --manifest "$PSScriptRoot/AndroidManifest.xml" --min-sdk-version 31 --target-sdk-version 34 --version-code 3 --version-name 1.2
& "$jdk/bin/javac.exe" -encoding UTF-8 --release 8 -classpath $sdk -d "$build/classes" "$PSScriptRoot/RecoveryService.java" "$PSScriptRoot/StartReceiver.java" "$build/TrustedHome.java"
& "$jdk/bin/jar.exe" cf "$build/code.jar" -C "$build/classes" .
& "$tools/d8.bat" --min-api 31 --lib $sdk --output "$build/dex" "$build/code.jar"
Copy-Item -LiteralPath "$build/base.apk" -Destination "$build/unsigned.apk" -Force
& "$jdk/bin/jar.exe" uf "$build/unsigned.apk" -C "$build/dex" classes.dex
& "$tools/zipalign.exe" -f 4 "$build/unsigned.apk" "$build/aligned.apk"
& "$tools/apksigner.bat" sign --ks "$android/local-build.p12" --ks-pass pass:android --out $OutputApk "$build/aligned.apk"
& "$tools/apksigner.bat" verify $OutputApk
