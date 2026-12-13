/* —— 게임 상수 [순수] ——
   15단계, 목숨 2개, 문장마다 다시 듣기 1번. 단계가 오를수록 문장이 길어지고 소리가 조금 빨라진다. */

export const STAGES = 15;
export const MAX_LIVES = 2;
export const REPLAYS = 1; // 문장마다 다시 듣기 횟수
export const BOARD_SIZE = 10; // 순위판에 남기는 기록 수
export const NAME_MAX = 6; // 이름 글자 수
export const CORRECT_SHOW_MS = 2000; // 맞았을 때 정답을 보여 주는 시간
export const TEACHER_HOLD_MS = 3000; // 선생님 단추를 누르고 있어야 하는 시간

/** 단계별 한글 음절 수(공백·문장부호 빼고, 양끝 포함). SYLLABLES[0] 이 1단계. */
export const SYLLABLES = [
  [6, 8], [8, 10], [10, 12], [12, 15], [15, 18],
  [18, 21], [21, 24], [24, 27], [27, 30], [30, 33],
  [33, 36], [36, 39], [39, 41], [41, 43], [43, 45],
];

/** 재생 속도: 1단계 1.00 → 15단계 1.15(소수 둘째 자리). 재생할 때 preservesPitch = true. */
export function rate(stage) {
  return Math.round((1 + (0.15 * (stage - 1)) / (STAGES - 1)) * 100) / 100;
}
