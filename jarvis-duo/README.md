# JARVIS // DUO 上手指南

## 在 iPhone 上安装

1. 用 USB 数据线连接并解锁 iPhone。如果手机提示「信任此电脑」，在手机上确认。
2. 在 Windows 打开 本机已有的签名工具（例如 Impactor），确认设备列表显示你的 iPhone，再把 `dist/JarvisDuo.ipa` 拖入 Impactor 窗口。按软件提示用自己的 Apple 账户签名安装。
3. 在 iPhone 打开「贾维斯」。如果提示开发者未受信任，到「设置 → 通用 → VPN 与设备管理」查看签名，并在手机上完成信任。如果 iOS 提示需要开发者模式，按手机提示操作。免费个人开发签名通常需要每 7 天重签一次。 [Apple 开发账户说明](https://developer.apple.com/help/account/basics/about-your-developer-account/)

## 用蜂窝网络连接

1. 电脑上双击 [Start-Duo-Bridge.cmd](bridge/Start-Duo-Bridge.cmd)。桥接和 Cloudflare 隧道在后台运行，电脑重启后手动启动。手机只需要「贾维斯」。
2. 双击 [Pair-Duo.cmd](bridge/Pair-Duo.cmd)。隧道就绪后，窗口会显示简短地址和一次性的 6 位配对码，有效期 10 分钟。
3. iPhone 上核对预填地址。地址有变化时，点「清空」后输入新地址，街机键盘的空格键会输入 `-`。输入配对码，再按 A 连接。关掉 Wi‑Fi，发送「请回复连接正常」验证蜂窝网络。

App 会记住上次成功的地址和配对。Cloudflare 快速隧道重建后会换地址。App 连不上时会预填旧地址，重新运行 `Pair-Duo.cmd` 查看新地址，替换后将配对码留空即可沿用原来的配对。 [Cloudflare Quick Tunnels 文档](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)

## 操作与排查

- A 发送，B 补充当前回合，X 连按两次请求停止，按住 Y 录音转文字。第一次使用 Y 时会请求麦克风权限。竖屏时可以用右上角的切换按钮手动开启半折街机布局。
- 点顶部「JARVIS」或键盘上的 START 可切换桌面会话。A 把指令发到当前选中的会话，B 和 X 用于「贾维斯 · 手机语音」。摇杆上下翻看绿色 LCD 的输入，左右切换拼音候选，键盘顶部的「清空」清除当前输入。
- 快捷卡带点按填入草稿，可以补充后再发送。长按编辑，点编辑页顶部的「关闭」退出。让桌面贾维斯推送卡带时会用到 `jarvis-duo-cards` 技能。
- 「设置 → 声音」开启街机按键音和新回复播报，默认关闭。App 在前台时保持亮屏。完全展开时可以收起键盘，半折时键盘固定在折痕一侧。
- 主屏幕添加「贾维斯会话」中号小组件可查看当前选中的会话。它显示状态、当前步骤或回复摘要，以及最近更新时间。打开 App 连接一次后即可同步，后台刷新由 iOS 调度。
- 查看隧道状态时，在电脑上打开 `http://127.0.0.1:8764/api/local/tunnel`。后台日志在 `%LOCALAPPDATA%\JarvisDuo\bridge.log`。当前地址后加 `/api/hello` 可以从手机浏览器检查网络连通性。
- 若 X 提示需要重启，等进行中的桌面任务结束后，通过贾维斯启动器重开 Codex 桌面端。当前仍在运行的旧转发进程只支持 B。

源代码在 `app/www` 和 `app/ios`。在仓库根目录运行以下命令可重建未签名的 IPA。

```powershell
$env:JARVIS_DUO_TOOLCHAIN = 'C:\path\to\toolchain'
$env:JARVIS_DUO_IOS_SDK = 'C:\path\to\iPhoneOS.sdk'
& .\mix3-voice\.venv\Scripts\python.exe -m pip install fonttools brotli
& .\mix3-voice\.venv\Scripts\python.exe .\jarvis-duo\app\ios\build_ipa.py --with-widget
```

带小组件的构建需要 Swift 6.4、包含 WidgetKit 的 iOS SDK，以及 Python 的 `fonttools` 和 `brotli`。Impactor 签名时需要一起注册主 App 和扩展，并为两者分配同一个 App Group。

Windows 构建需要 LLVM clang 和 ld64.lld 位于工具链的 `llvm/bin`，以及可用的 iPhoneOS SDK。带小组件时，`JARVIS_DUO_SWIFT_FRONTEND` 可指向本机的 `swift-frontend.exe`。如未指定，脚本会搜索工具链的 Swift 目录。仅构建主应用时可省略 `--with-widget`。签名完成后，在实体 iPhone 上打开验证配对和小组件。

桥接默认从 `bridge/bin/cloudflared.exe` 启动隧道。将官方 Windows 版 `cloudflared.exe` 放到该位置，或将它加入 PATH。本机配对与诊断使用回环端口。

Duo 使用 [Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font) 字体，适用随包的 [SIL OFL](app/www/licenses/fusion-pixel-OFL.txt)。拼音词典由 [AOSP PinyinIME](https://android.googlesource.com/platform/packages/inputmethods/PinyinIME/) 的词表生成，见 [Apache 2.0](app/www/licenses/Apache-2.0.txt) 和 [来源说明](app/www/licenses/NOTICE.txt)。
