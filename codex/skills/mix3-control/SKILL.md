---
name: mix3-control
description: Operate the user's Xiaomi MIX 3 connected by Wi-Fi or USB from Windows using Mobile MCP and ADB. Apply when the user asks to inspect, tap, swipe, open apps, navigate, install a requested app, or troubleshoot controls on this phone.
---

# Xiaomi MIX 3 control

The user's MIX 3 is an Android 10 device. The user wants UI operations in an independent virtual display, with the physical screen left on the Jarvis panel (`com.apethor.micmini`). Routine reversible actions within that workflow need no repeat confirmation.

- Identify the device through registered Mobile MCP or [scripts/mobile-call.mjs](scripts/mobile-call.mjs). The helper verifies Wi-Fi and falls back to USB. Start with `mobile_list_available_devices`. For an ambiguous device list, use the verified target from `{{JARVIS_ROOT}}/mix3-voice/mix3_connection.py`. Use display-independent commands or tools for operations that need no UI, such as reading battery status. Use physical-screen Mobile MCP navigation only when the user explicitly requests it or confirms a necessary fallback.
- For any app UI, launch a virtual display with the command below, using the app's exact package. The helper verifies the app's display and preserves the existing primary activity. It prints the virtual display number and a temporary Windows directory.

      & '{{JARVIS_ROOT}}/mix3-voice/.venv/Scripts/python.exe' -X utf8 -u '{{JARVIS_ROOT}}/mix3-voice/mix3_virtual_display.py' <package>

- Create `frame.request` in that directory. Read `frame.png` after it is created or updated. Use fresh screenshots to target actions with `adb -s <verified-target> shell input -d <virtual-display> tap <x> <y>`, or display-targeted swipe/key events. Recheck the virtual screenshot after operating. To close the session, create `quit.request`, wait for cleanup, and verify display 0 stayed on Jarvis via `dumpsys activity activities`. The helper cleans its snapshots and times out after three minutes without a request. If an app or system dialog requires display 0, tell the user what must happen and wait for confirmation unless the user already requested physical-screen interaction.
- For diagnostics, run {{JARVIS_ROOT}}/mix3-voice/mix3_connection.py with the voice assistant's Python to get the active target. Pass that target with -s to {{JARVIS_ROOT}}/android-tools/platform-tools/adb.exe. ADB `device` means authorized. Check `dumpsys power` and the foreground window if the screen seems unresponsive. For this user's password-free lock screen, use the ordinary wake and `wm dismiss-keyguard` commands. If temporary USB keep-awake is necessary, capture the initial value and restore it after the operation.
- On this MIUI build, USB debugging provides screenshots and the separate USB debugging security setting allows simulated input. USB installation is a separate toggle. If ADB installation reports `INSTALL_FAILED_USER_RESTRICTED`, verify the exact toggle and inspect the installer UI. An authorized installation can also proceed through a supported file manager and the normal package installer. Ask for user action when MIUI requires their account, personal agreement, or physical confirmation, or when an action would exceed the scope they authorized.
- The local voice assistant is at `{{JARVIS_ROOT}}/mix3-voice`. Read its README for microphone installation, enrollment, or troubleshooting. Use the current wake phrase from its configuration and keep recorded audio and voiceprints local.

Complete the requested phone operation after any necessary user intervention. Request separate authorization before destructive actions such as flashing, factory reset, or data deletion when the current request has not clearly authorized the specific action.
