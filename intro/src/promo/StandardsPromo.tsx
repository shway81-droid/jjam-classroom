// '수업 주제로 찾기' 소개 영상(1920×1080, 30fps, 약 35초).
// 학급 대시보드 소개 영상(youtu.be/d3hjqBuilb4)과 같은 모양이다:
//   말풍선 고민 → 떠다니는 낱말 카드 위 이름 → 기기 테두리 속 실제 화면 + 아래 큰 자막(알약 + 강조 글자)
//   → 남색 바탕으로 바뀌어 숫자 세기 → 남색 마무리(두 줄 + 이름 + 주소 + 알약 셋)
// 화면은 scripts/capture-promo-standards.mjs 가 찍은 것(public/promo/standards/), 숫자는 거기서 센 data.json 이다.
import { Audio } from "@remotion/media";
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import shotsRaw from "../../public/promo/standards/shots.json";
import dataRaw from "../../public/promo/standards/data.json";
import { FONT, SiteIcon, fontsReady } from "../theme";

type Box = { x: number; y: number; w: number; h: number };
const SHOTS = shotsRaw as Record<string, { file: string; target?: Box }>;
const DATA = dataRaw as { topics: number; fit: number; series: number; chips: string[] };

const INK = "#152447";
const BLUE = "#2F6BEA";
const SKY = "#8DB4FF";
const RED = "#E5383B";
const NAVY_BG = "radial-gradient(120% 90% at 50% 45%, #1C3A72 0%, #12285A 45%, #0C1C42 100%)";
const T = 12;

const LEN = { hook: 156, title: 120, step: 120, count: 132, outro: 162 };
const STEPS = ["grade", "topic", "fit", "open", "search"] as const;
export const PROMO_STANDARDS_LEN = LEN.hook + LEN.title + LEN.step * STEPS.length + LEN.count + LEN.outro - T * (STEPS.length + 3);

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

function pop(frame: number, at: number, fps: number) {
  return spring({ frame: frame - at, fps, config: { damping: 12, stiffness: 170, mass: 0.7 } });
}

// ── 바탕 ──────────────────────────────────────────────────────────────

const LightBg: React.FC = () => {
  const f = useCurrentFrame();
  const blob = (x: number, y: number, r: number, c: string, k: number) => (
    <div
      style={{
        position: "absolute",
        left: x + Math.sin((f + k * 40) / 70) * 40,
        top: y + Math.cos((f + k * 40) / 80) * 30,
        width: r,
        height: r,
        borderRadius: "50%",
        background: c,
        filter: "blur(90px)",
      }}
    />
  );
  return (
    <AbsoluteFill style={{ background: "#F1F4FB", overflow: "hidden" }}>
      {blob(-120, 120, 620, "rgba(150, 180, 240, 0.35)", 0)}
      {blob(1300, -80, 640, "rgba(170, 195, 245, 0.35)", 1)}
      {blob(700, 640, 700, "rgba(190, 205, 245, 0.30)", 2)}
    </AbsoluteFill>
  );
};

const DarkBg: React.FC = () => <AbsoluteFill style={{ background: NAVY_BG }} />;

// ── 조각 ──────────────────────────────────────────────────────────────

