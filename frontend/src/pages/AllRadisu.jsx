import React, {
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Circle,
  CircleMarker,
  Tooltip,
  Popup,
  useMap,
  Marker,
  Polyline,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User, LogOut, ArrowLeft, Loader2 } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import BrandLogo from "@/components/BrandLogo";
import {
  getVarriTotalRecordCount,
  getAgroforestryTotalRecordCount,
  getBiocharStatsByState,
  getBiodigesterStatsByState,
  readCachedDashboardStats,
  AGRO_UNSPECIFIED_DISTRICT,
  AGRO_OTHER_DISTRICTS_BUCKET,
  PROJECT_TYPES,
} from "@/data/supabaseApi";
import {
  BIO_GAS_RAJASTHAN_TOTAL,
  BIO_GAS_RAJASTHAN_META,
  BIO_GAS_RAJASTHAN_BY_DISTRICT,
  BIO_GAS_RAJASTHAN_DISTRICT_GEO,
  BIO_GAS_ALL_RADISU_MAP_HUB,
  BIO_GAS_ALL_RADISU_MAP_REGION,
  BIO_GAS_TELANGANA_ALL_RADISU_TOOLTIP_LINES,
} from "@/data/bioGasRajasthanStatic";
import { MANGROVES_RECORDS } from "@/data/mangrovesDataset";
import {
  MANGROVE_PUBLISHED_KPIS,
  getMangroveProgramTooltipKpiLines,
} from "@/data/mangrovePublishedKpis";
import { MANGROVE_STATE_DISTRICT_RINGS } from "@/theme/mangroveMapTheme";
import { ARTISANAL_STATE_MANDAL_RINGS } from "@/theme/biocharArtisanalMapTheme";
import { ARTISANAL_MAP_CENTER } from "@/data/biocharArtisanalGeo";
import {
  getArtisanalDashboardMetrics,
  getArtisanalIndiaL0TooltipLines,
} from "@/data/biocharArtisanalAnalytics";
/** Mirrors MapView India L0 overview frame. */
const INDIA_OVERVIEW = { lat: 20.5937, lng: 78.9629, zoom: 5 };
/** Northern Telangana anchor keeps Varri clear of the Bio-Gas and artisanal hubs. */
const VARRI_TELANGANA_OVERVIEW = { lat: 19.15, lng: 78.58 };
/** Southwest Telangana display anchor keeps Bio-Gas visually separate from the fixed Varri hub. */
const BIO_GAS_TELANGANA_DISPLAY_HUB = { lat: 16.05, lng: 77.35 };
const VARRI_REGION_STATE = "Telangana";
const AGROFORESTRY_REGION_STATE = "Karnataka";
const AGRO_INDIA_L0_HUB = { lat: 12.9716, lng: 76.5 };
const BIODIGESTER_INDIA_L0_PEER_HUB = { lat: 12.78, lng: 77.92 };
/** India L0 Biochar peer hubs — match {@link getBiocharStatsByState} anchors (two states, two rings). */
const BIOCHAR_PEER_STATE_DEFS = [
  { state: "Telangana", lat: 16.85583, lng: 79.89361 },
  { state: "Andhra Pradesh", lat: 16.6, lng: 79.7333 },
];
/** Seed / fallback hubs when API rows are missing (Odisha ~ state centroid). */
const BIODIGESTER_PEER_STATE_FALLBACK_CENTERS = {
  Karnataka: BIODIGESTER_INDIA_L0_PEER_HUB,
  Odisha: { lat: 20.2961, lng: 85.8245 },
  "Andhra Pradesh": { lat: 15.9129, lng: 79.74 },
};
const BIOCHAR_REGION_LABEL = "India";

/** Odisha — India L0 mangrove hub (matches MapView state overview frame). */
const MANGROVES_REGION_STATE = "Odisha";
const MANGROVES_INDIA_L0_HUB = { lat: 20.35, lng: 86.25 };

/** India “Projects by Type” rings — coral / lagoon / sand (same family as district map). */
const INDIA_L0_MANGROVE_RINGS = {
  outer: { stroke: MANGROVE_STATE_DISTRICT_RINGS.outer.stroke, fill: MANGROVE_STATE_DISTRICT_RINGS.outer.fill },
  mid: { stroke: MANGROVE_STATE_DISTRICT_RINGS.mid.stroke, fill: MANGROVE_STATE_DISTRICT_RINGS.mid.fill },
  inner: { stroke: MANGROVE_STATE_DISTRICT_RINGS.inner.stroke, fill: MANGROVE_STATE_DISTRICT_RINGS.inner.fill },
  hubStroke: MANGROVE_STATE_DISTRICT_RINGS.hubStroke,
  hubFill: MANGROVE_STATE_DISTRICT_RINGS.hubFill,
};

/** India L0 peer hub — copper/ember (same family as Vikarabad mandal map). */
const INDIA_L0_BIOCHAR_ARTISANAL_RINGS = {
  outer: { stroke: ARTISANAL_STATE_MANDAL_RINGS.outer.stroke, fill: ARTISANAL_STATE_MANDAL_RINGS.outer.fill },
  mid: { stroke: ARTISANAL_STATE_MANDAL_RINGS.mid.stroke, fill: ARTISANAL_STATE_MANDAL_RINGS.mid.fill },
  inner: { stroke: ARTISANAL_STATE_MANDAL_RINGS.inner.stroke, fill: ARTISANAL_STATE_MANDAL_RINGS.inner.fill },
  hubStroke: ARTISANAL_STATE_MANDAL_RINGS.hubStroke,
  hubFill: ARTISANAL_STATE_MANDAL_RINGS.hubFill,
};

const formatInt = (n) =>
  n != null && Number.isFinite(Number(n)) ? Number(Math.round(Number(n))).toLocaleString() : "—";

const formatIntEnIn = (n) =>
  n != null && Number.isFinite(Number(n))
    ? Number(Math.round(Number(n))).toLocaleString("en-IN")
    : "—";

const buildMangroveIndiaL0TooltipLines = () => getMangroveProgramTooltipKpiLines();

/** Stakeholder headline KPIs — India L0 map tooltips on All-radisu (rings + hubs). */
const ALL_RADISU_INDIA_L0_TOOLTIP_LINES = {
  varri: [
    { label: "Farmers", value: formatIntEnIn(58400) },
    { label: "Farm Land", value: `${formatIntEnIn(125332)} Acres` },
    { label: "Villages", value: formatIntEnIn(275) },
    { label: "Emission Reduction", value: `${formatIntEnIn(350400)} tCO₂e / Year` },
  ],
  agroforestry: [
    { label: "Farmers", value: formatIntEnIn(15116) },
    { label: "Farm Land", value: `${formatIntEnIn(23319)} acres` },
    { label: "Villages", value: formatIntEnIn(1952) },
    {
      label: "Total tree count",
      value: Number(1457437.5).toLocaleString("en-IN", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 1,
      }),
    },
    { label: "Emission Reduction", value: `${formatIntEnIn(113232)} tCO₂e / Year` },
  ],
  biodigester: [
    { label: "Units Installed", value: formatIntEnIn(1000) },
    { label: "Households benefitted", value: formatIntEnIn(4000) },
    { label: "Biogas Generated", value: `${formatIntEnIn(600000)} Cum` },
    { label: "Slurry Produced", value: "30 mn litres" },
    { label: "Emission Reduction", value: `${formatIntEnIn(6000)} tCO₂e / Year` },
  ],
  biochar: [
    { label: "Gasifiers - 50 TPD", value: "2 Units" },
    { label: "Biomass Collected", value: `${formatIntEnIn(19649)} Tons` },
    { label: "Biochar Produced", value: `${formatIntEnIn(4900)} Tons` },
    { label: "Syngas Produced", value: `${formatIntEnIn(14736)} cum` },
    { label: "Emission Reduction", value: `${formatIntEnIn(10780)} tCO₂e / Year` },
  ],
  /** Static dataset — same values as {@link buildMangroveIndiaL0TooltipLines} at load. */
  mangroves: buildMangroveIndiaL0TooltipLines(),
  biocharArtisanal: getArtisanalIndiaL0TooltipLines(),
};

/** Rajasthan + Telangana Bio-Gas India L0 tooltips — same copy as {@link ALL_RADISU_INDIA_L0_TOOLTIP_LINES}.biodigester. */
const buildRajasthanStaticDigesterKpiLines = () => [...ALL_RADISU_INDIA_L0_TOOLTIP_LINES.biodigester];

