# 받아쓰기 모델로 소리 후보를 거릅니다 — '고르기'가 아니라 '떨어뜨리기'에만 씁니다.
# 받아쓰기(dictation/scripts/voice/judge.py)를 복사해 고쳤습니다. 기억력 문장에는 표준 발음(pron)이 없어
# 글(text)과 비교합니다. 다만 받아쓰기 모델은 '열두 자루'를 '12자루'로 적기도 해서, 들은 것에 숫자가 있을 때만
# 숫자로 쓴 표기(alt)도 맞는 답으로 인정합니다(한글만 견주므로 숫자는 빠집니다). 엔진에 보낸 글(say)도 인정합니다.
# 빈 결과·음절 수가 크게 다른 것·전혀 다른 말·긴 멈춤만 떨어뜨리고, 바르게 읽었는지는 사람이 듣기 점검(listen.py)에서 판단합니다.
import re
from difflib import SequenceMatcher

import audio

MODEL = 'deepdml/faster-whisper-large-v3-turbo-ct2'
MIN_SCORE = 0.6
PAUSE_LIMIT = 0.8   # 문장 안의 쉼 한계(초)
BREAK_LIMIT = 1.2   # 두 문장짜리 글의 문장 사이(마침표 뒤) 쉼 한계(초)

_BREAK = re.compile(r'[.?!]+\s+(?=\S)')


def hangul_only(s):
    """한글 음절만 남깁니다(띄어쓰기·문장 부호·숫자를 뺌)."""
    return ''.join(c for c in s if '가' <= c <= '힣')


def syllable_slack(n):
    """음절 수 여유 — 1~30음절은 ±1, 31~45음절은 ±2.

    계획서의 'max(1, 음절 수 // 15)' 와 '45음절에서 3음절 차이는 통과 아님' 이 서로 어긋나(45 // 15 = 3),
    시험(45음절 ±2 통과·±3 떨어짐)을 지키도록 (n - 1) // 15 로 잡았습니다."""
    return max(1, (n - 1) // 15)


def answers(item, heard=''):
    """맞는 답으로 인정할 글 — 글, 엔진에 보낸 글(say), 그리고 들은 것에 숫자가 있으면 숫자로 쓴 표기(alt).
    (숫자가 없는데 alt 와 견주면, 숫자 낱말을 통째로 빼먹은 소리가 alt 의 한글과 맞아 통과해 버립니다.)"""
    out = [item['text']]
    if any(c.isdigit() for c in heard):
        out += list(item.get('alt') or [])
    if item.get('say'):
        out.append(item['say'])
    return out


def sentence_breaks(text):
    """글 속 문장 사이 자리 수 — '…났다. 알고 보니…' 면 1. 끝의 문장부호는 세지 않습니다."""
    return len(_BREAK.findall(text.strip()))


def score(heard, text):
    """받아 적은 것이 글과 얼마나 같은지(0~1). 한글 음절만 견줍니다."""
    return SequenceMatcher(None, hangul_only(heard), hangul_only(text)).ratio()


def passes(heard, item, wav, sr, check_pause=True):
    """(통과 여부, 까닭). 까닭은 떨어질 때만 채웁니다."""
    h = hangul_only(heard)
    if not h:
        return False, '받아쓰기가 빈 결과'
    forms = answers(item, heard)
    n = len(hangul_only(item['text']))
    diff = min(abs(len(h) - len(hangul_only(f))) for f in forms)
    if diff > syllable_slack(n):
        return False, f'음절 수 다름(들림 {len(h)}자, 글 {n}자: "{heard.strip()}")'
    s = max(score(heard, f) for f in forms)
    if s < MIN_SCORE:
        return False, f'다른 말로 들림(점수 {s:.2f}: "{heard.strip()}")'
    if check_pause and audio.long_pause(wav, sr, PAUSE_LIMIT, sentence_breaks(item['text']), BREAK_LIMIT):
        return False, f'말 중간에 긴 쉼({PAUSE_LIMIT}초 초과, 문장 사이는 {BREAK_LIMIT}초 초과)'
    return True, ''


class Judge:
    """faster-whisper 로 소리를 받아 적습니다. 처음 만들 때 모델을 올리느라 몇 초 걸립니다."""

    def __init__(self, model=MODEL):
        from faster_whisper import WhisperModel
        self.model = WhisperModel(model, device='cpu', compute_type='int8')

    def hear(self, wav, sr):
        import numpy as np
        n = int(len(wav) * 16000 / sr)
        x = np.interp(np.linspace(0, len(wav) - 1, n), np.arange(len(wav)), wav).astype(np.float32)
        segs, _ = self.model.transcribe(x, language='ko', beam_size=5)
        return ''.join(s.text for s in segs).strip()
