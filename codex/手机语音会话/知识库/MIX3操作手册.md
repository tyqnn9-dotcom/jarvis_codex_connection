# MIX 3 操作手册

## 实体屏保持贾维斯

- 所有需要应用界面的操作默认使用独立虚拟显示区，适用于米家、设置和其他应用。实体屏保留贾维斯操控面板，包名为 `com.apethor.micmini`。
- 电量、网络、安装状态等可直接读取的数据走后台。只有确实需要显示在实体屏上时，先解释原因并等用户确认。用户明确要求在实体屏上操作时，按指令操作并核验。
- 操作前读取本机的 `{{CODEX_SKILLS}}/mix3-control/SKILL.md`。按技能选择 Mobile MCP、已配置的本地助手或具有显示区选择能力的工具。常规界面命令若无法限定显示区，使用虚拟显示助手。

## 独立显示区

- 本机实现位于 `{{JARVIS_ROOT}}/mix3-voice/mix3_virtual_display.py`，底层通过 scrcpy 建立独立显示区。启动参数和支持范围以当前脚本为准。
- 根据脚本输出确认 ADB 设备、显示区编号和临时目录，再请求 `frame.request`，读取 `frame.png`。发送输入时显式指定显示区，例如 `adb -s <设备> shell input -d <显示区编号> tap <x> <y>`。
- 结束时通过 `quit.request` 关闭该次虚拟显示区，必要时用 `dumpsys activity activities` 核验实体屏对应的 Display 0 仍显示贾维斯面板。
- 已在本机 MIX 3 验证米家摄像头预览和 Android 设置页面的滚动可在独立显示区完成，期间实体屏保持贾维斯。

## 连接和安装

- 实现位于 `{{JARVIS_ROOT}}/mix3-voice/mix3_connection.py`。Wi-Fi 优先，USB 可作后备。先确认目标确为用户的 MIX 3。历史实测拔掉 USB 后，局域网中的语音监听、ADB 控制和文件传输仍可用。
- 安装前检查 Android 兼容性、包名和来源。更新需保留现有应用数据，遇到证书指纹变化时核验签名谱系和更新权限，再验证设备上的实际安装版本。
- 米家 `com.xiaomi.smarthome` 曾从 5.5.48 更新到 11.9.705，核验了 APK 签名轮换谱系和保留现有应用数据的能力。网易云音乐 `com.netease.cloudmusic` 曾安装 9.6.35，云鲸智能曾安装 2.11.80。
- MIUI 曾对 ADB 安装返回 `INSTALL_FAILED_USER_RESTRICTED`。此前通过系统文件管理器交给系统安装程序，在用户确认所需权限后继续。涉及 Android 自身授权弹窗时，如实报告状态。
