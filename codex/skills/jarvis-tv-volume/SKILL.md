---
name: jarvis-tv-volume
description: Read or quickly adjust the living-room Redmi A65 TV volume over Wi-Fi. Use for Jarvis requests such as 电视音量调到六, 放大一点, or 电视现在几格.
---

# 客厅电视音量

Use the local helper directly in PowerShell. It identifies the television, reads the current level, applies the requested change, and confirms the level after each press.

    & '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -X utf8 "$env:USERPROFILE/.codex/skills/jarvis-tv-volume/scripts/tv_volume.py" set 6

Use `status` for a read-only check and `step -1` or `step 1` for a small adjustment. Replace the number with the user's requested level or step count. Give the confirmed final result. If the helper reports a mismatch after sending a key, read the current level before deciding whether to retry. For troubleshooting, see the 客厅电视 section in the project's 知识库/常用任务.md.
