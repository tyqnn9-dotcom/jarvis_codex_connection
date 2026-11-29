---
name: jarvis-duo-cards
description: Push a quick-command "cartridge" card to the user's iPhone Duo Jarvis app (JARVIS // DUO). Use when the user asks Jarvis to add/push a shortcut card to the iPhone, or when a finished task produces a follow-up the user will likely repeat (e.g. 查看快递, 再点一杯同款, 继续打印).
---

# 推送 iPhone Duo 卡带

JARVIS // DUO 的卡带是一键指令：点按后把 `prompt` 发到「贾维斯 · 手机语音」会话。卡带存于电脑上的 Duo 桥接服务，推送后手机会立刻收到并显示 NEW 角标。

    & '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -X utf8 "$env:USERPROFILE/.codex/skills/jarvis-duo-cards/scripts/push_card.py" --title "快递到哪了" --sub "SHIP" --icon cart --color "#ff8a3d" --prompt "帮我看一下淘宝订单里手柄支架的物流到哪了"

- `--title` 必填，12 字以内，卡带上的名字。`--prompt` 必填，点按后发送的完整指令，要能独立执行。
- `--sub` 可选，6 个以内英文字母的角标。`--icon` 取 `cat tv printer cart star bolt home music camera heart coin chat` 之一。`--color` 用 `#ffc94d #5ef2e0 #ff8a3d #ff5e8a #9b6bff #7cf27c #4da3ff` 等。
- `--fill`：点按后先填进输入框让用户补充，适合需要参数的指令。`--ttl-hours N`：N 小时后自动消失，适合临时卡带。`--id`：同 id 会覆盖旧卡带。
- 替换时，先用 `GET http://127.0.0.1:8764/api/local/cards` 查旧卡标题对应的 ID，用同一 ID 推送，再读取列表核对新标题和旧标题是否已移除。
- 脚本返回 `{"ok": true}` 才算推送成功。若提示连不上，说明 Duo 桥接未运行（`{{JARVIS_ROOT}}/jarvis-duo/bridge/Start-Duo-Bridge.cmd`），如实告诉用户。
- 只推送用户要求或明显会复用的卡带，不要批量推送。回复里说明推送了哪张卡带。
