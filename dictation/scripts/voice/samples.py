# 받아쓰기 목소리 견본 만들기 — 사용자가 들어 보고 고르도록 mp3 와 index.html 을 만듭니다. 견본은 저장소에 커밋하지 않습니다.
#   python samples.py voices                                    1단계: 목소리 후보 5개
#   python samples.py methods --ref <wav> --ref-text <txt>      2단계: 고른 목소리로 시험 글 × 읽는 방식
# 맥에서 VoiceStudio(localhost:3900)를 켜 두어야 합니다. 이 파일을 불러오기만 해서는 VoiceStudio 에 닿지 않습니다.
import argparse
import html
import json
import re
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
_CONF = json.loads((HERE / 'samples' / 'methods.json').read_text(encoding='utf-8'))
TEST_TEXTS = _CONF['texts']
METHODS = _CONF['methods']

# 1단계에서 읽을 글 — 문항이 아닌 일상 문단입니다(10~15초).
VOICE_TEXT = ('쉬는 시간에는 친구들과 함께 운동장에 나가요. 공을 굴리며 즐겁게 웃고 떠들어요. '
              '종이 울리면 교실로 돌아와 자리에 앉아요.')

_END_MARK = re.compile(r'[.?!…]+$')


def comma_words(text):
    """어절 사이에 ', ' 를 넣습니다. 끝의 문장부호는 그대로 두고, 한 어절이면 손대지 않습니다."""
    m = _END_MARK.search(text)
    tail = m.group(0) if m else ''
    words = text[:len(text) - len(tail)].split()
    if len(words) < 2:
        return text
    return ', '.join(words) + tail


def twice_text(text):
    """글을 두 번 이어 붙입니다. 끝에 문장부호가 없으면 마침표를 붙여 두 번이 갈라지게 합니다."""
    t = text if _END_MARK.search(text) else text + '.'
    return f'{t} {t}'


def render_index(title, rows):
    """견본 표 index.html 글을 만듭니다. 실패한 줄은 플레이어 대신 '실패: 까닭' 을 적습니다."""
    e = html.escape
    trs = []
    for r in rows:
        if r.get('error'):
            cell = f'<span class="bad">실패: {e(str(r["error"]))}</span>'
        else:
            cell = f'<audio controls preload="none" src="{e(r["file"])}"></audio>'
        if r.get('long_pause') is None:
            pause = ''
        else:
            pause = '긴 쉼 있음' if r['long_pause'] else '없음'
        trs.append(f'<tr><td>{e(r["name"])}</td><td>{e(r["label"])}</td><td>{e(r["method"])}</td>'
                   f'<td>{e(r["settings"])}</td><td>{pause}</td><td>{cell}</td></tr>')
    return ('<!doctype html><html lang="ko"><meta charset="utf-8">'
            f'<title>{e(title)}</title>'
            '<style>body{font:16px sans-serif;margin:24px}table{border-collapse:collapse}'
            'td,th{border:1px solid #bbb;padding:6px 10px;vertical-align:top}th{background:#eee}'
            '.bad{color:#b00020;font-weight:bold}</style>'
            f'<h1>{e(title)}</h1><table>'
            '<tr><th>이름</th><th>글</th><th>방식</th><th>설정</th><th>긴 쉼(0.8초 초과)</th><th>듣기</th></tr>'
            + ''.join(trs) + '</table></html>')


def _out_dir(stage, arg):
    return Path(arg) if arg else Path(tempfile.gettempdir()) / 'jjam-dictation-samples' / stage


def _make(studio, out, name, label, method, settings, text, say_kw, post=None, twice=False):
    """견본 하나를 만들어 mp3 로 저장하고 표 한 줄(dict)을 돌려줍니다. 실패해도 멈추지 않습니다."""
    import audio
    row = {'name': name, 'label': label, 'method': method, 'settings': settings,
           'file': None, 'long_pause': None, 'error': None, 'seconds': None}
    t0 = time.time()
    try:
        wav, sr = studio.say(text, **say_kw)
        if twice:
            wav = audio.split_twice(wav, sr)
            if wav is None:
                raise ValueError('두 번 읽기를 나누지 못함')
        if post:
            wav = post(wav, sr)
        wav = audio.loudness(audio.trim_pad(wav, sr))
        audio.to_mp3(wav, sr, out / f'{name}.mp3')
        row['file'] = f'{name}.mp3'
        row['long_pause'] = bool(audio.long_pause(wav, sr))
    except Exception as ex:  # noqa: BLE001 — 한 견본이 실패해도 나머지는 계속 만듭니다
        row['error'] = str(ex)
    row['seconds'] = round(time.time() - t0, 1)
    print(('실패 ' if row['error'] else '완료 ') + name, row['error'] or '')
    return row