/** 기기 테두리 속 화면. 짚을 곳(target) 쪽으로 천천히 다가간다. */
const Device: React.FC<{ shot: string; width: number; zoom?: [number, number]; len: number; ring?: number }> = ({ shot, width, zoom = [1, 1.08], len, ring }) => {
  const f = useCurrentFrame();
  const s = SHOTS[shot];
  if (!s) throw new Error(`public/promo/standards/shots.json 에 '${shot}' 이 없습니다. node scripts/capture-promo-standards.mjs 를 다시 돌리세요.`);
  const t = s.target;
  const ox = t ? (t.x + t.w / 2) * 100 : 50;
  const oy = t ? (t.y + t.h / 2) * 100 : 50;
  const z = interpolate(f, [0, len], zoom, clamp);
  const border = Math.round(width * 0.014);
  const h = Math.round((width - border * 2) * (9 / 16)) + border * 2;
  const ringOn = ring !== undefined && t;
  const r = ringOn ? pop(f, ring, 30) : 0;
  return (
    <div
      style={{
        width,
        height: h,
        borderRadius: border * 2.2,
        background: "#16213D",
        padding: border,
        boxShadow: "0 40px 90px rgba(18, 34, 80, 0.30), 0 6px 18px rgba(18, 34, 80, 0.18)",
      }}
    >
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: border * 1.2, overflow: "hidden", background: "#fff" }}>
        <div style={{ position: "absolute", inset: 0, scale: String(z), transformOrigin: `${ox}% ${oy}%` }}>
          <Img src={staticFile(`promo/standards/${s.file}`)} style={{ width: "100%", height: "100%", display: "block" }} />
          {ringOn ? (
            <div
              style={{
                position: "absolute",
                left: `${t.x * 100}%`,
                top: `${t.y * 100}%`,
                width: `${t.w * 100}%`,
                height: `${t.h * 100}%`,
                borderRadius: 18,
                boxShadow: `0 0 0 ${6 * r}px #FFB703, 0 0 0 ${16 * r}px rgba(255, 183, 3, 0.28)`,
                opacity: r,
              }}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
};

/** 아래 큰 자막: 파란 알약 + 굵은 글자(강조 부분은 색) */
const Caption: React.FC<{ pill: string; text: string; hi: string; dark?: boolean; at?: number }> = ({ pill, text, hi, dark, at = 8 }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [at, at + 14], [0, 1], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) });
  const [a, b] = text.split("{hi}");
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 52, display: "flex", justifyContent: "center", alignItems: "center", gap: 22, opacity: t, translate: `0px ${(1 - t) * 30}px` }}>
      <span style={{ fontSize: 30, fontWeight: 800, color: "#fff", background: BLUE, padding: "8px 22px", borderRadius: 999 }}>{pill}</span>
      <span style={{ fontSize: 70, fontWeight: 900, letterSpacing: "-0.03em", color: dark ? "#fff" : INK }}>
        {a}
        <span style={{ color: dark ? SKY : BLUE }}>{hi}</span>
        {b}
      </span>
    </div>
  );
};

/** 말풍선 */
const Bubble: React.FC<{ text: string; x: number; y: number; at: number; tone: "navy" | "white" | "blue" | "red"; tail: "left" | "right"; rot?: number }> = ({ text, x, y, at, tone, tail, rot = 0 }) => {
  const f = useCurrentFrame();
  const p = pop(f, at, 30);
  const bg = { navy: INK, white: "#fff", blue: BLUE, red: RED }[tone];
  const fg = tone === "white" ? INK : "#fff";
  return (
    <div style={{ position: "absolute", left: x, top: y + Math.sin((f + at) / 22) * 5, scale: String(p), opacity: Math.min(1, p * 1.5), rotate: `${rot}deg`, transformOrigin: tail === "left" ? "15% 100%" : "85% 100%" }}>
      <div style={{ position: "relative", background: bg, color: fg, fontSize: 46, fontWeight: 900, padding: "22px 36px", borderRadius: 34, boxShadow: "0 18px 40px rgba(18, 34, 80, 0.20)", whiteSpace: "nowrap", letterSpacing: "-0.02em" }}>
        {text}
        <div style={{ position: "absolute", bottom: -14, [tail]: 46, width: 30, height: 30, background: bg, rotate: "45deg", borderRadius: 4 }} />
      </div>
    </div>
  );
};

