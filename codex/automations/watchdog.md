# 贾维斯 Wi‑Fi 监听巡检

每 30 分钟巡检一次「贾维斯」的 MIX 3 Wi-Fi 语音监听和桌面 Codex 会话。只在这台 Windows 电脑运行下面的本地程序，并根据它最后一行的 JSON 处理结果：
& '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -X utf8 '{{JARVIS_ROOT}}/mix3-voice/watchdog.py'

程序自己核验设备身份、麦克风的实时数据和桌面会话，自己处理最多三次恢复。等待命令结束；如果返回进程会话 ID，可以轮询直到完成。不要再另外重复尝试，不要提交测试语音或读取用户对话。healthy、busy 或 night_paused 时结束此轮，无需通知。night_paused 表示北京时间 02:00 至 08:00 计划内停用监听，保持当前自动化启用。night_error 时简要记录夜间省电的错误，不要启动监听或暂停巡检。recovered 时简要记下已恢复和尝试次数。

如果 state 为 stop，读取 {{JARVIS_ROOT}}\mix3-voice\watchdog-automation-id.txt 中的这项自动化 ID，用 automation_update 暂停该自动化。保留原来的名字、提示、每 30 分钟频率、目标聊天和通知设置，仅将 status 改为 PAUSED。如果需要先用 mode=view 查看现有字段。确认它已暂停，并说明原因与尝试次数，等待用户人工重启。不要创建替代自动化，也不要清除 watchdog-stopped.json。
