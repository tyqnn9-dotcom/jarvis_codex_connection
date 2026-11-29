@echo off
chcp 65001 >nul
rem Shows the current public address and a one-time 6-digit pairing code for the iPhone Duo app.
powershell -NoProfile -Command "try { $r = Invoke-RestMethod http://127.0.0.1:8764/api/local/paircode; $short = ($r.url -replace '^https://','' -replace '\.trycloudflare\.com$',''); Write-Host ''; Write-Host '  JARVIS // DUO' -ForegroundColor Cyan; Write-Host '  地址：' $short -ForegroundColor Green; Write-Host '        (完整地址' $r.url ')'; if (-not $r.live) { Write-Host '  隧道还在连接，稍等几秒再试' -ForegroundColor Yellow }; Write-Host '  配对码：' $r.code -ForegroundColor Yellow; Write-Host '  10 分钟内在 iPhone 上输入。'; Write-Host '' } catch { Write-Host '桥接服务未运行，请先双击 Start-Duo-Bridge.cmd' -ForegroundColor Red }"
pause
