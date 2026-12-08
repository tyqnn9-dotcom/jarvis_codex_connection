"""Build the WidgetKit extension and its host reload hook with Swift and LLD."""
import hashlib
import importlib.util
import os
import plistlib
import shutil
import struct
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
WIDGET = HERE / "widget"
WIDGET_EXECUTABLE = "JarvisSessionWidget"
WIDGET_GROUP = "group.com.jarvis.duo.session"
DEPLOYMENT = "17.0"
MH_APP_EXTENSION_SAFE = 0x02000000


def swift_frontend():
    override = os.environ.get("JARVIS_DUO_SWIFT_FRONTEND")
    if override:
        return Path(override)
    installed = shutil.which("swift-frontend")
    if installed:
        return Path(installed)
    candidates = sorted((ROOT / "toolchain" / "swift").glob(
        "LocalApp/Programs/Swift/Toolchains/*/usr/bin/swift-frontend.exe"
    ))
    if not candidates:
        candidates = sorted(Path(os.environ["SystemDrive"] + "/Library/Developer/Toolchains").glob(
            "*/usr/bin/swift-frontend.exe"
        ))
    if not candidates:
        raise SystemExit("Swift frontend not found, set JARVIS_DUO_SWIFT_FRONTEND")
    return candidates[-1]


def compile_swift(source, output, sdk, env, extension):
    compiler = swift_frontend()
    env = dict(env, PATH=str(compiler.parent) + os.pathsep + env["PATH"])
    cache = ROOT / "toolchain" / "swift-module-cache"
    cache.mkdir(exist_ok=True)
    command = [
        compiler, "-emit-object", "-parse-as-library", "-enable-objc-interop",
        "-module-name", "JarvisSessionWidget" if extension else "JarvisDuoWidgetBridge",
        "-target", f"arm64-apple-ios{DEPLOYMENT}",
        "-sdk", sdk, "-I", sdk / "usr" / "lib" / "swift",
        "-module-cache-path", cache,
        "-enable-cross-import-overlays", "-disable-modules-validate-system-headers",
        "-Xcc", "-isysroot", "-Xcc", sdk, "-O",
        source, "-o", output,
    ]
    resource_dir = os.environ.get("JARVIS_DUO_SWIFT_RESOURCE_DIR")
    if resource_dir:
        command.extend(["-resource-dir", resource_dir])
    if extension:
        command.append("-application-extension")
    subprocess.run([str(arg) for arg in command], check=True, env=env)


def swift_link_args(sdk):
    return ["-L", sdk / "usr" / "lib" / "swift", "-lswiftCore", "-Wl,-rpath,/usr/lib/swift",
            "-framework", "WidgetKit"]


def sign_group(executable, identifier):
    checkout = ROOT.parent / "NX2Apple" / "app" / "NX2Apple" / "_internal" / "nspb_qt" / "win" / "macho_sign.py"
    path = Path(os.environ.get("JARVIS_DUO_MACHO_SIGN", checkout))
    if not path.is_file():
        raise SystemExit("Mach-O signer not found, set JARVIS_DUO_MACHO_SIGN")
    spec = importlib.util.spec_from_file_location("duo_macho_sign", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.sign(executable, identifier, {"com.apple.security.application-groups": [WIDGET_GROUP]})


def mark_extension_safe(executable):
    # LLD validates extension-safe dependencies but omits this Mach-O flag.
    # Set it before sign_group hashes the executable.
    with executable.open("r+b") as file:
        magic, _, _, filetype, _, _, flags, _ = struct.unpack("<8I", file.read(32))
        if magic != 0xFEEDFACF or filetype != 2:
            raise ValueError(f"Expected a 64-bit Mach-O executable: {executable}")
        file.seek(24)
        file.write(struct.pack("<I", flags | MH_APP_EXTENSION_SAFE))


def prepare_widget(app, build, clang, sdk, env, host_info):
    bundle_id = host_info["CFBundleIdentifier"] + ".SessionWidget"
    ext = app / "PlugIns" / (WIDGET_EXECUTABLE + ".appex")
    ext.mkdir(parents=True)
    widget_object = build / "SessionWidget.o"
    reload_object = build / "ReloadWidget.o"
    executable = ext / WIDGET_EXECUTABLE
    compile_swift(WIDGET / "SessionWidget.swift", widget_object, sdk, env, extension=True)
    compile_swift(WIDGET / "ReloadWidget.swift", reload_object, sdk, env, extension=False)
    command = [
        clang, "-target", f"arm64-apple-ios{DEPLOYMENT}", "-isysroot", sdk,
        "-fuse-ld=lld", "-fapplication-extension", "-Wl,-adhoc_codesign", "-Wl,-dead_strip",
        # Foundation initializes the extension and then invokes Swift's main.
        "-Wl,-e,_NSExtensionMain", "-Wl,-u,_main", "-Wl,-exported_symbol,_main",
        widget_object, HERE / "availability.c", "-o", executable,
        *swift_link_args(sdk), "-lobjc",
        "-framework", "Foundation", "-framework", "SwiftUI", "-framework", "CoreGraphics", "-framework", "CoreText",
    ]
    subprocess.run([str(arg) for arg in command], check=True, env=env)
    info = {
        **{k: host_info[k] for k in (
            "CFBundleShortVersionString", "CFBundleVersion", "CFBundleSupportedPlatforms",
            "DTPlatformName", "DTPlatformVersion", "DTSDKName", "UIDeviceFamily",
        )},
        "CFBundleDevelopmentRegion": "zh_CN",
        "CFBundleDisplayName": "贾维斯会话",
        "CFBundleName": WIDGET_EXECUTABLE,
        "CFBundleExecutable": WIDGET_EXECUTABLE,
        "CFBundleIdentifier": bundle_id,
        "CFBundleInfoDictionaryVersion": "6.0",
        "CFBundlePackageType": "XPC!",
        "MinimumOSVersion": DEPLOYMENT,
        "NSExtension": {"NSExtensionPointIdentifier": "com.apple.widgetkit-extension"},
    }
    (ext / "Info.plist").write_bytes(plistlib.dumps(info, fmt=plistlib.FMT_BINARY))
    mark_extension_safe(executable)
    sign_group(executable, bundle_id)
    fonts = ROOT / "toolchain" / "widget-fonts"
    fonts.mkdir(exist_ok=True)
    for size in (8, 12):
        source = HERE.parent / "www" / "fonts" / f"fp{size}.woff2"
        sha = hashlib.sha256(source.read_bytes()).hexdigest()[:16]
        cached = fonts / f"fp{size}-{sha}.ttf"
        if not cached.exists():
            try:
                from fontTools.ttLib import TTFont
            except ImportError:
                raise SystemExit("Widget fonts require fonttools and brotli in the build Python environment") from None
            with TTFont(source) as font:
                font.flavor = None
                font.save(cached)
        shutil.copy2(cached, ext / f"fp{size}.ttf")
    return reload_object
