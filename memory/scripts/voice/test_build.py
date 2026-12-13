# build.py 의 해시·고르기·읽을 글·파일 놓기를 확인합니다. VoiceStudio·받아쓰기 모델 없이 돕니다.
import contextlib
import io
import json
import shutil
import tempfile
import unittest
from pathlib import Path

import build


class TestHashes(unittest.TestCase):
    def test_text_hash_matches_validate(self):
        # scripts/validate-data.mjs 의 textHash 로 2026-12-10 에 낸 값 — 글을 고쳤는지 화면·검증이 이 값으로 안다
        self.assertEqual(build.text_hash('양파가 울어요', None), 'e1a05c571f')
        self.assertEqual(build.text_hash('양파가 울어요', '양파가 우러요'), 'a026fa3f98')
        self.assertEqual(build.text_hash('우리 반 화분에 콩을 심었는데 팥이 났다. 알고 보니 장난꾸러기 짝꿍이 '
                                         '몰래 바꿔 심어 둔 것이었다', None), '9f8f015aa8')

    def test_build_hash(self):
        item = {'id': 's01-01', 'stage': 1, 'text': '양파가 울어요'}
        s = build.settings()
        h = build.build_hash(item, s, 'abc')
        self.assertEqual(len(h), 10)
        self.assertEqual(h, build.build_hash(item, dict(s), 'abc'))
        self.assertNotEqual(h, build.build_hash(item, {**s, 'twice': not s['twice']}, 'abc'))
        self.assertNotEqual(h, build.build_hash(item, s, 'abd'))  # 본뜰 목소리 파일이 바뀜
        self.assertNotEqual(h, build.build_hash({**item, 'say': '양파가 우러요'}, s, 'abc'))
        # 고르는 방법(만드는 횟수)은 넣지 않는다 — 그것만 바꿔도 300개를 다시 만들게 된다
        old = build.TAKES
        try:
            build.TAKES = 9
            self.assertEqual(h, build.build_hash(item, build.settings(), 'abc'))
        finally:
            build.TAKES = old


class TestText(unittest.TestCase):
    def test_say_wins(self):
        self.assertEqual(build.say_text({'text': '양파가 울어요'}), '양파가 울어요')
        self.assertEqual(build.say_text({'text': '양파가 울어요', 'say': '양파가 우러요'}), '양파가 우러요')

    def test_twice_text(self):
        self.assertEqual(build.twice_text('양파가 울어요'), '양파가 울어요. 양파가 울어요.')
        self.assertEqual(build.twice_text('어디 가요?'), '어디 가요? 어디 가요?')
        self.assertEqual(build.twice_text('콩을 심었다. 팥이 났다'), '콩을 심었다. 팥이 났다. 콩을 심었다. 팥이 났다.')


class TestSelect(unittest.TestCase):
    S = [{'id': 's01-01', 'stage': 1, 'text': 'a'}, {'id': 's03-01', 'stage': 3, 'text': 'b'},
         {'id': 's03-02', 'stage': 3, 'text': 'c', 'hidden': True}, {'id': 's03-03', 'stage': 3, 'text': 'd'},
         {'id': 's04-01', 'stage': 4, 'text': 'e'}]

    def test_stage(self):
        self.assertEqual([i['id'] for i in build.select(self.S, stage=3)], ['s03-01', 's03-03'])

    def test_stage_arg(self):
        self.assertEqual(build.parse_args(['--stage', '3']).stage, 3)
        with self.assertRaises(SystemExit), contextlib.redirect_stderr(io.StringIO()):
            build.parse_args(['--stage', '16'])

    def test_only(self):
        self.assertEqual([i['id'] for i in build.select(self.S, only=['s04-01', 's01-01'])], ['s01-01', 's04-01'])
        with self.assertRaises(SystemExit):
            build.select(self.S, only=['s09-09'])

    def test_all_without_hidden(self):
        self.assertEqual(len(build.select(self.S)), 4)

    def test_real_data_stage(self):
        data = json.loads(build.SENTENCES_JSON.read_text(encoding='utf-8'))['sentences']
        got = build.select(data, stage=3)
        self.assertTrue(got)
        self.assertTrue(all(i['stage'] == 3 for i in got))


