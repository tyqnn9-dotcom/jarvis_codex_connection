---
name: jarvis-taobao
description: 在用户的 REDMI 平板淘宝 App 上搜索、选品、加购和查订单物流。也适用于先到小红书查经验再去淘宝选品。
---

# 平板淘宝

## 连接平板

- 按手机语音会话项目的约定，运行 `{{JARVIS_ROOT}}/mix3-voice/mix3_connection.py --tablet` 解析 REDMI Pad 2 SE 当前无线 ADB 目标。可用项目的 `{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe` 运行解析器。
- 用 Mobile MCP 在已核验的目标上打开 `com.taobao.taobao`。后续每个设备操作显式传这个目标。ADB 后备命令也显式用 `-s` 指向同一目标。目标不可用时报告平板连接状态。

## 用户要求先查小红书时

- 平板小红书包名为 `com.xingin.xhs`。无线 ADB 可通过 `adb -s <平板目标> shell am start -a android.intent.action.VIEW -d 'xhsdiscover://search/result?keyword=<URL 编码关键词>' -p com.xingin.xhs` 打开搜索。打开相关笔记核对正文，报告实际看过的内容。
- 淘宝搜索深链在这台平板上曾被系统拒绝。进淘宝后走应用内搜索。若 Mobile MCP 不可用，可用无线 ADB 查看当前平板拼音键盘并点选候选词。

## 选品并核验加购

1. 在淘宝内搜索，按本轮需求比较详情。核对店铺、规格、数量和眼下显示的价格，分清页面标价与入会、领券等条件价。用户让你挑一款时，选符合要求的商品和规格。
2. 页面可以先读 `mobile_list_elements_on_screen` 定位。若节点引用对应的点击与预期不一致，重新截图并使用 `mobile_click_on_screen_at_coordinates`。截图若被缩放，按当前设备尺寸换算坐标。淘宝横屏的规格选择与加购成功提示曾出现在右侧面板，每次以当前界面为准。
3. 用户要求加入购物车时，先打开规格选择，在确认所选规格和数量后点一次最终的「加入购物车」。记录成功提示。若提示没有捕获，打开购物车核对对应店铺、商品、规格和数量，再决定是否需要重试，避免重复加购。
4. 入会、下单和支付都需要相应的用户授权。报告实际核验到的商品、规格、数量与价格条件。遇到登录或人机验证需要用户接手时，说明平板当前停在哪里。

## 查订单物流

- 进入「我的淘宝 → 我的订单 → 待收货」，按商品标题和规格定位订单。在该订单点「查看物流」，核对物流页对应商品、最新节点、时间和配送方式。订单列表的概括和最新节点用词可能不同，按物流详情说明实际进度。

## 闪购外卖

- 浏览外卖或准备点单时，读取[淘宝闪购外卖](../jarvis-taobao-takeout/SKILL.md)。

## 返回面板

- 完成浏览、加购或查件后，切回贾维斯面板 `com.apethor.micmini/.MainActivity`，核对它位于平板前台。无线 ADB 可用 `adb -s <平板目标> shell am start -n com.apethor.micmini/.MainActivity` 启动，再用 `dumpsys activity activities` 核对 `topResumedActivity`。用户明确要求停留在购物页时，按用户要求留在该页。
