# 贾维斯夜间省电与晨间恢复

每天北京时间凌晨两点和早上八点，在这台 Windows 电脑执行本地贾维斯电源切换。运行 `& '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -B -X utf8 '{{JARVIS_ROOT}}/mix3-voice/watchdog.py'`，等待命令完成并读取最后一行 JSON。程序负责按照北京时间停用或恢复监听，夜间仅在贾维斯面板位于实体屏前台时熄屏，停止手机录音服务，尝试开启 Android 省电模式，并在早上还原原设置。它保留 Wi-Fi 和手机上的其他应用。若返回 busy，等待几秒并只重试一次。night_paused、healthy 或 recovered 表示正常。night_paused 若显示省电模式未开启，可记录系统没有启用，监听和录音仍已停用。若返回 night_error 或 stop，报告原因，不发测试语音，不清除现有巡检停止标记。
