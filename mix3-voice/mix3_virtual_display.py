"""Open an app on a temporary MIX 3 display with local snapshots and input."""

import argparse
from contextlib import ExitStack
import re
import secrets
import socket
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Condition, Thread
import time
from pathlib import Path

from mix3_connection import ADB, CONFIG, ROOT, adb, device_serial


VERSION = "5.0.1"
SERVER = Path(CONFIG.get("scrcpy_server") or ROOT.parent / "scrcpy" / f"scrcpy-win64-v{VERSION}" / "scrcpy-server")
DEPENDENCIES = ROOT / "runtime" / "virtual-screen-lib"
DISPLAY = re.compile(r"New display: .*\(id=(\d+)\)")
COMPONENT = re.compile(r"[A-Za-z0-9_.]+/[A-Za-z0-9_.$]+")
ACTIVITY_DISPLAY = re.compile(r"^Display #(\d+) .*?\n(.*?)(?=^Display #|\Z)", re.MULTILINE | re.DOTALL)
RESUMED = re.compile(r"mResumedActivity:[^\n]*?\s([A-Za-z0-9_.]+/[A-Za-z0-9_.$]+)\s")


def stop_server(process):
    if process.poll() is not None:
        return
    try:
        process.wait(timeout=3)
    except subprocess.TimeoutExpired:
        process.terminate()
        process.wait(timeout=3)


def close_stream(stream):
    try:
        stream.shutdown(socket.SHUT_RDWR)
    except OSError:
        pass


def resumed_activities(serial):
    dump = adb("shell", "dumpsys", "activity", "activities", serial=serial).stdout
    return {int(display): match.group(1) for display, content in ACTIVITY_DISPLAY.findall(dump)
            if (match := RESUMED.search(content))}


def virtual_display(package, on_ready=None):
    sys.path.insert(0, str(DEPENDENCIES))
    import av

    serial = device_serial()
    launch = adb("shell", "cmd", "package", "resolve-activity", "--brief",
                 "-a", "android.intent.action.MAIN", "-c", "android.intent.category.LAUNCHER",
                 package, serial=serial).stdout.strip().splitlines()
    component = launch[-1] if launch else ""
    if not COMPONENT.fullmatch(component) or component.partition("/")[0] != package:
        raise RuntimeError("找不到可打开的应用入口。")
    physical_activity = resumed_activities(serial).get(0)

    condition = Condition()
    state = {"display": None, "frame": None, "error": None}
    scid = f"{secrets.randbelow(1 << 31):08x}"
    remote_path = f"/data/local/tmp/jarvis-screen-{scid}.jar"

    with ExitStack() as resources:
        adb("push", str(SERVER), remote_path, serial=serial)
        resources.callback(adb, "shell", "rm", "-f", remote_path, serial=serial, check=False, timeout=5)
        port = adb("forward", "tcp:0", f"localabstract:scrcpy_{scid}", serial=serial).stdout.strip()
        resources.callback(adb, "forward", "--remove", f"tcp:{port}", serial=serial, check=False, timeout=5)
        process = subprocess.Popen(
            [str(ADB), "-s", serial, "shell", f"CLASSPATH={remote_path}", "app_process", "/",
             "com.genymobile.scrcpy.Server", VERSION, f"scid={scid}", "tunnel_forward=true",
             "new_display=720x1560/300", "vd_system_decorations=false", "raw_stream=true",
             "video=true", "audio=false", "control=false", "max_fps=12", "video_bit_rate=2000000"],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace",
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
        resources.callback(stop_server, process)

        def read_display():
            with process.stdout:
                for line in process.stdout:
                    found = DISPLAY.search(line)
                    if found:
                        with condition:
                            state["display"] = int(found.group(1))
                            condition.notify_all()
                    if "ERROR" in line or "Exception" in line:
                        print(line.strip(), file=sys.stderr, flush=True)
            with condition:
                state["error"] = "虚拟显示区已断开。"
                condition.notify_all()

        Thread(target=read_display, daemon=True).start()
        # ADB can accept a forwarded socket before the Android process binds its endpoint.
        start = time.monotonic()
        stream = None
        while time.monotonic() - start < 12:
            if process.poll() is not None:
                break
            candidate = socket.create_connection(("127.0.0.1", int(port)), timeout=2)
            with condition:
                if condition.wait_for(lambda: state["display"] is not None or state["error"], 0.65):
                    stream = candidate
                    break
            candidate.close()
        if stream is None or state["display"] is None:
            if stream is not None:
                stream.close()
            raise RuntimeError("未能创建独立显示区。")
        resources.enter_context(stream)
        resources.callback(close_stream, stream)
        stream.settimeout(None)
        display = state["display"]
        if display == 0:
            raise RuntimeError("独立显示区不可用。")

        def receive_frames():
            try:
                with stream.makefile("rb", buffering=0) as incoming:
                    with av.open(incoming, format="h264", buffer_size=8192,
                                 options={"probesize": "32768", "analyzeduration": "1"}) as video:
                        for frame in video.decode(video=0):
                            with condition:
                                state["frame"] = frame
                                condition.notify_all()
            except (OSError, ValueError, av.FFmpegError) as error:
                with condition:
                    state["error"] = f"无法继续读取独立显示区：{error}"
                    condition.notify_all()

        Thread(target=receive_frames, daemon=True).start()
        result = adb("shell", "am", "start", "--display", str(display), "-n", component, serial=serial)
        if "Error:" in result.stdout:
            raise RuntimeError(result.stdout.strip())
        for _ in range(16):
            activities = resumed_activities(serial)
            if physical_activity and activities.get(0) not in (None, physical_activity):
                if physical_activity.startswith("com.apethor.micmini/"):
                    adb("shell", "am", "start", "--display", "0", "-n", physical_activity, serial=serial)
                raise RuntimeError("应用切换了实体屏幕，已停止独立显示任务。")
            if activities.get(display, "").startswith(package + "/"):
                break
            time.sleep(0.25)
        else:
            raise RuntimeError("应用未在独立显示区打开。")
        if on_ready is not None:
            def current_frame():
                with condition:
                    condition.wait_for(lambda: state["error"] or state["frame"] is not None, 8)
                    if state["error"] or state["frame"] is None:
                        raise RuntimeError(state["error"] or "还没有收到独立显示区画面。")
                    frame = state["frame"]
                return frame.to_image()

            return on_ready(serial, display, current_frame)
        snapshots = Path(resources.enter_context(TemporaryDirectory(prefix="jarvis-virtual-display-")))
        print(f"Display {display} ready: {snapshots}", flush=True)
        request = snapshots / "frame.request"
        snapshot = snapshots / "frame.png"
        staging = snapshots / "frame.tmp"
        deadline = time.monotonic() + 180
        while time.monotonic() < deadline and process.poll() is None:
            if (snapshots / "quit.request").exists():
                return
            if not request.exists():
                time.sleep(0.2)
                continue
            request.unlink(missing_ok=True)
            deadline = time.monotonic() + 180
            with condition:
                condition.wait_for(lambda: state["error"] or state["frame"] is not None, 8)
                frame = state["frame"] if not state["error"] else None
            if frame is None:
                print(state["error"] or "还没有收到独立显示区画面。", flush=True)
                continue
            frame.to_image().save(staging, format="PNG")
            staging.replace(snapshot)
            print(f"Snapshot {frame.width}x{frame.height}: {snapshot}", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("package", help="Exact Android package name")
    options = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9_.]+", options.package):
        parser.error("Invalid package name")
    try:
        virtual_display(options.package)
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        raise SystemExit(str(error)) from None
