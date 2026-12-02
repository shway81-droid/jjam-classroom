# VoiceStudio(localhost:3900) API 클라이언트 — 받아쓰기 음성을 미리 만들 때 씁니다. 맥에서 VoiceStudio 를 켜 두어야 합니다.
import io
import json
import urllib.error
import urllib.request
import uuid
from pathlib import Path

API = 'http://localhost:3900'

# ── 받아쓰기 목소리와 읽는 방식 (2026-12-02 견본을 듣고 정함 — 계획 A2 Step 6) ──
# 목소리: 견본 V4 '남자·젊은·보통'(voxcpm2 말로 설계, seed 7)을 refs/teacher.wav 로 두고 본뜹니다.
VOICE = {'engine': 'voxcpm2', 'ref': 'refs/teacher.wav', 'ref_text': 'refs/teacher.txt', 'seed': 7}
# 잘림 대책: 글을 두 번 이어 읽혀 앞의 것만 씁니다(audio.split_twice). 그대로 읽힌 낱말은
# 6개 중 4개(밖·학교·있다·같이)가 끝소리에서 뚝 끊겼고, 두 번 읽힌 쪽은 끝이 자연스럽게 잦아들었습니다.
TWICE = True
# 천천히(문장만): 어절 사이에 ', ' 를 넣어 읽히고, 생긴 쉼을 모두 0.7초로 맞춥니다(audio.set_pauses).
#   - speed 는 쓰지 않습니다 — voxcpm2 는 speed 를 무시합니다(0.8 을 보내도 1.0 과 같은 파일).
#   - 쉼표만으로는 쉼이 0.25~0.39초로 짧고, 쉼을 아예 안 두기도 합니다('닭을 잡아요.').
#     쉼이 어절 수보다 모자란 take 는 만들기 단계에서 걸러야 합니다.
#   - 낱말에는 천천히가 없습니다. 한 낱말에 set_pauses 를 쓰면 '학…교'처럼 낱말 속 틈이 벌어집니다.
SLOW = {'method': 'slow_comma_norm', 'speed': 1.0, 'pause': 0.7}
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
