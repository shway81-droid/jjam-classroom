# build.py 의 해시·읽을 글·파일 놓기를 확인합니다. VoiceStudio·받아쓰기 모델 없이 돕니다.
import shutil
import tempfile
import unittest
from pathlib import Path

import build


class TestHashes(unittest.TestCase):
    def test_text_hash_matches_validate(self):
        # scripts/validate.test.mjs 의 고정값과 같아야 한다(글을 고쳤는지 화면·검증이 이 값으로 안다)
        self.assertEqual(build.text_hash('음악 시간이 즐거워요.', None), 'd9444f974e')
        self.assertNotEqual(build.text_hash('음악 시간이 즐거워요.', '으막'), 'd9444f974e')

    def test_build_hash(self):
        item = {'id': 'liaison-s-03', 'text': '음악 시간이 즐거워요.'}
        s = build.settings()
        h = build.build_hash(item, 'normal', s, 'abc')
        self.assertEqual(len(h), 10)
        self.assertEqual(h, build.build_hash(item, 'normal', dict(s), 'abc'))
        self.assertNotEqual(h, build.build_hash(item, 'slow', s, 'abc'))
        self.assertNotEqual(h, build.build_hash(item, 'normal', {**s, 'speed': 0.8}, 'abc'))
        self.assertNotEqual(h, build.build_hash(item, 'normal', s, 'abd'))  # 본뜰 목소리 파일이 바뀜
        self.assertNotEqual(h, build.build_hash({**item, 'say': '으막 시간이 즐거워요.'}, 'normal', s, 'abc'))
        # 고르는 방법(만드는 횟수·받아쓰기 모델)은 넣지 않는다 — 그것만 바꿔도 370개를 다시 만들게 된다
        old = build.TAKES
        try:
            build.TAKES = 9
            self.assertEqual(h, build.build_hash(item, 'normal', build.settings(), 'abc'))
        finally:
            build.TAKES = old


class TestSayText(unittest.TestCase):
    def test_slow_comma(self):
        item = {'text': '꽃 위에 나비가 앉아요.'}
        self.assertEqual(build.say_text(item, 'normal'), '꽃 위에 나비가 앉아요.')
        self.assertEqual(build.say_text(item, 'slow'), '꽃, 위에, 나비가, 앉아요.')

    def test_existing_comma_kept(self):
        self.assertEqual(build.say_text({'text': '와, 생일 축하해요!'}, 'slow'), '와, 생일, 축하해요!')

    def test_say_wins(self):
        self.assertEqual(build.say_text({'text': '산골', 'say': '산 골'}, 'normal'), '산 골')

    def test_words(self):
        self.assertEqual(build.word_count('꽃 위에 나비가 앉아요.'), 4)
        self.assertEqual(build.word_count('와, 생일 축하해요!'), 3)


class TestPlace(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.d)

    def test_old_file_of_same_variant_only(self):
        (self.d / 'liaison-s-03-normal-1111111111.mp3').write_bytes(b'old')
        (self.d / 'liaison-s-03-slow-2222222222.mp3').write_bytes(b'slow')
        (self.d / 'liaison-s-30-normal-3333333333.mp3').write_bytes(b'other')
        rel = build.place(self.d, 'liaison-s-03', 'normal', b'new sound')
        self.assertRegex(rel, r'^audio/liaison-s-03-normal-[0-9a-f]{10}\.mp3$')
        names = sorted(p.name for p in self.d.iterdir())
        self.assertEqual(len(names), 3)
        self.assertIn('liaison-s-03-slow-2222222222.mp3', names)
        self.assertIn('liaison-s-30-normal-3333333333.mp3', names)
        self.assertNotIn('liaison-s-03-normal-1111111111.mp3', names)
        self.assertEqual((self.d / rel.split('/')[1]).read_bytes(), b'new sound')

    def test_same_sound_same_name(self):
        a = build.place(self.d, 'x-w-01', 'normal', b'abc')
        b = build.place(self.d, 'x-w-01', 'normal', b'abc')
        self.assertEqual(a, b)
        self.assertEqual(len(list(self.d.iterdir())), 1)


class TestSelect(unittest.TestCase):
    def test_pick_overrides(self):
        takes = [{'ok': False}, {'ok': True}, {'ok': True}, {'ok': False}]
        self.assertEqual(build.choose(takes, None), 1)
        self.assertEqual(build.choose(takes, 3), 3)  # 사람이 고른 것이 앞선다
        self.assertIsNone(build.choose([{'ok': False}] * 4, None))
        self.assertIsNone(build.choose(takes, 7))  # 없는 take 를 고르면 무시하지 않고 실패로 알린다


class TestMore(unittest.TestCase):
    """--more: 앞 후보를 지우지 않고 그 뒤 번호(= 다른 seed)로 더 만든다."""

    def setUp(self):
        self.d = Path(tempfile.mkdtemp())
        self.old = build.CAND
        build.CAND = self.d

    def tearDown(self):
        build.CAND = self.old
        shutil.rmtree(self.d)

    def test_keep_appends(self):
        import numpy as np

        class Fake:
            seen = []

            class judge:
                @staticmethod
                def hear(wav, sr):
                    return ''

            def ready(self):
                pass

            def take(self, item, variant, k):
                self.seen.append(k)
                return np.zeros(1600, dtype='float32'), 16000, '시험'

        item = {'id': 'palatal-w-03', 'text': '맏이', 'pron': '마지'}
        first = build.make_candidates(Fake(), item, 'normal', 'h')
        more = build.make_candidates(Fake(), item, 'normal', 'h', keep=first)
        self.assertEqual([t['take'] for t in more], list(range(2 * build.TAKES)))
        self.assertEqual(Fake.seen, list(range(2 * build.TAKES)))  # 두 번째는 다른 seed 번호
        d = self.d / 'palatal-w-03-normal'
        self.assertTrue((d / 'take0.wav').exists() and (d / f'take{2 * build.TAKES - 1}.wav').exists())


if __name__ == '__main__':
    unittest.main()
