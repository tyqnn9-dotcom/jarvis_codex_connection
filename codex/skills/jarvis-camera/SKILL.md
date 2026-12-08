---
name: jarvis-camera
description: 在 REDMI Pad 2 SE 的米家打开客厅小米摄像头实时画面，查看家里的猫，并按需回传截图。
---

# 客厅米家摄像头

1. 用 `{{JARVIS_ROOT}}/mix3-voice/mix3_connection.py --tablet` 解析并核对平板当前无线 ADB 地址。每个 Mobile MCP 或 ADB 命令都显式指定该平板目标。平板不可达时报告状态。
2. 打开米家 `com.xiaomi.smarthome`。在「全屋」或「客厅」找到标注「客厅」的「小米智能摄像机 云台版2K」卡片，点该卡片的「进入」。查看当前界面定位控件。如出现固件升级提示，点「取消」继续查看实时画面。
3. 等摄像头画面出现并核对连续画面的时间戳在前进。需要回传时捕获平板当前画面，只截取视频区域并保留摄像头时间戳。用图片查看工具检查实际交付的截图。查看家里的猫时按项目知识库「家里的猫」辨认，画面不清时直接说明。摄像头画面不入知识库。
4. 完成后启动 `com.apethor.micmini/.MainActivity`，用 `dumpsys activity activities` 确认 `topResumedActivity` 是贾维斯。平板是客厅看猫和取图的默认设备。
