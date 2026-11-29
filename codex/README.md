# Windows 与 Codex 安装

安装并登录 Codex 桌面端，准备 Python 3.12 x64 和 Node.js。电脑上需要 Android Platform-Tools。需要独立虚拟屏时，再准备与 `mix3_virtual_display.py` 中版本匹配的 scrcpy server。

从仓库根目录在 PowerShell 运行：

```powershell
.\codex\Install-Jarvis.ps1 -Python 'C:\path\to\python.exe' -StartMenuShortcut
```

脚本创建 `mix3-voice/.venv`，安装 Python 依赖，构建 Windows 启动器和 Codex 转发程序，安装六个用户技能，并将项目操作说明和知识库装入“文档 → ChatGPT → 手机语音会话”。用 `-ProjectPath` 和 `-CodexHomePath` 可指定其他目标。看到 `Review local file before replacing` 时，对比后自行合并已有文件。仓库里的 `{{JARVIS_ROOT}}` 和 `{{CODEX_SKILLS}}` 在安装模板时会替换成绝对路径。

## 运行前配置

- 在 Codex 桌面端打开安装脚本准备的工作目录，创建「贾维斯 · 手机语音」会话。将该会话 UUID 写入 `mix3-voice/work-conversation.id`，使用 UTF-8 无 BOM。迁移到原有会话时，确认它的工作目录与 `devices.local.toml` 中的 `work_project` 一致。项目权限由本地 Codex 设置管理，按需参考 [项目配置示例](project-config.example.toml)。
- 安装 `@mobilenext/mobile-mcp`，将 [Mobile MCP 示例](mobile-mcp.example.toml) 按实际路径合入自己的 Codex 配置，再用 `codex mcp get mobile-mcp` 检查。Codex 桌面端重启后载入新配置和技能。
- 首次使用 Duo 的补充和停止，先退出已有 Codex 桌面进程，再从开始菜单的「Jarvis Codex Repository」或 `mix3-voice/JarvisDesktopStart.exe` 启动。转发密钥由程序在本地生成。
- 在 `mix3-voice/models` 准备运行模型，目录和文件名见 [模型清单](models.md)。原有安装可以在同一电脑上复用已有模型目录。
- 按 [Android 配置说明](../android/README.md) 填写本机设备信息。迁移现有部署时，可以从旧目录在本地迁移声纹和会话绑定，或者重新录入、重新绑定。
- [自动化模板](automations/README.md) 包含巡检、夜间恢复和后台清理的提示词和运行频率。部署时按实际安装路径在 Codex 中绑定本地项目和会话。
