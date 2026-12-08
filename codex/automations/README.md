# Codex 本机自动化模板

这些提示词来自现有的「手机语音会话」工作流。安装时按本机路径替换 `{{JARVIS_ROOT}}`，并在 Codex 中选中对应的本机项目与会话。时间使用北京时间。

| 任务 | 频率 | 提示词 |
| --- | --- | --- |
| 贾维斯 Wi-Fi 监听巡检 | 每 30 分钟 | [watchdog.md](watchdog.md) |
| 贾维斯夜间省电与晨间恢复 | 每天 02:00 和 08:00 | [night-power.md](night-power.md) |
| MIX 3 后台清理 | 每天 04:00 | [cleanup.md](cleanup.md) |

若希望巡检触发停止条件时自动暂停自己的计划，在 `mix3-voice/watchdog-automation-id.txt` 记录新安装中巡检任务自己的 ID。


## 平板电量巡检

在维护会话里安排每 30 分钟检查 REDMI Pad。使用配置的平板序列号和 `mix3_connection.py --tablet` 解析当前连接，再从 `adb -s <目标> shell dumpsys battery` 读取电量和外部供电。确认平板专用插座的身份及开关状态后，低于 20% 时打开、高于 80% 时关闭。没有供电且无需切换时每小时实查一次。切换后读回米家和供电状态，最后返回贾维斯面板。需要设置插座安装位置和目标维护会话时使用本机配置。
