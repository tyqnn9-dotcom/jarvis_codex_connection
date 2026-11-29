# MIX 3 与 REDMI Pad 2 SE

两个 Android 端共用 [micmini 源码](../mix3-voice/micmini)。手机和平板使用相同包名 `com.apethor.micmini`，分别构建。源码衍生自 Android MicMini，保留了上游 [MIT 许可证](../mix3-voice/micmini/LICENSE)。

## 构建 APK

安装 JDK 17 和 Android SDK。Windows 脚本沿用当前部署的工具链目录格式。`-Toolchain` 指向包含 `jdk-17*/bin/javac.exe`、`android-35-ext15/android.jar`、`android-15/aapt2.exe`、`d8.bat`、`zipalign.exe` 和 `apksigner.bat` 的目录。把相应的 SDK Platform 和 Build Tools 解压到该布局，或复用旧安装的 `android-build` 工具链。

```powershell
.\mix3-voice\build-android.ps1 -Toolchain 'C:\path\to\android-build'
.\mix3-voice\build-android.ps1 -Toolchain 'C:\path\to\android-build' -Tablet
```

| 设备 | 输出 | 版本 |
| --- | --- | --- |
| MIX 3 | `mix3-voice/mix3-usb-mic.apk` | 1.9-panel |
| REDMI Pad 2 SE | `mix3-voice/jarvis-tablet.apk` | 2.4-tablet |

构建默认在仓库内的忽略目录生成本地测试签名。覆盖安装已有 App 时须沿用原签名，可将 `JARVIS_ANDROID_KEYSTORE` 指向此前由此脚本生成的签名库。用 ADB 安装前检查目标和版本，再用 `adb -s <已核验的目标> install -r <apk>`。在客户端授予麦克风权限。

## 配置与验证

- 安装脚本生成 `mix3-voice/devices.local.toml`，填入经 ADB 核对的 `mix3_serial` 和 `pad_serial`。按需要设置 `adb`、`scrcpy_server` 和 `work_project`。
- MIX 3 可走 USB 调试，或将可信局域网 IPv4 写入同目录的 `wifi-adb.txt`，一行一个地址。运行 `mix3_connection.py` 核验身份。
- 平板先使用 Android 无线调试和本机 ADB 配对，再运行 `mix3_connection.py --tablet`。解析器会检查设备身份和当前地址。手动操作需要用 `adb -s` 明确指定平板或手机的目标。
- 先启动 `Start-MIX3-Voice.cmd` 完成首次声纹录入，再运行 `Start-REDMI-Pad-Voice.cmd`。两台设备听到同一句唤醒词时，Windows 监听做唤醒仲裁，并在选中的设备显示会话进度和播报。
- 更多行为和排查见 [语音与面板说明](../mix3-voice/README.md)。
