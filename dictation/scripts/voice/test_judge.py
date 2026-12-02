# judge.py 의 점수·음절 수 판정을 모델 없이 확인합니다(받아쓰기 모델은 거르기에만 — 스펙 6.4).
import unittest

import numpy as np

import judge

ITEM = {'id': 'palatal-s-01', 'text': '친구와 같이 놀아요.', 'pron': '친구와 가치 노라요'}
SR = 16000


def _tone(sec):
    t = np.arange(int(SR * sec)) / SR
    return (0.3 * np.sin(2 * np.pi * 220 * t)).astype(np.float32)


class TestScore(unittest.TestCase):
    def test_hangul_only(self):
        self.assertEqual(judge.hangul_only('친구와, 같이 놀아요! 2'), '친구와같이놀아요')

    def test_text_or_pron(self):
        # 표준 발음대로 적어도, 글자대로 적어도 맞음 — 둘 중 높은 점수
        self.assertEqual(judge.score('가치', '같이', '가치'), 1.0)
        self.assertEqual(judge.score('같이', '같이', '가치'), 1.0)

    def test_other_word(self):
        self.assertLess(judge.score('나비', '같이', '가치'), 0.6)


class TestPasses(unittest.TestCase):
    def test_ok(self):
        ok, why = judge.passes('친구와 가치 노라요.', ITEM, _tone(1.0), SR)
        self.assertTrue(ok, why)

    def test_empty(self):
        ok, why = judge.passes('', ITEM, _tone(1.0), SR)
        self.assertFalse(ok)
        self.assertIn('빈', why)

    def test_syllable_count(self):
        # 8음절 문장에 6음절 → ±1 을 넘어 실패
        ok, why = judge.passes('친구와 같이', ITEM, _tone(1.0), SR)
        self.assertFalse(ok)
        self.assertIn('음절', why)
        # ±1 은 받아들인다
        self.assertTrue(judge.passes('친구와 같이 놀아', ITEM, _tone(1.0), SR)[0])

    def test_long_pause(self):
        wav = np.concatenate([_tone(0.5), np.zeros(int(SR * 1.2), np.float32), _tone(0.5)])
        ok, why = judge.passes('친구와 가치 노라요', ITEM, wav, SR)
        self.assertFalse(ok)
        self.assertIn('쉼', why)

    def test_long_pause_allowed_for_slow(self):
        # 천천히는 쉼을 0.7초로 맞추므로 긴 쉼 검사를 쉼 맞추기 '전' 소리에 하거나 끌 수 있어야 한다
        wav = np.concatenate([_tone(0.5), np.zeros(int(SR * 1.2), np.float32), _tone(0.5)])
        self.assertTrue(judge.passes('친구와 가치 노라요', ITEM, wav, SR, check_pause=False)[0])


if __name__ == '__main__':
    unittest.main()
