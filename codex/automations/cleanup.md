# MIX 3 后台清理

每天检查这台 MIX 3 一次。请直接运行 Windows 命令：& '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -X utf8 '{{JARVIS_ROOT}}/mix3-voice/mix3_cleanup.py'。该脚本会识别同一台 MIX 3，仅在手机熄屏时释放空闲缓存进程，并保留贾维斯、系统进程、正在使用的应用及常用应用。手机离线、亮屏或没有符合条件的进程时，结束本次检查。不要唤醒手机、操作最近任务界面、强制停止应用或清除应用数据。
