"""사진 120장(새 6주제)을 모아 assets/photos/ 와 data/photos.json 으로 만든다.

    python -I scripts/import_photos.py --wiki <wiki 폴더> --maker <maker 폴더>

wiki 폴더: final.json, final/{cat}_{이름}.webp   (cat: korea·world·instrument·food)
maker 폴더: 출처.csv, out/{cat}_{이름}_가림.png, norm/{cat}_{이름}.png   (cat: snack·icecream)
인물 자리는 건드리지 않는다(sync-people.mjs 가 채운다). 이미 들어 있는 인물 문항은 그대로 둔다.
"""
import argparse
import csv
import html
import json
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import urlparse

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
QUALITY = 82

CAT = {'과자': 'snack', '아이스크림': 'icecream', '음식': 'food',
       '국내 랜드마크': 'korea', '세계 랜드마크': 'world', '악기': 'instrument'}
MAKER_TOPICS = {'과자', '아이스크림'}
PEOPLE_TOPICS = {'가수', '배우', '예능인', '운동선수', '역사 인물', '예술가', '과학자'}
DOMAIN_MAKER = {
    'bing.co.kr': '빙그레', 'ldcc.co.kr': '롯데웰푸드', 'orionworld.com': '오리온',
    'nongshim.com': '농심', 'ht.co.kr': '해태제과', 'crown.co.kr': '크라운제과',
}
COUPANG_BY_NAME = {'초코파이': '오리온', '썬칩': '오리온', '홈런볼': '해태제과'}
CROPPED = {'부르즈 할리파', '앙코르와트'}
MAKER_LICENSE = '제조사 상품 이미지'


def clean_author(raw):
    text = re.sub(r'<[^>]*>', '', raw or '')
    text = html.unescape(text)
    return re.sub(r'\s+', ' ', text).strip()


def maker_of(url, name):
    host = urlparse(url).hostname or ''
    if 'coupang' in host:
        if name not in COUPANG_BY_NAME:
            raise SystemExit(f'쿠팡 출처인데 제조사를 모른다: {name}')
        return COUPANG_BY_NAME[name]
    for dom, maker in DOMAIN_MAKER.items():
        if host == dom or host.endswith('.' + dom):
            return maker
    raise SystemExit(f'제조사를 모르는 도메인: {host} ({name})')


def to_webp(src, dst):
    with Image.open(src) as im:
        im.load()
        if im.mode not in ('RGB', 'RGBA'):
            im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
        im.save(dst, 'WEBP', quality=QUALITY, method=6)


def read_tsv(path):
    with open(path, encoding='utf-8', newline='') as fh:
        rows = list(csv.DictReader(fh, delimiter='\t'))
    for r in rows:
        r['also'] = [a for a in (r['also'] or '').split('|') if a]
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--wiki', required=True)
    ap.add_argument('--maker', required=True)
    args = ap.parse_args()
    wiki, maker = Path(args.wiki), Path(args.maker)

    rows = read_tsv(ROOT / 'data-src' / 'objects.tsv')
    final = json.loads((wiki / 'final.json').read_text(encoding='utf-8'))
    with open(maker / '출처.csv', encoding='utf-8-sig', newline='') as fh:
        sources = {(r['분류'], r['이름']): r['원본 출처'] for r in csv.DictReader(fh)}
    maker_label = {'snack': '과자', 'icecream': '아이스크림'}

    photos = ROOT / 'assets' / 'photos'
    photos.mkdir(parents=True, exist_ok=True)
    items, used = [], set()

    for r in rows:
        topic, answer, pid = r['topic'], r['answer'], r['id']
        cat = CAT[topic]
        item = {'id': pid, 'topic': topic, 'level': r['level'], 'answer': answer,
                'also': r['also'], 'hint': r['hint']}
        if topic in MAKER_TOPICS:
            url = sources.get((topic, answer))
            if not url:
                raise SystemExit(f'출처.csv 에 없다: {topic} {answer}')
            to_webp(maker / 'out' / f'{cat}_{answer}_가림.png', photos / f'{pid}.webp')
            to_webp(maker / 'norm' / f'{cat}_{answer}.png', photos / f'{pid}-reveal.webp')
            item['photo'] = {'file': f'assets/photos/{pid}.webp', 'author': maker_of(url, answer),
                             'license': MAKER_LICENSE, 'source': url, 'modified': '이름을 가림'}
            item['reveal'] = {'file': f'assets/photos/{pid}-reveal.webp'}
        else:
            key = f'{cat}_{answer}'
            meta = final.get(key)
            if not meta:
                raise SystemExit(f'final.json 에 없다: {key}')
            used.add(key)
            shutil.copyfile(wiki / 'final' / f'{key}.webp', photos / f'{pid}.webp')
            photo = {'file': f'assets/photos/{pid}.webp', 'author': clean_author(meta.get('artist')),
                     'license': meta['license'], 'source': meta['page']}
            if answer in CROPPED:
                photo['modified'] = '잘라 냄'
            item['photo'] = photo
        items.append(item)

    spare = sorted(set(final) - used)
    if spare:
        print('쓰이지 않은 wiki 항목:', ', '.join(spare), file=sys.stderr)

    out = ROOT / 'data' / 'photos.json'
    keep = []
    if out.exists():
        keep = [it for it in json.loads(out.read_text(encoding='utf-8')).get('items', [])
                if it.get('topic') in PEOPLE_TOPICS]
    data = {'version': 1, 'items': items + keep}
    out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n', encoding='utf-8', newline='\n')
    print(f'새 문항 {len(items)}개 · 인물 {len(keep)}개 유지 → {out}')


if __name__ == '__main__':
    main()
