# 받아쓰기 문항별 소리 만들기 — data/items.json 을 읽어 audio/<id>-<normal|slow>-<소리 해시>.mp3 와 data/voice.json 을 씁니다.
# 맥에서 VoiceStudio(localhost:3900)를 켜 두어야 합니다. 덮개를 연 채 전원을 꽂아 둡니다(덮개를 닫으면 잠듭니다).
#   python build.py                       바뀐 문항만(글·읽는 설정이 바뀌었거나 소리가 없는 것)
#   python build.py --topic no-batchim    한 주제만
#   python build.py --kind word           낱말만
#   python build.py --only tensing-w-01   그 문항만(듣기 점검에서 후보를 고른 뒤 반영할 때)
#   python build.py --only x --redo       후보까지 새로 만듦(seed 가 같아 같은 소리가 나올 수 있다)
#   python build.py --only x --more       앞 후보는 두고 다른 seed 로 4개 더(듣기 점검 통과한 소리는 그대로)
#
# 문항·변형마다 TAKES 번 만들어 cand/<id>-<variant>/ 에 모두 남기고(사람이 듣기 점검에서 고를 수 있게),
# 받아쓰기 모델로 '떨어뜨리기'만 한 뒤 통과한 첫 후보(또는 data/voice-picks.json 에서 사람이 고른 후보)를 씁니다.
import argparse
import hashlib
import json
import sys
import time
from pathlib import Path

import audio
from engine import CREDIT, SLOW, TWICE, VOICE
from judge import passes
from samples import comma_words, twice_text

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent  # dictation/
AUDIO = ROOT / 'audio'
CAND = HERE / 'cand'
VOICE_JSON = ROOT / 'data' / 'voice.json'
PICKS_JSON = ROOT / 'data' / 'voice-picks.json'

TAKES = 4          # 고르는 방법 — build_hash 에 넣지 않는다
SEED_STEP = 101
TRIM = {'front': 0.25, 'back': 0.35}
LOUDNESS = -20.0
BITRATE = '64k'


def text_hash(text, say):
    """글 해시 — sha1(text + "\\n" + (say ?? "")) 앞 10자. scripts/validate-data.mjs 의 textHash 와 같다."""
    return hashlib.sha1(f'{text}\n{say or ""}'.encode('utf-8')).hexdigest()[:10]


def settings():
    """소리에 닿는 설정 — 이것이 바뀌면 소리를 다시 만든다."""
    return {'engine': VOICE['engine'], 'seed': VOICE['seed'], 'speed': SLOW['speed'], 'twice': TWICE,
            'slow_method': SLOW['method'], 'slow_pause': SLOW['pause'], 'trim': TRIM,
            'loudness': LOUDNESS, 'bitrate': BITRATE}


def build_hash(item, variant, s, ref_sha):
    body = {'text': item['text'], 'say': item.get('say'), 'variant': variant, 'ref': ref_sha, **s}
    if variant != 'slow':  # 천천히 설정은 보통 소리에 닿지 않는다
        body.pop('slow_method', None)
        body.pop('slow_pause', None)
    raw = json.dumps(body, ensure_ascii=False, sort_keys=True)
    return hashlib.sha1(raw.encode('utf-8')).hexdigest()[:10]


def say_text(item, variant):
    """엔진에 보낼 글 — say 가 있으면 그것, 천천히는 어절 사이에 쉼표."""
    base = item.get('say') or item['text']
    # 이미 있는 쉼표(와, …)는 빼고 넣는다 — 그대로 두면 '와,, 생일' 이 된다
    return comma_words(base.replace(',', '')) if variant == 'slow' else base


def word_count(text):
    return len(text.split())


