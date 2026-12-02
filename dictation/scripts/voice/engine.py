# VoiceStudio(localhost:3900) API 클라이언트 — 받아쓰기 음성을 미리 만들 때 씁니다. 맥에서 VoiceStudio 를 켜 두어야 합니다.
# 목소리 상수(VOICE, TWICE, SLOW, CREDIT)는 사용자가 목소리를 고른 뒤 다음 작업에서 더합니다.
import io
import json
import urllib.error
import urllib.request
import uuid
from pathlib import Path

API = 'http://localhost:3900'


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
            raise SystemExit(f'VoiceStudio 를 켜 주세요({API} 에 닿지 않습니다). 앱을 켠 뒤 다시 실행하세요: {e}')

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

    def unload(self, engine):
        """엔진을 바꾸기 전에 메모리에서 내립니다(두 엔진을 함께 올리면 메모리가 빠듯합니다)."""
        req = urllib.request.Request(f'{API}/model/unload/sidecar:{engine}', method='POST')
        try:
            urllib.request.urlopen(req, timeout=60).read()
        except (urllib.error.URLError, OSError):
            pass
