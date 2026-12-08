# 贾维斯 · Codex Connection

一个仓库维护 Windows Codex 集成、iPhone Duo、MIX 3 手机和 REDMI Pad 2 SE 平板。

| 目录 | 内容 |
| --- | --- |
| [codex/](codex) | 安装脚本、Mobile MCP 配置模板、11 项设备与卡带技能、手机语音会话模板和巡检参考 |
| [jarvis-duo/](jarvis-duo) | iPhone App 原生壳、Web 界面、小组件、Windows 桥接及配对工具 |
| [mix3-voice/](mix3-voice) | Windows 语音监听、转写、播报、Codex 转发、设备面板及巡检 |
| [android/](android) | MIX 3 与 REDMI Pad 的构建、配对和验证流程。两端共享 Android 源码 |

## 已实现能力

- iPhone Duo 客户端支持语音和文字会话、截图回传、运行中补充指令、快捷指令、可交互 3D 立体书和 OTA 游戏卡带。
- Android 平板支持语音唤醒与播报、实时进度、额度、图文回复和语音补充。和 MIX 3 共用 Android 源码，按目标构建独立 APK。
- 设备技能包括米家摄像头、电视音量、蓝牙音箱、网易云随机歌单、淘宝和闪购。平板 Wi-Fi 恢复组件需要在本地为授权接入点构建。
- [已发布 Duo 卡带及扩展资源](jarvis-duo/bridge/published-cartridges) 可用于本地部署。个人相册、配对、会话及设备状态由每台机器保存。

## 安装与维护

1. 按 [Codex 安装指南](codex/README.md) 准备 Windows 端和「手机语音会话」项目。
2. 按 [Android 指南](android/README.md) 构建两种 APK、登记设备并启动监听。
3. 按 [iPhone Duo 指南](jarvis-duo/README.md) 构建和签名 IPA，再启动桥接和配对。

后续从同一仓库修改源码并提交。说明或技能有更新时，检查安装脚本提示的差异，再将更新同步到本机活动项目。设备序列号、局域网地址、签名、配对数据、语音声纹、Codex 登录和会话数据保存在各机器本地。`devices.example.toml` 和 Mobile MCP 示例可以作为新机器的配置起点。第三方工具链、模型和构建产物按各端指南准备。
