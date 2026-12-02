# 듣기 점검 화면 — 만든 소리를 사람이 하나씩 듣고 [통과]·[아님]을 정합니다(스펙 6.5). 발행하지 않습니다.
#   python listen.py            → http://localhost:8792/scripts/voice/listen.html
# 저장소의 dictation/ 폴더를 그대로 내주는 작은 서버입니다. 고치는 파일은 둘뿐입니다:
#   data/listened.json   — 통과한 소리의 해시(파일 이름 끝 10자). 소리가 바뀌면 해시가 바뀌어 다시 듣게 됩니다.
#   data/voice-picks.json — [아님]일 때 사람이 고른 후보. 고르면 곧바로 build.py --only <id> 로 반영합니다(새로 만들지 않고 후보만 바꿈).
import json
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent  # dictation/
LISTENED = ROOT / 'data' / 'listened.json'
PICKS = ROOT / 'data' / 'voice-picks.json'
PORT = 8792

_HASH = re.compile(r'^[0-9a-f]{10}$')
_KEY = re.compile(r'^[a-z0-9-]+-[ws]-\d{2}:(normal|slow)$')
_FILE_HASH = re.compile(r'-([0-9a-f]{10})\.mp3$')


def _read(path, default):
    try:
        return json.loads(Path(path).read_text(encoding='utf-8'))
    except FileNotFoundError:
        return default


def _write(path, obj):
    Path(path).write_text(json.dumps(obj, ensure_ascii=False) + '\n', encoding='utf-8')


def sound_hash(file):
    m = _FILE_HASH.search(file or '')
    return m.group(1) if m else None


def add_pass(path, h):
    if not isinstance(h, str) or not _HASH.match(h):
        raise ValueError(f'소리 해시가 아닙니다: {h!r}')
    data = _read(path, {'passed': []})
    if h not in data['passed']:
        data['passed'].append(h)
    _write(path, data)


def remove_pass(path, h):
    data = _read(path, {'passed': []})
    data['passed'] = [x for x in data['passed'] if x != h]
    _write(path, data)


def set_pick(path, key, take):
    if not isinstance(key, str) or not _KEY.match(key):
        raise ValueError(f'문항:변형 꼴이 아닙니다: {key!r}')
    if not isinstance(take, int) or isinstance(take, bool) or take < 0:
        raise ValueError(f'후보 번호가 아닙니다: {take!r}')
    data = _read(path, {})
    data[key] = take
    _write(path, dict(sorted(data.items())))


def state():
    """화면이 그릴 것 — 문항, 소리, 통과 목록, 고른 후보, 후보 목록."""
    items = _read(ROOT / 'data' / 'items.json', {'items': []})['items']
    voice = _read(ROOT / 'data' / 'voice.json', {'clips': {}})
    cands = {}
    for d in sorted((HERE / 'cand').glob('*')):
        t = _read(d / 'takes.json', None)
        if t:
            cands[d.name] = t['takes']
    return {'items': items, 'clips': voice.get('clips', {}), 'passed': _read(LISTENED, {'passed': []})['passed'],
            'picks': _read(PICKS, {}), 'cands': cands}


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *a):  # 소리 파일 요청마다 줄이 찍히지 않게
        pass

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')  # 다시 만든 소리가 바로 들리게
        super().end_headers()

    def do_GET(self):
        if self.path == '/':
            self.send_response(302)
            self.send_header('Location', '/scripts/voice/listen.html')
            self.end_headers()
            return
        if self.path == '/api/state':
            return self._json(200, state())
        return super().do_GET()

    def do_POST(self):
        try:
            n = int(self.headers.get('Content-Length') or 0)
            body = json.loads(self.rfile.read(n) or b'{}')
            if self.path == '/api/pass':
                add_pass(LISTENED, body.get('hash'))
            elif self.path == '/api/unpass':
                remove_pass(LISTENED, body.get('hash'))
            elif self.path == '/api/pick':
                item_id, variant, take = body.get('id'), body.get('variant'), body.get('take')
                set_pick(PICKS, f'{item_id}:{variant}', take)
                import build  # 고른 후보로 mp3 를 다시 굽는다 — 후보가 그대로면 VoiceStudio 없이 끝난다
                code = build.main(['--only', item_id])
                if code:
                    return self._json(500, {'error': 'build.py 가 실패했습니다 — 터미널을 보세요'})
            else:
                return self._json(404, {'error': '없는 주소'})
        except ValueError as ex:
            return self._json(400, {'error': str(ex)})
        return self._json(200, state())


def main():
    sys.path.insert(0, str(HERE))
    server = ThreadingHTTPServer(('127.0.0.1', PORT), partial(Handler, directory=str(ROOT)))
    print(f'듣기 점검: http://localhost:{PORT}/scripts/voice/listen.html  (끝내려면 Ctrl-C)')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