class TestPlace(unittest.TestCase):
    def setUp(self):
        self.d = Path(tempfile.mkdtemp())

    def tearDown(self):
        shutil.rmtree(self.d)

    def test_old_file_of_same_id_only(self):
        (self.d / 's03-01-1111111111.mp3').write_bytes(b'old')
        (self.d / 's03-10-2222222222.mp3').write_bytes(b'other')
        (self.d / 's13-01-3333333333.mp3').write_bytes(b'other stage')
        (self.d / 's03-01-notahash.mp3').write_bytes(b'not ours')
        rel = build.place(self.d, 's03-01', b'new sound')
        self.assertRegex(rel, r'^audio/s03-01-[0-9a-f]{10}\.mp3$')
        names = sorted(p.name for p in self.d.iterdir())
        self.assertEqual(len(names), 4)
        self.assertIn('s03-10-2222222222.mp3', names)
        self.assertIn('s13-01-3333333333.mp3', names)
        self.assertIn('s03-01-notahash.mp3', names)
        self.assertNotIn('s03-01-1111111111.mp3', names)
        self.assertEqual((self.d / rel.split('/')[1]).read_bytes(), b'new sound')

    def test_same_sound_same_name(self):
        a = build.place(self.d, 's01-01', b'abc')
        b = build.place(self.d, 's01-01', b'abc')
        self.assertEqual(a, b)
        self.assertEqual(len(list(self.d.iterdir())), 1)


class TestChoose(unittest.TestCase):
    def test_pick_overrides(self):
        takes = [{'ok': False}, {'ok': True}, {'ok': True}, {'ok': False}]
        self.assertEqual(build.choose(takes, None), 1)
        self.assertEqual(build.choose(takes, 3), 3)  # 사람이 고른 것이 앞선다
        self.assertIsNone(build.choose([{'ok': False}] * 4, None))
        self.assertIsNone(build.choose(takes, 7))  # 없는 take 를 고르면 무시하지 않고 실패로 알린다
        self.assertIsNone(build.choose([{'ok': False, 'wav': False}], 0))  # 소리가 없는 후보


class FakeMaker:
    def __init__(self):
        self.seen = []

    class judge:
        @staticmethod
        def hear(wav, sr):
            return ''

    def ready(self):
        pass

    def take(self, item, k, twice=None):
        import numpy as np
        self.seen.append(k)
        return np.zeros(1600, dtype='float32'), 16000, '시험'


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
        item = {'id': 's01-01', 'stage': 1, 'text': '양파가 울어요'}
        m = FakeMaker()
        first = build.make_candidates(m, item, 'h')
        more = build.make_candidates(m, item, 'h', keep=first)
        self.assertEqual([t['take'] for t in more], list(range(2 * build.TAKES)))
        self.assertEqual(m.seen, list(range(2 * build.TAKES)))  # 두 번째는 다른 seed 번호
        d = self.d / 's01-01'
        self.assertTrue((d / 'take0.wav').exists() and (d / f'take{2 * build.TAKES - 1}.wav').exists())
        saved = json.loads((d / 'takes.json').read_text(encoding='utf-8'))
        self.assertEqual(saved['build_hash'], 'h')
        self.assertEqual(len(saved['takes']), 2 * build.TAKES)

    def test_redo_clears(self):
        item = {'id': 's01-02', 'stage': 1, 'text': '소가 스키 탄다'}
        m = FakeMaker()
        build.make_candidates(m, item, 'h', keep=None)
        build.make_candidates(m, item, 'h', keep=[])
        again = build.make_candidates(m, item, 'h')
        self.assertEqual([t['take'] for t in again], list(range(build.TAKES)))


class TestSeed(unittest.TestCase):
    def test_seed_step(self):
        # 후보 k 는 seed + k × 101 — --redo 는 같은 소리, --more 는 다른 소리
        self.assertEqual(build.SEED_STEP, 101)


def _can_mp3():
    import importlib.util
    try:
        import audio
        audio._ffmpeg()
        return importlib.util.find_spec('soundfile') is not None
    except Exception:  # noqa: BLE001
        return False


class ToneMaker:
    """VoiceStudio·받아쓰기 모델 대신 — 후보마다 길이가 다른 삐 소리를 내고, 들은 것은 글 그대로라고 한다."""
    calls = 0

    def __init__(self):
        self.studio = None
        self.judge = self

    def ready(self):
        pass

    def hear(self, wav, sr):
        return ToneMaker.text

    def take(self, item, k, twice=None):
        import numpy as np
        ToneMaker.calls += 1
        ToneMaker.text = item['text']
        sr = 24000
        t = np.arange(int(sr * (0.5 + 0.1 * k))) / sr
        return (0.4 * np.sin(2 * np.pi * 330 * t)).astype('float32'), sr, ''


