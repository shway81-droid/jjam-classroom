/* —— 주제·상수 ——
   주제 목록·레벨·묶음·문항수 상수는 짬짬이 사진에서 그대로 가져온다(단일 출처).
   깜짝사진 전용 상수(라이브 채널·공개 방식)만 여기서 더한다. DOM 에 닿지 않는 순수 모듈. */

export {
  TOPICS, GROUPS, PROMPTS, LEVELS, LEVEL_LABEL, REVEAL_TOPICS, SET_SIZE, ROUND_SIZES,
  topicOf, promptOf,
} from '../../photo/js/topics.js';

// 교사 정답창과 묶는 라이브 채널 — 사진('jjam-photo:live')과 분리한다.
export const LIVE_CHANNEL = 'jjam-surprise:live';

// 공개 방식 — 설정(라운드) 단위 선택. 'mix' 는 문항별로 결정론적 랜덤(reveal.modeFor).
export const REVEAL_MODES = ['blur', 'tile', 'mix'];
