// 사이트별 1분 사용법 영상(1920×1080, 30fps). 사이트 하나에 컴포지션 하나(Root.tsx).
//   고민 한 줄 → 사이트 이름 → 사용 순서 ①②③… → 꿀팁 → 마무리
// 장면 사이는 짧게 겹쳐 넘어간다(전체 소개 영상과 같은 방식).
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { useEffect, useState } from "react";
import { Audio } from "@remotion/media";
import { AbsoluteFill, continueRender, delayRender, Easing, Img, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import shotsRaw from "../../public/guides/guides.json";
import { SITES, type Site } from "../sites";
import { C, FONT, SiteIcon, enter, fontsReady } from "../theme";
import { GUIDES, type Scene } from "./guides";

const T = 12; // 장면 전환(프레임)
const LEN = { hook: 96, title: 126, step: 168, tip: 150, outro: 156 };

type Box = { x: number; y: number; w: number; h: number; text: string };
type Shot = { name: string; file: string; target?: Box; mark?: Box };
const SHOTS = shotsRaw as unknown as Record<string, Shot[]>;

function site(key: string): Site {
  const s = SITES.find((x) => x.key === key);
  if (!s) throw new Error(`'${key}' 사이트가 public/sites.json 에 없습니다.`);
  return s;
}

function shotOf(key: string, name: string): Shot {
  const s = SHOTS[key]?.find((x) => x.name === name);
  if (!s) throw new Error(`'${key}/${name}' 화면이 없습니다. node scripts/capture-guides.mjs ${key} 를 다시 돌리세요.`);
  return s;
}

/** 자막의 {btn} 을 찍을 때 읽은 단추 글자로 바꾼다. 단추가 없거나 글자가 길면 멈춘다. */
function fill(text: string, key: string, sc: Scene): string {
  if (!text.includes("{btn}")) return text;
  const box = shotOf(key, sc.shot).target ?? shotOf(key, sc.shot).mark;
  if (!box?.text) throw new Error(`'${key}/${sc.shot}' 자막에 {btn} 이 있는데, 찍을 때 읽은 단추 글자가 없습니다.`);
  if (box.text.length > 18) throw new Error(`'${key}/${sc.shot}' 단추 글자가 너무 깁니다: "${box.text}" — 자막에 {btn} 을 쓰지 마세요.`);
  return text.split("{btn}").join(box.text);
}

// 마무리 장면의 아이콘 줄과 'N 사이트를 한곳에서' — 모아보기(짬짬이.com)에 카드가 있는 곳만 센다.
// 손으로 '여덟'이라 적어 두었더니 사진이 들어와(2026-12-01) 아이콘은 아홉인데 글은 여덟이 되었다.
const ON_HOME = SITES.filter((x) => x.home !== false);
const KO_NUM: Record<number, string> = { 6: "여섯", 7: "일곱", 8: "여덟", 9: "아홉", 10: "열", 11: "열한", 12: "열두", 13: "열세", 14: "열네", 15: "열다섯" };
function homeCount(): string {
  const n = KO_NUM[ON_HOME.length];
  if (!n) throw new Error(`모아보기 사이트 수 ${ON_HOME.length} 를 우리말로 바꾸지 못했습니다 — KO_NUM 에 더하세요.`);
  return n;
}

export function guideLength(key: string) {
  const g = GUIDES[key];
  const n = 3 + g.steps.length + g.tips.length; // 고민·이름·마무리 + 장면들
  return LEN.hook + LEN.title + LEN.outro + g.steps.length * LEN.step + g.tips.length * LEN.tip - T * (n - 1);
}

// ── 장면 ──────────────────────────────────────────────────────────────

const Hook: React.FC<{ lines: [string, string]; s: Site }> = ({ lines, s }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.hero, fontFamily: FONT, color: "#fff", justifyContent: "center", alignItems: "center", gap: 36 }}>
      <div style={{ fontSize: 72, fontWeight: 700, color: "rgba(255,255,255,0.9)", ...enter(frame, 4) }}>{lines[0]}</div>
      <div
        style={{
          fontSize: 112,
          fontWeight: 900,
          color: s.key === "game" || s.key === "game3d" || s.key === "video" ? s.color : C.accent,
          letterSpacing: "-0.02em",
          ...enter(frame, 30, 20, 60),
          scale: interpolate(frame, [30, 50], [0.92, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        {lines[1]}
      </div>
    </AbsoluteFill>
  );
};

const Title: React.FC<{ s: Site }> = ({ s }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT, color: C.text, justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 44,
          scale: interpolate(frame, [0, 22], [0.62, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({ damping: 12 }),
            output: "perceptual-scale",
          }),
          opacity: interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" }),
        }}
      >
        <SiteIcon site={s.key} size={210} style={{ filter: "drop-shadow(0 14px 28px rgba(21,36,71,0.22))" }} />
        <span style={{ fontSize: 164, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1 }}>{s.name}</span>
      </div>
      <div style={{ fontSize: 64, fontWeight: 800, ...enter(frame, 20) }}>{s.line}</div>
      <div style={{ display: "flex", gap: 18, ...enter(frame, 36) }}>
        <Pill bg={s.color} fg={s.on}>
          {s.amt}
        </Pill>
        <Pill bg={C.tint} fg={C.muted}>
          {s.min}
        </Pill>
        <Pill bg={C.accentSoft} fg={C.accentText}>
          사용법 1분
        </Pill>
      </div>
    </AbsoluteFill>
  );
};

