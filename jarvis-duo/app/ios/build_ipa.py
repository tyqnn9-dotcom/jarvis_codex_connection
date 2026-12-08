"""Build an unsigned JarvisDuo.ipa on Windows: clang + ld64.lld + iOS SDK (theos/sdks).

Usage:  python build_ipa.py --with-widget   -> dist/JarvisDuo.ipa
Impactor signs the IPA with your Apple ID when installing.
"""
import argparse
import json
import os
import plistlib
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path
from build_widget import DEPLOYMENT as WIDGET_DEPLOYMENT, WIDGET_EXECUTABLE, prepare_widget, sign_group, swift_link_args

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
TC = ROOT / "toolchain"
CLANG = TC / "llvm" / "bin" / "clang.exe"
SDK_OVERRIDE = os.environ.get("JARVIS_DUO_IOS_SDK")
NS_PORT_SDKS = Path(os.environ["LOCALAPPDATA"]) / "NS Port Builder" / "sdks"


def sdk_version(path):
    return tuple(map(int, path.stem.removeprefix("iPhoneOS").split(".")))


SDK = Path(SDK_OVERRIDE) if SDK_OVERRIDE else max(
    [*(TC / "sdk").glob("iPhoneOS*.sdk"), *NS_PORT_SDKS.glob("iPhoneOS*.sdk")],
    key=sdk_version, default=None,
)
WWW = HERE.parent / "www"
BUILD = HERE / "build"
DIST = ROOT / "dist"
APP = BUILD / "Payload" / "JarvisDuo.app"


def run(cmd):
    print(">", " ".join(str(c) for c in cmd))
    subprocess.run([str(c) for c in cmd], check=True)


def default_bridge_url():
    configured = os.environ.get("JARVIS_DUO_DEFAULT_URL")
    if configured is None:
        status_file = Path(os.environ["LOCALAPPDATA"]) / "JarvisDuo" / "tunnel.json"
        try:
            configured = json.loads(status_file.read_text(encoding="utf-8")).get("url", "")
        except (OSError, ValueError):
            return ""
    if not re.fullmatch(r"https://[a-z0-9-]+\.trycloudflare\.com", configured):
        if os.environ.get("JARVIS_DUO_DEFAULT_URL"):
            sys.exit("JARVIS_DUO_DEFAULT_URL must be a Cloudflare Quick Tunnel HTTPS URL")
        return ""
    return configured


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--with-widget", action="store_true", help="include the WidgetKit home screen extension")
    args = parser.parse_args()
    if not CLANG.exists():
        sys.exit("missing clang: run toolchain setup")
    if SDK is None or not SDK.is_dir():
        sys.exit("missing iPhoneOS SDK: set JARVIS_DUO_IOS_SDK to its directory")
    shutil.rmtree(BUILD, ignore_errors=True)
    APP.mkdir(parents=True)
    env = dict(os.environ, PATH=str(CLANG.parent) + os.pathsep + os.environ["PATH"])
    resource_dir = Path(subprocess.check_output([CLANG, "-print-resource-dir"], text=True).strip())
    sources = [HERE / "main.m", HERE / "dual_camera.m", HERE / "robot_audio.c"]
    if sdk_version(SDK) >= (27, 1) and not (resource_dir / "lib" / "darwin" / "libclang_rt.ios.a").is_file():
        sources.append(HERE / "availability.c")

    with open(HERE / "Info.plist", "rb") as f:
        info = plistlib.load(f)
    info["DTSDKName"] = "iphoneos" + SDK.name.replace("iPhoneOS", "").replace(".sdk", "")
    info["DTPlatformVersion"] = info["DTSDKName"].removeprefix("iphoneos")
    info["DuoDefaultBridgeURL"] = default_bridge_url()
    widget_link = []
    if args.with_widget:
        info["MinimumOSVersion"] = WIDGET_DEPLOYMENT
        sources.append(prepare_widget(APP, BUILD, CLANG, SDK, env, info))
        widget_link = [*swift_link_args(SDK), "-Wl,-adhoc_codesign"]
    cmd = [
        CLANG, "-target", f"arm64-apple-ios{info['MinimumOSVersion']}", "-isysroot", SDK, "-fobjc-arc", "-O2", "-Wall",
        "-Wno-deprecated-declarations", "-fuse-ld=lld",
        *sources, "-o", APP / "JarvisDuo",
        "-framework", "Foundation", "-framework", "UIKit", "-framework", "WebKit", "-framework", "AVFoundation",
        "-framework", "CoreGraphics", "-framework", "PhotosUI", "-framework", "CoreMotion", "-framework", "ImageIO",
        "-Wl,-dead_strip", *widget_link,
    ]
    print(">", " ".join(str(c) for c in cmd))
    subprocess.run([str(c) for c in cmd], check=True, env=env)

    if args.with_widget:
        sign_group(APP / "JarvisDuo", info["CFBundleIdentifier"])
    with open(APP / "Info.plist", "wb") as f:
        plistlib.dump(info, f, fmt=plistlib.FMT_BINARY)
    (APP / "PkgInfo").write_bytes(b"APPL????")
    run([sys.executable, HERE / "make_icon.py", BUILD / "icons"])
    for name in ("AppIcon60x60@2x.png", "AppIcon60x60@3x.png"):
        shutil.copy2(BUILD / "icons" / name, APP / name)
    shutil.copytree(
        WWW,
        APP / "www",
        ignore=shutil.ignore_patterns("*.map", ".DS_Store", "quiet-lake-data", "raw", "*.mjs", "*.py"),
    )

    DIST.mkdir(exist_ok=True)
    ipa = DIST / "JarvisDuo.ipa"
    if ipa.exists():
        ipa.unlink()
    with zipfile.ZipFile(ipa, "w", zipfile.ZIP_DEFLATED) as z:
        for path in sorted((BUILD / "Payload").rglob("*")):
            arc = path.relative_to(BUILD).as_posix()
            info = zipfile.ZipInfo.from_file(path, arc)
            if path.is_file():
                if path.name in ("JarvisDuo", WIDGET_EXECUTABLE):
                    info.external_attr = (0o100755 << 16)
                else:
                    info.external_attr = (0o100644 << 16)
                info.compress_type = zipfile.ZIP_DEFLATED
                with open(path, "rb") as src:
                    z.writestr(info, src.read())
            else:
                info.external_attr = (0o40755 << 16) | 0x10
                z.writestr(info, b"")
    shutil.copy2(BUILD / "icons" / "icon-1024.png", DIST / "icon-1024.png")
    print("IPA:", ipa, ipa.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
