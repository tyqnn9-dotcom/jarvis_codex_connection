# JARVIS // DUO 上手指南

## 在 iPhone 上安装

1. 用 USB 数据线连接并解锁 iPhone。如果手机提示「信任此电脑」，在手机上确认。
2. 在 Windows 打开 [Impactor.exe](../tools/Impactor.exe)，确认设备列表显示你的 iPhone，再把 [JarvisDuo.ipa](dist/JarvisDuo.ipa) 拖入 Impactor 窗口。按软件提示用自己的 Apple 账户签名安装。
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

源代码在 `app/www` 和 `app/ios`。在项目根目录运行以下命令可重建未签名的 IPA。

```powershell
& 'D:\codex\mix3-voice\.venv\Scripts\python.exe' app/ios/build_ipa.py --with-widget
```

带小组件的构建需要 Swift 6.4、包含 WidgetKit 的 iOS SDK，以及 Python 的 `fonttools` 和 `brotli`。Impactor 签名时需要一起注册主 App 和扩展，并为两者分配同一个 App Group。

## 小游戏卡带

从贾维斯的卡带库打开「实体轮盘」。手机完全展开时才运行游戏。折叠、退出卡带或把贾维斯切到后台，游戏页面会卸载。只要贾维斯进程还在，重新打开同版本卡带时可以继续当前桌。实体轮盘已内置，可以离线打开。

更新到支持小游戏卡带的桥接后，可以在电脑上发布自己的游戏资源。以 `my-game.json` 为例，文件需要包含 `id`（与文件名一致）、`title`、正整数 `version`、`css` 和 `js`。脚本可以在 iframe 内创建游戏界面，使用 `Cartridge.state` 读取当前桌的快照，通过 `Cartridge.save(state)` 回传最多 64 KiB 的 JSON 快照。游戏资源中需要使用的图片、声音和字体可内嵌为 data URL。仅发布自己信任的资源。

```powershell
& 'D:\codex\mix3-voice\.venv\Scripts\python.exe' bridge/game_cartridges.py .\my-game.json
```

手机重新打开卡带库就能发现新资源，日常发布无需重启桥接。首次打开会下载卡带。缓存保留期间可以离线打开。更新已有卡带需要增加 `version`，新版会从自己的初始状态启动。

用发布脚本打包的小游戏会自动禁用文字选中、复制和长按菜单。可正常点击控件、拖动、绘画和填写表单。

从贾维斯 0.2.33 和桥接 0.2.8 起，只有明确需要外屏的卡带才在包内设置 `"coverCamera": true`。已声明的卡带可以用 `Cartridge.setCover?.({title, detail})` 提供外屏文案。用户在展开的内屏点「双屏相机」后，贾维斯才会开启后置相机预览并请求由系统呈现外屏。合上、退出卡带或离开前台会关闭模式。



## 从仓库恢复 OTA 卡带

运行 `bridge/game_cartridges.py` 发布 `bridge/published-cartridges/` 中需要的 JSON。发布器会检查版本，避免覆盖同版或较新版。静湖垂钓的扩展资源及校验清单在 `bridge/published-assets/quiet-lake`，启用时把整个 `quiet-lake` 目录放入本机 Duo 桥接的 `game-assets` 目录，并保持清单和资源来自同一版本。用现有 App 重新打开卡带库可获取新资源。