const Pill: React.FC<{ bg: string; fg: string; children: React.ReactNode }> = ({ bg, fg, children }) => (
  <span
    style={{
      background: bg,
      color: fg,
      fontSize: 44,
      fontWeight: 900,
      padding: "14px 36px",
      borderRadius: 999,
      whiteSpace: "nowrap",
      fontVariantNumeric: "tabular-nums",
    }}
  >
    {children}
  </span>
);

// 화면 틀: 1920 폭에서 1500 폭으로 띄운다(16:9 그대로). 아래 자막 띠가 남은 자리를 쓴다.
const FW = 1500;
const FH = Math.round((FW * 9) / 16); // 844
const FX = (1920 - FW) / 2;
const FY = 34;

/** 손가락(마우스) 모양 */
const Pointer: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.35))" }}>
    <path d="M5 2.5 19 12.6l-6.3 1.1 3.9 7.3-2.7 1.4-3.8-7.4L5 19.2z" fill="#fff" stroke={C.text} strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);

const Step: React.FC<{ k: string; sc: Scene; no: number | null; s: Site; len: number }> = ({ k, sc, no, s, len }) => {
  const frame = useCurrentFrame();
  const shot = shotOf(k, sc.shot);
  const box = shot.target ?? shot.mark;
  const press = Boolean(shot.target);

  // 누를 곳을 가운데로 살짝 당겨 보인다(작은 단추도 읽히게). 누를 곳이 없으면 천천히 조금만.
  const ZOOM_AT = [10, 52];
  // 작은 단추일수록 더 당긴다(폭이 화면의 20% 쯤 되게, 1.15~1.4배). 넓은 판은 조금만.
  const zoomTo = box ? (box.w > 0.5 || box.h > 0.5 ? 1.08 : Math.min(1.4, Math.max(1.15, 0.2 / box.w))) : 1.05;
  const z = box
    ? interpolate(frame, ZOOM_AT, [1, zoomTo], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) })
    : interpolate(frame, [0, len], [1, zoomTo]);
  const cx = box ? box.x + box.w / 2 : 0.5;
  const cy = box ? box.y + box.h / 2 : 0.5;

  // 손가락: 오른쪽 아래에서 들어와 누를 곳에 닿고(62), 딸깍(66)
  const CLICK = 66;
  const travel = interpolate(frame, [26, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const px = cx * FW + (1 - travel) * 260;
  const py = cy * FH + (1 - travel) * 200;
  const pressScale = interpolate(frame, [CLICK - 3, CLICK, CLICK + 6], [1, 0.82, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ripple = interpolate(frame, [CLICK, CLICK + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ring = interpolate(frame, [34, 48], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const glow = 0.5 + 0.5 * Math.sin(frame / 6);
  const PAD = 10;

  const title = fill(sc.title, k, sc);
  const sub = fill(sc.sub, k, sc);

  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT, color: C.text }}>
      <div
        style={{
          position: "absolute",
          left: FX,
          top: FY,
          width: FW,
          height: FH,
          borderRadius: 24,
          overflow: "hidden",
          background: C.panel,
          boxShadow: "0 24px 60px rgba(21, 36, 71, 0.18), 0 0 0 2px rgba(21, 36, 71, 0.06)",
        }}
      >
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${cx * 100}% ${cy * 100}%`, scale: String(z) }}>
          <Img src={staticFile(`guides/${k}/${shot.file}`)} style={{ width: "100%", height: "100%", display: "block" }} />
          {box ? (
            <div
              style={{
                position: "absolute",
                left: box.x * FW - PAD,
                top: box.y * FH - PAD,
                width: box.w * FW + PAD * 2,
                height: box.h * FH + PAD * 2,
                borderRadius: 18,
                border: `${5 / z}px solid ${C.accent}`,
                boxShadow: `0 0 0 ${(4 + 6 * glow) / z}px rgba(255,183,3,${0.25 + 0.3 * glow})`,
                opacity: ring,
              }}
            />
          ) : null}
          {press && box ? (
            <>
              <div
                style={{
                  position: "absolute",
                  left: cx * FW - 60,
                  top: cy * FH - 60,
                  width: 120,
                  height: 120,
                  borderRadius: "50%",
                  border: `${6 / z}px solid ${C.accent}`,
                  scale: String(0.3 + ripple * 1.2),
                  opacity: frame >= CLICK ? 1 - ripple : 0,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: px - 10 / z,
                  top: py - 6 / z,
                  scale: String(pressScale / z),
                  transformOrigin: "0 0",
                  opacity: interpolate(frame, [26, 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                }}
              >
                <Pointer size={92} />
              </div>
            </>
          ) : null}
        </div>
      </div>

      {/* 아래 자막 띠 */}
      <div
        style={{
          position: "absolute",
          left: FX,
          top: FY + FH + 26,
          width: FW,
          height: 1080 - (FY + FH + 26) - 24,
          display: "flex",
          alignItems: "center",
          gap: 30,
          ...enter(frame, 4, 16, 24),
        }}
      >
        {no === null ? (
          <span style={{ background: C.accent, color: C.text, fontSize: 40, fontWeight: 900, padding: "16px 30px", borderRadius: 999, whiteSpace: "nowrap" }}>
            꿀팁
          </span>
        ) : (
          <span
            style={{
              width: 104,
              height: 104,
              flex: "none",
              borderRadius: "50%",
              background: s.color,
              color: s.on,
              fontSize: 62,
              fontWeight: 900,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {no}
          </span>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <div style={{ fontSize: 62, fontWeight: 900, letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>{title}</div>
          <div style={{ fontSize: 36, fontWeight: 700, color: C.muted, whiteSpace: "nowrap" }}>{sub}</div>
        </div>
      </div>

      <Audio src={staticFile("sfx/whoosh.wav")} volume={0.25} />
      {press ? (
        <Sequence from={CLICK} layout="none">
          <Audio src={staticFile("sfx/mouse-click.wav")} volume={0.55} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};

const Outro: React.FC<{ s: Site }> = ({ s }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.hero, fontFamily: FONT, color: "#fff", justifyContent: "center", alignItems: "center", gap: 34 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 36,
          scale: interpolate(frame, [6, 26], [0.82, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({ damping: 14 }),
            output: "perceptual-scale",
          }),
          opacity: interpolate(frame, [6, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
        }}
      >
        <SiteIcon site={s.key} size={150} />
        <span style={{ fontSize: 140, fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 1.05 }}>{s.name}</span>
      </div>
      <div style={{ fontSize: 50, fontWeight: 800, color: C.accent, ...enter(frame, 24) }}>모두 무료 · 설치 없음 · 로그인 없음</div>

      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 40, ...enter(frame, 40) }}>
        <span style={{ fontSize: 38, fontWeight: 700, color: "rgba(255,255,255,0.75)" }}>{homeCount()} 사이트를 한곳에서</span>
        <span style={{ fontSize: 50, fontWeight: 900 }}>짬짬이.com</span>
      </div>
      <div style={{ display: "flex", gap: 18, ...enter(frame, 50) }}>
        {ON_HOME.map((x) => (
          <SiteIcon key={x.key} site={x.key} size={68} style={{ opacity: x.key === s.key ? 1 : 0.55 }} />
        ))}
      </div>

      <Sequence from={8} layout="none">
        <Audio src={staticFile("sfx/ding.wav")} volume={0.45} />
      </Sequence>
    </AbsoluteFill>
  );
};

// ── 한 편 ─────────────────────────────────────────────────────────────

export const GuideVideo: React.FC<{ siteKey: string }> = ({ siteKey }) => {
  const [handle] = useState(() => delayRender("글꼴 읽기"));
  useEffect(() => {
    fontsReady.then(() => continueRender(handle));
  }, [handle]);

  const s = site(siteKey);
  const g = GUIDES[siteKey];
  if (!g) throw new Error(`'${siteKey}' 의 자막이 src/guide/guides.ts 에 없습니다.`);
  const total = guideLength(siteKey);

  const scenes: { name: string; len: number; el: React.ReactNode }[] = [
    { name: "고민", len: LEN.hook, el: <Hook lines={g.hook} s={s} /> },
    { name: "이름", len: LEN.title, el: <Title s={s} /> },
    ...g.steps.map((sc, i) => ({ name: `${i + 1}. ${sc.shot}`, len: LEN.step, el: <Step k={siteKey} sc={sc} no={i + 1} s={s} len={LEN.step} /> })),
    ...g.tips.map((sc) => ({ name: `꿀팁 ${sc.shot}`, len: LEN.tip, el: <Step k={siteKey} sc={sc} no={null} s={s} len={LEN.tip} /> })),
    { name: "마무리", len: LEN.outro, el: <Outro s={s} /> },
  ];

  return (
    <AbsoluteFill style={{ background: C.bg, wordBreak: "keep-all" }}>
      <TransitionSeries>
        {scenes.flatMap((sc, i) => {
          const seq = (
            <TransitionSeries.Sequence key={sc.name} name={sc.name} durationInFrames={sc.len}>
              {sc.el}
            </TransitionSeries.Sequence>
          );
          if (i === scenes.length - 1) return [seq];
          const presentation = i === 0 || i === scenes.length - 2 ? fade() : slide({ direction: "from-right" });
          return [seq, <TransitionSeries.Transition key={`${sc.name}-t`} presentation={presentation} timing={linearTiming({ durationInFrames: T })} />];
        })}
      </TransitionSeries>
      {/* 배경음악(scripts/make-bgm.mjs) — 처음 0.5초 들어오고 마지막 1.5초 사라진다 */}
      <Audio
        src={staticFile("bgm.wav")}
        volume={(f) => interpolate(f, [0, 15, total - 45, total], [0, 0.95, 0.95, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
      />
    </AbsoluteFill>
  );
};
