# audio.py 의 소리 손질 함수를 합성 신호로 확인합니다. VoiceStudio 없이 돕니다.
import shutil
import tempfile
import unittest
from pathlib import Path

import numpy as np

import audio

SR = 24000


def _has_imageio():
    try:
        import imageio_ffmpeg  # noqa: F401
        import soundfile  # noqa: F401
        return True
    except ImportError:
        return False


def tone(sec):
    t = np.arange(int(SR * sec)) / SR
    return (0.5 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)


def sil(sec):
    return np.zeros(int(SR * sec), dtype=np.float32)


def signal(gap=0.9):
    return np.concatenate([sil(0.3), tone(0.5), sil(gap), tone(0.5), sil(0.3)])


class AudioTest(unittest.TestCase):
    def test_trim_pad_lengths(self):
        out = audio.trim_pad(signal(), SR)
        self.assertAlmostEqual(len(out) / SR, 0.5 + 0.9 + 0.5 + 0.25 + 0.35, delta=0.03)

    def test_long_pause(self):
        self.assertTrue(audio.long_pause(signal(0.9), SR, limit=0.8))
        self.assertFalse(audio.long_pause(signal(0.5), SR, limit=0.8))

    def test_long_pause_sentence_break(self):
        # 두 문장짜리: 문장 사이 1.0초 쉼은 봐주고(1.2초까지), 문장 안 0.9초 쉼은 여전히 떨어뜨린다
        two = np.concatenate([tone(0.5), sil(1.0), tone(0.5), sil(0.3), tone(0.5)])
        self.assertTrue(audio.long_pause(two, SR, limit=0.8))
        self.assertFalse(audio.long_pause(two, SR, limit=0.8, breaks=1, break_limit=1.2))
        too_long = np.concatenate([tone(0.5), sil(1.4), tone(0.5)])
        self.assertTrue(audio.long_pause(too_long, SR, limit=0.8, breaks=1, break_limit=1.2))
        both = np.concatenate([tone(0.5), sil(1.0), tone(0.5), sil(0.9), tone(0.5)])
        self.assertTrue(audio.long_pause(both, SR, limit=0.8, breaks=1, break_limit=1.2))

    def test_split_twice(self):
        two = np.concatenate([sil(0.2), tone(0.5), sil(0.4), tone(0.5), sil(0.2)])
        first = audio.split_twice(two, SR)
        self.assertIsNotNone(first)
        self.assertAlmostEqual(len(first) / SR, 0.5, delta=0.03)

    def test_split_twice_two_sentences(self):
        # '가. 나. 가. 나.' — 첫 문장 뒤 쉼(0.55초)이 창 안(32%)에 있고 가운데 쉼(0.5초)보다 길어도 가운데에서 자른다
        a, b = tone(1.0), tone(0.2)
        wav = np.concatenate([sil(0.2), a, sil(0.55), b, sil(0.5), a, sil(0.55), b, sil(0.2)])
        first = audio.split_twice(wav, SR)
        self.assertIsNotNone(first)
        self.assertAlmostEqual(len(first) / SR, 1.0 + 0.55 + 0.2, delta=0.05)

    def test_split_twice_rejects_uneven_halves(self):
        # 쉼 가운데가 말소리의 60% 자리(창 안)이지만 두 쪽 길이 비가 1.75 라 거절합니다.
        uneven = np.concatenate([sil(0.2), tone(0.7), sil(0.4), tone(0.4), sil(0.2)])
        self.assertIsNone(audio.split_twice(uneven, SR))

    def test_split_twice_rejects_pause_outside_window(self):
        # 쉼 가운데가 말소리의 25% 자리라 30~70% 창 밖입니다.
        early = np.concatenate([sil(0.2), tone(0.2), sil(0.4), tone(1.0), sil(0.2)])
        self.assertIsNone(audio.split_twice(early, SR))

    @unittest.skipUnless(shutil.which('ffmpeg') or _has_imageio(), 'ffmpeg 없음')
    def test_to_mp3(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'a.mp3'
            audio.to_mp3(tone(0.5), SR, p)
            self.assertTrue(p.exists() and p.stat().st_size > 0)

    def test_loudness(self):
        out = audio.loudness(signal() * 0.1, target_dbfs=-20.0)
        self.assertLessEqual(float(np.abs(out).max()), 0.98 + 1e-6)
        s, e = audio.speech_bounds(out, SR)
        rms = float(np.sqrt(np.mean(out[s:e] ** 2)))
        self.assertLess(abs(20 * np.log10(rms) + 20.0), 4.0)


if __name__ == '__main__':
    unittest.main()
