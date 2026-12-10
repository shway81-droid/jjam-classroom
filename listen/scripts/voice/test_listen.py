# listen.py 가 손으로 고치는 두 파일(listened.json·voice-picks.json)을 바르게 고치는지 봅니다. 서버는 띄우지 않습니다.
import json
import shutil
import tempfile
import unittest
from pathlib import Path

import listen


class TestFiles(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.d)

    def test_port(self):
        self.assertEqual(listen.PORT, 8797)

    def test_add_pass_no_duplicates(self):
        p = self.d / 'listened.json'
        p.write_text('{"passed":["aaaaaaaaaa"]}', encoding='utf-8')
        listen.add_pass(p, 'bbbbbbbbbb')
        listen.add_pass(p, 'bbbbbbbbbb')
        listen.add_pass(p, 'aaaaaaaaaa')
        self.assertEqual(json.loads(p.read_text(encoding='utf-8')), {'passed': ['aaaaaaaaaa', 'bbbbbbbbbb']})

    def test_add_pass_rejects_bad_hash(self):
        p = self.d / 'listened.json'
        p.write_text('{"passed":[]}', encoding='utf-8')
        for bad in ['../etc', 'aaaaaaaaaa\n', 'AAAAAAAAAA', 'aaaaaaaaa']:
            with self.assertRaises(ValueError):
                listen.add_pass(p, bad)

    def test_remove_pass(self):
        p = self.d / 'listened.json'
        p.write_text('{"passed":["aaaaaaaaaa","bbbbbbbbbb"]}', encoding='utf-8')
        listen.remove_pass(p, 'aaaaaaaaaa')
        self.assertEqual(json.loads(p.read_text(encoding='utf-8')), {'passed': ['bbbbbbbbbb']})

    def test_set_pick(self):
        p = self.d / 'voice-picks.json'
        p.write_text('{}', encoding='utf-8')
        listen.set_pick(p, 's13-02', 2)
        listen.set_pick(p, 's01-01', 0)
        listen.set_pick(p, 's13-02', 3)
        self.assertEqual(json.loads(p.read_text(encoding='utf-8')), {'s01-01': 0, 's13-02': 3})

    def test_set_pick_rejects_bad_key(self):
        p = self.d / 'voice-picks.json'
        p.write_text('{}', encoding='utf-8')
        for key, take in [('x', 1), ('s1-01', 1), ('s01-01:normal', 1), ('../s01-01', 1), ('s01-01\n', 1),
                          ('s01-01', -1), ('s01-01', 'two'), ('s01-01', True)]:
            with self.assertRaises(ValueError):
                listen.set_pick(p, key, take)

    def test_sound_hash(self):
        self.assertEqual(listen.sound_hash('audio/s01-01-0123456789.mp3'), '0123456789')
        self.assertIsNone(listen.sound_hash('audio/nope.mp3'))


class TestState(unittest.TestCase):
    def test_state_reads_sentences(self):
        st = listen.state()
        self.assertGreaterEqual(len(st['sentences']), 300)
        self.assertIn('clips', st)
        self.assertIn('passed', st)
        # 화면의 '후보 더 만들기' 명령이 어느 폴더에서나 돌게 절대 경로를 준다
        self.assertTrue(Path(st['root']).is_absolute())
        self.assertTrue((Path(st['root']) / 'scripts' / 'voice' / 'build.py').exists())


if __name__ == '__main__':
    unittest.main()
