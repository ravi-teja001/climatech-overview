/**
 * Agroforestry map UI — light/dark chrome aligned with `agroOverviewTheme` (insights page).
 * Leaflet district rings (blue / green / red hub) stay as defined in MapView.jsx.
 */
import { AGRO_GREEN, AGRO_OVERVIEW_DARK } from "./agroOverviewTheme";

/** Same as insights dark `theme.pageBg` */
export const AGRO_MAP_DARK_PAGE_BG = AGRO_GREEN[950];
/** Same as insights dark analytics card + header bar */
export const AGRO_MAP_DARK_SURFACE = AGRO_GREEN[900];
/** Lime accent for breadcrumbs, stats, buttons (insights `theme.forest` in dark). */
export const AGRO_MAP_DARK_ACCENT = AGRO_OVERVIEW_DARK.forest;
export const AGRO_MAP_DARK_BORDER = AGRO_GREEN[800];
export const AGRO_MAP_DARK_EDGE = AGRO_OVERVIEW_DARK.analyticsBorder;

export const AGRO_MAP_FOREST = "#1A4D2E";
/** L0 canvas plantation dots (readable on satellite light & dark basemap). */
export const AGRO_L0_DOT_FILL = "#2e7d63";
export const AGRO_L0_DOT_STROKE = "#ffffff";