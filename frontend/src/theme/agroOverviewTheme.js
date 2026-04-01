/**
 * Agroforestry (coconut) insights — nature-inspired green scale (50→950).
 */

export const AGRO_GREEN = {
  50: "#F2FAEB",
  100: "#E1F4D3",
  200: "#C5EAAC",
  300: "#A0DB7B",
  400: "#7FC952",
  500: "#5FAF33",
  600: "#488B25",
  700: "#396A21",
  800: "#30551F",
  900: "#223A18",
  950: "#13270C",
};

export const AGRO_OVERVIEW = {
  pageBg: AGRO_GREEN[50],
  ink: AGRO_GREEN[950],
  inkMuted: AGRO_GREEN[700],
  surface: "#ffffff",
  border: AGRO_GREEN[200],
  borderStrong: AGRO_GREEN[300],
  forest: AGRO_GREEN[600],
  forestHover: AGRO_GREEN[700],
  forestSoft: "rgba(95, 175, 51, 0.16)",
  /** Dark panels behind pie charts */
  analyticsBg: AGRO_GREEN[950],
  analyticsBorder: "rgba(197, 234, 172, 0.28)",
  analyticsSubtitle: AGRO_GREEN[100],
  analyticsAccent: AGRO_GREEN[400],
  kpiTooltipValue: AGRO_GREEN[600],
  cardShadow: "0 4px 24px rgba(34, 58, 24, 0.08)",
  cardShadowHover: "0 8px 32px rgba(34, 58, 24, 0.14)",
  headerRing: AGRO_GREEN[200],
  /** Pie slices: light → dark (smallest → largest share) */
  pieBlueRamp: [
    AGRO_GREEN[50],
    AGRO_GREEN[100],
    AGRO_GREEN[200],
    AGRO_GREEN[300],
    AGRO_GREEN[400],
    AGRO_GREEN[500],
    AGRO_GREEN[600],
    AGRO_GREEN[700],
    AGRO_GREEN[800],
    AGRO_GREEN[900],
    AGRO_GREEN[950],
  ],
};

/** Dark mode overrides (same scale, inverted roles). */
export const AGRO_OVERVIEW_DARK = {
  pageBg: AGRO_GREEN[950],
  ink: AGRO_GREEN[50],
  inkMuted: AGRO_GREEN[200],
  border: AGRO_GREEN[800],
  borderStrong: AGRO_GREEN[700],
  forest: AGRO_GREEN[400],
  forestHover: AGRO_GREEN[300],
  forestSoft: "rgba(127, 201, 82, 0.18)",
  analyticsBg: AGRO_GREEN[900],
  analyticsBorder: "rgba(160, 219, 123, 0.22)",
  analyticsSubtitle: AGRO_GREEN[200],
  analyticsAccent: AGRO_GREEN[300],
  kpiTooltipValue: AGRO_GREEN[400],
  cardShadow: "0 4px 24px rgba(0, 0, 0, 0.35)",
  cardShadowHover: "0 8px 32px rgba(0, 0, 0, 0.45)",
  headerRing: AGRO_GREEN[800],
};