@unittest.skipUnless(_can_mp3(), 'soundfile·ffmpeg 없음')
class TestMainFlow(unittest.TestCase):
    """main() 을 가짜 엔진으로 끝까지 — voice.json 꼴, 건너뛰기, 사람이 고른 후보 반영."""

    def setUp(self):
        self.d = Path(tempfile.mkdtemp())
        (self.d / 'data').mkdir()
        sentences = [{'id': 's01-01', 'stage': 1, 'text': '양파가 울어요'},
                     {'id': 's13-01', 'stage': 13, 'text': '콩을 심었는데 팥이 났다. 짝꿍이 몰래 바꿨다'}]
        (self.d / 'data' / 'sentences.json').write_text(json.dumps({'version': 1, 'sentences': sentences}), encoding='utf-8')
        self.saved = {k: getattr(build, k) for k in
                      ('ROOT', 'AUDIO', 'CAND', 'SENTENCES_JSON', 'VOICE_JSON', 'PICKS_JSON', 'LISTENED_JSON', 'Maker')}
        build.ROOT = self.d
        build.AUDIO = self.d / 'audio'
        build.CAND = self.d / 'cand'
        build.SENTENCES_JSON = self.d / 'data' / 'sentences.json'
        build.VOICE_JSON = self.d / 'data' / 'voice.json'
        build.PICKS_JSON = self.d / 'data' / 'voice-picks.json'
        build.LISTENED_JSON = self.d / 'data' / 'listened.json'
        build.Maker = ToneMaker
        ToneMaker.calls = 0

    def tearDown(self):
        for k, v in self.saved.items():
            setattr(build, k, v)
        shutil.rmtree(self.d)

    def run_main(self, *argv):
        with contextlib.redirect_stdout(io.StringIO()):
            return build.main(list(argv))

    def test_flow(self):
        self.assertEqual(self.run_main(), 0)
        voice = json.loads(build.VOICE_JSON.read_text(encoding='utf-8'))
        self.assertTrue(voice['credit'].startswith('AI 음성 — '))
        self.assertEqual(sorted(voice['clips']), ['s01-01', 's13-01'])
        clip = voice['clips']['s01-01']
        self.assertEqual(list(clip), ['file', 'dur', 'take', 'heard', 'build_hash', 'text_hash'])
        self.assertRegex(clip['file'], r'^audio/s01-01-[0-9a-f]{10}\.mp3$')
        self.assertTrue((self.d / clip['file']).exists())
        self.assertEqual(clip['text_hash'], build.text_hash('양파가 울어요', None))
        self.assertEqual(clip['take'], 0)
        self.assertEqual(ToneMaker.calls, 2 * build.TAKES)

        # 바뀐 것이 없으면 그대로 — 새로 만들지 않는다
        self.assertEqual(self.run_main(), 0)
        self.assertEqual(ToneMaker.calls, 2 * build.TAKES)

        # 사람이 후보 2 를 고르면 후보는 그대로 두고 그 소리로 바꾼다(옛 파일은 지움)
        build.PICKS_JSON.write_text('{"s01-01": 2}', encoding='utf-8')
        self.assertEqual(self.run_main('--only', 's01-01'), 0)
        self.assertEqual(ToneMaker.calls, 2 * build.TAKES)
        new = json.loads(build.VOICE_JSON.read_text(encoding='utf-8'))['clips']['s01-01']
        self.assertEqual(new['take'], 2)
        self.assertNotEqual(new['file'], clip['file'])
        self.assertEqual([p.name for p in build.AUDIO.glob('s01-01-*.mp3')], [new['file'].split('/')[1]])

        # --more 는 듣기 점검을 통과한 소리는 건드리지 않고, 안 들은 것만 후보를 더 만든다
        build.LISTENED_JSON.write_text(json.dumps({'passed': [new['file'][-14:-4]]}), encoding='utf-8')
        self.assertEqual(self.run_main('--more'), 0)
        self.assertEqual(ToneMaker.calls, 3 * build.TAKES)
        takes = json.loads((build.CAND / 's13-01' / 'takes.json').read_text(encoding='utf-8'))['takes']
        self.assertEqual(len(takes), 2 * build.TAKES)



class BrokenMaker(ToneMaker):
    """take 마다 정해 둔 오류를 낸다(None 이면 삐 소리). errors 는 차례로 꺼내 쓴다."""
    errors = []

    def take(self, item, k, twice=None):
        err = BrokenMaker.errors.pop(0) if BrokenMaker.errors else None
        if err is not None:
            ToneMaker.calls += 1
            raise err
        return super().take(item, k, twice)


def refused():
    import urllib.error
    return urllib.error.URLError(ConnectionRefusedError(61, 'Connection refused'))


