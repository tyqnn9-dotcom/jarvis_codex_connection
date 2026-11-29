---
name: jarvis-camera
description: Quickly open and inspect the living-room Xiaomi camera in Mi Home on the MIX 3 virtual display. Use for 打开客厅摄像头, 看看家里的猫, or requests to inspect that camera's live view.
---

# 客厅米家摄像头

Read the local [MIX 3 skill](../mix3-control/SKILL.md). For the living-room camera, use the helper from PowerShell. It opens Mi Home on a temporary virtual display, recognizes the camera card's play control, captures the preview, and closes the display.

    $preview = Join-Path $env:TEMP ("jarvis-camera-{0}.png" -f [guid]::NewGuid())
    & '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -X utf8 "$env:USERPROFILE/.codex/skills/jarvis-camera/scripts/camera_preview.py" $preview

Inspect the returned image with the local image tool. Check the visible timestamp and content before reporting a live result. Remove the temporary image after inspection and keep it out of the knowledge base. For another camera, changed UI, offline preview, or a requested interactive view, use the usual MIX 3 virtual-display workflow and visually select the intended control. Keep the physical screen on Jarvis. When checking the pets, read the 家里的猫 section in the project's 知识库/常用任务.md.