def place(audio_dir, item_id, variant, data):
    """mp3 를 소리 해시 이름으로 두고, 같은 문항·변형의 옛 파일만 지운다. 'audio/…' 상대 경로를 돌려준다."""
    audio_dir = Path(audio_dir)
    audio_dir.mkdir(parents=True, exist_ok=True)
    prefix = f'{item_id}-{variant}-'
    name = f'{prefix}{hashlib.sha1(data).hexdigest()[:10]}.mp3'
    (audio_dir / name).write_bytes(data)
    for p in audio_dir.glob(prefix + '*.mp3'):
        if p.name != name:
            p.unlink()
    return f'audio/{name}'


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
    """VoiceStudio 와 받아쓰기 모델을 처음 필요할 때 올린다(건너뛸 문항뿐이면 둘 다 켜지 않음)."""

    def __init__(self):
        self.studio = None
        self.judge = None
        self.ref_text = (HERE / VOICE['ref_text']).read_text(encoding='utf-8').strip()

    def ready(self):
        if self.studio is None:
            from engine import Studio
            from judge import Judge
            self.studio = Studio()
            print('받아쓰기 모델을 올립니다…', flush=True)
            self.judge = Judge()

    def take(self, item, variant, k):
        """후보 하나 — (wav 또는 None, sr, 떨어진 까닭)."""
        text = say_text(item, variant)
        sent = twice_text(text) if TWICE else text
        wav, sr = self.studio.say(sent, engine=VOICE['engine'], seed=VOICE['seed'] + k * SEED_STEP,
                                  ref=str(HERE / VOICE['ref']), ref_text=self.ref_text)
        if TWICE:
            wav = audio.split_twice(wav, sr)
            if wav is None:
                return None, sr, '두 번 읽기를 나누지 못함'
        if variant == 'slow':
            need = word_count(item['text']) - 1
            got = len(audio.pauses(wav, sr))
            if got < need:
                return wav, sr, f'어절 사이 쉼이 모자람({got}/{need})'
            wav = audio.set_pauses(wav, sr, SLOW['pause'])
        return wav, sr, ''


def make_candidates(maker, item, variant, bh, keep=None):
    """TAKES 번 만들어 cand/<id>-<variant>/take<k>.wav 와 takes.json 을 남긴다.
    keep 에 앞서 만든 후보를 주면 지우지 않고 그 뒤 번호(다른 seed)로 TAKES 개를 더 만든다(--more)."""
    import soundfile as sf
    maker.ready()
    d = CAND / f'{item["id"]}-{variant}'
    if keep is None and d.exists():
        for p in d.iterdir():
            p.unlink()
    d.mkdir(parents=True, exist_ok=True)
    takes = list(keep or [])
    for k in range(len(takes), len(takes) + TAKES):
        t0 = time.time()
        try:
            wav, sr, why = maker.take(item, variant, k)
        except Exception as ex:  # noqa: BLE001 — 한 후보가 실패해도 다음 후보를 만든다
            wav, sr, why = None, 0, f'만들기 오류: {ex}'
        rec = {'take': k, 'ok': False, 'why': why, 'heard': ''}
        if wav is not None:
            sf.write(str(d / f'take{k}.wav'), wav, sr, subtype='PCM_16')
            heard = maker.judge.hear(wav, sr)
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


def finish(item, variant, k, takes):
    """고른 후보를 다듬어 mp3 로 두고 voice.json 한 칸을 돌려준다."""
    import tempfile

    import soundfile as sf
    wav, sr = sf.read(str(CAND / f'{item["id"]}-{variant}' / f'take{k}.wav'), dtype='float32')
    wav = audio.loudness(audio.trim_pad(wav, sr, **TRIM), LOUDNESS)
    with tempfile.TemporaryDirectory() as tmp:
        mp3 = Path(tmp) / 'x.mp3'
        audio.to_mp3(wav, sr, mp3, BITRATE)
        data = mp3.read_bytes()
    rel = place(AUDIO, item['id'], variant, data)
    return {'file': rel, 'dur': round(len(wav) / sr, 2), 'take': k, 'heard': takes[k].get('heard', '')}


