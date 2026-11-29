# iPhone Duo 客户端（JARVIS // DUO）

## 组成

- 手机端是像素风 iOS App「贾维斯」，源码在 `{{JARVIS_ROOT}}/jarvis-duo/app`。界面在 `app/www`，原生壳是 `app/ios/main.m`。在 Windows 上运行 `app/ios/build_ipa.py` 产出未签名的 `dist/JarvisDuo.ipa`，再由用户用 本机的 iOS 签名工具 签名安装。免费 Apple ID 每 7 天要重签。
- 电脑端是桥接服务 `{{JARVIS_ROOT}}/jarvis-duo/bridge/duo_bridge.py`，用 `{{JARVIS_ROOT}}/mix3-voice/.venv` 运行。它复用贾维斯的通路：`codex queue` 提交指令，app-server 只读 `thread/turns/list` 获取进度，桌面 relay 命名管道负责补充（`turn/steer`）和停止（`turn/interrupt`），转写用 sherpa-onnx 同款模型。默认连接「贾维斯 · 手机语音」会话，可在 App 中切换桌面会话。
- 从 Duo 发出的指令带有 `【DUO】` 标记和图文回复说明，不要求 `MIX3_SPEECH` 口播注释。

## 连接方式（2026-11-29 用户确认）

- 手机只需安装「贾维斯」。电脑使用 Cloudflare 快速隧道，`bridge/bin/cloudflared.exe` 把 `127.0.0.1:8765` 映射到 `https://<随机词>.trycloudflare.com`。
- 快速隧道重建后会换地址。App 会复用上次连通的地址，连续连接失败后弹出地址框，并预填旧地址。换地址时配对码可以留空，沿用原配对。输入简短地址时，空格键输入 `-`，App 会自动补全域名。
- 快速隧道不支持 SSE，App 改用 `/api/wait` 长轮询。本机工具走 `http://127.0.0.1:8764`，`/api/local/*` 只在这个回环端口提供。

## 常用操作

- 启动或重启：双击 `bridge/Start-Duo-Bridge.cmd`，会无窗口运行并清理旧进程。查看地址和 6 位配对码：双击 `bridge/Pair-Duo.cmd`。日志在 `%LOCALAPPDATA%/JarvisDuo/bridge.log`。按用户偏好，不设开机自启。
- 安装、配对和蜂窝测试步骤见 `{{JARVIS_ROOT}}/jarvis-duo/README.md`。
- 推送快捷卡带：使用技能 `{{CODEX_SKILLS}}/jarvis-duo-cards/SKILL.md`。
- X 停止依赖扩展后的 `desktop_relay.py`。relay 是旧进程时，接口会返回 `restart`，需要通过贾维斯启动器重启 Codex 桌面后才生效。
- 2026-11-29 已验证：从 Duo 发出的自检指令约 19 秒收到「DUO 链路正常」；配对和令牌鉴权正常；测试音频转写约 0.2–1.5 秒；卡带推送技能正常；IPA 能编译出 arm64 iOS 15 二进制。真机安装、蜂窝网络连接和折叠检测还待用户实测。
- 2026-11-29 Cloudflare 联调：桌面浏览器通过公网 HTTPS 完成配对、长轮询、重开后复用地址，以及模拟旧地址失效后免重新配对换址。公网无法访问本机配对码接口。通过隧道提交自检并在约 49 秒后读到贾维斯回复。新版 IPA 已重新构建，并核对了包内网页资源。
