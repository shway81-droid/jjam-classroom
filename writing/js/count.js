/* 짬짬이 글쓰기 — 글자 수와 '쓰는 중' 판정 (순수 함수)

   chars(text)     공백·줄바꿈을 뺀 글자 수. 같은 글자를 이어 치면 3자까지만 센다(ㅋㅋㅋㅋㅋ → 3).
   classify(...)   입력 하나가 '쓰는 중'인지 —
     'paste'    붙여넣기·끌어다 놓기 (app.js 가 막고 "직접 써요"를 띄운다)
     'ignore'   글자는 늘었는데 세는 글자 수가 그대로다 = 띄어쓰기·줄바꿈만, 또는 같은 글자 넷째부터
     'compose'  한글 조합 중 (자음·모음을 누르는 중) — 쓰는 중으로 친다
     'write'    글이 바뀐다 (늘거나, 고치거나, 지움 — 고치는 것도 쓰기다) */

export function chars(text) {
  const s = String(text || '').replace(/\s+/gu, '');
  let n = 0;
  let prev = '';
  let run = 0;
  for (const ch of s) {
    run = ch === prev ? run + 1 : 1;
    prev = ch;
    if (run <= 3) n += 1;
  }
  return n;
}

export function classify(prev, next, inputType, isComposing) {
  if (inputType === 'insertFromPaste' || inputType === 'insertFromDrop') return 'paste';
  const a = String(prev || '');
  const b = String(next || '');
  if (a === b) return 'ignore';
  if (b.length > a.length && chars(b) <= chars(a)) return 'ignore';
  return isComposing ? 'compose' : 'write';
}
