$ErrorActionPreference = 'SilentlyContinue'
Set-Location $PSScriptRoot
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
New-Item -ItemType Directory -Force shots | Out-Null
$views = [ordered]@{ outer = '564,776'; landscape = '988,724'; portrait = '724,988'; fold = '724,988'; fold3d = '840,860' }
foreach ($v in $views.Keys) {
  & $chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --virtual-time-budget=3000 --window-size=$($views[$v]) --screenshot="$PWD\shots\$v.png" "file:///$($PWD.Path.Replace('\','/'))/index.html#$v" 2>$null | Out-Null
}
& $chrome --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --virtual-time-budget=3000 --window-size=1900,2000 --screenshot="$PWD\shots\gallery.png" "file:///$($PWD.Path.Replace('\','/'))/index.html" 2>$null | Out-Null
Get-ChildItem shots | Select-Object Name, Length
