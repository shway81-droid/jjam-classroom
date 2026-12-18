/* ===================================================================
   한국 교실에서 재생되는가 — YouTube Data API 응답을 판정한다 (2026-12-18)
   ===================================================================
   check-sources.mjs 의 oEmbed 조회는 삭제·비공개는 잡지만 아래는 못 잡는다.
   oEmbed 가 200 을 돌려줘도 교실에서는 "볼 수 없는 영상"이 뜬다.

     · 나라 제한   regionRestriction — 한국이 빠졌거나 막혀 있다
     · 연령 제한   ytAgeRestricted — 로그인 없는 퍼가기 창에서는 재생되지 않는다
     · 퍼가기 막힘  embeddable: false — 유튜브에서는 되지만 짬짬이 영상 창에서는 안 된다

   왜 화면을 열어 보지 않고 API 로 묻나:
   점검 컴퓨터(GitHub Actions·클라우드)는 모두 국외에 있다. 2026-12-15 점검에서
   국외 브라우저로 연 디즈니 단편(JbT31Vmvat0)이 "이 국가에서 볼 수 없음"으로 나왔는데,
   이 영상의 공개 국가 목록은 ['KR'] 하나다 — 한국 전용이라 교실에서는 잘 나온다.
   화면으로 판정하면 이런 영상을 고장으로 잘못 본다. API 는 어느 나라에서 물어도
   "어느 나라에 열려 있는가"를 똑같이 알려 준다.

   이 파일은 판정만 한다(네트워크 없음) — playable.test.mjs 가 시험한다.
   =================================================================== */

export const COUNTRY = 'KR';

// videos.list 한 번에 50개까지. 필요한 칸만 받는다(fields).
export const API_URL = 'https://www.googleapis.com/youtube/v3/videos';
export const API_FIELDS =
  'items(id,status(privacyStatus,uploadStatus,embeddable),contentDetails(regionRestriction,contentRating/ytRating))';

/**
 * videos.list 의 item 하나(없으면 undefined) → 교실에서 재생이 안 되는 까닭들(빈 배열이면 정상)
 */
export function playIssues(item, country = COUNTRY) {
  if (!item) return ['삭제되었거나 비공개입니다 (유튜브가 영상을 돌려주지 않음)'];
  const out = [];
  const st = item.status || {};
  const cd = item.contentDetails || {};

  if (st.privacyStatus === 'private') out.push('비공개로 바뀌었습니다');
  if (['deleted', 'failed', 'rejected'].includes(st.uploadStatus)) {
    out.push(`유튜브에서 내려갔습니다 (uploadStatus: ${st.uploadStatus})`);
  }
  if (st.embeddable === false) out.push('퍼가기가 막혀 짬짬이 영상 창에서 재생되지 않습니다');

  const rr = cd.regionRestriction;
  if (rr) {
    if (Array.isArray(rr.allowed) && !rr.allowed.includes(country)) {
      out.push(`한국에서 볼 수 없습니다 (공개 국가: ${rr.allowed.length ? rr.allowed.slice(0, 8).join(',') + (rr.allowed.length > 8 ? ' …' : '') : '없음'})`);
    }
    if (Array.isArray(rr.blocked) && rr.blocked.includes(country)) {
      out.push('한국에서 볼 수 없습니다 (한국이 차단 목록에 있음)');
    }
  }

  if (cd.contentRating?.ytRating === 'ytAgeRestricted') {
    out.push('연령 제한 영상이라 로그인 없이는 재생되지 않습니다');
  }
  return out;
}
