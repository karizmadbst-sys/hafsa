export type Language = "en" | "ar";

export type SceneId =
  | "intro"
  | "rose"
  | "book"
  | "cinema"
  | "birthday"
  | "envelope"
  | "sanctuary"
  | "studio";

export type CinemaSceneId =
  | "sakura"
  | "moonlight"
  | "dance"
  | "wish"
  | "umbrella"
  | "fireworks";

export interface CinemaSceneMeta {
  id: CinemaSceneId;
  index: number;
  shortEn: string;
  shortAr: string;
  titleEn: string;
  titleAr: string;
  captionEn: string;
  captionAr: string;
  lines: Array<{ en: string; ar: string }>;
  durationSec: number;
  accentHex: string;
}

export interface BookPageData {
  id: number;
  chapterLabelEn: string;
  chapterLabelAr: string;
  titleEn: string;
  titleAr: string;
  bodyEn: string;
  bodyAr: string;
  footnoteEn: string;
  footnoteAr: string;
  imageUrl: string;
  imageAlt: string;
}

export interface ClickHeart {
  id: number;
  x: number;
  y: number;
  dx: number;
  rot: number;
  color: string;
  size: number;
}
