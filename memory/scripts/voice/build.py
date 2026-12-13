# 기억력 문장 소리 만들기 — data/sentences.json 을 읽어 audio/<id>-<소리 해시>.mp3 와 data/voice.json 을 씁니다.
# 받아쓰기(dictation/scripts/voice/build.py)를 복사해 '문장 하나에 소리 하나'로 고쳤습니다(낱말/천천히 구분 없음).
# 맥에서 VoiceStudio(localhost:3900)를 켜 두어야 합니다. 덮개를 연 채 전원을 꽂아 둡니다(덮개를 닫으면 잠듭니다).
#   python build.py                     바뀐 문장만(글·읽는 설정이 바뀌었거나 소리가 없는 것)
#   python build.py --stage 3           3단계만
#   python build.py --only s03-07       그 문장만(듣기 점검에서 후보를 고른 뒤 반영할 때)
#   python build.py --only x --redo     후보까지 새로 만듦(seed 가 같아 같은 소리가 나올 수 있다)
#   python build.py --only x --more     앞 후보는 두고 다른 seed 로 TAKES 개 더(듣기 점검 통과한 소리는 그대로)
#
# 문장마다 TAKES 번 만들어 cand/<id>/ 에 모두 남기고(사람이 듣기 점검에서 고를 수 있게),
# 받아쓰기 모델로 '떨어뜨리기'만 한 뒤 통과한 첫 후보(또는 data/voice-picks.json 에서 사람이 고른 후보)를 씁니다.
import argparse
import hashlib
import json
import re
import sys
import time
import urllib.error
from pathlib import Path

import audio
from engine import CREDIT, TWICE, VOICE
from judge import passes

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent  # memory/
AUDIO = ROOT / 'audio'
CAND = HERE / 'cand'
SENTENCES_JSON = ROOT / 'data' / 'sentences.json'
VOICE_JSON = ROOT / 'data' / 'voice.json'
PICKS_JSON = ROOT / 'data' / 'voice-picks.json'
LISTENED_JSON = ROOT / 'data' / 'listened.json'

TAKES = 3          # 고르는 방법 — build_hash 에 넣지 않는다. 견본(samples.py)의 후보당 시간 × TAKES × 300 이 하룻밤 안에 들게.
                   # 2026-12-11 견본: 두 번 읽기 켬 후보 하나 평균 25.8초 → 4개면 8.6시간이라 3개(약 6.5시간)로 정함(사용자 결정).
SEED_STEP = 101
CONN_LIMIT = 3     # VoiceStudio 에 연달아 이만큼 닿지 않으면 멈춘다(밤새 헛돌며 빈 후보를 쌓지 않게)
STAGES = 15
TRIM = {'front': 0.25, 'back': 0.35}
LOUDNESS = -20.0
BITRATE = '64k'

_END_MARK = re.compile(r'[.?!…]+$')
STOP_MSG = 'VoiceStudio 를 켜고 같은 명령을 다시 쳐 주세요(이미 만든 소리는 건너뛰고 이어서 굽습니다).'


class Abort(Exception):
    """하룻밤 굽기를 멈춰야 하는 일 — VoiceStudio 가 꺼짐, 준비(받아쓰기 모델 올리기) 실패."""


def is_conn_error(ex):
    """VoiceStudio 에 닿지 못한 오류인가(꺼짐·끊김·시간 초과). 엔진이 답한 오류(HTTP 오류)는 아니다."""
    if isinstance(ex, urllib.error.HTTPError):
        return False
    return isinstance(ex, (urllib.error.URLError, ConnectionError, TimeoutError))


class _Conn:
    """연달아 난 연결 오류 수 — 후보 하나라도 만들어지면 0 으로."""
    misses = 0


def text_hash(text, say):
    """글 해시 — sha1(text + "\\n" + (say ?? "")) 앞 10자. scripts/validate-data.mjs 의 textHash 와 같다."""
    return hashlib.sha1(f'{text}\n{say or ""}'.encode('utf-8')).hexdigest()[:10]


def settings():
    """소리에 닿는 설정 — 이것이 바뀌면 소리를 다시 만든다."""
    return {'engine': VOICE['engine'], 'seed': VOICE['seed'], 'twice': TWICE, 'trim': TRIM,
            'loudness': LOUDNESS, 'bitrate': BITRATE}