/** Map + KPI snapshot from Dashboard `agrigeo.dashboard.stats.v1` for instant India L0 paint. */
const peerRowsFromDashboardSeed = (seed) => {
  if (!seed || typeof seed !== "object") return null;
  const vCount = Math.max(0, Number(seed.varri_count ?? seed.by_project_type?.varri) || 0);
  const aCount = Math.max(0, Number(seed.agroforestry_count ?? seed.by_project_type?.agroforestry) || 0);
  const bCount = Math.max(0, Number(seed.biochar_count) || 0);
  const bdCount = Math.max(0, Number(seed.biodigester_count) || 0);
  return {
    varri:
      vCount > 0
        ? [
            {
              district: VARRI_REGION_STATE,
              name: VARRI_REGION_STATE,
              total_projects: vCount,
              center_lat: VARRI_TELANGANA_OVERVIEW.lat,
              center_lng: VARRI_TELANGANA_OVERVIEW.lng,
            },
          ]
        : [],
    agroforestry:
      aCount > 0
        ? [
            {
              district: AGROFORESTRY_REGION_STATE,
              name: AGROFORESTRY_REGION_STATE,
              total_projects: aCount,
              center_lat: AGRO_INDIA_L0_HUB.lat,
              center_lng: AGRO_INDIA_L0_HUB.lng,
            },
          ]
        : [],
    biochar:
      bCount > 0
        ? [
            {
              name: "Telangana",
              state: "Telangana",
              total_projects: Math.max(1, Math.round(bCount * 0.23)),
              center_lat: BIOCHAR_PEER_STATE_DEFS[0].lat,
              center_lng: BIOCHAR_PEER_STATE_DEFS[0].lng,
            },
            {
              name: "Andhra Pradesh",
              state: "Andhra Pradesh",
              total_projects: Math.max(1, bCount - Math.max(1, Math.round(bCount * 0.23))),
              center_lat: BIOCHAR_PEER_STATE_DEFS[1].lat,
              center_lng: BIOCHAR_PEER_STATE_DEFS[1].lng,
            },
          ]
        : [],
    biodigester:
      bdCount > 0
        ? ["Karnataka", "Odisha", "Andhra Pradesh"].map((state) => {
            const hub = BIODIGESTER_PEER_STATE_FALLBACK_CENTERS[state];
            return {
              name: state,
              state,
              total_projects: Math.max(1, Math.round(bdCount / 3)),
              center_lat: hub.lat,
              center_lng: hub.lng,
            };
          })
        : [],
    mangroves:
      MANGROVES_RECORDS.length > 0
        ? [
            {
              district: MANGROVES_REGION_STATE,
              name: MANGROVES_REGION_STATE,
              total_projects: MANGROVES_RECORDS.length,
              center_lat: MANGROVES_INDIA_L0_HUB.lat,
              center_lng: MANGROVES_INDIA_L0_HUB.lng,
            },
          ]
        : [],
    biocharArtisanal: (() => {
      const m = getArtisanalDashboardMetrics();
      if (!m.farmers || m.farmers <= 0) return [];
      return [
        {
          name: "Telangana",
          district: "Vikarabad",
          total_projects: m.farmers,
          center_lat: ARTISANAL_MAP_CENTER[0],
          center_lng: ARTISANAL_MAP_CENTER[1],
        },
      ];
    })(),
  };
};

const kpiByKeyFromDashboardSeed = (seed) => {
  if (!seed || typeof seed !== "object") return null;
  return {
    varri: ALL_RADISU_INDIA_L0_TOOLTIP_LINES.varri,
    agroforestry: ALL_RADISU_INDIA_L0_TOOLTIP_LINES.agroforestry,
    biochar: ALL_RADISU_INDIA_L0_TOOLTIP_LINES.biochar,
    biodigester: ALL_RADISU_INDIA_L0_TOOLTIP_LINES.biodigester,
    bioGas: buildRajasthanStaticDigesterKpiLines(),
    mangroves: buildMangroveIndiaL0TooltipLines(),
    biocharArtisanal: getArtisanalIndiaL0TooltipLines(),
  };
};

/** Same normalization as MapView {@link indiaProjectMarkerKey} for biodigester state rows. */
const normalizeIndiaDrillKey = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^a-z0-9 ]/g, "");

const INDIA_L0_VARRI_RINGS = {
  outer: { stroke: "#22c55e", fill: "#86efac" },
  mid: { stroke: "#4ade80", fill: "#bbf7d0" },
  inner: { stroke: "#16a34a", fill: "#dcfce7" },
  hubStroke: "#ffffff",
  hubFill: "#15803d",
};
const INDIA_L0_AGRO_RINGS = {
  outer: { stroke: "#052e16", fill: "#14532d" },
  mid: { stroke: "#14532d", fill: "#166534" },
  inner: { stroke: "#166534", fill: "#15803d" },
  hubStroke: "#ffffff",
  hubFill: "#052e16",
};
const INDIA_L0_BIODIGESTER_RINGS = {
  outer: { stroke: "#78350f", fill: "#92400e" },
  mid: { stroke: "#92400e", fill: "#b45309" },
  inner: { stroke: "#b45309", fill: "#ca8a04" },
  hubStroke: "#ffffff",
  hubFill: "#713f12",
};
const INDIA_L0_BIOCHAR_COVER = "#0a0a0a";
const INDIA_L0_BIOCHAR_RINGS = {
  outer: { stroke: INDIA_L0_BIOCHAR_COVER, fill: "#262626" },
  mid: { stroke: "#404040", fill: "#171717" },
  inner: { stroke: "#525252", fill: "#0d0d0d" },
  hubStroke: "#ffffff",
  hubFill: INDIA_L0_BIOCHAR_COVER,
};
/** India L0 peer hub for Telangana Bio-Gas HQ (Rajasthan digesters use {@link INDIA_L0_BIODIGESTER_RINGS}). */
const INDIA_L0_BIOGAS_RINGS = {
  outer: { stroke: "#9a3412", fill: "#fb923c" },
  mid: { stroke: "#c2410c", fill: "#fdba74" },
  inner: { stroke: "#fed7aa", fill: "#ffedd5" },
  hubStroke: "#ffffff",
  hubFill: "#ea580c",
};

const INDIA_L0_UNIFORM_OUTER_RADIUS_M = 78000;
const INDIA_L0_UNIFORM_MID_RADIUS_M = Math.round(INDIA_L0_UNIFORM_OUTER_RADIUS_M * 0.68);
const INDIA_L0_UNIFORM_INNER_RADIUS_M = Math.round(INDIA_L0_UNIFORM_OUTER_RADIUS_M * 0.42);
const INDIA_L0_COVER_STROKE_WEIGHT = 3;
const INDIA_L0_COVER_FILL_OPACITY = 0.22;

const MAPVIEW_VARRI_RING_UNDERLAY_PANE = "mapviewVarriRingUnderlay";
const MAPVIEW_INDIA_PEER_INTERACTIVE_PANE = "mapviewIndiaPeerInteractive";
const MAPVIEW_INDIA_PEER_HUB_PANE = "mapviewIndiaPeerHub";
/** Above ring underlay, below hub marker (610): pie-style callout polylines for hub labels. */
const MAPVIEW_ALL_RADISU_HUB_CALLOUT_PANE = "mapviewAllRadisuHubCallout";

/** Map label: `left` = name west of hub (line runs east into hub); `right` = line west from hub into name. Omitted keys default to `right`. */
const INDIA_L0_HUB_LABEL_SIDE = {
  agroforestry: "left",
  biodigester: "right",
};

/**
 * Per-summary-key label placement when several hubs sit in one region (reduces label overlap).
 * Keys are compact lowercase, no hyphens (e.g. `biochartelangana`). Match via {@link indiaL0LabelLayoutForSummaryKey}.
 */
const INDIA_L0_LABEL_LAYOUT_BY_KEY = {
  /** Pixel offsets are [x, y] from the hub and mirror the approved India-level reference layout. */
  biodigesterrajasthan: { side: "right", elbowPx: [16, -26], endPx: [46, -26] },
  varri: { side: "left", elbowPx: [-24, -31], endPx: [-71, -31] },
  biogastelangana: { side: "left", elbowPx: [-37, -17], endPx: [-84, -17] },
  biocharartisanal: { side: "left", elbowPx: [-30, -20], endPx: [-72, -20] },
  agroforestry: { side: "left", elbowPx: [-43, 0], endPx: [-85, 0] },
  biodigesterkarnataka: { side: "left", elbowPx: [-25, 28], endPx: [-71, 28] },
  mangroves: { side: "right", elbowPx: [27, -17], endPx: [62, -17] },
  biodigesterodisha: { side: "right", elbowPx: [30, 9], endPx: [64, 9] },
  biochartelangana: { side: "right", elbowPx: [21, 22], endPx: [55, 22] },
  biocharandhrapradesh: { side: "right", elbowPx: [18, 36], endPx: [63, 36] },
  biodigesterandhrapradesh: { side: "right", elbowPx: [36, 20], endPx: [78, 20] },
};

/** Maps `s.key` like `biochar-telangana` / `biodigester-rajasthan` → layout key `biochartelangana` / `biodigesterrajasthan`. */
const indiaL0LabelLayoutForSummaryKey = (summaryKey) => {
  const k = String(summaryKey ?? "")
    .replace(/-/g, "")
    .toLowerCase();
  return INDIA_L0_LABEL_LAYOUT_BY_KEY[k];
};

const INDIA_L0_HUB_LABEL_W = 400;
/** Room for pill padding + optical alignment with callout elbow. */
const INDIA_L0_HUB_LABEL_H = 34;

const haversineMeters = (lat1, lng1, lat2, lng2) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lng2 - lng1);
  const a =
    Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
};

const offsetLatLngByMeters = (lat, lng, bearingDeg, distM) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(distM) || distM <= 0) {
    return { lat, lng };
  }
  const br = (bearingDeg * Math.PI) / 180;
  const dN = Math.cos(br) * distM;
  const dE = Math.sin(br) * distM;
  const lat0 = (lat * Math.PI) / 180;
  const cosLat = Math.cos(lat0);
  const dLat = dN / 111320;
  const dLng = cosLat > 1e-6 ? dE / (111320 * cosLat) : 0;
  return { lat: lat + dLat, lng: lng + dLng };
};

/**
 * Hub → elbow (radial) → horizontal shelf to label anchor (same pattern as Varri isolate callout).
 * `side` "right": label east of hub; "left": label west (horizontal leg runs west from elbow).
 * Longer legs + optional `bearingDeltaDeg` keep labels outside overlapping 78 km rings and crowded regions.
 * `geometryScales`: `dist` / `horizontal` scale shelf template; `radial` scales hub→elbow only.
 */
