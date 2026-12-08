import argparse
import base64
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack, contextmanager
from functools import cache
import json
from multiprocessing import AuthenticationError
import os
from pathlib import Path
from queue import Empty, Full, Queue
import re
import shutil
import socket
import struct
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Event, Lock, Thread
import time
import wave

import numpy as np
import sherpa_onnx

from codex_voice import PUBLIC_ACTIVITY, ConversationError, VoiceConversation, user_text
from desktop_relay import call_relay
from mix3_connection import REDMI_PAD_SERIAL, USB_SERIAL, WORK_PROJECT, adb, device_serial, matches_device, paired_wifi_serial
from listener_health import HALT, HEARTBEAT, observed_frames
from spoken_reply import VOICE_INSTRUCTION, brief_speech, clean_speech, final_speech, split_reply
from tablet_reply import tablet_reply
from wake_election import WakeElection

ROOT = Path(__file__).resolve().parent
ANDROID_APP = "com.apethor.micmini"
MODEL_DIR = ROOT / "models"
ASR_DIR = MODEL_DIR / "sherpa-onnx-streaming-zipformer-small-bilingual-zh-en-2023-02-16"
KWS_DIR = MODEL_DIR / "sherpa-onnx-kws-zipformer-wenetspeech-3.3M-2024-01-01"
REPLY_VOICE_DIR = MODEL_DIR / "matcha-icefall-zh-en"
REPLY_LEXICON = ROOT / "reply-lexicon.txt"
REPLY_SPEED = 0.95
REPLY_PRONUNCIATIONS = {
    "adb": "诶迪比",
    "antigravity": "反重力",
    "android": "安卓",
    "apk": "安装包",
    "claude": "克劳德",
    "gemini": "杰米奈",
    "google": "谷歌",
    "gpt": "吉皮提",
    "ultra": "旗舰版",
    "usb": "优艾斯比",
    "wi-fi": "无线网络",
    "wifi": "无线网络",
}
REPLY_TERM = re.compile(r"(?<![a-z])(?:" + "|".join(REPLY_PRONUNCIATIONS) + r")(?![a-z])", re.IGNORECASE)
REPLY_LETTERS = dict(zip("abcdefghijklmnopqrstuvwxyz", (
    "诶", "比", "西", "迪", "伊", "艾弗", "吉", "艾尺", "艾", "杰", "开", "艾勒", "艾姆",
    "恩", "欧", "皮", "丘", "阿尔", "艾斯", "提", "优", "维", "达不溜", "艾克斯", "歪", "贼德",
), strict=True))
MIX3_NAME = re.compile(r"(?<![a-z])(?:mix|米克斯)\s*[3三](?![a-z0-9])", re.IGNORECASE)
WORK_MARKER = ROOT / "work-conversation.id"
PROFILE = ROOT / "speaker.npy"
WAKE_PROFILE = ROOT / "wake-speaker.npy"
RATE = 16000
FRAME = 1280
WAKE_CUE_LEVEL = 0.70
WAKE_NAME = r"[贾賈假甲]\s*[维維威]\s*[斯思司]"
WAKE_WORD = re.compile(r"^\s*" + WAKE_NAME + r"[\s，,。.!！?？:：、]*")
WAKE_MENTION = re.compile(WAKE_NAME)
MIN_VOICE = RATE
MIN_WAKE_VOICE = int(RATE * 0.45)
FOLLOW_UP_SECONDS = 12.0
MAX_UTTERANCE_SECONDS = 32
SHORT_WAKE_THRESHOLD = 0.10
REDMI_PAD_SHORT_WAKE_THRESHOLD = 0.05
DEFAULT_VOICE_RMS_FLOOR = 0.0015
REDMI_PAD_VOICE_RMS_FLOOR = 0.0005
REDMI_PAD_RECOGNITION_GAIN = 2.0
FOLLOW_UP_THRESHOLD = 0.19
ACK_INTERVAL = 1.1
PORT = "tcp:6000"
PANEL_HEADER = 1 << 31


def open_phone_panel(serial):
    adb("shell", "input", "keyevent", "KEYCODE_WAKEUP", serial=serial, timeout=5)
    adb("shell", "wm", "dismiss-keyguard", serial=serial, timeout=5)
    adb("shell", "am", "start", "-n", f"{ANDROID_APP}/.MainActivity", serial=serial, timeout=5)


def wake_phone_panel(serial, bring_to_front=False):
    def show():
        try:
            start_panel = f"am start -n {ANDROID_APP}/.MainActivity"
            if bring_to_front:
                command = f"input keyevent KEYCODE_WAKEUP && wm dismiss-keyguard && {start_panel}"
            else:
                command = ("if dumpsys power | grep -q 'mWakefulness=Awake'; then "
                           "echo ALREADY_AWAKE; else input keyevent KEYCODE_WAKEUP && "
                           f"{start_panel}; fi")
            result = adb("shell", command, serial=serial, timeout=8)
            if "ALREADY_AWAKE" not in result.stdout:
                print("已请求显示贾维斯面板。", flush=True)
        except (OSError, subprocess.SubprocessError) as error:
            print(f"打开贾维斯面板失败：{error}", flush=True)

    Thread(target=show, name="mix3-wake-panel", daemon=True).start()


@contextmanager
def microphone(stop_app=False, panel=False, usb_device=None, wifi_device=None, serial=None):
    try:
        serial = serial or (paired_wifi_serial(wifi_device) if wifi_device else usb_device or device_serial())
    except RuntimeError as error:
        if wifi_device != REDMI_PAD_SERIAL:
            raise
        raise ConnectionError(str(error)) from error
    if usb_device and not matches_device(serial, usb_device):
        raise ConnectionError(f"找不到已授权的 USB 设备 {usb_device}。")
    print(f"安卓设备连接：{'Wi-Fi ' + serial if ':' in serial else 'USB ' + serial}", flush=True)
    if not adb("shell", "pm", "path", ANDROID_APP, serial=serial).stdout.strip():
        raise RuntimeError("未找到手机端 MIX 3 USB mic，请先安装。")
    panel_supported = False
    if panel:
        package = adb("shell", "dumpsys", "package", ANDROID_APP, serial=serial, check=False)
        version = re.search(r"\bversionCode=(\d+)", package.stdout)
        panel_supported = int(version.group(1)) if version else 0
    port = adb("forward", "tcp:0", PORT, serial=serial).stdout.strip()
    try:
        open_phone_panel(serial)
        deadline = time.monotonic() + 8
        while True:
            conn = None
            try:
                conn = socket.create_connection(("127.0.0.1", int(port)), timeout=4)
                first = conn.recv(FRAME)
                if not first:
                    raise ConnectionError("手机没有发送音频")
                break
            except OSError:
                if conn is not None:
                    conn.close()
                if time.monotonic() >= deadline:
                    raise
                time.sleep(0.3)
        with conn:
            yield (conn, first, panel_supported, serial) if panel else (conn, first)
    finally:
        try:
            adb("forward", "--remove", f"tcp:{port}", serial=serial, check=False, timeout=4)
            if stop_app:
                adb("shell", "am", "force-stop", ANDROID_APP, serial=serial, check=False, timeout=4)
        except (OSError, subprocess.TimeoutExpired):
            pass


