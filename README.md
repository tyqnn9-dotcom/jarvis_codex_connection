# 贾维斯 · Codex Connection

一个仓库维护 Windows Codex 集成、iPhone Duo、MIX 3 手机和 REDMI Pad 2 SE 平板。

| 目录 | 内容 |
| --- | --- |
| [codex/](codex) | 安装脚本、Mobile MCP 配置模板、六个技能、手机语音会话项目和三个巡检任务模板 |
| [jarvis-duo/](jarvis-duo) | iPhone App 原生壳、Web 界面、小组件、Windows 桥接及配对工具 |
| [mix3-voice/](mix3-voice) | Windows 语音监听、转写、播报、Codex 转发、设备面板及巡检 |
| [android/](android) | MIX 3 与 REDMI Pad 的构建、配对和验证流程。两端共享 Android 源码 |

## 安装与维护

1. 按 [Codex 安装指南](codex/README.md) 准备 Windows 端和「手机语音会话」项目。
2. 按 [Android 指南](android/README.md) 构建两种 APK、登记设备并启动监听。
3. 按 [iPhone Duo 指南](jarvis-duo/README.md) 构建和签名 IPA，再启动桥接和配对。

后续从同一仓库修改源码并提交。说明或技能有更新时，检查安装脚本提示的差异，再将更新同步到本机活动项目。设备序列号、局域网地址、签名、配对数据、语音声纹、Codex 登录和会话数据保存在各机器本地。`devices.example.toml` 和 Mobile MCP 示例可以作为新机器的配置起点。第三方工具链、模型和构建产物按各端指南准备。
