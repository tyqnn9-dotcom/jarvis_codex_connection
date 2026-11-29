# 贾维斯仓库

后续在此仓库维护 Codex 安装、iPhone Duo、MIX 3 和 REDMI Pad 源码。先查阅 [README](README.md) 和对应端的安装说明。

- Android 手机和平板共享 `mix3-voice/micmini`。改动 Java、Android Manifest 或面板协议时，分别构建和校验两个 APK。
- Duo 原生和 Web 源码在 `jarvis-duo/app`，桥接服务在 `jarvis-duo/bridge`。改动事件、状态和消息字段时，同时核对客户端和桥接。
- Codex 安装入口是 `codex/Install-Jarvis.ps1`。项目操作手册和技能在安装时展开本机路径。
- 设备地址和序列号、Codex 登录和会话、声纹、签名、配对数据和运行日志放在 Git 忽略的本机位置。