def frames(connection, initial, on_text=None):
    wire = bytearray(initial)
    while len(wire) < 4:
        chunk = connection.recv(8192)
        if not chunk:
            raise ConnectionError("麦克风连接已断开")
        wire.extend(chunk)
    if wire[:4] == b"JVP2":
        yield from framed_microphone(connection, wire[4:], on_text)
    else:
        yield from pcm_frames(connection, wire)


def framed_microphone(connection, wire, on_text):
    pcm = bytearray()
    while True:
        if len(wire) >= 4:
            header = struct.unpack_from(">I", wire)[0]
            control = bool(header & PANEL_HEADER)
            size = header & ~PANEL_HEADER
            if not 0 < size <= 8192 or (not control and size % 2):
                raise ConnectionError("平板麦克风数据帧无效")
            if len(wire) >= 4 + size:
                value = wire[4:4 + size]
                del wire[:4 + size]
                if control:
                    if on_text:
                        on_text(value.decode("utf-8", errors="replace").strip())
                else:
                    pcm.extend(value)
                    while len(pcm) >= FRAME:
                        yield pcm_sample(pcm[:FRAME])
                        del pcm[:FRAME]
                continue
        chunk = connection.recv(8192)
        if not chunk:
            raise ConnectionError("平板麦克风连接已断开")
        wire.extend(chunk)


def pcm_sample(data):
    return np.frombuffer(data, dtype="<i2").astype(np.float32) / 32768


def pcm_frames(connection, initial):
    pending = bytearray(initial)
    while True:
        while len(pending) >= FRAME:
            data = bytes(pending[:FRAME])
            del pending[:FRAME]
            yield pcm_sample(data)
        data = connection.recv(8192)
        if not data:
            raise ConnectionError("MIX 3 麦克风连接已断开")
        pending.extend(data)


