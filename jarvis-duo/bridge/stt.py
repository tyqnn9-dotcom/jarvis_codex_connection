"""Speech-to-text for JARVIS // DUO, using the same sherpa-onnx model as the Jarvis voice listener."""

from functools import cache
from pathlib import Path
from threading import Lock

import numpy as np

JARVIS_ROOT = Path(__file__).resolve().parents[2] / "mix3-voice"
ASR_DIR = JARVIS_ROOT / "models" / "sherpa-onnx-streaming-zipformer-small-bilingual-zh-en-2023-02-16"
RATE = 16000
MAX_SECONDS = 45
_lock = Lock()


@cache
def recognizer():
    import sherpa_onnx

    return sherpa_onnx.OnlineRecognizer.from_transducer(
        tokens=str(ASR_DIR / "tokens.txt"),
        encoder=str(next(ASR_DIR.glob("encoder*.int8.onnx"))),
        decoder=str(ASR_DIR / "decoder-epoch-99-avg-1.onnx"),
        joiner=str(next(ASR_DIR.glob("joiner*.int8.onnx"))),
        num_threads=2,
        sample_rate=RATE,
        feature_dim=80,
        decoding_method="greedy_search",
    )


def transcribe_pcm16(data: bytes) -> str:
    """Transcribe little-endian 16 kHz mono PCM16."""
    if len(data) < RATE // 5 * 2:
        return ""
    samples = np.frombuffer(data[: RATE * MAX_SECONDS * 2], dtype="<i2").astype(np.float32) / 32768.0
    with _lock:
        model = recognizer()
        stream = model.create_stream()
        stream.accept_waveform(RATE, samples)
        stream.accept_waveform(RATE, np.zeros(int(RATE * 0.6), dtype=np.float32))
        stream.input_finished()
        while model.is_ready(stream):
            model.decode_stream(stream)
        result = model.get_result(stream)
    text = result if isinstance(result, str) else getattr(result, "text", "")
    return text.strip()[:500]