/** 떠다니는 낱말 카드 */
const Chip: React.FC<{ text: string; x: number; y: number; rot: number; at: number; blue?: boolean; size?: number }> = ({ text, x, y, rot, at, blue, size = 34 }) => {
  const f = useCurrentFrame();
  const p = pop(f, at, 30);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y + Math.sin((f + x) / 30) * 8,
        rotate: `${rot}deg`,
        scale: String(0.6 + 0.4 * p),
        opacity: Math.min(1, p),
        background: blue ? BLUE : "#fff",
        color: blue ? "#fff" : INK,
        fontSize: size,
        fontWeight: 800,
        padding: "16px 28px",
        borderRadius: 18,
        boxShadow: "0 16px 34px rgba(18, 34, 80, 0.16)",
        whiteSpace: "nowrap",
      }}
    >
      {text}
    </div>
  );
};

// ── 장면 ──────────────────────────────────────────────────────────────

const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const d = pop(f, 0, 30);
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <LightBg />
      <div style={{ position: "absolute", left: 960 - 450, top: 170, scale: String(0.85 + 0.15 * d), opacity: d }}>
        <Device shot="home" width={900} zoom={[1, 1.05]} len={LEN.hook} />
      </div>
      <Bubble text="분수 배울 땐 뭐 하지?" x={90} y={120} at={18} tone="navy" tail="right" rot={-3} />
      <Bubble text="직육면체 게임 있었나?" x={1390} y={110} at={30} tone="white" tail="left" rot={2} />
      <Bubble text="독도 퀴즈는 어디에?" x={110} y={520} at={42} tone="blue" tail="right" rot={2} />
      <Bubble text="짬짬이가 몇 개더라…" x={1400} y={500} at={54} tone="red" tail="left" rot={-3} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 800, textAlign: "center", fontSize: 92, fontWeight: 900, letterSpacing: "-0.03em", color: INK, ...(() => {
        const t = interpolate(f, [74, 90], [0, 1], clamp);
        return { opacity: t, translate: `0px ${(1 - t) * 30}px` };
      })() }}>
        짬짬이가 <span style={{ color: RED }}>너무 많아졌어요</span>
      </div>
      {[18, 30, 42, 54].map((at) => (
        <Sequence key={at} from={at} layout="none">
          <Audio src={staticFile("sfx/mouse-click.wav")} volume={0.35} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const CHIP_POS: [number, number, number][] = [
  [130, 120, -8], [520, 70, 5], [1150, 60, -4], [1530, 150, 7],
  [60, 430, 6], [1600, 420, -6], [120, 760, -5], [480, 880, 6],
  [1180, 890, -7], [1560, 740, 5], [880, 40, 3], [820, 930, -3],
  [330, 300, 4], [1420, 300, -5],
];

const Title: React.FC = () => {
  const f = useCurrentFrame();
  const t = pop(f, 6, 30);
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <LightBg />
      {DATA.chips.slice(0, CHIP_POS.length).map((c, i) => (
        <Chip key={c} text={c} x={CHIP_POS[i][0]} y={CHIP_POS[i][1]} rot={CHIP_POS[i][2]} at={i * 3} blue={i % 4 === 1} size={i % 3 === 0 ? 36 : 30} />
      ))}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 26 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 36, scale: String(0.8 + 0.2 * t), opacity: t }}>
          <SiteIcon site="standards" size={170} style={{ borderRadius: 40, boxShadow: "0 20px 44px rgba(18, 34, 80, 0.25)" }} />
          <span style={{ fontSize: 150, fontWeight: 900, letterSpacing: "-0.04em", color: INK }}>수업 주제로 찾기</span>
        </div>
        <div style={{ fontSize: 58, fontWeight: 800, color: BLUE, opacity: interpolate(f, [22, 36], [0, 1], clamp) }}>학년·과목을 고르면 딱 맞는 짬짬이가</div>
      </AbsoluteFill>
      <Sequence from={4} layout="none">
        <Audio src={staticFile("sfx/whoosh.wav")} volume={0.35} />
      </Sequence>
    </AbsoluteFill>
  );
};