@unittest.skipUnless(_can_mp3(), 'soundfile·ffmpeg 없음')
class TestRobust(TestMainFlow):
    """밤새 혼자 도는 굽기 — VoiceStudio 꺼짐·한 문장 오류에도 망가지지 않고, 다시 치면 이어서."""

    def setUp(self):
        super().setUp()
        build.Maker = BrokenMaker
        BrokenMaker.errors = []

    def run_main_out(self, *argv):
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = build.main(list(argv))
        return code, out.getvalue()

    def test_is_conn_error(self):
        import urllib.error
        self.assertTrue(build.is_conn_error(refused()))
        self.assertTrue(build.is_conn_error(ConnectionResetError()))
        self.assertTrue(build.is_conn_error(TimeoutError()))
        http = urllib.error.HTTPError('u', 500, 'x', {}, None)
        self.assertFalse(build.is_conn_error(http))
        http.close()
        self.assertFalse(build.is_conn_error(RuntimeError('VoiceStudio HTTP 500')))

    def test_usable(self):
        self.assertFalse(build.usable(None, 'h'))
        self.assertFalse(build.usable({'build_hash': 'g', 'takes': [{'take': 0}]}, 'h'))
        self.assertFalse(build.usable({'build_hash': 'h', 'takes': [{'take': 0, 'wav': False}] * 4}, 'h'))
        self.assertTrue(build.usable({'build_hash': 'h', 'takes': [{'take': 0, 'wav': False}, {'take': 1}]}, 'h'))

    def test_three_connection_errors_abort(self):
        BrokenMaker.errors = [refused() for _ in range(10)]
        code, out = self.run_main_out()
        self.assertEqual(code, 2)
        self.assertEqual(ToneMaker.calls, build.CONN_LIMIT)  # 셋째에서 멈춘다 — 밤새 헛돌지 않는다
        self.assertIn('VoiceStudio 를 켜고 같은 명령을 다시 쳐 주세요', out)
        self.assertFalse((build.CAND / 's01-01' / 'takes.json').exists())  # 빈 후보 기록을 남기지 않는다
        voice = json.loads(build.VOICE_JSON.read_text(encoding='utf-8'))
        self.assertEqual(voice['clips'], {})
        # VoiceStudio 를 켜고 다시 치면 처음부터 이어서 굽는다
        BrokenMaker.errors = []
        self.assertEqual(self.run_main(), 0)
        self.assertEqual(sorted(json.loads(build.VOICE_JSON.read_text(encoding='utf-8'))['clips']), ['s01-01', 's13-01'])

    def test_scattered_connection_errors_do_not_abort(self):
        BrokenMaker.errors = [refused(), None, refused(), None, refused(), refused(), None, None]
        code, _ = self.run_main_out()
        self.assertEqual(code, 0)

    def test_outage_cache_is_remade(self):
        # 엔진이 답은 하는데 모두 실패(HTTP 오류) → 소리 없는 후보 기록이 남는다
        BrokenMaker.errors = [RuntimeError('VoiceStudio HTTP 500')] * build.TAKES
        code, _ = self.run_main_out('--only', 's01-01')
        self.assertEqual(code, 1)
        saved = json.loads((build.CAND / 's01-01' / 'takes.json').read_text(encoding='utf-8'))
        self.assertTrue(all(t.get('wav') is False for t in saved['takes']))
        # 다시 치면 그 기록을 믿지 않고 엔진을 다시 부른다
        before = ToneMaker.calls
        self.assertEqual(self.run_main('--only', 's01-01'), 0)
        self.assertEqual(ToneMaker.calls, before + build.TAKES)
        self.assertIn('s01-01', json.loads(build.VOICE_JSON.read_text(encoding='utf-8'))['clips'])

    def test_one_sentence_error_continues(self):
        real = build.finish

        def bad_finish(item, k, takes):
            if item['id'] == 's01-01':
                raise RuntimeError('ffmpeg 실패')
            return real(item, k, takes)

        build.finish = bad_finish
        try:
            code, out = self.run_main_out()
        finally:
            build.finish = real
        self.assertEqual(code, 1)
        self.assertIn('s01-01 — 오류: ffmpeg 실패', out)
        self.assertEqual(list(json.loads(build.VOICE_JSON.read_text(encoding='utf-8'))['clips']), ['s13-01'])

    def test_hear_error_keeps_take(self):
        class DeafMaker(ToneMaker):
            def hear(self, wav, sr):
                raise RuntimeError('모델 오류')

        build.Maker = DeafMaker
        code, _ = self.run_main_out('--only', 's01-01')
        self.assertEqual(code, 1)  # 거르기를 통과한 후보가 없으니 실패로 알린다
        takes = json.loads((build.CAND / 's01-01' / 'takes.json').read_text(encoding='utf-8'))['takes']
        self.assertEqual(len(takes), build.TAKES)
        self.assertTrue(all('받아쓰기 모델 오류' in t['why'] for t in takes))
        self.assertTrue((build.CAND / 's01-01' / 'take0.wav').exists())  # 사람이 듣고 고를 수 있게 남는다

    def test_flow(self):  # TestMainFlow 의 흐름은 거기서 한 번만 돈다
        pass


if __name__ == '__main__':
    unittest.main()
