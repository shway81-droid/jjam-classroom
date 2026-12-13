# 기억력 문장 소리 후처리 — 소리 앞뒤 다듬기, 쉼 찾기, 두 번 읽기 나누기, 크기 맞추기, mp3 변환입니다.
# 받아쓰기(dictation/scripts/voice/audio.py)를 복사해 고쳤습니다: 천천히(set_pauses)는 빼고,
# 두 문장짜리 글을 위해 long_pause 에 문장 사이 쉼(breaks)을, split_twice 에 '가운데에 가까운 쉼'을 더했습니다.
# 모두 모노 float32 배열과 표본 주파수(sr)를 받습니다. numpy·soundfile 만 있으면 돌고 VoiceStudio 는 필요 없습니다.
import shutil
import subprocess
import tempfile
from pathlib import Path

import numpy as np

WIN = 0.02  # 20ms 창


def _frames(wav, sr, rel_db):
    """창마다 소리가 있는지(True/False)와 창 길이(표본)를 돌려줍니다."""
    n = max(1, int(sr * WIN))
    count = len(wav) // n
    if count == 0:
        return np.zeros(0, dtype=bool), n
    rms = np.sqrt((wav[:count * n].reshape(count, n).astype(np.float64) ** 2).mean(axis=1))
    peak = rms.max()
    if peak <= 0:
        return np.zeros(count, dtype=bool), n
    return rms > peak * 10 ** (rel_db / 20), n


def speech_bounds(wav, sr, rel_db=-35.0):
    """최대 크기 대비 rel_db 를 넘는 첫·끝 표본입니다. 말소리가 없으면 (0, 0)."""
    active, n = _frames(wav, sr, rel_db)
    idx = np.flatnonzero(active)
    if len(idx) == 0:
        return 0, 0
    return int(idx[0] * n), int((idx[-1] + 1) * n)


def trim_pad(wav, sr, front=0.25, back=0.35):
    """말소리 앞뒤 군더더기를 자르고 정해진 길이의 무음을 붙입니다."""
    s, e = speech_bounds(wav, sr)
    return np.concatenate([np.zeros(int(sr * front), dtype=np.float32), wav[s:e].astype(np.float32),
                           np.zeros(int(sr * back), dtype=np.float32)])


def pauses(wav, sr, rel_db=-35.0, min_len=0.12):
    """말소리 안쪽의 쉼을 [(시작초, 끝초)] 로 돌려줍니다."""
    active, n = _frames(wav, sr, rel_db)
    idx = np.flatnonzero(active)
    if len(idx) == 0:
        return []
    out = []
    first, last = int(idx[0]), int(idx[-1])
    i = first
    while i <= last:
        if active[i]:
            i += 1
            continue
        j = i
        while not active[j]:
            j += 1
        if (j - i) * n / sr >= min_len:
            out.append((i * n / sr, j * n / sr))
        i = j
    return out


def long_pause(wav, sr, limit=0.8, breaks=0, break_limit=1.2):
    """말소리 안쪽에 너무 긴 쉼이 있나.

    breaks 는 글 속 문장 사이(마침표 뒤) 자리 수입니다. 가장 긴 쉼 breaks 개는 문장 사이 쉼으로 보고
    break_limit 초까지 봐주고, 나머지 쉼은 모두 limit 초를 넘으면 안 됩니다.
    (문장 사이 쉼이 소리의 어디쯤인지 짐작하지 않습니다 — 길이 순서만 봅니다.)"""
    lens = sorted((b - a for a, b in pauses(wav, sr)), reverse=True)
    allowed, rest = lens[:breaks], lens[breaks:]
    return any(x > break_limit for x in allowed) or any(x > limit for x in rest)


def split_twice(wav, sr):
    """두 번 읽힌 소리에서 첫 번째만 돌려줍니다. 나눌 수 없으면 None.

    말소리 길이의 30~70% 구간 안의 쉼 가운데, 가장 긴 쉼의 0.6배 이상인 것 중 한가운데에 가장 가까운 쉼으로 자릅니다
    (두 문장짜리 글은 '가. 나. 가. 나.' 로 읽혀 문장 사이 쉼도 길기 때문 — 가장 긴 쉼만 고르면 첫 문장 뒤에서 자를 수 있습니다).
    두 쪽 길이의 비가 0.6~1.6 이 아니면 포기합니다."""
    s, e = speech_bounds(wav, sr)
    if e <= s:
        return None
    total = (e - s) / sr
    start_sec = s / sr
    cand = [(a, b) for a, b in pauses(wav, sr)
            if 0.3 * total <= (a + b) / 2 - start_sec <= 0.7 * total]
    if not cand:
        return None
    longest = max(b - a for a, b in cand)
    mid = start_sec + total / 2
    a, b = min((p for p in cand if p[1] - p[0] >= 0.6 * longest), key=lambda p: abs((p[0] + p[1]) / 2 - mid))
    first, second = a - start_sec, e / sr - b
    if second <= 0 or not 0.6 <= first / second <= 1.6:
        return None
    return wav[s:int(a * sr)].astype(np.float32)


def loudness(wav, target_dbfs=-20.0):
    """말소리 구간 RMS 를 target_dbfs 로 맞추고, 최대값이 0.98 을 넘으면 전체를 줄여 묶습니다."""
    peak = float(np.abs(wav).max()) if len(wav) else 0.0
    loud = np.flatnonzero(np.abs(wav) > peak * 10 ** (-35.0 / 20)) if peak > 0 else []
    seg = wav[loud[0]:loud[-1] + 1] if len(loud) else wav  # 표본 단위로 말소리 구간을 잡습니다
    rms = float(np.sqrt(np.mean(seg.astype(np.float64) ** 2)))
    if rms <= 0:
        return wav.astype(np.float32)
    out = wav.astype(np.float64) * (10 ** (target_dbfs / 20) / rms)
    peak = float(np.abs(out).max())
    if peak > 0.98:
        out *= 0.98 / peak
    return out.astype(np.float32)


def _ffmpeg():
    exe = shutil.which('ffmpeg')
    if exe:
        return exe
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def to_mp3(wav, sr, path, bitrate='64k'):
    """모노 mp3 로 저장합니다. 임시 wav 를 거쳐 ffmpeg 로 바꿉니다."""
    import soundfile as sf
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d) / 'in.wav'
        sf.write(str(tmp), wav, sr, subtype='PCM_16')
        subprocess.run([_ffmpeg(), '-y', '-loglevel', 'error', '-i', str(tmp), '-ac', '1',
                        '-codec:a', 'libmp3lame', '-b:a', bitrate, str(path)], check=True)