def build_hash(item, s, ref_sha):
    body = {'text': item['text'], 'say': item.get('say'), 'ref': ref_sha, **s}
    raw = json.dumps(body, ensure_ascii=False, sort_keys=True)
    return hashlib.sha1(raw.encode('utf-8')).hexdigest()[:10]


def say_text(item):
    """엔진에 보낼 글 — say 가 있으면 그것(엔진이 잘못 읽는 말을 소리 나는 대로 적은 것)."""
    return item.get('say') or item['text']


def twice_text(text):
    """글을 두 번 이어 붙입니다. 끝에 문장부호가 없으면 마침표를 붙여 두 번이 갈라지게 합니다."""
    t = text if _END_MARK.search(text) else text + '.'
    return f'{t} {t}'


def select(sentences, only=None, stage=None):
    """만들 문장 — only(id 목록)·stage 로 좁히고 숨긴 문장은 뺀다. 없는 id 를 주면 멈춘다."""
    items = list(sentences)
    if only:
        unknown = set(only) - {i['id'] for i in items}
        if unknown:
            raise SystemExit(f'없는 문장 id: {", ".join(sorted(unknown))}')
        items = [i for i in items if i['id'] in only]
    if stage is not None:
        items = [i for i in items if i['stage'] == stage]
    return [i for i in items if not i.get('hidden')]


def place(audio_dir, item_id, data):
    """mp3 를 소리 해시 이름으로 두고, 같은 문장의 옛 파일만 지운다. 'audio/…' 상대 경로를 돌려준다."""
    audio_dir = Path(audio_dir)
    audio_dir.mkdir(parents=True, exist_ok=True)
    name = f'{item_id}-{hashlib.sha1(data).hexdigest()[:10]}.mp3'
    (audio_dir / name).write_bytes(data)
    for p in own_files(audio_dir, item_id):
        if p.name != name:
            p.unlink()
    return f'audio/{name}'


def own_files(audio_dir, item_id):
    """그 문장의 소리 파일만 — 이름이 정확히 '<id>-<10자 해시>.mp3' 인 것."""
    pat = re.compile(rf'^{re.escape(item_id)}-[0-9a-f]{{10}}\.mp3$')
    return [p for p in Path(audio_dir).glob(f'{item_id}-*.mp3') if pat.match(p.name)]


def choose(takes, pick):
    """쓸 후보 번호. 사람이 고른 것(pick)이 앞서고, 없으면 거르기를 통과한 첫 후보. 없으면 None."""
    if pick is not None:
        return pick if 0 <= pick < len(takes) and takes[pick].get('wav', True) is not False else None
    for k, t in enumerate(takes):
        if t.get('ok'):
            return k
    return None


def _read_json(path, default):
    try:
        return json.loads(Path(path).read_text(encoding='utf-8'))
    except FileNotFoundError:
        return default


def _write_json(path, obj):
    Path(path).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


class Maker:
    """VoiceStudio 와 받아쓰기 모델을 처음 필요할 때 올린다(건너뛸 문장뿐이면 둘 다 켜지 않음)."""

    def __init__(self):
        self.studio = None
        self.judge = None
        self.ref_text = (HERE / VOICE['ref_text']).read_text(encoding='utf-8').strip()

    def ready(self):
        if self.studio is None:
            from engine import Studio
            from judge import Judge
            studio = Studio()  # 닿지 않으면 SystemExit('VoiceStudio 를 켜 주세요 …')
            print('받아쓰기 모델을 올립니다…', flush=True)
            self.judge = Judge()
            self.studio = studio  # 둘 다 된 뒤에야 준비된 것으로 본다

    def take(self, item, k, twice=None):
        """후보 하나 — (wav 또는 None, sr, 떨어진 까닭). twice 를 안 주면 engine.TWICE 를 따른다."""
        twice = TWICE if twice is None else twice
        text = say_text(item)
        sent = twice_text(text) if twice else text
        wav, sr = self.studio.say(sent, engine=VOICE['engine'], seed=VOICE['seed'] + k * SEED_STEP,
                                  ref=str(HERE / VOICE['ref']), ref_text=self.ref_text)
        if twice:
            wav = audio.split_twice(wav, sr)
            if wav is None:
                return None, sr, '두 번 읽기를 나누지 못함'
        return wav, sr, ''