const allRadisuHubCalloutGeometry = (
  hubLat,
  hubLng,
  side,
  outerRingM = INDIA_L0_UNIFORM_OUTER_RADIUS_M,
  bearingDeltaDeg = 0,
  geometryScales = null,
) => {
  if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng)) {
    return {
      leaderLinePositions: [
        [hubLat, hubLng],
        [hubLat, hubLng],
      ],
      labelLat: hubLat,
      labelLng: hubLng,
    };
  }
  const distS = Math.max(0.82, Math.min(1.45, Number(geometryScales?.dist) || 1));
  const horizS = Math.max(0.82, Math.min(1.45, Number(geometryScales?.horizontal) || 1));
  const radialS = Math.max(0.88, Math.min(1.42, Number(geometryScales?.radial) || 1));
  /** Long legs so the 78 km ring reads clearly and label pills sit well outside the outer buffer. */
  let distM = Math.min(
    288000 * distS,
    Math.max(72000 * distS, Number(outerRingM) * 1.78 + 34000 * distS),
  );
  distM = Math.min(distM, 322000);
  const baseBearing = side === "left" ? 232 : 42;
  const bearingDeg = baseBearing + (Number(bearingDeltaDeg) || 0);
  /** Higher share of `distM` on the radial leg = longer line from center through the rings before the corner. */
  let radialClamped = Math.max(34000, Math.min(distM * 0.78, distM - 5000));
  radialClamped *= radialS;
  radialClamped = Math.min(radialClamped, distM - 4000);
  const elbow = offsetLatLngByMeters(hubLat, hubLng, bearingDeg, radialClamped);
  let horizontalM = Math.min(198000, Math.max(56000, distM * 0.74));
  horizontalM *= horizS;
  horizontalM = Math.min(horizontalM, 292000);
  const cosEl = Math.cos((elbow.lat * Math.PI) / 180) || 1;
  const labelLat = elbow.lat;
  const horizSign = side === "left" ? -1 : 1;
  let labelLng = elbow.lng + (horizSign * horizontalM) / (111320 * cosEl);

  const minHubToLabelM =
    Number.isFinite(outerRingM) && outerRingM > 400
      ? outerRingM + Math.max(26000, outerRingM * 0.36)
      : 0;
  if (minHubToLabelM > 0) {
    let dHub = haversineMeters(hubLat, hubLng, labelLat, labelLng);
    let guard = 0;
    while (dHub < minHubToLabelM && guard < 64) {
      horizontalM += Math.max(7000, (minHubToLabelM - dHub) * 1.18);
      horizontalM = Math.min(horizontalM, 305000);
      labelLng = elbow.lng + (horizSign * horizontalM) / (111320 * cosEl);
      dHub = haversineMeters(hubLat, hubLng, labelLat, labelLng);
      guard += 1;
    }
  }

  return {
    leaderLinePositions: [
      [hubLat, hubLng],
      [elbow.lat, elbow.lng],
      [labelLat, labelLng],
    ],
    labelLat,
    labelLng,
  };
};

/** Convert reference-layout pixel offsets into map coordinates at the active Leaflet zoom. */
const allRadisuHubCalloutPixelGeometry = (map, zoom, hubLat, hubLng, layout) => {
  if (!map || !layout?.elbowPx || !layout?.endPx) return null;
  const hubPoint = map.project(L.latLng(hubLat, hubLng), zoom);
  const toLatLng = ([x, y]) => map.unproject(hubPoint.add(L.point(x, y)), zoom);
  const elbow = toLatLng(layout.elbowPx);
  const end = toLatLng(layout.endPx);
  return {
    leaderLinePositions: [
      [hubLat, hubLng],
      [elbow.lat, elbow.lng],
      [end.lat, end.lng],
    ],
    labelLat: end.lat,
    labelLng: end.lng,
  };
};

const indiaL0CoverPathOptions = (hex) => ({
  color: hex,
  fillColor: hex,
  fillOpacity: INDIA_L0_COVER_FILL_OPACITY,
  weight: INDIA_L0_COVER_STROKE_WEIGHT,
});

/** Min center distance so 78 km outer rings do not overlap (with padding). */
const INDIA_PEER_HUB_MIN_SEPARATION_M = INDIA_L0_UNIFORM_OUTER_RADIUS_M * 2 + 24000;
const INDIA_PEER_SNAP_BIODIGESTER_AWAY_FROM_AGRO_M = 95000;

const offsetLatLngIfCloserThanM = (anchorLat, anchorLng, lat, lng, minDistM) => {
  const la = Number(lat);
  const lo = Number(lng);
  const ala = Number(anchorLat);
  const alo = Number(anchorLng);
  if (![la, lo, ala, alo].every(Number.isFinite)) return { lat: la, lng: lo };
  const mPerDegLat = 111320;
  const cosLat = Math.cos((ala * Math.PI) / 180) || 1;
  const mPerDegLng = 111320 * cosLat;
  const dLatM = (la - ala) * mPerDegLat;
  const dLngM = (lo - alo) * mPerDegLng;
  const dist = Math.hypot(dLatM, dLngM);
  if (dist >= minDistM) return { lat: la, lng: lo };
  const push = minDistM - dist + 12000;
  const ang = Math.atan2(dLngM, dLatM || 1e-9);
  return {
    lat: la + (Math.cos(ang) * push) / mPerDegLat,
    lng: lo + (Math.sin(ang) * push) / mPerDegLng,
  };
};

/** Spread peer hubs so rings do not stack (Biochar TS/AP + Biodigester KA/OR/AP). */
const separateLatLngPoints = (pts, minM, iterations = 12) => {
  const out = pts.map((p) => ({
    lat: Number(p.lat),
    lng: Number(p.lng),
  }));
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < out.length; i++) {
      for (let j = 0; j < out.length; j++) {
        if (i === j) continue;
        const o = offsetLatLngIfCloserThanM(out[j].lat, out[j].lng, out[i].lat, out[i].lng, minM);
        out[i].lat = o.lat;
        out[i].lng = o.lng;
      }
    }
  }
  return out;
};

const weightedCentroidL0Rows = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  let wSum = 0;
  let sLat = 0;
  let sLng = 0;
  for (const r of rows) {
    const lat = Number(r?.center_lat);
    const lng = Number(r?.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const n = Math.max(0, Number(r.total_projects ?? 0));
    const w = n > 0 ? n : 1;
    wSum += w;
    sLat += lat * w;
    sLng += lng * w;
  }
  if (wSum <= 0) return null;
  return { lat: sLat / wSum, lng: sLng / wSum };
};

const maxTotalL0Row = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  let best = rows[0];
  let bestN = -1;
  for (const r of rows) {
    const n = Number(r.total_projects ?? 0);
    if (n > bestN) {
      bestN = n;
      best = r;
    }
  }
  return best;
};

/**
 * India L0 map tooltips: large panel + background keyed to program (matches hub / ring identity).
 * Leaflet renders outside the app theme root, so we use explicit opaque colors for contrast.
 */
