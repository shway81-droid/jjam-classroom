/* —— 주제·상수 ——
   주제 목록·레벨·묶음·문항수 상수는 짬짬이 사진에서 그대로 가져온다(단일 출처).
   열려라 사진 전용 상수(라이브 채널·공개 방식)만 여기서 더한다. DOM 에 닿지 않는 순수 모듈. */

import { TOPICS as PHOTO_TOPICS } from '../../js/topics.js';

export {
  GROUPS, PROMPTS, LEVELS, LEVEL_LABEL, REVEAL_TOPICS, SET_SIZE, ROUND_SIZES,
  topicOf, promptOf,
} from '../../js/topics.js';

// 열려라 사진에서만 빼는 주제 — 과자·아이스크림은 상품 사진이라 이름을 흐리게 가려 두어,
// 조금씩 공개하는 놀이에는 맞지 않는다(2026-12-07). 짬짬이 사진에는 그대로 있다.
export const LEFT_OUT = ['과자', '아이스크림'];

// 열려라 사진의 주제 — 사진의 주제에서 LEFT_OUT 만 뺀다(순서는 그대로).
export const TOPICS = PHOTO_TOPICS.filter((t) => !LEFT_OUT.includes(t.label));

// 교사 정답창과 묶는 라이브 채널 — 사진('jjam-photo:live')과 분리한다.
export const LIVE_CHANNEL = 'jjam-surprise:live';

// 공개 방식 — 설정(라운드) 단위 선택. 'mix' 는 문항별로 결정론적 랜덤(reveal.modeFor).
export const REVEAL_MODES = ['blur', 'tile', 'mix'];
