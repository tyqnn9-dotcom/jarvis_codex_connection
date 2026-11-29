#Requires -Version 5.1
[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$Python = 'python',
    [string]$CodexHomePath = $(if ($env:CODEX_HOME) { $env:CODEX_HOME } else { Join-Path $env:USERPROFILE '.codex' }),
    [string]$ProjectPath = $(Join-Path $env:USERPROFILE 'Documents/ChatGPT/手机语音会话'),
    [switch]$SkipDependencies,
    [switch]$StartMenuShortcut
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$voice = Join-Path $root 'mix3-voice'
$skills = Join-Path $CodexHomePath 'skills'
$projectTemplate = Join-Path $PSScriptRoot (Split-Path $ProjectPath -Leaf)
if (!(Test-Path (Join-Path $projectTemplate 'AGENTS.md'))) {
    $projectTemplate = (Get-ChildItem $PSScriptRoot -Directory | Where-Object {
        Test-Path (Join-Path $_.FullName 'AGENTS.md')
    } | Select-Object -First 1).FullName
}
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Install-Templates([string]$Source, [string]$Destination) {
    foreach ($file in Get-ChildItem $Source -File -Recurse) {
        $relative = $file.FullName.Substring($Source.Length + 1)
        $target = Join-Path $Destination $relative
        $content = [IO.File]::ReadAllText($file.FullName).
            Replace('{{JARVIS_ROOT}}', $root.Replace('\', '/')).
            Replace('{{CODEX_SKILLS}}', $skills.Replace('\', '/'))
        if (Test-Path -LiteralPath $target) {
            if ([IO.File]::ReadAllText($target).Replace("`r`n", "`n") -ne $content.Replace("`r`n", "`n")) {
                Write-Host "Review local file before replacing: $target"
            }
            continue
        }
        if ($PSCmdlet.ShouldProcess($target, 'Install template')) {
            New-Item -ItemType Directory -Force (Split-Path $target -Parent) | Out-Null
            [IO.File]::WriteAllText($target, $content, $utf8)
        }
    }
}

Install-Templates (Join-Path $PSScriptRoot 'skills') $skills
Install-Templates $projectTemplate $ProjectPath

$deviceConfig = Join-Path $voice 'devices.local.toml'
if (!(Test-Path $deviceConfig) -and $PSCmdlet.ShouldProcess($deviceConfig, 'Create local configuration')) {
    $pathForToml = $ProjectPath.Replace('\', '/')
    $encodedPath = ConvertTo-Json -InputObject $pathForToml -Compress
    $template = [IO.File]::ReadAllText((Join-Path $voice 'devices.example.toml'))
    [IO.File]::WriteAllText($deviceConfig, $template.TrimEnd() + "`nwork_project = $encodedPath`n", $utf8)
}

if (!$SkipDependencies -and $PSCmdlet.ShouldProcess($voice, 'Install Python dependencies')) {
    $venv = Join-Path $voice '.venv'
    $venvPython = Join-Path $venv 'Scripts/python.exe'
    if (!(Test-Path $venvPython)) {
        & $Python -m venv $venv
        if ($LASTEXITCODE) { throw 'Could not create the Python virtual environment.' }
    }
    & $venvPython -m pip install -r (Join-Path $voice 'requirements.txt')
    if ($LASTEXITCODE) { throw 'Could not install Python dependencies.' }
}

if ($PSCmdlet.ShouldProcess($voice, 'Build Windows Codex launchers')) {
    & (Join-Path $PSScriptRoot 'Build-Launchers.ps1')
}

if ($StartMenuShortcut -and $PSCmdlet.ShouldProcess('Jarvis Codex', 'Create Start menu shortcut')) {
    $programs = [Environment]::GetFolderPath('Programs')
    $shortcutPath = Join-Path $programs 'Jarvis Codex Repository.lnk'
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut($shortcutPath)
    $shortcut.TargetPath = Join-Path $voice 'JarvisDesktopStart.exe'
    $shortcut.WorkingDirectory = $voice
    $shortcut.Save()
}