function indiaL0ProgramTooltipClasses(programKey) {
  const bigWrap =
    "min-w-[min(96vw,288px)] sm:min-w-[320px] max-w-[min(96vw,500px)] rounded-2xl border-2 px-5 py-4 sm:px-7 sm:py-5 shadow-2xl";
  const headerBar =
    "pb-3 mb-0.5 border-b border-white/35";
  const headerBarDark = "pb-3 mb-0.5 border-b border-white/25";
  const headerBarLight = "pb-3 mb-0.5 border-b border-amber-900/20";

  switch (programKey) {
    case "varri":
      return {
        wrap: `${bigWrap} border-white/35 bg-gradient-to-br from-[#15803d] via-[#047857] to-[#0f766e]`,
        headerWrap: headerBar,
        prog: "text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]",
        tit: "mt-1.5 text-xl sm:text-2xl font-bold leading-snug text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]",
        load: "mt-2.5 text-sm sm:text-[15px] text-emerald-100/90",
        dl: "mt-3 space-y-2.5 text-sm sm:text-base leading-snug",
        dt: "text-emerald-50 shrink-0 max-w-[54%] pr-2",
        dd: "font-bold tabular-nums text-right text-white",
        det: "mt-4 text-sm sm:text-[15px] text-emerald-50 border-t border-white/25 pt-3",
      };
    case "biochar":
      return {
        wrap: `${bigWrap} border-white/25 bg-gradient-to-br from-[#404040] via-[#1a1a1a] to-[#0a0a0a]`,
        headerWrap: headerBarDark,
        prog: "text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-orange-300",
        tit: "mt-1.5 text-xl sm:text-2xl font-bold leading-snug text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.5)]",
        load: "mt-2.5 text-sm sm:text-[15px] text-neutral-400",
        dl: "mt-3 space-y-2.5 text-sm sm:text-base leading-snug",
        dt: "text-neutral-400 shrink-0 max-w-[54%] pr-2",
        dd: "font-bold tabular-nums text-right text-white",
        det: "mt-4 text-sm sm:text-[15px] text-neutral-400 border-t border-white/15 pt-3",
      };
    case "biodigester":
      return {
        wrap: `${bigWrap} border-white/30 bg-gradient-to-br from-[#b45309] via-[#78350f] to-[#713f12]`,
        headerWrap: headerBar,
        prog: "text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-amber-50 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]",
        tit: "mt-1.5 text-xl sm:text-2xl font-bold leading-snug text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]",
        load: "mt-2.5 text-sm sm:text-[15px] text-amber-100/85",
        dl: "mt-3 space-y-2.5 text-sm sm:text-base leading-snug",
        dt: "text-amber-100 shrink-0 max-w-[54%] pr-2",
        dd: "font-bold tabular-nums text-right text-white",
        det: "mt-4 text-sm sm:text-[15px] text-amber-50 border-t border-white/25 pt-3",
      };
    case "agroforestry":
      return {
        wrap: `${bigWrap} border-white/30 bg-gradient-to-br from-[#166534] via-[#14532d] to-[#052e16]`,
        headerWrap: headerBar,
        prog: "text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-emerald-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.35)]",
        tit: "mt-1.5 text-xl sm:text-2xl font-bold leading-snug text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]",
        load: "mt-2.5 text-sm sm:text-[15px] text-emerald-200/85",
        dl: "mt-3 space-y-2.5 text-sm sm:text-base leading-snug",
        dt: "text-emerald-100 shrink-0 max-w-[54%] pr-2",
        dd: "font-bold tabular-nums text-right text-white",
        det: "mt-4 text-sm sm:text-[15px] text-emerald-50 border-t border-white/20 pt-3",
      };
    case "bioGas":
      return {
        wrap: `${bigWrap} border-white/35 bg-gradient-to-br from-[#fb923c] via-[#ea580c] to-[#9a3412]`,
        headerWrap: `${headerBar} rounded-lg bg-black/20 px-1 -mx-1 pt-0.5`,
        prog: "text-sm sm:text-base font-extrabold uppercase tracking-[0.12em] text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.65)]",
        tit: "mt-1.5 text-xl sm:text-2xl font-bold leading-snug text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.55)]",
        load: "mt-2.5 text-sm sm:text-[15px] text-white/90",
        dl: "mt-3 space-y-2.5 text-sm sm:text-base leading-snug",
        dt: "text-white/90 shrink-0 max-w-[54%] pr-2 [text-shadow:0_1px_2px_rgba(0,0,0,0.35)]",
        dd: "font-bold tabular-nums text-right text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.35)]",
        det: "mt-4 text-sm sm:text-[15px] text-white border-t border-white/35 pt-3 [text-shadow:0_1px_2px_rgba(0,0,0,0.35)]",
      };
    case "mangroves":
      return {
        wrap: `${bigWrap} border-white/25 bg-gradient-to-br from-[#2A5C6A] via-[#0e7490] to-[#8C4B33]`,
        headerWrap: headerBar,
        prog: "text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-cyan-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]",
        tit: "mt-1.5 text-xl sm:text-2xl font-bold leading-snug text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]",
        load: "mt-2.5 text-sm sm:text-[15px] text-cyan-100/90",
        dl: "mt-3 space-y-2.5 text-sm sm:text-base leading-snug",
        dt: "text-cyan-50/95 shrink-0 max-w-[54%] pr-2",
        dd: "font-bold tabular-nums text-right text-white",
        det: "mt-4 text-sm sm:text-[15px] text-white/95 border-t border-white/30 pt-3 font-medium",
      };
    case "biocharArtisanal":
      return {
        wrap: `${bigWrap} border-white/20 bg-gradient-to-br from-[#7C2D12] via-[#9A3412] to-[#1C1410]`,
        headerWrap: headerBarDark,
        prog: "text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-[#FDBA74] drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]",
        tit: "mt-1.5 text-xl sm:text-2xl font-bold leading-snug text-[#F5E6D3] drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)]",
        load: "mt-2.5 text-sm sm:text-[15px] text-[#C4B5A8]",
        dl: "mt-3 space-y-2.5 text-sm sm:text-base leading-snug",
        dt: "text-[#C4B5A8] shrink-0 max-w-[54%] pr-2",
        dd: "font-bold tabular-nums text-right text-[#F5E6D3]",
        det: "mt-4 text-sm sm:text-[15px] text-[#C4B5A8] border-t border-white/15 pt-3",
      };
    default:
      return {
        wrap: `${bigWrap} border-amber-900/25 bg-[#fffdf8]`,
        headerWrap: headerBarLight,
        prog: "text-sm sm:text-base font-bold uppercase tracking-[0.12em] text-amber-900/90",
        tit: "mt-1.5 text-xl sm:text-2xl font-bold leading-snug text-gray-900",
        load: "mt-2.5 text-sm sm:text-[15px] text-gray-600",
        dl: "mt-3 space-y-2.5 text-sm sm:text-base leading-snug",
        dt: "text-gray-600 shrink-0 max-w-[54%] pr-2",
        dd: "font-bold tabular-nums text-right text-gray-950",
        det: "mt-4 text-sm sm:text-[15px] text-gray-600 border-t border-amber-900/20 pt-3",
      };
  }
}

