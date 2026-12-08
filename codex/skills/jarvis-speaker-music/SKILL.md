---
name: jarvis-speaker-music
description: 在 REDMI Pad 2 SE 上通过 Marshall STANMORE III 播放网易云音乐。适用于打开音箱点歌、播放指定歌曲或艺人，以及“放我喜欢的音乐”（默认用音箱随机播放同名歌单）。
---

# 用蓝牙音箱播放网易云音乐

1. 按 [开关蓝牙音箱](../jarvis-bluetooth-speaker/SKILL.md) 解析 REDMI Pad 2 SE 的当前 ADB 目标。每条命令用 `adb -s <目标>`。若已核对 STANMORE III 是平板的当前 A2DP 输出，可直接点歌。否则在平板米家核对「Stanmore」房间的「音响」插座，按需通电，再从蓝牙设置连接。若显示「已保存」，点设备名称连接，等到显示「已连接 | 使用中（媒体）」。配对问题沿用音箱技能的现场处理。
2. “放我喜欢的音乐”默认走音箱，在网易云音乐「我的 → 我喜欢的音乐」播放同名歌单。打开「当前播放」队列，核对模式显示「随机」；如有必要，点队列顶部的播放模式按钮切换，再读回模式。已经在随机播放该歌单时沿用当前队列。
3. 指定歌曲或艺人时，打开平板的网易云音乐 `com.netease.cloudmusic`。若界面树为空，可用实时截图识别搜索框和结果。输入歌名或艺人并提交搜索，指定歌曲时核对歌名、艺人和指定版本再点播。用户只说艺人时可从该艺人的热门或最近爱听的曲目选一首，并在结果中报出曲名。语音中的「盖」在中文说唱语境下可按 GAI 周延搜索。
4. 用 `adb shell dumpsys media_session` 核对网易云音乐的曲目和 `PLAYING`，用 `dumpsys audio` 和蓝牙状态核对媒体输出仍指向 STANMORE III。播放后将平板切回 `com.apethor.micmini/.MainActivity`，用 `dumpsys window` 确认前台，并确认音乐继续播放。根据核验结果报告实际播放的版本、输出设备或当前阻碍。
