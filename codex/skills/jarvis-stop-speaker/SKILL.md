---
name: jarvis-stop-speaker
description: 停止 REDMI Pad 2 SE 的网易云音乐播放并给 Marshall STANMORE III 音箱断电。适用于“停止播放并关音箱”“停歌关蓝牙音响”等同时要求停歌和关音箱的指令。
---

# 停歌并关闭蓝牙音箱

1. 按 [开关蓝牙音箱](../jarvis-bluetooth-speaker/SKILL.md) 解析 REDMI Pad 2 SE 的无线 ADB 目标。所有 ADB 操作显式加 `-s <目标>`。
2. 用 `shell dumpsys media_session` 核对网易云音乐 `com.netease.cloudmusic` 的播放和媒体按键路由。当网易云音乐正在播放且接收媒体按键时，发送 `shell input keyevent KEYCODE_MEDIA_PAUSE`，再回读 `PAUSED` 或 `STOPPED`。已经暂停时跳过。若按键指向其他应用，改用网易云音乐自己的播放器暂停。
3. 按音箱技能在米家找到「Stanmore」房间的「音响」插座；仅在绿色开启时点一次电源，等待图标变灰并复核。保留平板蓝牙、已有配对和其他插座状态。将平板切回贾维斯，核对前台，分别报告停歌及断电结果。