function IndiaL0ProgramTooltip({
  program,
  title,
  detail,
  kpiLines,
  kpiLoading,
  leafletContrast,
  programKey,
}) {
  if (!leafletContrast) {
    return (
      <div className="min-w-[168px] max-w-[240px] px-0.5 py-0.5">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-400">
          {program}
        </div>
        <div className="text-xs font-semibold leading-tight text-slate-900 dark:text-[#e8fff2]">{title}</div>
        {kpiLoading ? (
          <div className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">Loading metrics…</div>
        ) : Array.isArray(kpiLines) && kpiLines.length > 0 ? (
          <dl className="mt-1 space-y-0.5 text-[10px] leading-snug text-slate-700 dark:text-slate-300">
            {kpiLines.map((line) => (
              <div key={line.label} className="flex justify-between gap-2">
                <dt className="text-slate-500 dark:text-slate-400 shrink-0">{line.label}</dt>
                <dd className="font-medium tabular-nums text-right text-slate-800 dark:text-[#e8fff2]">
                  {line.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {detail ? (
          <div className="mt-1 text-[10px] tabular-nums text-slate-600 dark:text-slate-400">{detail}</div>
        ) : null}
      </div>
    );
  }

  const t = indiaL0ProgramTooltipClasses(programKey);

  return (
    <div className={t.wrap}>
      <div className={t.headerWrap}>
        <div className={t.prog}>{program}</div>
        <div className={t.tit}>{title}</div>
      </div>
      {kpiLoading ? (
        <div className={t.load}>Loading metrics…</div>
      ) : Array.isArray(kpiLines) && kpiLines.length > 0 ? (
        <dl className={t.dl}>
          {kpiLines.map((line) => (
            <div key={line.label} className="flex justify-between gap-2 items-baseline">
              <dt className={t.dt}>{line.label}</dt>
              <dd className={t.dd}>{line.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {detail ? <div className={t.det}>{detail}</div> : null}
    </div>
  );
}

/** Safe text for Leaflet divIcon HTML (district / program names from data). */
const escapeHtmlForMapLabel = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function EnsureAllRadisuPanes() {
  const map = useMap();
  useLayoutEffect(() => {
    if (!map) return;
    if (!map.getPane(MAPVIEW_VARRI_RING_UNDERLAY_PANE)) {
      const pane = map.createPane(MAPVIEW_VARRI_RING_UNDERLAY_PANE);
      pane.style.zIndex = "350";
    }
    /**
     * Hit disks below hub markers; tooltips above hubs ({@link MAPVIEW_INDIA_PEER_HUB_PANE} 610).
     * Telangana Bio-Gas hub only: tooltips open downward so they are not hidden under the page header.
     * KPI tooltips use tooltipPane z 1200 (see below) so they sit above Leaflet controls (z 1000).
     */
    if (!map.getPane(MAPVIEW_INDIA_PEER_INTERACTIVE_PANE)) {
      const pane = map.createPane(MAPVIEW_INDIA_PEER_INTERACTIVE_PANE);
      pane.style.zIndex = "625";
    }
    if (!map.getPane(MAPVIEW_INDIA_PEER_HUB_PANE)) {
      const hub = map.createPane(MAPVIEW_INDIA_PEER_HUB_PANE);
      hub.style.zIndex = "610";
    }
    if (!map.getPane(MAPVIEW_ALL_RADISU_HUB_CALLOUT_PANE)) {
      const callout = map.createPane(MAPVIEW_ALL_RADISU_HUB_CALLOUT_PANE);
      callout.style.zIndex = "608";
    }
    /**
     * Leaflet's `.leaflet-top` / `.leaflet-bottom` use z-index 1000; default tooltip (650) and
     * popup (700) sit *under* zoom + attribution, so large React tooltips look "missing".
     * Raised panes still stack below this page's header (header is outside the map element).
     */
    const tip = map.getPane("tooltipPane");
    if (tip) tip.style.zIndex = "1200";
    const pop = map.getPane("popupPane");
    if (pop) pop.style.zIndex = "1200";
  }, [map]);
  return null;
}

/**
 * Program legend as a fixed corner overlay on the map pane (not a Leaflet control), so it stays in the
 * viewport corner and does not float over central India hubs. KPI tooltips use tooltipPane z 1200 and still stack above.
 */
function AllRadisuLegendCard({ items }) {
  if (!items || items.length === 0) return null;
  return (
    <div
      className="pointer-events-none absolute top-3 right-3 z-[1100] w-[min(100%,17.5rem)] max-h-[min(72vh,520px)] flex flex-col"
      aria-label="Projects on map legend"
    >
      <div
        className="pointer-events-auto overflow-y-auto rounded-xl border border-[#E1F2E6] bg-white/93 shadow-lg backdrop-blur-md dark:border-[#274236] dark:bg-[#354b3c]/95 px-3 py-2.5"
        data-testid="all-radisu-legend"
        onMouseDown={(e) => e.stopPropagation()}
        onDoubleClick={(e) => e.stopPropagation()}
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#3F8F5E] dark:text-[#6effa8]/90">
          Projects on map
        </p>
        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 mb-2 leading-snug">
         
        </p>
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.key} className="flex items-start gap-2.5">
              <span
                className="mt-0.5 h-4 w-4 shrink-0 rounded-full border-[2.5px] shadow-sm"
                style={{ backgroundColor: item.fill, borderColor: item.stroke }}
                aria-hidden
              />
              <div className="min-w-0 flex-1 leading-tight">
                <span className="block text-xs font-semibold text-[#123220] dark:text-[#ecfff4]">
                  {item.name}
                </span>
                <span className="block text-[10px] text-slate-600 dark:text-slate-400 leading-snug whitespace-normal">
                  {item.region}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * India L0: three visible buffer rings + three stacked hit disks (inner on top) + hub — every band is hoverable/clickable.
 */
function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
}

/** Staggered hub intro: keep in sync with `index.css` (callout line + label keyframes). */
const ALL_RADISU_RING_INTRO_DELAY_MS = 10;
const ALL_RADISU_RING_INTRO_DURATION_MS = 95;
/** Slightly longer than `.all-radisu-intro-callout-line` duration so the line finishes before the label. */
const ALL_RADISU_LINE_DRAW_MS = 115;

/** Start each next hub after the previous completes rings → line → label. */
const ALL_RADISU_INTRO_SEQUENCE_SPACING_MS =
  ALL_RADISU_RING_INTRO_DELAY_MS + ALL_RADISU_RING_INTRO_DURATION_MS + ALL_RADISU_LINE_DRAW_MS;

function ProgramIndiaTripleRings({
  programKey,
  programName,
  title,
  totalProjects,
  center,
  lp,
  useBiocharOuterFill,
  hitRenderer,
  onOpenMap,
  peerDrillMeta,
  mapLabelLayout,
  kpiLines,
  kpiLoading,
  introStagger = false,
  introStaggerOffsetMs = 0,
}) {
  const map = useMap();
  const [mapZoom, setMapZoom] = useState(() => map.getZoom());

  useEffect(() => {
    const syncZoom = () => setMapZoom(map.getZoom());
    map.on("zoomend", syncZoom);
    return () => map.off("zoomend", syncZoom);
  }, [map]);

  const outerBase = INDIA_L0_UNIFORM_OUTER_RADIUS_M;
  const midBase = INDIA_L0_UNIFORM_MID_RADIUS_M;
  const innerBase = INDIA_L0_UNIFORM_INNER_RADIUS_M;
  const [ringVisualScale, setRingVisualScale] = useState(() => (introStagger ? 0.32 : 1));
  const [introShowLine, setIntroShowLine] = useState(() => !introStagger);
  const [introShowLabel, setIntroShowLabel] = useState(() => !introStagger);
  /** When staggered: mount no rings/dot until this hub's turn (avoids every hub flashing small rings on load). */
  const [introHubInDom, setIntroHubInDom] = useState(() => !introStagger);

  useEffect(() => {
    if (!introStagger) return undefined;
    let cancelled = false;
    let raf = 0;
    let labelTimer = 0;
    let begun = false;
    const tStart =
      performance.now() + ALL_RADISU_RING_INTRO_DELAY_MS + Math.max(0, Number(introStaggerOffsetMs) || 0);

    const step = (now) => {
      if (cancelled) return;
      if (now < tStart) {
        raf = requestAnimationFrame(step);
        return;
      }
      if (!begun) {
        begun = true;
        setIntroHubInDom(true);
      }
      const elapsed = now - tStart;
      const u = Math.min(1, elapsed / ALL_RADISU_RING_INTRO_DURATION_MS);
      const scale = 0.32 + 0.68 * easeOutBack(u);
      setRingVisualScale(scale);
      if (u < 1) {
        raf = requestAnimationFrame(step);
        return;
      }
      setRingVisualScale(1);
      setIntroShowLine(true);
      labelTimer = window.setTimeout(() => {
        if (!cancelled) setIntroShowLabel(true);
      }, ALL_RADISU_LINE_DRAW_MS);
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(labelTimer);
    };
  }, [introStagger, introStaggerOffsetMs]);

  const outer = outerBase * ringVisualScale;
  const mid = midBase * ringVisualScale;
  const inner = innerBase * ringVisualScale;
  const ringPane = { pane: MAPVIEW_VARRI_RING_UNDERLAY_PANE };
  const hitPane = { pane: MAPVIEW_INDIA_PEER_INTERACTIVE_PANE };
  const hubPane = { pane: MAPVIEW_INDIA_PEER_HUB_PANE };
  /** Telangana Bio-Gas sits low in the frame, so its large KPI panel must open upward. */
  const tooltipOpenUp = programKey === "bioGas";

  const labelSideResolved = mapLabelLayout?.side ?? INDIA_L0_HUB_LABEL_SIDE[programKey] ?? "right";

  /** Geographic pie-style callout: polyline drawn separately; this icon is text only. */
  const hubCallout = useMemo(() => {
    const lat = Number(center?.[0]);
    const lng = Number(center?.[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return (
      allRadisuHubCalloutPixelGeometry(map, mapZoom, lat, lng, mapLabelLayout) ??
      allRadisuHubCalloutGeometry(lat, lng, labelSideResolved)
    );
  }, [center, labelSideResolved, map, mapLabelLayout, mapZoom]);

  const hubMapLabelTextIcon = useMemo(() => {
    const side = labelSideResolved;
    const region = String(title ?? "").trim();
    const mapLabelPlain =
      region && region.toLowerCase() !== String(programName ?? "").trim().toLowerCase()
        ? `${programName} - ${region}`
        : String(programName ?? "").trim() || programName;
    const name = escapeHtmlForMapLabel(mapLabelPlain);
    const w = INDIA_L0_HUB_LABEL_W;
    const h = INDIA_L0_HUB_LABEL_H;
    const textMax = Math.max(120, w - 36);
    const text =
      "display:block;font-family:Manrope,system-ui,sans-serif;font-size:11px;font-weight:800;line-height:14px;color:#f8fafc;letter-spacing:0.04em;text-transform:uppercase;text-shadow:0 1px 2px rgba(0,0,0,0.9);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:" +
      textMax +
      "px";
    const textLeft = text + ";text-align:right";
    const box =
      "pointer-events:none;box-sizing:border-box;display:flex;align-items:center;width:" +
      w +
      "px;height:" +
      h +
      "px;" +
      (side === "left" ? "justify-content:flex-end" : "justify-content:flex-start");

    const html =
      side === "left"
        ? `<div style="${box}"><span class="all-radisu-hub-label-pill"><span style="${textLeft}">${name}</span></span></div>`
        : `<div style="${box}"><span class="all-radisu-hub-label-pill"><span style="${text}">${name}</span></span></div>`;

    const anchorY = h / 2;
    const introLabelClass =
      introStagger && introShowLabel ? " all-radisu-hub-intro-label-in" : "";
    return L.divIcon({
      className: "all-radisu-hub-map-label-icon" + introLabelClass,
      html,
      iconSize: [w, h],
      iconAnchor: side === "left" ? [w, anchorY] : [0, anchorY],
    });
  }, [programName, title, labelSideResolved, introStagger, introShowLabel]);

  const bandTooltipDetail = (bandLabel, radiusM) => {
    if (programKey === "mangroves") {
      const km =
        bandLabel === "Outer buffer"
          ? MANGROVE_PUBLISHED_KPIS.outerBufferKm.toFixed(1)
          : (radiusM / 1000).toFixed(1);
      return `${MANGROVE_PUBLISHED_KPIS.mappedSites.toLocaleString()} map records · ${bandLabel} · ${km} km`;
    }
    return `${Number(totalProjects || 0).toLocaleString()} map records · ${bandLabel} · ${(radiusM / 1000).toFixed(1)} km`;
  };

  const bandTooltip = (bandLabel, radiusM) => (
    <Tooltip
      direction={tooltipOpenUp ? "top" : "auto"}
      opacity={1}
      sticky
      offset={tooltipOpenUp ? [0, -14] : [12, 0]}
      className="!rounded-2xl !border-0 !bg-transparent !shadow-none !p-0"
    >
      <IndiaL0ProgramTooltip
        programKey={programKey}
        program={programName}
        title={title}
        kpiLines={kpiLines}
        kpiLoading={kpiLoading}
        leafletContrast
        detail={bandTooltipDetail(bandLabel, radiusM)}
      />
    </Tooltip>
  );

  const renderPopupBody = () => (
    <div className="p-2 min-w-[200px]">
      <h4 className="font-semibold text-[#123220] dark:text-[#e8fff2] mb-2">{title}</h4>
      <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">{programName}</p>
      {kpiLoading ? (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2">Loading metrics…</p>
      ) : Array.isArray(kpiLines) && kpiLines.length > 0 ? (
        <dl className="text-[11px] space-y-1 mb-3 text-slate-700 dark:text-slate-300">
          {kpiLines.map((line) => (
            <div key={line.label} className="flex justify-between gap-2">
              <dt className="text-slate-500 dark:text-slate-400 shrink-0">{line.label}</dt>
              <dd className="font-medium tabular-nums text-right">{line.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className="text-sm space-y-1 mb-3">
        <div className="flex justify-between gap-2">
          <span className="text-slate-500">Map records</span>
          <span className="font-medium tabular-nums">
            {programKey === "mangroves"
              ? MANGROVE_PUBLISHED_KPIS.mappedSites.toLocaleString()
              : Number(totalProjects || 0).toLocaleString()}
          </span>
        </div>
        <div className="text-[11px] text-slate-600 dark:text-slate-400">
          Inner {(inner / 1000).toFixed(1)} km · Mid {(mid / 1000).toFixed(1)} km · Outer {(outer / 1000).toFixed(1)} km
        </div>
      </div>
      <Button
        size="sm"
        className="w-full text-xs bg-[#1A4D2E] hover:bg-[#163d26]"
        onClick={() => onOpenMap(programKey, peerDrillMeta)}
      >
        {`Open ${programName} map`}
      </Button>
    </div>
  );

  const showHubMapLayers = !introStagger || introHubInDom;

  return (
    <React.Fragment>
      {showHubMapLayers ? (
        <>
      <Circle
        center={center}
        radius={outer}
        pathOptions={{
          ...ringPane,
          ...(useBiocharOuterFill
            ? { ...indiaL0CoverPathOptions(INDIA_L0_BIOCHAR_COVER), interactive: false }
            : {
                color: lp.outer.stroke,
                fillColor: lp.outer.fill,
                fillOpacity: 0.22,
                weight: 2,
                interactive: false,
              }),
        }}
      />
      <Circle
        center={center}
        radius={mid}
        pathOptions={{
          ...ringPane,
          color: lp.mid.stroke,
          fillColor: lp.mid.fill,
          fillOpacity: 0.3,
          weight: 2,
          interactive: false,
        }}
      />
      <Circle
        center={center}
        radius={inner}
        pathOptions={{
          ...ringPane,
          color: lp.inner.stroke,
          fillColor: lp.inner.fill,
          fillOpacity: 0.38,
          weight: 2,
          interactive: false,
        }}
      />
      <Circle
        center={center}
        radius={outer}
        pathOptions={{
          ...hitPane,
          renderer: hitRenderer,
          stroke: false,
          fillColor: "#000000",
          fillOpacity: 0.04,
          weight: 0,
          interactive: true,
        }}
        eventHandlers={{ click: () => onOpenMap(programKey, peerDrillMeta) }}
      >
        {bandTooltip("Outer buffer", outer)}
        <Popup>{renderPopupBody()}</Popup>
      </Circle>
      <Circle
        center={center}
        radius={mid}
        pathOptions={{
          ...hitPane,
          renderer: hitRenderer,
          stroke: false,
          fillColor: "#000000",
          fillOpacity: 0.04,
          weight: 0,
          interactive: true,
        }}
        eventHandlers={{ click: () => onOpenMap(programKey, peerDrillMeta) }}
      >
        {bandTooltip("Mid buffer", mid)}
        <Popup>{renderPopupBody()}</Popup>
      </Circle>
      <Circle
        center={center}
        radius={inner}
        pathOptions={{
          ...hitPane,
          renderer: hitRenderer,
          stroke: false,
          fillColor: "#000000",
          fillOpacity: 0.04,
          weight: 0,
          interactive: true,
        }}
        eventHandlers={{ click: () => onOpenMap(programKey, peerDrillMeta) }}
      >
        {bandTooltip("Inner buffer", inner)}
        <Popup>{renderPopupBody()}</Popup>
      </Circle>
      {hubCallout && (!introStagger || introShowLine) ? (
        <Polyline
          positions={hubCallout.leaderLinePositions}
          pane={MAPVIEW_ALL_RADISU_HUB_CALLOUT_PANE}
          pathOptions={{
            color: "rgba(248,250,252,0.88)",
            weight: 2.25,
            opacity: 0.78,
            lineCap: "round",
            lineJoin: "round",
            interactive: false,
            ...(introStagger ? { className: "all-radisu-intro-callout-line" } : {}),
          }}
        />
      ) : null}
      <CircleMarker
        center={center}
        radius={8}
        pathOptions={{
          ...hubPane,
          renderer: hitRenderer,
          color: lp.hubStroke,
          fillColor: lp.hubFill,
          fillOpacity: 0.95,
          weight: 3,
          interactive: true,
        }}
        eventHandlers={{ click: () => onOpenMap(programKey, peerDrillMeta) }}
      >
        <Tooltip
          direction={tooltipOpenUp ? "top" : "auto"}
          opacity={1}
          sticky
          offset={tooltipOpenUp ? [0, -16] : [12, 0]}
          className="!rounded-2xl !border-0 !bg-transparent !shadow-none !p-0"
        >
          <IndiaL0ProgramTooltip
            programKey={programKey}
            program={programName}
            title={title}
            kpiLines={kpiLines}
            kpiLoading={kpiLoading}
            leafletContrast
          />
        </Tooltip>
        <Popup>{renderPopupBody()}</Popup>
      </CircleMarker>
      {hubCallout && (!introStagger || introShowLabel) ? (
        <Marker
          position={[hubCallout.labelLat, hubCallout.labelLng]}
          icon={hubMapLabelTextIcon}
          interactive={false}
          keyboard={false}
          pane={MAPVIEW_INDIA_PEER_HUB_PANE}
          zIndexOffset={400}
        />
      ) : null}
        </>
      ) : null}
    </React.Fragment>
  );
}

/** Dashboard passes this in `location.state` so the hub ring intro runs on first open — not when returning from a program map. */
const ALL_RADISU_PLAY_HUB_INTRO_KEY = "allRadisuPlayHubIntro";

const AllRadisu = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isLoggedIn, logout } = useContext(AuthContext);
  const playHubIntro = Boolean(location.state?.[ALL_RADISU_PLAY_HUB_INTRO_KEY]);
  const dashboardSeedOnMount = () =>
    typeof window !== "undefined" ? readCachedDashboardStats() : null;

  const [peerData, setPeerData] = useState(() => {
    const seed = dashboardSeedOnMount();
    return seed ? peerRowsFromDashboardSeed(seed) ?? {} : {};
  });
  const [kpiByKey, setKpiByKey] = useState(() => {
    const seed = dashboardSeedOnMount();
    return seed ? kpiByKeyFromDashboardSeed(seed) ?? {} : {};
  });
  const [kpiLoading, setKpiLoading] = useState(() => !dashboardSeedOnMount());
  /**
   * Must use the same pane as {@link MAPVIEW_INDIA_PEER_INTERACTIVE_PANE}. A bare `L.svg()` defaults
   * to overlayPane (z 400) while this custom pane stays empty at z 625 — that empty pane still sits
   * above the overlay and swallows every pointer event, so tooltips and clicks never fire.
   */
  const hitRenderer = useMemo(
    () => L.svg({ padding: 0.5, pane: MAPVIEW_INDIA_PEER_INTERACTIVE_PANE }),
    [],
  );

  /**
   * No `getOverviewStats()` here — it sequentially scans full Varri + agro tables (often 30–60s).
   * Dashboard writes merged stats to localStorage; we paint from that immediately, then one parallel
   * batch (biochar + biodigester + light Supabase counts) refreshes hubs and tooltips.
   */
  useEffect(() => {
    let cancelled = false;
    const hadDashboardCache = typeof window !== "undefined" && Boolean(readCachedDashboardStats());
    if (!hadDashboardCache) {
      setKpiLoading(true);
      setPeerData({});
    }

    const safe = (p) =>
      Promise.resolve(p).catch((err) => {
        console.warn("All-radisu fetch failed:", err);
        return null;
      });

    (async () => {
      try {
        const [v, a, b, bd] = await Promise.all([
          safe(
            getVarriTotalRecordCount().then((n) => {
              const t = Math.max(0, Number(n) || 0);
              return [
                {
                  district: VARRI_REGION_STATE,
                  name: VARRI_REGION_STATE,
                  total_projects: t,
                  center_lat: VARRI_TELANGANA_OVERVIEW.lat,
                  center_lng: VARRI_TELANGANA_OVERVIEW.lng,
                },
              ];
            }),
          ),
          safe(
            getAgroforestryTotalRecordCount().then((n) => {
              const t = Math.max(0, Number(n) || 0);
              return [
                {
                  district: AGROFORESTRY_REGION_STATE,
                  name: AGROFORESTRY_REGION_STATE,
                  total_projects: t,
                  center_lat: AGRO_INDIA_L0_HUB.lat,
                  center_lng: AGRO_INDIA_L0_HUB.lng,
                },
              ];
            }),
          ),
          safe(getBiocharStatsByState()),
          safe(getBiodigesterStatsByState()),
        ]);

        if (cancelled) return;

        const mangrovePeerRows =
          MANGROVES_RECORDS.length > 0
            ? [
                {
                  district: MANGROVES_REGION_STATE,
                  name: MANGROVES_REGION_STATE,
                  total_projects: MANGROVES_RECORDS.length,
                  center_lat: MANGROVES_INDIA_L0_HUB.lat,
                  center_lng: MANGROVES_INDIA_L0_HUB.lng,
                },
              ]
            : [];

        const artisanalPeerRows = (() => {
          const m = getArtisanalDashboardMetrics();
          if (!m.farmers || m.farmers <= 0) return [];
          return [
            {
              name: "Telangana",
              district: "Vikarabad",
              total_projects: m.farmers,
              center_lat: ARTISANAL_MAP_CENTER[0],
              center_lng: ARTISANAL_MAP_CENTER[1],
            },
          ];
        })();

        setPeerData({
          varri: Array.isArray(v) ? v : [],
          agroforestry: Array.isArray(a) ? a : [],
          biochar: Array.isArray(b) ? b : [],
          biodigester: Array.isArray(bd) ? bd : [],
          mangroves: mangrovePeerRows,
          biocharArtisanal: artisanalPeerRows,
        });

        setKpiByKey({
          varri: ALL_RADISU_INDIA_L0_TOOLTIP_LINES.varri,
          agroforestry: ALL_RADISU_INDIA_L0_TOOLTIP_LINES.agroforestry,
          biochar: ALL_RADISU_INDIA_L0_TOOLTIP_LINES.biochar,
          biodigester: ALL_RADISU_INDIA_L0_TOOLTIP_LINES.biodigester,
          bioGas: buildRajasthanStaticDigesterKpiLines(),
          mangroves: buildMangroveIndiaL0TooltipLines(),
          biocharArtisanal: getArtisanalIndiaL0TooltipLines(),
        });
      } finally {
        if (!cancelled) setKpiLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const summaries = useMemo(() => {
    const varriRows = peerData.varri;
    const varriOne =
      Array.isArray(varriRows) && varriRows.length > 0
        ? {
            key: "varri",
            programKey: "varri",
            programName: PROJECT_TYPES.varri.name,
            title: VARRI_REGION_STATE,
            total_projects: varriRows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0),
            center: [VARRI_TELANGANA_OVERVIEW.lat, VARRI_TELANGANA_OVERVIEW.lng],
            lp: INDIA_L0_VARRI_RINGS,
            useBiocharOuterFill: false,
            peerDrill: null,
          }
        : null;

    const mgRows = Array.isArray(peerData.mangroves) ? peerData.mangroves : [];
    const mangroveOne =
      mgRows.length > 0 && MANGROVES_RECORDS.length > 0
        ? {
            key: "mangroves",
            programKey: "mangroves",
            programName: PROJECT_TYPES.mangroves?.name ?? "Mangroves",
            title: MANGROVES_REGION_STATE,
            total_projects: mgRows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0),
            center: [MANGROVES_INDIA_L0_HUB.lat, MANGROVES_INDIA_L0_HUB.lng],
            lp: INDIA_L0_MANGROVE_RINGS,
            useBiocharOuterFill: false,
            peerDrill: null,
          }
        : null;

    const artisanalRows = Array.isArray(peerData.biocharArtisanal) ? peerData.biocharArtisanal : [];
    const artisanalOne =
      artisanalRows.length > 0
        ? {
            key: "biocharArtisanal",
            programKey: "biocharArtisanal",
            programName:
              PROJECT_TYPES.biocharArtisanal?.name ??
              PROJECT_TYPES.biocharArtisanal?.fullName ??
              "Biochar · Artisanal",
            title: "Telangana",
            total_projects: artisanalRows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0),
            center: [ARTISANAL_MAP_CENTER[0], ARTISANAL_MAP_CENTER[1]],
            lp: INDIA_L0_BIOCHAR_ARTISANAL_RINGS,
            useBiocharOuterFill: false,
            peerDrill: null,
          }
        : null;

    const agRows = (peerData.agroforestry || []).filter((item) => {
      const dist = item.district || item.name;
      return dist && dist !== AGRO_UNSPECIFIED_DISTRICT && dist !== AGRO_OTHER_DISTRICTS_BUCKET;
    });
    const agroOne =
      agRows.length > 0
        ? {
            key: "agroforestry",
            programKey: "agroforestry",
            programName: PROJECT_TYPES.agroforestry.name,
            title: AGROFORESTRY_REGION_STATE,
            total_projects: agRows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0),
            center: [AGRO_INDIA_L0_HUB.lat, AGRO_INDIA_L0_HUB.lng],
            lp: INDIA_L0_AGRO_RINGS,
            useBiocharOuterFill: false,
            peerDrill: null,
          }
        : null;

    const bioRows = Array.isArray(peerData.biochar) ? peerData.biochar : [];
    const bioPeerRaw = BIOCHAR_PEER_STATE_DEFS.map((def) => {
      const row = bioRows.find(
        (r) => normalizeIndiaDrillKey(r.state || r.name) === normalizeIndiaDrillKey(def.state),
      );
      const total = row ? Number(row.total_projects) || 0 : 0;
      return {
        key: `biochar-${normalizeIndiaDrillKey(def.state).replace(/\s+/g, "-")}`,
        programKey: "biochar",
        programName: PROJECT_TYPES.biochar.name,
        title: def.state,
        total_projects: total,
        peerDrill: { stateLabel: def.state },
        lat: def.lat,
        lng: def.lng,
      };
    });
    /** Keep published Biochar program hubs visible even when the optional live API is unavailable. */
    let bioHubs = bioPeerRaw.map((b) => ({
      ...b,
      center: [b.lat, b.lng],
      lp: INDIA_L0_BIOCHAR_RINGS,
      useBiocharOuterFill: true,
    }));

    const bdRowsRaw = Array.isArray(peerData.biodigester) ? peerData.biodigester : [];
    const bdSorted = [...bdRowsRaw].sort(
      (a, b) => Number(b.total_projects ?? 0) - Number(a.total_projects ?? 0),
    );
    const agroHub = AGRO_INDIA_L0_HUB;
    const mPerDegLat = 111320;
    const cosLatAg = Math.cos((agroHub.lat * Math.PI) / 180) || 1;
    const mPerDegLngAg = 111320 * cosLatAg;

    const rajasthanBiodigesterKey = normalizeIndiaDrillKey(BIO_GAS_RAJASTHAN_META.region);
    /** API state list can repeat Rajasthan; static `biodigester-rajasthan` hub already covers reference installs. */
    const skipApiRajasthanBiodigesterRow = BIO_GAS_RAJASTHAN_TOTAL > 0;

    const bdPeerRaw = bdSorted
      .filter((r) => r && (r.state || r.name))
      .filter((r) => {
        if (!skipApiRajasthanBiodigesterRow) return true;
        const st = String(r.state || r.name).trim();
        return normalizeIndiaDrillKey(st) !== rajasthanBiodigesterKey;
      })
      .map((row) => {
        const state = String(row.state || row.name).trim();
        const fb = BIODIGESTER_PEER_STATE_FALLBACK_CENTERS[state];
        let lat = Number(row.center_lat);
        let lng = Number(row.center_lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
          lat = fb?.lat ?? BIODIGESTER_INDIA_L0_PEER_HUB.lat;
          lng = fb?.lng ?? BIODIGESTER_INDIA_L0_PEER_HUB.lng;
        }
        const distToAgroM = Math.hypot(
          (lat - agroHub.lat) * mPerDegLat,
          (lng - agroHub.lng) * mPerDegLngAg,
        );
        if (distToAgroM < INDIA_PEER_SNAP_BIODIGESTER_AWAY_FROM_AGRO_M) {
          lat = BIODIGESTER_INDIA_L0_PEER_HUB.lat;
          lng = BIODIGESTER_INDIA_L0_PEER_HUB.lng;
        }
        return {
          key: `biodigester-${normalizeIndiaDrillKey(state).replace(/\s+/g, "-")}`,
          programKey: "biodigester",
          programName: PROJECT_TYPES.biodigester.name,
          title: state,
          total_projects: Number(row.total_projects) || 0,
          peerDrill: { stateLabel: state },
          lat,
          lng,
        };
      });

    let bdHubs =
      bdPeerRaw.length > 0
        ? bdPeerRaw.map((b) => ({
            ...b,
            center: [b.lat, b.lng],
            lp: INDIA_L0_BIODIGESTER_RINGS,
            useBiocharOuterFill: false,
          }))
        : [];

    const bioGasRows = BIO_GAS_RAJASTHAN_BY_DISTRICT.map((r) => {
      const g = BIO_GAS_RAJASTHAN_DISTRICT_GEO[r.name];
      if (!g) return null;
      return {
        center_lat: g.lat,
        center_lng: g.lng,
        total_projects: r.value,
      };
    }).filter(Boolean);
    const bioGasRajasthanC = bioGasRows.length ? weightedCentroidL0Rows(bioGasRows) : null;

    let biodigesterRajasthan =
      BIO_GAS_RAJASTHAN_TOTAL > 0 &&
      bioGasRajasthanC &&
      Number.isFinite(bioGasRajasthanC.lat) &&
      Number.isFinite(bioGasRajasthanC.lng)
        ? {
            key: "biodigester-rajasthan",
            programKey: "biodigester",
            programName: PROJECT_TYPES.biodigester.name,
            title: BIO_GAS_RAJASTHAN_META.region,
            total_projects: BIO_GAS_RAJASTHAN_TOTAL,
            center: [bioGasRajasthanC.lat, bioGasRajasthanC.lng],
            lp: INDIA_L0_BIODIGESTER_RINGS,
            useBiocharOuterFill: false,
            peerDrill: { stateLabel: BIO_GAS_RAJASTHAN_META.region },
            hubKpiLines: buildRajasthanStaticDigesterKpiLines(),
          }
        : null;

    const bgTgLat = Number(BIO_GAS_ALL_RADISU_MAP_HUB?.lat);
    const bgTgLng = Number(BIO_GAS_ALL_RADISU_MAP_HUB?.lng);
    let bioGasTelangana =
      BIO_GAS_RAJASTHAN_TOTAL > 0 && Number.isFinite(bgTgLat) && Number.isFinite(bgTgLng)
        ? {
            key: "bioGasTelangana",
            programKey: "bioGas",
            programName: "Bio-Gas",
            title: BIO_GAS_ALL_RADISU_MAP_REGION,
            total_projects: BIO_GAS_RAJASTHAN_TOTAL,
            center: [BIO_GAS_TELANGANA_DISPLAY_HUB.lat, BIO_GAS_TELANGANA_DISPLAY_HUB.lng],
            lp: INDIA_L0_BIOGAS_RINGS,
            useBiocharOuterFill: false,
            peerDrill: null,
            hubKpiLines: BIO_GAS_TELANGANA_ALL_RADISU_TOOLTIP_LINES,
          }
        : null;

    const ordered = [
      varriOne,
      agroOne,
      mangroveOne,
      artisanalOne,
      ...bioHubs,
      ...bdHubs,
      biodigesterRajasthan,
      bioGasTelangana,
    ].filter(Boolean);
    if (ordered.length >= 2) {
      let pts = ordered.map((h) => ({ lat: h.center[0], lng: h.center[1] }));
      pts = separateLatLngPoints(pts, INDIA_PEER_HUB_MIN_SEPARATION_M);
      ordered.forEach((h, i) => {
        h.center = [pts[i].lat, pts[i].lng];
      });
    }

    /** Varri is the geographic anchor for Telangana; collision spacing must never move it out of state. */
    const varriHub = ordered.find((h) => h.key === "varri");
    if (varriHub) {
      varriHub.center = [VARRI_TELANGANA_OVERVIEW.lat, VARRI_TELANGANA_OVERVIEW.lng];
    }
    const bioGasHub = ordered.find((h) => h.key === "bioGasTelangana");
    if (bioGasHub) {
      bioGasHub.center = [
        BIO_GAS_TELANGANA_DISPLAY_HUB.lat,
        BIO_GAS_TELANGANA_DISPLAY_HUB.lng,
      ];
    }

    return ordered;
  }, [peerData]);

  const allRadisuIntroOffsetMsByKey = useMemo(() => {
    const m = new Map();
    summaries.forEach((s, i) => {
      m.set(s.key, i * ALL_RADISU_INTRO_SEQUENCE_SPACING_MS);
    });
    return m;
  }, [summaries]);

  /** Hub fill/stroke match {@link ProgramIndiaTripleRings} CircleMarker; one row per program with states joined. */
  const mapLegendItems = useMemo(() => {
    const order = [
      "varri",
      "agroforestry",
      "mangroves",
      "biocharArtisanal",
      "biochar",
      "biodigester",
      "bioGas",
    ];
    const byPk = new Map();
    for (const s of summaries) {
      const pk = s.programKey;
      if (!pk) continue;
      const title = String(s.title ?? "").trim();
      if (!byPk.has(pk)) {
        byPk.set(pk, {
          programKey: pk,
          name:
            pk === "bioGas"
              ? "Bio-Gas"
              : (PROJECT_TYPES[pk]?.name ?? String(s.programName ?? pk).trim()) || pk,
          regions: [],
          fill: s.lp.hubFill,
          stroke: s.lp.hubStroke,
        });
      }
      const g = byPk.get(pk);
      if (title && !g.regions.includes(title)) g.regions.push(title);
    }
    const out = [];
    for (const pk of order) {
      const g = byPk.get(pk);
      if (!g) continue;
      g.regions.sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
      out.push({
        key: pk,
        name: g.name,
        region: g.regions.join(", "),
        fill: g.fill,
        stroke: g.stroke,
      });
    }
    for (const [pk, g] of byPk) {
      if (order.includes(pk)) continue;
      g.regions.sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
      out.push({
        key: pk,
        name: g.name,
        region: g.regions.join(", "),
        fill: g.fill,
        stroke: g.stroke,
      });
    }
    return out;
  }, [summaries]);

  /** Same as MapView peer India ring → Varri/Agro: open state district overview (not country L0). */
  const fromAllRadisuState = { mapviewFromAllRadisu: true };

  const handleOpenMap = (key, meta) => {
    if (key === "varri") {
      navigate("/map/varri", {
        state: {
          ...fromAllRadisuState,
          mapviewIndiaPeerDrill: { projectType: "varri", mode: "state-overview" },
        },
      });
      return;
    }
    if (key === "agroforestry") {
      navigate("/map/agroforestry", {
        state: {
          ...fromAllRadisuState,
          mapviewIndiaPeerDrill: { projectType: "agroforestry", mode: "state-overview" },
        },
      });
      return;
    }
    if (key === "mangroves") {
      navigate("/map/mangroves", {
        state: {
          ...fromAllRadisuState,
          mapviewIndiaPeerDrill: { projectType: "mangroves", mode: "state-overview" },
        },
      });
      return;
    }
    if (key === "biocharArtisanal") {
      navigate("/map/biochar-artisanal", {
        state: {
          ...fromAllRadisuState,
          mapviewIndiaPeerDrill: { projectType: "biocharArtisanal", mode: "state-overview" },
        },
      });
      return;
    }
    if (key === "biodigester") {
      const rows = Array.isArray(peerData.biodigester) ? peerData.biodigester : [];
      let stateLabel =
        meta?.stateLabel && String(meta.stateLabel).trim() ? String(meta.stateLabel).trim() : "";
      if (!stateLabel && rows.length) {
        const top = [...rows].sort(
          (a, b) => Number(b.total_projects ?? 0) - Number(a.total_projects ?? 0),
        )[0];
        stateLabel = String(top?.state || top?.name || "Karnataka").trim() || "Karnataka";
      }
      if (!stateLabel) stateLabel = "Karnataka";
      const markerKey = normalizeIndiaDrillKey(stateLabel);
      navigate("/map/biodigester", {
        state: {
          ...fromAllRadisuState,
          mapviewIndiaPeerDrill: {
            projectType: "biodigester",
            markerKey,
            drillLabel: stateLabel,
          },
        },
      });
      return;
    }
    if (key === "biochar" && meta?.stateLabel && String(meta.stateLabel).trim()) {
      const stateLabel = String(meta.stateLabel).trim();
      navigate("/map/biochar", {
        state: {
          ...fromAllRadisuState,
          mapviewIndiaPeerDrill: {
            projectType: "biochar",
            markerKey: normalizeIndiaDrillKey(stateLabel),
            drillLabel: stateLabel,
          },
        },
      });
      return;
    }
    if (key === "bioGas") {
      navigate("/biogas-map", {
        state: {
          ...fromAllRadisuState,
          bioGasMapRegion: "telangana",
        },
      });
      return;
    }
    navigate(`/map/${key}`, { state: { ...fromAllRadisuState } });
  };

  const handleLogout = () => {
    logout();
    navigate("/dashboard", { replace: true });
  };

  if (!isLoggedIn) return null;

  const stillLoading = Object.keys(peerData).length < 6;

  return (
    <div
      className="h-screen flex flex-col overflow-hidden bg-[#F5F7F2] dark:bg-[#0b1712]"
      data-testid="all-radisu"
    >
      <header className="bg-white/90 dark:bg-[#071c14]/95 border-b border-[#E1F2E6] dark:border-[#274236] z-[1000] backdrop-blur-md shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3 flex-wrap">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-xl shrink-0"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Dashboard
          </Button>
          <div className="flex items-center gap-3 shrink-0">
            <BrandLogo />
          </div>
          <div className="flex-1 min-w-0 pl-3 sm:pl-4 border-l border-[#E1F2E6] dark:border-[#274236]">
            <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.22em] text-[#3F8F5E] dark:text-[#6effa8]/85">
              India level
            </p>
            <h1 className="text-base sm:text-lg font-bold text-[#123220] dark:text-[#ecfff4] truncate">
            Projects by Type
            </h1>
           
          </div>
          <div className="flex items-center gap-2 ml-auto">
            {stillLoading && (
              <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Loading…
              </span>
            )}
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className="rounded-xl flex items-center gap-2 dark:border-[#365545] dark:text-[#d9f7e7]"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">{user?.name || "User"}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* No preferCanvas: Leaflet #6797 — canvas + custom panes steals pointer events from hub hit layers. */}
      <div className="flex-1 min-h-0 relative all-radisu-map-root">
        <MapContainer
          center={[INDIA_OVERVIEW.lat, INDIA_OVERVIEW.lng]}
          zoom={INDIA_OVERVIEW.zoom}
          className="absolute inset-0 z-0"
          style={{ width: "100%", height: "100%" }}
          zoomControl
          maxZoom={22}
        >
          <EnsureAllRadisuPanes />
          <TileLayer
            attribution='&copy; <a href="https://www.google.com/maps" rel="noopener noreferrer">Google</a>'
            url="https://mt{s}.google.com/vt/lyrs=s&hl=en&x={x}&y={y}&z={z}"
            subdomains={["0", "1", "2", "3"]}
            maxNativeZoom={21}
            maxZoom={22}
          />
          {/* Last in DOM = top in SVG hit stack; primary hubs (Varri first in `ordered`) win overlaps. */}
          {[...summaries].reverse().map((s) => {
            const labelLayout = indiaL0LabelLayoutForSummaryKey(s.key);
            return (
            <ProgramIndiaTripleRings
              key={s.key}
              programKey={s.programKey}
              programName={s.programName}
              title={s.title}
              totalProjects={s.total_projects}
              center={s.center}
              lp={s.lp}
              useBiocharOuterFill={s.useBiocharOuterFill}
              hitRenderer={hitRenderer}
              peerDrillMeta={s.peerDrill}
              mapLabelLayout={labelLayout}
              onOpenMap={handleOpenMap}
              kpiLines={s.hubKpiLines ?? kpiByKey[s.programKey]}
              kpiLoading={s.hubKpiLines ? false : kpiLoading}
              introStagger={playHubIntro}
              introStaggerOffsetMs={allRadisuIntroOffsetMsByKey.get(s.key) ?? 0}
            />
            );
          })}
        </MapContainer>
        {mapLegendItems.length > 0 ? <AllRadisuLegendCard items={mapLegendItems} /> : null}
      </div>
    </div>
  );
};

export default AllRadisu;