const STEP_TEXT: Record<(typeof STEPS)[number], { pill: string; text: string; hi: string; dark?: boolean; second?: string }> = {
  grade: { pill: "학년 · 과목", text: "학년 고르고 {hi}", hi: "과목 고르고", second: "subject" },
  topic: { pill: "수업 주제", text: "오늘 배우는 주제를 {hi}", hi: "톡" },
  fit: { pill: "딱 맞아요", text: "{hi}가 바로 나와요", hi: "딱 맞는 짬짬이" },
  open: { pill: "바로 시작", text: "누르면 그 활동이 {hi}", hi: "곧장 열려요" },
  search: { pill: "낱말 찾기", text: "분수·독도, {hi}", hi: "낱말로도 찾아요", dark: true },
};

const Step: React.FC<{ k: (typeof STEPS)[number] }> = ({ k }) => {
  const f = useCurrentFrame();
  const st = STEP_TEXT[k];
  const half = Math.round(LEN.step / 2);
  const swap = st.second ? interpolate(f, [half - 6, half + 6], [0, 1], clamp) : 0;
  const W = 1480;
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      {st.dark ? <DarkBg /> : <LightBg />}
      <div style={{ position: "absolute", left: (1920 - W) / 2, top: 40 }}>
        <div style={{ opacity: 1 - swap }}>
          <Device shot={k} width={W} len={st.second ? half : LEN.step} ring={st.second ? 22 : 30} zoom={[1, 1.1]} />
        </div>
        {st.second ? (
          <div style={{ position: "absolute", inset: 0, opacity: swap }}>
            <Sequence from={half} layout="none">
              <Device shot={st.second} width={W} len={half} ring={18} zoom={[1, 1.1]} />
            </Sequence>
          </div>
        ) : null}
      </div>
      <Caption pill={st.pill} text={st.text} hi={st.hi} dark={st.dark} />
      <Audio src={staticFile("sfx/whoosh.wav")} volume={0.2} />
      <Sequence from={st.second ? 22 : 30} layout="none">
        <Audio src={staticFile("sfx/mouse-click.wav")} volume={0.5} />
      </Sequence>
      {st.second ? (
        <Sequence from={half + 18} layout="none">
          <Audio src={staticFile("sfx/mouse-click.wav")} volume={0.5} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};

const Count: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [10, 70], [0, DATA.topics], { ...clamp, easing: (x) => 1 - Math.pow(1 - x, 3) }));
  const grid = Array.from({ length: 24 }, (_, i) => DATA.chips[i % DATA.chips.length]);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, overflow: "hidden" }}>
      <DarkBg />
      <div
        style={{
          position: "absolute",
          left: -200,
          top: -120,
          width: 2400,
          display: "grid",
          gridTemplateColumns: "repeat(6, 1fr)",
          gap: 28,
          transform: `perspective(1600px) rotateX(38deg) rotateZ(-14deg) translateY(${-f * 1.2}px)`,
          opacity: 0.5,
        }}
      >
        {grid.map((c, i) => (
          <div key={i} style={{ background: i % 3 === 1 ? BLUE : "rgba(255,255,255,0.85)", color: i % 3 === 1 ? "#fff" : INK, fontSize: 44, fontWeight: 800, padding: "42px 30px", borderRadius: 22, whiteSpace: "nowrap", overflow: "hidden" }}>
            {c}
          </div>
        ))}
      </div>
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", background: "radial-gradient(50% 45% at 50% 50%, rgba(12,28,66,0.85) 0%, rgba(12,28,66,0) 100%)" }}>
        <div style={{ fontSize: 60, fontWeight: 800, color: "#fff", opacity: interpolate(f, [0, 10], [0, 1], clamp) }}>골라 둔 수업 주제</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14, color: "#fff" }}>
          <span style={{ fontSize: 300, fontWeight: 900, color: SKY, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{n}</span>
          <span style={{ fontSize: 110, fontWeight: 900 }}>개</span>
        </div>
        <div style={{ marginTop: 26, fontSize: 48, fontWeight: 700, color: "rgba(255,255,255,0.85)", opacity: interpolate(f, [70, 84], [0, 1], clamp) }}>
          짬짬이 {DATA.series}개 시리즈에서 딱 맞는 활동을 이어 두었어요
        </div>
      </AbsoluteFill>
      <Sequence from={70} layout="none">
        <Audio src={staticFile("sfx/ding.wav")} volume={0.4} />
      </Sequence>
    </AbsoluteFill>
  );
};