def make_candidates(maker, item, bh, keep=None):
    """TAKES 번 만들어 cand/<id>/take<k>.wav 와 takes.json 을 남긴다.
    keep 에 앞서 만든 후보를 주면 지우지 않고 그 뒤 번호(다른 seed)로 TAKES 개를 더 만든다(--more)."""
    import soundfile as sf
    try:
        maker.ready()
    except Exception as ex:  # noqa: BLE001 — 준비가 안 되면 문장마다 되풀이하지 말고 멈춘다
        raise Abort(f'준비하다 멈췄습니다: {ex}') from ex
    d = CAND / item['id']
    if keep is None and d.exists():
        for p in d.iterdir():
            p.unlink()
    d.mkdir(parents=True, exist_ok=True)
    takes = list(keep or [])
    for k in range(len(takes), len(takes) + TAKES):
        t0 = time.time()
        try:
            wav, sr, why = maker.take(item, k)
            _Conn.misses = 0
        except Exception as ex:  # noqa: BLE001 — 한 후보가 실패해도 다음 후보를 만든다
            wav, sr, why = None, 0, f'만들기 오류: {ex}'
            if is_conn_error(ex):
                _Conn.misses += 1
                if _Conn.misses >= CONN_LIMIT:
                    # takes.json 을 쓰지 않고 멈춘다 — 다시 치면 이 문장부터 새로 만든다
                    raise Abort(f'VoiceStudio 에 {_Conn.misses}번 연달아 닿지 않았습니다({ex}).') from ex
        rec = {'take': k, 'ok': False, 'why': why, 'heard': ''}
        if wav is not None:
            sf.write(str(d / f'take{k}.wav'), wav, sr, subtype='PCM_16')
            try:
                heard = maker.judge.hear(wav, sr)
            except Exception as ex:  # noqa: BLE001 — 듣기가 실패해도 후보(wav)는 남겨 사람이 고를 수 있게
                heard, why = '', why or f'받아쓰기 모델 오류: {ex}'
                rec['why'] = why
            rec['heard'] = heard
            if not why:
                ok, why = passes(heard, item, wav, sr)
                rec['ok'], rec['why'] = ok, why
        else:
            rec['wav'] = False
        rec['seconds'] = round(time.time() - t0, 1)
        takes.append(rec)
    _write_json(d / 'takes.json', {'build_hash': bh, 'takes': takes})
    return takes


def usable(cand, bh):
    """앞서 만든 후보 기록을 그대로 써도 되나 — 설정이 같고, 소리가 하나라도 있어야 한다.
    (VoiceStudio 가 꺼져 있던 밤에 쓰인 '모두 소리 없음' 기록은 버리고 새로 만든다.)"""
    return bool(cand) and cand.get('build_hash') == bh and any(t.get('wav', True) is not False for t in cand['takes'])


def finish(item, k, takes):
    """고른 후보를 다듬어 mp3 로 두고 voice.json 한 칸(파일·길이·후보·들은 것)을 돌려준다."""
    import tempfile

    import soundfile as sf
    wav, sr = sf.read(str(CAND / item['id'] / f'take{k}.wav'), dtype='float32')
    wav = audio.loudness(audio.trim_pad(wav, sr, **TRIM), LOUDNESS)
    with tempfile.TemporaryDirectory() as tmp:
        mp3 = Path(tmp) / 'x.mp3'
        audio.to_mp3(wav, sr, mp3, BITRATE)
        data = mp3.read_bytes()
    rel = place(AUDIO, item['id'], data)
    return {'file': rel, 'dur': round(len(wav) / sr, 2), 'take': k, 'heard': takes[k].get('heard', '')}


def _stage(v):
    n = int(v)
    if not 1 <= n <= STAGES:
        raise argparse.ArgumentTypeError(f'단계는 1~{STAGES}')
    return n


