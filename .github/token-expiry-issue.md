만료되면 `발행 신호 보내기` 가 실패해서 **머지해도 즉시 발행되지 않습니다.**
다만 **사이트가 죽지는 않습니다** — 각 발행 저장소의 하루 한 번 크론(KST 새벽
4시대)이 안전망으로 남아, 반영이 최대 하루 늦어질 뿐입니다.

## 새로 발급하는 법 (10분이면 됩니다 — 1번부터 차례로)

1. GitHub 오른쪽 위 내 사진 → **Settings** → 왼쪽 맨 아래 **Developer settings** →
   **Personal access tokens** → **Fine-grained tokens** → **`jjam-classroom-publish`** 를 누릅니다.
2. **Regenerate token** → 만료일(Expiration)을 고릅니다(1년이면 내년 이맘때 다시 알림이 옵니다).
   **이 순간 옛 토큰은 바로 못 쓰게 되니** 6번까지 이어서 하세요.
   (토큰이 아예 없으면 **Generate new token** 으로 새로 만들고, Token name 은 `jjam-classroom-publish`,
   Resource owner 는 `__OWNER__` 로 합니다.)
3. **Repository access**: **Only select repositories** → 발행 저장소가 모두 들어 있는지 봅니다.
   __REPOS__
   (하나라도 빠지면 그 사이트만 신호를 못 받아 하루씩 늦게 반영됩니다.
   `jjam-classroom` 은 넣지 않습니다 — 여기서 나가 저기를 두드리는 용도입니다)
4. **Repository permissions** → **Contents: Read and write** (나머지는 No access)
5. 맨 아래 **Regenerate token**(또는 Generate token) → 나온 문자열을 **복사**합니다. 이 화면을 벗어나면 다시 볼 수 없습니다.
6. 이 저장소(`jjam-classroom`) → **Settings** → **Secrets and variables** → **Actions** →
   `PUBLISH_TOKEN` 옆 연필(**Update**) → 붙여넣고 저장합니다.
7. **확인**: 이 저장소 **Actions** 탭 →
   - `발행 신호 보내기` → **Run workflow** → 초록불이면 발행 저장소 모두에 신호가 갑니다.
   - `발행 토큰 만료 확인` → **Run workflow** → 여유와 저장소 목록이 확인되면 **이 이슈는 자동으로 닫힙니다.**

<sub>이 이슈는 `.github/workflows/token-expiry.yml` 이 매주 월요일에 확인해
갱신하고, 해결될 때까지 매주 댓글(메일)로 다시 알립니다. 본문 틀은 `.github/token-expiry-issue.md`,
저장소 목록은 명부 `scripts/sites.mjs` 에서 채웁니다.</sub>
