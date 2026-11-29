# 语音模型

将模型放在 `mix3-voice/models/`。模型可从既有贾维斯安装复制，或分别从原项目发布页取得。每个目录须直接包含其模型文件。

| 用途 | 路径 |
| --- | --- |
| 中英转写，Android 与 Duo 共用 | [sherpa-onnx-streaming-zipformer-small-bilingual-zh-en-2023-02-16/](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) |
| 中文唤醒词 | [sherpa-onnx-kws-zipformer-wenetspeech-3.3M-2024-01-01/](https://github.com/k2-fsa/sherpa-onnx/releases/tag/kws-models) |
| 语音活动检测 | [silero_vad.onnx](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) |
| 声纹验证 | [3dspeaker_speech_campplus_sv_zh-cn_16k-common.onnx](https://github.com/k2-fsa/sherpa-onnx/releases/tag/speaker-recongition-models) |
| 中文回复语音 | [matcha-icefall-zh-en/](https://modelscope.cn/models/dengcunqin/matcha_tts_zh_en_20251010)，含 `model-steps-3.onnx`、`vocos-16khz-univ.onnx`、词典和文本规则 |

模型文件名以 `mix3-voice/voice.py` 的 ASR、KWS、VAD 和 TTS 配置为准。`speaker.npy` 和 `wake-speaker.npy` 是设备使用者录入的声纹，首次运行时在本机生成。
