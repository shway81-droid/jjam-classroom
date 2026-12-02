# audio.py 의 소리 손질 함수를 합성 신호로 확인합니다. VoiceStudio 없이 돕니다.
import unittest

import numpy as np

import audio

SR = 24000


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

    def test_split_twice(self):
        two = np.concatenate([sil(0.2), tone(0.5), sil(0.4), tone(0.5), sil(0.2)])
        first = audio.split_twice(two, SR)
        self.assertIsNotNone(first)
        self.assertAlmostEqual(len(first) / SR, 0.5, delta=0.03)
        uneven = np.concatenate([sil(0.2), tone(0.2), sil(0.4), tone(1.0), sil(0.2)])
        self.assertIsNone(audio.split_twice(uneven, SR))

    def test_set_pauses(self):
        sig = signal(0.9)
        out = audio.set_pauses(sig, SR, length=0.7)
        self.assertAlmostEqual((len(sig) - len(out)) / SR, 0.2, delta=0.03)
        loud = lambda w: int((np.abs(w) > 0.01).sum())
        self.assertEqual(loud(out), loud(sig))

    def test_loudness(self):
        out = audio.loudness(signal() * 0.1, target_dbfs=-20.0)
        self.assertLessEqual(float(np.abs(out).max()), 0.98 + 1e-6)
        s, e = audio.speech_bounds(out, SR)
        rms = float(np.sqrt(np.mean(out[s:e] ** 2)))
        self.assertLess(abs(20 * np.log10(rms) + 20.0), 4.0)


if __name__ == '__main__':
    unittest.main()