def main(argv=None):
    p = argparse.ArgumentParser(description='받아쓰기 문항별 소리 만들기 (VoiceStudio 필요)')
    p.add_argument('--only', nargs='+', help='이 문항 id 만')
    p.add_argument('--topic', help='이 주제 키만')
    p.add_argument('--kind', choices=['word', 'sentence'])
    p.add_argument('--redo', action='store_true', help='후보까지 새로 만든다')
    p.add_argument('--more', action='store_true',
                   help='앞 후보는 두고 다른 seed 로 후보를 더 만든다(seed 가 같으면 --redo 도 같은 소리라서). '
                        '듣기 점검을 통과한 소리는 건드리지 않는다')
    args = p.parse_args(argv)

    items = json.loads((ROOT / 'data' / 'items.json').read_text(encoding='utf-8'))['items']
    if args.only:
        unknown = set(args.only) - {i['id'] for i in items}
        if unknown:
            raise SystemExit(f'없는 문항 id: {", ".join(sorted(unknown))}')
        items = [i for i in items if i['id'] in args.only]
    if args.topic:
        items = [i for i in items if i['topic'] == args.topic]
    if args.kind:
        items = [i for i in items if i['kind'] == args.kind]
    items = [i for i in items if not i.get('hidden')]

    voice = _read_json(VOICE_JSON, {'version': 1, 'credit': '', 'clips': {}})
    picks = _read_json(PICKS_JSON, {})
    approved = set(_read_json(ROOT / 'data' / 'listened.json', {'passed': []})['passed'])
    s = settings()
    ref_sha = hashlib.sha1((HERE / VOICE['ref']).read_bytes()).hexdigest()[:10]
    voice.update({'version': 1, 'credit': CREDIT, 'settings': {**s, 'ref': ref_sha}})
    maker = Maker()
    failed, made, kept = [], 0, 0
    t_start = time.time()
    try:
        for n, item in enumerate(items, 1):
            variants = ['normal', 'slow'] if item['kind'] == 'sentence' else ['normal']
            clip = voice['clips'].get(item['id'], {})
            th = text_hash(item['text'], item.get('say'))
            for variant in variants:
                bh = build_hash(item, variant, s, ref_sha)
                key = f'{item["id"]}:{variant}'
                pick = picks.get(key)
                cur = clip.get(variant) or {}
                done = (cur.get('build_hash') == bh and (ROOT / cur.get('file', '-')).exists()
                        and clip.get('text_hash') == th and (pick is None or cur.get('take') == pick))
                heard_ok = cur.get('file', '')[-14:-4] in approved  # 사람이 듣고 통과시킨 소리
                if done and not args.redo and not (args.more and not heard_ok):
                    kept += 1
                    continue
                cand = _read_json(CAND / f'{item["id"]}-{variant}' / 'takes.json', None)
                if args.more and cand and cand.get('build_hash') == bh:
                    takes = make_candidates(maker, item, variant, bh, keep=cand['takes'])
                elif args.redo or not cand or cand.get('build_hash') != bh:
                    takes = make_candidates(maker, item, variant, bh)
                else:
                    takes = cand['takes']  # 후보는 그대로 두고 고른 것만 바꿈
                k = choose(takes, pick)
                if k is None:
                    why = '; '.join(f'{t["take"]}: {t["why"]}' for t in takes)
                    failed.append(f'{key} — {"고른 후보가 없음" if pick is not None else why}')
                    clip.pop(variant, None)
                    for old in AUDIO.glob(f'{item["id"]}-{variant}-*.mp3'):
                        old.unlink()
                    continue
                clip[variant] = {**finish(item, variant, k, takes), 'build_hash': bh}
                made += 1
            if any(v in clip for v in ('normal', 'slow')):
                clip['text_hash'] = th
                voice['clips'][item['id']] = clip
            else:
                voice['clips'].pop(item['id'], None)
            if maker.studio is not None:
                voice['app'] = maker.studio.versions()
            _write_json(VOICE_JSON, voice)  # 문항마다 — 중간에 멈춰도 이어서 된다
            print(f'[{n}/{len(items)}] {item["id"]} {item["text"]}', flush=True)
    finally:
        _write_json(VOICE_JSON, voice)
        mins = (time.time() - t_start) / 60
        print(f'\n만듦 {made} · 그대로 {kept} · 실패 {len(failed)} · {mins:.1f}분')
        if failed:
            print('통과한 후보가 없는 소리 — 후보를 더 만들거나(--only … --more) say 를 적어 다시:')
            for f in failed:
                print('  ' + f)
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
