#Requires -Version 5.1
$ErrorActionPreference = 'Stop'
$voice = Join-Path (Split-Path $PSScriptRoot -Parent) 'mix3-voice'
$csc = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
if (!(Test-Path $csc)) { throw 'The .NET Framework C# compiler was not found.' }

& $csc /nologo /codepage:65001 /target:exe "/out:$voice\jarvis-codex.exe" "$voice\CodexRelayLauncher.cs"
if ($LASTEXITCODE) { throw 'Could not build the Codex relay launcher.' }
& $csc /nologo /codepage:65001 /target:winexe /reference:System.Windows.Forms.dll "/out:$voice\JarvisDesktopStart.exe" "$voice\JarvisDesktopStart.cs"
if ($LASTEXITCODE) { throw 'Could not build the desktop launcher.' }
