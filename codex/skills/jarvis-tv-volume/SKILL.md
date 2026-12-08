---
name: jarvis-tv-volume
description: 在局域网查询或调整客厅 Redmi A65 的音量，或按一次电源键关电视。适用于关闭电视、关闭客厅电视、电视音量调到六和查询电视音量。
---

# 客厅电视遥控

Use the local helper directly in PowerShell. It identifies the television, reads the current level, applies the requested change, and confirms the level after each press.

    & '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -X utf8 "$env:USERPROFILE/.codex/skills/jarvis-tv-volume/scripts/tv_volume.py" set 6

Use `status` for a read-only check and `step -1` or `step 1` for a small adjustment. Replace the number with the user's requested level or step count. Give the confirmed final result. If the helper reports a mismatch after sending a key, read the current level before deciding whether to retry. For troubleshooting, see the 客厅电视 section in the project's 知识库/常用任务.md.

## 关闭电视

    & '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -X utf8 "$env:USERPROFILE/.codex/skills/jarvis-tv-volume/scripts/tv_volume.py" power-key

脚本先核对客厅 Redmi A65，再发送一次遥控器电源键。这个键会切换电源状态。同一次请求只按一次，已知电视关闭时跳过。用户已现场确认此操作能关闭电视，关后 DLNA 和 MiLink 仍可能在线。没有现场或独立的屏幕状态核验时，报告已发送电源键。
