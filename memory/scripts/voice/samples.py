# 읽는 방식 견본 — 1·5·10·13·15단계에서 한 문장씩, 두 번 읽기(engine.TWICE) 켬/끔 두 벌을 굽습니다(계획 D2).
#   python samples.py                       → samples-out/index.html 을 열어 들어 봅니다(커밋하지 않습니다)
#   python samples.py --stages 1 15         다른 단계로
# 목소리는 받아쓰기와 같은 선생님 목소리(refs/)라 목소리 견본은 없습니다. 받아쓰기(dictation/scripts/voice/samples.py)를 줄여 고쳤습니다.
# 맥에서 VoiceStudio(localhost:3900)를 켜 두어야 합니다. 이 파일을 불러오기만 해서는 VoiceStudio 에 닿지 않습니다.
import argparse
import html
import json
import math
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / 'samples-out'
STAGES = (1, 5, 10, 13, 15)
SENTENCE_COUNT = 300  # 다 구울 때 걸릴 시간을 어림하는 데만 씁니다


def pick_samples(sentences, stages=STAGES):
    """단계마다 숨기지 않은 첫 문장(id 순) 하나씩."""
    out = []
    for st in stages:
        rows = sorted((s for s in sentences if s['stage'] == st and not s.get('hidden')), key=lambda s: s['id'])
        if rows:
            out.append(rows[0])
    return out


def stage_rate(stage):
    """js/stages.js 의 rate(stage) 와 같은 식 — 1단계 1.00 → 15단계 1.15.
    JS Math.round 처럼 .5 를 올립니다(파이썬 round 는 8단계에서 1.07 이 되어 JS 의 1.08 과 어긋납니다)."""
    return math.floor((1 + 0.15 * (stage - 1) / 14) * 100 + 0.5) / 100


def estimate_hours(seconds, takes, count=SENTENCE_COUNT):
    """후보 하나 평균 초 × 후보 수 × 문장 수 → 시간."""
    return seconds * takes * count / 3600


def render_index(rows, takes):
    """견본 표 index.html 글. 실패한 줄은 플레이어 대신 '실패: 까닭' 을 적습니다."""
    e = html.escape
    trs = []
    for r in rows:
        if r.get('error'):
            cell = f'<span class="bad">실패: {e(str(r["error"]))}</span>'
        else:
            rate = stage_rate(r['stage'])
            cell = (f'<audio controls preload="none" src="{e(r["file"])}"></audio><br>'
                    '<button type="button" data-rate="1">1배</button> '
                    f'<button type="button" data-rate="{rate}">이 단계({rate:.2f}배)</button> '
                    '<button type="button" data-rate="1.15">1.15배</button>')
        judge = '' if r.get('ok') is None else ('통과' if r['ok'] else f'<span class="bad">{e(r["why"])}</span>')
        pause = '' if r.get('longest_pause') is None else f'{r["longest_pause"]:.2f}초'
        secs = '' if r.get('seconds') is None else f'{r["seconds"]:.1f}초'
        trs.append(f'<tr><td>{r["stage"]}단계<br><small>{e(r["id"])}</small></td><td>{e(r["text"])}</td>'
                   f'<td>{"켬" if r["twice"] else "끔"}</td><td>{secs}</td><td>{pause}</td>'
                   f'<td>{judge}<br><small>{e(r.get("heard") or "")}</small></td><td>{cell}</td></tr>')
    summary = []
    for twice in (True, False):
        secs = [r['seconds'] for r in rows if r['twice'] == twice and not r.get('error') and r.get('seconds')]
        if secs:
            avg = sum(secs) / len(secs)
            summary.append(f'<li>두 번 읽기 {"켬" if twice else "끔"}: 후보 하나 평균 {avg:.1f}초 → '
                           f'{SENTENCE_COUNT}문장 × 후보 {takes}개 ≈ {estimate_hours(avg, takes):.1f}시간</li>')
    return ('<!doctype html><html lang="ko"><meta charset="utf-8">'
            '<title>기억력 읽는 방식 견본</title>'
            '<style>body{font:16px sans-serif;margin:24px;max-width:1200px}table{border-collapse:collapse}'
            'td,th{border:1px solid #bbb;padding:6px 10px;vertical-align:top}th{background:#eee}'
            '.bad{color:#b00020;font-weight:bold}small{color:#666}button{margin-top:4px}</style>'
            '<h1>기억력 읽는 방식 견본</h1>'
            '<p>들어 볼 것: ① 끝소리가 뚝 잘리는지(두 번 읽기 끔 쪽에서 특히) ② 긴 문장(13·15단계)에서 두 번 읽기 켬이 꼭 필요한지 '
            '③ 15단계를 1.15배로 들어도 알아들을 만한지 ④ 13·15단계 문장 사이(마침표) 쉼이 어색하게 길지 않은지.</p>'
            '<p><small>걸린 시간은 데우기(첫 한 번, 시간에 넣지 않음) 뒤에 잰 것입니다 — 만들기 + 받아쓰기 모델로 거르기까지, build.py 의 후보 하나와 같은 범위.</small></p>'
            f'<ul>{"".join(summary)}</ul><table>'
            '<tr><th>단계</th><th>글</th><th>두 번 읽기</th><th>걸린 시간</th><th>가장 긴 쉼</th>'
            '<th>거르기(받아쓰기 모델)</th><th>듣기</th></tr>'
            + ''.join(trs) + '</table>'
            '<script>document.querySelectorAll("button[data-rate]").forEach(function(b){b.onclick=function(){'
            'var a=b.parentNode.querySelector("audio");a.preservesPitch=true;a.webkitPreservesPitch=true;'
            'a.playbackRate=Number(b.dataset.rate);a.currentTime=0;a.play();};});</script></html>')


