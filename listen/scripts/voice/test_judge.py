# judge.py 의 점수·음절 수·긴 쉼 판정을 모델 없이 확인합니다(받아쓰기 모델은 거르기에만).
import unittest

import numpy as np

import judge

SR = 16000
# 15단계 문장 — 한글 45음절, 문장 둘
LONG = {'id': 's15-11', 'stage': 15,
        'text': '우주 정거장에서 끓인 라면의 면발이 둥둥 떠올랐다. 그래서 우주 비행사가 젓가락을 들고 면발을 따라 헤엄쳤다'}
NUM = {'id': 's10-01', 'stage': 10, 'text': '색연필 열두 자루가 필통 안에서 서로 자기가 제일 멋진 색깔이라고 다툰다',
       'num': ['열두'], 'alt': ['색연필 12자루가 필통 안에서 서로 자기가 제일 멋진 색깔이라고 다툰다']}
SHORT = {'id': 's01-01', 'stage': 1, 'text': '양파가 울어요'}


def _tone(sec):
    t = np.arange(int(SR * sec)) / SR
    return (0.3 * np.sin(2 * np.pi * 220 * t)).astype(np.float32)


def _sil(sec):
    return np.zeros(int(SR * sec), np.float32)


class TestScore(unittest.TestCase):
    def test_same(self):
        self.assertEqual(judge.score('오리가 피자를 굽는다', '오리가 피자를 굽는다'), 1.0)

    def test_hangul_only(self):
        self.assertEqual(judge.hangul_only('양파가, 울어요! 2'), '양파가울어요')
        self.assertEqual(judge.score('양파가 울어요.', '양파가 울어요'), 1.0)

    def test_other_words(self):
        self.assertLess(judge.score('나비가 날아요', '양파가 울어요'), 0.6)


class TestSlack(unittest.TestCase):
    def test_slack(self):
        self.assertEqual(len(judge.hangul_only(LONG['text'])), 45)
        self.assertEqual(judge.syllable_slack(6), 1)
        self.assertEqual(judge.syllable_slack(30), 1)
        self.assertEqual(judge.syllable_slack(31), 2)
        self.assertEqual(judge.syllable_slack(45), 2)

    def test_45_syllables(self):
        wav = _tone(3.0)
        # 2음절 빠짐('둥둥' → 없음) → 통과
        two = LONG['text'].replace('둥둥 ', '')
        self.assertTrue(judge.passes(two, LONG, wav, SR)[0])
        # 3음절 빠짐('젓가락을' → '을') → 통과 아님
        three = LONG['text'].replace('젓가락을', '을')
        ok, why = judge.passes(three, LONG, wav, SR)
        self.assertFalse(ok)
        self.assertIn('음절', why)

    def test_short(self):
        wav = _tone(1.0)
        self.assertTrue(judge.passes('양파가 울어', SHORT, wav, SR)[0])     # ±1
        self.assertFalse(judge.passes('양파가 울', SHORT, wav, SR)[0])      # 2음절 차이


class TestPasses(unittest.TestCase):
    def test_empty(self):
        ok, why = judge.passes('', SHORT, _tone(1.0), SR)
        self.assertFalse(ok)
        self.assertIn('빈', why)

    def test_number_written_as_digits(self):
        # 받아쓰기 모델이 '열두 자루'를 '12자루'로 적어도 alt 와 견주어 통과
        heard = '색연필 12자루가 필통 안에서 서로 자기가 제일 멋진 색깔이라고 다툰다.'
        self.assertTrue(judge.passes(heard, NUM, _tone(2.0), SR)[0])

    def test_alt_only_when_digits_heard(self):
        self.assertEqual(judge.answers(NUM, '색연필 열두 자루가'), [NUM['text']])
        self.assertEqual(judge.answers(NUM, '색연필 12자루가'), [NUM['text']] + NUM['alt'])
        # 숫자 낱말을 통째로 빼먹은 소리는 alt 의 한글('색연필자루가…')과 같지만, 숫자가 안 들렸으니 글과만 견준다
        dropped = '색연필 자루가 필통 안에서 서로 자기가 제일 멋진 색깔이라고 다툰다'
        self.assertEqual(max(judge.score(dropped, f) for f in judge.answers(NUM, dropped)),
                         judge.score(dropped, NUM['text']))
        self.assertLess(judge.score(dropped, NUM['text']), 1.0)

    def test_say_counts(self):
        item = {**SHORT, 'say': '양파가 우러요'}
        self.assertTrue(judge.passes('양파가 우러요', item, _tone(1.0), SR)[0])

    def test_sentence_breaks(self):
        self.assertEqual(judge.sentence_breaks(SHORT['text']), 0)
        self.assertEqual(judge.sentence_breaks('양파가 울어요.'), 0)
        self.assertEqual(judge.sentence_breaks(LONG['text']), 1)
        self.assertEqual(judge.sentence_breaks('하나다. 둘이다? 셋이다!'), 2)

    def test_long_pause_one_sentence(self):
        wav = np.concatenate([_tone(0.5), _sil(1.0), _tone(0.5)])
        ok, why = judge.passes(SHORT['text'], SHORT, wav, SR)
        self.assertFalse(ok)
        self.assertIn('쉼', why)

    def test_pause_at_full_stop_allowed(self):
        # 두 문장짜리는 마침표 자리 쉼 1.0초를 긴 멈춤으로 보지 않는다
        wav = np.concatenate([_tone(1.5), _sil(1.0), _tone(1.5)])
        self.assertTrue(judge.passes(LONG['text'], LONG, wav, SR)[0])
        # 그래도 문장 안에 0.9초 쉼이 또 있으면 떨어진다
        wav2 = np.concatenate([_tone(1.0), _sil(0.9), _tone(0.5), _sil(1.0), _tone(1.5)])
        self.assertFalse(judge.passes(LONG['text'], LONG, wav2, SR)[0])

    def test_check_pause_off(self):
        wav = np.concatenate([_tone(0.5), _sil(1.5), _tone(0.5)])
        self.assertTrue(judge.passes(SHORT['text'], SHORT, wav, SR, check_pause=False)[0])


if __name__ == '__main__':
    unittest.main()
