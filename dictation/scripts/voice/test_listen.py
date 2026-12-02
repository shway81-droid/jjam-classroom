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
        with self.assertRaises(ValueError):
            listen.add_pass(p, '../etc')

    def test_remove_pass(self):
        p = self.d / 'listened.json'
        p.write_text('{"passed":["aaaaaaaaaa","bbbbbbbbbb"]}', encoding='utf-8')
        listen.remove_pass(p, 'aaaaaaaaaa')
        self.assertEqual(json.loads(p.read_text(encoding='utf-8')), {'passed': ['bbbbbbbbbb']})

    def test_set_pick(self):
        p = self.d / 'voice-picks.json'
        p.write_text('{}', encoding='utf-8')
        listen.set_pick(p, 'tensing-w-01:normal', 2)
        listen.set_pick(p, 'liaison-s-01:slow', 0)
        listen.set_pick(p, 'tensing-w-01:normal', 3)
        self.assertEqual(json.loads(p.read_text(encoding='utf-8')),
                         {'liaison-s-01:slow': 0, 'tensing-w-01:normal': 3})

    def test_set_pick_rejects_bad_key(self):
        p = self.d / 'voice-picks.json'
        p.write_text('{}', encoding='utf-8')
        for key, take in [('x', 1), ('a-w-01:fast', 1), ('a-w-01:normal', -1), ('a-w-01:normal', 'two')]:
            with self.assertRaises(ValueError):
                listen.set_pick(p, key, take)

    def test_sound_hash(self):
        self.assertEqual(listen.sound_hash('audio/tensing-w-01-normal-0123456789.mp3'), '0123456789')
        self.assertIsNone(listen.sound_hash('audio/nope.mp3'))


if __name__ == '__main__':
    unittest.main()