def parse_args(argv=None):
    p = argparse.ArgumentParser(description='기억력 문장 소리 만들기 (VoiceStudio 필요)')
    p.add_argument('--only', nargs='+', help='이 문장 id 만(예: s03-07)')
    p.add_argument('--stage', type=_stage, help='이 단계만(1~15)')
    p.add_argument('--redo', action='store_true', help='후보까지 새로 만든다')
    p.add_argument('--more', action='store_true',
                   help='앞 후보는 두고 다른 seed 로 후보를 더 만든다(seed 가 같으면 --redo 도 같은 소리라서). '
                        '듣기 점검을 통과한 소리는 건드리지 않는다')
    return p.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    sentences = json.loads(SENTENCES_JSON.read_text(encoding='utf-8'))['sentences']
    items = select(sentences, args.only, args.stage)

    voice = _read_json(VOICE_JSON, {'version': 1, 'credit': '', 'clips': {}})
    picks = _read_json(PICKS_JSON, {})
    approved = set(_read_json(LISTENED_JSON, {'passed': []})['passed'])
    s = settings()
    ref_sha = hashlib.sha1((HERE / VOICE['ref']).read_bytes()).hexdigest()[:10]
    voice.update({'version': 1, 'credit': CREDIT, 'settings': {**s, 'ref': ref_sha}})
    voice.setdefault('clips', {})
    maker = Maker()
    failed, made, kept = [], 0, 0
    stopped = None
    _Conn.misses = 0
    t_start = time.time()
    try:
        for n, item in enumerate(items, 1):
            sid = item['id']
            th = text_hash(item['text'], item.get('say'))
            bh = build_hash(item, s, ref_sha)
            pick = picks.get(sid)
            cur = voice['clips'].get(sid) or {}
            done = (cur.get('build_hash') == bh and (ROOT / cur.get('file', '-')).exists()
                    and cur.get('text_hash') == th and (pick is None or cur.get('take') == pick))
            heard_ok = cur.get('file', '')[-14:-4] in approved  # 사람이 듣고 통과시킨 소리
            if done and not args.redo and not (args.more and not heard_ok):
                kept += 1
                continue
            try:
                cand = _read_json(CAND / sid / 'takes.json', None)
                if args.more and usable(cand, bh):
                    takes = make_candidates(maker, item, bh, keep=cand['takes'])
                elif args.redo or not usable(cand, bh):
                    takes = make_candidates(maker, item, bh)
                else:
                    takes = cand['takes']  # 후보는 그대로 두고 고른 것만 바꿈
                k = choose(takes, pick)
                if k is None:
                    why = '; '.join(f'{t["take"]}: {t["why"]}' for t in takes)
                    failed.append(f'{sid} — {"고른 후보가 없음" if pick is not None else why}')
                    voice['clips'].pop(sid, None)
                    for old in own_files(AUDIO, sid):
                        old.unlink()
                else:
                    voice['clips'][sid] = {**finish(item, k, takes), 'build_hash': bh, 'text_hash': th}
                    made += 1
            except Abort:
                raise
            except Exception as ex:  # noqa: BLE001 — 한 문장이 실패해도(ffmpeg 등) 밤새 나머지는 굽는다
                failed.append(f'{sid} — 오류: {ex}')
            if maker.studio is not None:
                voice['app'] = maker.studio.versions()
            _write_json(VOICE_JSON, voice)  # 문장마다 — 중간에 멈춰도 이어서 된다
            print(f'[{n}/{len(items)}] {sid} {item["text"]}', flush=True)
    except Abort as ex:
        stopped = str(ex)
    finally:
        _write_json(VOICE_JSON, voice)
        mins = (time.time() - t_start) / 60
        print(f'\n만듦 {made} · 그대로 {kept} · 실패 {len(failed)} · {mins:.1f}분')
        if failed:
            print('통과한 후보가 없거나 오류가 난 소리 — 듣기 점검 화면에서 후보를 듣고 고르거나, 후보를 더 만들거나(--more --only …), '
                  'sentences.json 에 say 를 적어 다시:')
            for f in failed:
                print('  ' + f)
        if stopped:
            print(f'\n멈췄습니다 — {stopped}\n{STOP_MSG}')
    if stopped:
        return 2
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
