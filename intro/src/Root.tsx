import { Composition } from "remotion";
import { INTRO_LEN, IntroVideo } from "./IntroVideo";
import { GuideVideo, guideLength } from "./guide/GuideVideo";
import { GUIDES } from "./guide/guides";
import { PROMO_STANDARDS_LEN, StandardsPromo } from "./promo/StandardsPromo";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="IntroVideo" component={IntroVideo} durationInFrames={INTRO_LEN} fps={30} width={1920} height={1080} />
    {/* 사이트별 1분 사용법 영상 — Guide-game, Guide-quiz … */}
    {Object.keys(GUIDES).map((key) => (
      <Composition
        key={key}
        id={`Guide-${key}`}
        component={GuideVideo}
        defaultProps={{ siteKey: key }}
        durationInFrames={guideLength(key)}
        fps={30}
        width={1920}
        height={1080}
      />
    ))}
    {/* 수업 주제로 찾기 소개 영상(학급 대시보드 소개 영상과 같은 모양) — scripts/capture-promo-standards.mjs 로 찍은 화면 */}
    <Composition id="Promo-standards" component={StandardsPromo} durationInFrames={PROMO_STANDARDS_LEN} fps={30} width={1920} height={1080} />
  </>
);
