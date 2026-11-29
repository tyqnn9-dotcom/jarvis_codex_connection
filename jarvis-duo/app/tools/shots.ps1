$ErrorActionPreference = 'SilentlyContinue'
# Screenshots of the live app (served by the bridge) inside exact-size iPhone Duo frames.
$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$out = Join-Path $PSScriptRoot 'shots'
New-Item -ItemType Directory -Force $out | Out-Null
$tok = (Get-Content (Join-Path $PSScriptRoot '..\..\bridge\tests\token.txt') -Raw).Trim()
$preview = 'file:///' + (Join-Path $PSScriptRoot 'preview.html').Replace('\', '/')
$views = [ordered]@{ outer = '544,756'; outerdeck = '544,756'; landscape = '968,704'; landdeck = '968,704'; portrait = '704,968'; fold = '704,968' }
if ($args.Count) { $sel = $args } else { $sel = $views.Keys }
foreach ($v in $sel) {
  $prof = Join-Path $env:TEMP "duo-shot-$v"
  & $chrome --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files --user-data-dir=$prof --force-device-scale-factor=2 --virtual-time-budget=5000 --window-size=$($views[$v]) --screenshot="$out\$v.png" "$preview`?v=$v&t=$tok" 2>$null | Out-Null
}
Get-ChildItem $out | Select-Object Name, Length