class SupplementDictation:
    def __init__(self, recognizer, speaker):
        self.recognizer = recognizer
        self.speaker = speaker
        self.identifier = ""
        self.audio = []
        self.muted_frame = np.zeros(FRAME // 2, dtype=np.float32)

    def command(self, action, identifier):
        if not isinstance(identifier, str) or not re.fullmatch(r"[a-f0-9-]{36}", identifier):
            return
        if action == "start":
            self.identifier = identifier
            self.audio = []
        elif identifier == self.identifier:
            if action == "finish":
                self.finish()
            elif action == "cancel":
                self.identifier = ""
                self.audio = []

    def consume(self, frame):
        if not self.identifier:
            return frame
        self.audio.append(frame)
        if len(self.audio) * len(frame) >= RATE * 15:
            self.finish()
        return self.muted_frame

    def finish(self):
        identifier, self.identifier = self.identifier, ""
        audio, self.audio = self.audio, []
        text = ""
        if audio:
            samples = trim_voice(np.concatenate(audio))
            if len(samples) >= RATE // 4:
                stream = self.recognizer.create_stream()
                stream.accept_waveform(RATE, samples)
                stream.accept_waveform(RATE, np.zeros(RATE // 2, dtype=np.float32))
                stream.input_finished()
                while self.recognizer.is_ready(stream):
                    self.recognizer.decode_stream(stream)
                text = self.recognizer.get_result_all(stream).text.strip()[:500]
        self.speaker.panel("voiceDraft", json.dumps(
            {"id": identifier, "text": text}, ensure_ascii=False))


class Speech:
    def __init__(self):
        self.recognizer = sherpa_onnx.OnlineRecognizer.from_transducer(
            tokens=str(ASR_DIR / "tokens.txt"),
            encoder=str(next(ASR_DIR.glob("encoder*.int8.onnx"))),
            decoder=str(ASR_DIR / "decoder-epoch-99-avg-1.onnx"),
            joiner=str(next(ASR_DIR.glob("joiner*.int8.onnx"))),
            num_threads=2, sample_rate=RATE, feature_dim=80, decoding_method="modified_beam_search",
            enable_endpoint_detection=True, rule1_min_trailing_silence=2.6,
            rule2_min_trailing_silence=1.1, rule3_min_utterance_length=MAX_UTTERANCE_SECONDS,
        )
        config = sherpa_onnx.SpeakerEmbeddingExtractorConfig(
            model=str(MODEL_DIR / "3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx"),
            num_threads=1,
            provider="cpu",
        )
        self.extractor = sherpa_onnx.SpeakerEmbeddingExtractor(config)

    def utterances(self, samples, spotter=None, on_keyword=None, *,
                   rms_floor=DEFAULT_VOICE_RMS_FLOOR, recognition_gain=1.0):
        recognizer = self.recognizer
        stream = recognizer.create_stream()
        audio = deque(maxlen=850)
        keyword_stream = spotter.create_stream() if spotter is not None else None
        detector = SpeechSegments() if spotter is not None else None
        wake_end = None
        wake_audio = None
        previous = ""
        for frame in samples:
            recognition_frame = frame
            if recognition_gain > 1.0:
                recognition_frame = boost_recognition_frame(frame, recognition_gain)
            stream.accept_waveform(RATE, recognition_frame)
            audio.append(frame)
            if keyword_stream is not None:
                for segment in detector.accept(frame):
                    if len(segment) <= RATE * 3:
                        wake_audio = segment
                if wake_end is None:
                    keyword_stream.accept_waveform(RATE, recognition_frame)
                    while spotter.is_ready(keyword_stream):
                        spotter.decode_stream(keyword_stream)
                        if spotter.get_result(keyword_stream):
                            timestamps = spotter.timestamps(keyword_stream)
                            wake_end = timestamps[-1] + 0.10 if timestamps else sum(map(len, audio)) / RATE
                            if on_keyword is not None:
                                wake_sample = np.concatenate(tuple(audio))[:int(wake_end * RATE)]
                                on_keyword(trim_voice(wake_sample, rms_floor))
                            break
            while recognizer.is_ready(stream):
                recognizer.decode_stream(stream)
            result = recognizer.get_result_all(stream)
            text = result.text.strip()
            endpoint = recognizer.is_endpoint(stream)
            if endpoint and (text or wake_end is not None) or text and text != previous:
                entire_audio = np.concatenate(tuple(audio))
                full_audio = trim_voice(entire_audio, rms_floor)
                command_audio = full_audio
                command = None
                if wake_end is not None:
                    cut = min(len(entire_audio), int(wake_end * RATE))
                    after_keyword = [
                        token for token, timestamp in zip(result.tokens, result.timestamps)
                        if timestamp >= wake_end
                    ]
                    fallback = "".join(after_keyword).replace("▁", " ").strip(" ，,。.!！?？:：、")
                    prefix = WAKE_WORD.match(text)
                    command = text[prefix.end():].strip() if prefix else fallback
                    if command:
                        command_audio = trim_voice(entire_audio[cut:], rms_floor)
                        wake_audio = trim_voice(entire_audio[:cut], rms_floor)
                    elif wake_audio is None:
                        wake_audio = trim_voice(entire_audio[:cut], rms_floor)
                yield text, command_audio, endpoint, command, wake_audio, full_audio
                previous = text
            if endpoint:
                recognizer.reset(stream)
                if spotter is not None:
                    keyword_stream = spotter.create_stream()
                audio.clear()
                wake_end = None
                wake_audio = None
                previous = ""

    def embedding(self, audio, minimum=MIN_VOICE):
        if len(audio) < minimum:
            return None
        stream = self.extractor.create_stream()
        stream.accept_waveform(RATE, audio)
        stream.input_finished()
        if not self.extractor.is_ready(stream):
            return None
        vector = np.asarray(self.extractor.compute(stream), dtype=np.float32)
        norm = np.linalg.norm(vector)
        return vector / norm if norm > 0 and np.isfinite(norm) else None


def boost_recognition_frame(frame, gain):
    peak = float(np.max(np.abs(frame), initial=0.0))
    if not peak:
        return frame
    return frame * max(1.0, min(gain, 0.98 / peak))


def trim_voice(audio, rms_floor=DEFAULT_VOICE_RMS_FLOOR):
    if len(audio) < 320:
        return audio
    blocks = audio[:len(audio) // 320 * 320].reshape(-1, 320)
    rms = np.sqrt(np.mean(np.square(blocks), axis=1))
    voiced = np.flatnonzero(rms >= max(rms_floor, float(rms.max()) * 0.045))
    if not voiced.size:
        return audio[:0]
    return audio[max(0, voiced[0] - 5) * 320:(voiced[-1] + 6) * 320]


def enroll(speech):
    print("请等到连接后，用正常音量说三句不同的话，每句约 3–6 秒，中间停顿 2 秒。第一句可说「贾维斯，请告诉我今天星期几」。", flush=True)
    vectors = []
    with microphone(stop_app=True) as (connection, initial):
        print("已连接 MIX 3，请说第 1 句。", flush=True)
        for _, audio, final, _, _, _ in speech.utterances(frames(connection, initial)):
            if not final or len(audio) < RATE * 2:
                continue
            vector = speech.embedding(audio)
            if vector is None:
                continue
            vectors.append(vector)
            print(f"已采集 {len(vectors)}/3 条声纹。", flush=True)
            if len(vectors) == 3:
                break
    save_profile(PROFILE, vectors)
    WAKE_PROFILE.unlink(missing_ok=True)
    print("声纹已保存在这台电脑。没有保存训练录音。", flush=True)


def save_profile(path, vectors):
    temporary = path.with_suffix(".tmp")
    with temporary.open("wb") as output:
        np.save(output, np.stack(vectors), allow_pickle=False)
    temporary.replace(path)


class SpeechSegments:
    def __init__(self):
        config = sherpa_onnx.VadModelConfig()
        config.sample_rate = RATE
        config.num_threads = 1
        config.silero_vad.model = str(MODEL_DIR / "silero_vad.onnx")
        config.silero_vad.threshold = 0.30
        config.silero_vad.min_silence_duration = 0.55
        config.silero_vad.min_speech_duration = 0.25
        config.silero_vad.max_speech_duration = 4.0
        config.silero_vad.window_size = 512
        self.detector = sherpa_onnx.VoiceActivityDetector(config, buffer_size_in_seconds=8)
        self.window_size = config.silero_vad.window_size
        self.pending = np.empty(0, dtype=np.float32)

    def accept(self, frame):
        pending = np.concatenate((self.pending, frame))
        consumed = len(pending) // self.window_size * self.window_size
        for offset in range(0, consumed, self.window_size):
            self.detector.accept_waveform(pending[offset:offset + self.window_size])
            while not self.detector.empty():
                segment = np.asarray(self.detector.front.samples, dtype=np.float32).copy()
                self.detector.pop()
                yield segment
        self.pending = pending[consumed:]


def short_speech_segments(samples):
    detector = SpeechSegments()
    for frame in samples:
        yield from detector.accept(frame)


def enroll_wake(speech):
    if not PROFILE.exists():
        raise RuntimeError("请先录入三句通用声纹。")
    vectors = []
    with microphone(stop_app=True) as (connection, initial):
        print("正在录入唤醒词声纹。请单独说两次「贾维斯」，中间停三秒。", flush=True)
        for audio in short_speech_segments(frames(connection, initial)):
            if len(audio) > RATE * 3:
                print("这段语音超过 3 秒，请单独说「贾维斯」。", flush=True)
                continue
            embedding = speech.embedding(audio, MIN_WAKE_VOICE)
            if embedding is None:
                print(f"听到了 {len(audio) / RATE:.2f} 秒的语音。请稍慢说「贾维斯」。", flush=True)
                continue
            if vectors and float(vectors[0] @ embedding) < 0.38:
                print("两声的声纹差异较大，请在相同距离再说一次。", flush=True)
                continue
            vectors.append(embedding)
            print(f"已采集 {len(vectors)}/2 条唤醒词声纹。", flush=True)
            if len(vectors) == 2:
                break
    save_profile(WAKE_PROFILE, vectors)
    print("唤醒词声纹已保存，正在启动正式监听。", flush=True)


def codex_executable():
    bundled = Path(os.environ["LOCALAPPDATA"]) / "OpenAI" / "Codex" / "bin"
    on_path = shutil.which("codex.exe")
    if on_path:
        return on_path
    installed = sorted(bundled.glob("*/codex.exe"), key=lambda path: path.stat().st_mtime)
    if not installed:
        raise RuntimeError("找不到 Codex CLI。请先安装并登录 Codex。")
    return str(installed[-1])


def run_voice_turn(conversation, prompt, speaker, steering=None):
    def submitted():
        speaker.panel("working")
        print(f"\n已提交给 GPT-6.2 Sol：{prompt}\n", flush=True)
        try:
            speaker.submitted()
        except OSError as error:
            print(f"提交提示音播放失败：{error}", flush=True)

    try:
        with ThreadPoolExecutor(max_workers=1) as playback:
            audio = []
            spoken_progress = set()

            def append_reply(text):
                written, _ = split_reply(text)
                if written:
                    speaker.panel("reply", written + "\n\n")
                    print(written, flush=True)

            def append_progress(text):
                speaker.panel("progress", text.strip() + "\n\n")
                print(text, flush=True)
                spoken = brief_speech(text, limit=48, sentences=1)
                if spoken and len(spoken_progress) < 2 and spoken not in spoken_progress:
                    spoken_progress.add(spoken)
                    audio.append(playback.submit(play_mix3, speaker, spoken))

            try:
                final = conversation.turn(
                    prompt, submitted, append_reply, append_progress,
                    steering=steering, activity=speaker.activity if speaker.tablet_rich else None,
                )
            finally:
                if speaker.tablet_rich:
                    speaker.panel("insert", "0")
            if final:
                if speaker.tablet_rich:
                    written, _ = split_reply(final)
                    speaker.rich_reply(tablet_reply(written))
                audio.append(playback.submit(play_mix3, speaker, final_speech(final)))
            else:
                print("Codex 完成了此轮，但没有返回可播报的文本。", flush=True)

            for future in audio:
                try:
                    future.result()
                except (OSError, ValueError, RuntimeError, wave.Error, subprocess.SubprocessError) as error:
                    print(f"手机播报失败：{error}", flush=True)
            phase = "done"
            notice = "" if final else "此轮没有返回文本。"
    except (ConversationError, OSError, wave.Error, subprocess.SubprocessError) as error:
        print(f"语音指令处理失败：{error}", flush=True)
        try:
            play_mix3(speaker, "这条指令需要在电脑端查看。")
        except (OSError, ValueError, RuntimeError, wave.Error, subprocess.SubprocessError):
            pass
        phase = "error"
        notice = "这条指令处理失败，请在电脑查看详情。"
    try:
        speaker.completed()
    except OSError as error:
        print(f"完成提示音播放失败：{error}", flush=True)
    speaker.panel(phase, notice)


class ReplyAudio:
    def __init__(self, connection, panel_supported=False, tablet_rich=False, tablet_relay=False):
        self.connection = connection
        self.panel_supported = panel_supported
        self.tablet_rich = tablet_rich
        self.tablet_relay = tablet_relay
        self.lock = Lock()
        self.last_ack = float("-inf")
        self.last_busy = float("-inf")
        self.playback_until = 0.0
        samples = np.arange(int(RATE * 0.19)) / RATE
        envelope = np.clip(np.minimum(samples, 0.12 - samples) / 0.012, 0, 1)
        low_tone = np.sin(2 * np.pi * 700 * samples) * envelope * 32767
        self.wake_pcm = (low_tone * WAKE_CUE_LEVEL).astype("<i2").tobytes()
        self.submitted_pcm = (low_tone * 0.22).astype("<i2").tobytes() * 2
        tone = np.sin(2 * np.pi * 1000 * samples) * envelope * (32767 * 0.22)
        self.completed_pcm = tone.astype("<i2").tobytes()

    def panel(self, event, value=""):
        if not self.panel_supported:
            return
        try:
            for offset in range(0, max(len(value), 1), 1000):
                self.send_panel_frame(event, value[offset:offset + 1000])
        except OSError as error:
            self.panel_supported = False
            print(f"手机面板连接中断：{error}", flush=True)

    def send_panel_frame(self, event, value):
        payload = json.dumps({"event": event, "value": value}, ensure_ascii=False).encode("utf-8")
        with self.lock:
            self.connection.sendall(struct.pack(">II", PANEL_HEADER, len(payload)) + payload)

    def activity(self, event, value):
        if event == "insert" and not self.tablet_relay:
            value = "1"
        self.panel(event, value)

    def rich_reply(self, value, event="rich"):
        if not self.panel_supported:
            return
        try:
            self.send_panel_frame(event, json.dumps(value, ensure_ascii=False, separators=(",", ":")))
        except OSError as error:
            print(f"平板素材推送失败：{error}", flush=True)

    def send_pcm(self, pcm, cue=False):
        header = len(pcm) | (1 << 31) if cue else len(pcm)
        if not cue:
            delay = self.playback_until - time.monotonic() - 0.18
            if delay > 0:
                time.sleep(delay)
        with self.lock:
            self.connection.sendall(struct.pack(">I", header) + pcm)
            self.playback_until = max(self.playback_until, time.monotonic()) + len(pcm) / (RATE * 2)

    def acknowledge(self):
        now = time.monotonic()
        if now - self.last_ack >= ACK_INTERVAL:
            self.send_pcm(self.wake_pcm, cue=True)
            self.last_ack = now

    def submitted(self):
        self.send_pcm(self.submitted_pcm, cue=True)

    def busy(self):
        now = time.monotonic()
        if now - self.last_busy >= ACK_INTERVAL:
            self.send_pcm(busy_reply_pcm())
            self.last_busy = time.monotonic()

    def completed(self):
        delay = self.playback_until - time.monotonic()
        if delay > 0:
            time.sleep(delay)
        self.send_pcm(self.completed_pcm, cue=True)
        time.sleep(max(0, self.playback_until - time.monotonic()))


def quota_summary(data):
    limits = data.get("rateLimits") or {}
    summary = {"updated": int(time.time()), "status": "此账户暂未返回用量窗口"}
    for window in (limits.get("primary"), limits.get("secondary")):
        if not window or not isinstance(window.get("usedPercent"), (int, float)):
            continue
        minutes = window.get("windowDurationMins")
        remaining = min(100, max(0, round(100 - window["usedPercent"])))
        if minutes == 300:
            slot, label = "primary", "5 小时"
        elif minutes == 10080:
            slot, label = "secondary", "每周"
        else:
            slot = "primary" if "primary" not in summary else "secondary"
            label = f"{minutes} 分钟窗口" if minutes else "用量窗口"
        summary[slot] = {"label": label, "remaining": remaining, "resets": window.get("resetsAt") or 0}
    credits = limits.get("credits") or {}
    if credits.get("unlimited"):
        summary["balance"] = "不限"
    elif credits.get("balance") is not None:
        summary["balance"] = str(credits["balance"])
    resets = (data.get("rateLimitResetCredits") or {}).get("availableCount")
    if isinstance(resets, int):
        summary["resetCredits"] = resets
    return summary


@contextmanager
def publish_quota(executable, output_audio):
    if not output_audio.panel_supported:
        yield
        return
    stopped = Event()

    def refresh():
        summary = {"status": "暂时无法读取 Codex 额度"}
        with VoiceConversation(executable, WORK_PROJECT, WORK_MARKER) as account:
            while not stopped.is_set():
                try:
                    summary = quota_summary(account.account_limits())
                except (ConversationError, OSError, subprocess.SubprocessError) as error:
                    account.close()
                    summary["stale"] = True
                    print(f"Codex 额度刷新失败：{error}", flush=True)
                if stopped.is_set():
                    break
                output_audio.panel("quota", json.dumps(summary, ensure_ascii=False))
                stopped.wait(60)

    worker = Thread(target=refresh, name="mix3-quota", daemon=True)
    worker.start()
    try:
        yield
    finally:
        stopped.set()
        worker.join(timeout=2)


def tablet_turn_snapshot(turn):
    items = turn.get("items", [])
    transcript = next((user_text(item) for item in items if item["type"] == "userMessage"), "")
    transcript = transcript.split(VOICE_INSTRUCTION, 1)[0].strip()
    if not transcript:
        return None
    completed = turn.get("completedAt") or 0
    started = turn.get("startedAt") or 0
    if not completed and (not started or time.time() - started > 900):
        return None
    status = turn["status"]
    phase = "done" if status == "completed" else "error" if completed else "working"
    progress = []
    final = partial = ""
    for item in items:
        kind = item["type"]
        if kind in PUBLIC_ACTIVITY:
            step = "· " + PUBLIC_ACTIVITY[kind]
            if not progress or step != progress[-1]:
                progress.append(step)
        if kind != "agentMessage" or not item.get("text"):
            continue
        stage = item.get("phase")
        text, _ = split_reply(item["text"])
        if stage == "commentary":
            progress.append(text.strip())
        elif stage == "partial_answer":
            partial = text
        elif stage == "final_answer" or not stage:
            final = text
    reply = (final or partial)[-10000:]
    return {
        "id": turn["id"], "phase": phase, "transcript": transcript[:1400],
        "progress": "\n".join(progress)[-4000:] if not reply else "",
        "reply": reply, "started": started,
        "notice": "桌面任务已结束，未返回回复。" if phase == "error" and not reply else "",
    }


@contextmanager
def mirror_tablet(executable, speaker, local_work):
    stopped = Event()

    def refresh():
        last, owned = None, None
        with VoiceConversation(executable, WORK_PROJECT, WORK_MARKER) as desktop:
            while not stopped.is_set():
                try:
                    desktop.prepare()
                    turns = desktop._turns()
                    turn = tablet_turn_snapshot(turns[0]) if turns else None
                    if turn and local_work.is_set():
                        owned = turn["id"]
                    elif turn and turn["id"] != owned and turn != last:
                        last = turn
                        visual = dict(turn)
                        if turn["phase"] == "done" and turn["reply"]:
                            visual["rich"] = tablet_reply(turn["reply"])
                        speaker.rich_reply(visual, event="mirror")
                except (ConversationError, OSError, subprocess.SubprocessError) as error:
                    desktop.close()
                    print(f"平板同步桌面进度失败：{error}", flush=True)
                    stopped.wait(3)
                stopped.wait(1.1)

    worker = Thread(target=refresh, name="jarvis-tablet-progress", daemon=True)
    worker.start()
    try:
        yield
    finally:
        stopped.set()
        worker.join(timeout=2)


@contextmanager
def forward_tablet_supplements(speaker, requests):
    stopped = Event()

    def refresh():
        ready_before = None
        next_probe = 0
        while not stopped.is_set():
            if time.monotonic() >= next_probe:
                try:
                    ready = call_relay() == "ready"
                except (AuthenticationError, OSError, EOFError, ValueError):
                    ready = False
                if ready_before != ready:
                    speaker.panel("relayLink", "1" if ready else "0")
                    ready_before = ready
                next_probe = time.monotonic() + 4
            try:
                value = requests.get(timeout=0.3)
            except Empty:
                continue
            try:
                result = call_relay(value["id"], value["text"])
            except (AuthenticationError, OSError, EOFError, ValueError):
                result = "unknown"
            message = {
                "accepted": "已补充到本轮。",
                "rejected": "Codex 未接收这条补充，可能本轮已结束。",
            }.get(result, "尚未确认送达，请先查看当前会话。")
            speaker.panel("steerReceipt", json.dumps({"id": value["id"], "status": message}, ensure_ascii=False))

    worker = Thread(target=refresh, name="jarvis-tablet-supplements", daemon=True)
    worker.start()
    try:
        yield
    finally:
        stopped.set()
        worker.join(timeout=2)


@cache
def reply_voice():
    files = {name: REPLY_VOICE_DIR / name for name in (
        "model-steps-3.onnx", "vocos-16khz-univ.onnx", "lexicon.txt", "tokens.txt",
        "phone-zh.fst", "date-zh.fst", "number-zh.fst",
    )}
    if not REPLY_LEXICON.is_file() or not all(path.exists() for path in files.values()):
        print("离线播报模型不完整，暂用 Windows 语音。", flush=True)
        return None
    config = sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            matcha=sherpa_onnx.OfflineTtsMatchaModelConfig(
                acoustic_model=str(files["model-steps-3.onnx"]),
                vocoder=str(files["vocos-16khz-univ.onnx"]),
                lexicon=f"{files['lexicon.txt']},{REPLY_LEXICON}",
                tokens=str(files["tokens.txt"]),
            ),
            num_threads=3,
        ),
        max_num_sentences=1,
        rule_fsts=",".join(str(files[name]) for name in ("phone-zh.fst", "date-zh.fst", "number-zh.fst")),
    )
    if not config.validate():
        print("离线播报模型配置无效，暂用 Windows 语音。", flush=True)
        return None
    return sherpa_onnx.OfflineTts(config)


@cache
def reply_lexicon_words():
    return frozenset(re.findall(r"(?m)^([a-z]+)\s*\|\|", REPLY_LEXICON.read_text(encoding="utf-8")))


def windows_reply_pcm(reply):
    script = r'''
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [Text.UTF8Encoding]::new($false)
$tts = New-Object -ComObject SAPI.SpVoice
$voice = $tts.GetVoices() | Where-Object { $_.GetDescription() -match 'Huihui' } | Select-Object -First 1
if ($voice) { $tts.Voice = $voice }
$destination = New-Object -ComObject SAPI.SpFileStream
$destination.Format.Type = 18
$destination.Open($env:MIX3_REPLY_WAV, 3, $false)
try {
    $tts.AudioOutputStream = $destination
    [void]$tts.Speak([Console]::In.ReadToEnd())
} finally {
    $destination.Close()
}
'''
    command = base64.b64encode(script.encode("utf-16-le")).decode("ascii")
    with TemporaryDirectory(prefix="mix3-tts-") as temporary:
        output = Path(temporary) / "reply.wav"
        subprocess.run(
            ["powershell.exe", "-NoProfile", "-NonInteractive", "-EncodedCommand", command],
            input=reply, encoding="utf-8", errors="replace", capture_output=True, check=True,
            env={**os.environ, "MIX3_REPLY_WAV": str(output)},
            creationflags=subprocess.CREATE_NO_WINDOW, timeout=60,
        )
        with wave.open(str(output), "rb") as recorded:
            if (recorded.getnchannels(), recorded.getsampwidth(), recorded.getframerate()) != (1, 2, RATE):
                raise ValueError("生成的播报音频格式不受支持")
            return recorded.readframes(min(recorded.getnframes(), RATE * 180))


def offline_reply_text(reply):
    spoken = REPLY_TERM.sub(lambda match: REPLY_PRONUNCIATIONS[match.group().lower()],
                          reply.replace("‑", "-"))
    spoken = re.sub(r"(科德克斯|扣德克斯|扣的\s*[sS](?![a-zA-Z]))", "Codex", spoken)
    spoken = MIX3_NAME.sub("MIX 三", spoken)
    spoken = re.sub(r"(\d+(?:\.\d+)?)\s*[%％]", r"百分之\1", spoken)
    known = reply_lexicon_words()

    def pronounce_word(match):
        word = match.group()
        if word.lower() in known:
            return word
        return "".join(REPLY_LETTERS[letter] for letter in word.lower())

    spoken = re.sub(r"[a-zA-Z]+", pronounce_word, spoken)
    return re.sub(r"(?<=[a-zA-Z])(?=[\u3400-\u9fff])|(?<=[\u3400-\u9fff])(?=[a-zA-Z])",
                  " ", spoken)


def render_reply_pcm(reply):
    model = reply_voice()
    if model is None:
        return windows_reply_pcm(reply)
    generated = model.generate(offline_reply_text(reply), sid=0, speed=REPLY_SPEED)
    samples = np.asarray(generated.samples, dtype=np.float32)[:RATE * 180]
    if generated.sample_rate != RATE or not samples.size or not np.all(np.isfinite(samples)):
        raise ValueError("离线播报未生成有效的 16 kHz 音频")
    return (np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes()


@cache
def busy_reply_pcm():
    return render_reply_pcm("工作中。")


def play_mix3(output_audio, answer):
    reply = clean_speech(answer)
    if len(reply) > 650:
        reply = reply[:650] + "。完整回复请看电脑。"
    if not reply:
        return 0.0
    pcm = render_reply_pcm(reply)
    output_audio.send_pcm(pcm)
    return len(pcm) / (RATE * 2)


def playback_check(usb_device=None, wifi_device=None):
    with microphone(stop_app=True, usb_device=usb_device, wifi_device=wifi_device) as (connection, initial):
        duration = play_mix3(ReplyAudio(connection), "我在，请说。")
        incoming = frames(connection, initial)
        for _ in range(int((duration + 1) * 25)):
            next(incoming)
        print(f"已通过当前连接给手机发送 {duration:.2f} 秒播报。", flush=True)


def keyword_spotter():
    prefix = "epoch-12-avg-2-chunk-16-left-64"
    return sherpa_onnx.KeywordSpotter(
        tokens=str(KWS_DIR / "tokens.txt"),
        encoder=str(KWS_DIR / f"encoder-{prefix}.int8.onnx"),
        decoder=str(KWS_DIR / f"decoder-{prefix}.int8.onnx"),
        joiner=str(KWS_DIR / f"joiner-{prefix}.int8.onnx"),
        keywords_file=str(ROOT / "wake-keywords.txt"),
        max_active_paths=4,
        num_threads=1,
        keywords_score=1.3,
        keywords_threshold=0.25,
    )


def speaker_score(speech, audio, reference, minimum, nearest=False):
    embedding = speech.embedding(audio, minimum)
    if embedding is None:
        return None
    similarities = reference @ embedding
    return float(np.max(similarities) if nearest else np.mean(similarities))


def wake_strength(audio):
    # Compare the louder voiced 20 ms blocks near the end of the wake phrase.
    window = audio[-int(RATE * 1.2):]
    blocks = window[:len(window) // 320 * 320].reshape(-1, 320)
    levels = np.sqrt(np.mean(np.square(blocks), axis=1))
    return float(np.median(np.sort(levels)[-10:]))


def listen(speech, threshold, usb_device=None, wifi_device=None, serial=None):
    if not PROFILE.exists():
        raise RuntimeError("请先运行「Enroll-MIX3-Voice.cmd」。")
    profile = np.load(PROFILE, allow_pickle=False)
    if profile.ndim != 2 or profile.shape[0] != 3 or not np.all(np.isfinite(profile)):
        raise RuntimeError("声纹文件无效，请重新录入。")
    wake_profile = np.load(WAKE_PROFILE, allow_pickle=False) if WAKE_PROFILE.exists() else profile
    if not np.all(np.isfinite(wake_profile)) or wake_profile.shape not in (profile.shape, (2, profile.shape[1])):
        raise RuntimeError("唤醒词声纹文件无效，请重新录入。")
    spotter = keyword_spotter()
    try:
        busy_reply_pcm()
    except (OSError, ValueError, RuntimeError, wave.Error, subprocess.SubprocessError) as error:
        print(f"忙碌语音预加载失败：{error}", flush=True)
    active_until = 0.0
    capture = None
    work = None
    panel_capturing = False
    opened_on_keyword = False
    wake_declined = False
    suppress_busy_utterance = False
    busy_wake_reported = False
    short_wake_profile = len(wake_profile) == 2
    is_redmi_pad = bool(REDMI_PAD_SERIAL) and REDMI_PAD_SERIAL in (usb_device, wifi_device)
    short_wake_threshold = REDMI_PAD_SHORT_WAKE_THRESHOLD if is_redmi_pad else SHORT_WAKE_THRESHOLD
    wake_required = min(threshold, short_wake_threshold) if short_wake_profile else threshold
    follow_up_required = min(threshold, FOLLOW_UP_THRESHOLD)
    print(f"声纹阈值：短唤醒 {wake_required:.2f}，会话指令 {follow_up_required:.2f}。", flush=True)
    if is_redmi_pad:
        print(f"平板输入：音量门槛 {REDMI_PAD_VOICE_RMS_FLOOR:g}，识别增益最高 {REDMI_PAD_RECOGNITION_GAIN:g} 倍。", flush=True)
    print(f"唤醒提示音峰值：满幅的 {WAKE_CUE_LEVEL:.0%}。", flush=True)
    print("启动后请说「贾维斯」并接着说指令。按 Ctrl+C 停止。", flush=True)
    executable = codex_executable()
    with ThreadPoolExecutor(max_workers=1) as executor, VoiceConversation(
        executable, WORK_PROJECT, WORK_MARKER,
    ) as conversation:
        try:
            conversation.prepare()
            print("已连接项目「手机语音会话」中的桌面会话。", flush=True)
        except (ConversationError, OSError) as error:
            print(f"桌面 Codex 预连接失败，将在收到指令后重试：{error}", flush=True)
        with ExitStack() as connection_scope:
            connection, initial, panel_supported, serial = connection_scope.enter_context(
                microphone(stop_app=True, panel=True, usb_device=usb_device, wifi_device=wifi_device, serial=serial))
            election = WakeElection(ROOT / "runtime" / "wake-election.sqlite3")
            connection_scope.callback(election.close)
            tablet_rich = is_redmi_pad and panel_supported >= 111
            tablet_relay = is_redmi_pad and panel_supported >= 113
            output_audio = ReplyAudio(connection, panel_supported >= 105, tablet_rich, tablet_relay)
            steering = None
            local_work = Event()
            relay_requests = Queue(maxsize=1) if tablet_relay else None
            dictation = SupplementDictation(speech.recognizer, output_audio) if is_redmi_pad and panel_supported >= 114 else None
            output_audio.panel("link", "局域网 · Wi-Fi" if ":" in serial else "USB 已连接")
            connection_scope.enter_context(publish_quota(executable, output_audio))
            if is_redmi_pad and panel_supported >= 112:
                connection_scope.enter_context(mirror_tablet(executable, output_audio, local_work))
            if tablet_relay:
                connection_scope.enter_context(forward_tablet_supplements(output_audio, relay_requests))
            print(f"正在监听安卓设备 {serial}。", flush=True)

            def show_verified_wake():
                nonlocal panel_capturing
                wake_phone_panel(serial, bring_to_front=is_redmi_pad)
                output_audio.panel("wake")
                panel_capturing = True

            def claim_wake(sample):
                strength = wake_strength(sample)
                won = election.offer(strength)
                print(f"唤醒仲裁：{'由本设备响应' if won else '本设备静默'}，信号幅度 {strength:.5f}。", flush=True)
                if won:
                    show_verified_wake()
                    output_audio.acknowledge()
                elif tablet_rich:
                    wake_phone_panel(serial, bring_to_front=True)
                return won

            def poll_completed_work():
                nonlocal active_until, work
                if work is not None and work.done():
                    work.result()
                    work = None
                    local_work.clear()
                    active_until = 0.0
                    election.release()

            def report_busy(wake_sample):
                nonlocal busy_wake_reported
                if busy_wake_reported or wake_sample is None:
                    return
                score = speaker_score(speech, wake_sample, wake_profile, MIN_WAKE_VOICE,
                                      nearest=short_wake_profile)
                if score is not None and score >= wake_required:
                    busy_wake_reported = True
                    try:
                        output_audio.busy()
                    except (OSError, ValueError, RuntimeError, wave.Error, subprocess.SubprocessError) as error:
                        print(f"忙碌语音播放失败：{error}", flush=True)

            def on_keyword(wake_sample):
                nonlocal opened_on_keyword, suppress_busy_utterance, wake_declined
                poll_completed_work()
                if work is not None:
                    suppress_busy_utterance = True
                    report_busy(wake_sample)
                    return
                if capture is not None or suppress_busy_utterance or time.monotonic() < active_until:
                    return
                score = speaker_score(speech, wake_sample, wake_profile, MIN_WAKE_VOICE,
                                      nearest=short_wake_profile)
                if score is not None and score >= wake_required:
                    opened_on_keyword = claim_wake(wake_sample)
                    wake_declined = not opened_on_keyword

            def maintain_owner(source):
                nonlocal active_until, capture, opened_on_keyword, wake_declined
                for frame in source:
                    poll_completed_work()
                    if work is not None or opened_on_keyword or capture or time.monotonic() < active_until:
                        if not election.renew() and work is None:
                            wake_declined = opened_on_keyword or capture is not None
                            active_until = 0.0
                            opened_on_keyword = False
                            capture = None
                    yield dictation.consume(frame) if dictation is not None else frame

            extra_device = wifi_device or usb_device
            heartbeat = ROOT / f"listener-health-{extra_device}.json" if extra_device else HEARTBEAT
            def receive_steering(value):
                if tablet_relay:
                    try:
                        payload = json.loads(value)
                        if dictation is not None and "voice" in payload:
                            dictation.command(payload.get("voice"), payload.get("id"))
                            return
                        if not isinstance(payload.get("id"), str) or not isinstance(payload.get("text"), str):
                            return
                        relay_requests.put_nowait(payload)
                    except (ValueError, AttributeError):
                        pass
                    except Full:
                        output_audio.panel("steerStatus", "有一条补充正在发送。")
                    return
                if not value or len(value) > 500:
                    return
                if steering is None or work is None or work.done():
                    output_audio.panel("steerStatus", "本轮已结束，请唤醒后重新发送。")
                    return
                try:
                    steering.put_nowait(value)
                except Full:
                    output_audio.panel("steerStatus", "有一条补充正在发送。")

            samples = observed_frames(frames(connection, initial, receive_steering if tablet_rich else None),
                                      serial, connection.getpeername()[1], heartbeat)
            connection_scope.callback(samples.close)
            events = speech.utterances(
                maintain_owner(samples), spotter, on_keyword,
                rms_floor=REDMI_PAD_VOICE_RMS_FLOOR if is_redmi_pad else DEFAULT_VOICE_RMS_FLOOR,
                recognition_gain=REDMI_PAD_RECOGNITION_GAIN if is_redmi_pad else 1.0,
            )
            for text, audio, final, keyword_command, wake_audio, full_audio in events:
                now = time.monotonic()
                poll_completed_work()
                if wake_declined:
                    wake_declined = not final
                    continue
                in_session = now < active_until
                if capture is not None:
                    in_session = capture
                if final:
                    captured = capture is not None
                    capture = None
                    already_opened = opened_on_keyword
                    opened_on_keyword = False
                detected = keyword_command is not None
                wake = WAKE_WORD.match(text)
                if detected and wake is None and in_session and WAKE_MENTION.search(text):
                    detected = False
                    audio = full_audio
                    wake_audio = None
                has_wake = detected or wake is not None
                if not (has_wake or in_session or suppress_busy_utterance or work is not None):
                    continue
                if detected:
                    question = keyword_command
                elif wake is not None:
                    question = text[wake.end():].strip()
                else:
                    question = text
                wake_only = has_wake and not question
                if work is not None or suppress_busy_utterance:
                    suppress_busy_utterance = not final
                    if final and has_wake and work is not None:
                        report_busy(audio if wake_only and wake_audio is None else wake_audio)
                    if final and question and (has_wake or in_session):
                        print("上一条指令仍在处理，本次未提交。", flush=True)
                    if final:
                        busy_wake_reported = False
                    continue
                if not final:
                    if question and (in_session or opened_on_keyword):
                        capture = in_session
                        output_audio.panel("partial" if panel_capturing else "start", question)
                        panel_capturing = True
                        print(f"\r转写：{question}     ", end="", flush=True)
                    continue
                if captured:
                    print(flush=True)

                if wake_only and wake_audio is None:
                    wake_audio = audio
                verified_preview = already_opened
                wake_score = None if verified_preview or wake_audio is None else speaker_score(
                    speech, wake_audio, wake_profile, MIN_WAKE_VOICE, nearest=short_wake_profile,
                )
                wake_verified = verified_preview or (wake_score is not None and wake_score >= wake_required)
                if wake_only:
                    if in_session:
                        if wake_verified:
                            active_until = now + FOLLOW_UP_SECONDS
                        continue
                    if wake_verified:
                        if not already_opened and not claim_wake(wake_audio):
                            continue
                        active_until = time.monotonic() + FOLLOW_UP_SECONDS
                        print("已唤醒，请说指令。", flush=True)
                    else:
                        detail = "可用语音太短" if wake_score is None else f"声纹相似度 {wake_score:.2f} 低于 {wake_required:.2f}"
                        print(f"已识别唤醒词，但{detail}。", flush=True)
                    continue

                if not question:
                    continue
                continuing = in_session or wake_verified
                required_score = follow_up_required if continuing else threshold
                minimum = MIN_WAKE_VOICE if continuing else MIN_VOICE
                score = speaker_score(speech, audio, profile, minimum, nearest=continuing)
                if score is None or score < required_score:
                    detail = "可用语音太短" if score is None else f"声纹相似度 {score:.2f} 低于 {required_score:.2f}"
                    print(f"指令未提交，{detail}。", flush=True)
                    if in_session or already_opened:
                        output_audio.panel("reject", "指令未通过声纹校验，请重试。")
                        panel_capturing = False
                    continue
                if has_wake and not already_opened and not in_session:
                    sample = wake_audio if wake_audio is not None and len(wake_audio) >= MIN_WAKE_VOICE else full_audio
                    if not claim_wake(sample):
                        continue
                if not election.renew():
                    continue
                active_until = 0.0
                panel_capturing = False
                local_work.set()
                output_audio.panel("queued", question)
                steering = Queue(maxsize=1) if tablet_rich and not tablet_relay else None
                work = executor.submit(run_voice_turn, conversation, question, output_audio, steering)



def check(speech):
    for path in sorted((ASR_DIR / "test_wavs").glob("*.wav")):
        with wave.open(str(path), "rb") as wav_file:
            if wav_file.getframerate() != RATE or wav_file.getnchannels() != 1 or wav_file.getsampwidth() != 2:
                continue
            recorded = np.frombuffer(wav_file.readframes(wav_file.getnframes()), dtype="<i2")
        audio = recorded.astype(np.float32) / 32768
        padded = np.pad(audio, (0, RATE * 3))
        result = [text for text, _, final, _, _, _ in speech.utterances(padded[i:i + 640] for i in range(0, len(padded), 640)) if final]
        vector = speech.embedding(audio)
        if result and vector is not None:
            print(f"本地模型测试通过。公开测试语音转写：{' / '.join(result)}；声纹维数：{len(vector)}")
            return
    raise RuntimeError("没有公开测试样本同时通过转写与声纹模型。")


def probe(usb_device=None, wifi_device=None):
    with microphone(stop_app=True, usb_device=usb_device, wifi_device=wifi_device) as (connection, initial):
        source = frames(connection, initial)
        samples = np.concatenate([next(source) for _ in range(50)])
    print(f"已接收 {len(samples)} 个样本，峰值 {np.max(np.abs(samples)):.5f}，未保存音频。")
    if not np.any(samples):
        raise RuntimeError("手机返回的麦克风样本全为零。")


def listen_on_redmi_wifi(speech, threshold):
    while True:
        try:
            listen(speech, threshold, wifi_device=REDMI_PAD_SERIAL)
            return
        except (ConnectionError, TimeoutError, subprocess.SubprocessError) as error:
            print(f"平板连接暂时中断，等待重新发现：{error}", flush=True)
            time.sleep(10)


def listen_on_mix3(speech, threshold):
    while True:
        try:
            serial = device_serial()
            listen(speech, threshold, serial=serial)
            return
        except (OSError, subprocess.SubprocessError) as error:
            print(f"MIX 3 连接暂时中断，10 秒后重连：{error}", flush=True)
            time.sleep(10)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("start", "enroll", "enroll-wake", "listen", "check", "probe", "playback-check"))
    parser.add_argument("--threshold", type=float, default=0.53)
    parser.add_argument("--log-file", type=Path)
    device_options = parser.add_mutually_exclusive_group()
    device_options.add_argument("--usb-device", help="附加安卓设备的 USB 序列号")
    device_options.add_argument("--wifi-device", help="已配对的附加安卓设备的序列号")
    device_options.add_argument("--tablet", action="store_true", help="使用本机配置中的 REDMI Pad")
    options = parser.parse_args()
    if options.tablet:
        if not REDMI_PAD_SERIAL:
            parser.error("请在 devices.local.toml 中配置平板序列号。")
        options.wifi_device = REDMI_PAD_SERIAL
    if options.log_file:
        sys.stdout = sys.stderr = options.log_file.open("a", encoding="utf-8", buffering=1)
    if not 0.0 < options.threshold < 1.0:
        parser.error("threshold 必须在 0 到 1 之间。")
    extra_device = options.wifi_device or options.usb_device
    if options.wifi_device is not None or options.usb_device is not None:
        if not extra_device or not re.fullmatch(r"[A-Za-z0-9_-]+", extra_device) or extra_device == USB_SERIAL:
            parser.error("请提供附加设备的有效序列号。")
        if options.mode not in ("listen", "probe", "playback-check"):
            parser.error("附加设备支持 listen、probe 和 playback-check。")
    target = {"usb_device": options.usb_device, "wifi_device": options.wifi_device}
    try:
        if options.mode == "probe":
            probe(**target)
        elif options.mode == "playback-check":
            playback_check(**target)
        else:
            speech = Speech()
            if options.mode == "enroll":
                enroll(speech)
            elif options.mode == "enroll-wake":
                enroll_wake(speech)
                listen(speech, options.threshold)
            elif options.mode in ("start", "listen"):
                if options.mode == "start":
                    HALT.unlink(missing_ok=True)
                if options.mode == "start" and not PROFILE.exists():
                    enroll(speech)
                if REDMI_PAD_SERIAL and options.wifi_device == REDMI_PAD_SERIAL:
                    listen_on_redmi_wifi(speech, options.threshold)
                elif extra_device is None:
                    listen_on_mix3(speech, options.threshold)
                else:
                    listen(speech, options.threshold, **target)
            else:
                check(speech)
    except KeyboardInterrupt:
        print("\n已停止。")
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        print(f"\n{error}")
        raise SystemExit(1) from None