def _finish(out, title, rows):
    (out / 'index.html').write_text(render_index(title, rows), encoding='utf-8')
    with open(out / 'log.jsonl', 'w', encoding='utf-8') as f:
        for r in rows:
            f.write(json.dumps({'name': r['name'], 'settings': r['settings'], 'seconds': r['seconds'],
                                'error': r['error']}, ensure_ascii=False) + '\n')
    print('열어 보세요:', out / 'index.html')


def run_voices(args):
    from engine import Studio
    studio = Studio()
    out = _out_dir('voices', args.out)
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    try:
        for v in json.loads((HERE / 'samples' / 'voices.json').read_text(encoding='utf-8')):
            kw = dict(engine=v['engine'], seed=v['seed'], instruct=v['instruct'])
            rows.append(_make(studio, out, v['name'], VOICE_TEXT[:20] + '…', '목소리 설계',
                              f'{v["engine"]} seed {v["seed"]} · {v["instruct"]}', VOICE_TEXT, kw))
    finally:  # 중간에 멈춰도(Ctrl-C) 만든 것까지는 표로 남깁니다
        _finish(out, '받아쓰기 목소리 견본', rows)


def run_methods(args):
    import audio
    from engine import Studio
    studio = Studio()
    out = _out_dir('methods', args.out)
    out.mkdir(parents=True, exist_ok=True)
    ref_text = Path(args.ref_text).read_text(encoding='utf-8').strip()
    base = dict(engine=args.engine, seed=args.seed, ref=args.ref, ref_text=ref_text)
    rows = []
    try:
        for i, text in enumerate(TEST_TEXTS, 1):
            for method, conf in METHODS.items():
                name = f'T{i:02d}_{method}'
                say_text, kw, post, twice = text, dict(base), None, False
                if method == 'twice':
                    say_text, twice = twice_text(text), True
                elif method == 'slow_speed':
                    kw['speed'] = conf['speed']
                elif method in ('slow_comma', 'slow_comma_norm'):
                    say_text = comma_words(text)
                    if method == 'slow_comma_norm':
                        post = lambda w, sr, p=conf['pause']: audio.set_pauses(w, sr, p)  # noqa: E731
                settings = f'{args.engine} seed {args.seed} · 보낸 글 "{say_text}"'
                if 'speed' in kw:
                    settings += f' · speed {kw["speed"]}'
                if method == 'slow_comma_norm':
                    settings += f' · 쉼 {conf["pause"]}초'
                rows.append(_make(studio, out, name, text, method, settings, say_text, kw, post, twice))
    finally:  # 중간에 멈춰도(Ctrl-C) 만든 것까지는 표로 남깁니다
        _finish(out, '받아쓰기 읽는 방식 견본', rows)
        if args.engine == 'omnivoice':  # 맥 메모리를 비웁니다(실패해도 무시)
            try:
                studio.unload(args.engine)
            except Exception:  # noqa: BLE001
                pass


def main(argv=None):
    p = argparse.ArgumentParser(description='받아쓰기 목소리 견본 만들기 (VoiceStudio 필요)')
    sub = p.add_subparsers(dest='cmd', required=True)
    v = sub.add_parser('voices', help='1단계: 목소리 후보 5개를 만듭니다')
    v.add_argument('--out', help='저장 폴더(기본: 임시폴더/jjam-dictation-samples/voices)')
    v.set_defaults(fn=run_voices)
    m = sub.add_parser('methods', help='2단계: 고른 목소리로 시험 글 x 읽는 방식을 만듭니다')
    m.add_argument('--ref', required=True, help='고른 목소리 wav')
    m.add_argument('--ref-text', required=True, help='그 wav 가 읽은 글이 든 txt 파일')
    m.add_argument('--engine', default='voxcpm2', choices=['voxcpm2', 'omnivoice'],
                   help='기본 voxcpm2. omnivoice 는 비상업 라이선스라 견본 비교용으로만')
    m.add_argument('--seed', type=int, default=7)
    m.add_argument('--out', help='저장 폴더(기본: 임시폴더/jjam-dictation-samples/methods)')
    m.set_defaults(fn=run_methods)
    args = p.parse_args(argv)
    args.fn(args)


if __name__ == '__main__':
    main()
