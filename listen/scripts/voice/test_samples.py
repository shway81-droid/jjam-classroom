# samples.py 의 견본 고르기·시간 어림·표 만들기 시험입니다. VoiceStudio 는 필요 없습니다.
import contextlib
import io
import json
import unittest

import build
import samples


def row(**kw):
    base = {'name': 's01-01-twice', 'id': 's01-01', 'stage': 1, 'text': '양파가 울어요', 'twice': True,
            'file': 's01-01-twice.mp3', 'error': None, 'seconds': 12.0, 'ok': True, 'why': '', 'heard': '양파가 울어요.',
            'longest_pause': 0.2}
    return {**base, **kw}


class Pick(unittest.TestCase):
    def test_단계마다_첫_문장(self):
        data = json.loads(build.SENTENCES_JSON.read_text(encoding='utf-8'))['sentences']
        got = samples.pick_samples(data)
        self.assertEqual([s['stage'] for s in got], [1, 5, 10, 13, 15])
        self.assertEqual([s['id'] for s in got], ['s01-01', 's05-01', 's10-01', 's13-01', 's15-01'])

    def test_숨긴_문장은_건너뜀(self):
        data = [{'id': 's01-01', 'stage': 1, 'text': 'a', 'hidden': True}, {'id': 's01-02', 'stage': 1, 'text': 'b'}]
        self.assertEqual([s['id'] for s in samples.pick_samples(data, (1, 2))], ['s01-02'])


class Rate(unittest.TestCase):
    def test_js_와_같은_빠르기(self):
        self.assertEqual(samples.stage_rate(1), 1.0)
        self.assertEqual(samples.stage_rate(8), 1.08)  # js/stages.js rate(8) 과 같음(파이썬 round 로는 1.07)
        self.assertEqual(samples.stage_rate(15), 1.15)
        # node 로 낸 js/stages.js 의 rate(1..15)
        js = [1, 1.01, 1.02, 1.03, 1.04, 1.05, 1.06, 1.08, 1.09, 1.1, 1.11, 1.12, 1.13, 1.14, 1.15]
        self.assertEqual([samples.stage_rate(s) for s in range(1, 16)], js)

    def test_시간_어림(self):
        self.assertAlmostEqual(samples.estimate_hours(12.0, 4), 4.0)


class WarmUp(unittest.TestCase):
    def test_데우기는_한_번_만들고_듣는다(self):
        seen = []

        class M:
            class judge:
                @staticmethod
                def hear(wav, sr):
                    seen.append('hear')

            def take(self, item, k, twice=None):
                seen.append(('take', item['id'], k, twice))
                return [0.0], 16000, ''

        with contextlib.redirect_stdout(io.StringIO()) as out:
            samples.warm_up(M(), {'id': 's01-01'})
        self.assertEqual(seen, [('take', 's01-01', 0, False), 'hear'])
        self.assertIn('시간에 넣지 않', out.getvalue())

    def test_데우기_실패는_멈추지_않는다(self):
        class M:
            def take(self, item, k, twice=None):
                raise RuntimeError('꺼짐')

        with contextlib.redirect_stdout(io.StringIO()) as out:
            samples.warm_up(M(), {'id': 's01-01'})
        self.assertIn('데우기 실패', out.getvalue())


class Html(unittest.TestCase):
    def test_성공_행은_오디오와_빠르기_단추(self):
        h = samples.render_index([row(stage=15)], 4)
        self.assertIn('<audio controls', h)
        self.assertIn('src="s01-01-twice.mp3"', h)
        self.assertIn('data-rate="1.15"', h)
        self.assertIn('preservesPitch', h)
        self.assertIn('양파가 울어요', h)

    def test_실패_행은_까닭을_적는다(self):
        h = samples.render_index([row(file=None, error='두 번 읽기를 나누지 못함', ok=None)], 4)
        self.assertIn('실패: 두 번 읽기를 나누지 못함', h)
        self.assertNotIn('<audio', h)

    def test_글자는_이스케이프(self):
        h = samples.render_index([row(text='<b>', file=None, error='<x>')], 4)
        self.assertNotIn('<b>', h)
        self.assertIn('&lt;b&gt;', h)

    def test_평균_시간과_어림(self):
        h = samples.render_index([row(seconds=10.0), row(seconds=14.0), row(twice=False, seconds=6.0)], 4)
        self.assertIn('두 번 읽기 켬: 후보 하나 평균 12.0초', h)
        self.assertIn('≈ 4.0시간', h)
        self.assertIn('두 번 읽기 끔: 후보 하나 평균 6.0초', h)
        self.assertIn('데우기', h)


if __name__ == '__main__':
    unittest.main()