def _make(maker, out, item, twice):
    """견본 하나를 만들어 mp3 로 저장하고 표 한 줄(dict)을 돌려줍니다. 실패해도 멈추지 않습니다."""
    import audio
    import build
    from judge import passes
    name = f'{item["id"]}-{"twice" if twice else "plain"}'
    row = {'name': name, 'id': item['id'], 'stage': item['stage'], 'text': item['text'], 'twice': twice,
           'file': None, 'error': None, 'seconds': None, 'ok': None, 'why': '', 'heard': '', 'longest_pause': None}
    t0 = time.time()
    try:
        wav, sr, why = maker.take(item, 0, twice=twice)  # 켬/끔 모두 같은 seed — 방식만 다르게
        if wav is None:
            raise ValueError(why)
        gen = round(time.time() - t0, 1)
        row['heard'] = maker.judge.hear(wav, sr)
        row['ok'], row['why'] = passes(row['heard'], item, wav, sr)
        row['seconds'] = round(time.time() - t0, 1)  # build.py 의 후보 하나와 같이 만들기 + 거르기까지
        row['gen_seconds'] = gen
        row['longest_pause'] = max((b - a for a, b in audio.pauses(wav, sr)), default=0.0)
        wav = audio.loudness(audio.trim_pad(wav, sr, **build.TRIM), build.LOUDNESS)
        audio.to_mp3(wav, sr, out / f'{name}.mp3', build.BITRATE)
        row['file'] = f'{name}.mp3'
    except Exception as ex:  # noqa: BLE001 — 한 견본이 실패해도 나머지는 계속 만듭니다
        row['error'] = str(ex)
    if row['seconds'] is None:
        row['seconds'] = round(time.time() - t0, 1)
    state = '실패 ' + row['error'] if row['error'] else ('통과' if row['ok'] else '거르기 떨어짐: ' + row['why'])
    gen = f'(그중 VoiceStudio {row["gen_seconds"]}초) ' if row.get('gen_seconds') is not None else ''
    print(f'{name}: 후보 하나 {row["seconds"]}초 {gen}· {state}', flush=True)
    return row


def warm_up(maker, item):
    """시간을 재지 않는 첫 한 번 — 엔진·받아쓰기 모델이 처음 올라오는 시간이 첫 견본 시간에 섞이지 않게."""
    print('데우는 중 — 엔진과 받아쓰기 모델을 한 번 돌립니다(이 시간은 견본 시간에 넣지 않습니다)…', flush=True)
    t0 = time.time()
    try:
        wav, sr, _ = maker.take(item, 0, twice=False)
        if wav is not None:
            maker.judge.hear(wav, sr)
    except Exception as ex:  # noqa: BLE001 — 데우기가 실패해도 견본은 만들어 봅니다
        print(f'데우기 실패(계속합니다): {ex}', flush=True)
        return
    print(f'데우기 끝({time.time() - t0:.1f}초, 시간에 넣지 않음).', flush=True)


def _finish(out, rows, takes):
    (out / 'index.html').write_text(render_index(rows, takes), encoding='utf-8')
    with open(out / 'log.jsonl', 'w', encoding='utf-8') as f:
        for r in rows:
            f.write(json.dumps({k: r[k] for k in ('name', 'twice', 'seconds', 'ok', 'why', 'heard', 'error')},
                               ensure_ascii=False) + '\n')
    for twice in (True, False):
        secs = [r['seconds'] for r in rows if r['twice'] == twice and not r['error']]
        if secs:
            avg = sum(secs) / len(secs)
            print(f'두 번 읽기 {"켬" if twice else "끔"}: 후보 하나 평균 {avg:.1f}초 → '
                  f'{SENTENCE_COUNT}문장 × 후보 {takes}개 ≈ {estimate_hours(avg, takes):.1f}시간')
    print('열어 보세요:', out / 'index.html')


def main(argv=None):
    p = argparse.ArgumentParser(description='기억력 읽는 방식 견본 — 두 번 읽기 켬/끔 (VoiceStudio 필요)')
    p.add_argument('--stages', type=int, nargs='+', default=list(STAGES), help='단계(기본 1 5 10 13 15)')
    p.add_argument('--out', help=f'저장 폴더(기본: {OUT})')
    args = p.parse_args(argv)

    import build
    sentences = json.loads(build.SENTENCES_JSON.read_text(encoding='utf-8'))['sentences']
    items = pick_samples(sentences, args.stages)
    out = Path(args.out) if args.out else OUT
    out.mkdir(parents=True, exist_ok=True)
    maker = build.Maker()
    maker.ready()
    if items:
        warm_up(maker, items[0])
    rows = []
    try:
        for item in items:
            for twice in (True, False):
                rows.append(_make(maker, out, item, twice))
    finally:  # 중간에 멈춰도(Ctrl-C) 만든 것까지는 표로 남깁니다
        _finish(out, rows, build.TAKES)


if __name__ == '__main__':
    main()
