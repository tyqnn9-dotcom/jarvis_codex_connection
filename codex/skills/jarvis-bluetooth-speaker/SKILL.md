---
name: jarvis-bluetooth-speaker
description: 用 REDMI Pad 2 SE 的米家控制 Marshall STANMORE III 音箱的专用插座，并在平板配对或连接媒体音频。适用于开关蓝牙音箱、打开或关闭 Stanmore、连接 ST 音箱。
---

# 开关蓝牙音箱

1. 用 `{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe` 运行 `{{JARVIS_ROOT}}/mix3-voice/mix3_connection.py --tablet`。将输出明确传给 `{{JARVIS_ROOT}}/android-tools/platform-tools/adb.exe -s <目标>`。设备不可达时报告平板连接状态。
2. 在平板打开米家 `com.xiaomi.smarthome`。在「Stanmore」房间或全屋找到名为「音响」且归属 Stanmore 的插座。用当前界面确认名称、房间和电源图标。平板米家实测灰色图标为关，绿色为开。只在目标状态不同时点一次右上角电源按钮，刷新核对。旁边归属 `mix3` 的 AlmLbs 插座为手机充电器，保持原状态。
3. 开启音箱且需要平板作为音源时，启用平板蓝牙并打开系统蓝牙设置（`adb -s <目标> shell am start -a android.settings.BLUETOOTH_SETTINGS`）。选择音频设备 `STANMORE III`。如果首次配对时搜索不到，让现场用户确认音箱机身电源已开，短按 SOURCE 选蓝牙，再长按 SOURCE 到蓝牙指示灯红色闪动。以设置中显示已连接及媒体音频可用为准。[Marshall 配对说明](https://www.marshall.com/au/en/support/speakers/support-for-stanmore-iii/how-to-connect-and-pair)
4. 关闭音箱时只断开「音响」插座电源，按卡片回读确认。保留平板蓝牙和已有配对。
5. 完成后回到平板贾维斯面板并核对前台。现场用户需要按音箱配对键时可留在蓝牙搜索页等接续。插座供电和蓝牙连接分别核对。
