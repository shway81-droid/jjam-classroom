# VoiceStudio(localhost:3900) API 클라이언트 — 기억력 문장 소리를 미리 만들 때 씁니다. 맥에서 VoiceStudio 를 켜 두어야 합니다.
# 받아쓰기(dictation/scripts/voice/engine.py)를 복사해 왔습니다. 받아쓰기 폴더는 고치지 않습니다(고치면 받아쓰기가 다시 발행됩니다).
import io
import json
import urllib.error
import urllib.request
import uuid
from pathlib import Path

API = 'http://localhost:3900'

# ── 목소리 — 받아쓰기와 같은 선생님 목소리(2026-12-02 견본 V4 '남자·젊은·보통', voxcpm2 seed 7)를 refs/teacher.wav 로 본뜹니다.
VOICE = {'engine': 'voxcpm2', 'ref': 'refs/teacher.wav', 'ref_text': 'refs/teacher.txt', 'seed': 7}
# 잘림 대책: 글을 두 번 이어 읽혀 앞의 것만 씁니다(audio.split_twice). 받아쓰기에서는 그대로 읽힌 낱말
# 6개 중 4개가 끝소리에서 뚝 끊겼고, 두 번 읽힌 쪽은 끝이 자연스럽게 잦아들었습니다.
# 기억력 문장은 길어서(최대 45음절) 두 번 읽히면 만드는 시간이 두 배 가까이 듭니다 — 견본(samples.py)을 듣고 정합니다(계획 D2).
TWICE = True
CREDIT = 'AI 음성 — VoxCPM2(OpenBMB, Apache-2.0) · VoiceStudio'


def _multipart(fields, files):
    b = uuid.uuid4().hex
    out = []
    for k, v in fields.items():
        if v is not None:
            out.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode('utf-8'))
    for k, p in files.items():
        out.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"; filename="{Path(p).name}"\r\n'
                   f'Content-Type: audio/wav\r\n\r\n'.encode('utf-8') + Path(p).read_bytes() + b'\r\n')
    out.append(f'--{b}--\r\n'.encode())
    return b''.join(out), f'multipart/form-data; boundary={b}'


class Studio:
    """VoiceStudio 에 글을 보내 (모노 소리, 표본 주파수)를 받습니다. seed 가 다르면 다르게 읽힙니다."""

    def __init__(self):
        try:
            with urllib.request.urlopen(API + '/health', timeout=5) as r:
                self._health = json.load(r)
        except (urllib.error.URLError, OSError, ValueError) as e:
            raise SystemExit(f'VoiceStudio 에 닿지 않습니다({API}: {e}). VoiceStudio 를 켜고 같은 명령을 다시 쳐 주세요.')

    def versions(self):
        """/health 응답 그대로 — 앱·엔진 버전을 voice.json 에 적으려고 씁니다."""
        return self._health

    def say(self, text, *, engine, seed, speed=1.0, instruct=None, ref=None, ref_text=None):
        import soundfile as sf
        body, ctype = _multipart({
            'text': text, 'language': 'ko', 'engine': engine, 'seed': seed, 'speed': speed,
            'instruct': instruct, 'ref_text': ref_text if ref else None,
            'effect_preset': 'raw', 'pronounce': 'false',
        }, {'ref_audio': ref} if ref else {})
        req = urllib.request.Request(API + '/generate', data=body, headers={'Content-Type': ctype}, method='POST')
        try:
            with urllib.request.urlopen(req, timeout=1800) as r:
                data = r.read()
        except urllib.error.HTTPError as e:
            raise RuntimeError(f'{engine} "{text}" — VoiceStudio HTTP {e.code}: '
                               f'{e.read()[:300].decode("utf-8", "replace")}') from None
        wav, sr = sf.read(io.BytesIO(data), dtype='float32', always_2d=True)
        return wav.mean(axis=1), sr