const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const a = pop(f, 4, 30);
  const b = pop(f, 26, 30);
  const c = interpolate(f, [44, 58], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, justifyContent: "center", alignItems: "center" }}>
      <DarkBg />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 18 }}>
        <div style={{ textAlign: "center", fontSize: 96, fontWeight: 900, lineHeight: 1.18, letterSpacing: "-0.03em", color: "#fff", opacity: a, scale: String(0.9 + 0.1 * a) }}>
          짬짬이가 많아도,
          <br />
          <span style={{ color: SKY }}>오늘 수업에 딱 맞게</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 46, opacity: b, scale: String(0.9 + 0.1 * b) }}>
          <SiteIcon site="standards" size={104} style={{ borderRadius: 26, boxShadow: "0 0 0 3px rgba(255,255,255,0.9)" }} />
          <span style={{ fontSize: 92, fontWeight: 900, color: "#fff", letterSpacing: "-0.03em" }}>수업 주제로 찾기</span>
        </div>
        <div style={{ fontSize: 40, fontWeight: 700, color: "rgba(255,255,255,0.85)", opacity: b }}>짬짬이.com/standards.html</div>
        <div style={{ display: "flex", gap: 18, marginTop: 18, opacity: c, translate: `0px ${(1 - c) * 20}px` }}>
          {["모두 무료", "설치 없음", "로그인 없음"].map((x) => (
            <span key={x} style={{ fontSize: 36, fontWeight: 800, color: "#fff", padding: "12px 30px", borderRadius: 999, background: "rgba(255,255,255,0.12)", boxShadow: "inset 0 0 0 2px rgba(255,255,255,0.35)" }}>
              {x}
            </span>
          ))}
        </div>
      </AbsoluteFill>
      <Sequence from={24} layout="none">
        <Audio src={staticFile("sfx/ding.wav")} volume={0.45} />
      </Sequence>
    </AbsoluteFill>
  );
};

// ── 한 편 ─────────────────────────────────────────────────────────────

export const StandardsPromo: React.FC = () => {
  const [handle] = useState(() => delayRender("글꼴 읽기"));
  useEffect(() => {
    fontsReady.then(() => continueRender(handle));
  }, [handle]);
  const { durationInFrames: total } = useVideoConfig();

  const scenes: { name: string; len: number; el: React.ReactNode }[] = [
    { name: "고민", len: LEN.hook, el: <Hook /> },
    { name: "이름", len: LEN.title, el: <Title /> },
    ...STEPS.map((k) => ({ name: k, len: LEN.step, el: <Step k={k} /> })),
    { name: "숫자", len: LEN.count, el: <Count /> },
    { name: "마무리", len: LEN.outro, el: <Outro /> },
  ];

  return (
    <AbsoluteFill style={{ background: "#F1F4FB", wordBreak: "keep-all" }}>
      <TransitionSeries>
        {scenes.flatMap((sc, i) => {
          const seq = (
            <TransitionSeries.Sequence key={sc.name} name={sc.name} durationInFrames={sc.len}>
              {sc.el}
            </TransitionSeries.Sequence>
          );
          if (i === scenes.length - 1) return [seq];
          return [seq, <TransitionSeries.Transition key={`${sc.name}-t`} presentation={fade()} timing={linearTiming({ durationInFrames: T })} />];
        })}
      </TransitionSeries>
      <Audio
        src={staticFile("bgm.wav")}
        volume={(fr) => interpolate(fr, [0, 15, total - 45, total], [0, 0.9, 0.9, 0], clamp)}
      />
    </AbsoluteFill>
  );
};
