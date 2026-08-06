import React, { useState, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { AuthContext } from "@/App";
import {
  MapContainer,
  TileLayer,
  LayersControl,
  Marker,
  Popup,
  Tooltip,
  useMap,
  useMapEvents,
  Circle,
  CircleMarker,
  Polygon,
  Polyline,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MapPin,
  Wheat,
  Trees,
  User,
  LogOut,
  Home,
  Search,
  Filter,
  ChevronRight,
  Layers,
  Phone,
  Calendar,
  RefreshCw,
  Loader2,
  Sprout,
  Flame,
  Droplets,
  ZoomIn,
  PieChart,
  Waves,
  Sparkles,
} from "lucide-react";
import {
  getVarriStatsByVillage,
  getVarriStatsByVillageAcrossDistrict,
  getVarriFarmersByVillage,
  getVarriFarmerPointsForDensityMap,
  getVarriTotalRecordCount,
  getVarriMapOverviewStats,
  getVarriFarmerDotsForDistrict,
  getVarriPublishedDistrictMarkers,
  getAgroforestryFastDistrictMarkers,
  getAgroforestryStatsByBlock,
  getAgroforestryStatsByVillage,
  getAgroforestryFarmersByVillage,
  getAgroforestryFarmerByRowId,
  getAgroforestryTotalRecordCount,
  getAgroforestryFarmerDotsForDistrict,
  getAgroforestryUniqueVillageCountByDistrict,
  getOverviewStats,
  AGRO_MAP_DISTRICTS,
  AGRO_UNSPECIFIED_DISTRICT,
  AGRO_OTHER_DISTRICTS_BUCKET,
  getBiocharStatsByState,
  getBiocharOverviewStats,
  getBiocharStatsByDistrict,
  getBiocharStatsBySubDistrict,
  getBiocharStatsByVillage,
  getBiocharFarmerDotsForDistrict,
  getBiocharRecordsByVillage,
  getBiocharRecordByRowId,
  getBiodigesterStatsByState,
  getBiodigesterStatsByDistrict,
  getBiodigesterStatsByMandal,
  getBiodigesterStatsByVillage,
  getBiodigesterRecordsByVillage,
  getBiodigesterRecordsByDistrict,
  getBiodigesterOverviewStats,
  getBiodigesterFarmerDotsForDistrict,
  getBiodigesterFarmerByRowId,
  searchLocations,
  PROJECT_TYPES,
  deriveBiocharRbpFromProcurementId,
  varriScatterHash,
  BIOCHAR_STAKEHOLDER_NET_WEIGHT_TONS,
} from "@/data/supabaseApi";
import {
  VARRI_HEADLINE_TOTAL_AREA_ACRES,
  VARRI_HEADLINE_TOTAL_FARMERS,
} from "@/data/varriHeadlineKpi";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "next-themes";
import {
  AGRO_L0_DOT_FILL,
  AGRO_L0_DOT_STROKE,
  AGRO_MAP_DARK_ACCENT,
} from "@/theme/agroMapTheme";
import {
  VARRI_MAP_DARK_ACCENT,
  VARRI_MAP_DARK_BORDER,
  VARRI_MAP_DARK_HEADER_BG,
  VARRI_MAP_LIGHT_HEADER_BORDER,
} from "@/theme/varriMapTheme";
import { MANGROVES_RECORDS } from "@/data/mangrovesDataset";
import {
  getMangroveDistrictMarkersForMap,
  searchMangroveLocations,
  parsePlotDetailsAcres,
} from "@/data/mangrovesAnalytics";
import {
  getMangroveMapStatsPanelCells,
  getMangroveMapStatsFooterNote,
} from "@/data/mangrovePublishedKpis";
import {
  MANGROVE_STATE_DISTRICT_RINGS,
  MANGROVE_L0_DOT_FILL,
  MANGROVE_L0_DOT_STROKE,
  MANGROVE_MAP_DARK_ACCENT,
} from "@/theme/mangroveMapTheme";
import {
  ARTISANAL_STATE_MANDAL_RINGS,
  ARTISANAL_L0_DOT_FILL,
  ARTISANAL_L0_DOT_STROKE,
  ARTISANAL_MAP_DARK_ACCENT,
} from "@/theme/biocharArtisanalMapTheme";
import {
  getArtisanalFarmerMapPoints,
  getArtisanalMandalHubMarkers,
  ARTISANAL_MAP_CENTER,
  ARTISANAL_MAP_ZOOM,
} from "@/data/biocharArtisanalGeo";
import {
  getArtisanalIndiaL0TooltipLines,
  searchArtisanalMapLocations,
} from "@/data/biocharArtisanalAnalytics";
import { BIOCHAR_ARTISANAL_OVERVIEW } from "@/theme/biocharArtisanalOverviewTheme";
import {
  BIODIGESTER_RAJASTHAN_MAP_VIEW,
  getBiodigesterRajasthanMapPanelKpiLines,
  getBiodigesterRajasthanStaticDistrictMarkers,
  getBiodigesterRajasthanSyntheticDotsAllDistricts,
  getBiodigesterRajasthanSyntheticDotsForDistrict,
} from "@/data/bioGasRajasthanStatic";
import {
  BIOCHAR_SAGAR_CEMENTS_PLANTS,
  biocharSagarPlantVisible,
} from "@/data/biocharSagarCementsPlant";

/** Distinct POI on industrial Biochar map (Telangana state / Suryapet) — larger than procurement dots. */
const BIOCHAR_SAGAR_CEMENTS_ICON_PX = 64;
const BIOCHAR_SAGAR_CEMENTS_LEAFLET_ICON = L.divIcon({
  className: "mapview-biochar-sagar-plant-icon",
  html: `<div style="pointer-events:none;width:${BIOCHAR_SAGAR_CEMENTS_ICON_PX}px;height:${BIOCHAR_SAGAR_CEMENTS_ICON_PX}px;border-radius:16px;background:linear-gradient(165deg,#fb923c,#9a3412);border:3px solid #fff;box-shadow:0 6px 22px rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;font-size:34px;line-height:1">\u{1F3ED}</div>`,
  iconSize: [BIOCHAR_SAGAR_CEMENTS_ICON_PX, BIOCHAR_SAGAR_CEMENTS_ICON_PX],
  iconAnchor: [
    Math.round(BIOCHAR_SAGAR_CEMENTS_ICON_PX / 2),
    Math.round(BIOCHAR_SAGAR_CEMENTS_ICON_PX / 2),
  ],
});

/** Drill level at which we show per-record markers (Varri: district → all villages → farmers; agro: +1 mandal step). */
const farmerDrillLevel = (pt) => {
  if (pt === "biochar" || pt === "biodigester" || pt === "biocharArtisanal") return 4;
  if (pt === "mangroves") return 4;
  if (pt === "varri") return 2;
  return 3;
};

const isDeepDrillMapProject = (pt) => pt === "biochar" || pt === "biodigester";

/** Indian state for Varri map breadcrumbs (after country “India”). */
const VARRI_REGION_STATE = "Telangana";

/** Karnataka label for Agroforestry map breadcrumbs (after country “India”). */
const AGROFORESTRY_REGION_STATE = "Karnataka";

/** Odisha label for Mangroves map breadcrumbs. */
const MANGROVES_REGION_STATE = "Odisha";
/** Telangana label for Biochar · Artisanal (Vikarabad mandals). */
const ARTISANAL_REGION_STATE = "Telangana";
/** State frame: Jagatsinghpur + Balasore clusters. */
const MANGROVES_ODISHA_OVERVIEW = { lat: 20.35, lng: 86.25, zoom: 8.35 };

/** One India L0 summary hub for Agroforestry (Karnataka frame). */
const AGRO_INDIA_L0_HUB = { lat: 12.9716, lng: 76.5 };
/**
 * Peer map only: when biodigester’s data centroid lies near {@link AGRO_INDIA_L0_HUB}, draw its India L0 hub here
 * (~150 km east) so the two 78 km summary rings barely overlap and hubs stay clickable.
 */
const BIODIGESTER_INDIA_L0_PEER_HUB = { lat: 12.78, lng: 77.92 };

/** Biochar L0 map is multi-state; sidebar label matches map center config. */
const BIOCHAR_REGION_LABEL = "India";

/** Match {@link BiocharInsights} stakeholder headline + AP/TS split (map sidebar only; rings use capped geometry below). */
const BIOCHAR_MAP_STAKEHOLDER_TOTAL_TONS = BIOCHAR_STAKEHOLDER_NET_WEIGHT_TONS;
const BIOCHAR_MAP_STAKEHOLDER_TS_T = 8521;
const BIOCHAR_MAP_STAKEHOLDER_AP_T =
  BIOCHAR_MAP_STAKEHOLDER_TOTAL_TONS - BIOCHAR_MAP_STAKEHOLDER_TS_T;

/** Default frame for Varri L0 admin (six district hubs + large buffer rings) — state-wide satellite overview. */
/** State-wide district rings + dots — tighter than India L0 so Telangana fills the viewport. */
const VARRI_TELANGANA_OVERVIEW = { lat: 17.38, lng: 78.58, zoom: 7.85 };
/**
 * Varri state view with every district ring drawn: without a cap, wheel-zoom makes 20–50 km outer
 * buffers enormous on screen and overlap. Pick one district in the sidebar to zoom in further.
 */
const VARRI_STATE_ALL_DISTRICTS_MAX_ZOOM = 10;
/** Sidebar single-district view: cap zoom for legible buffers; also passed to isolate {@link L.Map#fitBounds}. */
const VARRI_DISTRICT_ISOLATE_MAX_ZOOM = 12;
/** Meters span heuristic: blend mid+outer × mult ≈ comfortable viewport with outer ring + callout margin. */
const VARRI_DISTRICT_ISOLATE_SPAN_MULT = 2.55;
/**
 * Isolate framing: search/districts card is `absolute left-4 w-80` (~336px). Used as fitBounds padding so hub,
 * outer buffer, and east-side label share the visible strip (not shoved to a corner).
 */
const VARRI_ISOLATE_PANINSIDE_PADDING_TL = L.point(372, 92);
const VARRI_ISOLATE_PANINSIDE_PADDING_BR = L.point(212, 118);
/** Run fitBounds after {@link MapController} flyTo (duration 1s) so the final frame wins. */
const VARRI_ISOLATE_POST_FLYTO_FIT_MS = 1050;
/** India overview frame used for initial L0 landing before drilling into any project/state. */
const INDIA_OVERVIEW = { lat: 20.5937, lng: 78.9629, zoom: 5 };

/** ~6 km grid cells for Varri density blobs (similar to hexbin-style aggregate). */
const VARRI_DENSITY_CELL_DEG = 0.055;

const varriDensityFillColor = (t) => {
  const r = Math.round(255 - t * 135);
  const g = Math.round(220 - t * 185);
  const b = Math.round(170 - t * 150);
  return `rgb(${r},${g},${b})`;
};

/** Farmer record dots under district rings (reference: green fill, white stroke). */
const VARRI_VILLAGE_DOT_FILL = "#40916c";
/** Telangana L0 state map: larger than default so dots stay visible on satellite at wide zoom. */
const VARRI_L0_STATE_DOT_RADIUS = 6;

/** Concentric coverage radii (meters) scaled by district record count — reference: blue outer, greens inner, red center. */
const varriDistrictBufferRadiiM = (totalProjects) => {
  const t = Math.max(1, Number(totalProjects) || 1);
  const s = Math.sqrt(t);
  // Keep rings large enough for dense districts; slightly larger nominal outer before neighbor cap.
  const inner = Math.min(30000, Math.max(9000, 5200 + s * 92));
  return { inner, mid: inner * 1.45, outer: inner * 2.25 };
};

/** Agroforestry L0 coverage rings: slightly wider than Varri so Karnataka spread reads naturally. */
const agroDistrictBufferRadiiM = (totalProjects, districtName = "") => {
  const base = varriDistrictBufferRadiiM(totalProjects);
  const districtKey = normalizeDistrictKey(districtName);
  const scale =
    districtKey === "mysuru" ? 2.5
      : districtKey === "hassan" ? 2.4
      : 1.5;
  return {
    inner: Math.round(base.inner * scale),
    mid: Math.round(base.mid * scale),
    outer: Math.round(base.outer * scale),
  };
};

/** Mangrove L0: modest buffers (few sites per district). */
const mangroveDistrictBufferRadiiM = (totalProjects) =>
  varriDistrictBufferRadiiM(Math.max(1, Number(totalProjects) || 1));

const normalizeDistrictKey = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^a-z0-9 ]/g, "");

/** Map sidebar state row tons: stakeholder AP/TS when API biomass total is present. */
const biocharMapStakeholderStateRowTons = (item, useStakeholder) => {
  if (!useStakeholder) return Number(item?.total_projects || 0);
  const k = normalizeDistrictKey(item?.state || item?.name);
  if (k === "andhra pradesh") return BIOCHAR_MAP_STAKEHOLDER_AP_T;
  if (k === "telangana") return BIOCHAR_MAP_STAKEHOLDER_TS_T;
  return Number(item?.total_projects || 0);
};

const haversineMeters = (lat1, lng1, lat2, lng2) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lng2 - lng1);
  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
};

/** Offset a WGS84 point by ground distance; bearingDeg is clockwise from north (0=north, 90=east). */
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
 * Pie-chart-style callout: hub → elbow (radial) → label (horizontal east-west “shelf”).
 * When outerRingRadiusM is set, the label anchor is pushed east until it sits outside that radius + padding.
 */
const varriIsolateCalloutGeometry = (hubLat, hubLng, bearingDeg, distM, outerRingRadiusM = null) => {
  if (
    !Number.isFinite(hubLat) ||
    !Number.isFinite(hubLng) ||
    !Number.isFinite(bearingDeg) ||
    !Number.isFinite(distM) ||
    distM < 100
  ) {
    return {
      leaderLinePositions: [
        [hubLat, hubLng],
        [hubLat, hubLng],
      ],
      labelLat: hubLat,
      labelLng: hubLng,
    };
  }
  const radialM = Math.min(distM * 0.54, distM - 2500);
  const radialClamped = Math.max(3500, radialM);
  const elbow = offsetLatLngByMeters(hubLat, hubLng, bearingDeg, radialClamped);
  let horizontalM = Math.min(52000, Math.max(9000, distM * 0.4));
  const cosEl = Math.cos((elbow.lat * Math.PI) / 180) || 1;
  const labelLat = elbow.lat;
  let labelLng = elbow.lng + horizontalM / (111320 * cosEl);

  const minHubToLabelM =
    Number.isFinite(outerRingRadiusM) && outerRingRadiusM > 400
      ? outerRingRadiusM + Math.max(7200, outerRingRadiusM * 0.085)
      : 0;
  if (minHubToLabelM > 0) {
    let dHub = haversineMeters(hubLat, hubLng, labelLat, labelLng);
    let guard = 0;
    while (dHub < minHubToLabelM && guard < 48) {
      horizontalM += Math.max(2800, (minHubToLabelM - dHub) * 1.05);
      horizontalM = Math.min(horizontalM, 98000);
      labelLng = elbow.lng + horizontalM / (111320 * cosEl);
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

/** Bounds for Varri isolate fitBounds: outer buffer around hub plus label anchor and a little east for pill width. */
function varriIsolateMapFitBounds(hubLat, hubLng, outerM, labelLat, labelLng) {
  if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng) || !Number.isFinite(outerM) || outerM < 500) {
    return null;
  }
  const cosH = Math.cos((hubLat * Math.PI) / 180) || 1;
  const dLat = outerM / 111320;
  const dLng = outerM / (111320 * cosH);
  const b = L.latLngBounds(
    [hubLat - dLat, hubLng - dLng],
    [hubLat + dLat, hubLng + dLng],
  );
  if (Number.isFinite(labelLat) && Number.isFinite(labelLng)) {
    b.extend([labelLat, labelLng]);
    const cosL = Math.cos((labelLat * Math.PI) / 180) || 1;
    const eastPadM = 4500;
    b.extend([labelLat, labelLng + eastPadM / (111320 * cosL)]);
  }
  return b.isValid() ? b : null;
}

/** Robust “how far plots sit from hub” for ring sizing — raw max lets one GPS typo blow up the buffer (e.g. 140+ km). */
const quantileSorted = (sortedAsc, q) => {
  if (!sortedAsc.length) return 0;
  if (sortedAsc.length === 1) return sortedAsc[0];
  const pos = (sortedAsc.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo >= hi) return sortedAsc[lo];
  return sortedAsc[lo] + (sortedAsc[hi] - sortedAsc[lo]) * (pos - lo);
};

/** Shift the ring center from district HQ toward the mean of row coordinates so buffers hug real spread (esp. Narayanpet / Mahabubnagar). */
const varriBlendRingCenterTowardDots = (hubLat, hubLng, points, opts = {}) => {
  const minN = opts.minN ?? 25;
  const maxShiftM = opts.maxShiftM ?? 24000;
  const blendT = opts.blendT ?? 0.68;
  if (!Array.isArray(points) || points.length < minN) {
    return { lat: hubLat, lng: hubLng };
  }
  let sLat = 0;
  let sLng = 0;
  let n = 0;
  for (const p of points) {
    const la = Number(p.lat);
    const lo = Number(p.lng);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) continue;
    sLat += la;
    sLng += lo;
    n += 1;
  }
  if (n < minN) return { lat: hubLat, lng: hubLng };
  const cLat = sLat / n;
  const cLng = sLng / n;
  const shift = haversineMeters(hubLat, hubLng, cLat, cLng);
  if (!Number.isFinite(shift) || shift > 45000) return { lat: hubLat, lng: hubLng };
  let ringLat = hubLat + (cLat - hubLat) * blendT;
  let ringLng = hubLng + (cLng - hubLng) * blendT;
  const dRing = haversineMeters(hubLat, hubLng, ringLat, ringLng);
  if (dRing > maxShiftM) {
    const s = maxShiftM / dRing;
    ringLat = hubLat + (ringLat - hubLat) * s;
    ringLng = hubLng + (ringLng - hubLng) * s;
  }
  return { lat: ringLat, lng: ringLng };
};

/**
 * Shrink Varri L0 rings when another district hub is close, so blue buffers do not overlap (less user confusion).
 */
const varriDistrictBufferRadiiNeighborCapped = (
  totalProjects,
  hubLat,
  hubLng,
  neighborHubs,
) => {
  const base = varriDistrictBufferRadiiM(totalProjects);
  if (
    !Number.isFinite(hubLat) ||
    !Number.isFinite(hubLng) ||
    !Array.isArray(neighborHubs) ||
    neighborHubs.length === 0
  ) {
    return base;
  }
  let minD = Infinity;
  for (const o of neighborHubs) {
    const olat = Number(o.lat);
    const olng = Number(o.lng);
    if (!Number.isFinite(olat) || !Number.isFinite(olng)) continue;
    const d = haversineMeters(hubLat, hubLng, olat, olng);
    if (d < minD) minD = d;
  }
  if (!Number.isFinite(minD) || minD === Infinity || minD < 800) return base;
  // Cap outer radius vs nearest hub so rings do not swallow neighbors, but allow ~58% of
  // inter-hub distance so blue buffers still cover spread-out farmer dots in dense states.
  let maxOuter = Math.max(7200, minD * 0.58);
  if (base.outer <= maxOuter) return base;
  const scale = maxOuter / base.outer;
  return {
    inner: Math.max(3800, base.inner * scale),
    mid: Math.max(5200, base.mid * scale),
    outer: maxOuter,
  };
};

/** Uniform disk in meters around district hub so record dots fill the outer blue buffer (not stacked on the red hub). */
const varriSpreadVillageDotInBuffer = (dotId, hubLat, hubLng, outerMeters) => {
  const id = String(dotId ?? "");
  const seed = varriScatterHash(id);
  const seed2 = varriScatterHash(`${id}|buf`);
  const twoPi = 2 * Math.PI;
  const angle = (seed / 4294967296) * twoPi;
  const u = (seed2 >>> 0) / 4294967296;
  const rM = Math.sqrt(Math.max(0, Math.min(1, u))) * outerMeters * 0.98;
  const cosLat = Math.cos((hubLat * Math.PI) / 180) || 1;
  const dLat = (rM * Math.cos(angle)) / 111320;
  const dLng = (rM * Math.sin(angle)) / (111320 * cosLat);
  return { lat: hubLat + dLat, lng: hubLng + dLng };
};

/**
 * Run async tasks with a max concurrency so we do not burst Supabase with one request per district
 * (after full-table stats, agro L0 can have many districts and parallel fetches may fail or empty out).
 */
const promisePool = async (taskFns, limit) => {
  const results = new Array(taskFns.length);
  let i = 0;
  const runWorker = async () => {
    for (;;) {
      const idx = i++;
      if (idx >= taskFns.length) return;
      results[idx] = await taskFns[idx]();
    }
  };
  const n = Math.max(1, Math.min(limit, taskFns.length));
  await Promise.all(Array.from({ length: n }, runWorker));
  return results;
};

/** Batch size for adding many canvas circle markers without blocking the main thread (Varri + Agro L0). */
const MAP_L0_CANVAS_CHUNK = 3500;
/** Varri Telangana overview: larger batches + time-sliced frames so ~60k dots paint in a few frames. */
const MAP_L0_VARRI_STATE_CHUNK = 10000;
const MAP_L0_VARRI_STATE_FRAME_MS = 20;

/**
 * Thousands of L0 plantation pins on one shared Canvas renderer (fast). Avoids ~15k React Marker
 * DOM nodes, which freezes the tab for tens of seconds.
 */
function AgroPlantationCanvasDots({ dots, onDrill }) {
  const map = useMap();
  const groupRef = useRef(null);
  const rafRef = useRef(0);
  const drillRef = useRef(onDrill);
  drillRef.current = onDrill;

  useEffect(() => {
    if (!map) return undefined;
    const group = L.layerGroup().addTo(map);
    groupRef.current = group;
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      map.removeLayer(group);
      groupRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return undefined;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    group.clearLayers();
    if (!dots?.length) return undefined;

    const renderer = L.canvas({ padding: 0.55 });
    const pathOptions = {
      radius: 4,
      weight: 1,
      color: AGRO_L0_DOT_STROKE,
      fillColor: AGRO_L0_DOT_FILL,
      fillOpacity: 0.92,
      interactive: true,
      renderer,
    };

    let i = 0;
    const pump = () => {
      const n = dots.length;
      const end = Math.min(i + MAP_L0_CANVAS_CHUNK, n);
      for (; i < end; i++) {
        const dot = dots[i];
        const lat = Number(dot.lat);
        const lng = Number(dot.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        const cm = L.circleMarker([lat, lng], pathOptions);
        cm._mapviewAgroDot = dot;
        cm.on("click", (e) => {
          const d = e.target._mapviewAgroDot;
          if (d) drillRef.current(d);
        });
        cm.addTo(group);
      }
      if (i < n) {
        rafRef.current = requestAnimationFrame(pump);
      } else {
        rafRef.current = 0;
      }
    };
    rafRef.current = requestAnimationFrame(pump);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      group.clearLayers();
    };
  }, [dots]);

  return null;
}

/** Between tiles (~200) and vector overlay (400): Varri L0 rings render here so dots stay on top. */
const MAPVIEW_VARRI_RING_UNDERLAY_PANE = "mapviewVarriRingUnderlay";
/** Above district rings (350): semi-transparent black spotlight; hole keeps one district clear. */
/** Above overlayPane (400): farmer canvas dots (Leaflet creates the pane’s renderer via getRenderer). */
const MAPVIEW_VARRI_FARMER_DOTS_PANE = "mapviewVarriFarmerDots";
/** Above farmer dots (450), shadow (500), marker (600), tooltips (650), India peers (665+): isolate pill must stay visible after {@link VarriFarmerCanvasDots} bringToFront. */
const MAPVIEW_VARRI_ISOLATE_LABEL_PANE = "mapviewVarriIsolateLabel";
/** Must exceed Leaflet marker/shadow/tooltip + app peer panes so the district callout is not painted under canvas/SVG. */
const MAPVIEW_VARRI_ISOLATE_LABEL_PANE_Z = 920;
/**
 * India L0 peer program: full 78 km hit disk (below active summary so Varri/Agro own ring stays clickable).
 */
const MAPVIEW_INDIA_PEER_INTERACTIVE_PANE = "mapviewIndiaPeerInteractive";
/** Peer center hubs only — above active India capture so Biochar/Agro/etc. hubs stay tappable on the Varri map. */
const MAPVIEW_INDIA_PEER_HUB_PANE = "mapviewIndiaPeerHub";
/**
 * India L0 Varri/Agro with peers: active summary disk + hub (z 670) above peer disks (665), below peer hubs (675).
 */
const MAPVIEW_INDIA_ACTIVE_L0_CAPTURE_PANE = "mapviewIndiaActiveL0Capture";

/** Ensures {@link MAPVIEW_VARRI_RING_UNDERLAY_PANE} exists (must render inside MapContainer). */
function EnsureVarriRingUnderlayPane() {
  const map = useMap();
  useLayoutEffect(() => {
    if (!map) return;
    if (!map.getPane(MAPVIEW_VARRI_RING_UNDERLAY_PANE)) {
      const pane = map.createPane(MAPVIEW_VARRI_RING_UNDERLAY_PANE);
      pane.style.zIndex = "350";
    }
  }, [map]);
  return null;
}

/** Custom pane for canvas dots — do not pass a hand-rolled {@link L.canvas}; use {@link PathOptions.pane} only. */
function EnsureVarriFarmerDotsPane() {
  const map = useMap();
  useLayoutEffect(() => {
    if (!map) return;
    if (!map.getPane(MAPVIEW_VARRI_FARMER_DOTS_PANE)) {
      const pane = map.createPane(MAPVIEW_VARRI_FARMER_DOTS_PANE);
      pane.style.zIndex = "450";
    }
  }, [map]);
  return null;
}

function EnsureVarriIsolateLabelPane() {
  const map = useMap();
  useLayoutEffect(() => {
    if (!map) return;
    let pane = map.getPane(MAPVIEW_VARRI_ISOLATE_LABEL_PANE);
    if (!pane) {
      pane = map.createPane(MAPVIEW_VARRI_ISOLATE_LABEL_PANE);
    }
    pane.style.zIndex = String(MAPVIEW_VARRI_ISOLATE_LABEL_PANE_Z);
  }, [map]);
  return null;
}

/**
 * Isolate district callout: keep pane above farmer canvas; after parent flyTo, fit outer ring + label in the padded
 * viewport so hub, buffers, and card sit centered in the visible map strip (not bottom-left).
 * Re-stack on zoom/move only — no panInside on moveend (freeze loop).
 */
function VarriIsolateLabelPaneStackFix({
  active,
  isolateKey,
  hubLat,
  hubLng,
  labelLat,
  labelLng,
  outerRadiusM,
}) {
  const map = useMap();
  useLayoutEffect(() => {
    if (!map || !active || !isolateKey) return undefined;
    const pane = map.getPane(MAPVIEW_VARRI_ISOLATE_LABEL_PANE);
    if (!pane) return undefined;
    const lift = () => {
      pane.style.zIndex = String(MAPVIEW_VARRI_ISOLATE_LABEL_PANE_Z);
      const mapPane = map.getPane("mapPane");
      if (mapPane?.appendChild && pane.parentNode === mapPane) {
        mapPane.appendChild(pane);
      }
    };
    const fitIsolateContent = () => {
      const b = varriIsolateMapFitBounds(
        Number(hubLat),
        Number(hubLng),
        Number(outerRadiusM),
        Number(labelLat),
        Number(labelLng),
      );
      if (!b) return;
      try {
        map.fitBounds(b, {
          paddingTopLeft: VARRI_ISOLATE_PANINSIDE_PADDING_TL,
          paddingBottomRight: VARRI_ISOLATE_PANINSIDE_PADDING_BR,
          maxZoom: VARRI_DISTRICT_ISOLATE_MAX_ZOOM,
          animate: false,
        });
      } catch {
        /* ignore */
      }
      lift();
      queueMicrotask(lift);
    };
    lift();
    const t = window.setTimeout(fitIsolateContent, VARRI_ISOLATE_POST_FLYTO_FIT_MS);
    const onZoomEnd = () => {
      lift();
      queueMicrotask(lift);
    };
    map.on("zoomend", onZoomEnd);
    map.on("moveend", lift);
    return () => {
      window.clearTimeout(t);
      map.off("zoomend", onZoomEnd);
      map.off("moveend", lift);
    };
  }, [map, active, isolateKey, hubLat, hubLng, labelLat, labelLng, outerRadiusM]);
  return null;
}

/** Apply dynamic {@link L.Map#setMaxZoom} when React prop changes (MapContainer maxZoom is only initial). */
function MapMaxZoomLimiter({ maxZoom }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return undefined;
    const cap = Math.min(22, Math.max(1, Number(maxZoom) || 22));
    map.setMaxZoom(cap);
    if (map.getZoom() > cap) {
      map.setZoom(cap, { animate: false });
    }
  }, [map, maxZoom]);
  return null;
}

/** Peer India full-disk hits (z 665) + peer hub markers (z 675). */
function EnsureIndiaPeerInteractivePane() {
  const map = useMap();
  useLayoutEffect(() => {
    if (!map) return;
    if (!map.getPane(MAPVIEW_INDIA_PEER_INTERACTIVE_PANE)) {
      const pane = map.createPane(MAPVIEW_INDIA_PEER_INTERACTIVE_PANE);
      pane.style.zIndex = "665";
    }
    if (!map.getPane(MAPVIEW_INDIA_PEER_HUB_PANE)) {
      const hub = map.createPane(MAPVIEW_INDIA_PEER_HUB_PANE);
      hub.style.zIndex = "675";
    }
  }, [map]);
  return null;
}

function EnsureIndiaActiveL0CapturePane() {
  const map = useMap();
  useLayoutEffect(() => {
    if (!map) return;
    if (!map.getPane(MAPVIEW_INDIA_ACTIVE_L0_CAPTURE_PANE)) {
      const pane = map.createPane(MAPVIEW_INDIA_ACTIVE_L0_CAPTURE_PANE);
      pane.style.zIndex = "670";
    }
  }, [map]);
  return null;
}

/** Varri L0: one canvas layer for ~60k farmer row dots (avoids React CircleMarker + Popup per point). */
function VarriFarmerCanvasDots({
  dots,
  onVillageDrill,
  fillColor = VARRI_VILLAGE_DOT_FILL,
  dotRadius = 3,
  strokeColor = "#ffffff",
  strokeWidth = 1,
  fillOpacity = 0.88,
  chunkSize = MAP_L0_CANVAS_CHUNK,
  /** When set, add as many chunkSize batches as fit in this ms per animation frame (faster paint for huge L0 layers). */
  maxMsPerFrame = null,
  /** Omit for default overlay; prefer {@link MAPVIEW_VARRI_FARMER_DOTS_PANE} so dots sit above ring underlay. */
  dotPane = MAPVIEW_VARRI_FARMER_DOTS_PANE,
}) {
  const map = useMap();
  const groupRef = useRef(null);
  const rafRef = useRef(0);
  const drillRef = useRef(onVillageDrill);
  drillRef.current = onVillageDrill;

  useEffect(() => {
    if (!map) return undefined;
    const group = L.layerGroup().addTo(map);
    groupRef.current = group;
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      map.removeLayer(group);
      groupRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return undefined;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    group.clearLayers();
    if (!dots?.length) return undefined;

    // Let Leaflet’s map.getRenderer() attach a Canvas for this pane (preferCanvas). A standalone L.canvas()
    // instance often never paints when mixed with react-leaflet layers.
    const pathOptions = {
      ...(dotPane ? { pane: dotPane } : {}),
      radius: dotRadius,
      weight: strokeWidth,
      color: strokeColor,
      fillColor: fillColor,
      fillOpacity,
      interactive: true,
    };

    let i = 0;
    const pump = () => {
      const n = dots.length;
      const t0 = maxMsPerFrame != null ? performance.now() : 0;
      const slice = maxMsPerFrame != null;
      while (i < n) {
        const end = Math.min(i + chunkSize, n);
        for (; i < end; i++) {
          const dot = dots[i];
          const lat = Number(dot.lat);
          const lng = Number(dot.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
          const cm = L.circleMarker([lat, lng], pathOptions);
          cm._mapviewVarriDot = dot;
          cm.on("click", (e) => {
            const d = e.target._mapviewVarriDot;
            if (d) drillRef.current(d);
          });
          cm.addTo(group);
        }
        if (i >= n) break;
        if (slice && performance.now() - t0 >= maxMsPerFrame) break;
      }
      if (i < n) {
        rafRef.current = requestAnimationFrame(pump);
      } else {
        rafRef.current = 0;
        queueMicrotask(() => {
          try {
            group.bringToFront();
            map.invalidateSize(false);
          } catch {
            /* ignore */
          }
        });
      }
    };
    rafRef.current = requestAnimationFrame(pump);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      group.clearLayers();
    };
  }, [map, dots, fillColor, dotRadius, fillOpacity, strokeColor, strokeWidth, chunkSize, maxMsPerFrame, dotPane]);

  return null;
}

/** Cursor-following summary when the pointer is inside a Varri district outer buffer (browse-by-district L0). */
function VarriDistrictRadiusHover({
  active,
  markers,
  varriRadiiByDistrictKey,
  varriRingCenterByKey,
  radiiForItem,
}) {
  const map = useMap();
  const [hover, setHover] = useState(null);

  useMapEvents({
    mousemove: (e) => {
      if (!active || !Array.isArray(markers) || markers.length === 0) {
        setHover(null);
        return;
      }
      let best = null;
      let bestDist = Infinity;
      const latlng = e.latlng;
      for (const item of markers) {
        const dk = normalizeDistrictKey(item.district || item.name || "");
        const rc = varriRingCenterByKey?.get?.(dk);
        const clat = rc ? Number(rc.lat) : Number(item.center_lat);
        const clng = rc ? Number(rc.lng) : Number(item.center_lng);
        if (!Number.isFinite(clat) || !Number.isFinite(clng)) continue;
        const radii =
          typeof radiiForItem === "function"
            ? radiiForItem(item)
            : varriRadiiByDistrictKey && varriRadiiByDistrictKey.has(dk)
              ? varriRadiiByDistrictKey.get(dk)
              : varriDistrictBufferRadiiM(item.total_projects);
        const { inner, mid, outer } = radii;
        const d = map.distance(latlng, L.latLng(clat, clng));
        if (d <= outer && d < bestDist) {
          bestDist = d;
          best = { item, inner, mid, outer };
        }
      }
      if (!best) {
        setHover(null);
        return;
      }
      const p = map.latLngToContainerPoint(latlng);
      const it = best.item;
      const name =
        it.name || it.state || it.district || it.mandal || it.village;
      setHover({
        x: p.x,
        y: p.y,
        name,
        records: Number(it.total_projects || 0),
        inner: best.inner,
        mid: best.mid,
        outer: best.outer,
      });
    },
    mouseout: () => setHover(null),
  });

  if (!active || !hover) return null;
  return createPortal(
    <div
      className="pointer-events-none rounded-xl border border-[#cde8d8] bg-white/95 px-4 py-3.5 text-left shadow-lg dark:border-[#355848] dark:bg-[#10241b]/95"
      style={{
        position: "absolute",
        left: hover.x,
        top: hover.y,
        zIndex: 4500,
        minWidth: 232,
        minHeight: 118,
        transform: "translate(-50%, calc(-100% - 10px))",
      }}
    >
      <div className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
        District
      </div>
      <div className="font-semibold text-[15px] leading-snug text-[#123220] dark:text-[#e8fff2] mt-0.5">
        {hover.name}
      </div>
      <div className="mt-3 flex justify-between gap-6 text-xs">
        <span className="text-slate-600 dark:text-slate-300">Records</span>
        <span className="font-semibold tabular-nums text-[#123220] dark:text-[#e8fff2]">
          {hover.records.toLocaleString()}
        </span>
      </div>
      <div className="mt-2.5 text-[11px] leading-relaxed text-slate-700 dark:text-slate-200 pb-0.5">
        Inner {(hover.inner / 1000).toFixed(1)} km · Mid {(hover.mid / 1000).toFixed(1)} km · Outer{" "}
        {(hover.outer / 1000).toFixed(1)} km
      </div>
    </div>,
    map.getContainer(),
  );
}

/**
 * Biodigester state→district overview (e.g. Karnataka): ring vector clicks often never fire under
 * {@link MapContainer} {@code preferCanvas} + tile stacks. Drill by map click + hub distance (same {@link varriDistrictBufferRadiiM} outer as drawn rings).
 */
function BiodigesterDistrictOverviewMapClick({ active, markers, onPickDistrict, ringHitTest }) {
  const map = useMap();
  const activeRef = useRef(active);
  const markersRef = useRef(markers);
  const pickRef = useRef(onPickDistrict);
  const hitRef = useRef(ringHitTest);
  activeRef.current = active;
  markersRef.current = markers;
  pickRef.current = onPickDistrict;
  hitRef.current = ringHitTest;
  useMapEvents({
    click: (e) => {
      if (!activeRef.current) return;
      const list = markersRef.current;
      if (!Array.isArray(list) || list.length === 0) return;
      const pt = e.latlng;
      let best = null;
      let bestDist = Infinity;
      const hitFn = hitRef.current;
      for (const item of list) {
        const dk = normalizeDistrictKey(item.district || item.name || "");
        const hit = typeof hitFn === "function" ? hitFn(item, dk) : null;
        const clat = Number(hit?.lat ?? item.center_lat);
        const clng = Number(hit?.lng ?? item.center_lng);
        if (!Number.isFinite(clat) || !Number.isFinite(clng)) continue;
        const outer =
          Number.isFinite(Number(hit?.outer)) && Number(hit.outer) > 0
            ? Number(hit.outer)
            : varriDistrictBufferRadiiM(Number(item.total_projects) || 1).outer;
        const d = map.distance(pt, L.latLng(clat, clng));
        if (d <= outer && d < bestDist) {
          bestDist = d;
          best = item;
        }
      }
      if (best) pickRef.current(best);
    },
  });
  return null;
}

/** Farmer-level click assist: if a user clicks near a small dot, open the nearest record sheet. */
function FarmerDotClickAssist({ active, farmers, onSelect }) {
  const map = useMap();
  useMapEvents({
    click: (e) => {
      if (!active || !Array.isArray(farmers) || farmers.length === 0) return;
      const clickPt = map.latLngToContainerPoint(e.latlng);
      let best = null;
      let bestPx = Number.POSITIVE_INFINITY;
      for (const f of farmers) {
        const lat = Number(f?.lat);
        const lng = Number(f?.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        const p = map.latLngToContainerPoint([lat, lng]);
        const dx = p.x - clickPt.x;
        const dy = p.y - clickPt.y;
        const d = Math.hypot(dx, dy);
        if (d < bestPx) {
          bestPx = d;
          best = f;
        }
      }
      if (best && bestPx <= 14) onSelect(best);
    },
  });
  return null;
}

const getBiocharCoverageRadius = (totalProjects, level) => {
  const safeTotal = Math.max(1, Number(totalProjects) || 1);
  if (level === 0) {
    // India L0: small hubs (Guntur / Suryapet) — keep outer buffer compact so rings stay on land.
    const base = 18500;
    const dynamic = Math.min(Math.sqrt(safeTotal) * 260, 5500);
    return Math.min(base + dynamic, 26500);
  }
  const baseByLevel = [90000, 55000, 30000, 16000];
  const li = Math.max(1, Math.min(level, baseByLevel.length - 1));
  const base = baseByLevel[li];
  const dynamic = Math.min(Math.sqrt(safeTotal) * 1200, 22000);
  return base + dynamic;
};

/** India L0 map: one palette per program (coverage rings + hubs; no record dots at this zoom). */
const INDIA_L0_VARRI_RINGS = {
  outer: { stroke: "#22c55e", fill: "#86efac" },
  mid: { stroke: "#4ade80", fill: "#bbf7d0" },
  inner: { stroke: "#16a34a", fill: "#dcfce7" },
  hubStroke: "#ffffff",
  hubFill: "#15803d",
};
/** Telangana district overview: blue outer ring + green buffers + red hub (matches map legend / product reference). */
const VARRI_STATE_DISTRICT_RINGS = {
  outer: { stroke: "#1e88e5", fill: "#90caf9" },
  mid: { stroke: "#689f38", fill: "#c5e1a5" },
  inner: { stroke: "#aed581", fill: "#e8f5d4" },
  hubStroke: "#ffffff",
  hubFill: "#c62828",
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
/** India L0 Biochar coverage + hub (user request: black radii on map). */
const INDIA_L0_BIOCHAR_COVER = "#0a0a0a";
/** Multi-state Biochar L0 rings (AP + Telangana); procurement canvas dots only after opening a state (L1). */
const INDIA_L0_BIOCHAR_RINGS = {
  outer: { stroke: "#c2410c", fill: "#fed7aa" },
  mid: { stroke: "#ea580c", fill: "#fdba74" },
  inner: { stroke: "#f97316", fill: "#ffedd5" },
  hubStroke: "#ffffff",
  hubFill: "#ea580c",
};
const INDIA_L0_BIODIGESTER_COVER = "#92400e";
const INDIA_L0_UNIFORM_OUTER_RADIUS_M = 78000;
const INDIA_L0_UNIFORM_MID_RADIUS_M = Math.round(INDIA_L0_UNIFORM_OUTER_RADIUS_M * 0.68);
const INDIA_L0_UNIFORM_INNER_RADIUS_M = Math.round(INDIA_L0_UNIFORM_OUTER_RADIUS_M * 0.42);
const INDIA_L0_COVER_STROKE_WEIGHT = 3;
const INDIA_L0_COVER_FILL_OPACITY = 0.22;

const indiaL0CoverPathOptions = (hex) => ({
  color: hex,
  fillColor: hex,
  fillOpacity: INDIA_L0_COVER_FILL_OPACITY,
  weight: INDIA_L0_COVER_STROKE_WEIGHT,
});

const pickNearestMarkerByLatLng = (items, lat, lng) => {
  if (!Array.isArray(items) || items.length === 0) return null;
  const targetLat = Number(lat);
  const targetLng = Number(lng);
  if (!Number.isFinite(targetLat) || !Number.isFinite(targetLng)) return null;

  let best = null;
  let bestScore = Number.POSITIVE_INFINITY;

  items.forEach((it) => {
    const itLat = Number(it?.center_lat);
    const itLng = Number(it?.center_lng);
    if (!Number.isFinite(itLat) || !Number.isFinite(itLng)) return;
    const latScale = Math.cos((targetLat * Math.PI) / 180) || 1;
    const dLat = itLat - targetLat;
    const dLng = (itLng - targetLng) * latScale;
    const score = dLat * dLat + dLng * dLng;
    if (score < bestScore) {
      best = it;
      bestScore = score;
    }
  });

  return best;
};

/** Weighted centroid of L0 marker rows (biochar/biodigester states; peers) for one national summary circle. */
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

/** Minimum spacing between India L0 peer hub markers when data centroids pile up (e.g. Agro vs Biodigester in Karnataka). */
const INDIA_PEER_HUB_MIN_SEPARATION_M = 52000;

/** If biodigester centroid is within this distance of the Agro peer hub, snap display to {@link BIODIGESTER_INDIA_L0_PEER_HUB}. */
const INDIA_PEER_SNAP_BIODIGESTER_AWAY_FROM_AGRO_M = 95000;

/**
 * If (lat,lng) is closer than minDistM to the anchor, push it outward along the anchor→point ray so hubs stay separately clickable.
 */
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

/** Row with the largest total_projects (for drill / pending marker key). */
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

const disambiguateOverlappingPoints = (records = []) => {
  const groups = new Map();

  records.forEach((record, idx) => {
    const lat = Number(record?.lat);
    const lng = Number(record?.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ record, idx, lat, lng });
  });

  const output = new Array(records.length);
  groups.forEach((group) => {
    if (group.length === 1) {
      const g = group[0];
      output[g.idx] = {
        farmer: g.record,
        center: [g.lat, g.lng],
        overlapCount: 1,
      };
      return;
    }

    // Spread exact-overlap points in a spiral so each record is individually clickable.
    const baseRadiusMeters = 10;
    group.forEach((g, i) => {
      const turns = 2.399963229728653; // golden angle
      const angle = i * turns;
      const radiusMeters = baseRadiusMeters + Math.floor(i / 4) * 6;
      const dLat = (radiusMeters / 111320) * Math.sin(angle);
      const denom = 111320 * Math.max(Math.cos((g.lat * Math.PI) / 180), 0.2);
      const dLng = (radiusMeters / denom) * Math.cos(angle);

      output[g.idx] = {
        farmer: g.record,
        center: [g.lat + dLat, g.lng + dLng],
        overlapCount: group.length,
      };
    });
  });

  return records.map((farmer, idx) =>
    output[idx] || {
      farmer,
      center: [Number(farmer?.lat) || 0, Number(farmer?.lng) || 0],
      overlapCount: 1,
    },
  );
};

// Fix Leaflet default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const createCustomIcon = (color, size = 24) => {
  const s = Math.max(10, Number(size) || 24);
  const border = Math.max(2, Math.round(s * 0.125));
  const anchor = Math.round(s / 2);
  return L.divIcon({
    className: "custom-div-icon",
    html: `<div style="background-color: ${color}; width: ${s}px; height: ${s}px; border-radius: 50%; border: ${border}px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [s, s],
    iconAnchor: [anchor, anchor],
  });
};

const escapeHtmlForVarriMapLabel = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Varri Telangana isolate callout: DISTRICT / name / farmer count / buffer km.
 * Left-center anchor = horizontal leg meets pill’s west edge.
 */
const varriIsolatedDistrictDivIcon = ({
  districtName,
  recordCount,
  innerKm,
  midKm,
  outerKm,
  recordLabel = "Farmer",
  captionUpper = "DISTRICT",
  calloutVariant = "varri",
}) => {
  const nameEsc = escapeHtmlForVarriMapLabel(districtName);
  const recN = Math.max(0, Math.round(Number(recordCount) || 0));
  const recEsc = escapeHtmlForVarriMapLabel(recN.toLocaleString("en-IN"));
  const ik = escapeHtmlForVarriMapLabel(String(innerKm));
  const mk = escapeHtmlForVarriMapLabel(String(midKm));
  const ok = escapeHtmlForVarriMapLabel(String(outerKm));
  const labelEsc = escapeHtmlForVarriMapLabel(recordLabel);
  const capEsc = escapeHtmlForVarriMapLabel(captionUpper);
  const w = 400;
  const h = 168;
  const isArtisanal = calloutVariant === "artisanal";
  const shell = isArtisanal
    ? "background:rgba(28,20,16,0.94);border:1px solid rgba(253,186,116,0.42);box-shadow:0 4px 22px rgba(0,0,0,0.55)"
    : "background:rgba(6,54,38,0.92);border:1px solid rgba(255,255,255,0.35);box-shadow:0 4px 20px rgba(0,0,0,0.5)";
  const num = isArtisanal
    ? "font-variant-numeric:tabular-nums;font-weight:800;color:#FDBA74"
    : "font-variant-numeric:tabular-nums;font-weight:800;color:#bbf7d0";
  const html = `<div style="pointer-events:none;box-sizing:border-box;width:${w}px;min-height:${h}px;padding:16px 18px 18px;border-radius:16px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;text-align:left;text-transform:none;${shell};text-shadow:0 1px 2px rgba(0,0,0,0.55)">
    <div style="font-size:11px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;opacity:0.72;margin-bottom:6px">${capEsc}</div>
    <div style="font-size:19px;font-weight:800;line-height:1.2;margin-bottom:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${nameEsc}</div>
    <div style="font-size:19px;font-weight:600;line-height:1.35;margin-bottom:12px"><span style="opacity:0.78;font-weight:700">${labelEsc}</span> <span style="${num}">${recEsc}</span></div>
    <div style="font-size:12px;font-weight:700;line-height:1.5;opacity:0.82;padding-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Inner ${ik} km · Mid ${mk} km · Outer ${ok} km</div>
  </div>`;
  return L.divIcon({
    className: "mapview-varri-isolate-district-label",
    html: html.replace(/\n\s*/g, ""),
    iconSize: [w, h],
    iconAnchor: [0, Math.round(h / 2)],
  });
};

const indiaL0DistrictRingPalette = (projectType) => {
  if (projectType === "varri") return INDIA_L0_VARRI_RINGS;
  if (projectType === "agroforestry") return INDIA_L0_AGRO_RINGS;
  if (projectType === "biodigester") return INDIA_L0_BIODIGESTER_RINGS;
  if (projectType === "biochar") return INDIA_L0_BIOCHAR_RINGS;
  return INDIA_L0_VARRI_RINGS;
};

function IndiaL0ProgramTooltip({ program, title, detail }) {
  return (
    <div className="min-w-[148px] px-0.5 py-0.5">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">{program}</div>
      <div className="text-xs font-semibold leading-tight text-slate-900">{title}</div>
      {detail ? (
        <div className="mt-1 text-[11px] tabular-nums text-slate-700">{detail}</div>
      ) : null}
    </div>
  );
}

const MapController = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center && zoom) {
      map.flyTo(center, zoom, { duration: 1 });
    }
  }, [center, zoom, map]);
  return null;
};


const formatBiocharDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

/** Agro village view: red plot + corner handles (reference UI), vs default project-color fill. */
const AGRO_VILLAGE_PLOT = {
  stroke: "#c62828",
  fill: "#e53935",
  fillOpacity: 0.34,
  weight: 2,
  vertexFill: "#ffffff",
  vertexStroke: "#c62828",
  vertexRadius: 5,
};

/** GeoJSON Polygon / MultiPolygon under farmer point (e.g. coconut `geom` or parsed `geo_coordinates`). */
const FarmerGeoBoundary = ({
  farmer,
  projectColor,
  onSelectFarmer,
  boundaryStyle,
  plotMode,
}) => {
  const g = farmer?.polygon;
  if (!g?.coordinates?.length) return null;
  const agroVillage = plotMode === "agroVillage";
  const stroke = agroVillage ? AGRO_VILLAGE_PLOT.stroke : projectColor;
  const fill = agroVillage ? AGRO_VILLAGE_PLOT.fill : projectColor;
  const fillOpacity =
    boundaryStyle?.fillOpacity ??
    (agroVillage ? AGRO_VILLAGE_PLOT.fillOpacity : 0.38);
  const weight = boundaryStyle?.weight ?? (agroVillage ? AGRO_VILLAGE_PLOT.weight : 2);

  const opts = {
    pathOptions: {
      color: stroke,
      fillColor: fill,
      fillOpacity,
      weight,
    },
    eventHandlers: {
      click: () => onSelectFarmer(farmer),
      mousedown: () => onSelectFarmer(farmer),
      touchstart: () => onSelectFarmer(farmer),
    },
  };

  const vertexDots = (ring, keyPrefix) => {
    if (!agroVillage || !ring?.length) return null;
    let pts = [...ring];
    const f0 = pts[0];
    const f1 = pts[pts.length - 1];
    if (
      f0 &&
      f1 &&
      f0[0] === f1[0] &&
      f0[1] === f1[1]
    ) {
      pts = pts.slice(0, -1);
    }
    return pts.map((c, i) => (
      <CircleMarker
        key={`${keyPrefix}-vx-${i}`}
        center={[c[1], c[0]]}
        radius={AGRO_VILLAGE_PLOT.vertexRadius}
        pathOptions={{
          color: AGRO_VILLAGE_PLOT.vertexStroke,
          fillColor: AGRO_VILLAGE_PLOT.vertexFill,
          fillOpacity: 1,
          weight: 2,
        }}
        eventHandlers={{
          click: () => onSelectFarmer(farmer),
          mousedown: () => onSelectFarmer(farmer),
          touchstart: () => onSelectFarmer(farmer),
        }}
      />
    ));
  };

  const t = String(g.type || "Polygon").toLowerCase();
  if (t === "polygon") {
    const ring = g.coordinates[0];
    if (!ring?.length) return null;
    return (
      <>
        <Polygon positions={ring.map((c) => [c[1], c[0]])} {...opts} />
        {vertexDots(ring, `${farmer.id ?? "plot"}`)}
      </>
    );
  }
  if (t === "multipolygon") {
    return (
      <>
        {g.coordinates.map((poly, i) => {
          const ring = poly[0];
          if (!ring?.length) return null;
          return (
            <React.Fragment key={`${farmer.id ?? "f"}-${i}`}>
              <Polygon positions={ring.map((c) => [c[1], c[0]])} {...opts} />
              {vertexDots(ring, `${farmer.id ?? "plot"}-${i}`)}
            </React.Fragment>
          );
        })}
      </>
    );
  }
  return null;
};

/**
 * Bottom strip on map stats card → Insights by default, or optional override (e.g. biodigester L1 “Show All” on map).
 */
function MapStatsPanelInsightsRow({ shortcut, navigate, buttonLabel, onButtonClick }) {
  if (!shortcut?.Icon) return null;
  const IconCmp = shortcut.Icon;
  const borderClass =
    shortcut.statsFooterBorderClass ?? "border-t border-slate-200/80 dark:border-[#2f4f3f]";
  const buttonClass =
    shortcut.statsFooterButtonClass ??
    "w-full flex items-center justify-center gap-2 py-2.5 px-2 text-[11px] sm:text-xs font-semibold bg-slate-600/[0.07] dark:bg-white/[0.06] hover:bg-slate-600/[0.14] dark:hover:bg-white/[0.11] text-[#123220] dark:text-[#e8fff2] transition-colors";
  const label = buttonLabel ?? shortcut.label;
  return (
    <div className={borderClass}>
      <button
        type="button"
        className={buttonClass}
        onClick={() => (onButtonClick ? onButtonClick() : navigate(shortcut.path))}
        data-testid={`${shortcut.testId}-stats-panel`}
        title={onButtonClick ? "Show all districts on the map" : undefined}
      >
        <IconCmp className="h-4 w-4 shrink-0" style={{ color: shortcut.bg }} aria-hidden />
        <span>{label}</span>
      </button>
    </div>
  );
}

const MapView = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const mapviewFromAllRadisu = Boolean(location.state?.mapviewFromAllRadisu);
  const preservedMapviewLocationState = () =>
    location.state?.mapviewFromAllRadisu ? { mapviewFromAllRadisu: true } : {};
  const { projectType: urlProjectType } = useParams();
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);

  const pathBiocharArtisanal =
    location.pathname === "/map/biochar-artisanal" ||
    location.pathname.endsWith("/map/biochar-artisanal");
  const VALID_PROJECT_TYPES = [
    "varri",
    "agroforestry",
    "biochar",
    "biodigester",
    "mangroves",
    "biocharArtisanal",
  ];
  const projectType = pathBiocharArtisanal
    ? "biocharArtisanal"
    : urlProjectType && VALID_PROJECT_TYPES.includes(urlProjectType)
      ? urlProjectType
      : "biodigester";

  // Map centers for different project types
  const MAP_CENTERS = {
    varri: { ...INDIA_OVERVIEW, state: "India" },
    agroforestry: { ...AGRO_INDIA_L0_HUB, zoom: 8, state: "India" },
    biochar: { lat: 16.85, lng: 79.35, zoom: 7, state: "India" },
    biodigester: { ...INDIA_OVERVIEW, state: "India" },
    mangroves: { ...MANGROVES_ODISHA_OVERVIEW, state: "India" },
    biocharArtisanal: {
      lat: ARTISANAL_MAP_CENTER[0],
      lng: ARTISANAL_MAP_CENTER[1],
      zoom: ARTISANAL_MAP_ZOOM,
      state: "India",
    },
  };

  const safeCenter = MAP_CENTERS[projectType] || MAP_CENTERS.varri;
  const [mapCenter, setMapCenter] = useState([safeCenter.lat, safeCenter.lng]);
  const [mapZoom, setMapZoom] = useState(safeCenter.zoom);
  /** India L0 active ring/hub on custom pane: {@link MapContainer} uses preferCanvas — invisible canvas fills often get no pointer events; SVG hits reliably. */
  const activeIndiaL0HitSvgRenderer = useMemo(() => L.svg({ padding: 0.5 }), []);

  // Drilldown state
  const [drillLevel, setDrillLevel] = useState(0);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedMandal, setSelectedMandal] = useState(null);
  const [selectedVillage, setSelectedVillage] = useState(null);
  /** For Varri/Agro at drillLevel 0: "india" means country overview, "state" means state district overview. */
  const [l0OverviewScope, setL0OverviewScope] = useState("india");
  /** Varri: “admin” = Telangana district rings (L0), then village markers (L1); “density” = heatmap. */
  const [varriViewMode, setVarriViewMode] = useState("admin");
  /** Telangana L0: sidebar picked district — zoom + isolate (null = all districts). */
  const [varriL0ListFocusKey, setVarriL0ListFocusKey] = useState(null);
  /** Karnataka L0: same isolate pattern as Varri; Agro data + {@link agroDistrictBufferRadiiM} only. */
  const [agroL0ListFocusKey, setAgroL0ListFocusKey] = useState(null);
  /** Odisha L0: sidebar district isolate (rings + plot dots + callout). */
  const [mangroveL0ListFocusKey, setMangroveL0ListFocusKey] = useState(null);
  /** Vikarabad artisanal L0: sidebar mandal isolate (same pattern as mangrove districts). */
  const [artisanalL0ListFocusKey, setArtisanalL0ListFocusKey] = useState(null);
  const [artisanalOverviewRecordDots, setArtisanalOverviewRecordDots] = useState([]);
  const [varriDensityPoints, setVarriDensityPoints] = useState([]);
  const [varriTotalCount, setVarriTotalCount] = useState(null);
  const [varriOverviewStats, setVarriOverviewStats] = useState(null);
  /** District overview: one point per farmer row inside each district’s buffer rings (matches record counts). */
  const [varriOverviewRecordDots, setVarriOverviewRecordDots] = useState([]);
  const [varriL0DotsHydrating, setVarriL0DotsHydrating] = useState(false);
  /** Agroforestry L0: one dot per agroforestry upload row per district. */
  const [agroOverviewRecordDots, setAgroOverviewRecordDots] = useState([]);
  /** True while L0 plantation points are still being merged onto the map (large payloads are streamed in batches). */
  const [agroL0DotsHydrating, setAgroL0DotsHydrating] = useState(false);
  /** Full `agroforesty_upload` row count (matches insights “Records by district” total). */
  const [agroTotalRecordCount, setAgroTotalRecordCount] = useState(null);
  /** L0 overview: plot land area (acres) and distinct villages summed across hub districts. */
  const [agroL0OverviewAcres, setAgroL0OverviewAcres] = useState(null);
  const [agroL0OverviewVillages, setAgroL0OverviewVillages] = useState(null);
  /** Biodigester: one canvas dot per submission row after opening a district (not on state→districts overview). */
  const [biodigesterOverviewRecordDots, setBiodigesterOverviewRecordDots] = useState([]);
  const [biodigesterL1DotsHydrating, setBiodigesterL1DotsHydrating] = useState(false);
  /** Biochar L1 district map: one canvas dot per procurement row (L0 India = rings only, no dots). */
  const [biocharOverviewRecordDots, setBiocharOverviewRecordDots] = useState([]);
  /** Varri L1: full district row count (e.g. 8,971) — not the capped mandal sample sum. */
  /** Biochar: full procurement row count from Railway API (same source as overview stats). */
  const [biocharTotalCount, setBiocharTotalCount] = useState(null);
  /** Biochar L0: tons / distinct farmers / distinct clusters from overview stats. */
  const [biocharL0Kpis, setBiocharL0Kpis] = useState(null);
  /** Biochar L1 sidebar: highlighted district row after zoom-from-list (map data only). */
  const [biocharL1ListHighlightKey, setBiocharL1ListHighlightKey] = useState(null);
  /** Biodigester: full submission count from Supabase (same source as insights overview). */
  const [biodigesterTotalCount, setBiodigesterTotalCount] = useState(null);
  /** Biodigester L0: submissions / units / farmers / villages from {@link getBiodigesterOverviewStats}. */
  const [biodigesterL0Kpis, setBiodigesterL0Kpis] = useState(null);
  /** At India (L0): markers for projects that are not the active dropdown selection — drawn as faint coverage underlays. */
  /** India L0 peer keys merge in as each fetch completes; start {} so the map never waits on `null`. */
  const [indiaPeerL0Markers, setIndiaPeerL0Markers] = useState({});
  /** When clicking another project's India radius, switch route then auto-drill once that L0 data is loaded. */
  const [pendingIndiaProjectDrill, setPendingIndiaProjectDrill] = useState(null);
  /** When true, do not auto-open Rajasthan after India L0 (breadcrumb “India”). Cleared on project switch. */
  const biodigesterUserChoseIndiaRef = useRef(false);
  // Data state
  const [markers, setMarkers] = useState([]);
  const [farmers, setFarmers] = useState([]);

  /**
   * Varri L0: neighbor-capped base, ring center blended toward dot centroid; outer radius from spread of
   * distances with outlier resistance (99.9th %ile + padding) so one district is not dominated by a few bad GPS rows.
   */
  const [varriL0RadiiByDistrictKey, varriL0RingCenterByDistrictKey] = useMemo(() => {
    const emptyR = new Map();
    const emptyC = new Map();
    if (projectType !== "varri") return [emptyR, emptyC];
    const hubs = markers
      .map((m) => ({
        key: normalizeDistrictKey(m.district || m.name),
        lat: Number(m.center_lat),
        lng: Number(m.center_lng),
        total: Number(m.total_projects) || 1,
      }))
      .filter((h) => h.key && Number.isFinite(h.lat) && Number.isFinite(h.lng));
    const dotsByKey = new Map();
    if (Array.isArray(varriOverviewRecordDots) && varriOverviewRecordDots.length > 0) {
      for (const dot of varriOverviewRecordDots) {
        const k = normalizeDistrictKey(dot.district);
        if (!k) continue;
        const lat = Number(dot.lat);
        const lng = Number(dot.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        let arr = dotsByKey.get(k);
        if (!arr) {
          arr = [];
          dotsByKey.set(k, arr);
        }
        arr.push({ lat, lng });
      }
    }
    const radiiMap = new Map();
    const centerMap = new Map();
    for (const h of hubs) {
      const neighborHubs = hubs.filter((o) => o.key !== h.key);
      const neighborPts = neighborHubs.map((o) => ({ lat: o.lat, lng: o.lng }));
      const base = varriDistrictBufferRadiiNeighborCapped(h.total, h.lat, h.lng, neighborPts);

      const points = dotsByKey.get(h.key) || [];
      const rc = varriBlendRingCenterTowardDots(h.lat, h.lng, points);
      centerMap.set(h.key, rc);

      const distFromRing = [];
      for (const p of points) {
        const d = haversineMeters(rc.lat, rc.lng, p.lat, p.lng);
        if (Number.isFinite(d)) distFromRing.push(d);
      }

      if (distFromRing.length === 0) {
        radiiMap.set(h.key, base);
        continue;
      }
      distFromRing.sort((a, b) => a - b);
      const dMax = distFromRing[distFromRing.length - 1];
      const p99 = quantileSorted(distFromRing, 0.99);
      const p999 = quantileSorted(distFromRing, 0.999);
      const nominalOuter = varriDistrictBufferRadiiM(h.total).outer;
      // Prefer covering all points inside the blue outer ring; only trim obvious GPS spikes.
      let spreadMax = dMax;
      if (h.key === "narayanpet") {
        spreadMax = Math.min(dMax, p99 * 1.22 + 6500, nominalOuter * 1.45, 72000);
      } else if (dMax > 98000 && dMax > p99 * 5.5) {
        spreadMax = Math.min(dMax, p999 * 1.35 + 12000);
      }
      const ABS_MAX_OUTER_M = 115000;
      let needOuter = Math.max(
        base.outer,
        Math.min(spreadMax * 1.32 + 5500, ABS_MAX_OUTER_M),
      );

      if (needOuter <= base.outer + 1) {
        radiiMap.set(h.key, base);
        continue;
      }
      const s = needOuter / base.outer;
      radiiMap.set(h.key, {
        inner: Math.max(3200, base.inner * s),
        mid: Math.max(4500, base.mid * s),
        outer: needOuter,
      });
    }
    return [radiiMap, centerMap];
  }, [projectType, markers, varriOverviewRecordDots]);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [selectedFarmer, setSelectedFarmer] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  /** Biochar: state name for drill-down (separate from selectedDistrict = district). */
  const [biocharState, setBiocharState] = useState(null);
  /** Biodigester L0 state rows (for header links to switch state without going back to India). */
  const [biodigesterL0StateList, setBiodigesterL0StateList] = useState([]);

  const projectConfig = PROJECT_TYPES[projectType];
  const projectColor = projectConfig?.color || "#1A4D2E";
  const isBiochar = projectType === "biochar";
  const isBiodigester = projectType === "biodigester";
  const isAgroforestryMap = projectType === "agroforestry";
  const isMangrovesMap = projectType === "mangroves";
  const isVarriMap = projectType === "varri";
  const isBiocharArtisanalMap = projectType === "biocharArtisanal";
  /** Biodigester · Rajasthan L1 full state: six-metric KPI hero (reference totals). */
  const biodigesterRajasthanDistOverview =
    projectType === "biodigester" &&
    drillLevel === 1 &&
    !selectedDistrict &&
    String(biocharState || "").trim().toLowerCase() === "rajasthan";
  /** Rajasthan reference map: one district isolated at L1 — rings + synthetic dots (not Supabase mandal drill). */
  const biodigesterRajasthanDistrictIsolate =
    projectType === "biodigester" &&
    drillLevel === 1 &&
    Boolean(selectedDistrict) &&
    String(biocharState || "").trim().toLowerCase() === "rajasthan";

  /**
   * Biodigester state→districts (e.g. Karnataka): nudge ring hub + outer radius toward GPS dot centroid so buffers
   * stay aligned with real submissions (Varri L0 parity). Skipped for Rajasthan reference rows.
   */
  const [biodigesterL1RadiiByDistrictKey, biodigesterL1RingCenterByDistrictKey] = useMemo(() => {
    const emptyR = new Map();
    const emptyC = new Map();
    if (projectType !== "biodigester" || drillLevel !== 1 || !biocharState) {
      return [emptyR, emptyC];
    }
    if (biodigesterRajasthanDistOverview || biodigesterRajasthanDistrictIsolate) {
      return [emptyR, emptyC];
    }
    const hubs = markers
      .map((m) => ({
        key: normalizeDistrictKey(m.district || m.name),
        lat: Number(m.center_lat),
        lng: Number(m.center_lng),
        total: Number(m.total_projects) || 1,
      }))
      .filter((h) => h.key && Number.isFinite(h.lat) && Number.isFinite(h.lng));
    if (hubs.length === 0) return [emptyR, emptyC];

    const dotsByKey = new Map();
    const dots = biodigesterOverviewRecordDots;
    if (Array.isArray(dots) && dots.length > 0) {
      for (const dot of dots) {
        const k = normalizeDistrictKey(dot.district);
        if (!k) continue;
        const lat = Number(dot.lat);
        const lng = Number(dot.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
        let arr = dotsByKey.get(k);
        if (!arr) {
          arr = [];
          dotsByKey.set(k, arr);
        }
        arr.push({ lat, lng });
      }
    }

    const radiiMap = new Map();
    const centerMap = new Map();
    for (const h of hubs) {
      const neighborHubs = hubs.filter((o) => o.key !== h.key);
      const neighborPts = neighborHubs.map((o) => ({ lat: o.lat, lng: o.lng }));
      const base = varriDistrictBufferRadiiNeighborCapped(h.total, h.lat, h.lng, neighborPts);

      const points = dotsByKey.get(h.key) || [];
      const rc = varriBlendRingCenterTowardDots(h.lat, h.lng, points, {
        minN: 12,
        maxShiftM: 28000,
        blendT: 0.72,
      });
      centerMap.set(h.key, rc);

      const distFromRing = [];
      for (const p of points) {
        const d = haversineMeters(rc.lat, rc.lng, p.lat, p.lng);
        if (Number.isFinite(d)) distFromRing.push(d);
      }

      if (distFromRing.length === 0) {
        radiiMap.set(h.key, base);
        continue;
      }
      distFromRing.sort((a, b) => a - b);
      const dMax = distFromRing[distFromRing.length - 1];
      const p99 = quantileSorted(distFromRing, 0.99);
      const p999 = quantileSorted(distFromRing, 0.999);
      let spreadMax = dMax;
      if (dMax > 98000 && dMax > p99 * 5.5) {
        spreadMax = Math.min(dMax, p999 * 1.35 + 12000);
      }
      const ABS_MAX_OUTER_M = 115000;
      let needOuter = Math.max(
        base.outer,
        Math.min(spreadMax * 1.32 + 5500, ABS_MAX_OUTER_M),
      );

      if (needOuter <= base.outer + 1) {
        radiiMap.set(h.key, base);
        continue;
      }
      const s = needOuter / base.outer;
      radiiMap.set(h.key, {
        inner: Math.max(3200, base.inner * s),
        mid: Math.max(4500, base.mid * s),
        outer: needOuter,
      });
    }
    return [radiiMap, centerMap];
  }, [
    projectType,
    drillLevel,
    biocharState,
    markers,
    biodigesterOverviewRecordDots,
    biodigesterRajasthanDistOverview,
    biodigesterRajasthanDistrictIsolate,
  ]);

  const biocharDarkInput = "dark:bg-[#1a0f09] dark:border-[#5a2b18] dark:text-[#fdf0dc] dark:placeholder:text-[#d9bfa5]";
  const biocharDarkHover = "dark:hover:bg-[#2a150d]";
  const biocharDarkText = "dark:text-[#f5dcc0]";
  const biocharDarkMuted = "dark:text-[#d9bfa5]";
  /** Biodigester: match BiodigesterInsights dark/light tokens. */
  const biodigesterDarkInput =
    "dark:bg-[#06332f] dark:border-[#134E4A] dark:text-[#CCFBF1] dark:placeholder:text-[#7CBEB4]";
  const biodigesterDarkMuted = "dark:text-[#7CBEB4]";
  const biodigesterDarkText = "dark:text-[#CCFBF1]";
  /** Overlay panels: base utilities; dark fills use inline styles (match insights pages, avoid bg-card / dark: misses). */
  const mapOverlayCardClass = isBiochar || isBiodigester
    ? "rounded-2xl border p-4 shadow-xl backdrop-blur-md"
    : isBiocharArtisanalMap
      ? "rounded-2xl border p-4 shadow-xl backdrop-blur-md"
    : isAgroforestryMap
      ? "glass-panel-agro"
      : isMangrovesMap
        ? "glass-panel-mangrove"
        : isVarriMap
          ? "glass-panel-varri"
          : "glass-panel dark:border-[#2f4f3f] dark:bg-[#10241b]/90";
  const mapMarkerColor = isBiochar ? "#BA4F14" : projectColor;
  const mapMaxZoom =
    (projectType === "varri" &&
      drillLevel === 0 &&
      l0OverviewScope === "state" &&
      !varriL0ListFocusKey) ||
    (projectType === "agroforestry" &&
      drillLevel === 0 &&
      l0OverviewScope === "state" &&
      !agroL0ListFocusKey) ||
    (projectType === "mangroves" && drillLevel === 0 && !mangroveL0ListFocusKey) ||
    (projectType === "biocharArtisanal" && drillLevel === 0 && !artisanalL0ListFocusKey)
      ? VARRI_STATE_ALL_DISTRICTS_MAX_ZOOM
      : 22;

  const { resolvedTheme } = useTheme();
  /** Align map shell / header / panels with BiocharInsights theme (page #050403, cards #2A1008 family). */
  const biocharMapPanelStyle = !isBiochar
    ? undefined
    : resolvedTheme === "dark"
      ? { backgroundColor: "rgba(42, 16, 8, 0.97)", borderColor: "#4A2415" }
      : { backgroundColor: "rgba(255, 255, 255, 0.94)", borderColor: "#EDE7DE" };
  const biocharPageBg =
    !isBiochar ? undefined : resolvedTheme === "dark" ? "#050403" : "#FAF9F7";
  const biocharHeaderShellStyle = !isBiochar
    ? undefined
    : resolvedTheme === "dark"
      ? {
          backgroundColor: "rgba(42, 16, 8, 0.96)",
          borderBottomColor: "#4A2415",
        }
      : {
          backgroundColor: "rgba(255, 255, 255, 0.92)",
          borderBottomColor: "#EDE7DE",
        };
  const biocharLeafletBg =
    !isBiochar ? undefined : resolvedTheme === "dark" ? "#050403" : "#ebe6df";
  /** Match {@link BiodigesterInsights} page + header tokens (teal / mint, not Biochar Artisanal brown). */
  const biodigesterMapPanelStyle = !isBiodigester
    ? undefined
    : resolvedTheme === "dark"
      ? { backgroundColor: "rgba(6, 22, 20, 0.92)", borderColor: "#134E4A" }
      : { backgroundColor: "rgba(255, 255, 255, 0.94)", borderColor: "#CCFBF1" };
  const biodigesterPageBg =
    !isBiodigester
      ? undefined
      : resolvedTheme === "dark"
        ? "#040f0e"
        : "#F0FDFA";
  const biodigesterHeaderShellStyle = !isBiodigester
    ? undefined
    : resolvedTheme === "dark"
      ? {
          backgroundColor: "rgba(6, 22, 20, 0.92)",
          borderBottomColor: "#134E4A",
        }
      : {
          backgroundColor: "rgba(255, 255, 255, 0.92)",
          borderBottomColor: "#CCFBF1",
        };
  const biodigesterLeafletBg =
    !isBiodigester
      ? undefined
      : resolvedTheme === "dark"
        ? "#040f0e"
        : "#ecfdf5";
  const artisanalMapPanelStyle = !isBiocharArtisanalMap
    ? undefined
    : resolvedTheme === "dark"
      ? {
          backgroundColor: "rgba(28, 20, 16, 0.97)",
          borderColor: BIOCHAR_ARTISANAL_OVERVIEW.analyticsBorder,
        }
      : {
          backgroundColor: "rgba(255, 252, 249, 0.94)",
          borderColor: BIOCHAR_ARTISANAL_OVERVIEW.border,
        };
  const artisanalPageBg =
    !isBiocharArtisanalMap ? undefined : resolvedTheme === "dark"
      ? BIOCHAR_ARTISANAL_OVERVIEW.analyticsBg
      : BIOCHAR_ARTISANAL_OVERVIEW.pageBg;
  const artisanalHeaderShellStyle = !isBiocharArtisanalMap
    ? undefined
    : resolvedTheme === "dark"
      ? {
          backgroundColor: "rgba(28, 20, 16, 0.96)",
          borderBottomColor: BIOCHAR_ARTISANAL_OVERVIEW.analyticsBorder,
        }
      : {
          backgroundColor: "rgba(255, 252, 249, 0.96)",
          borderBottomColor: BIOCHAR_ARTISANAL_OVERVIEW.border,
        };
  const artisanalLeafletBg =
    !isBiocharArtisanalMap ? undefined : resolvedTheme === "dark"
      ? BIOCHAR_ARTISANAL_OVERVIEW.analyticsBg
      : "#ebe8e3";
  const mapOverlayPanelStyle = isBiochar
    ? biocharMapPanelStyle
    : isBiodigester
      ? biodigesterMapPanelStyle
      : isBiocharArtisanalMap
        ? artisanalMapPanelStyle
        : undefined;
  /** Farmer sheet (detail panel): align biodigester with BiodigesterInsights inks and cards. */
  const sheetInk = isBiochar
    ? "dark:text-[#fdf0dc]"
    : isBiodigester
      ? biodigesterDarkText
      : "dark:text-[#ecfff4]";
  const sheetMuted = isBiochar
    ? "dark:text-[#d9bfa5]"
    : isBiodigester
      ? biodigesterDarkMuted
      : "dark:text-slate-400";
  const sheetMutedSoft = isBiochar
    ? "dark:text-[#d9bfa5]"
    : isBiodigester
      ? biodigesterDarkMuted
      : "dark:text-slate-300";
  const sheetHeroBg = isBiochar
    ? "dark:bg-[#1b0d08] dark:border dark:border-[#5a2b18]"
    : isBiodigester
      ? "dark:bg-[#06332f] dark:border dark:border-[#134E4A]"
      : "dark:bg-[#1e3228] dark:border dark:border-[#355746]";
  const sheetFieldBg = isBiochar
    ? "dark:bg-[#2a130a] dark:border-[#6b3219]"
    : isBiodigester
      ? "dark:bg-[#06332f] dark:border-[#134E4A]"
      : "dark:bg-[#243d32] dark:border-[#355746]";
  const sheetBorderT = isBiochar
    ? "dark:border-[#6b3219]"
    : isBiodigester
      ? "dark:border-[#134E4A]"
      : "dark:border-[#355746]";
  const sheetMonoCoord = isBiochar
    ? "dark:text-[#f8c887]"
    : isBiodigester
      ? "dark:text-[#5EEAD4]"
      : "dark:text-[#9fffd0]";
  const sheetLinkDark = isBiochar ? "dark:text-[#f39e44]" : isBiodigester ? "dark:text-[#5EEAD4]" : "";
  const sheetAgentBg = isBiochar
    ? "dark:bg-[#1b0d08] dark:border dark:border-[#5a2b18] dark:text-[#fdf0dc]"
    : isBiodigester
      ? "dark:bg-[#06332f] dark:border dark:border-[#134E4A] dark:text-[#CCFBF1]"
      : "dark:bg-[#1e3228] dark:border dark:border-[#355746] dark:text-slate-100";
  /** Program accent for buttons, stats, breadcrumbs — never mix Varri teal with Agro forest green. */
  const mapProgramUiAccent = useMemo(() => {
    if (isBiocharArtisanalMap) {
      return resolvedTheme === "dark" ? ARTISANAL_MAP_DARK_ACCENT : projectColor;
    }
    if (isBiodigester) {
      return resolvedTheme === "dark" ? "#2DD4BF" : PROJECT_TYPES.biodigester.color;
    }
    if (isMangrovesMap) {
      return resolvedTheme === "dark" ? MANGROVE_MAP_DARK_ACCENT : projectColor;
    }
    if (isAgroforestryMap) {
      return resolvedTheme === "dark" ? AGRO_MAP_DARK_ACCENT : projectColor;
    }
    if (isVarriMap) {
      return resolvedTheme === "dark" ? VARRI_MAP_DARK_ACCENT : projectColor;
    }
    return projectColor;
  }, [
    isBiocharArtisanalMap,
    isBiodigester,
    isMangrovesMap,
    isAgroforestryMap,
    isVarriMap,
    resolvedTheme,
    projectColor,
  ]);

  const mapBreadcrumbHoverClass = useMemo(() => {
    if (isBiochar) return "font-medium hover:text-amber-800 dark:hover:text-[#f39e44]";
    if (isBiocharArtisanalMap)
      return "font-medium hover:text-[#9A3412] dark:hover:text-[#FDBA74]";
    if (isBiodigester)
      return "font-medium hover:text-[#0f766e] dark:hover:text-[#5EEAD4]";
    if (isVarriMap) return "font-medium hover:text-[#059669] dark:hover:text-[#35F38E]";
    if (isAgroforestryMap) return "font-medium hover:text-[#1A4D2E] dark:hover:text-[#7FC952]";
    if (isMangrovesMap) return "font-medium hover:text-[#0E7490] dark:hover:text-[#5EEAD4]";
    return "font-medium hover:text-[#1A4D2E] dark:hover:text-[#9ce9c1]";
  }, [
    isBiochar,
    isBiocharArtisanalMap,
    isBiodigester,
    isVarriMap,
    isAgroforestryMap,
    isMangrovesMap,
  ]);

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
    }
  }, [isLoggedIn, navigate]);

  // Biochar: log drill state to the browser console (filter DevTools by "[Biochar map]")
  useEffect(() => {
    if (projectType !== "biochar") return;
    console.info("[Biochar map]", {
      drillLevel,
      clusterMarkers: markers.length,
      recordPins: farmers.length,
      state: biocharState,
      district: selectedDistrict,
      subDistrict: selectedMandal,
      village: selectedVillage,
      loading,
    });
  }, [
    projectType,
    drillLevel,
    markers.length,
    farmers.length,
    biocharState,
    selectedDistrict,
    selectedMandal,
    selectedVillage,
    loading,
  ]);

  useEffect(() => {
    setBiocharL1ListHighlightKey(null);
  }, [biocharState, drillLevel, projectType]);

  useEffect(() => {
    if (projectType !== "varri") {
      setVarriTotalCount(null);
      setVarriOverviewStats(null);
      return;
    }
    let cancelled = false;
    Promise.all([getVarriTotalRecordCount(), getVarriMapOverviewStats()])
      .then(([n, overview]) => {
        if (cancelled) return;
        setVarriTotalCount(n > 0 ? n : null);
        setVarriOverviewStats(overview || null);
      })
      .catch(() => {
        if (!cancelled) {
          setVarriTotalCount(null);
          setVarriOverviewStats(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [projectType]);

  useEffect(() => {
    if (projectType !== "agroforestry") {
      setAgroTotalRecordCount(null);
      setAgroL0OverviewAcres(null);
      setAgroL0OverviewVillages(null);
      return;
    }
    // Fast-first render: show cached dashboard acres immediately, then refresh from API.
    try {
      const raw = window.localStorage.getItem("agrigeo.dashboard.stats.v1");
      const cached = raw ? JSON.parse(raw) : null;
      const a = Number(cached?.agroforestry_total_plot_land_area_acres);
      if (Number.isFinite(a) && a >= 0) {
        setAgroL0OverviewAcres(a);
      }
    } catch {
      // ignore cache parse issues
    }
    let cancelled = false;
    getAgroforestryTotalRecordCount()
      .then((n) => {
        if (cancelled) return;
        setAgroTotalRecordCount(typeof n === "number" && n >= 0 ? n : null);
      })
      .catch(() => {
        if (!cancelled) setAgroTotalRecordCount(null);
      });

    getOverviewStats()
      .then((s) => {
        if (cancelled) return;
        const a = s?.agroforestry_total_plot_land_area_acres;
        setAgroL0OverviewAcres(
          typeof a === "number" && Number.isFinite(a) ? a : null,
        );
      })
      .catch(() => {
        if (!cancelled) setAgroL0OverviewAcres(null);
      });

    Promise.all(
      AGRO_MAP_DISTRICTS.map((d) =>
        getAgroforestryUniqueVillageCountByDistrict(d),
      ),
    )
      .then((vals) => {
        if (cancelled) return;
        const t = vals.reduce((sum, n) => sum + (Number(n) || 0), 0);
        setAgroL0OverviewVillages(Number.isFinite(t) ? t : null);
      })
      .catch(() => {
        if (!cancelled) setAgroL0OverviewVillages(null);
      });

    return () => {
      cancelled = true;
    };
  }, [projectType]);

  useEffect(() => {
    if (projectType !== "biochar") {
      setBiocharTotalCount(null);
      setBiocharL0Kpis(null);
      return;
    }
    let cancelled = false;
    getBiocharOverviewStats()
      .then((s) => {
        if (!cancelled && s) {
          const stockPointRowsCount = Array.isArray(s.stockPointRows)
            ? s.stockPointRows.length
            : null;
          setBiocharL0Kpis({
            totalTons:
              typeof s.totalNetWeightTon === "number" && Number.isFinite(s.totalNetWeightTon)
                ? s.totalNetWeightTon
                : null,
            totalFarmers:
              typeof s.totalFarmers === "number" && Number.isFinite(s.totalFarmers)
                ? s.totalFarmers
                : null,
            totalClusters:
              typeof stockPointRowsCount === "number" && Number.isFinite(stockPointRowsCount)
                ? stockPointRowsCount
                : typeof s.totalClusters === "number" && Number.isFinite(s.totalClusters)
                  ? s.totalClusters
                : null,
          });
        }
        if (
          !cancelled &&
          s &&
          typeof s.totalNetWeightTon === "number" &&
          s.totalNetWeightTon >= 0
        ) {
          setBiocharTotalCount(s.totalNetWeightTon);
          return;
        }
        if (!cancelled && s && typeof s.totalRecords === "number" && s.totalRecords >= 0) {
          setBiocharTotalCount(s.totalRecords);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBiocharTotalCount(null);
          setBiocharL0Kpis(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [projectType]);

  useEffect(() => {
    if (projectType !== "biodigester") {
      setBiodigesterTotalCount(null);
      setBiodigesterL0Kpis(null);
      return;
    }
    let cancelled = false;
    getBiodigesterOverviewStats()
      .then((s) => {
        if (cancelled || !s) return;
        if (typeof s.totalRecords === "number" && s.totalRecords >= 0) {
          setBiodigesterTotalCount(s.totalRecords);
        }
        setBiodigesterL0Kpis({
          farmerSubmissions:
            typeof s.farmerSubmissions === "number" && Number.isFinite(s.farmerSubmissions)
              ? s.farmerSubmissions
              : typeof s.totalRecords === "number" && Number.isFinite(s.totalRecords)
                ? s.totalRecords
                : null,
          tempUploadTableTotal:
            typeof s.tempUploadTableTotal === "number" && Number.isFinite(s.tempUploadTableTotal)
              ? s.tempUploadTableTotal
              : null,
          farmerSubmissionsTableTotal:
            typeof s.farmerSubmissionsTableTotal === "number" &&
            Number.isFinite(s.farmerSubmissionsTableTotal)
              ? s.farmerSubmissionsTableTotal
              : null,
          totalUnits:
            typeof s.totalUnits === "number" && Number.isFinite(s.totalUnits) ? s.totalUnits : null,
          totalFarmers:
            typeof s.totalFarmers === "number" && Number.isFinite(s.totalFarmers)
              ? s.totalFarmers
              : null,
          totalVillages:
            typeof s.totalVillages === "number" && Number.isFinite(s.totalVillages)
              ? s.totalVillages
              : null,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setBiodigesterTotalCount(null);
          setBiodigesterL0Kpis(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [projectType]);

  useEffect(() => {
    if (drillLevel !== 0) {
      setIndiaPeerL0Markers(null);
      return;
    }
    if (projectType === "biochar") {
      setIndiaPeerL0Markers({});
      return;
    }
    let cancelled = false;
    const safe = (p) =>
      Promise.resolve(p).catch((err) => {
        console.warn("India peer L0 fetch failed:", err);
        return null;
      });

    // Reset then hydrate each peer independently. Promise.all on Biochar/Biodigester blocks the whole
    // India map for minutes; Varri's own L0 must not wait on those slower APIs.
    setIndiaPeerL0Markers({});

    if (projectType !== "varri") {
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
      ).then((v) => {
        if (cancelled || !Array.isArray(v)) return;
        setIndiaPeerL0Markers((prev) => ({ ...prev, varri: v }));
      });
    }

    if (projectType !== "agroforestry") {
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
      ).then((a) => {
        if (cancelled || !Array.isArray(a)) return;
        setIndiaPeerL0Markers((prev) => ({ ...prev, agroforestry: a }));
      });
    }

    if (projectType !== "biochar") {
      safe(getBiocharStatsByState()).then((b) => {
        if (cancelled || !Array.isArray(b)) return;
        setIndiaPeerL0Markers((prev) => ({ ...prev, biochar: b }));
      });
    }

    if (projectType !== "biodigester") {
      safe(getBiodigesterStatsByState()).then((bd) => {
        if (cancelled || !Array.isArray(bd)) return;
        setIndiaPeerL0Markers((prev) => ({ ...prev, biodigester: bd }));
      });
    }

    if (projectType !== "mangroves" && MANGROVES_RECORDS.length > 0) {
      setIndiaPeerL0Markers((prev) => ({
        ...prev,
        mangroves: [
          {
            district: MANGROVES_REGION_STATE,
            name: MANGROVES_REGION_STATE,
            total_projects: MANGROVES_RECORDS.length,
            center_lat: MANGROVES_ODISHA_OVERVIEW.lat,
            center_lng: MANGROVES_ODISHA_OVERVIEW.lng,
          },
        ],
      }));
    }

    return () => {
      cancelled = true;
    };
  }, [drillLevel, projectType]);

  useEffect(() => {
    if (projectType !== "varri") {
      setVarriOverviewRecordDots([]);
      return;
    }

    // L0 admin — Telangana state scope only: one dot per farmer row per district (skip fetch on India L0).
    if (
      varriViewMode === "admin" &&
      drillLevel === 0 &&
      l0OverviewScope === "state" &&
      markers.length > 0
    ) {
      const districts = [
        ...new Set(markers.map((m) => m.district || m.name).filter(Boolean)),
      ];
      if (!districts.length) {
        setVarriOverviewRecordDots([]);
        return;
      }
      let cancelled = false;
      setVarriL0DotsHydrating(true);
      Promise.all(districts.map((d) => getVarriFarmerDotsForDistrict(d)))
        .then((chunks) => {
          if (!cancelled) setVarriOverviewRecordDots(chunks.flat().filter(Boolean));
        })
        .catch(() => {
          if (!cancelled) setVarriOverviewRecordDots([]);
        })
        .finally(() => {
          if (!cancelled) setVarriL0DotsHydrating(false);
        });
      return () => {
        cancelled = true;
        setVarriL0DotsHydrating(false);
      };
    }

    setVarriOverviewRecordDots([]);
  }, [projectType, varriViewMode, drillLevel, markers, l0OverviewScope]);

  useEffect(() => {
    if (projectType !== "agroforestry") {
      setAgroOverviewRecordDots([]);
      return;
    }

    /** Karnataka L0 state: same pattern as Varri Telangana — one dot per upload row per district, pooled fetches. */
    const l0StateOverview =
      drillLevel === 0 && l0OverviewScope === "state" && markers.length > 0;
    if (l0StateOverview) {
      const districts = [
        ...new Set(markers.map((m) => m.district || m.name).filter(Boolean)),
      ];
      if (!districts.length) {
        setAgroOverviewRecordDots([]);
        return;
      }
      let cancelled = false;
      setAgroL0DotsHydrating(true);
      const taskFns = districts.map((d) => () => getAgroforestryFarmerDotsForDistrict(d));
      promisePool(taskFns, 4)
        .then((chunks) => {
          if (!cancelled) setAgroOverviewRecordDots(chunks.flat().filter(Boolean));
        })
        .catch(() => {
          if (!cancelled) setAgroOverviewRecordDots([]);
        })
        .finally(() => {
          if (!cancelled) setAgroL0DotsHydrating(false);
        });
      return () => {
        cancelled = true;
        setAgroL0DotsHydrating(false);
      };
    }

    if (drillLevel !== 1 || !selectedDistrict || markers.length === 0) {
      setAgroOverviewRecordDots([]);
      return;
    }
    const dist = String(selectedDistrict).trim();
    if (!dist) {
      setAgroOverviewRecordDots([]);
      return;
    }
    let cancelled = false;
    setAgroL0DotsHydrating(true);
    getAgroforestryFarmerDotsForDistrict(dist)
      .then((rows) => {
        if (cancelled) return;
        setAgroOverviewRecordDots(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setAgroOverviewRecordDots([]);
      })
      .finally(() => {
        if (!cancelled) setAgroL0DotsHydrating(false);
      });
    return () => {
      cancelled = true;
      setAgroL0DotsHydrating(false);
    };
  }, [projectType, drillLevel, markers, selectedDistrict, l0OverviewScope]);

  useEffect(() => {
    if (projectType !== "biochar") {
      setBiocharOverviewRecordDots([]);
      return;
    }
    if (markers.length === 0) {
      setBiocharOverviewRecordDots([]);
      return;
    }

    let taskFns;
    if (drillLevel === 0) {
      setBiocharOverviewRecordDots([]);
      return;
    } else if (drillLevel === 1) {
      taskFns = markers
        .map((m) => m.district || m.name)
        .filter(Boolean)
        .map((d) => () => getBiocharFarmerDotsForDistrict(biocharState || "", d));
    } else {
      setBiocharOverviewRecordDots([]);
      return;
    }

    if (!taskFns.length) {
      setBiocharOverviewRecordDots([]);
      return;
    }
    let cancelled = false;
    promisePool(taskFns, 4)
      .then((chunks) => {
        if (!cancelled) setBiocharOverviewRecordDots(chunks.flat());
      })
      .catch(() => {
        if (!cancelled) setBiocharOverviewRecordDots([]);
      });
    return () => {
      cancelled = true;
    };
  }, [projectType, drillLevel, markers, biocharState]);

  useEffect(() => {
    if (projectType !== "biodigester") {
      setBiodigesterOverviewRecordDots([]);
      return;
    }
    const rajasthan =
      String(biocharState || "").trim().toLowerCase() === "rajasthan";
    const rajL1Overview =
      drillLevel === 1 && !selectedDistrict && rajasthan && biocharState;
    const rajL1Isolate =
      drillLevel === 1 && Boolean(selectedDistrict) && rajasthan;
    const apiL1Overview =
      drillLevel === 1 && !selectedDistrict && biocharState && !rajasthan;
    const showDots =
      drillLevel < farmerDrillLevel(projectType) &&
      Boolean(biocharState) &&
      (drillLevel === 1 || (Boolean(selectedDistrict) && drillLevel >= 2));
    if (!showDots) {
      setBiodigesterOverviewRecordDots([]);
      return;
    }

    if (rajL1Overview) {
      let cancelled = false;
      setBiodigesterL1DotsHydrating(true);
      setBiodigesterOverviewRecordDots([]);
      queueMicrotask(() => {
        if (cancelled) return;
        const rows = getBiodigesterRajasthanSyntheticDotsAllDistricts();
        setBiodigesterOverviewRecordDots(Array.isArray(rows) ? rows : []);
        setBiodigesterL1DotsHydrating(false);
      });
      return () => {
        cancelled = true;
        setBiodigesterL1DotsHydrating(false);
      };
    }

    if (rajL1Isolate) {
      let cancelled = false;
      setBiodigesterL1DotsHydrating(true);
      setBiodigesterOverviewRecordDots([]);
      queueMicrotask(() => {
        if (cancelled) return;
        const rows = getBiodigesterRajasthanSyntheticDotsForDistrict(selectedDistrict);
        setBiodigesterOverviewRecordDots(Array.isArray(rows) ? rows : []);
        setBiodigesterL1DotsHydrating(false);
      });
      return () => {
        cancelled = true;
        setBiodigesterL1DotsHydrating(false);
      };
    }

    if (apiL1Overview) {
      setBiodigesterOverviewRecordDots([]);
      const districts = [
        ...new Set(markers.map((m) => m.district || m.name).filter(Boolean)),
      ];
      if (!districts.length) {
        setBiodigesterOverviewRecordDots([]);
        return;
      }
      let cancelled = false;
      setBiodigesterL1DotsHydrating(true);
      const taskFns = districts.map(
        (d) => () => getBiodigesterFarmerDotsForDistrict(biocharState, d),
      );
      promisePool(taskFns, 4)
        .then((chunks) => {
          if (!cancelled) setBiodigesterOverviewRecordDots(chunks.flat().filter(Boolean));
        })
        .catch(() => {
          if (!cancelled) setBiodigesterOverviewRecordDots([]);
        })
        .finally(() => {
          if (!cancelled) setBiodigesterL1DotsHydrating(false);
        });
      return () => {
        cancelled = true;
        setBiodigesterL1DotsHydrating(false);
      };
    }

    setBiodigesterOverviewRecordDots([]);
    let cancelled = false;
    setBiodigesterL1DotsHydrating(true);
    getBiodigesterFarmerDotsForDistrict(biocharState, selectedDistrict)
      .then((rows) => {
        if (!cancelled) setBiodigesterOverviewRecordDots(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setBiodigesterOverviewRecordDots([]);
      })
      .finally(() => {
        if (!cancelled) setBiodigesterL1DotsHydrating(false);
      });
    return () => {
      cancelled = true;
      setBiodigesterL1DotsHydrating(false);
    };
  }, [projectType, drillLevel, markers, biocharState, selectedDistrict]);

  // Load initial data when project type changes
  useEffect(() => {
    const center = MAP_CENTERS[projectType] || MAP_CENTERS.varri;
    setMapCenter([center.lat, center.lng]);
    setMapZoom(center.zoom);
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setBiocharState(null);
    setPendingIndiaProjectDrill((prev) => {
      if (!prev) return null;
      return prev.projectType === projectType ? prev : null;
    });
    setL0OverviewScope(
      projectType === "mangroves" || projectType === "biocharArtisanal" ? "state" : "india",
    );
    setFarmers([]);
    setBiodigesterL0StateList([]);
    setVarriL0ListFocusKey(null);
    setAgroL0ListFocusKey(null);
    setMangroveL0ListFocusKey(null);
    setArtisanalL0ListFocusKey(null);
    setArtisanalOverviewRecordDots([]);
    if (projectType === "biodigester") {
      biodigesterUserChoseIndiaRef.current = false;
    }
    // Clear markers for every program switch so async loadDistricts() cannot race with
    // pendingIndiaProjectDrill (Varri district rows must not match Biochar state keys).
    setMarkers([]);
    if (projectType === "varri") {
      setVarriViewMode("admin");
      setVarriOverviewRecordDots([]);
      setAgroOverviewRecordDots([]);
      setBiodigesterOverviewRecordDots([]);
      setBiocharOverviewRecordDots([]);
      setVarriDensityPoints([]);
      loadDistricts();
    } else {
      setVarriViewMode("density");
      setVarriDensityPoints([]);
      setVarriOverviewRecordDots([]);
      setAgroOverviewRecordDots([]);
      setBiodigesterOverviewRecordDots([]);
      setBiocharOverviewRecordDots([]);
      loadDistricts();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when projectType changes
  }, [projectType]);

  // Load districts
  const loadDistricts = async () => {
    setLoading(true);
    try {
      let data;
      if (projectType === "varri") {
        // Show the district overview immediately; farmer dots hydrate progressively afterward.
        data = getVarriPublishedDistrictMarkers();
      } else if (projectType === "agroforestry") {
        data = await getAgroforestryFastDistrictMarkers();
      } else if (projectType === "biochar") {
        data = await getBiocharStatsByState();
      } else if (projectType === "biodigester") {
        data = await getBiodigesterStatsByState();
      } else if (projectType === "mangroves") {
        data = getMangroveDistrictMarkersForMap();
      } else if (projectType === "biocharArtisanal") {
        data = getArtisanalMandalHubMarkers();
      }
      setMarkers(data || []);
    } catch (error) {
      console.error("Error loading districts:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectType !== "biodigester") return;
    if (drillLevel !== 0) return;
    if (!Array.isArray(markers) || markers.length === 0) return;
    if (markers[0]?.district != null) return;
    setBiodigesterL0StateList(markers.map((m) => ({ ...m })));
  }, [projectType, drillLevel, markers]);

  useEffect(() => {
    if (projectType !== "biodigester") return;
    if (drillLevel !== 1) return;
    if (!biocharState) return;
    if (biodigesterL0StateList.length > 0) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await getBiodigesterStatsByState();
        if (cancelled) return;
        setBiodigesterL0StateList(data || []);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [projectType, drillLevel, biocharState, biodigesterL0StateList.length]);

  // Handle search
  useEffect(() => {
    const doSearch = async () => {
      if (searchQuery.length < 2) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const results =
          projectType === "mangroves"
            ? searchMangroveLocations(searchQuery)
            : projectType === "biocharArtisanal"
              ? searchArtisanalMapLocations(searchQuery)
              : await searchLocations(searchQuery, projectType);
        setSearchResults(results);
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setSearching(false);
      }
    };
    const timer = setTimeout(doSearch, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, projectType]);

  useEffect(() => {
    if (projectType !== "biocharArtisanal") {
      setArtisanalOverviewRecordDots([]);
      return;
    }
    if (drillLevel !== 0 || markers.length === 0) {
      setArtisanalOverviewRecordDots([]);
      return;
    }
    const pts = getArtisanalFarmerMapPoints().map((p) => ({
      ...p,
      district: p.mandal,
      id: p.id,
    }));
    setArtisanalOverviewRecordDots(pts);
  }, [projectType, drillLevel, markers.length]);

  // Handle district click (L0 → L1), or biochar state click (L0 → L1)
  const handleDistrictClick = async (item) => {
    if (projectType === "varri" && drillLevel === 0 && l0OverviewScope === "india") {
      goVarriStateDistrictOverview();
      return;
    }
    if (projectType === "agroforestry" && drillLevel === 0 && l0OverviewScope === "india") {
      goAgroStateDistrictOverview();
      return;
    }
    if (projectType === "mangroves" && drillLevel === 0) {
      focusMapOnMangroveDistrict(item);
      setLoading(false);
      return;
    }
    if (projectType === "biocharArtisanal" && drillLevel === 0) {
      focusMapOnArtisanalMandal(item);
      setLoading(false);
      return;
    }
    if (projectType === "varri") setVarriL0ListFocusKey(null);
    if (projectType === "agroforestry") setAgroL0ListFocusKey(null);
    setLoading(true);
    setMapCenter([item.center_lat, item.center_lng]);
    setMapZoom(9);

    if (projectType === "biodigester" && drillLevel === 0) {
      const st = item.state || item.name;
      if (!st) {
        setLoading(false);
        return;
      }
      setBiocharState(st);
      setSelectedDistrict(null);
      setSelectedMandal(null);
      setSelectedVillage(null);
      setFarmers([]);
      setDrillLevel(1);
      try {
        const data = await getBiodigesterStatsByDistrict(st);
        setMarkers(data || []);
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (isDeepDrillMapProject(projectType) && drillLevel === 0) {
      const st = item.state || item.name;
      setBiocharState(st);
      setSelectedDistrict(null);
      setSelectedMandal(null);
      setSelectedVillage(null);
      setDrillLevel(1);
      try {
        const data =
          projectType === "biochar"
            ? await getBiocharStatsByDistrict(st)
            : await getBiodigesterStatsByDistrict(st);
        setMarkers(data || []);
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
      return;
    }

    const dist = item.district || item.name;
    if (
      projectType === "agroforestry" &&
      (dist === AGRO_UNSPECIFIED_DISTRICT || dist === AGRO_OTHER_DISTRICTS_BUCKET)
    ) {
      setLoading(false);
      return;
    }
    setSelectedDistrict(dist);
    setDrillLevel(1);
    try {
      let data;
      if (projectType === "varri") {
        setSelectedMandal(null);
        setSelectedVillage(null);
        setFarmers([]);
        data = await getVarriStatsByVillageAcrossDistrict(dist);
      } else if (projectType === "agroforestry") {
        data = await getAgroforestryStatsByBlock(dist);
      }
      setMarkers(data || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };


  

  const indiaProjectMarkerKey = (pt, item) => {
    if (!item) return "";
    if (pt === "biochar" || pt === "biodigester") {
      return normalizeDistrictKey(item.state || item.name || "");
    }
    return normalizeDistrictKey(item.district || item.name || "");
  };

  const handleIndiaProjectRadiusClick = (targetProjectType, item) => {
    if (!targetProjectType || !item) return;
    if (targetProjectType === "varri") {
      if (projectType === "varri") {
        goVarriStateDistrictOverview();
      } else {
        const payload = { projectType: "varri", mode: "state-overview" };
        setPendingIndiaProjectDrill(payload);
        navigate("/map/varri", {
          state: {
            ...preservedMapviewLocationState(),
            mapviewIndiaPeerDrill: payload,
          },
        });
      }
      return;
    }
    if (targetProjectType === "agroforestry") {
      if (projectType === "agroforestry") {
        goAgroStateDistrictOverview();
      } else {
        const payload = { projectType: "agroforestry", mode: "state-overview" };
        setPendingIndiaProjectDrill(payload);
        navigate("/map/agroforestry", {
          state: {
            ...preservedMapviewLocationState(),
            mapviewIndiaPeerDrill: payload,
          },
        });
      }
      return;
    }
    if (targetProjectType === "mangroves") {
      if (projectType === "mangroves") {
        goMangroveStateDistrictOverview();
      } else {
        const payload = { projectType: "mangroves", mode: "state-overview" };
        setPendingIndiaProjectDrill(payload);
        navigate("/map/mangroves", {
          state: {
            ...preservedMapviewLocationState(),
            mapviewIndiaPeerDrill: payload,
          },
        });
      }
      return;
    }
    if (targetProjectType === projectType) {
      handleDistrictClick(item);
      return;
    }
    const markerKey = indiaProjectMarkerKey(targetProjectType, item);
    const drillLabel =
      targetProjectType === "biochar" || targetProjectType === "biodigester"
        ? String(item?.state ?? item?.name ?? "").trim()
        : "";
    const payload = {
      projectType: targetProjectType,
      markerKey,
      ...(drillLabel ? { drillLabel } : {}),
    };
    setPendingIndiaProjectDrill(payload);
    navigate(`/map/${targetProjectType}`, {
      state: {
        ...preservedMapviewLocationState(),
        mapviewIndiaPeerDrill: payload,
      },
    });
  };

  /**
   * India → state district overview (All-radisu / peer hub). Must not list `markers` in deps:
   * Mangroves calls setMarkers synchronously; before navigate(replace) clears location.state, a re-run
   * would see the same pending fromRoute and loop (Maximum update depth exceeded).
   */
  useEffect(() => {
    const fromRoute =
      location.state?.mapviewIndiaPeerDrill?.projectType === projectType
        ? location.state.mapviewIndiaPeerDrill
        : null;
    const pending = fromRoute ?? pendingIndiaProjectDrill;
    if (!pending) return;
    if (pending.projectType !== projectType) return;
    if (pending.mode !== "state-overview") return;

    setPendingIndiaProjectDrill(null);
    if (fromRoute) {
      navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, state: preservedMapviewLocationState() },
      );
    }
    if (projectType === "varri") goVarriStateDistrictOverview();
    if (projectType === "agroforestry") goAgroStateDistrictOverview();
    if (projectType === "mangroves") goMangroveStateDistrictOverview();
    if (projectType === "biocharArtisanal") goArtisanalStateOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- omit markers / drillLevel / go*Overview (see block comment)
  }, [
    pendingIndiaProjectDrill,
    projectType,
    location.state,
    location.pathname,
    location.search,
  ]);

  /** Marker-key / drillLabel peer drill — waits until L0 markers are loaded. */
  useEffect(() => {
    const fromRoute =
      location.state?.mapviewIndiaPeerDrill?.projectType === projectType
        ? location.state.mapviewIndiaPeerDrill
        : null;
    const pending = fromRoute ?? pendingIndiaProjectDrill;
    if (!pending) return;
    if (pending.projectType !== projectType) return;
    if (pending.mode === "state-overview") return;

    if (drillLevel !== 0 || markers.length === 0) return;

    const matched =
      markers.find(
        (m) => indiaProjectMarkerKey(projectType, m) === pending.markerKey,
      ) ||
      (pending.drillLabel &&
        markers.find(
          (m) =>
            (m.state && m.state === pending.drillLabel) ||
            (m.name && m.name === pending.drillLabel) ||
            normalizeDistrictKey(m.state || m.name) ===
              normalizeDistrictKey(pending.drillLabel),
        ));

    // Biochar/Biodigester L0: never fall back to markers[0] — after Varri→Biochar, rows can still be
    // districts (e.g. name=Wanaparthy, no state) and would wrongly drill as a "state". Only drill when matched.
    const itemToDrill =
      matched ||
      (isDeepDrillMapProject(projectType) && drillLevel === 0 ? null : markers[0]);

    setPendingIndiaProjectDrill(null);
    if (fromRoute) {
      navigate(
        { pathname: location.pathname, search: location.search },
        { replace: true, state: preservedMapviewLocationState() },
      );
    }
    if (itemToDrill) {
      handleDistrictClick(itemToDrill);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run only on pending drill + marker readiness
  }, [
    pendingIndiaProjectDrill,
    projectType,
    drillLevel,
    markers,
    location.state,
    location.pathname,
    location.search,
  ]);

  /**
   * Biodigester map: default landing = Rajasthan installations (static 350-unit dataset), not Karnataka-only Supabase.
   * Skips when drilling from India peers / in-app pending, or after user chose India via breadcrumb.
   */
  useEffect(() => {
    if (projectType !== "biodigester") return;
    if (
      location.state?.mapviewIndiaPeerDrill?.projectType === "biodigester" ||
      pendingIndiaProjectDrill?.projectType === "biodigester"
    ) {
      return;
    }
    if (biodigesterUserChoseIndiaRef.current) return;
    if (drillLevel !== 0) return;
    if (!Array.isArray(markers) || markers.length === 0) return;
    if (markers[0]?.district != null) return;

    setBiocharState("Rajasthan");
    setDrillLevel(1);
    setMarkers(getBiodigesterRajasthanStaticDistrictMarkers());
    setMapCenter([BIODIGESTER_RAJASTHAN_MAP_VIEW.lat, BIODIGESTER_RAJASTHAN_MAP_VIEW.lng]);
    setMapZoom(BIODIGESTER_RAJASTHAN_MAP_VIEW.zoom);
    void getBiodigesterStatsByState().then((s) => setBiodigesterL0StateList(Array.isArray(s) ? s : []));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional: run when L0 state markers arrive, not on every markers edit
  }, [
    projectType,
    drillLevel,
    markers,
    location.state?.mapviewIndiaPeerDrill,
    pendingIndiaProjectDrill,
  ]);

  // Handle mandal/block click (L1 → L2), or biochar district / subdistrict
  const handleMandalClick = async (item) => {
    setLoading(true);
    setMapCenter([item.center_lat, item.center_lng]);
    setMapZoom(11);

    if (
      projectType === "biodigester" &&
      drillLevel === 1 &&
      biocharState
    ) {
      const districtToSelect = String(
        item.district || item.name || selectedDistrict || "",
      ).trim();
      if (!districtToSelect) {
        setLoading(false);
        return;
      }
      const crumbEq = (a, b) =>
        String(a ?? "")
          .trim()
          .toLowerCase() ===
        String(b ?? "")
          .trim()
          .toLowerCase();
      const isDistrictHubRow =
        !item.mandal &&
        !item.subDistrict &&
        !(item.village != null && String(item.village).trim() !== "");
      if (isDistrictHubRow) {
        setSelectedDistrict(districtToSelect);
        setSelectedMandal(null);
        setSelectedVillage(null);
        const hub =
          markers.find((m) =>
            crumbEq(m.district || m.name, districtToSelect),
          ) || item;
        const lat = Number(hub.center_lat);
        const lng = Number(hub.center_lng);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          setMapCenter([lat, lng]);
          setMapZoom(Math.min(VARRI_DISTRICT_ISOLATE_MAX_ZOOM, 11));
        }
        setLoading(false);
        return;
      }
      setSelectedDistrict(districtToSelect);
      const sub = item.subDistrict || item.mandal || item.name;
      setSelectedMandal(sub);
      setSelectedVillage(null);
      try {
        const mandals = await getBiodigesterStatsByMandal(biocharState, districtToSelect);
        if (!Array.isArray(mandals) || mandals.length === 0) {
          // Some districts may not have mandal tags; show all district submissions as dots.
          const records = await getBiodigesterRecordsByDistrict(biocharState, districtToSelect);
          setDrillLevel(4);
          setFarmers(records || []);
          setMarkers([]);
          setSelectedMandal(null);
          setSelectedVillage(null);
        } else {
          // If the clicked item is already a mandal row, continue to villages.
          if (selectedDistrict && (item.subDistrict || item.mandal)) {
            setDrillLevel(2);
            const data = await getBiodigesterStatsByVillage(
              biocharState,
              districtToSelect,
              sub,
            );
            setMarkers(data || []);
          } else {
            setDrillLevel(2);
            setSelectedMandal(null);
            setSelectedVillage(null);
            setMarkers(mandals);
          }
        }
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (projectType === "biochar" && drillLevel === 1) {
      const dist = item.district || item.name;
      setSelectedDistrict(dist);
      setSelectedMandal(null);
      setSelectedVillage(null);
      setDrillLevel(2);
      try {
        const data = await getBiocharStatsBySubDistrict(biocharState, dist);
        setMarkers(data || []);
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (isDeepDrillMapProject(projectType) && drillLevel === 2 && projectType === "biochar") {
      const sub = item.subDistrict || item.mandal || item.name;
      setSelectedMandal(sub);
      setSelectedVillage(null);
      setDrillLevel(3);
      try {
        const data =
          projectType === "biochar"
            ? await getBiocharStatsByVillage(
                biocharState,
                selectedDistrict,
                sub,
              )
            : await getBiodigesterStatsByVillage(
                biocharState,
                selectedDistrict,
                sub,
              );
        setMarkers(data || []);
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (projectType === "varri") {
      setLoading(false);
      return;
    }

    setSelectedMandal(item.mandal || item.block || item.name);
    setDrillLevel(2);
    try {
      let data;
      if (projectType === "agroforestry") {
        data = await getAgroforestryStatsByVillage(selectedDistrict, item.block || item.name);
      }
      setMarkers(data || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handle village click (L2 → L3 farmers), or biochar village (L3 → L4 records)
  const handleVillageClick = async (item) => {
    setLoading(true);
    setMapCenter([item.center_lat, item.center_lng]);
    setMapZoom(13);

    if (projectType === "biodigester" && drillLevel === 2) {
      const vill = item.village || item.name;
      setSelectedVillage(vill);
      setDrillLevel(4);
      try {
        const data = await getBiodigesterRecordsByVillage(
          biocharState,
          selectedDistrict,
          selectedMandal,
          vill,
        );
        setFarmers(data || []);
        setMarkers([]);
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
      return;
    }

    if (isDeepDrillMapProject(projectType) && drillLevel === 3) {
      const vill = item.village || item.name;
      setSelectedVillage(vill);
      setDrillLevel(4);
      try {
        const data =
          projectType === "biochar"
            ? await getBiocharRecordsByVillage(
                biocharState,
                selectedDistrict,
                selectedMandal,
                vill,
              )
            : await getBiodigesterRecordsByVillage(
                biocharState,
                selectedDistrict,
                selectedMandal,
                vill,
              );
        setFarmers(data || []);
        setMarkers([]);
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
      return;
    }

    setSelectedVillage(item.village || item.name);
    const mandalForQuery = item.mandal ?? selectedMandal;
    if (projectType === "varri" && mandalForQuery) {
      setSelectedMandal(mandalForQuery);
    }
    setDrillLevel(projectType === "varri" ? 2 : 3);
    try {
      let data;
      if (projectType === "varri") {
        data = await getVarriFarmersByVillage(
          selectedDistrict,
          mandalForQuery,
          item.village || item.name,
        );
      } else if (projectType === "agroforestry") {
        data = await getAgroforestryFarmersByVillage(
          selectedDistrict,
          selectedMandal,
          item.village || item.name,
        );
      }
      setFarmers(data || []);
      setMarkers([]);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handle search result click
  const handleSearchResultClick = async (result) => {
    setSearchQuery("");
    setSearchResults([]);
    
    if (result.project_type && result.project_type !== projectType) {
      navigate(
        result.project_type === "biocharArtisanal"
          ? "/map/biochar-artisanal"
          : `/map/${result.project_type}`,
      );
    }
    
    if (result.type === 'district') {
      handleDistrictClick(result);
    } else if (result.type === 'mandal') {
      setMapCenter([result.lat, result.lng]);
      setMapZoom(11);
    } else if (result.type === "village") {
      if (
        result.project_type === "biochar" ||
        result.project_type === "biodigester"
      ) {
        setBiocharState(result.state);
        setSelectedDistrict(result.district);
        setSelectedMandal(result.subDistrict || result.mandal);
        setSelectedVillage(result.village);
        setDrillLevel(4);
        setLoading(true);
        const fetchRecords =
          result.project_type === "biochar"
            ? getBiocharRecordsByVillage(
                result.state,
                result.district,
                result.subDistrict || result.mandal,
                result.village,
              )
            : getBiodigesterRecordsByVillage(
                result.state,
                result.district,
                result.subDistrict || result.mandal,
                result.village,
              );
        fetchRecords
          .then((data) => {
            setFarmers(data || []);
            setMarkers([]);
          })
          .catch(console.error)
          .finally(() => setLoading(false));
      } else {
        if (result.project_type === "varri") setVarriViewMode("admin");
        setSelectedDistrict(result.district);
        setSelectedMandal(result.mandal || result.block);
        setSelectedVillage(result.village);
        if (result.project_type === "varri") {
          setDrillLevel(2);
          setLoading(true);
          getVarriFarmersByVillage(
            result.district,
            result.mandal || result.block,
            result.village,
          )
            .then((data) => {
              setFarmers(data || []);
              setMarkers([]);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
        } else if (result.project_type === "agroforestry") {
          setDrillLevel(3);
          setLoading(true);
          getAgroforestryFarmersByVillage(
            result.district,
            result.mandal || result.block,
            result.village,
          )
            .then((data) => {
              setFarmers(data || []);
              setMarkers([]);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
        } else if (result.project_type === "mangroves") {
          if (result.district) {
            setMangroveL0ListFocusKey(normalizeDistrictKey(result.district));
          }
        } else if (result.project_type === "biocharArtisanal") {
          const mk = normalizeDistrictKey(result.mandal || "");
          if (mk) setArtisanalL0ListFocusKey(mk);
        } else {
          setDrillLevel(3);
        }
      }
      if (result.lat && result.lng) {
        setMapCenter([result.lat, result.lng]);
        setMapZoom(13);
      }
    }
  };

  // Reset view
  const handleResetView = () => {
    setSearchQuery("");
    setSearchResults([]);
    setVarriL0ListFocusKey(null);
    setAgroL0ListFocusKey(null);
    setMangroveL0ListFocusKey(null);
    setArtisanalL0ListFocusKey(null);
    if (projectType === "varri") {
      // Match All-radisu → map (`state-overview`): Telangana with all district radii + sidebar, not density heatmap.
      goVarriStateDistrictOverview();
      return;
    }
    if (projectType === "agroforestry") {
      setL0OverviewScope("india");
      setDrillLevel(0);
      setSelectedDistrict(null);
      setSelectedMandal(null);
      setSelectedVillage(null);
      setBiocharState(null);
      setMapCenter([INDIA_OVERVIEW.lat, INDIA_OVERVIEW.lng]);
      setMapZoom(INDIA_OVERVIEW.zoom);
      setFarmers([]);
      loadDistricts();
      return;
    }
    if (projectType === "mangroves") {
      goMangroveStateDistrictOverview();
      return;
    }
    if (projectType === "biocharArtisanal") {
      goArtisanalStateOverview();
      return;
    }
    if (projectType === "biodigester") {
      setSelectedMandal(null);
      setSelectedVillage(null);
      setFarmers([]);
      if (drillLevel === 0) {
        setSelectedDistrict(null);
        loadDistricts();
        return;
      }
      const isRaj = crumbNorm(biocharState) === crumbNorm("Rajasthan");
      if (isRaj) {
        biodigesterUserChoseIndiaRef.current = false;
        setDrillLevel(1);
        setBiocharState("Rajasthan");
        setSelectedDistrict(null);
        setMarkers(getBiodigesterRajasthanStaticDistrictMarkers());
        setMapCenter([BIODIGESTER_RAJASTHAN_MAP_VIEW.lat, BIODIGESTER_RAJASTHAN_MAP_VIEW.lng]);
        setMapZoom(BIODIGESTER_RAJASTHAN_MAP_VIEW.zoom);
        void getBiodigesterStatsByState().then((s) =>
          setBiodigesterL0StateList(Array.isArray(s) ? s : []),
        );
        return;
      }
      biodigesterUserChoseIndiaRef.current = true;
      setDrillLevel(0);
      setBiocharState(null);
      setSelectedDistrict(null);
      const c = MAP_CENTERS.biodigester;
      setMapCenter([c.lat, c.lng]);
      setMapZoom(c.zoom);
      void getBiodigesterStatsByState().then((data) => {
        setMarkers(data || []);
        setBiodigesterL0StateList(data || []);
      });
      return;
    }
    const center = MAP_CENTERS[projectType] || MAP_CENTERS.varri;
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setBiocharState(null);
    setMapCenter([center.lat, center.lng]);
    setMapZoom(center.zoom);
    setFarmers([]);
    loadDistricts();
  };

  /** Telangana · all districts (radii + one dot per farmer row). */
  const goVarriStateDistrictOverview = () => {
    setSearchQuery("");
    setSearchResults([]);
    setVarriL0ListFocusKey(null);
    setVarriViewMode("admin");
    setL0OverviewScope("state");
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setFarmers([]);
    setMapCenter([VARRI_TELANGANA_OVERVIEW.lat, VARRI_TELANGANA_OVERVIEW.lng]);
    setMapZoom(VARRI_TELANGANA_OVERVIEW.zoom);
    loadDistricts();
  };

  /** Karnataka · all districts (coconut radii + one dot per plantation row). */
  const goAgroStateDistrictOverview = () => {
    setSearchQuery("");
    setSearchResults([]);
    setAgroL0ListFocusKey(null);
    setL0OverviewScope("state");
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setFarmers([]);
    const c = MAP_CENTERS.agroforestry;
    setMapCenter([c.lat, c.lng]);
    setMapZoom(c.zoom);
    loadDistricts();
  };

  /** Vikarabad mandals · all hubs + farmer dots (Biochar · Artisanal). */
  const goArtisanalStateOverview = () => {
    setSearchQuery("");
    setSearchResults([]);
    setArtisanalL0ListFocusKey(null);
    setL0OverviewScope("state");
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setFarmers([]);
    setMapCenter([ARTISANAL_MAP_CENTER[0], ARTISANAL_MAP_CENTER[1]]);
    setMapZoom(ARTISANAL_MAP_ZOOM);
    loadDistricts();
  };

  /** Odisha · all districts (mangrove buffers + one dot per mapped site). */
  const goMangroveStateDistrictOverview = () => {
    setSearchQuery("");
    setSearchResults([]);
    setMangroveL0ListFocusKey(null);
    setL0OverviewScope("state");
    setDrillLevel(0);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setFarmers([]);
    const c = MAP_CENTERS.mangroves;
    setMapCenter([c.lat, c.lng]);
    setMapZoom(c.zoom);
    loadDistricts();
  };

  /** Mangroves L0: isolate one district (rings + plot dots + callout). */
  const focusMapOnMangroveDistrict = (item) => {
    const dk = normalizeDistrictKey(item?.district || item?.name || "");
    const lat = Number(item?.center_lat);
    const lng = Number(item?.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const n = Number(item?.total_projects) || 0;
    const { mid, outer } = mangroveDistrictBufferRadiiM(n || 1);
    const outerR = Number(outer);
    const midR = Number(mid);
    const cosLat = Math.cos((lat * Math.PI) / 180) || 1;
    if (
      projectType === "mangroves" &&
      drillLevel === 0 &&
      Number.isFinite(midR) &&
      midR > 0 &&
      Number.isFinite(outerR) &&
      outerR > 0
    ) {
      const fitM = midR * 0.32 + outerR * 0.68;
      const spanDeg = (fitM * VARRI_DISTRICT_ISOLATE_SPAN_MULT) / (111320 * cosLat);
      let z = 12;
      if (spanDeg > 0.9) z = 10;
      else if (spanDeg > 0.55) z = 11;
      else if (spanDeg > 0.32) z = 12;
      else if (spanDeg > 0.18) z = 13;
      else z = 14;
      if (mangroveL0ListFocusKey === dk) {
        setMangroveL0ListFocusKey(null);
        const c = MAP_CENTERS.mangroves;
        setMapCenter([c.lat, c.lng]);
        setMapZoom(c.zoom);
        return;
      }
      setMangroveL0ListFocusKey(dk);
      setMapCenter([lat, lng]);
      setMapZoom(Math.min(VARRI_DISTRICT_ISOLATE_MAX_ZOOM, Math.max(9, z)));
      return;
    }
    setMapCenter([lat, lng]);
    setMapZoom(11);
  };

  /** Artisanal L0: isolate one mandal (rings + dots), same zoom math as mangrove districts. */
  const focusMapOnArtisanalMandal = (item) => {
    const dk = normalizeDistrictKey(item?.mandal || item?.district || item?.name || "");
    const lat = Number(item?.center_lat);
    const lng = Number(item?.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const n = Number(item?.total_projects) || 0;
    const { mid, outer } = varriDistrictBufferRadiiM(n || 1);
    const outerR = Number(outer);
    const midR = Number(mid);
    const cosLat = Math.cos((lat * Math.PI) / 180) || 1;
    if (
      projectType === "biocharArtisanal" &&
      drillLevel === 0 &&
      Number.isFinite(midR) &&
      midR > 0 &&
      Number.isFinite(outerR) &&
      outerR > 0
    ) {
      const fitM = midR * 0.32 + outerR * 0.68;
      const spanDeg = (fitM * VARRI_DISTRICT_ISOLATE_SPAN_MULT) / (111320 * cosLat);
      let z = 12;
      if (spanDeg > 0.9) z = 10;
      else if (spanDeg > 0.55) z = 11;
      else if (spanDeg > 0.32) z = 12;
      else if (spanDeg > 0.18) z = 13;
      else z = 14;
      if (artisanalL0ListFocusKey === dk) {
        setArtisanalL0ListFocusKey(null);
        setMapCenter([ARTISANAL_MAP_CENTER[0], ARTISANAL_MAP_CENTER[1]]);
        setMapZoom(ARTISANAL_MAP_ZOOM);
        return;
      }
      setArtisanalL0ListFocusKey(dk);
      setMapCenter([lat, lng]);
      setMapZoom(Math.min(VARRI_DISTRICT_ISOLATE_MAX_ZOOM, Math.max(9, z)));
      return;
    }
    setMapCenter([lat, lng]);
    setMapZoom(11);
  };

  const handleArtisanalDotDrill = (dot) => {
    const c = Number(dot.total_crop_area);
    setSelectedFarmer({
      ...dot,
      land_area: Number.isFinite(c) ? String(c) : "",
    });
  };

  /** L0 sidebar: zoom map to a district hub and buffer (stays on state overview). */
  const focusMapOnVarriDistrict = (item) => {
    const dk = normalizeDistrictKey(item?.district || item?.name || "");
    const rc = projectType === "varri" ? varriL0RingCenterByDistrictKey.get(dk) : null;
    const lat = rc ? Number(rc.lat) : Number(item?.center_lat);
    const lng = rc ? Number(rc.lng) : Number(item?.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const n = Number(item?.total_projects) || 0;
    const ringRadii =
      projectType === "varri" && varriL0RadiiByDistrictKey.has(dk)
        ? varriL0RadiiByDistrictKey.get(dk)
        : projectType === "biochar"
          ? (() => {
              const outerR = getBiocharCoverageRadius(n || 1, drillLevel);
              return {
                inner: Math.round(outerR * 0.42),
                mid: Math.round(outerR * 0.7),
                outer: outerR,
              };
            })()
          : projectType === "agroforestry"
            ? agroDistrictBufferRadiiM(n || 1, item?.district || item?.name || "")
            : varriDistrictBufferRadiiM(n || 1);
    const outer = Number(ringRadii?.outer);
    const mid = Number(ringRadii?.mid);
    const cosLat = Math.cos((lat * Math.PI) / 180) || 1;
    const varriTelanganaIsolate =
      projectType === "varri" && drillLevel === 0 && l0OverviewScope === "state";
    let spanDeg;
    if (
      varriTelanganaIsolate &&
      Number.isFinite(mid) &&
      mid > 0 &&
      Number.isFinite(outer) &&
      outer > 0
    ) {
      // Mid-range zoom: bias toward outer so large districts (e.g. 50 km) still fit after the left overlay;
      // pure (mid+outer)/2 + label panInside often clipped the outer ring.
      const fitM = mid * 0.32 + outer * 0.68;
      spanDeg = (fitM * VARRI_DISTRICT_ISOLATE_SPAN_MULT) / (111320 * cosLat);
    } else {
      const spanFitMult = 2.4;
      spanDeg = (outer * spanFitMult) / (111320 * cosLat);
    }
    // Higher zoom = closer in (max 14 ≈ village/mandal scale while still seeing district buffer).
    let z = 12;
    if (spanDeg > 0.9) z = 10;
    else if (spanDeg > 0.55) z = 11;
    else if (spanDeg > 0.32) z = 12;
    else if (spanDeg > 0.18) z = 13;
    else z = 14;
    let zoomOutPad = 0;
    let minZoomClamp = 9;
    /** Biochar L1: sidebar/list zoom sets selectedDistrict so rings + procurement dots isolate (map ring still drills via handleMandalClick). */
    if (projectType === "biochar" && drillLevel === 1 && biocharState) {
      const dname = String(item?.district || item?.name || "").trim();
      if (!dname) return;
      const selK = normalizeDistrictKey(selectedDistrict);
      if (selK === dk) {
        setSelectedDistrict(null);
        setSelectedMandal(null);
        setSelectedVillage(null);
        setBiocharL1ListHighlightKey(null);
        const c = weightedCentroidL0Rows(markers);
        if (c && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) {
          setMapCenter([Number(c.lat), Number(c.lng)]);
          setMapZoom(8.25);
        }
        return;
      }
      setSelectedDistrict(dname);
      setBiocharL1ListHighlightKey(dk);
    }
    /** Biodigester L1: list / sidebar zoom must set selectedDistrict so rings + dots isolate (map ring click already did via handleMandalClick). */
    if (projectType === "biodigester" && drillLevel === 1 && biocharState) {
      const dname = String(item?.district || item?.name || "").trim();
      if (!dname) return;
      const selK = normalizeDistrictKey(selectedDistrict);
      if (selK === dk) {
        setSelectedDistrict(null);
        setSelectedMandal(null);
        setSelectedVillage(null);
        if (crumbNorm(biocharState) === crumbNorm("Rajasthan")) {
          setMapCenter([BIODIGESTER_RAJASTHAN_MAP_VIEW.lat, BIODIGESTER_RAJASTHAN_MAP_VIEW.lng]);
          setMapZoom(BIODIGESTER_RAJASTHAN_MAP_VIEW.zoom);
        } else {
          const c = weightedCentroidL0Rows(markers);
          if (c && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) {
            setMapCenter([Number(c.lat), Number(c.lng)]);
            setMapZoom(8.35);
          }
        }
        return;
      }
      setSelectedDistrict(dname);
    }
    if (projectType === "varri" && drillLevel === 0 && l0OverviewScope === "state") {
      if (varriL0ListFocusKey === dk) {
        setVarriL0ListFocusKey(null);
        setMapCenter([VARRI_TELANGANA_OVERVIEW.lat, VARRI_TELANGANA_OVERVIEW.lng]);
        setMapZoom(VARRI_TELANGANA_OVERVIEW.zoom);
        return;
      }
      setVarriL0ListFocusKey(dk);
    }
    const maxZoomClamp =
      varriTelanganaIsolate ? VARRI_DISTRICT_ISOLATE_MAX_ZOOM : 14;
    setMapCenter([lat, lng]);
    setMapZoom(Math.min(maxZoomClamp, Math.max(minZoomClamp, z - zoomOutPad)));
  };

  /** Agroforestry L0 sidebar: isolate one district (rings + dots + callout) like Varri — Agro radii/centers only. */
  const focusMapOnAgroDistrict = (item) => {
    const dk = normalizeDistrictKey(item?.district || item?.name || "");
    const lat = Number(item?.center_lat);
    const lng = Number(item?.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const n = Number(item?.total_projects) || 0;
    const { mid, outer } = agroDistrictBufferRadiiM(
      n || 1,
      item?.district || item?.name || "",
    );
    const outerR = Number(outer);
    const midR = Number(mid);
    const cosLat = Math.cos((lat * Math.PI) / 180) || 1;
    if (
      projectType === "agroforestry" &&
      drillLevel === 0 &&
      l0OverviewScope === "state" &&
      Number.isFinite(midR) &&
      midR > 0 &&
      Number.isFinite(outerR) &&
      outerR > 0
    ) {
      const fitM = midR * 0.32 + outerR * 0.68;
      const spanDeg = (fitM * VARRI_DISTRICT_ISOLATE_SPAN_MULT) / (111320 * cosLat);
      let z = 12;
      if (spanDeg > 0.9) z = 10;
      else if (spanDeg > 0.55) z = 11;
      else if (spanDeg > 0.32) z = 12;
      else if (spanDeg > 0.18) z = 13;
      else z = 14;
      if (agroL0ListFocusKey === dk) {
        setAgroL0ListFocusKey(null);
        const c = MAP_CENTERS.agroforestry;
        setMapCenter([c.lat, c.lng]);
        setMapZoom(c.zoom);
        return;
      }
      setAgroL0ListFocusKey(dk);
      setMapCenter([lat, lng]);
      setMapZoom(Math.min(VARRI_DISTRICT_ISOLATE_MAX_ZOOM, Math.max(9, z)));
      return;
    }
    setMapCenter([lat, lng]);
    setMapZoom(11);
  };

  /** Biochar L0 sidebar: zoom to a state hub inside its coverage circle. */
  const focusMapOnBiocharState = (item) => {
    const lat = Number(item?.center_lat);
    const lng = Number(item?.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const n = Number(item?.total_projects) || 1;
    const rM = getBiocharCoverageRadius(n, 0);
    const cosLat = Math.cos((lat * Math.PI) / 180) || 1;
    const spanDeg = (rM * 2.35) / (111320 * cosLat);
    let z = 6;
    if (spanDeg > 10) z = 5;
    else if (spanDeg > 6) z = 5;
    else if (spanDeg > 3.5) z = 6;
    else if (spanDeg > 2) z = 7;
    else if (spanDeg > 1.1) z = 8;
    else z = 9;
    setMapCenter([lat, lng]);
    setMapZoom(Math.min(10, Math.max(4, z)));
  };

  const handleVarriBrowseByDistrict = () => {
    goVarriStateDistrictOverview();
  };

  /**
   * Agro L0 (same idea as Varri): plantation dot → skip district/block maps → village-level farmer pins.
   * Then each pin opens the record sheet. Rows without block/village open that row’s sheet only.
   */
  const handleAgroDotDrill = async (dot) => {
    const dist = String(dot.district || "").trim();
    const block = String(dot.block || dot.mandal || "").trim();
    const village = String(dot.village || "").trim();

    if (!block || !village) {
      const rid =
        dot?.rowId ??
        (typeof dot?.id === "string" && dot.id.startsWith("agro-row-")
          ? dot.id.slice("agro-row-".length)
          : dot?.id);
      if (rid == null || rid === "") return;
      setLoading(true);
      try {
        const record = await getAgroforestryFarmerByRowId(rid);
        if (record) setSelectedFarmer(record);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setSelectedDistrict(dist);
    setSelectedMandal(block);
    setSelectedVillage(village);
    setMapCenter([dot.lat, dot.lng]);
    setMapZoom(13);
    setDrillLevel(3);
    try {
      const data = await getAgroforestryFarmersByVillage(dist, block, village);
      setFarmers(data || []);
      setMarkers([]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleMangroveDotDrill = (dot) => {
    const rid =
      dot?.rowId ??
      (typeof dot?.id === "string" && dot.id.startsWith("mg-")
        ? dot.id.slice("mg-".length)
        : dot?.id);
    const idNum = Number(rid);
    const row = MANGROVES_RECORDS.find((r) => Number(r.id) === idNum);
    if (!row) return;
    const acres = parsePlotDetailsAcres(row.plot_details);
    setSelectedFarmer({
      farmer_name: row.farmer_name || `Farmer ${row.farmer_id ?? "—"}`,
      farmer_id: row.farmer_id,
      village: row.village || "",
      mandal: row.block,
      block: row.block,
      district: row.district,
      state: row.state,
      land_area: acres > 0 ? String(acres) : "",
      lat: row.latitude,
      lng: row.longitude,
      mangrove_plot_details: row.plot_details,
      mapping_status: row.mapping_status,
      _mangroveSite: true,
    });
  };

  /** Biodigester L1: dot → village submissions map (skips mandal cluster step), or single record if geo incomplete. */
  const handleBiodigesterDotDrill = async (dot) => {
    const dist = String(dot.district || "").trim();
    const mandal = String(dot.mandal || "").trim();
    const village = String(dot.village || "").trim();
    const st = biocharState;
    if (!st || !dist) return;

    if (dot?._rajasthanReference) {
      setSelectedFarmer({
        farmer_name: dot.farmer_name || "Installation",
        district: dist,
        state: "Rajasthan",
        status: "Reference unit (static map total)",
        village: "",
        mandal: "",
        lat: Number(dot.lat),
        lng: Number(dot.lng),
        _rajasthanReference: true,
      });
      return;
    }

    if (!mandal || !village) {
      const rid = dot?.rowId;
      if (rid == null || rid === "") return;
      setLoading(true);
      try {
        const rec = await getBiodigesterFarmerByRowId(rid);
        if (rec) setSelectedFarmer(rec);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    setSelectedDistrict(dist);
    setSelectedMandal(mandal);
    setSelectedVillage(village);
    const lat = Number(dot.lat);
    const lng = Number(dot.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      setMapCenter([lat, lng]);
      setMapZoom(13);
    }
    setDrillLevel(4);
    try {
      const data = await getBiodigesterRecordsByVillage(st, dist, mandal, village);
      setFarmers(data || []);
      setMarkers([]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  /** Varri Telangana L0: one dot per submission row → same village drill as L1 village marker. */
  const handleVarriOverviewDotDrill = async (dot) => {
    const dist = String(dot?.district || "").trim();
    const mandal = String(dot?.mandal || "").trim();
    const village = String(dot?.village || "").trim();
    if (!dist || !mandal || !village) return;

    setLoading(true);
    setSelectedDistrict(dist);
    setSelectedMandal(mandal);
    setSelectedVillage(village);
    const lat = Number(dot.lat);
    const lng = Number(dot.lng);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      setMapCenter([lat, lng]);
      setMapZoom(13);
    }
    setDrillLevel(2);
    try {
      const data = await getVarriFarmersByVillage(dist, mandal, village);
      setFarmers(data || []);
      setMarkers([]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  /** Biochar L0: row-dot drill (same behavior style as other project overview dots). */
  const handleBiocharOverviewDotDrill = async (dot) => {
    const st = String(dot?.state || biocharState || "").trim();
    if (!st) return;
    setLoading(true);
    try {
      const rowId = dot?.rowId;
      const record = await getBiocharRecordByRowId(rowId);
      if (!record) return;

      setBiocharState(String(record.state || st));
      setSelectedDistrict(String(record.district || dot?.district || ""));
      setSelectedMandal(String(record.mandal || record.subDistrict || dot?.mandal || ""));
      setSelectedVillage(String(record.village || dot?.village || ""));
      setDrillLevel(4);
      setMarkers([]);
      setFarmers([record]);
      setSelectedFarmer(record);

      const lat = Number(record?.lat);
      const lng = Number(record?.lng);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setMapCenter([lat, lng]);
        setMapZoom(14);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Breadcrumb navigation
  const handleBreadcrumbClick = async (level) => {
    if (level === 0) {
      navigate("/all-radisu");
      return;
    }

    if (isDeepDrillMapProject(projectType)) {
      setFarmers([]);
      if (projectType === "biodigester") {
        if (level === 1) {
          biodigesterUserChoseIndiaRef.current = true;
          setDrillLevel(0);
          setBiocharState(null);
          setSelectedDistrict(null);
          setSelectedMandal(null);
          setSelectedVillage(null);
          const data = await getBiodigesterStatsByState();
          setMarkers(data || []);
          setBiodigesterL0StateList(data || []);
        } else if (level === 2) {
          setDrillLevel(1);
          setSelectedMandal(null);
          setSelectedVillage(null);
          const data = await getBiodigesterStatsByMandal(biocharState, selectedDistrict);
          setMarkers(data || []);
        } else if (level === 3) {
          setDrillLevel(2);
          setSelectedVillage(null);
          const data = await getBiodigesterStatsByVillage(
            biocharState,
            selectedDistrict,
            selectedMandal,
          );
          setMarkers(data || []);
        }
        return;
      }
      if (level === 1) {
        setDrillLevel(1);
        setSelectedDistrict(null);
        setSelectedMandal(null);
        setSelectedVillage(null);
        const data = await getBiocharStatsByDistrict(biocharState);
        setMarkers(data || []);
      } else if (level === 2) {
        setDrillLevel(2);
        setSelectedMandal(null);
        setSelectedVillage(null);
        const data = await getBiocharStatsBySubDistrict(biocharState, selectedDistrict);
        setMarkers(data || []);
      } else if (level === 3) {
        setDrillLevel(3);
        setSelectedVillage(null);
        const data = await getBiocharStatsByVillage(
          biocharState,
          selectedDistrict,
          selectedMandal,
        );
        setMarkers(data || []);
      }
      return;
    }

    if (level === 1) {
      if (projectType === "varri") {
        // State breadcrumb (Telangana) should always reset to district overview.
        setVarriL0ListFocusKey(null);
        setL0OverviewScope("state");
        setDrillLevel(0);
        setSelectedDistrict(null);
        setSelectedMandal(null);
        setSelectedVillage(null);
        setFarmers([]);
        const data = getVarriPublishedDistrictMarkers();
        setMarkers(data || []);
        return;
      }

      setDrillLevel(1);
      setSelectedMandal(null);
      setSelectedVillage(null);
      setFarmers([]);

      let data;
      if (projectType === "agroforestry") {
        data = await getAgroforestryStatsByBlock(selectedDistrict);
      }
      setMarkers(data || []);
    } else if (level === 2) {
      if (projectType === "varri") {
        setDrillLevel(1);
        setSelectedMandal(null);
        setSelectedVillage(null);
        setFarmers([]);
        const data = await getVarriStatsByVillageAcrossDistrict(selectedDistrict);
        setMarkers(data || []);
        return;
      }
      setDrillLevel(2);
      setSelectedVillage(null);
      setFarmers([]);

      let data;
      if (projectType === "agroforestry") {
        data = await getAgroforestryStatsByVillage(selectedDistrict, selectedMandal);
      }
      setMarkers(data || []);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const useSpiderfyFarmers = projectType === "biochar";

  const farmerPointGroups = useMemo(() => {
    if (!useSpiderfyFarmers) return [];
    const groups = new Map();
    farmers.forEach((record, idx) => {
      const lat = Number(record?.lat);
      const lng = Number(record?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
      if (!groups.has(key)) groups.set(key, { key, lat, lng, records: [] });
      groups.get(key).records.push({ farmer: record, idx });
    });
    return Array.from(groups.values());
  }, [farmers, useSpiderfyFarmers]);

  const disambiguatedFarmers = useMemo(
    () =>
      useSpiderfyFarmers ? [] : disambiguateOverlappingPoints(farmers),
    [farmers, useSpiderfyFarmers],
  );

  const { bins: varriDensityBins, maxCount: varriDensityMax } = useMemo(() => {
    if (!varriDensityPoints.length) return { bins: [], maxCount: 1 };
    const cell = VARRI_DENSITY_CELL_DEG;
    const m = new Map();
    for (const p of varriDensityPoints) {
      const lat = Number(p.lat);
      const lng = Number(p.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
      const gx = Math.floor(lat / cell);
      const gy = Math.floor(lng / cell);
      const k = `${gx},${gy}`;
      m.set(k, (m.get(k) || 0) + 1);
    }
    let maxCount = 0;
    const bins = [];
    for (const [k, count] of m) {
      maxCount = Math.max(maxCount, count);
      const [gx, gy] = k.split(",").map(Number);
      bins.push({
        lat: (gx + 0.5) * cell,
        lng: (gy + 0.5) * cell,
        count,
      });
    }
    return { bins, maxCount: Math.max(maxCount, 1) };
  }, [varriDensityPoints]);

  /** India L0 peer map: one summary circle per program (not one per district/state). */
  const indiaPeerL0VarriOne = useMemo(() => {
    const rows = indiaPeerL0Markers?.varri;
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const total = rows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0);
    return {
      total_projects: total,
      center_lat: VARRI_TELANGANA_OVERVIEW.lat,
      center_lng: VARRI_TELANGANA_OVERVIEW.lng,
      title: VARRI_REGION_STATE,
      varriClickStub: {
        district: VARRI_REGION_STATE,
        name: VARRI_REGION_STATE,
        center_lat: VARRI_TELANGANA_OVERVIEW.lat,
        center_lng: VARRI_TELANGANA_OVERVIEW.lng,
      },
    };
  }, [indiaPeerL0Markers?.varri]);

  const indiaPeerL0AgroOne = useMemo(() => {
    const rows = (indiaPeerL0Markers?.agroforestry || []).filter((item) => {
      const dist = item.district || item.name;
      return (
        dist &&
        dist !== AGRO_UNSPECIFIED_DISTRICT &&
        dist !== AGRO_OTHER_DISTRICTS_BUCKET
      );
    });
    if (rows.length === 0) return null;
    const total = rows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0);
    return {
      total_projects: total,
      center_lat: AGRO_INDIA_L0_HUB.lat,
      center_lng: AGRO_INDIA_L0_HUB.lng,
      title: AGROFORESTRY_REGION_STATE,
      clickItem: maxTotalL0Row(rows),
    };
  }, [indiaPeerL0Markers?.agroforestry]);

  const indiaPeerL0BiocharOne = useMemo(() => {
    const rows = indiaPeerL0Markers?.biochar;
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const total = rows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0);
    const c = weightedCentroidL0Rows(rows);
    if (!c) return null;
    return {
      total_projects: total,
      center_lat: c.lat,
      center_lng: c.lng,
      title: BIOCHAR_REGION_LABEL,
      clickItem: maxTotalL0Row(rows),
    };
  }, [indiaPeerL0Markers?.biochar]);

  const indiaPeerL0BiodigesterOne = useMemo(() => {
    const rows = indiaPeerL0Markers?.biodigester;
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const total = rows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0);
    const c = weightedCentroidL0Rows(rows);
    if (!c) return null;
    return {
      total_projects: total,
      center_lat: c.lat,
      center_lng: c.lng,
      title: BIOCHAR_REGION_LABEL,
      clickItem: maxTotalL0Row(rows),
    };
  }, [indiaPeerL0Markers?.biodigester]);

  /** Nudge peer hubs away from the fixed Agro India anchor (and from each other) so overlapping markers don’t steal clicks. */
  const indiaPeerBiocharDisplayHub = useMemo(() => {
    const one = indiaPeerL0BiocharOne;
    if (!one) return null;
    const lat = Number(one.center_lat);
    const lng = Number(one.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return offsetLatLngIfCloserThanM(
      AGRO_INDIA_L0_HUB.lat,
      AGRO_INDIA_L0_HUB.lng,
      lat,
      lng,
      INDIA_PEER_HUB_MIN_SEPARATION_M,
    );
  }, [indiaPeerL0BiocharOne]);

  const indiaPeerBiodigesterDisplayHub = useMemo(() => {
    const one = indiaPeerL0BiodigesterOne;
    if (!one) return null;
    let lat = Number(one.center_lat);
    let lng = Number(one.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const agro = AGRO_INDIA_L0_HUB;
    const mPerDegLat = 111320;
    const cosLat = Math.cos((agro.lat * Math.PI) / 180) || 1;
    const mPerDegLng = 111320 * cosLat;
    const distToAgroM = Math.hypot(
      (lat - agro.lat) * mPerDegLat,
      (lng - agro.lng) * mPerDegLng,
    );
    if (distToAgroM < INDIA_PEER_SNAP_BIODIGESTER_AWAY_FROM_AGRO_M) {
      lat = BIODIGESTER_INDIA_L0_PEER_HUB.lat;
      lng = BIODIGESTER_INDIA_L0_PEER_HUB.lng;
    }

    let o = offsetLatLngIfCloserThanM(
      agro.lat,
      agro.lng,
      lat,
      lng,
      INDIA_PEER_HUB_MIN_SEPARATION_M,
    );
    lat = o.lat;
    lng = o.lng;
    if (indiaPeerL0BiocharOne && indiaPeerBiocharDisplayHub) {
      const bh = indiaPeerBiocharDisplayHub;
      o = offsetLatLngIfCloserThanM(bh.lat, bh.lng, lat, lng, INDIA_PEER_HUB_MIN_SEPARATION_M);
      lat = o.lat;
      lng = o.lng;
    }
    return { lat, lng };
  }, [indiaPeerL0BiodigesterOne, indiaPeerL0BiocharOne, indiaPeerBiocharDisplayHub]);

  /** India L0 peer: Odisha mangrove program (static rows) — same flow as All-radisu hub. */
  const indiaPeerL0MangroveOne = useMemo(() => {
    const rows = indiaPeerL0Markers?.mangroves;
    if (!Array.isArray(rows) || rows.length === 0 || MANGROVES_RECORDS.length === 0) return null;
    const total = rows.reduce((s, m) => s + Number(m.total_projects ?? 0), 0);
    return {
      total_projects: total,
      center_lat: MANGROVES_ODISHA_OVERVIEW.lat,
      center_lng: MANGROVES_ODISHA_OVERVIEW.lng,
      title: MANGROVES_REGION_STATE,
      clickItem: rows[0],
    };
  }, [indiaPeerL0Markers?.mangroves]);

  const indiaPeerMangroveDisplayHub = useMemo(() => {
    const one = indiaPeerL0MangroveOne;
    if (!one) return null;
    let lat = Number(one.center_lat);
    let lng = Number(one.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const agro = AGRO_INDIA_L0_HUB;
    let o = offsetLatLngIfCloserThanM(agro.lat, agro.lng, lat, lng, INDIA_PEER_HUB_MIN_SEPARATION_M);
    lat = o.lat;
    lng = o.lng;
    if (indiaPeerBiocharDisplayHub) {
      o = offsetLatLngIfCloserThanM(
        indiaPeerBiocharDisplayHub.lat,
        indiaPeerBiocharDisplayHub.lng,
        lat,
        lng,
        INDIA_PEER_HUB_MIN_SEPARATION_M,
      );
      lat = o.lat;
      lng = o.lng;
    }
    if (indiaPeerBiodigesterDisplayHub) {
      o = offsetLatLngIfCloserThanM(
        indiaPeerBiodigesterDisplayHub.lat,
        indiaPeerBiodigesterDisplayHub.lng,
        lat,
        lng,
        INDIA_PEER_HUB_MIN_SEPARATION_M,
      );
      lat = o.lat;
      lng = o.lng;
    }
    return { lat, lng };
  }, [indiaPeerL0MangroveOne, indiaPeerBiocharDisplayHub, indiaPeerBiodigesterDisplayHub]);

  /** Biochar India L0: one national ring; drill uses the heaviest state row. Biodigester: one ring per state so Odisha/AP/KA are all reachable. */
  const deepDrillL0DisplayMarkers = useMemo(() => {
    if (!isDeepDrillMapProject(projectType) || drillLevel !== 0 || markers.length === 0) {
      return markers;
    }
    if (projectType === "biodigester") {
      return markers;
    }
    const sum = markers.reduce((s, m) => s + Number(m.total_projects ?? 0), 0);
    const maxR = maxTotalL0Row(markers);
    const c = weightedCentroidL0Rows(markers);
    if (!maxR || !c) return markers;
    const label = projectType === "biochar" ? BIOCHAR_REGION_LABEL : "India";
    return [
      {
        ...maxR,
        center_lat: c.lat,
        center_lng: c.lng,
        total_projects: sum,
        name: label,
      },
    ];
  }, [projectType, drillLevel, markers]);

  /** Biodigester L1: all states show district-ring dots (GPS or Rajasthan reference); L2+ with selection. */
  const biodigesterShowSubmissionDots = useMemo(
    () =>
      projectType === "biodigester" &&
      drillLevel < farmerDrillLevel(projectType) &&
      Boolean(biocharState) &&
      (drillLevel === 1 || (Boolean(selectedDistrict) && drillLevel >= 2)),
    [projectType, drillLevel, biocharState, selectedDistrict],
  );

  /** L0 district ring + hub layer items (Varri Telangana: optional single-district focus from sidebar). */
  const districtRingsLayerItems = useMemo(() => {
    let base;
    if (projectType === "varri" && drillLevel === 0 && l0OverviewScope === "india") {
      base = [
        {
          name: "Telangana",
          district: "Telangana",
          center_lat: VARRI_TELANGANA_OVERVIEW.lat,
          center_lng: VARRI_TELANGANA_OVERVIEW.lng,
          total_projects: markers.reduce((sum, m) => sum + Number(m?.total_projects || 0), 0),
          farmer_count: markers.reduce((sum, m) => sum + Number(m?.farmer_count || 0), 0),
        },
      ];
    } else if (projectType === "agroforestry" && drillLevel === 0 && l0OverviewScope === "india") {
      base = [
        {
          name: AGROFORESTRY_REGION_STATE,
          district: AGROFORESTRY_REGION_STATE,
          center_lat: AGRO_INDIA_L0_HUB.lat,
          center_lng: AGRO_INDIA_L0_HUB.lng,
          total_projects: markers.reduce((sum, m) => sum + Number(m?.total_projects || 0), 0),
        },
      ];
    } else {
      base = markers;
    }
    return base;
  }, [projectType, drillLevel, l0OverviewScope, markers]);

  /** Varri Telangana / Agro Karnataka L0: focused district paints last (above dimmed context). */
  const districtRingsRenderOrder = useMemo(() => {
    const items = districtRingsLayerItems;
    const focusKey =
      projectType === "varri" &&
      drillLevel === 0 &&
      l0OverviewScope === "state" &&
      varriL0ListFocusKey
        ? varriL0ListFocusKey
        : projectType === "agroforestry" &&
            drillLevel === 0 &&
            l0OverviewScope === "state" &&
            agroL0ListFocusKey
          ? agroL0ListFocusKey
          : projectType === "mangroves" && drillLevel === 0 && mangroveL0ListFocusKey
            ? mangroveL0ListFocusKey
            : projectType === "biocharArtisanal" && drillLevel === 0 && artisanalL0ListFocusKey
              ? artisanalL0ListFocusKey
              : null;
    if (!focusKey) return items;
    const head = [];
    const tail = [];
    for (const item of items) {
      const dk = normalizeDistrictKey(item.district || item.name || "");
      if (dk === focusKey) tail.push(item);
      else head.push(item);
    }
    return [...head, ...tail];
  }, [
    districtRingsLayerItems,
    projectType,
    drillLevel,
    l0OverviewScope,
    varriL0ListFocusKey,
    agroL0ListFocusKey,
    mangroveL0ListFocusKey,
    artisanalL0ListFocusKey,
  ]);

  /**
   * Varri Telangana / Agro Karnataka L0: sidebar isolate shows that district’s rings + hub only (others hidden).
   */
  const districtRingsItemsForMap = useMemo(() => {
    const focusKey =
      projectType === "varri" &&
      drillLevel === 0 &&
      l0OverviewScope === "state" &&
      varriL0ListFocusKey
        ? varriL0ListFocusKey
        : projectType === "agroforestry" &&
            drillLevel === 0 &&
            l0OverviewScope === "state" &&
            agroL0ListFocusKey
          ? agroL0ListFocusKey
          : projectType === "mangroves" && drillLevel === 0 && mangroveL0ListFocusKey
            ? mangroveL0ListFocusKey
            : projectType === "biocharArtisanal" && drillLevel === 0 && artisanalL0ListFocusKey
              ? artisanalL0ListFocusKey
              : projectType === "biochar" && drillLevel === 1 && selectedDistrict && biocharState
                ? normalizeDistrictKey(selectedDistrict)
                : projectType === "biodigester" && drillLevel === 1 && selectedDistrict && biocharState
                  ? normalizeDistrictKey(selectedDistrict)
                  : null;
    if (!focusKey) return districtRingsRenderOrder;
    const only = districtRingsLayerItems.filter(
      (item) => normalizeDistrictKey(item.district || item.name || "") === focusKey,
    );
    return only.length > 0 ? only : districtRingsRenderOrder;
  }, [
    projectType,
    drillLevel,
    l0OverviewScope,
    varriL0ListFocusKey,
    agroL0ListFocusKey,
    mangroveL0ListFocusKey,
    artisanalL0ListFocusKey,
    districtRingsLayerItems,
    districtRingsRenderOrder,
    selectedDistrict,
    biocharState,
  ]);

  /** Leader line + district pill past the outer ring when Varri Telangana sidebar isolates one district. */
  const varriIsolateDistrictMapLabel = useMemo(() => {
    if (
      projectType !== "varri" ||
      drillLevel !== 0 ||
      l0OverviewScope !== "state" ||
      !varriL0ListFocusKey
    ) {
      return null;
    }
    const dk = varriL0ListFocusKey;
    const item = districtRingsLayerItems.find(
      (m) => normalizeDistrictKey(m.district || m.name || "") === dk,
    );
    if (!item) return null;
    const rc = varriL0RingCenterByDistrictKey.get(dk);
    const lat = Number(item.center_lat);
    const lng = Number(item.center_lng);
    const hubLat = rc ? Number(rc.lat) : lat;
    const hubLng = rc ? Number(rc.lng) : lng;
    if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng)) return null;
    const labelName = String(item.district || item.name || "").trim();
    if (!labelName) return null;
    const recordCount = Math.max(0, Math.round(Number(item.total_projects) || 0));
    const radii =
      varriL0RadiiByDistrictKey.get(dk) ??
      varriDistrictBufferRadiiM(Number(item.total_projects) || 1);
    const innerKm = (Number(radii.inner) / 1000).toFixed(1);
    const midKm = (Number(radii.mid) / 1000).toFixed(1);
    const outerKm = (Number(radii.outer) / 1000).toFixed(1);
    const outerM = Number(radii?.outer);
    const distM = Number.isFinite(outerM)
      ? Math.min(148000, Math.max(16000, outerM * 1.12 + 4800))
      : 24000;
    const bearingDeg = 40;
    const { leaderLinePositions, labelLat, labelLng } = varriIsolateCalloutGeometry(
      hubLat,
      hubLng,
      bearingDeg,
      distM,
      Number.isFinite(outerM) ? outerM : null,
    );
    return {
      hubLat,
      hubLng,
      labelLat,
      labelLng,
      labelName,
      recordCount,
      innerKm,
      midKm,
      outerKm,
      outerRadiusM: Number.isFinite(outerM) ? outerM : 0,
      leaderLinePositions,
      recordLabel: "Farmer",
    };
  }, [
    projectType,
    drillLevel,
    l0OverviewScope,
    varriL0ListFocusKey,
    districtRingsLayerItems,
    varriL0RingCenterByDistrictKey,
    varriL0RadiiByDistrictKey,
  ]);

  /** Agro Karnataka L0: same callout shape as Varri isolate; plantation record counts + Agro buffer radii. */
  const agroIsolateDistrictMapLabel = useMemo(() => {
    if (
      projectType !== "agroforestry" ||
      drillLevel !== 0 ||
      l0OverviewScope !== "state" ||
      !agroL0ListFocusKey
    ) {
      return null;
    }
    const dk = agroL0ListFocusKey;
    const item = districtRingsLayerItems.find(
      (m) => normalizeDistrictKey(m.district || m.name || "") === dk,
    );
    if (!item) return null;
    const hubLat = Number(item.center_lat);
    const hubLng = Number(item.center_lng);
    if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng)) return null;
    const labelName = String(item.district || item.name || "").trim();
    if (!labelName) return null;
    const recordCount = Math.max(0, Math.round(Number(item.total_projects) || 0));
    const radii = agroDistrictBufferRadiiM(
      Number(item.total_projects) || 1,
      item.district || item.name || "",
    );
    const innerKm = (Number(radii.inner) / 1000).toFixed(1);
    const midKm = (Number(radii.mid) / 1000).toFixed(1);
    const outerKm = (Number(radii.outer) / 1000).toFixed(1);
    const outerM = Number(radii?.outer);
    const distM = Number.isFinite(outerM)
      ? Math.min(148000, Math.max(16000, outerM * 1.12 + 4800))
      : 24000;
    const bearingDeg = 40;
    const { leaderLinePositions, labelLat, labelLng } = varriIsolateCalloutGeometry(
      hubLat,
      hubLng,
      bearingDeg,
      distM,
      Number.isFinite(outerM) ? outerM : null,
    );
    return {
      hubLat,
      hubLng,
      labelLat,
      labelLng,
      labelName,
      recordCount,
      innerKm,
      midKm,
      outerKm,
      outerRadiusM: Number.isFinite(outerM) ? outerM : 0,
      leaderLinePositions,
      recordLabel: "Records",
    };
  }, [
    projectType,
    drillLevel,
    l0OverviewScope,
    agroL0ListFocusKey,
    districtRingsLayerItems,
  ]);

  const mangroveL0CanvasDots = useMemo(
    () =>
      MANGROVES_RECORDS.filter(
        (r) =>
          Number.isFinite(Number(r.latitude)) && Number.isFinite(Number(r.longitude)),
      ).map((r) => ({
        id: `mg-${r.id}`,
        rowId: String(r.id),
        district: r.district,
        mandal: r.block,
        block: r.block,
        village: r.village,
        lat: Number(r.latitude),
        lng: Number(r.longitude),
        fromGps: true,
      })),
    [],
  );

  const mangroveIsolateDistrictMapLabel = useMemo(() => {
    if (projectType !== "mangroves" || drillLevel !== 0 || !mangroveL0ListFocusKey) {
      return null;
    }
    const dk = mangroveL0ListFocusKey;
    const item = districtRingsLayerItems.find(
      (m) => normalizeDistrictKey(m.district || m.name || "") === dk,
    );
    if (!item) return null;
    const hubLat = Number(item.center_lat);
    const hubLng = Number(item.center_lng);
    if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng)) return null;
    const labelName = String(item.district || item.name || "").trim();
    if (!labelName) return null;
    const recordCount = Math.max(0, Math.round(Number(item.total_projects) || 0));
    const radii = mangroveDistrictBufferRadiiM(Number(item.total_projects) || 1);
    const innerKm = (Number(radii.inner) / 1000).toFixed(1);
    const midKm = (Number(radii.mid) / 1000).toFixed(1);
    const outerKm = (Number(radii.outer) / 1000).toFixed(1);
    const outerM = Number(radii?.outer);
    const distM = Number.isFinite(outerM)
      ? Math.min(148000, Math.max(16000, outerM * 1.12 + 4800))
      : 24000;
    const bearingDeg = 40;
    const { leaderLinePositions, labelLat, labelLng } = varriIsolateCalloutGeometry(
      hubLat,
      hubLng,
      bearingDeg,
      distM,
      Number.isFinite(outerM) ? outerM : null,
    );
    return {
      hubLat,
      hubLng,
      labelLat,
      labelLng,
      labelName,
      recordCount,
      innerKm,
      midKm,
      outerKm,
      outerRadiusM: Number.isFinite(outerM) ? outerM : 0,
      leaderLinePositions,
      recordLabel: "Sites",
    };
  }, [projectType, drillLevel, mangroveL0ListFocusKey, districtRingsLayerItems]);

  const artisanalIsolateMandalMapLabel = useMemo(() => {
    if (projectType !== "biocharArtisanal" || drillLevel !== 0 || !artisanalL0ListFocusKey) {
      return null;
    }
    const dk = artisanalL0ListFocusKey;
    const item = districtRingsLayerItems.find(
      (m) => normalizeDistrictKey(m.district || m.mandal || m.name || "") === dk,
    );
    if (!item) return null;
    const hubLat = Number(item.center_lat);
    const hubLng = Number(item.center_lng);
    if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng)) return null;
    const labelName = String(item.mandal || item.district || item.name || "").trim();
    if (!labelName) return null;
    const recordCount = Math.max(0, Math.round(Number(item.total_projects) || 0));
    const radii = varriDistrictBufferRadiiM(Number(item.total_projects) || 1);
    const innerKm = (Number(radii.inner) / 1000).toFixed(1);
    const midKm = (Number(radii.mid) / 1000).toFixed(1);
    const outerKm = (Number(radii.outer) / 1000).toFixed(1);
    const outerM = Number(radii?.outer);
    const distM = Number.isFinite(outerM)
      ? Math.min(148000, Math.max(16000, outerM * 1.12 + 4800))
      : 24000;
    const bearingDeg = 40;
    const { leaderLinePositions, labelLat, labelLng } = varriIsolateCalloutGeometry(
      hubLat,
      hubLng,
      bearingDeg,
      distM,
      Number.isFinite(outerM) ? outerM : null,
    );
    return {
      hubLat,
      hubLng,
      labelLat,
      labelLng,
      labelName,
      recordCount,
      innerKm,
      midKm,
      outerKm,
      outerRadiusM: Number.isFinite(outerM) ? outerM : 0,
      leaderLinePositions,
      recordLabel: "Farmer",
      captionUpper: "MANDAL",
      calloutVariant: "artisanal",
    };
  }, [projectType, drillLevel, artisanalL0ListFocusKey, districtRingsLayerItems]);

  const biocharDistrictIsolateMapLabel = useMemo(() => {
    if (projectType !== "biochar" || drillLevel !== 1 || !selectedDistrict || !biocharState) {
      return null;
    }
    const dk = normalizeDistrictKey(selectedDistrict);
    const item = districtRingsLayerItems.find(
      (m) => normalizeDistrictKey(m.district || m.name || "") === dk,
    );
    if (!item) return null;
    const hubLat = Number(item.center_lat);
    const hubLng = Number(item.center_lng);
    if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng)) return null;
    const labelName = String(item.district || item.name || "").trim();
    if (!labelName) return null;
    const recordCount = Math.max(0, Number(item.total_projects) || 0);
    const outerR = getBiocharCoverageRadius(recordCount || 1, 1);
    const inner = Math.round(outerR * 0.42);
    const mid = Math.round(outerR * 0.7);
    const outer = outerR;
    const innerKm = (inner / 1000).toFixed(1);
    const midKm = (mid / 1000).toFixed(1);
    const outerKm = (outer / 1000).toFixed(1);
    const outerM = Number(outer);
    const distM = Number.isFinite(outerM)
      ? Math.min(148000, Math.max(16000, outerM * 1.12 + 4800))
      : 24000;
    const bearingDeg = 40;
    const { leaderLinePositions, labelLat, labelLng } = varriIsolateCalloutGeometry(
      hubLat,
      hubLng,
      bearingDeg,
      distM,
      Number.isFinite(outerM) ? outerM : null,
    );
    return {
      hubLat,
      hubLng,
      labelLat,
      labelLng,
      labelName,
      recordCount,
      innerKm,
      midKm,
      outerKm,
      outerRadiusM: Number.isFinite(outerM) ? outerM : 0,
      leaderLinePositions,
      recordLabel: "Net weight (T)",
      captionUpper: "DISTRICT",
      calloutVariant: "artisanal",
    };
  }, [projectType, drillLevel, selectedDistrict, biocharState, districtRingsLayerItems]);

  const biodigesterDistrictIsolateMapLabel = useMemo(() => {
    if (projectType !== "biodigester" || drillLevel !== 1 || !selectedDistrict || !biocharState) {
      return null;
    }
    const dk = normalizeDistrictKey(selectedDistrict);
    const item = districtRingsLayerItems.find(
      (m) => normalizeDistrictKey(m.district || m.name || "") === dk,
    );
    if (!item) return null;
    const isRajasthan = String(biocharState || "").trim().toLowerCase() === "rajasthan";
    const bc = !isRajasthan ? biodigesterL1RingCenterByDistrictKey.get(dk) : null;
    const br = !isRajasthan ? biodigesterL1RadiiByDistrictKey.get(dk) : null;
    const hubLat = bc?.lat ?? Number(item.center_lat);
    const hubLng = bc?.lng ?? Number(item.center_lng);
    if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng)) return null;
    const labelName = String(item.district || item.name || "").trim();
    if (!labelName) return null;
    const recordCount = Math.max(0, Math.round(Number(item.total_projects) || 0));
    const radii =
      br && Number.isFinite(br.inner) && Number.isFinite(br.outer)
        ? br
        : varriDistrictBufferRadiiM(Number(item.total_projects) || 1);
    const innerKm = (Number(radii.inner) / 1000).toFixed(1);
    const midKm = (Number(radii.mid) / 1000).toFixed(1);
    const outerKm = (Number(radii.outer) / 1000).toFixed(1);
    const outerM = Number(radii?.outer);
    const distM = Number.isFinite(outerM)
      ? Math.min(148000, Math.max(16000, outerM * 1.12 + 4800))
      : 24000;
    const bearingDeg = 40;
    const { leaderLinePositions, labelLat, labelLng } = varriIsolateCalloutGeometry(
      hubLat,
      hubLng,
      bearingDeg,
      distM,
      Number.isFinite(outerM) ? outerM : null,
    );
    return {
      hubLat,
      hubLng,
      labelLat,
      labelLng,
      labelName,
      recordCount,
      innerKm,
      midKm,
      outerKm,
      outerRadiusM: Number.isFinite(outerM) ? outerM : 0,
      leaderLinePositions,
      recordLabel:
        String(biocharState || "").trim().toLowerCase() === "rajasthan" ? "Units" : "Farmer",
      captionUpper: "DISTRICT",
    };
  }, [
    projectType,
    drillLevel,
    selectedDistrict,
    biocharState,
    districtRingsLayerItems,
    biodigesterL1RingCenterByDistrictKey,
    biodigesterL1RadiiByDistrictKey,
  ]);

  const l0IsolateDistrictMapLabel =
    varriIsolateDistrictMapLabel ||
    agroIsolateDistrictMapLabel ||
    mangroveIsolateDistrictMapLabel ||
    artisanalIsolateMandalMapLabel ||
    biocharDistrictIsolateMapLabel ||
    biodigesterDistrictIsolateMapLabel;
  const l0IsolateDistrictListKey = varriIsolateDistrictMapLabel
    ? varriL0ListFocusKey || ""
    : agroIsolateDistrictMapLabel
      ? agroL0ListFocusKey || ""
      : mangroveIsolateDistrictMapLabel
        ? mangroveL0ListFocusKey || ""
        : artisanalIsolateMandalMapLabel
          ? artisanalL0ListFocusKey || ""
          : biocharDistrictIsolateMapLabel && selectedDistrict
            ? normalizeDistrictKey(selectedDistrict) || ""
            : biodigesterDistrictIsolateMapLabel && selectedDistrict
              ? normalizeDistrictKey(selectedDistrict) || ""
              : "";

  /** Biochar / Biodigester / Varri state overview: spread or clamp dots inside buffers so dense rows stay visible. */
  const stateOverviewDotsForMap = useMemo(() => {
    const biocharDistrictView = projectType === "biochar" && drillLevel === 1;
    const biocharOverviewView = biocharDistrictView;
    const varriStateDistrictView =
      projectType === "varri" && drillLevel === 0 && l0OverviewScope === "state";
    const agroStateDistrictView =
      projectType === "agroforestry" && drillLevel === 0 && l0OverviewScope === "state";
    const mangroveStateDistrictView = projectType === "mangroves" && drillLevel === 0;
    const artisanalStateDistrictView = projectType === "biocharArtisanal" && drillLevel === 0;
    const agroDistrictDrillView =
      projectType === "agroforestry" &&
      drillLevel === 1 &&
      Boolean(selectedDistrict) &&
      markers.some((m) => m?.block != null || m?.mandal != null);
    const rawDotsUnfiltered =
      projectType === "varri"
        ? varriOverviewRecordDots
        : projectType === "agroforestry"
          ? agroOverviewRecordDots
          : projectType === "mangroves"
            ? mangroveL0CanvasDots
            : projectType === "biocharArtisanal"
              ? artisanalOverviewRecordDots
            : biocharOverviewView
              ? biocharOverviewRecordDots
              : biodigesterShowSubmissionDots
                ? biodigesterOverviewRecordDots
                : [];
    const rawDots = rawDotsUnfiltered;
    const biodigesterAtVillageGranularity =
      projectType === "biodigester" &&
      biodigesterShowSubmissionDots &&
      markers.some((m) => m.village != null && String(m.village).trim() !== "");
    /** India Varri (scope=india): raw coords. Telangana state: GPS rows at true lat/lng; non-GPS rows spread in ring. */
    const useBufferSpread =
      (biodigesterShowSubmissionDots ||
        biocharOverviewView ||
        varriStateDistrictView ||
        agroStateDistrictView ||
        agroDistrictDrillView ||
        mangroveStateDistrictView ||
        artisanalStateDistrictView) &&
      markers.length > 0 &&
      rawDots.length > 0;
    /** Biodigester: after picking a district (L1 rings or deeper), only that district’s dots — matches Varri isolate UX. */
    const biodigesterDistrictDotIsolateKey =
      projectType === "biodigester" &&
      Boolean(selectedDistrict) &&
      drillLevel >= 1 &&
      drillLevel < farmerDrillLevel(projectType)
        ? normalizeDistrictKey(selectedDistrict)
        : null;
    /** Biochar L1: sidebar isolate — procurement dots are loaded for all districts at this level only. */
    const biocharDistrictDotIsolateKey =
      projectType === "biochar" &&
      Boolean(biocharState) &&
      Boolean(selectedDistrict) &&
      drillLevel === 1
        ? normalizeDistrictKey(selectedDistrict)
        : null;
    const l0SidebarIsolateKey =
      (varriStateDistrictView && varriL0ListFocusKey) ||
      (agroStateDistrictView && agroL0ListFocusKey) ||
      (mangroveStateDistrictView && mangroveL0ListFocusKey) ||
      (artisanalStateDistrictView && artisanalL0ListFocusKey) ||
      biodigesterDistrictDotIsolateKey ||
      biocharDistrictDotIsolateKey ||
      null;
    const filterL0DotsByIsolate = (arr) => {
      if (!l0SidebarIsolateKey || !Array.isArray(arr)) return arr;
      const k = l0SidebarIsolateKey;
      const useDistrictFallback =
        (projectType === "biodigester" && biodigesterDistrictDotIsolateKey) ||
        (projectType === "biochar" && biocharDistrictDotIsolateKey);
      return arr.filter((d) => {
        const dk = normalizeDistrictKey(d?.district);
        if (dk === k) return true;
        if (!useDistrictFallback) return false;
        const raw = String(d?.district ?? "")
          .trim()
          .toLowerCase()
          .replace(/\s+/g, " ");
        const sel = String(selectedDistrict ?? "")
          .trim()
          .toLowerCase()
          .replace(/\s+/g, " ");
        return raw !== "" && sel !== "" && raw === sel;
      });
    };
    if (!useBufferSpread) {
      return filterL0DotsByIsolate(rawDots);
    }
    const metersPerDegLat = 111320;
    const clampDotToDistrictOuter = (dot, ctx) => {
      const lat = Number(dot.lat);
      const lng = Number(dot.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return dot;
      const hubLat = Number(ctx.hubLat);
      const hubLng = Number(ctx.hubLng);
      const outer = Number(ctx.outer);
      if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng) || !Number.isFinite(outer) || outer <= 0) {
        return dot;
      }
      const metersPerDegLng = Math.max(111320 * Math.cos((hubLat * Math.PI) / 180), 20000);
      const dLatM = (lat - hubLat) * metersPerDegLat;
      const dLngM = (lng - hubLng) * metersPerDegLng;
      const dist = Math.hypot(dLatM, dLngM);
      if (dist <= outer) return dot;
      const scale = (outer * 0.92) / dist;
      return {
        ...dot,
        lat: hubLat + (dLatM * scale) / metersPerDegLat,
        lng: hubLng + (dLngM * scale) / metersPerDegLng,
      };
    };
    const spreadBiodigesterDot = (dot, ctx) => {
      const lat = Number(dot.lat);
      const lng = Number(dot.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return dot;
      const hubLat = Number(ctx.hubLat);
      const hubLng = Number(ctx.hubLng);
      const outer = Number(ctx.outer);
      if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng) || !Number.isFinite(outer) || outer <= 0) {
        return dot;
      }
      const seed = varriScatterHash(`${dot.id}|${dot.rowId ?? ""}|bio`);
      const u1 = (seed & 0xffff) / 0xffff;
      const u2 = ((seed >>> 16) & 0xffff) / 0xffff;
      const angle = u1 * Math.PI * 2;
      const jitterMeters = 30 + u2 * 120;
      const dLatM = Math.sin(angle) * jitterMeters;
      const dLngM = Math.cos(angle) * jitterMeters;
      const metersPerDegLng = Math.max(111320 * Math.cos((hubLat * Math.PI) / 180), 20000);
      const jLat = lat + dLatM / metersPerDegLat;
      const jLng = lng + dLngM / metersPerDegLng;
      return clampDotToDistrictOuter({ ...dot, lat: jLat, lng: jLng }, ctx);
    };
    const hubByDistrict = new Map();
    const biodigesterBlendHubs =
      projectType === "biodigester" &&
      drillLevel === 1 &&
      Boolean(biocharState) &&
      !biodigesterRajasthanDistOverview &&
      !biodigesterRajasthanDistrictIsolate;
    markers.forEach((item) => {
      const dname =
        projectType === "biochar" && drillLevel === 0
          ? (item.state || item.name)
          : projectType === "biodigester" && biodigesterShowSubmissionDots
            ? biodigesterAtVillageGranularity
              ? (item.village || item.name)
              : (item.mandal || item.subDistrict || item.name)
            : (item.district || item.name);
      const hubLatRaw = Number(item.center_lat);
      const hubLngRaw = Number(item.center_lng);
      if (!dname || !Number.isFinite(hubLatRaw) || !Number.isFinite(hubLngRaw)) return;
      const dkeyHub = normalizeDistrictKey(dname);
      const bc = biodigesterBlendHubs ? biodigesterL1RingCenterByDistrictKey.get(dkeyHub) : null;
      const br = biodigesterBlendHubs ? biodigesterL1RadiiByDistrictKey.get(dkeyHub) : null;
      const hubLat =
        bc && Number.isFinite(bc.lat) && Number.isFinite(bc.lng) ? bc.lat : hubLatRaw;
      const hubLng =
        bc && Number.isFinite(bc.lat) && Number.isFinite(bc.lng) ? bc.lng : hubLngRaw;
      const vr = varriDistrictBufferRadiiM(item.total_projects);
      const biodigesterRajInnerClamp =
        projectType === "biodigester" &&
        drillLevel === 1 &&
        selectedDistrict &&
        String(biocharState || "").trim().toLowerCase() === "rajasthan" &&
        normalizeDistrictKey(item.district || item.name || "") ===
          normalizeDistrictKey(selectedDistrict);
      const outer =
        projectType === "biochar"
          ? getBiocharCoverageRadius(item.total_projects, drillLevel)
          : biodigesterRajInnerClamp
            ? vr.inner
            : biodigesterBlendHubs && br && Number.isFinite(br.outer) && br.outer > 0
              ? br.outer
              : projectType === "varri"
                ? (varriL0RadiiByDistrictKey.get(normalizeDistrictKey(dname))?.outer ?? vr.outer)
                : projectType === "agroforestry"
                  ? agroDistrictBufferRadiiM(
                      item.total_projects,
                      agroDistrictDrillView && selectedDistrict
                        ? selectedDistrict
                        : item.district || item.name || "",
                    ).outer
                  : projectType === "mangroves"
                    ? mangroveDistrictBufferRadiiM(item.total_projects).outer
                    : vr.outer;
      hubByDistrict.set(dkeyHub, { hubLat, hubLng, outer });
    });
    const mapped = rawDots.map((dot) => {
      const dotKey = normalizeDistrictKey(
        projectType === "biochar" && drillLevel === 0
          ? dot.state
          : agroDistrictDrillView
            ? dot.block || dot.mandal || dot.district
            : projectType === "biodigester" && biodigesterShowSubmissionDots
              ? biodigesterAtVillageGranularity
                ? dot.village || dot.district
                : dot.district || ""
              : dot.district,
      );
      const ctx = hubByDistrict.get(dotKey);
      if (!ctx) return dot;
      if (
        varriStateDistrictView ||
        agroStateDistrictView ||
        agroDistrictDrillView ||
        mangroveStateDistrictView ||
        artisanalStateDistrictView
      ) {
        if (dot.fromGps) {
          const lat = Number(dot.lat);
          const lng = Number(dot.lng);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return dot;
          return { ...dot, lat, lng };
        }
        const seedId = `${dot.id || ""}|${dot.rowId ?? ""}|${dot.district || ""}|${dot.mandal || ""}|${dot.village || ""}`;
        const pos = varriSpreadVillageDotInBuffer(
          seedId,
          ctx.hubLat,
          ctx.hubLng,
          ctx.outer,
        );
        return clampDotToDistrictOuter({ ...dot, lat: pos.lat, lng: pos.lng }, ctx);
      }
      if (biocharOverviewView) {
        // Biochar overview has many identical/near-identical GPS points; spread all rows
        // deterministically so every record is visible within the active radius buffer.
        const seedId = `${dot.id || ""}|${dot.rowId ?? ""}|${dot.state || ""}|${dot.district || ""}|${dot.village || ""}`;
        const pos = varriSpreadVillageDotInBuffer(
          seedId,
          ctx.hubLat,
          ctx.hubLng,
          ctx.outer,
        );
        return clampDotToDistrictOuter({ ...dot, lat: pos.lat, lng: pos.lng }, ctx);
      }
      if (projectType === "biodigester" && biodigesterShowSubmissionDots && dot.fromGps) {
        return spreadBiodigesterDot(dot, ctx);
      }
      if (dot.fromGps) return clampDotToDistrictOuter(dot, ctx);
      const pos = varriSpreadVillageDotInBuffer(
        dot.id,
        ctx.hubLat,
        ctx.hubLng,
        ctx.outer,
      );
      return { ...dot, lat: pos.lat, lng: pos.lng };
    });

    if (
      (!varriStateDistrictView &&
        !agroStateDistrictView &&
        !agroDistrictDrillView &&
        !mangroveStateDistrictView &&
        !artisanalStateDistrictView) ||
      mapped.length === 0
    ) {
      return filterL0DotsByIsolate(mapped);
    }
    /** Same rounded GPS → tiny spiral nudge so stacked rows stay clickable (does not move true plot points off much). */
    const gpsBuckets = new Map();
    mapped.forEach((dot, i) => {
      if (!dot.fromGps) return;
      const la = Number(dot.lat);
      const lo = Number(dot.lng);
      if (!Number.isFinite(la) || !Number.isFinite(lo)) return;
      const k = `${la.toFixed(5)},${lo.toFixed(5)}`;
      if (!gpsBuckets.has(k)) gpsBuckets.set(k, []);
      gpsBuckets.get(k).push(i);
    });
    const withGpsDedup = mapped.map((dot, i) => {
      if (!dot.fromGps) return dot;
      const la = Number(dot.lat);
      const lo = Number(dot.lng);
      if (!Number.isFinite(la) || !Number.isFinite(lo)) return dot;
      const k = `${la.toFixed(5)},${lo.toFixed(5)}`;
      const idxs = gpsBuckets.get(k);
      if (!idxs || idxs.length < 2) return dot;
      const j = idxs.indexOf(i);
      if (j <= 0) return dot;
      const cosLat = Math.cos((la * Math.PI) / 180) || 1;
      const seed = varriScatterHash(`${dot.rowId ?? dot.id ?? ""}|${j}|gpsdup`);
      const angle = (seed / 4294967296) * 2 * Math.PI;
      const rM = 10 + (seed % 55);
      const dLat = (rM * Math.cos(angle)) / 111320;
      const dLng = (rM * Math.sin(angle)) / (111320 * cosLat);
      return { ...dot, lat: la + dLat, lng: lo + dLng };
    });
    return filterL0DotsByIsolate(withGpsDedup);
  }, [
    projectType,
    drillLevel,
    markers,
    varriL0RadiiByDistrictKey,
    varriOverviewRecordDots,
    agroOverviewRecordDots,
    biodigesterOverviewRecordDots,
    biocharOverviewRecordDots,
    l0OverviewScope,
    selectedDistrict,
    biodigesterShowSubmissionDots,
    varriL0ListFocusKey,
    agroL0ListFocusKey,
    mangroveL0CanvasDots,
    mangroveL0ListFocusKey,
    artisanalOverviewRecordDots,
    artisanalL0ListFocusKey,
    biocharState,
    biodigesterL1RingCenterByDistrictKey,
    biodigesterL1RadiiByDistrictKey,
    biodigesterRajasthanDistOverview,
    biodigesterRajasthanDistrictIsolate,
  ]);

  /** Biochar state view (L1, before picking a district): tons + row count + mandal clusters for sidebar KPI strip. */
  const biocharL1SidebarMetrics = useMemo(() => {
    if (projectType !== "biochar" || drillLevel !== 1 || selectedDistrict) return null;
    const tons = markers.reduce((s, m) => s + Number(m.total_projects || 0), 0);
    const dots = biocharOverviewRecordDots || [];
    const rows = dots.length;
    const clusters = new Set(
      dots.map((d) => String(d.mandal || "").trim().toLowerCase()).filter(Boolean),
    ).size;
    return { tons, rows, clusters };
  }, [projectType, drillLevel, selectedDistrict, markers, biocharOverviewRecordDots]);

  /** Header shortcut → Insights charts (mirrors each Insights page “Open map”). */
  const mapInsightsShortcut = useMemo(() => {
    const varriInsightsBg =
      resolvedTheme === "dark" ? VARRI_MAP_DARK_ACCENT : PROJECT_TYPES.varri.color;
    const agroInsightsBg =
      resolvedTheme === "dark" ? AGRO_MAP_DARK_ACCENT : PROJECT_TYPES.agroforestry.color;
    const table = {
      varri: {
        path: "/insights/varri",
        label: "Varri overview",
        bg: varriInsightsBg,
        Icon: PieChart,
        testId: "map-open-varri-insights",
      },
      agroforestry: {
        path: "/insights/agroforestry",
        label: "Agroforestry overview",
        bg: agroInsightsBg,
        Icon: Trees,
        testId: "map-open-agro-insights",
      },
      biochar: {
        path: "/insights/biochar",
        label: "Biochar overview",
        bg: "#ea580c",
        Icon: Flame,
        testId: "map-open-biochar-insights",
      },
      biodigester: {
        path: "/insights/biodigester",
        label: "Biodigester overview",
        bg: resolvedTheme === "dark" ? "#2DD4BF" : PROJECT_TYPES.biodigester.color,
        Icon: Droplets,
        testId: "map-open-biodigester-insights",
        statsFooterBorderClass: "border-t border-[#99f6e4]/90 dark:border-[#134E4A]",
        statsFooterButtonClass:
          "w-full flex items-center justify-center gap-2 py-2.5 px-2 text-[11px] sm:text-xs font-semibold bg-[#ecfdf5]/90 hover:bg-[#d1fae5] text-[#042f2e] transition-colors dark:bg-[#06332f]/95 dark:hover:bg-[#0a4a44] dark:text-[#CCFBF1]",
      },
      mangroves: {
        path: "/insights/mangroves",
        label: "Mangroves overview",
        bg:
          resolvedTheme === "dark"
            ? MANGROVE_MAP_DARK_ACCENT
            : PROJECT_TYPES.mangroves.color,
        Icon: Waves,
        testId: "map-open-mangrove-insights",
      },
      biocharArtisanal: {
        path: "/insights/biochar-artisanal",
        label: "Artisanal overview",
        bg:
          resolvedTheme === "dark"
            ? ARTISANAL_MAP_DARK_ACCENT
            : PROJECT_TYPES.biocharArtisanal.color,
        Icon: Sparkles,
        testId: "map-open-artisanal-insights",
      },
    };
    return table[projectType] ?? null;
  }, [projectType, resolvedTheme]);
  const MapInsightsHeaderIcon = mapInsightsShortcut?.Icon ?? null;

  const biocharL0StakeholderSidebarTons =
    projectType === "biochar" &&
    drillLevel === 0 &&
    biocharL0Kpis?.totalTons != null &&
    Number(biocharL0Kpis.totalTons) > 0;

  if (!isLoggedIn) return null;

  const stateName = MAP_CENTERS[projectType]?.state || "India";
  const fLevel = farmerDrillLevel(projectType);
  /** Biodigester India L0: per-state hubs (Karnataka, Andhra Pradesh, Odisha, …). Biochar L0 uses a different layer. */
  const showDeepDrillStateLayer =
    isDeepDrillMapProject(projectType) && drillLevel === 0 && projectType !== "biochar";
  const showDistrictRingsWithCanvasDots =
    (projectType === "varri" && varriViewMode === "admin" && drillLevel === 0) ||
    (projectType === "agroforestry" && drillLevel === 0) ||
    (projectType === "mangroves" && drillLevel === 0) ||
    (projectType === "biocharArtisanal" && drillLevel === 0) ||
    (projectType === "biochar" && (drillLevel === 0 || drillLevel === 1)) ||
    (projectType === "biodigester" && (drillLevel === 0 || drillLevel === 1));
  const showVarriDensityLayer =
    projectType === "varri" &&
    varriViewMode === "density" &&
    drillLevel === 0;
  /** Hide left stats + bottom-right legend only on Varri/Agro India (country) overview — not on Biochar/Biodigester L0. */
  const hideIndiaLevelOverlayCards =
    drillLevel === 0 &&
    (projectType === "varri" || projectType === "agroforestry"
      ? l0OverviewScope === "india"
      : false);
  /** Initial overview loader: only while the active project’s L0 markers are loading — not peer programs (those fill in progressively). */
  const overviewMapLoading =
    drillLevel < fLevel &&
    (projectType !== "varri" || varriViewMode === "admin") &&
    loading &&
    markers.length === 0 &&
    projectType !== "mangroves" &&
    projectType !== "biocharArtisanal";
  const overviewLoadingLabel =
    projectType === "varri"
      ? "Loading Varri districts..."
      : projectType === "agroforestry"
        ? "Loading Agroforestry districts..."
        : projectType === "mangroves"
          ? "Loading Mangroves map..."
          : projectType === "biocharArtisanal"
            ? "Loading Artisanal map..."
          : projectType === "biochar"
            ? "Loading Biochar map..."
            : "Loading Biodigester map...";

  /** Sum of the six district rows in the list below (fallback when full-table total not loaded yet). */
  const varriDistrictOverviewTotal =
    projectType === "varri" &&
    varriViewMode === "admin" &&
    drillLevel === 0 &&
    markers.length > 0
      ? markers.reduce((s, m) => s + Number(m.total_projects || 0), 0)
      : null;

  /** Sum of state-level markers at L0 (biochar + biodigester; fallback until overview total loads). */
  const deepDrillL0MarkersTotal =
    isDeepDrillMapProject(projectType) && drillLevel === 0 && markers.length > 0
      ? markers.reduce((s, m) => s + Number(m.total_projects || 0), 0)
      : null;

  /** Sum of L0 hub markers only (three districts); used until full-table count loads. */
  const agroDistrictOverviewTotal =
    projectType === "agroforestry" &&
    drillLevel === 0 &&
    markers.length > 0
      ? markers.reduce((s, m) => s + Number(m.total_projects || 0), 0)
      : null;

  /** L0 stats panel: full upload table count, same as insights pie total. */
  const agroL0TotalFarmersDisplay =
    projectType === "agroforestry" && drillLevel === 0
      ? agroTotalRecordCount != null && agroTotalRecordCount >= 0
        ? agroTotalRecordCount
        : agroDistrictOverviewTotal
      : null;

  const agroDrilledFarmersDisplay =
    projectType === "agroforestry" && drillLevel > 0
      ? drillLevel >= fLevel
        ? farmers.length
        : markers.length > 0
          ? markers.reduce((s, m) => s + Number(m.total_projects || 0), 0)
          : null
      : null;

  const varriL0DistrictRows =
    projectType === "varri" && drillLevel === 0 && Array.isArray(markers)
      ? (() => {
          const byDistrict = new Map();
          for (const m of markers) {
            const districtName = String(m?.district || m?.name || "").trim();
            if (!districtName) continue;
            const current = byDistrict.get(districtName);
            if (!current) {
              byDistrict.set(districtName, {
                ...m,
                district: districtName,
                name: districtName,
                total_projects: Number(m?.total_projects || 0),
              });
            } else {
              current.total_projects += Number(m?.total_projects || 0);
            }
          }
          return Array.from(byDistrict.values()).sort(
            (a, b) => Number(b.total_projects || 0) - Number(a.total_projects || 0),
          );
        })()
      : [];

  const statsPanelTitle =
    projectType === "varri" && drillLevel === 0
      ? null
      : projectType === "varri" && !showVarriDensityLayer && drillLevel === 0
        ? null
      : projectType === "agroforestry" && drillLevel === 0
        ? null
      : projectType === "mangroves" && drillLevel === 0
        ? null
      : projectType === "biocharArtisanal" && drillLevel === 0
        ? null
      : (projectType === "biochar" || projectType === "biodigester") && drillLevel === 0
        ? null
      : isDeepDrillMapProject(projectType)
      ? drillLevel === 0
        ? stateName
        : drillLevel === 1
          ? biocharState
          : drillLevel === 2
            ? selectedDistrict
            : drillLevel === 3
              ? selectedMandal
              : selectedVillage
      : drillLevel === 0
        ? stateName
        : drillLevel === 1
          ? selectedDistrict
          : projectType === "varri"
            ? selectedVillage
            : drillLevel === 2
              ? selectedMandal
              : selectedVillage;

  const selectedBiocharRbpId =
    projectType === "biochar"
      ? selectedFarmer?.rbp_id ||
        deriveBiocharRbpFromProcurementId(selectedFarmer?.procurement_id) ||
        null
      : null;

  const crumbNorm = (v) => (v == null ? "" : String(v).trim().toLowerCase());

  /** Biodigester L1/L2 sidebar: clear district drill and show full state rings + district list (Rajasthan static or Supabase districts). */
  const handleBiodigesterShowAllDistricts = async () => {
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setFarmers([]);
    const st = String(biocharState || "").trim();
    if (!st) return;
    if (crumbNorm(st) === crumbNorm("Rajasthan")) {
      setMarkers(getBiodigesterRajasthanStaticDistrictMarkers());
      setMapCenter([BIODIGESTER_RAJASTHAN_MAP_VIEW.lat, BIODIGESTER_RAJASTHAN_MAP_VIEW.lng]);
      setMapZoom(BIODIGESTER_RAJASTHAN_MAP_VIEW.zoom);
      return;
    }
    try {
      const data = await getBiodigesterStatsByDistrict(st);
      setMarkers(data || []);
      const c = weightedCentroidL0Rows(data || []);
      if (c && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) {
        setMapCenter([Number(c.lat), Number(c.lng)]);
        setMapZoom(8.35);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const showDeepStateCrumb =
    isDeepDrillMapProject(projectType) &&
    biocharState &&
    crumbNorm(biocharState) !== crumbNorm(stateName);
  const showDistrictCrumb =
    selectedDistrict &&
    crumbNorm(selectedDistrict) !==
      crumbNorm(isDeepDrillMapProject(projectType) ? biocharState : stateName);
  const showMandalCrumb =
    selectedMandal && crumbNorm(selectedMandal) !== crumbNorm(selectedDistrict);
  const showVillageCrumb =
    selectedVillage && crumbNorm(selectedVillage) !== crumbNorm(selectedMandal);

  const biodigesterOtherStatesForHeader =
    !biocharState || !biodigesterL0StateList.length
      ? []
      : [...biodigesterL0StateList]
          .map((m) => String(m.state || m.name || "").trim())
          .filter(Boolean)
          .filter((s) => crumbNorm(s) !== crumbNorm(biocharState))
          .sort((a, b) => a.localeCompare(b));

  const switchBiodigesterToState = async (nextState) => {
    const st = String(nextState || "").trim();
    if (!st) return;
    if (crumbNorm(st) === crumbNorm("Rajasthan")) {
      biodigesterUserChoseIndiaRef.current = false;
    }
    if (crumbNorm(st) === crumbNorm(biocharState)) return;
    setLoading(true);
    setBiocharState(st);
    setSelectedDistrict(null);
    setSelectedMandal(null);
    setSelectedVillage(null);
    setFarmers([]);
    try {
      const data = await getBiodigesterStatsByDistrict(st);
      setMarkers(data || []);
      const hub = biodigesterL0StateList.find(
        (m) => crumbNorm(m.state || m.name) === crumbNorm(st),
      );
      if (
        hub &&
        Number.isFinite(Number(hub.center_lat)) &&
        Number.isFinite(Number(hub.center_lng))
      ) {
        focusMapOnBiocharState(hub);
      }
    } catch (e) {
      console.error("switchBiodigesterToState:", e);
    } finally {
      setLoading(false);
    }
  };

  const drillIntoMarker = (item) => {
    if (isDeepDrillMapProject(projectType)) {
      if (drillLevel === 0) handleDistrictClick(item);
      else if (projectType === "biodigester" && drillLevel === 2) handleVillageClick(item);
      else if (drillLevel === 1 || drillLevel === 2) handleMandalClick(item);
      else if (drillLevel === 3) handleVillageClick(item);
    } else {
      if (drillLevel === 0) handleDistrictClick(item);
      else if (drillLevel === 1) {
        if (projectType === "varri") handleVillageClick(item);
        else handleMandalClick(item);
      } else if (drillLevel === 2) handleVillageClick(item);
    }
  };

  /** On India overview, Varri/Agro radius click should open state overview first (not district). */
  const handleActiveOverviewRadiusClick = (item) => {
    // Varri/Agro: use l0OverviewScope only (like Biochar uses L0 + zoom). Do not infer from zoom here —
    // Telangana/Karnataka state frames use zoom ~6, which still satisfies "India-like" zoom heuristics
    // and would wrongly treat state overview as country overview.
    const looksLikeCountryFrame =
      drillLevel === 0 &&
      !selectedDistrict &&
      !selectedMandal &&
      !selectedVillage &&
      mapZoom <= INDIA_OVERVIEW.zoom + 0.45;
    const atIndiaOverview =
      drillLevel === 0 &&
      ((projectType === "varri" || projectType === "agroforestry")
        ? l0OverviewScope === "india" || looksLikeCountryFrame
        : mapZoom <= INDIA_OVERVIEW.zoom + 0.35);
    if (atIndiaOverview && projectType === "varri") {
      goVarriStateDistrictOverview();
      return;
    }
    if (atIndiaOverview && projectType === "agroforestry") {
      goAgroStateDistrictOverview();
      return;
    }
    drillIntoMarker(item);
  };

  const handleBiocharCoverageClick = (event, fallbackItem) => {
    const clickLat = event?.latlng?.lat;
    const clickLng = event?.latlng?.lng;
    const pool =
      isDeepDrillMapProject(projectType) &&
      drillLevel === 0 &&
      deepDrillL0DisplayMarkers.length > 0 &&
      markers.length > 1
        ? deepDrillL0DisplayMarkers
        : markers;
    const nearest = pickNearestMarkerByLatLng(pool, clickLat, clickLng);
    drillIntoMarker(nearest || fallbackItem);
  };

  const renderFarmerRecordPopup = (farmer) => (
    <Popup>
      <div className="p-2 min-w-[200px]">
        <h4 className="font-semibold text-[#123220] mb-1">{farmer.farmer_name}</h4>
        <p className="text-sm text-slate-500 mb-2">
          {projectType === "varri"
            ? farmer.seed_variety
            : projectType === "biochar"
              ? farmer.procurement_id || "Biomass procurement"
              : projectType === "biodigester"
                ? farmer.status || "Biodigester submission"
                : projectType === "mangroves"
                  ? farmer.mapping_status || "Mangrove site"
                  : projectType === "biocharArtisanal"
                    ? farmer.crop_type || "Artisanal enrollment"
              : "Coconut Plantation"}
        </p>
        <div className="space-y-1 text-sm">
          {projectType === "biochar" && (
            <>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">RBP ID:</span>
                <span className="font-medium text-right">{farmer.rbp_id || "—"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Procurement ID:</span>
                <span className="font-medium text-right">
                  {farmer.procurement_id || "—"}
                </span>
              </div>
              <div className="flex justify-between gap-2 items-start">
                <span className="text-slate-500 shrink-0">Place:</span>
                <span className="font-medium text-right text-xs">
                  {[farmer.village, farmer.mandal, farmer.district, farmer.state]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </span>
              </div>
              {Number.isFinite(Number(farmer.lat)) &&
                Number.isFinite(Number(farmer.lng)) && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">GPS:</span>
                    <span className="font-mono text-xs text-right">
                      {Number(farmer.lat).toFixed(5)}, {Number(farmer.lng).toFixed(5)}
                    </span>
                  </div>
                )}
            </>
          )}
          <div className="flex justify-between">
            <span className="text-slate-500">
              {projectType === "biochar"
                ? "Net weight (kg):"
                : projectType === "biodigester"
                  ? "Water (L/day):"
                : "Area:"}
            </span>
            <span className="font-medium">
              {projectType === "biochar"
                ? farmer.net_weight ?? "—"
                : projectType === "biodigester"
                  ? farmer.water_requirement_l ?? "—"
                : farmer.land_area == null || farmer.land_area === ""
                  ? "—"
                  : projectType === "varri" ||
                      projectType === "agroforestry" ||
                      projectType === "mangroves"
                    ? `${farmer.land_area} acres`
                    : `${farmer.land_area} ha`}
            </span>
          </div>
        </div>
        <Button
          size="sm"
          className="w-full mt-3 text-xs"
          style={{ backgroundColor: mapProgramUiAccent }}
          onClick={() => setSelectedFarmer(farmer)}
        >
          View Details
        </Button>
      </div>
    </Popup>
  );

  const getBiocharMarkerLabel = (farmer) => {
    if (projectType !== "biochar") return "";
    const rbp = farmer?.rbp_id || "—";
    const pid = farmer?.procurement_id || "—";
    const place = [farmer?.village, farmer?.mandal].filter(Boolean).join(", ");
    return place ? `${place} · RBP: ${rbp}` : `RBP: ${rbp} | PID: ${pid}`;
  };

  return (
    <div
      className={`h-screen flex flex-col ${
        isAgroforestryMap
          ? "agro-map-page-shell"
          : isMangrovesMap
            ? "bg-[#E8F4F8] dark:bg-[#071318]"
            : isVarriMap
              ? "varri-map-page-shell"
              : isBiocharArtisanalMap
                ? ""
              : isBiochar || isBiodigester
                ? ""
                : `bg-[#F5F7F2] dark:bg-[#0b1712]`
      }`}
      style={
        isBiochar
          ? { backgroundColor: biocharPageBg }
          : isBiodigester
            ? { backgroundColor: biodigesterPageBg }
            : isBiocharArtisanalMap
              ? { backgroundColor: artisanalPageBg }
            : undefined
      }
      data-testid="map-view"
    >
      {/* Header — agro & biochar use inline dark fills so they match insights pages regardless of utility order. */}
      <header
        className={`z-50 border-b backdrop-blur-md ${
          isVarriMap && !isBiochar && !isBiocharArtisanalMap
            ? "border-[#cde8d8] dark:border-[#274438]"
            : isAgroforestryMap && !isBiochar && !isBiocharArtisanalMap
              ? "border-[#c5ddcc] dark:border-[#30551F]"
              : isMangrovesMap && !isBiochar && !isBiocharArtisanalMap
                ? "border-[#b8d9e4] dark:border-[#1E3A45]"
                : isBiocharArtisanalMap
                  ? "border-[#D4C4B8] dark:border-[rgba(212,196,184,0.28)]"
                : isBiochar
                  ? ""
                  : isBiodigester
                    ? "border-[#99f6e4] dark:border-[#134E4A]"
                  : "border-[#E1F2E6] bg-white dark:border-[#274236] dark:bg-[#0f1f18]"
        }`}
        style={
          isVarriMap && !isBiochar && !isBiocharArtisanalMap
            ? {
                backgroundColor:
                  resolvedTheme === "dark" ? VARRI_MAP_DARK_HEADER_BG : "rgba(255, 255, 255, 0.96)",
                borderBottomColor:
                  resolvedTheme === "dark" ? VARRI_MAP_DARK_BORDER : VARRI_MAP_LIGHT_HEADER_BORDER,
              }
            : isAgroforestryMap && !isBiochar && !isBiocharArtisanalMap
              ? {
                  backgroundColor:
                    resolvedTheme === "dark" ? "#223A18" : "rgba(255, 255, 255, 0.96)",
                  borderBottomColor:
                    resolvedTheme === "dark" ? "#30551F" : "#c5ddcc",
                }
              : isMangrovesMap && !isBiochar && !isBiocharArtisanalMap
                ? {
                    backgroundColor:
                      resolvedTheme === "dark" ? "#0a1a20" : "rgba(255, 255, 255, 0.96)",
                    borderBottomColor:
                      resolvedTheme === "dark" ? "#1E3A45" : "#b8d9e4",
                  }
                : isBiocharArtisanalMap
                  ? artisanalHeaderShellStyle
                : isBiochar
                  ? biocharHeaderShellStyle
                  : isBiodigester
                    ? biodigesterHeaderShellStyle
                    : undefined
        }
      >
        <div className="px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              onClick={() => navigate("/dashboard")}
              className={`rounded-xl ${
                isBiochar
                  ? "dark:text-[#f5dcc0] dark:hover:bg-[#2a150d]"
                  : isBiodigester
                    ? "dark:text-[#CCFBF1] dark:hover:bg-[#0f2927]"
                    : isBiocharArtisanalMap
                      ? "dark:text-[#F5E6D3] dark:hover:bg-[#2a1810]"
                      : "dark:text-[#dcf8e9] dark:hover:bg-[#173227]"
              }`}
              data-testid="back-to-dashboard"
            >
              <Home className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden />
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate("/all-radisu")}
              className={`rounded-xl ${
                isBiochar
                  ? "dark:text-[#f5dcc0] dark:hover:bg-[#2a150d]"
                  : isBiodigester
                    ? "dark:text-[#CCFBF1] dark:hover:bg-[#0f2927]"
                    : isBiocharArtisanalMap
                      ? "dark:text-[#F5E6D3] dark:hover:bg-[#2a1810]"
                      : "dark:text-[#dcf8e9] dark:hover:bg-[#173227]"
              }`}
              data-testid="back-to-all-radisu"
              title="India-level map · all program radii"
            >
              Projects by Type
            </Button>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden />
            {/* Breadcrumb: India → District → Mandal → Village (Varri) */}
            <div className="flex items-center text-sm flex-wrap gap-y-1">
              <button
                type="button"
                onClick={() => handleBreadcrumbClick(0)}
                className={mapBreadcrumbHoverClass}
                style={{ color: mapProgramUiAccent }}
                title="India level · all programs (opens Projects by Type map)"
              >
                {stateName}
              </button>
              {projectType === "varri" &&
                (drillLevel > 0 || (drillLevel === 0 && l0OverviewScope === "state")) && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                    State
                  </span>
                  <button
                    type="button"
                    onClick={goVarriStateDistrictOverview}
                    className={mapBreadcrumbHoverClass}
                    style={{ color: mapProgramUiAccent }}
                    title="Telangana · district map (radii & villages)"
                  >
                    {VARRI_REGION_STATE}
                  </button>
                </>
              )}
              {projectType === "agroforestry" &&
                (drillLevel > 0 || (drillLevel === 0 && l0OverviewScope === "state")) && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                    State
                  </span>
                  <button
                    type="button"
                    onClick={goAgroStateDistrictOverview}
                    className={mapBreadcrumbHoverClass}
                    style={{ color: mapProgramUiAccent }}
                    title="Karnataka · district map (coconut plantations)"
                  >
                    {AGROFORESTRY_REGION_STATE}
                  </button>
                </>
              )}
              {projectType === "mangroves" && drillLevel === 0 && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                    State
                  </span>
                  <button
                    type="button"
                    onClick={goMangroveStateDistrictOverview}
                    className={mapBreadcrumbHoverClass}
                    style={{ color: mapProgramUiAccent }}
                    title="Odisha · mangrove plot map"
                  >
                    {MANGROVES_REGION_STATE}
                  </button>
                </>
              )}
              {projectType === "biocharArtisanal" && drillLevel === 0 && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                    State
                  </span>
                  <button
                    type="button"
                    onClick={goArtisanalStateOverview}
                    className={mapBreadcrumbHoverClass}
                    style={{ color: mapProgramUiAccent }}
                    title="Telangana · Vikarabad mandal map"
                  >
                    {ARTISANAL_REGION_STATE}
                  </button>
                </>
              )}
              {showDeepStateCrumb && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <button
                    type="button"
                    onClick={() => handleBreadcrumbClick(1)}
                    className={mapBreadcrumbHoverClass}
                    style={{ color: mapProgramUiAccent }}
                    title="State · district map"
                  >
                    {biocharState}
                  </button>
                  {projectType === "biodigester" &&
                    drillLevel === 1 &&
                    !selectedDistrict &&
                    biodigesterOtherStatesForHeader.length > 0 && (
                      <span className="ml-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="text-slate-400 dark:text-slate-500 opacity-80" aria-hidden>
                          ·
                        </span>
                        {biodigesterOtherStatesForHeader.map((s, idx) => (
                          <React.Fragment key={s}>
                            {idx > 0 ? (
                              <span className="text-slate-400 dark:text-slate-500 opacity-60" aria-hidden>
                                ·
                              </span>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => switchBiodigesterToState(s)}
                              className={
                                isBiodigester
                                  ? "font-medium hover:underline text-slate-600 dark:text-[#C4B5A8] hover:text-[#9A3412] dark:hover:text-[#FDBA74]"
                                  : "font-medium hover:underline text-slate-600 dark:text-slate-300 hover:text-[#0f766e] dark:hover:text-[#5EEAD4]"
                              }
                              title={`Open ${s}`}
                            >
                              {s}
                            </button>
                          </React.Fragment>
                        ))}
                      </span>
                    )}
                </>
              )}
              {!isDeepDrillMapProject(projectType) && showDistrictCrumb && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  {(projectType === "varri" || projectType === "agroforestry") && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                      District
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleBreadcrumbClick(1)}
                    className={mapBreadcrumbHoverClass}
                    style={{ color: mapProgramUiAccent }}
                    title={
                      projectType === "varri"
                        ? "District · all villages"
                        : projectType === "agroforestry"
                          ? "District · all blocks"
                          : undefined
                    }
                  >
                    {selectedDistrict}
                  </button>
                </>
              )}
              {isDeepDrillMapProject(projectType) && showDistrictCrumb && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <button
                    type="button"
                    onClick={() => handleBreadcrumbClick(2)}
                    className={mapBreadcrumbHoverClass}
                    style={{ color: mapProgramUiAccent }}
                  >
                    {selectedDistrict}
                  </button>
                </>
              )}
              {showMandalCrumb && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  {projectType === "varri" && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                      Mandal
                    </span>
                  )}
                  {projectType === "agroforestry" && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                      Block
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      handleBreadcrumbClick(isDeepDrillMapProject(projectType) ? 3 : 2)
                    }
                    className={mapBreadcrumbHoverClass}
                    style={{ color: mapProgramUiAccent }}
                    title={
                      projectType === "varri"
                        ? "Mandal · back to village map"
                        : projectType === "agroforestry"
                          ? "Block · back to village map"
                          : undefined
                    }
                  >
                    {selectedMandal}
                  </button>
                </>
              )}
              {showVillageCrumb && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  {(projectType === "varri" || projectType === "agroforestry") && (
                    <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                      Village
                    </span>
                  )}
                  <span
                    className="text-[#123220] dark:text-[#e8fff2] font-medium"
                    title={
                      projectType === "varri"
                        ? "Village · farmer records"
                        : projectType === "agroforestry"
                          ? "Village · plantation records"
                          : undefined
                    }
                  >
                    {selectedVillage}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {mapInsightsShortcut && MapInsightsHeaderIcon ? (
              <Button
                type="button"
                className="rounded-xl text-white shadow-md border-0 transition-all hover:brightness-110 active:brightness-95"
                style={{ backgroundColor: mapInsightsShortcut.bg }}
                onClick={() => navigate(mapInsightsShortcut.path)}
                data-testid={mapInsightsShortcut.testId}
                title="Charts & breakdown (Insights)"
              >
                <MapInsightsHeaderIcon className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">{mapInsightsShortcut.label}</span>
              </Button>
            ) : null}
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className={`rounded-xl ${
                    isBiochar
                      ? "dark:border-[#5a2b18] dark:text-[#f5dcc0]"
                      : isBiodigester
                        ? "dark:border-[rgba(212,196,184,0.35)] dark:text-[#F5E6D3]"
                        : "dark:border-[#365545] dark:text-[#d9f7e7]"
                  }`}
                  data-testid="user-menu-map"
                >
                  <User className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Map Container */}
      <div className="flex-1 relative">
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          className="w-full h-full z-0"
          style={
            isBiochar
              ? { background: biocharLeafletBg }
              : isBiodigester
                ? { background: biodigesterLeafletBg }
                : isBiocharArtisanalMap
                  ? { background: artisanalLeafletBg }
                : undefined
          }
          zoomControl={false}
          maxZoom={mapMaxZoom}
          preferCanvas
        >
          <MapMaxZoomLimiter maxZoom={mapMaxZoom} />
          <EnsureVarriRingUnderlayPane />
          <EnsureVarriFarmerDotsPane />
          <EnsureVarriIsolateLabelPane />
          {l0IsolateDistrictMapLabel ? (
            <VarriIsolateLabelPaneStackFix
              active
              isolateKey={l0IsolateDistrictListKey}
              hubLat={l0IsolateDistrictMapLabel.hubLat}
              hubLng={l0IsolateDistrictMapLabel.hubLng}
              labelLat={l0IsolateDistrictMapLabel.labelLat}
              labelLng={l0IsolateDistrictMapLabel.labelLng}
              outerRadiusM={l0IsolateDistrictMapLabel.outerRadiusM}
            />
          ) : null}
          <EnsureIndiaActiveL0CapturePane />
          <EnsureIndiaPeerInteractivePane />
          <LayersControl position="topright">
            <LayersControl.BaseLayer checked name="Google Satellite">
              <TileLayer
                attribution='&copy; <a href="https://www.google.com/maps" rel="noopener noreferrer">Google</a>'
                url="https://mt{s}.google.com/vt/lyrs=s&hl=en&x={x}&y={y}&z={z}"
                subdomains={["0", "1", "2", "3"]}
                maxNativeZoom={21}
                maxZoom={22}
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Google Hybrid">
              <TileLayer
                attribution='&copy; <a href="https://www.google.com/maps" rel="noopener noreferrer">Google</a>'
                url="https://mt{s}.google.com/vt/lyrs=y&hl=en&x={x}&y={y}&z={z}"
                subdomains={["0", "1", "2", "3"]}
                maxNativeZoom={21}
                maxZoom={22}
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Google Streets">
              <TileLayer
                attribution='&copy; <a href="https://www.google.com/maps" rel="noopener noreferrer">Google</a>'
                url="https://mt{s}.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}"
                subdomains={["0", "1", "2", "3"]}
                maxNativeZoom={21}
                maxZoom={22}
              />
            </LayersControl.BaseLayer>
            <LayersControl.BaseLayer name="Esri Satellite">
              <TileLayer
                attribution="Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics"
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                maxZoom={22}
              />
            </LayersControl.BaseLayer>
          </LayersControl>
          <MapController center={mapCenter} zoom={mapZoom} />
          {drillLevel === 0 &&
            /* Biochar L0: only AP/Telangana state rings — hide Varri/Agro/Biodigester peer summary disks. */
            projectType !== "biochar" &&
            projectType !== "biocharArtisanal" &&
            ((projectType === "varri" || projectType === "agroforestry")
              ? l0OverviewScope === "india"
              : true) &&
            !showVarriDensityLayer &&
            !overviewMapLoading &&
            indiaPeerL0Markers &&
            (() => {
              const vr = INDIA_L0_VARRI_RINGS;
              const ar = INDIA_L0_AGRO_RINGS;
              const peerBioLat =
                indiaPeerBiocharDisplayHub?.lat ?? indiaPeerL0BiocharOne?.center_lat;
              const peerBioLng =
                indiaPeerBiocharDisplayHub?.lng ?? indiaPeerL0BiocharOne?.center_lng;
              const peerBioLatLng = (() => {
                const la = Number(peerBioLat);
                const lo = Number(peerBioLng);
                return Number.isFinite(la) && Number.isFinite(lo) ? [la, lo] : null;
              })();
              const peerBdLat =
                indiaPeerBiodigesterDisplayHub?.lat ?? indiaPeerL0BiodigesterOne?.center_lat;
              const peerBdLng =
                indiaPeerBiodigesterDisplayHub?.lng ?? indiaPeerL0BiodigesterOne?.center_lng;
              const peerBdLatLng = (() => {
                const la = Number(peerBdLat);
                const lo = Number(peerBdLng);
                return Number.isFinite(la) && Number.isFinite(lo) ? [la, lo] : null;
              })();
              const peerMgLat = indiaPeerMangroveDisplayHub?.lat;
              const peerMgLng = indiaPeerMangroveDisplayHub?.lng;
              const peerMgLatLng = (() => {
                const la = Number(peerMgLat);
                const lo = Number(peerMgLng);
                return Number.isFinite(la) && Number.isFinite(lo) ? [la, lo] : null;
              })();
              const mgPeerRings = MANGROVE_STATE_DISTRICT_RINGS;
              return (
                <>
                  {indiaPeerL0VarriOne && (
                    <React.Fragment key="peer-varri-india">
                      <Circle
                        center={[indiaPeerL0VarriOne.center_lat, indiaPeerL0VarriOne.center_lng]}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          ...indiaL0CoverPathOptions(vr.outer.fill),
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={[indiaPeerL0VarriOne.center_lat, indiaPeerL0VarriOne.center_lng]}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          stroke: false,
                          fillOpacity: 0.001,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_INTERACTIVE_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick("varri", indiaPeerL0VarriOne.varriClickStub),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Varri"
                            title={indiaPeerL0VarriOne.title}
                            detail="Click ring or hub · open Varri map"
                          />
                        </Tooltip>
                      </Circle>
                      <CircleMarker
                        center={[indiaPeerL0VarriOne.center_lat, indiaPeerL0VarriOne.center_lng]}
                        radius={8}
                        pathOptions={{
                          color: vr.hubStroke,
                          fillColor: vr.hubFill,
                          fillOpacity: 0.9,
                          weight: 2,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_HUB_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick("varri", indiaPeerL0VarriOne.varriClickStub),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Varri"
                            title={indiaPeerL0VarriOne.title}
                            detail="Click ring or hub · open Varri map"
                          />
                        </Tooltip>
                      </CircleMarker>
                    </React.Fragment>
                  )}
                  {indiaPeerL0AgroOne && indiaPeerL0AgroOne.clickItem && (
                    <React.Fragment key="peer-agro-india">
                      <Circle
                        center={[indiaPeerL0AgroOne.center_lat, indiaPeerL0AgroOne.center_lng]}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          ...indiaL0CoverPathOptions(ar.outer.stroke),
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={[indiaPeerL0AgroOne.center_lat, indiaPeerL0AgroOne.center_lng]}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          stroke: false,
                          fillOpacity: 0.001,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_INTERACTIVE_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick("agroforestry", indiaPeerL0AgroOne.clickItem),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Agroforestry"
                            title={indiaPeerL0AgroOne.title}
                            detail="Click ring or hub · open Agroforestry map"
                          />
                        </Tooltip>
                      </Circle>
                      <CircleMarker
                        center={[indiaPeerL0AgroOne.center_lat, indiaPeerL0AgroOne.center_lng]}
                        radius={8}
                        pathOptions={{
                          color: ar.hubStroke,
                          fillColor: ar.hubFill,
                          fillOpacity: 0.9,
                          weight: 2,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_HUB_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick("agroforestry", indiaPeerL0AgroOne.clickItem),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Agroforestry"
                            title={indiaPeerL0AgroOne.title}
                            detail="Click ring or hub · open Agroforestry map"
                          />
                        </Tooltip>
                      </CircleMarker>
                    </React.Fragment>
                  )}
                  {indiaPeerL0BiocharOne &&
                    indiaPeerL0BiocharOne.clickItem &&
                    peerBioLatLng && (
                    <React.Fragment key="peer-biochar-india">
                      <Circle
                        center={peerBioLatLng}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          ...indiaL0CoverPathOptions(INDIA_L0_BIOCHAR_COVER),
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={peerBioLatLng}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          stroke: false,
                          fillOpacity: 0.001,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_INTERACTIVE_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick("biochar", indiaPeerL0BiocharOne.clickItem),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Biochar"
                            title={indiaPeerL0BiocharOne.title}
                            detail="Click ring or hub · open Biochar map"
                          />
                        </Tooltip>
                      </Circle>
                      <CircleMarker
                        center={peerBioLatLng}
                        radius={8}
                        pathOptions={{
                          color: "#ffffff",
                          fillColor: INDIA_L0_BIOCHAR_COVER,
                          fillOpacity: 0.92,
                          weight: 2,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_HUB_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick("biochar", indiaPeerL0BiocharOne.clickItem),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Biochar"
                            title={indiaPeerL0BiocharOne.title}
                            detail="Click ring or hub · open Biochar map"
                          />
                        </Tooltip>
                      </CircleMarker>
                    </React.Fragment>
                  )}
                  {indiaPeerL0MangroveOne &&
                    indiaPeerL0MangroveOne.clickItem &&
                    peerMgLatLng && (
                    <React.Fragment key="peer-mangrove-india">
                      <Circle
                        center={peerMgLatLng}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          ...indiaL0CoverPathOptions(mgPeerRings.outer.fill),
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={peerMgLatLng}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          stroke: false,
                          fillOpacity: 0.001,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_INTERACTIVE_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick(
                              "mangroves",
                              indiaPeerL0MangroveOne.clickItem,
                            ),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Mangroves"
                            title={indiaPeerL0MangroveOne.title}
                            detail="Click ring or hub · open Mangroves map"
                          />
                        </Tooltip>
                      </Circle>
                      <CircleMarker
                        center={peerMgLatLng}
                        radius={8}
                        pathOptions={{
                          color: mgPeerRings.hubStroke,
                          fillColor: mgPeerRings.hubFill,
                          fillOpacity: 0.92,
                          weight: 2,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_HUB_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick(
                              "mangroves",
                              indiaPeerL0MangroveOne.clickItem,
                            ),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Mangroves"
                            title={indiaPeerL0MangroveOne.title}
                            detail="Click ring or hub · open Mangroves map"
                          />
                        </Tooltip>
                      </CircleMarker>
                    </React.Fragment>
                  )}
                  {indiaPeerL0BiodigesterOne &&
                    indiaPeerL0BiodigesterOne.clickItem &&
                    peerBdLatLng && (
                    <React.Fragment key="peer-biodigester-india">
                      <Circle
                        center={peerBdLatLng}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          ...indiaL0CoverPathOptions(INDIA_L0_BIODIGESTER_COVER),
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={peerBdLatLng}
                        radius={INDIA_L0_UNIFORM_OUTER_RADIUS_M}
                        pathOptions={{
                          stroke: false,
                          fillOpacity: 0.001,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_INTERACTIVE_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick(
                              "biodigester",
                              indiaPeerL0BiodigesterOne.clickItem,
                            ),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Biodigester"
                            title={indiaPeerL0BiodigesterOne.title}
                            detail="Click ring or hub · open Biodigester map"
                          />
                        </Tooltip>
                      </Circle>
                      <CircleMarker
                        center={peerBdLatLng}
                        radius={8}
                        pathOptions={{
                          color: "#ffffff",
                          fillColor: INDIA_L0_BIODIGESTER_COVER,
                          fillOpacity: 0.92,
                          weight: 2,
                          interactive: true,
                          pane: MAPVIEW_INDIA_PEER_HUB_PANE,
                        }}
                        eventHandlers={{
                          click: () =>
                            handleIndiaProjectRadiusClick(
                              "biodigester",
                              indiaPeerL0BiodigesterOne.clickItem,
                            ),
                        }}
                      >
                        <Tooltip direction="top" opacity={1} sticky offset={[0, -6]}>
                          <IndiaL0ProgramTooltip
                            program="Biodigester"
                            title={indiaPeerL0BiodigesterOne.title}
                            detail="Click ring or hub · open Biodigester map"
                          />
                        </Tooltip>
                      </CircleMarker>
                    </React.Fragment>
                  )}
                </>
              );
            })()}
          <VarriDistrictRadiusHover
            active={
              !showVarriDensityLayer &&
              !(
                projectType === "varri" &&
                varriViewMode === "admin" &&
                drillLevel === 0 &&
                l0OverviewScope === "state" &&
                varriL0ListFocusKey
              ) &&
              !(
                projectType === "agroforestry" &&
                drillLevel === 0 &&
                l0OverviewScope === "state" &&
                agroL0ListFocusKey
              ) &&
              !(
                projectType === "mangroves" &&
                drillLevel === 0 &&
                mangroveL0ListFocusKey
              ) &&
              !(
                projectType === "biocharArtisanal" &&
                drillLevel === 0 &&
                artisanalL0ListFocusKey
              ) &&
              (((projectType === "varri" && varriViewMode === "admin") &&
                drillLevel === 0) ||
                (projectType === "agroforestry" && drillLevel === 0) ||
                (projectType === "mangroves" && drillLevel === 0) ||
                (projectType === "biocharArtisanal" && drillLevel === 0) ||
                (projectType === "biodigester" && drillLevel === 0))
            }
            markers={
              projectType === "varri" && varriViewMode === "admin" && drillLevel === 0
                ? districtRingsItemsForMap
                : projectType === "agroforestry" &&
                    drillLevel === 0 &&
                    l0OverviewScope === "state"
                  ? districtRingsItemsForMap
                  : projectType === "mangroves" && drillLevel === 0
                    ? districtRingsItemsForMap
                    : projectType === "biocharArtisanal" && drillLevel === 0
                      ? districtRingsItemsForMap
                    : markers
            }
            varriRadiiByDistrictKey={
              projectType === "varri" && varriViewMode === "admin"
                ? varriL0RadiiByDistrictKey
                : undefined
            }
            varriRingCenterByKey={
              projectType === "varri" && varriViewMode === "admin"
                ? varriL0RingCenterByDistrictKey
                : undefined
            }
            radiiForItem={
              projectType === "agroforestry" && drillLevel === 0
                ? (item) =>
                    agroDistrictBufferRadiiM(
                      Number(item.total_projects) || 1,
                      item.district || item.name || "",
                    )
                : projectType === "mangroves" && drillLevel === 0
                  ? (item) =>
                      mangroveDistrictBufferRadiiM(Number(item.total_projects) || 1)
                  : projectType === "biocharArtisanal" && drillLevel === 0
                    ? (item) =>
                        varriDistrictBufferRadiiM(Number(item.total_projects) || 1)
                  : undefined
            }
          />
          <BiodigesterDistrictOverviewMapClick
            active={
              projectType === "biodigester" &&
              drillLevel === 1 &&
              !selectedDistrict &&
              Boolean(biocharState) &&
              markers.length > 0
            }
            markers={markers}
            onPickDistrict={(item) => drillIntoMarker(item)}
            ringHitTest={
              projectType === "biodigester" &&
              drillLevel === 1 &&
              !biodigesterRajasthanDistOverview &&
              !biodigesterRajasthanDistrictIsolate &&
              String(biocharState || "").trim().toLowerCase() !== "rajasthan"
                ? (_item, dk) => {
                    const c = biodigesterL1RingCenterByDistrictKey.get(dk);
                    const r = biodigesterL1RadiiByDistrictKey.get(dk);
                    if (!c || !r) return null;
                    return { lat: c.lat, lng: c.lng, outer: r.outer };
                  }
                : undefined
            }
          />
          <FarmerDotClickAssist
            active={!showVarriDensityLayer && drillLevel >= fLevel}
            farmers={farmers}
            onSelect={setSelectedFarmer}
          />
          {showVarriDensityLayer &&
            varriDensityBins.map((bin, i) => {
              const t = bin.count / varriDensityMax;
              const fill = varriDensityFillColor(t);
              const r = 10 + Math.sqrt(t) * 26;
              return (
                <CircleMarker
                  key={`varri-density-${i}-${bin.lat}-${bin.lng}`}
                  center={[bin.lat, bin.lng]}
                  radius={r}
                  pathOptions={{
                    color: "rgba(120,40,28,0.35)",
                    weight: 1,
                    fillColor: fill,
                    fillOpacity: 0.72,
                  }}
                >
                  <Tooltip direction="top" opacity={0.92}>
                    <span className="text-xs font-medium">
                      ~{bin.count.toLocaleString()} farmers in cell
                    </span>
                  </Tooltip>
                </CircleMarker>
              );
            })}
          {!showVarriDensityLayer && drillLevel < fLevel ? (
            overviewMapLoading ? null : (
            showDeepDrillStateLayer ? (
              <>
                {deepDrillL0DisplayMarkers.map((item, index) => {
                  const lat = item.center_lat;
                  const lng = item.center_lng;
                  if (!lat || !lng) return null;

                  const name =
                    item.name ||
                    item.state ||
                    item.district ||
                    item.mandal ||
                    item.village;
                  const coverageColor =
                    projectType === "biochar"
                      ? INDIA_L0_BIOCHAR_COVER
                      : INDIA_L0_BIODIGESTER_COVER;
                  const coverageRadius =
                    drillLevel === 0
                      ? INDIA_L0_UNIFORM_OUTER_RADIUS_M
                      : getBiocharCoverageRadius(item.total_projects, drillLevel);
                  const outer = coverageRadius;
                  const mid = Math.round(outer * 0.7);
                  const inner = Math.round(outer * 0.42);
                  const tooltipDetail =
                    projectType === "biochar"
                      ? `${Number(item.total_projects ?? 0).toLocaleString()} T net weight`
                      : `${Number(item.total_projects ?? 0).toLocaleString()} submissions`;
                  const deepProgramLabel =
                    projectType === "biochar"
                      ? PROJECT_TYPES.biochar.name
                      : PROJECT_TYPES.biodigester.name;
                  const deepBandTooltip = (bandLabel, radiusM) => (
                    <Tooltip direction="top" offset={[0, -6]} opacity={1} sticky>
                      <IndiaL0ProgramTooltip
                        program={deepProgramLabel}
                        title={name}
                        detail={`${tooltipDetail} · ${bandLabel} · ${(radiusM / 1000).toFixed(1)} km`}
                      />
                    </Tooltip>
                  );
                  const renderDeepDrillPopup = () => (
                    <div className="p-2 min-w-[210px]">
                      <h4 className="font-semibold text-[#123220] mb-2">{name}</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-slate-500">
                            {projectType === "biochar" ? "Net weight (T):" : "Records:"}
                          </span>
                          <span className="font-medium">
                            {item.total_projects?.toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 items-start">
                          <span className="text-slate-500 shrink-0">Buffer radii:</span>
                          <span className="font-medium text-right text-xs leading-snug">
                            Inner {(inner / 1000).toFixed(1)} km · Mid {(mid / 1000).toFixed(1)} km · Outer{" "}
                            {(outer / 1000).toFixed(1)} km
                          </span>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        className="w-full mt-3 text-xs"
                        style={{ backgroundColor: mapProgramUiAccent }}
                        onClick={() => drillIntoMarker(item)}
                      >
                        Drill Down
                      </Button>
                    </div>
                  );

                  return (
                    <React.Fragment key={`${name}-${index}`}>
                      <Circle
                        center={[lat, lng]}
                        radius={outer}
                        pathOptions={{
                          ...indiaL0CoverPathOptions(coverageColor),
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={[lat, lng]}
                        radius={mid}
                        pathOptions={{
                          color: coverageColor,
                          fillColor: coverageColor,
                          fillOpacity: 0.3,
                          weight: 2,
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={[lat, lng]}
                        radius={inner}
                        pathOptions={{
                          color: coverageColor,
                          fillColor: coverageColor,
                          fillOpacity: 0.38,
                          weight: 2,
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={[lat, lng]}
                        radius={outer}
                        pathOptions={{
                          renderer: activeIndiaL0HitSvgRenderer,
                          stroke: false,
                          fillColor: "#000000",
                          fillOpacity: 0.001,
                          weight: 0,
                          interactive: true,
                        }}
                        eventHandlers={{
                          click: (e) => handleBiocharCoverageClick(e, item),
                        }}
                      >
                        {deepBandTooltip("Outer buffer", outer)}
                        <Popup>{renderDeepDrillPopup()}</Popup>
                      </Circle>
                      <Circle
                        center={[lat, lng]}
                        radius={mid}
                        pathOptions={{
                          renderer: activeIndiaL0HitSvgRenderer,
                          stroke: false,
                          fillColor: "#000000",
                          fillOpacity: 0.001,
                          weight: 0,
                          interactive: true,
                        }}
                        eventHandlers={{
                          click: (e) => handleBiocharCoverageClick(e, item),
                        }}
                      >
                        {deepBandTooltip("Mid buffer", mid)}
                        <Popup>{renderDeepDrillPopup()}</Popup>
                      </Circle>
                      <Circle
                        center={[lat, lng]}
                        radius={inner}
                        pathOptions={{
                          renderer: activeIndiaL0HitSvgRenderer,
                          stroke: false,
                          fillColor: "#000000",
                          fillOpacity: 0.001,
                          weight: 0,
                          interactive: true,
                        }}
                        eventHandlers={{
                          click: (e) => handleBiocharCoverageClick(e, item),
                        }}
                      >
                        {deepBandTooltip("Inner buffer", inner)}
                        <Popup>{renderDeepDrillPopup()}</Popup>
                      </Circle>
                      <CircleMarker
                        center={[lat, lng]}
                        radius={5}
                        pathOptions={{
                          color: "#ffffff",
                          fillColor: coverageColor,
                          fillOpacity: 0.92,
                          weight: 2,
                        }}
                        eventHandlers={{ click: () => drillIntoMarker(item) }}
                      >
                        <Tooltip direction="top" offset={[0, -6]} opacity={1} sticky>
                          <IndiaL0ProgramTooltip
                            program={deepProgramLabel}
                            title={name}
                            detail={`${tooltipDetail} · hub`}
                          />
                        </Tooltip>
                      </CircleMarker>
                    </React.Fragment>
                  );
                })}
              </>
            ) : showDistrictRingsWithCanvasDots ? (
              <>
                {districtRingsItemsForMap.map((item, index) => {
                  const lat = item.center_lat;
                  const lng = item.center_lng;
                  if (!lat || !lng) return null;

                  const name =
                    item.name ||
                    item.state ||
                    item.district ||
                    item.mandal ||
                    item.village;

                  const dkey = normalizeDistrictKey(item.district || item.name || "");
                  const varriRc =
                    projectType === "varri" ? varriL0RingCenterByDistrictKey.get(dkey) : null;
                  const biodigesterRc =
                    projectType === "biodigester" &&
                    drillLevel === 1 &&
                    !biodigesterRajasthanDistOverview &&
                    !biodigesterRajasthanDistrictIsolate &&
                    Boolean(biocharState)
                      ? biodigesterL1RingCenterByDistrictKey.get(dkey)
                      : null;
                  const ringLat = varriRc ? varriRc.lat : biodigesterRc ? biodigesterRc.lat : lat;
                  const ringLng = varriRc ? varriRc.lng : biodigesterRc ? biodigesterRc.lng : lng;

                  const varriRingUnderlayPane =
                    (projectType === "varri" && drillLevel === 0) ||
                    (projectType === "agroforestry" &&
                      drillLevel === 0 &&
                      (l0OverviewScope === "state" || l0OverviewScope === "india")) ||
                    (projectType === "mangroves" && drillLevel === 0) ||
                    (projectType === "biocharArtisanal" && drillLevel === 0)
                      ? MAPVIEW_VARRI_RING_UNDERLAY_PANE
                      : null;
                  const ringPaneOpts = varriRingUnderlayPane
                    ? { pane: varriRingUnderlayPane }
                    : {};

                  /**
                   * India L0 with peer previews: ring **visuals** stay on {@link MAPVIEW_VARRI_RING_UNDERLAY_PANE}
                   * (z 350). Capture + hub use {@link MAPVIEW_INDIA_ACTIVE_L0_CAPTURE_PANE} (z 670) above peer disks
                   * (665). Peer hubs use {@link MAPVIEW_INDIA_PEER_HUB_PANE} (z 675) so other programs stay tappable.
                   */
                  const indiaSummarySharesMapWithPeers =
                    (projectType === "varri" || projectType === "agroforestry") &&
                    drillLevel === 0 &&
                    l0OverviewScope === "india";
                  /** Biodigester state→districts: no center hub; pane split fixes preferCanvas (visual canvas stealing clicks from SVG hits). */
                  const biodigesterDistrictRingsOnlyNoHub =
                    projectType === "biodigester" && drillLevel === 1 && !selectedDistrict;
                  const ringVisualPaneOpts = biodigesterDistrictRingsOnlyNoHub
                    ? {
                        pane: MAPVIEW_INDIA_ACTIVE_L0_CAPTURE_PANE,
                        renderer: activeIndiaL0HitSvgRenderer,
                      }
                    : ringPaneOpts;
                  const activeIndiaL0HitPaneOpts = indiaSummarySharesMapWithPeers
                    ? { pane: MAPVIEW_INDIA_ACTIVE_L0_CAPTURE_PANE }
                    : biodigesterDistrictRingsOnlyNoHub
                      ? { pane: MAPVIEW_INDIA_ACTIVE_L0_CAPTURE_PANE }
                      : ringPaneOpts;

                  const { inner, mid, outer } = (() => {
                    if (projectType === "mangroves" && drillLevel === 0) {
                      return mangroveDistrictBufferRadiiM(Number(item.total_projects) || 1);
                    }
                    if (projectType === "biocharArtisanal" && drillLevel === 0) {
                      return varriDistrictBufferRadiiM(Number(item.total_projects) || 1);
                    }
                    if (projectType === "varri" && drillLevel === 0 && l0OverviewScope === "state") {
                      return (
                        varriL0RadiiByDistrictKey.get(dkey) ??
                        varriDistrictBufferRadiiM(Number(item.total_projects) || 1)
                      );
                    }
                    if (
                      projectType === "agroforestry" &&
                      drillLevel === 0 &&
                      l0OverviewScope === "state"
                    ) {
                      return agroDistrictBufferRadiiM(
                        item.total_projects,
                        item.district || item.name || "",
                      );
                    }
                    if (projectType === "biochar") {
                      const outerR = getBiocharCoverageRadius(item.total_projects, drillLevel);
                      return {
                        inner: Math.round(outerR * 0.42),
                        mid: Math.round(outerR * 0.7),
                        outer: outerR,
                      };
                    }
                    if (drillLevel === 0) {
                      return {
                        inner: INDIA_L0_UNIFORM_INNER_RADIUS_M,
                        mid: INDIA_L0_UNIFORM_MID_RADIUS_M,
                        outer: INDIA_L0_UNIFORM_OUTER_RADIUS_M,
                      };
                    }
                    if (projectType === "varri") {
                      return (
                        varriL0RadiiByDistrictKey.get(dkey) ??
                        varriDistrictBufferRadiiM(item.total_projects)
                      );
                    }
                    if (projectType === "agroforestry") {
                      return agroDistrictBufferRadiiM(
                        item.total_projects,
                        item.district || item.name || "",
                      );
                    }
                    if (
                      projectType === "biodigester" &&
                      drillLevel === 1 &&
                      !biodigesterRajasthanDistOverview &&
                      !biodigesterRajasthanDistrictIsolate &&
                      Boolean(biocharState)
                    ) {
                      const bd = biodigesterL1RadiiByDistrictKey.get(dkey);
                      if (bd) return bd;
                    }
                    return varriDistrictBufferRadiiM(item.total_projects);
                  })();

                  const lp =
                    projectType === "varri" && drillLevel === 0 && l0OverviewScope === "state"
                      ? VARRI_STATE_DISTRICT_RINGS
                      : projectType === "biodigester" && drillLevel === 1
                        ? VARRI_STATE_DISTRICT_RINGS
                      : projectType === "mangroves" && drillLevel === 0
                        ? MANGROVE_STATE_DISTRICT_RINGS
                        : projectType === "biocharArtisanal" && drillLevel === 0
                          ? ARTISANAL_STATE_MANDAL_RINGS
                        : indiaL0DistrictRingPalette(projectType);
                  const ringProgramLabel =
                    projectType === "varri"
                      ? PROJECT_TYPES.varri.name
                      : projectType === "agroforestry"
                        ? PROJECT_TYPES.agroforestry.name
                        : projectType === "mangroves"
                          ? PROJECT_TYPES.mangroves.name
                          : projectType === "biocharArtisanal"
                            ? PROJECT_TYPES.biocharArtisanal.name
                          : projectType === "biochar"
                            ? PROJECT_TYPES.biochar.name
                            : PROJECT_TYPES.biodigester.name;
                  const showSingleIndiaRing =
                    drillLevel === 0 &&
                    (projectType === "biodigester" ||
                      (projectType === "varri" && l0OverviewScope === "india") ||
                      (projectType === "agroforestry" && l0OverviewScope === "india"));
                  const indiaL0ActiveCoverHex =
                    projectType === "varri"
                      ? lp.outer.fill
                      : projectType === "agroforestry"
                        ? lp.outer.stroke
                        : projectType === "mangroves"
                          ? lp.outer.stroke
                          : INDIA_L0_BIODIGESTER_COVER;

                  const districtPopupInner = () => (
                    <div className="p-2 min-w-[200px]">
                      <h4 className="font-semibold text-[#123220] dark:text-[#e8fff2] mb-2">{name}</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 dark:text-slate-400">
                            {projectType === "biochar" ? "Net weight (T):" : "Records:"}
                          </span>
                          <span className="font-semibold tabular-nums text-right text-slate-800 dark:text-slate-100">
                            {Number(item.total_projects || 0).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 items-start">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">Buffer radii:</span>
                          <span className="font-medium text-right text-xs leading-snug text-slate-800 dark:text-slate-100">
                            Inner {(inner / 1000).toFixed(1)} km · Mid {(mid / 1000).toFixed(1)} km · Outer{" "}
                            {(outer / 1000).toFixed(1)} km
                          </span>
                        </div>
                        {item.farmer_count > 0 && (
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Farmers:</span>
                            <span className="font-medium text-slate-800 dark:text-slate-100">{item.farmer_count}</span>
                          </div>
                        )}
                        {item.total_area > 0 && (
                          <div className="flex justify-between">
                            <span className="text-slate-500 dark:text-slate-400">Area:</span>
                            <span className="font-medium text-slate-800 dark:text-slate-100">
                              {item.total_area}{" "}
                              {projectType === "agroforestry" ||
                              projectType === "mangroves" ||
                              projectType === "biocharArtisanal"
                                ? "acres"
                                : "ha"}
                            </span>
                          </div>
                        )}
                      </div>
                      {projectType === "agroforestry" ? (
                        drillLevel === 0 ? (
                          l0OverviewScope === "india" ? (
                            <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                              Click another program’s ring or hub to open that map. Click this program’s{" "}
                              <span className="font-medium">ring or hub</span> (or the button) to open{" "}
                              {AGROFORESTRY_REGION_STATE} districts; plantation dots appear after you open a district.
                            </p>
                          ) : (
                            <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                              Each <span className="font-medium">green dot</span> is one plantation row (like Varri
                              farmer dots). Click a district <span className="font-medium">ring or hub</span> to open
                              blocks, or tap a dot to jump to that record or village. You can also use the sidebar.
                            </p>
                          )
                        ) : (
                          <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            Click plantation dots on the map to open that village or record. You can also use
                            the sidebar to zoom a district hub.
                          </p>
                        )
                      ) : projectType === "biochar" && drillLevel === 0 ? (
                        <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                          Each state has its own buffer (rings + hub). Orange procurement dots appear after you open a
                          state — click a ring or <span className="font-medium">Drill Down</span> to see districts.
                        </p>
                      ) : projectType === "biodigester" ? (
                        drillLevel === 0 ? (
                          <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            India view shows state coverage only. Use Drill Down or the sidebar to open a state;
                            teal submission dots appear after you open a district.
                          </p>
                        ) : drillLevel === 1 && !selectedDistrict ? (
                          <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            Click an <span className="font-medium">inner, mid, or outer ring</span> to open that
                            district; teal submission dots appear on the next view. You can also use the sidebar.
                          </p>
                        ) : (
                          <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            Click any dot to jump to that village’s submissions. Rows without mandal/village open
                            the record sheet directly.
                          </p>
                        )
                      ) : projectType === "varri" && drillLevel === 0 && l0OverviewScope === "india" ? (
                        <>
                          <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            Click another program’s ring or hub to open that project. Use the button or click this
                            program’s <span className="font-medium">ring or hub</span> to open Telangana — district
                            buffers first; click a district to open village markers.
                          </p>
                          <Button
                            size="sm"
                            className="w-full mt-3 text-xs"
                            style={{ backgroundColor: mapProgramUiAccent }}
                            onClick={() => drillIntoMarker(item)}
                          >
                            Open Telangana districts
                          </Button>
                        </>
                      ) : projectType === "mangroves" && drillLevel === 0 ? (
                        <>
                          <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            Each <span className="font-medium">amber dot</span> is one mapped site. Click a district{" "}
                            <span className="font-medium">ring or hub</span> or use the button to zoom and isolate
                            that district; use <span className="font-medium">Reset</span> for the full state view.
                          </p>
                          <Button
                            size="sm"
                            className="w-full mt-3 text-xs"
                            style={{ backgroundColor: mapProgramUiAccent }}
                            onClick={() => drillIntoMarker(item)}
                          >
                            Zoom to district
                          </Button>
                        </>
                      ) : projectType === "biocharArtisanal" && drillLevel === 0 ? (
                        <>
                          <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                            Each <span className="font-medium">copper dot</span> is one farmer row. Click a mandal{" "}
                            <span className="font-medium">ring or hub</span> or use the button to zoom and isolate
                            that mandal; use <span className="font-medium">Reset</span> for the full Vikarabad view.
                          </p>
                          <Button
                            size="sm"
                            className="w-full mt-3 text-xs"
                            style={{ backgroundColor: mapProgramUiAccent }}
                            onClick={() => drillIntoMarker(item)}
                          >
                            Zoom to mandal
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          className="w-full mt-3 text-xs"
                          style={{ backgroundColor: mapProgramUiAccent }}
                          onClick={() => drillIntoMarker(item)}
                        >
                          Drill Down
                        </Button>
                      )}
                    </div>
                  );

                  const l0StateSidebarFocusMode =
                    (projectType === "varri" &&
                      drillLevel === 0 &&
                      l0OverviewScope === "state" &&
                      Boolean(varriL0ListFocusKey)) ||
                    (projectType === "agroforestry" &&
                      drillLevel === 0 &&
                      l0OverviewScope === "state" &&
                      Boolean(agroL0ListFocusKey)) ||
                    (projectType === "mangroves" && drillLevel === 0 && Boolean(mangroveL0ListFocusKey)) ||
                    (projectType === "biocharArtisanal" &&
                      drillLevel === 0 &&
                      Boolean(artisanalL0ListFocusKey));
                  const l0SidebarFocusKeyForProject =
                    projectType === "varri"
                      ? varriL0ListFocusKey
                      : projectType === "mangroves"
                        ? mangroveL0ListFocusKey
                        : projectType === "biocharArtisanal"
                          ? artisanalL0ListFocusKey
                        : agroL0ListFocusKey;
                  const isL0SidebarFocusedDistrict =
                    l0StateSidebarFocusMode && dkey === l0SidebarFocusKeyForProject;
                  const isL0SidebarDimmedDistrict =
                    l0StateSidebarFocusMode && !isL0SidebarFocusedDistrict;
                  const varriStateVisualFill = (base) => {
                    if (!l0StateSidebarFocusMode) return base;
                    if (isL0SidebarFocusedDistrict) return Math.min(0.88, base * 1.1);
                    if (isL0SidebarDimmedDistrict) return base * 0.78;
                    return base;
                  };
                  const varriStateRingVisualOpts =
                    l0StateSidebarFocusMode && isL0SidebarFocusedDistrict
                      ? { className: "mapview-varri-l0-ring-focus" }
                      : {};
                  const varriHubRadius = 7;

                  // Map uses preferCanvas: nearly-invisible hit Circles on the default canvas often never receive
                  // clicks (Telangana district rings, Biochar state buffers, etc.). Always SVG for these targets.
                  const bufferHitRenderer = { renderer: activeIndiaL0HitSvgRenderer };
                  const bufferHitFillOpacity = 0.001;
                  const ringBufferTooltip = (bandLabel, radiusM) => (
                    <Tooltip direction="top" opacity={1} sticky offset={[0, -4]}>
                      <IndiaL0ProgramTooltip
                        program={ringProgramLabel}
                        title={name}
                        detail={`${Number(item.total_projects || 0).toLocaleString()} records · ${bandLabel} · ${(radiusM / 1000).toFixed(1)} km`}
                      />
                    </Tooltip>
                  );

                  return (
                    <React.Fragment key={`${name}-${index}`}>
                      {indiaSummarySharesMapWithPeers && showSingleIndiaRing ? (
                        <>
                          {/* Visual buffers on underlay pane; hits on active L0 pane (SVG under preferCanvas). */}
                          <Circle
                            center={[ringLat, ringLng]}
                            radius={outer}
                            pathOptions={{
                              ...ringVisualPaneOpts,
                              color: lp.outer.stroke,
                              fillColor: lp.outer.fill,
                              fillOpacity: 0.22,
                              weight: 2,
                              interactive: false,
                            }}
                          />
                          <Circle
                            center={[ringLat, ringLng]}
                            radius={mid}
                            pathOptions={{
                              ...ringVisualPaneOpts,
                              color: lp.mid.stroke,
                              fillColor: lp.mid.fill,
                              fillOpacity: 0.3,
                              weight: 2,
                              interactive: false,
                            }}
                          />
                          <Circle
                            center={[ringLat, ringLng]}
                            radius={inner}
                            pathOptions={{
                              ...ringVisualPaneOpts,
                              color: lp.inner.stroke,
                              fillColor: lp.inner.fill,
                              fillOpacity: 0.38,
                              weight: 2,
                              interactive: false,
                            }}
                          />
                          {/* Stack order: outer → mid → inner (inner on top) so each band is clickable. */}
                          {!biodigesterDistrictRingsOnlyNoHub && (
                            <>
                              <Circle
                                center={[ringLat, ringLng]}
                                radius={outer}
                                pathOptions={{
                                  ...activeIndiaL0HitPaneOpts,
                                  ...bufferHitRenderer,
                                  stroke: false,
                                  fillColor: "#000000",
                                  fillOpacity: bufferHitFillOpacity,
                                  weight: 0,
                                  interactive: true,
                                }}
                                eventHandlers={{ click: () => handleActiveOverviewRadiusClick(item) }}
                              >
                                {ringBufferTooltip("Outer buffer", outer)}
                                <Popup>{districtPopupInner()}</Popup>
                              </Circle>
                              <Circle
                                center={[ringLat, ringLng]}
                                radius={mid}
                                pathOptions={{
                                  ...activeIndiaL0HitPaneOpts,
                                  ...bufferHitRenderer,
                                  stroke: false,
                                  fillColor: "#000000",
                                  fillOpacity: bufferHitFillOpacity,
                                  weight: 0,
                                  interactive: true,
                                }}
                                eventHandlers={{ click: () => handleActiveOverviewRadiusClick(item) }}
                              >
                                {ringBufferTooltip("Mid buffer", mid)}
                                <Popup>{districtPopupInner()}</Popup>
                              </Circle>
                              <Circle
                                center={[ringLat, ringLng]}
                                radius={inner}
                                pathOptions={{
                                  ...activeIndiaL0HitPaneOpts,
                                  ...bufferHitRenderer,
                                  stroke: false,
                                  fillColor: "#000000",
                                  fillOpacity: bufferHitFillOpacity,
                                  weight: 0,
                                  interactive: true,
                                }}
                                eventHandlers={{ click: () => handleActiveOverviewRadiusClick(item) }}
                              >
                                {ringBufferTooltip("Inner buffer", inner)}
                                <Popup>{districtPopupInner()}</Popup>
                              </Circle>
                            </>
                          )}
                          {!biodigesterDistrictRingsOnlyNoHub && (
                            <CircleMarker
                              center={[ringLat, ringLng]}
                              radius={7}
                              pathOptions={{
                                ...activeIndiaL0HitPaneOpts,
                                renderer: activeIndiaL0HitSvgRenderer,
                                color: lp.hubStroke,
                                fillColor: lp.hubFill,
                                fillOpacity: 0.95,
                                weight: 3,
                              }}
                              eventHandlers={{
                                click: () => handleActiveOverviewRadiusClick(item),
                              }}
                            >
                              <Tooltip direction="top" opacity={1} sticky offset={[0, -8]}>
                                <IndiaL0ProgramTooltip
                                  program={ringProgramLabel}
                                  title={name}
                                  detail="Ring or hub · open state overview"
                                />
                              </Tooltip>
                              <Popup>{districtPopupInner()}</Popup>
                            </CircleMarker>
                          )}
                        </>
                      ) : (
                        <>
                          {/* Visual buffers (non-interactive) */}
                          <Circle
                            center={[ringLat, ringLng]}
                            radius={outer}
                            pathOptions={{
                              ...ringVisualPaneOpts,
                              ...(showSingleIndiaRing
                                ? {
                                    ...indiaL0CoverPathOptions(indiaL0ActiveCoverHex),
                                    interactive: false,
                                  }
                                : {
                                    ...varriStateRingVisualOpts,
                                    color: lp.outer.stroke,
                                    fillColor: lp.outer.fill,
                                    fillOpacity: varriStateVisualFill(0.22),
                                    weight: 2,
                                    interactive: false,
                                  }),
                            }}
                          />
                          <Circle
                            center={[ringLat, ringLng]}
                            radius={mid}
                            pathOptions={{
                              ...ringVisualPaneOpts,
                              ...varriStateRingVisualOpts,
                              color: lp.mid.stroke,
                              fillColor: lp.mid.fill,
                              fillOpacity: varriStateVisualFill(0.3),
                              weight: 2,
                              interactive: false,
                            }}
                          />
                          <Circle
                            center={[ringLat, ringLng]}
                            radius={inner}
                            pathOptions={{
                              ...ringVisualPaneOpts,
                              ...varriStateRingVisualOpts,
                              color: lp.inner.stroke,
                              fillColor: lp.inner.fill,
                              fillOpacity: varriStateVisualFill(0.38),
                              weight: 2,
                              interactive: false,
                            }}
                          />
                          {!biodigesterDistrictRingsOnlyNoHub && (
                            <>
                              <Circle
                                center={[ringLat, ringLng]}
                                radius={outer}
                                pathOptions={{
                                  ...activeIndiaL0HitPaneOpts,
                                  ...bufferHitRenderer,
                                  stroke: false,
                                  fillColor: "#000000",
                                  fillOpacity: bufferHitFillOpacity,
                                  weight: 0,
                                  interactive: true,
                                }}
                                eventHandlers={{ click: () => handleActiveOverviewRadiusClick(item) }}
                              >
                                {ringBufferTooltip("Outer buffer", outer)}
                                <Popup>{districtPopupInner()}</Popup>
                              </Circle>
                              <Circle
                                center={[ringLat, ringLng]}
                                radius={mid}
                                pathOptions={{
                                  ...activeIndiaL0HitPaneOpts,
                                  ...bufferHitRenderer,
                                  stroke: false,
                                  fillColor: "#000000",
                                  fillOpacity: bufferHitFillOpacity,
                                  weight: 0,
                                  interactive: true,
                                }}
                                eventHandlers={{ click: () => handleActiveOverviewRadiusClick(item) }}
                              >
                                {ringBufferTooltip("Mid buffer", mid)}
                                <Popup>{districtPopupInner()}</Popup>
                              </Circle>
                              <Circle
                                center={[ringLat, ringLng]}
                                radius={inner}
                                pathOptions={{
                                  ...activeIndiaL0HitPaneOpts,
                                  ...bufferHitRenderer,
                                  stroke: false,
                                  fillColor: "#000000",
                                  fillOpacity: bufferHitFillOpacity,
                                  weight: 0,
                                  interactive: true,
                                }}
                                eventHandlers={{ click: () => handleActiveOverviewRadiusClick(item) }}
                              >
                                {ringBufferTooltip("Inner buffer", inner)}
                                <Popup>{districtPopupInner()}</Popup>
                              </Circle>
                            </>
                          )}
                          {!biodigesterDistrictRingsOnlyNoHub && (
                            <CircleMarker
                              center={[ringLat, ringLng]}
                              radius={varriHubRadius}
                              pathOptions={{
                                ...activeIndiaL0HitPaneOpts,
                                ...varriStateRingVisualOpts,
                                renderer: activeIndiaL0HitSvgRenderer,
                                color: lp.hubStroke,
                                fillColor: lp.hubFill,
                                fillOpacity: varriStateVisualFill(0.95),
                                weight: 3,
                              }}
                              eventHandlers={{
                                click: () => handleActiveOverviewRadiusClick(item),
                              }}
                            >
                              <Tooltip direction="top" opacity={1} sticky offset={[0, -8]}>
                                <IndiaL0ProgramTooltip
                                  program={ringProgramLabel}
                                  title={name}
                                  detail={
                                    indiaSummarySharesMapWithPeers
                                      ? "Ring or hub · open state overview"
                                      : "Center hub · click for details"
                                  }
                                />
                              </Tooltip>
                              <Popup>{districtPopupInner()}</Popup>
                            </CircleMarker>
                          )}
                        </>
                      )}
                    </React.Fragment>
                  );
                })}
                {projectType === "varri" &&
                  drillLevel === 0 &&
                  l0OverviewScope === "state" &&
                  stateOverviewDotsForMap.length > 0 && (
                    <VarriFarmerCanvasDots
                      dots={stateOverviewDotsForMap}
                      onVillageDrill={handleVarriOverviewDotDrill}
                      dotRadius={VARRI_L0_STATE_DOT_RADIUS}
                      strokeWidth={1.25}
                      chunkSize={MAP_L0_VARRI_STATE_CHUNK}
                      maxMsPerFrame={MAP_L0_VARRI_STATE_FRAME_MS}
                    />
                  )}
                {projectType === "agroforestry" &&
                  drillLevel === 0 &&
                  l0OverviewScope === "state" &&
                  stateOverviewDotsForMap.length > 0 && (
                    <VarriFarmerCanvasDots
                      dots={stateOverviewDotsForMap}
                      onVillageDrill={handleAgroDotDrill}
                      fillColor={AGRO_L0_DOT_FILL}
                      strokeColor={AGRO_L0_DOT_STROKE}
                      dotRadius={VARRI_L0_STATE_DOT_RADIUS}
                      strokeWidth={1.25}
                      chunkSize={MAP_L0_VARRI_STATE_CHUNK}
                      maxMsPerFrame={MAP_L0_VARRI_STATE_FRAME_MS}
                    />
                  )}
                {projectType === "mangroves" &&
                  drillLevel === 0 &&
                  stateOverviewDotsForMap.length > 0 && (
                    <VarriFarmerCanvasDots
                      dots={stateOverviewDotsForMap}
                      onVillageDrill={handleMangroveDotDrill}
                      fillColor={MANGROVE_L0_DOT_FILL}
                      strokeColor={MANGROVE_L0_DOT_STROKE}
                      dotRadius={VARRI_L0_STATE_DOT_RADIUS}
                      strokeWidth={1.25}
                      chunkSize={MAP_L0_VARRI_STATE_CHUNK}
                      maxMsPerFrame={MAP_L0_VARRI_STATE_FRAME_MS}
                    />
                  )}
                {projectType === "biocharArtisanal" &&
                  drillLevel === 0 &&
                  stateOverviewDotsForMap.length > 0 && (
                    <VarriFarmerCanvasDots
                      dots={stateOverviewDotsForMap}
                      onVillageDrill={handleArtisanalDotDrill}
                      fillColor={ARTISANAL_L0_DOT_FILL}
                      strokeColor={ARTISANAL_L0_DOT_STROKE}
                      dotRadius={VARRI_L0_STATE_DOT_RADIUS}
                      strokeWidth={1.25}
                      chunkSize={MAP_L0_VARRI_STATE_CHUNK}
                      maxMsPerFrame={MAP_L0_VARRI_STATE_FRAME_MS}
                    />
                  )}
                {l0IsolateDistrictMapLabel ? (
                  <>
                    <Polyline
                      positions={l0IsolateDistrictMapLabel.leaderLinePositions}
                      pane={MAPVIEW_VARRI_ISOLATE_LABEL_PANE}
                      pathOptions={{
                        color: "rgba(226,232,240,0.95)",
                        weight: 2,
                        opacity: 0.94,
                        lineCap: "butt",
                        lineJoin: "miter",
                        interactive: false,
                      }}
                    />
                    <Marker
                      position={[
                        l0IsolateDistrictMapLabel.labelLat,
                        l0IsolateDistrictMapLabel.labelLng,
                      ]}
                      pane={MAPVIEW_VARRI_ISOLATE_LABEL_PANE}
                      zIndexOffset={5000}
                      interactive={false}
                      keyboard={false}
                      icon={varriIsolatedDistrictDivIcon({
                        districtName: l0IsolateDistrictMapLabel.labelName,
                        recordCount: l0IsolateDistrictMapLabel.recordCount,
                        innerKm: l0IsolateDistrictMapLabel.innerKm,
                        midKm: l0IsolateDistrictMapLabel.midKm,
                        outerKm: l0IsolateDistrictMapLabel.outerKm,
                        recordLabel: l0IsolateDistrictMapLabel.recordLabel || "Farmer",
                        captionUpper: l0IsolateDistrictMapLabel.captionUpper,
                        calloutVariant: l0IsolateDistrictMapLabel.calloutVariant,
                      })}
                    />
                  </>
                ) : null}
                {projectType === "biochar" && drillLevel === 1 && (
                  <VarriFarmerCanvasDots
                    dots={stateOverviewDotsForMap}
                    onVillageDrill={handleBiocharOverviewDotDrill}
                    fillColor="#EF8220"
                    dotRadius={4.8}
                  />
                )}
                {projectType === "biochar" &&
                  drillLevel === 1 &&
                  BIOCHAR_SAGAR_CEMENTS_PLANTS.filter((plant) =>
                    biocharSagarPlantVisible(
                      plant,
                      normalizeDistrictKey(biocharState),
                      normalizeDistrictKey(selectedDistrict),
                      String(selectedDistrict ?? "").trim(),
                    ),
                  ).map((plant) => (
                    <Marker
                      key={plant.id}
                      position={[plant.lat, plant.lng]}
                      icon={BIOCHAR_SAGAR_CEMENTS_LEAFLET_ICON}
                      zIndexOffset={3200}
                    >
                      <Tooltip direction="top" offset={[0, -10]} opacity={1}>
                        <span className="text-xs font-semibold text-slate-900 max-w-[14rem] block leading-snug">
                          {plant.title}
                        </span>
                      </Tooltip>
                      <Popup>
                        <div className="p-2 min-w-[200px] text-slate-900">
                          <h4 className="font-semibold text-slate-900 mb-1 text-sm leading-tight">
                            {plant.title}
                          </h4>
                          <p className="text-[11px] text-slate-600 mb-2">{plant.subtitle}</p>
                          <a
                            className="text-xs font-semibold text-amber-900 underline decoration-amber-800/80 hover:text-amber-950"
                            href={plant.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Open in Google Maps
                          </a>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                {projectType === "biodigester" &&
                  drillLevel === 1 &&
                  biodigesterShowSubmissionDots &&
                  stateOverviewDotsForMap.length > 0 && (
                    <VarriFarmerCanvasDots
                      dots={stateOverviewDotsForMap}
                      onVillageDrill={handleBiodigesterDotDrill}
                      fillColor={VARRI_VILLAGE_DOT_FILL}
                      strokeColor="#ffffff"
                      dotRadius={4.6}
                      strokeWidth={1.25}
                    />
                  )}
              </>
            ) : (
              <>
                <MarkerClusterGroup
                  chunkedLoading
                  maxClusterRadius={52}
                  spiderfyOnMaxZoom
                  zoomToBoundsOnClick
                  showCoverageOnHover={false}
                  disableClusteringAtZoom={14}
                  iconCreateFunction={(cluster) => {
                    const count = cluster.getChildCount();
                    const markerColor = mapMarkerColor;
                    const size = Math.min(42 + count * 2, 64);
                    return L.divIcon({
                      html: `<div class="cluster-marker" style="background:${markerColor};width:${size}px;height:${size}px;border:4px solid #fff;box-shadow:0 8px 24px rgba(0,0,0,0.28);">${count}</div>`,
                      className: "",
                      iconSize: [40, 40],
                    });
                  }}
                >
                  {markers.map((item, index) => {
                    const lat = item.center_lat;
                    const lng = item.center_lng;
                    if (!lat || !lng) return null;

                    const name =
                      item.name ||
                      item.state ||
                      item.district ||
                      item.mandal ||
                      item.village;

                    return (
                      <Marker
                        key={`${name}-${index}`}
                        position={[lat, lng]}
                        icon={createCustomIcon(mapMarkerColor)}
                        eventHandlers={{
                          click: () => drillIntoMarker(item),
                        }}
                      >
                        <Popup>
                          <div className="p-2 min-w-[200px]">
                            <h4 className="font-semibold text-[#123220] mb-2">{name}</h4>
                            {projectType === "varri" && item.mandal && (
                              <p className="text-xs text-slate-500 -mt-1 mb-2">{item.mandal}</p>
                            )}
                            <div className="space-y-1 text-sm">
                              <div className="flex justify-between">
                                <span className="text-slate-500">Records:</span>
                                <span className="font-medium">{item.total_projects?.toLocaleString()}</span>
                              </div>
                              {item.farmer_count > 0 && (
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Farmers:</span>
                                  <span className="font-medium">{item.farmer_count}</span>
                                </div>
                              )}
                              {item.total_area > 0 && (
                                <div className="flex justify-between">
                                  <span className="text-slate-500">Area:</span>
                                  <span className="font-medium">
                                    {item.total_area}{" "}
                                    {projectType === "agroforestry" ? "acres" : "ha"}
                                  </span>
                                </div>
                              )}
                            </div>
                            <Button
                              size="sm"
                              className="w-full mt-3 text-xs"
                              style={{ backgroundColor: mapProgramUiAccent }}
                              onClick={() => drillIntoMarker(item)}
                            >
                              Drill Down
                            </Button>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </MarkerClusterGroup>
                {projectType === "biodigester" && biodigesterShowSubmissionDots && (
                  <VarriFarmerCanvasDots
                    dots={stateOverviewDotsForMap}
                    onVillageDrill={handleBiodigesterDotDrill}
                    fillColor={VARRI_VILLAGE_DOT_FILL}
                    strokeColor="#ffffff"
                    dotRadius={4.6}
                    strokeWidth={1.25}
                  />
                )}
                {projectType === "agroforestry" && drillLevel === 1 && selectedDistrict && (
                  <AgroPlantationCanvasDots
                    dots={stateOverviewDotsForMap}
                    onDrill={handleAgroDotDrill}
                  />
                )}
              </>
            ))
          ) : !showVarriDensityLayer ? (
            // Farmer level — biochar: plot boundaries outside cluster; spiderfy duplicate points
            <>
              {useSpiderfyFarmers
                ? (
                    <>
                      {farmers.map((farmer, index) => (
                        <FarmerGeoBoundary
                          key={`farmer-boundary-${farmer.id ?? index}`}
                          farmer={farmer}
                          projectColor={projectColor}
                          onSelectFarmer={setSelectedFarmer}
                        />
                      ))}
                      <MarkerClusterGroup
                        chunkedLoading
                        maxClusterRadius={48}
                        showCoverageOnHover={false}
                        spiderfyOnMaxZoom
                        zoomToBoundsOnClick
                        disableClusteringAtZoom={15}
                        iconCreateFunction={(cluster) => {
                          const count = cluster.getChildCount();
                          const markerColor = mapMarkerColor;
                          const size = Math.min(42 + count * 2, 64);
                          return L.divIcon({
                            html: `<div class="cluster-marker" style="background:${markerColor};width:${size}px;height:${size}px;border:4px solid #fff;box-shadow:0 8px 24px rgba(0,0,0,0.28);">${count}</div>`,
                            className: "",
                            iconSize: [40, 40],
                          });
                        }}
                      >
                        {farmers
                          .filter(
                            (f) =>
                              Number.isFinite(Number(f.lat)) &&
                              Number.isFinite(Number(f.lng)),
                          )
                          .map((farmer, index) => (
                            <React.Fragment key={farmer.id || index}>
                              <CircleMarker
                                center={[Number(farmer.lat), Number(farmer.lng)]}
                                radius={8}
                                pathOptions={{
                                  color: "#ffffff",
                                  fillColor: mapMarkerColor,
                                  fillOpacity: 0.9,
                                  weight: 3,
                                }}
                                eventHandlers={{
                                  click: () => setSelectedFarmer(farmer),
                                  mousedown: () => setSelectedFarmer(farmer),
                                  touchstart: () => setSelectedFarmer(farmer),
                                }}
                              >
                                {projectType === "biochar" && (
                                  <Tooltip direction="top" offset={[0, -6]} opacity={0.95}>
                                    <span className="text-[10px] font-medium">
                                      {getBiocharMarkerLabel(farmer)}
                                    </span>
                                  </Tooltip>
                                )}
                                {renderFarmerRecordPopup(farmer)}
                              </CircleMarker>
                            </React.Fragment>
                          ))}
                      </MarkerClusterGroup>
                    </>
                  )
                : disambiguatedFarmers.map(({ farmer, center, overlapCount }, index) => {
                    const hasAgroPlot =
                      projectType === "agroforestry" &&
                      !!farmer?.polygon?.coordinates?.length;
                    const boundaryEl = (
                      <FarmerGeoBoundary
                        farmer={farmer}
                        projectColor={projectColor}
                        onSelectFarmer={setSelectedFarmer}
                        plotMode={
                          projectType === "agroforestry" ? "agroVillage" : undefined
                        }
                      />
                    );
                    const markerEl = (
                      <CircleMarker
                        center={center}
                        radius={hasAgroPlot ? 9 : 8}
                        pathOptions={{
                          color: "#ffffff",
                          fillColor: hasAgroPlot ? "#1e88e5" : mapMarkerColor,
                          fillOpacity: 0.92,
                          weight: 3,
                        }}
                        eventHandlers={{
                          click: () => setSelectedFarmer(farmer),
                          mousedown: () => setSelectedFarmer(farmer),
                          touchstart: () => setSelectedFarmer(farmer),
                        }}
                      >
                        {projectType === "biochar" && (
                          <Tooltip direction="top" offset={[0, -6]} opacity={0.95}>
                            <span className="text-[10px] font-medium">
                              {getBiocharMarkerLabel(farmer)}
                            </span>
                          </Tooltip>
                        )}
                        {overlapCount > 1 && (
                          <Tooltip
                            direction="top"
                            offset={[0, -8]}
                            opacity={1}
                            permanent
                            sticky={false}
                          >
                            <span className="text-[10px] font-semibold">{overlapCount}</span>
                          </Tooltip>
                        )}
                        {renderFarmerRecordPopup(farmer)}
                      </CircleMarker>
                    );
                    return (
                      <React.Fragment key={farmer.id || index}>
                        {boundaryEl}
                        {markerEl}
                      </React.Fragment>
                    );
                  })}
            </>
          ) : null}
        </MapContainer>

        {/* Initial overview preloader for map pages. */}
        {overviewMapLoading && (
          <div className="absolute inset-0 z-[1200] flex items-center justify-center pointer-events-none">
            <div className="rounded-2xl border border-[#355848] bg-[#0c1814]/92 px-5 py-4 shadow-xl backdrop-blur-sm">
              <div className="flex items-center gap-3 text-sm text-[#d9f4e3]">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="font-medium">{overviewLoadingLabel}</span>
              </div>
              <p className="mt-1 text-[11px] text-[#9ecfb8]">
                Map layers will appear as soon as districts are ready.
              </p>
            </div>
          </div>
        )}

        {/* Search & Filters Panel */}
        <div className="absolute top-4 left-4 z-10 w-80">
          <Card
            className={`${mapOverlayCardClass} rounded-2xl p-4 shadow-xl`}
            style={mapOverlayPanelStyle}
          >
            <div className="relative mb-4">
              <Search
                className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 ${
                  isBiochar
                    ? biocharDarkMuted
                    : isBiodigester
                      ? biodigesterDarkMuted
                      : isBiocharArtisanalMap
                        ? "dark:text-[#C4B5A8]"
                        : "dark:text-slate-300"
                }`}
              />
              <Input
                placeholder={
                  isBiocharArtisanalMap || isBiodigester
                    ? "Search mandal, village, farmer…"
                    : "Search district, block, village..."
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`pl-10 rounded-xl bg-white/80 ${
                  isVarriMap && !isBiochar
                    ? "border-[#a8e0d0] text-[#123220] placeholder:text-slate-500 dark:bg-[#0c1b15] dark:border-[rgba(53,243,142,0.22)] dark:text-[#E9FFF3] dark:placeholder:text-[#9FC0AF]"
                    : isAgroforestryMap && !isBiochar
                      ? "border-[#b8d4c4] text-[#123220] placeholder:text-slate-500 dark:bg-[#223A18] dark:border-[rgba(160,219,123,0.22)] dark:text-[#F2FAEB] dark:placeholder:text-[#C5EAAC]"
                      : isMangrovesMap && !isBiochar
                        ? "border-[#b8d9e4] text-[#0c4a6e] placeholder:text-slate-500 dark:bg-[#0a1a20] dark:border-[#1E3A45] dark:text-[#99f6e4] dark:placeholder:text-[#5b7a82]"
                      : isBiodigester
                        ? `border-[#99f6e4] text-[#042f2e] placeholder:text-slate-500 bg-white/80 ${biodigesterDarkInput}`
                      : isBiocharArtisanalMap
                        ? "border-[#D4C4B8] text-[#2C1810] placeholder:text-slate-500 dark:bg-[#1C1410] dark:border-[rgba(212,196,184,0.28)] dark:text-[#F5E6D3] dark:placeholder:text-[#C4B5A8]"
                      : isBiochar
                        ? biocharDarkInput
                          : "dark:bg-[#10251c] dark:border-[#355848] dark:text-[#e6fff2] dark:placeholder:text-slate-400"
                }`}
                data-testid="map-search-input"
              />
              {searching && (
                <Loader2
                  className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 ${
                    isBiochar
                      ? biocharDarkMuted
                      : isBiodigester
                        ? biodigesterDarkMuted
                        : "dark:text-slate-300"
                  } animate-spin`}
                />
              )}
              {searchResults.length > 0 && (
                <Card
                  className={`absolute top-full left-0 right-0 mt-2 rounded-xl overflow-hidden shadow-lg z-[100] bg-white ${
                    isBiochar
                      ? "dark:bg-[#1a0f09] dark:border-[#5a2b18]"
                      : isBiodigester
                        ? "dark:bg-[#06332f] dark:border-[#134E4A]"
                        : isBiocharArtisanalMap
                          ? "dark:bg-[#1C1410] dark:border-[rgba(212,196,184,0.22)]"
                        : isVarriMap
                          ? "dark:bg-[#0c1b15] dark:border-[rgba(53,243,142,0.22)]"
                          : isAgroforestryMap
                            ? "dark:bg-[#223A18] dark:border-[rgba(160,219,123,0.22)]"
                            : isMangrovesMap
                              ? "dark:bg-[#0a1a20] dark:border-[#1E3A45]"
                            : "dark:bg-[#0f221a] dark:border-[#355848]"
                  }`}
                >
                  <ScrollArea className="max-h-60">
              {searchResults.map((result, index) => (
                      <button
                        key={index}
                        onClick={() => handleSearchResultClick(result)}
                        className={`w-full px-4 py-3 text-left hover:bg-[#E1F2E6] flex items-center gap-3 border-b last:border-0 ${
                          isBiochar
                            ? "dark:hover:bg-[#2a150d] dark:border-[#4a2415]"
                            : isBiodigester
                              ? "dark:hover:bg-[#0a4a44] dark:border-[#134E4A]"
                              : isBiocharArtisanalMap
                                ? "dark:hover:bg-[#2a1810] dark:border-[rgba(212,196,184,0.15)]"
                              : isVarriMap
                                ? "dark:hover:bg-[#142920] dark:border-[rgba(53,243,142,0.15)]"
                                : isAgroforestryMap
                                  ? "dark:hover:bg-[#30551F] dark:border-[rgba(160,219,123,0.15)]"
                                  : isMangrovesMap
                                    ? "dark:hover:bg-[#123540] dark:border-[#1E3A45]"
                                  : "dark:hover:bg-[#183428] dark:border-[#2d4b3d]"
                        }`}
                      >
                        <MapPin className="w-4 h-4" style={{ color: mapProgramUiAccent }} />
                        <div>
                          <p className="font-medium text-[#123220] dark:text-[#e8fff2]">{result.name}</p>
                      <p
                        className={`text-xs text-slate-500 capitalize ${
                          isBiochar
                            ? biocharDarkMuted
                            : isBiodigester
                              ? biodigesterDarkMuted
                              : "dark:text-slate-300"
                        }`}
                      >
                        {result.type}
                      </p>
                        </div>
                      </button>
                    ))}
                  </ScrollArea>
                </Card>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Filter
                  className={`w-4 h-4 text-slate-500 ${
                    isBiochar
                      ? biocharDarkMuted
                      : isBiodigester
                        ? biodigesterDarkMuted
                        : isBiocharArtisanalMap
                          ? "dark:text-[#C4B5A8]"
                          : "dark:text-slate-300"
                  }`}
                />
                <span className="text-sm font-medium text-[#123220] dark:text-[#e8fff2]">Project Type</span>
              </div>

              <Select
                value={projectType}
                onValueChange={(v) =>
                  navigate(
                    v === "biocharArtisanal"
                      ? "/map/biochar-artisanal"
                      : `/map/${v}`,
                    { state: preservedMapviewLocationState() },
                  )
                }
              >
                <SelectTrigger
                  className={`rounded-xl ${
                    isVarriMap && !isBiochar && !isBiocharArtisanalMap
                      ? "border-[#a8e0d0] text-[#123220] dark:bg-[#0c1b15] dark:border-[rgba(53,243,142,0.22)] dark:text-[#E9FFF3]"
                      : isAgroforestryMap && !isBiochar && !isBiocharArtisanalMap
                        ? "border-[#b8d4c4] text-[#123220] dark:bg-[#223A18] dark:border-[rgba(160,219,123,0.22)] dark:text-[#F2FAEB]"
                        : isMangrovesMap && !isBiochar && !isBiocharArtisanalMap
                          ? "border-[#b8d9e4] text-[#0c4a6e] dark:bg-[#0a1a20] dark:border-[#1E3A45] dark:text-[#99f6e4]"
                        : isBiodigester
                          ? `border-[#99f6e4] text-[#042f2e] bg-white/80 ${biodigesterDarkInput}`
                        : isBiocharArtisanalMap
                          ? "border-[#D4C4B8] text-[#2C1810] dark:bg-[#1C1410] dark:border-[rgba(212,196,184,0.28)] dark:text-[#F5E6D3]"
                        : isBiochar
                          ? biocharDarkInput
                            : "dark:bg-[#10251c] dark:border-[#355848] dark:text-[#e6fff2]"
                  }`}
                  data-testid="project-type-filter"
                >
                  <SelectValue placeholder="Select Project" />
                </SelectTrigger>
                <SelectContent
                  className={
                    isBiochar
                      ? "dark:bg-[#1a0f09] dark:border-[#5a2b18] dark:text-[#fdf0dc]"
                      : isBiodigester
                        ? "dark:bg-[#06332f] dark:border-[#134E4A] dark:text-[#CCFBF1]"
                      : isBiocharArtisanalMap
                        ? "dark:bg-[#1C1410] dark:border-[rgba(212,196,184,0.22)] dark:text-[#F5E6D3]"
                        : isVarriMap
                          ? "dark:bg-[#0c1b15] dark:border-[rgba(53,243,142,0.22)] dark:text-[#E9FFF3]"
                          : isAgroforestryMap
                            ? "dark:bg-[#223A18] dark:border-[rgba(160,219,123,0.22)] dark:text-[#F2FAEB]"
                            : isMangrovesMap
                              ? "dark:bg-[#0a1a20] dark:border-[#1E3A45] dark:text-[#99f6e4]"
                            : "dark:bg-[#10251c] dark:border-[#355848] dark:text-[#e6fff2]"
                  }
                >
                  <SelectItem value="varri">
                    <div className="flex items-center gap-2">
                      <Wheat
                        className="w-4 h-4"
                        style={{
                          color: resolvedTheme === "dark" ? VARRI_MAP_DARK_ACCENT : PROJECT_TYPES.varri.color,
                        }}
                      />
                      Varri (Rice) - Telangana
                    </div>
                  </SelectItem>
                  <SelectItem value="agroforestry">
                    <div className="flex items-center gap-2">
                      <Trees
                        className="w-4 h-4"
                        style={{
                          color: resolvedTheme === "dark" ? AGRO_MAP_DARK_ACCENT : "#1A4D2E",
                        }}
                      />
                      Agroforestry - Karnataka
                    </div>
                  </SelectItem>
                  <SelectItem value="biochar">
                    <div className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-amber-800" />
                      Biochar - Telangana &amp; AP
                    </div>
                  </SelectItem>
                <SelectItem value="biodigester">
                  <div className="flex items-center gap-2">
                    <Droplets className="w-4 h-4 text-teal-600" />
                    Biodigester — Rajasthan installations
                  </div>
                </SelectItem>
                <SelectItem value="mangroves">
                  <div className="flex items-center gap-2">
                    <Waves
                      className="w-4 h-4"
                      style={{
                        color: resolvedTheme === "dark" ? MANGROVE_MAP_DARK_ACCENT : PROJECT_TYPES.mangroves.color,
                      }}
                    />
                    Mangroves - Odisha
                  </div>
                </SelectItem>
                <SelectItem value="biocharArtisanal">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className="w-4 h-4"
                      style={{
                        color:
                          resolvedTheme === "dark"
                            ? ARTISANAL_MAP_DARK_ACCENT
                            : PROJECT_TYPES.biocharArtisanal.color,
                      }}
                    />
                    Biochar · Artisanal — Telangana
                  </div>
                </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </Card>
        </div>

        {/* Reset View Button */}
        {(drillLevel > 0 ||
          (projectType === "varri" &&
            varriViewMode === "admin" &&
            drillLevel === 0) ||
          (projectType === "mangroves" && drillLevel === 0) ||
          (projectType === "biocharArtisanal" && drillLevel === 0)) && (
          <div className="absolute top-4 right-4 z-10">
            <Button
              onClick={handleResetView}
              className={`bg-white hover:bg-[#E1F2E6] rounded-xl shadow-lg dark:border ${
                isBiochar
                  ? "text-[#1A4D2E] dark:bg-[#1a0f09] dark:hover:bg-[#2a150d] dark:text-[#f5dcc0] dark:border-[#5a2b18]"
                  : isBiodigester
                    ? "text-[#9A3412] dark:bg-[#1C1410] dark:hover:bg-[#2a1810] dark:text-[#FDBA74] dark:border-[rgba(212,196,184,0.35)]"
                  : isBiodigester
                    ? "text-[#0D9488] dark:bg-[#06332f] dark:hover:bg-[#0a4a44] dark:text-[#CCFBF1] dark:border-[#134E4A]"
                    : isVarriMap
                      ? "text-[#059669] bg-white hover:bg-[#d1fae5] dark:bg-[#0c1b15] dark:hover:bg-[#142920] dark:text-[#35F38E] dark:border-[#274438]"
                    : isAgroforestryMap
                      ? "text-[#1A4D2E] dark:bg-[#223A18] dark:hover:bg-[#30551F] dark:text-[#7FC952] dark:border-[rgba(160,219,123,0.22)]"
                      : isMangrovesMap
                        ? "text-[#0E7490] dark:bg-[#0a1a20] dark:hover:bg-[#123540] dark:text-[#5EEAD4] dark:border-[#1E3A45]"
                      : isBiocharArtisanalMap
                        ? "text-[#9A3412] dark:bg-[#1C1410] dark:hover:bg-[#2a1810] dark:text-[#FDBA74] dark:border-[rgba(212,196,184,0.35)]"
                      : "text-[#1A4D2E] dark:bg-[#0f241b] dark:hover:bg-[#173227] dark:text-[#9ce9c1] dark:border-[#2f4f3f]"
              }`}
              data-testid="reset-view-btn"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to{" "}
              {projectType === "varri"
                ? "district overview (all radii)"
                : projectType === "mangroves"
                  ? "state overview (all districts)"
                : projectType === "biocharArtisanal"
                  ? "mandal overview (all radii)"
                : projectType === "biodigester" &&
                    drillLevel > 0 &&
                    crumbNorm(biocharState) === crumbNorm("Rajasthan")
                  ? "Rajasthan"
                  : projectType === "biodigester" && drillLevel > 0
                    ? "India"
                  : stateName}
            </Button>
          </div>
        )}

        {/* Legend */}
        {!hideIndiaLevelOverlayCards && (
        <div className="absolute bottom-4 right-4 z-10">
          <Card
            className={`${mapOverlayCardClass} rounded-2xl p-4 shadow-xl`}
            style={mapOverlayPanelStyle}
          >
            <div className="flex items-center gap-2 mb-2">
              {projectType === "varri" ? (
                <Wheat className="w-5 h-5" style={{ color: mapProgramUiAccent }} />
              ) : projectType === "biochar" ? (
                <Flame className="w-5 h-5 text-amber-800" />
              ) : projectType === "biodigester" ? (
                <Droplets className="w-5 h-5" style={{ color: mapProgramUiAccent }} />
              ) : projectType === "mangroves" ? (
                <Waves className="w-5 h-5" style={{ color: mapProgramUiAccent }} />
              ) : projectType === "biocharArtisanal" ? (
                <Sparkles className="w-5 h-5" style={{ color: mapProgramUiAccent }} />
              ) : (
                <Trees className="w-5 h-5" style={{ color: mapProgramUiAccent }} />
              )}
              <span className="text-sm font-semibold text-[#123220] dark:text-[#e8fff2]">
                {projectConfig?.fullName || "Project"}
              </span>
            </div>
            <p
              className={`text-xs text-slate-500 ${
                isBiochar
                  ? biocharDarkMuted
                  : isBiocharArtisanalMap
                    ? "dark:text-[#C4B5A8]"
                  : isBiodigester
                    ? biodigesterDarkMuted
                    : "dark:text-slate-300"
              }`}
            >
              {projectType === "biodigester" && drillLevel >= 1 && selectedDistrict && biocharState
                ? `${selectedDistrict} · ${biocharState}`
                : projectType === "biodigester" && drillLevel >= 1 && biocharState
                  ? `State ${biocharState}`
                  : projectType === "biochar" && drillLevel >= 1 && biocharState
                    ? selectedDistrict
                      ? `${selectedDistrict} · ${biocharState}`
                      : biocharState
                  : projectType === "varri" &&
                      drillLevel === 0 &&
                      l0OverviewScope === "state"
                    ? `State ${VARRI_REGION_STATE}`
                    : projectType === "agroforestry" &&
                        drillLevel === 0 &&
                        l0OverviewScope === "state"
                      ? `State ${AGROFORESTRY_REGION_STATE}`
                      : projectType === "mangroves" && drillLevel === 0
                        ? `State ${MANGROVES_REGION_STATE}`
                      : projectType === "biocharArtisanal" && drillLevel === 0
                        ? `State ${ARTISANAL_REGION_STATE}`
                      : stateName}
            </p>
            {((projectType === "varri" &&
              !showVarriDensityLayer &&
              drillLevel === 0) ||
              (projectType === "agroforestry" && drillLevel === 0) ||
              (projectType === "mangroves" && drillLevel === 0) ||
              (projectType === "biocharArtisanal" && drillLevel === 0) ||
              (projectType === "biodigester" && drillLevel <= 1) ||
              (projectType === "biochar" && drillLevel === 0)) && (
                <div
                  className={`mt-3 pt-2 border-t border-slate-200/80 space-y-2 ${
                    projectType === "agroforestry"
                      ? "dark:border-[rgba(160,219,123,0.22)]"
                      : projectType === "varri"
                        ? "dark:border-[rgba(53,243,142,0.18)]"
                        : projectType === "mangroves"
                          ? "dark:border-[#1E3A45]"
                        : projectType === "biocharArtisanal"
                          ? "dark:border-[rgba(212,196,184,0.25)]"
                          : projectType === "biodigester"
                            ? "dark:border-[#134E4A]"
                            : projectType === "biochar"
                              ? "dark:border-[#4a2415]"
                              : "dark:border-[#2f4f3f]"
                  }`}
                >
                  <p
                    className={`text-[10px] uppercase tracking-wide ${
                      isBiochar
                        ? biocharDarkMuted
                        : isBiocharArtisanalMap
                          ? "text-slate-500 dark:text-[#C4B5A8]"
                        : isBiodigester
                          ? `text-slate-500 ${biodigesterDarkMuted}`
                          : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {projectType === "biochar"
                      ? "State coverage"
                      : projectType === "varri" && l0OverviewScope === "state"
                        ? "District buffers & farmers"
                        : projectType === "mangroves"
                          ? "District buffers & sites"
                        : projectType === "biocharArtisanal"
                          ? drillLevel === 0
                            ? "Program metrics"
                            : "Mandal rings & hubs"
                        : projectType === "biodigester"
                          ? drillLevel === 1
                            ? "Program metrics"
                            : "District rings & hubs"
                          : "District coverage"}
                  </p>
                  {projectType === "varri" && l0OverviewScope === "state" ? (
                    <>
                      <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                        <span
                          className="shrink-0 h-3 w-3 rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: "#c62828" }}
                        />
                        <span>Center hub</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                        <span className="flex h-3 w-8 overflow-hidden rounded-full border border-slate-300/60 dark:border-slate-500">
                          <span className="flex-1 bg-[#aed581]/90" title="Inner" />
                          <span className="flex-1 bg-[#689f38]/85" title="Mid" />
                          <span className="flex-1 bg-[#1e88e5]/75" title="Outer" />
                        </span>
                        <span>Per district: inner / mid / outer (size ∝ records)</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                        <span
                          className="shrink-0 h-4 w-4 rounded-full border border-white/80 shadow-sm"
                          style={{ backgroundColor: VARRI_VILLAGE_DOT_FILL }}
                        />
                        <span>Green dot: one per submission row</span>
                      </div>
                    </>
                  ) : projectType === "biocharArtisanal" && drillLevel === 0 ? (
                    <div className="space-y-1.5">
                      {getArtisanalIndiaL0TooltipLines().map((row) => (
                        <div
                          key={row.label}
                          className="flex justify-between gap-3 text-[10px] leading-snug"
                        >
                          <span className="text-slate-600 dark:text-[#C4B5A8] shrink min-w-0 pr-1">
                            {row.label}
                          </span>
                          <span
                            className="font-semibold tabular-nums text-right text-[#2C1810] dark:text-[#F5E6D3] shrink-0"
                            style={{ color: mapProgramUiAccent }}
                          >
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : projectType === "mangroves" && drillLevel === 0 ? (
                    <>
                      <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                        <span
                          className="shrink-0 h-3 w-3 rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: MANGROVE_STATE_DISTRICT_RINGS.hubFill }}
                        />
                        <span>Center hub</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                        <span className="flex h-3 w-8 overflow-hidden rounded-full border border-slate-300/60 dark:border-slate-500">
                          <span
                            className="flex-1 opacity-90"
                            style={{ backgroundColor: MANGROVE_STATE_DISTRICT_RINGS.inner.fill }}
                            title="Inner"
                          />
                          <span
                            className="flex-1 opacity-88"
                            style={{ backgroundColor: MANGROVE_STATE_DISTRICT_RINGS.mid.fill }}
                            title="Mid"
                          />
                          <span
                            className="flex-1 opacity-85"
                            style={{ backgroundColor: MANGROVE_STATE_DISTRICT_RINGS.outer.fill }}
                            title="Outer"
                          />
                        </span>
                        <span>Per district: inner / mid / outer (size ∝ records)</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                        <span
                          className="shrink-0 h-4 w-4 rounded-full border border-white/80 shadow-sm"
                          style={{ backgroundColor: MANGROVE_L0_DOT_FILL }}
                        />
                        <span>Amber dot: one per mapped site row</span>
                      </div>
                    </>
                  ) : projectType === "biodigester" && drillLevel === 1 ? (
                    <div className="space-y-1.5">
                      {getBiodigesterRajasthanMapPanelKpiLines().map((row) => (
                        <div
                          key={row.label}
                          className="flex justify-between gap-3 text-[10px] leading-snug"
                        >
                          <span className="text-slate-600 dark:text-[#7CBEB4] shrink min-w-0 pr-1">
                            {row.label}
                          </span>
                          <span
                            className="font-semibold tabular-nums text-right text-[#042f2e] dark:text-[#CCFBF1] shrink-0"
                            style={{ color: mapProgramUiAccent }}
                          >
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                        <span
                          className="shrink-0 h-3 w-3 rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: "#c62828" }}
                        />
                        <span>Center hub</span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-600 dark:text-slate-300">
                        <span className="flex h-3 w-8 overflow-hidden rounded-full border border-slate-300/60 dark:border-slate-500">
                          <span className="flex-1 bg-[#aed581]/90" title="Inner" />
                          <span className="flex-1 bg-[#689f38]/85" title="Mid" />
                          <span className="flex-1 bg-[#1e88e5]/75" title="Outer" />
                        </span>
                        <span>
                          {projectType === "biochar"
                            ? "Per state: inner / mid / outer (size ∝ net weight T)"
                            : (projectType === "varri" || projectType === "agroforestry") &&
                                l0OverviewScope === "state"
                              ? "Per district: inner / mid / outer (size ∝ records)"
                              : "Inner / mid / outer radius (size ∝ records)"}
                        </span>
                      </div>
                    </>
                  )}
                  {projectType === "agroforestry" &&
                    l0OverviewScope === "state" &&
                    drillLevel === 0 && (
                    <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                      Click a district <span className="font-medium">ring or hub</span> to drill in; plantation dots
                      appear after you open a district.
                    </p>
                  )}
                  {projectType === "biochar" && drillLevel === 0 && (
                    <p className={`text-[10px] leading-snug ${isBiochar ? biocharDarkText : "text-slate-600 dark:text-slate-300"}`}>
                      Click a state <span className="font-medium">ring or hub</span> to open districts; orange dots
                      show on the next view.
                    </p>
                  )}
                </div>
              )}
            {showDeepDrillStateLayer && (
              <div
                className={`mt-3 pt-2 border-t border-slate-200/80 space-y-2 ${
                  isBiochar
                    ? "dark:border-[#4a2415]"
                    : isBiodigester
                      ? "dark:border-[rgba(212,196,184,0.25)]"
                      : "dark:border-[#2f4f3f]"
                }`}
              >
                <p
                  className={`text-[10px] uppercase tracking-wide ${
                    isBiochar
                      ? biocharDarkMuted
                      : isBiodigester
                        ? "text-slate-500 dark:text-[#C4B5A8]"
                        : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  State coverage
                </p>
                <div
                  className={`flex items-center gap-2 text-[10px] ${
                    isBiochar
                      ? biocharDarkText
                      : isBiodigester
                        ? "dark:text-[#F5E6D3]"
                        : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <span
                    className="shrink-0 h-3 w-3 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: isBiochar ? "#BA4F14" : mapProgramUiAccent }}
                  />
                  <span>Center hub (state centroid)</span>
                </div>
                <div
                  className={`flex items-center gap-2 text-[10px] ${
                    isBiochar
                      ? biocharDarkText
                      : isBiodigester
                        ? "dark:text-[#F5E6D3]"
                        : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <span
                    className="shrink-0 h-3 w-8 rounded-full border border-slate-300/60 dark:border-slate-500 opacity-90"
                    style={{
                      background: isBiochar
                        ? "linear-gradient(90deg, #C84C3A55, #238C7A55, #7D5DB355)"
                        : isBiodigester
                          ? "linear-gradient(90deg, rgba(180,83,9,0.5), rgba(146,64,14,0.45), rgba(113,63,18,0.4))"
                          : "linear-gradient(90deg, rgba(13,148,136,0.45), rgba(94,234,212,0.35))",
                    }}
                  />
                  <span>
                    Coverage circle (size ∝{" "}
                    {projectType === "biodigester" ? "submissions" : "procurement records"})
                  </span>
                </div>
                <p
                  className={`text-[10px] leading-snug ${
                    isBiochar
                      ? biocharDarkMuted
                      : isBiodigester
                        ? "text-slate-500 dark:text-[#C4B5A8]"
                        : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Tap a circle or hub to drill into districts in that state.
                </p>
              </div>
            )}
            {projectType === "agroforestry" && drillLevel >= fLevel && (
              <div className="mt-3 pt-2 border-t border-slate-200/80 dark:border-[rgba(160,219,123,0.22)] space-y-1">
                <p
                  className={`text-[10px] uppercase tracking-wide ${isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                >
                  Mapped land (village)
                </p>
              </div>
            )}
          </Card>
        </div>
        )}

        {/* Stats Panel */}
        {!hideIndiaLevelOverlayCards && (
        <div className="absolute bottom-4 left-4 z-10">
          <Card
            className={`${mapOverlayCardClass} rounded-2xl p-4 shadow-xl min-w-[200px]`}
            style={mapOverlayPanelStyle}
          >
            {projectType === "varri" && (
              drillLevel === 0 ? (
                <div className="mb-3 rounded-xl border border-[#cde8d8] bg-white/90 dark:border-[rgba(53,243,142,0.28)] dark:bg-[rgba(24,48,38,0.42)] overflow-hidden backdrop-blur-sm">
                  <div className="grid grid-cols-3 text-center">
                    {["Total Area (acres)", "Total Farmers", "Total Villages"].map((label) => (
                      <div
                        key={label}
                        className="px-1.5 py-2 text-[10px] sm:text-[11px] font-medium text-white border-r border-[#d9e9de] dark:border-[rgba(53,243,142,0.2)] last:border-r-0"
                        style={{ backgroundColor: PROJECT_TYPES.varri.color }}
                      >
                        {label}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 border-t border-[#d9e9de] dark:border-[rgba(53,243,142,0.22)] text-center bg-[#f0faf6] dark:bg-[rgba(18,36,28,0.4)]">
                    <div className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold text-[#2c3e50] dark:text-[#d9f4e3] border-r border-[#d9e9de] dark:border-[rgba(53,243,142,0.18)]">
                      {Number(VARRI_HEADLINE_TOTAL_AREA_ACRES).toLocaleString("en-IN")}
                    </div>
                    <div className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold text-[#2c3e50] dark:text-[#d9f4e3] border-r border-[#d9e9de] dark:border-[rgba(53,243,142,0.18)]">
                      {Number(VARRI_HEADLINE_TOTAL_FARMERS).toLocaleString()}
                    </div>
                    <div className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold text-[#2c3e50] dark:text-[#d9f4e3]">
                      {varriOverviewStats?.totalVillages != null
                        ? Number(varriOverviewStats.totalVillages).toLocaleString()
                        : "—"}
                    </div>
                  </div>
                  {varriViewMode === "admin" && varriL0DotsHydrating && (
                    <p className="px-3 py-2 text-left text-[10px] leading-snug text-slate-500 dark:text-slate-400 border-t border-[#d9e9de] dark:border-[rgba(53,243,142,0.2)]">
                      Loading farmer locations…
                    </p>
                  )}
                  <MapStatsPanelInsightsRow shortcut={mapInsightsShortcut} navigate={navigate} />
                </div>
              ) : (
                <div
                  className={`mb-3 rounded-xl px-3 py-3 text-center border ${isBiochar ? "border-[#5a2b18] bg-[#1a0f09]/90" : "border-[#cde8d8] bg-white/90 dark:border-[#2f4f3f] dark:bg-[#0c1814]/95"}`}
                >
                  <div
                    className="text-2xl sm:text-[1.65rem] font-bold tabular-nums tracking-tight"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {drillLevel >= fLevel
                      ? farmers.length.toLocaleString()
                      : varriTotalCount != null
                        ? varriTotalCount.toLocaleString()
                        : varriDistrictOverviewTotal != null
                          ? varriDistrictOverviewTotal.toLocaleString()
                          : "—"}
                  </div>
                  <div className={`text-[11px] uppercase tracking-wide mt-1 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}>
                    {drillLevel >= fLevel ? "Farmers (this view)" : "Total Farmers"}
                  </div>
                  <MapStatsPanelInsightsRow shortcut={mapInsightsShortcut} navigate={navigate} />
                </div>
              )
            )}
            {projectType === "agroforestry" &&
              (drillLevel === 0 ? (
                <div className="mb-3 rounded-xl border border-[#cde8d8] bg-white/90 dark:border-[rgba(160,219,123,0.22)] dark:bg-[#223A18]/95 overflow-hidden">
                  <div className="grid grid-cols-3 text-center">
                    {["Total Area (acres)", "Total Farmers", "Total Villages"].map(
                      (label) => (
                        <div
                          key={label}
                          className="px-1.5 py-2 text-[10px] sm:text-[11px] font-medium text-white bg-[#488B25] border-r border-[#C5EAAC] dark:bg-[#30551F] dark:border-[rgba(160,219,123,0.22)] last:border-r-0"
                        >
                          {label}
                        </div>
                      ),
                    )}
                  </div>
                  <div className="grid grid-cols-3 border-t border-[#C5EAAC] dark:border-[rgba(160,219,123,0.22)] text-center bg-[#F2FAEB] dark:bg-[#1a2e24]">
                    <div className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#2c3e50] border-r border-[#C5EAAC] dark:border-[rgba(160,219,123,0.22)] dark:text-[#E1F4D3]">
                      {agroL0OverviewAcres != null
                        ? Number(agroL0OverviewAcres).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : "—"}
                    </div>
                    <div
                      className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#2c3e50] border-r border-[#C5EAAC] dark:border-[rgba(160,219,123,0.22)] dark:text-[#E1F4D3]"
                      style={{ color: mapProgramUiAccent }}
                    >
                      {agroL0TotalFarmersDisplay != null
                        ? agroL0TotalFarmersDisplay.toLocaleString()
                        : "—"}
                    </div>
                    <div className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#2c3e50] dark:text-[#E1F4D3]">
                      {agroL0OverviewVillages != null
                        ? Number(agroL0OverviewVillages).toLocaleString()
                        : "—"}
                    </div>
                  </div>
                  <MapStatsPanelInsightsRow shortcut={mapInsightsShortcut} navigate={navigate} />
                </div>
              ) : (
                <div
                  className={`mb-3 rounded-xl px-3 py-3 text-center border ${
                    isBiochar
                      ? "border-[#5a2b18] bg-[#1a0f09]/90"
                      : "border-[#cde8d8] bg-white/90 dark:border-[rgba(160,219,123,0.22)] dark:bg-[#223A18]/95"
                  }`}
                >
                  <div
                    className="text-2xl sm:text-[1.65rem] font-bold tabular-nums tracking-tight"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {agroDrilledFarmersDisplay != null
                      ? agroDrilledFarmersDisplay.toLocaleString()
                      : "—"}
                  </div>
                  <div
                    className={`text-[11px] uppercase tracking-wide mt-1 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                  >
                    {drillLevel >= fLevel ? "Farmers (this view)" : "Total farmers"}
                  </div>
                  {agroL0DotsHydrating &&
                    ((drillLevel === 0 && l0OverviewScope === "state") || drillLevel === 1) && (
                    <p className="mt-2 text-left text-[10px] leading-snug text-slate-500 dark:text-slate-400 px-1">
                      Loading plantation dots…
                    </p>
                  )}
                  <MapStatsPanelInsightsRow shortcut={mapInsightsShortcut} navigate={navigate} />
                </div>
              ))}
            {projectType === "mangroves" && drillLevel === 0 && (
              <div className="mb-3 rounded-xl border border-[#99f6e4] bg-white/90 dark:border-[#1E3A45] dark:bg-[#0a1a20]/95 overflow-hidden">
                <div className="grid grid-cols-2 sm:grid-cols-3 text-center">
                  {getMangroveMapStatsPanelCells().map((cell) => (
                    <div
                      key={cell.label}
                      className="border-b border-r border-[#b8d9e4] dark:border-[#1E3A45] last:border-r-0 sm:[&:nth-child(3n)]:border-r-0"
                    >
                      <div
                        className="px-1.5 py-2 text-[9px] sm:text-[10px] font-medium text-white leading-tight"
                        style={{ backgroundColor: PROJECT_TYPES.mangroves.color }}
                      >
                        {cell.label}
                      </div>
                      <div
                        className="px-1.5 py-2 text-[10px] sm:text-[11px] font-semibold tabular-nums text-[#0c4a6e] dark:text-[#99f6e4] bg-[#E8F4F8] dark:bg-[#071318] leading-snug"
                        style={{ color: mapProgramUiAccent }}
                      >
                        {cell.value}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="px-2 py-1.5 text-[9px] sm:text-[10px] text-center text-[#0c4a6e]/90 dark:text-[#8FB8C4] border-t border-[#b8d9e4] dark:border-[#1E3A45] bg-[#E8F4F8]/80 dark:bg-[#071318]/90">
                  {getMangroveMapStatsFooterNote()}
                </p>
                <MapStatsPanelInsightsRow shortcut={mapInsightsShortcut} navigate={navigate} />
              </div>
            )}
            {projectType === "biochar" &&
              (drillLevel === 0 || (drillLevel === 1 && !selectedDistrict)) && (
              <div className="mb-3 rounded-xl border border-[#5a2b18] bg-[#1a0f09]/90 dark:border-[#5a2b18] dark:bg-[#1a0f09]/95 overflow-hidden">
                <div className="grid grid-cols-3 text-center">
                  {["Total Tons", "Total Farmers", "Total Clusters"].map((label) => (
                    <div
                      key={label}
                      className="px-1.5 py-2 text-[10px] sm:text-[11px] font-medium text-white bg-[#BA4F14] border-r border-[#4a2415] dark:bg-[#9A3F10] dark:border-[#5a2b18] last:border-r-0"
                    >
                      {label}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 border-t border-[#4a2415] dark:border-[#5a2b18] text-center bg-[#2a1208] dark:bg-[#1b0d08]">
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#f39e44] border-r border-[#4a2415] dark:border-[#5a2b18] dark:text-[#f6b36e]"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {drillLevel === 0
                      ? biocharL0StakeholderSidebarTons
                        ? BIOCHAR_MAP_STAKEHOLDER_TOTAL_TONS.toLocaleString()
                        : biocharL0Kpis?.totalTons != null
                          ? Number(biocharL0Kpis.totalTons).toLocaleString()
                          : biocharTotalCount != null
                            ? biocharTotalCount.toLocaleString()
                            : deepDrillL0MarkersTotal != null
                              ? deepDrillL0MarkersTotal.toLocaleString()
                              : "—"
                      : biocharL1SidebarMetrics != null
                        ? Number(biocharL1SidebarMetrics.tons).toLocaleString()
                        : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#f39e44] border-r border-[#4a2415] dark:border-[#5a2b18] dark:text-[#f6b36e]"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {drillLevel === 0
                      ? biocharL0Kpis?.totalFarmers != null
                        ? Number(biocharL0Kpis.totalFarmers).toLocaleString()
                        : "—"
                      : biocharL1SidebarMetrics != null && biocharL1SidebarMetrics.rows > 0
                        ? biocharL1SidebarMetrics.rows.toLocaleString()
                        : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#f39e44] dark:text-[#f6b36e]"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {drillLevel === 0
                      ? biocharL0Kpis?.totalClusters != null
                        ? Number(biocharL0Kpis.totalClusters).toLocaleString()
                        : "—"
                      : biocharL1SidebarMetrics != null && biocharL1SidebarMetrics.clusters > 0
                        ? biocharL1SidebarMetrics.clusters.toLocaleString()
                        : "—"}
                  </div>
                </div>
                {drillLevel === 0 &&
                  !loading &&
                  markers.length === 0 &&
                  (biocharTotalCount === 0 || biocharTotalCount === null) && (
                    <p
                      className={`mt-3 text-left text-[10px] leading-snug border-t border-[#4a2415] pt-2 ${biocharDarkMuted}`}
                    >
                      No biomass rows loaded. For local dev, add{" "}
                      <span className="font-mono text-[9px] opacity-90">BIOCHAR_API_TOKEN</span> to{" "}
                      <span className="font-mono text-[9px] opacity-90">frontend/.env.local</span> (dev proxy)
                      or set <span className="font-mono text-[9px] opacity-90">REACT_APP_BIOCHAR_TOKEN</span>{" "}
                      and <span className="font-mono text-[9px] opacity-90">REACT_APP_BIOCHAR_USE_PROXY=false</span>.
                      Restart <span className="font-mono text-[9px] opacity-90">npm start</span>. Check the console
                      for <span className="font-mono text-[9px] opacity-90">[Biochar]</span> /{" "}
                      <span className="font-mono text-[9px] opacity-90">[setupProxy]</span>.
                    </p>
                  )}
                <MapStatsPanelInsightsRow shortcut={mapInsightsShortcut} navigate={navigate} />
              </div>
            )}
            {projectType === "biodigester" && drillLevel === 0 && (
              <div className="mb-3 rounded-xl border border-[#99f6e4] bg-white/90 dark:border-[#134E4A] dark:bg-[#0B4741]/95 overflow-hidden">
                <div className="grid grid-cols-2 sm:grid-cols-4 text-center">
                  {[
                    "Farmer submissions",
                    "Total units",
                    "Total farmers",
                    "Total villages",
                  ].map((label) => (
                    <div
                      key={label}
                      className="px-1.5 py-2 text-[10px] sm:text-[11px] font-medium text-white bg-[#0D9488] border-r border-[#CCFBF1] dark:bg-[#0F766E] dark:border-[#134E4A] last:border-r-0"
                    >
                      {label}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 border-t border-[#99f6e4] dark:border-[#134E4A] text-center bg-[#ecfdf5] dark:bg-[#042f2e]">
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#115E59] border-r border-[#99f6e4] dark:border-[#134E4A] dark:text-[#CCFBF1]"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {biodigesterL0Kpis?.farmerSubmissions != null
                      ? Number(biodigesterL0Kpis.farmerSubmissions).toLocaleString()
                      : biodigesterTotalCount != null
                        ? biodigesterTotalCount.toLocaleString()
                        : deepDrillL0MarkersTotal != null
                          ? deepDrillL0MarkersTotal.toLocaleString()
                          : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#115E59] border-r border-[#99f6e4] dark:border-[#134E4A] dark:text-[#CCFBF1]"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {biodigesterL0Kpis?.totalUnits != null
                      ? Number(biodigesterL0Kpis.totalUnits).toLocaleString()
                      : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#115E59] border-r border-[#99f6e4] dark:border-[#134E4A] dark:text-[#CCFBF1]"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {biodigesterL0Kpis?.totalFarmers != null
                      ? Number(biodigesterL0Kpis.totalFarmers).toLocaleString()
                      : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#115E59] dark:text-[#CCFBF1]"
                    style={{ color: mapProgramUiAccent }}
                  >
                    {biodigesterL0Kpis?.totalVillages != null
                      ? Number(biodigesterL0Kpis.totalVillages).toLocaleString()
                      : "—"}
                  </div>
                </div>
                <div className="grid grid-cols-2 border-t border-[#99f6e4] dark:border-[#134E4A] text-center bg-[#d1fae5]/40 dark:bg-[#063d38]">
                  <div
                    className="px-1.5 py-1.5 text-[10px] sm:text-[11px] font-medium tabular-nums text-[#115E59] border-r border-[#99f6e4] dark:border-[#134E4A] dark:text-[#99f6e4]"
                    style={{ color: mapProgramUiAccent }}
                    title="Full table row count (Supabase)"
                  >
                    <span className="block opacity-80 normal-case tracking-normal">temp_upload</span>
                    {biodigesterL0Kpis?.tempUploadTableTotal != null
                      ? Number(biodigesterL0Kpis.tempUploadTableTotal).toLocaleString()
                      : "—"}
                  </div>
                  <div
                    className="px-1.5 py-1.5 text-[10px] sm:text-[11px] font-medium tabular-nums text-[#115E59] dark:text-[#CCFBF1]"
                    style={{ color: mapProgramUiAccent }}
                    title="Full table row count (Supabase)"
                  >
                    <span className="block opacity-80 normal-case tracking-normal">farmer_submissions</span>
                    {biodigesterL0Kpis?.farmerSubmissionsTableTotal != null
                      ? Number(biodigesterL0Kpis.farmerSubmissionsTableTotal).toLocaleString()
                      : "—"}
                  </div>
                </div>
                <MapStatsPanelInsightsRow shortcut={mapInsightsShortcut} navigate={navigate} />
              </div>
            )}
            {statsPanelTitle ? (
              <div className="mb-3">
                <h4 className="text-sm font-semibold text-[#123220] dark:text-[#e8fff2]">
                  {statsPanelTitle}
                </h4>
                {projectType === "biodigester" &&
                  drillLevel === 1 &&
                  !selectedDistrict &&
                  biodigesterOtherStatesForHeader.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {biodigesterOtherStatesForHeader.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => switchBiodigesterToState(s)}
                          className="rounded-lg border border-[#99f6e4] bg-white/85 px-2 py-0.5 text-[11px] font-medium text-[#042f2e] hover:bg-[#ecfdf5] dark:border-[#134E4A] dark:bg-[#06332f]/55 dark:text-[#CCFBF1] dark:hover:bg-[#0f2927]"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ) : null}
            <div className="space-y-2 text-sm">
              {!showVarriDensityLayer && (
                <>
                  {projectType === "varri" && drillLevel === 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-300">State:</span>
                        <span className="font-semibold" style={{ color: mapProgramUiAccent }}>
                          {VARRI_REGION_STATE}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f]">
                        <div
                          className={`text-[11px] uppercase tracking-wide mb-1 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Districts ({varriL0DistrictRows.length})
                        </div>
                        {l0OverviewScope === "state" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!varriL0ListFocusKey}
                            title={
                              varriL0ListFocusKey
                                ? "Show every district’s buffers and dots on the map"
                                : "All districts are already shown"
                            }
                            className="mb-2 w-full text-xs font-medium border-[#1A4D2E]/35 bg-white/70 text-[#123220] hover:bg-[#E1F2E6] disabled:opacity-45 dark:border-[rgba(53,243,142,0.35)] dark:bg-[rgba(20,40,32,0.45)] dark:text-[#d9f4e3] dark:hover:bg-[rgba(30,52,42,0.65)]"
                            onClick={() => {
                              setVarriL0ListFocusKey(null);
                              setMapCenter([VARRI_TELANGANA_OVERVIEW.lat, VARRI_TELANGANA_OVERVIEW.lng]);
                              setMapZoom(VARRI_TELANGANA_OVERVIEW.zoom);
                            }}
                          >
                            Show all
                          </Button>
                        )}
                        <ul className="space-y-1">
                          {varriL0DistrictRows.map((m) => {
                            const dname = m.district || m.name;
                            const rowKey = normalizeDistrictKey(dname || "");
                            const isListFocused =
                              l0OverviewScope === "state" &&
                              varriL0ListFocusKey &&
                              varriL0ListFocusKey === rowKey;
                            return (
                              <li
                                key={dname || String(m.center_lat)}
                                className={`flex items-stretch justify-between gap-2 rounded-lg text-xs border hover:bg-slate-50/90 dark:hover:bg-[#142820]/80 ${
                                  isListFocused
                                    ? "border-[#1A4D2E]/50 bg-[#1A4D2E]/10 dark:border-[#5eead4]/40 dark:bg-[#142820]"
                                    : "border-transparent hover:border-slate-200/80 dark:hover:border-[#355848]"
                                }`}
                              >
                                <button
                                  type="button"
                                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left text-slate-700 outline-none ring-offset-2 transition hover:text-[#123220] focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:text-slate-200 dark:hover:text-[#e8fff2] dark:ring-offset-[#0c1814]"
                                  onClick={() => focusMapOnVarriDistrict(m)}
                                  title={`Zoom map to ${dname}`}
                                >
                                  <ZoomIn
                                    className="h-3.5 w-3.5 shrink-0 opacity-70"
                                    aria-hidden
                                  />
                                  <span className="truncate font-medium">{dname}</span>
                                </button>
                                <button
                                  type="button"
                                  className="flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:hover:bg-[#1a2e24] dark:ring-offset-[#0c1814]"
                                  style={{ color: mapProgramUiAccent }}
                                  onClick={() => focusMapOnVarriDistrict(m)}
                                  title={`Zoom map to ${dname}`}
                                >
                                  {Number(m.total_projects || 0).toLocaleString()}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </>
                  )}
                  {projectType === "agroforestry" && drillLevel === 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-300">State:</span>
                        <span className="font-semibold" style={{ color: mapProgramUiAccent }}>
                          {AGROFORESTRY_REGION_STATE}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f]">
                        <div
                          className={`text-[11px] uppercase tracking-wide mb-1 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Districts ({markers.length})
                        </div>
                        {l0OverviewScope === "state" && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={!agroL0ListFocusKey}
                            title={
                              agroL0ListFocusKey
                                ? "Show every district’s buffers and dots on the map"
                                : "All districts are already shown"
                            }
                            className="mb-2 w-full text-xs font-medium border-[#1A4D2E]/35 bg-white/70 text-[#123220] hover:bg-[#E1F2E6] disabled:opacity-45 dark:border-[rgba(160,219,123,0.35)] dark:bg-[rgba(34,58,24,0.45)] dark:text-[#F2FAEB] dark:hover:bg-[rgba(48,85,31,0.55)]"
                            onClick={() => {
                              setAgroL0ListFocusKey(null);
                              const c = MAP_CENTERS.agroforestry;
                              setMapCenter([c.lat, c.lng]);
                              setMapZoom(c.zoom);
                            }}
                          >
                            Show all
                          </Button>
                        )}
                        <p
                          className={`text-[10px] leading-snug mb-2 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Click a district or{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          to zoom and isolate; click again or use Show all to see every district.
                        </p>
                        <ul className="space-y-1">
                          {markers.map((m) => {
                            const dname = m.district || m.name;
                            const rowKey = normalizeDistrictKey(dname || "");
                            const isAgroListFocused =
                              l0OverviewScope === "state" &&
                              agroL0ListFocusKey &&
                              agroL0ListFocusKey === rowKey;
                            return (
                              <li
                                key={dname || String(m.center_lat)}
                                className={`flex items-stretch justify-between gap-2 rounded-lg text-xs border hover:bg-slate-50/90 dark:hover:bg-[#142820]/80 ${
                                  isAgroListFocused
                                    ? "border-[#1A4D2E]/50 bg-[#1A4D2E]/10 dark:border-[#7FC952]/40 dark:bg-[#223A18]"
                                    : "border-transparent hover:border-slate-200/80 dark:hover:border-[#355848]"
                                }`}
                              >
                                <button
                                  type="button"
                                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left text-slate-700 outline-none ring-offset-2 transition hover:text-[#123220] focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:text-slate-200 dark:hover:text-[#e8fff2] dark:ring-offset-[#0c1814]"
                                  onClick={() => focusMapOnAgroDistrict(m)}
                                  title={`Zoom map to ${dname}`}
                                >
                                  <ZoomIn
                                    className="h-3.5 w-3.5 shrink-0 opacity-70"
                                    aria-hidden
                                  />
                                  <span className="truncate font-medium">{dname}</span>
                                </button>
                                <button
                                  type="button"
                                  className="flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:hover:bg-[#1a2e24] dark:ring-offset-[#0c1814]"
                                  style={{ color: mapProgramUiAccent }}
                                  onClick={() => focusMapOnAgroDistrict(m)}
                                  title={`Zoom map to ${dname}`}
                                >
                                  {Number(m.total_projects || 0).toLocaleString()}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </>
                  )}
                  {projectType === "mangroves" && drillLevel === 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-300">State:</span>
                        <span className="font-semibold" style={{ color: mapProgramUiAccent }}>
                          {MANGROVES_REGION_STATE}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#1E3A45]">
                        <div
                          className={`text-[11px] uppercase tracking-wide mb-1 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Districts ({markers.length})
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!mangroveL0ListFocusKey}
                          title={
                            mangroveL0ListFocusKey
                              ? "Show every district’s buffers and dots on the map"
                              : "All districts are already shown"
                          }
                          className="mb-2 w-full text-xs font-medium border-[#0E7490]/35 bg-white/70 text-[#0c4a6e] hover:bg-[#E8F4F8] disabled:opacity-45 dark:border-[#1E3A45] dark:bg-[rgba(10,26,32,0.55)] dark:text-[#99f6e4] dark:hover:bg-[#123540]"
                          onClick={goMangroveStateDistrictOverview}
                        >
                          Show all
                        </Button>
                        <p
                          className={`text-[10px] leading-snug mb-2 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Click a district or{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          to zoom and isolate; click the row again or Show all to see every district.
                        </p>
                        <ul className="space-y-1 max-h-[40vh] overflow-y-auto pr-0.5">
                          {markers.map((m) => {
                            const dname = m.district || m.name;
                            const rowKey = normalizeDistrictKey(dname || "");
                            const isMgListFocused =
                              mangroveL0ListFocusKey && mangroveL0ListFocusKey === rowKey;
                            return (
                              <li
                                key={dname || String(m.center_lat)}
                                className={`flex items-stretch justify-between gap-2 rounded-lg text-xs border hover:bg-slate-50/90 dark:hover:bg-[#123540]/80 ${
                                  isMgListFocused
                                    ? "border-[#0E7490]/50 bg-[#E8F4F8] dark:border-[#5EEAD4]/40 dark:bg-[#0a1a20]"
                                    : "border-transparent hover:border-slate-200/80 dark:hover:border-[#1E3A45]"
                                }`}
                              >
                                <button
                                  type="button"
                                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left text-slate-700 outline-none ring-offset-2 transition hover:text-[#0c4a6e] focus-visible:ring-2 focus-visible:ring-[#0E7490]/40 dark:text-slate-200 dark:hover:text-[#e8fff2] dark:ring-offset-[#071318]"
                                  onClick={() => focusMapOnMangroveDistrict(m)}
                                  title={`Zoom map to ${dname}`}
                                >
                                  <ZoomIn
                                    className="h-3.5 w-3.5 shrink-0 opacity-70"
                                    aria-hidden
                                  />
                                  <span className="truncate font-medium">{dname}</span>
                                </button>
                                <button
                                  type="button"
                                  className="flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#0E7490]/40 dark:hover:bg-[#123540] dark:ring-offset-[#071318]"
                                  style={{ color: mapProgramUiAccent }}
                                  onClick={() => focusMapOnMangroveDistrict(m)}
                                  title={`Zoom map to ${dname}`}
                                >
                                  {Number(m.total_projects || 0).toLocaleString()}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </>
                  )}
                  {projectType === "biocharArtisanal" && drillLevel === 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-300">State:</span>
                        <span className="font-semibold" style={{ color: mapProgramUiAccent }}>
                          {ARTISANAL_REGION_STATE}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[rgba(212,196,184,0.22)]">
                        <div
                          className={`text-[11px] uppercase tracking-wide mb-1 ${
                            isBiocharArtisanalMap ? "text-slate-500 dark:text-[#C4B5A8]" : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          Mandals ({markers.length})
                        </div>
                        <p
                          className={`text-[10px] leading-snug mb-2 ${
                            isBiocharArtisanalMap ? "text-slate-600 dark:text-[#A89888]" : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          Click a ring on the map to plot dots, or use a row below to zoom and isolate a mandal.
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!artisanalL0ListFocusKey}
                          title={
                            artisanalL0ListFocusKey
                              ? "Show every mandal’s buffers and dots on the map"
                              : "All mandals are already shown"
                          }
                          className="mb-2 w-full text-xs font-medium border-[#D4C4B8] bg-white/70 text-[#2C1810] hover:bg-[#F4F0EB] disabled:opacity-45 dark:border-[rgba(212,196,184,0.35)] dark:bg-[#1C1410]/55 dark:text-[#F5E6D3] dark:hover:bg-[#2a1810]"
                          onClick={goArtisanalStateOverview}
                        >
                          Show all
                        </Button>
                        <ul className="space-y-1 max-h-[40vh] overflow-y-auto pr-0.5">
                          {[...markers]
                            .sort(
                              (a, b) =>
                                Number(b.total_projects || 0) - Number(a.total_projects || 0),
                            )
                            .map((m) => {
                              const dname = m.mandal || m.district || m.name;
                              const rowKey = normalizeDistrictKey(dname || "");
                              const isArtisanalListFocused =
                                artisanalL0ListFocusKey && artisanalL0ListFocusKey === rowKey;
                              return (
                                <li
                                  key={dname || String(m.center_lat)}
                                  className={`flex items-stretch justify-between gap-2 rounded-lg text-xs border hover:bg-slate-50/90 dark:hover:bg-[#2a1810]/80 ${
                                    isArtisanalListFocused
                                      ? "border-[#C05621]/50 bg-[#F4F0EB] dark:border-[#FDBA74]/35 dark:bg-[#1C1410]"
                                      : "border-transparent hover:border-slate-200/80 dark:hover:border-[rgba(212,196,184,0.25)]"
                                  }`}
                                >
                                  <button
                                    type="button"
                                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left text-slate-700 outline-none ring-offset-2 transition hover:text-[#2C1810] focus-visible:ring-2 focus-visible:ring-[#C05621]/40 dark:text-slate-200 dark:hover:text-[#F5E6D3] dark:ring-offset-[#1C1410]"
                                    onClick={() => focusMapOnArtisanalMandal(m)}
                                    title={`Zoom map to ${dname}`}
                                  >
                                    <ZoomIn className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                                    <span className="truncate font-medium">{dname}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#C05621]/40 dark:hover:bg-[#2a1810] dark:ring-offset-[#1C1410]"
                                    style={{ color: mapProgramUiAccent }}
                                    onClick={() => focusMapOnArtisanalMandal(m)}
                                    title={`Zoom map to ${dname}`}
                                  >
                                    {Number(m.total_projects || 0).toLocaleString()}
                                  </button>
                                </li>
                              );
                            })}
                        </ul>
                      </div>
                    </>
                  )}
                  {projectType === "biochar" && drillLevel === 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className={biocharDarkMuted}>Region:</span>
                        <span
                          className="font-semibold text-right truncate max-w-[65%]"
                          style={{ color: mapProgramUiAccent }}
                        >
                          {BIOCHAR_REGION_LABEL}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#4a2415]">
                        <div className={`text-[11px] uppercase tracking-wide mb-1 ${biocharDarkMuted}`}>
                          States ({markers.length})
                        </div>
                        <p className={`text-[10px] leading-snug mb-2 ${biocharDarkMuted}`}>
                          Click a state or{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          to zoom the map. Values are net weight (T).
                        </p>
                        <ul className="space-y-1">
                          {[...markers]
                            .sort(
                              (a, b) =>
                                biocharMapStakeholderStateRowTons(b, biocharL0StakeholderSidebarTons) -
                                biocharMapStakeholderStateRowTons(a, biocharL0StakeholderSidebarTons),
                            )
                            .map((m) => {
                              const sname = m.state || m.name;
                              const rowTons = biocharMapStakeholderStateRowTons(
                                m,
                                biocharL0StakeholderSidebarTons,
                              );
                              return (
                                <li
                                  key={sname || String(m.center_lat)}
                                  className="flex items-stretch justify-between gap-2 rounded-lg text-xs border border-transparent hover:border-[#5a2b18]/80 dark:hover:bg-[#2a150d]/80"
                                >
                                  <button
                                    type="button"
                                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left outline-none ring-offset-2 transition focus-visible:ring-2 focus-visible:ring-amber-700/40 dark:text-[#f5dcc0] dark:hover:text-[#FDEFD7] dark:ring-offset-[#0c1814]"
                                    onClick={() => focusMapOnBiocharState(m)}
                                    title={`Zoom map to ${sname}`}
                                  >
                                    <ZoomIn className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                                    <span className="truncate font-medium">{sname}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-amber-700/40 dark:ring-offset-[#0c1814]"
                                    style={{ color: mapProgramUiAccent }}
                                    onClick={() => focusMapOnBiocharState(m)}
                                    title={`Zoom map to ${sname}`}
                                  >
                                    {rowTons.toLocaleString()}
                                  </button>
                                </li>
                              );
                            })}
                        </ul>
                      </div>
                    </>
                  )}
                  {projectType === "biodigester" && drillLevel === 0 && !showDeepDrillStateLayer && (
                    <>
                      {String(BIOCHAR_REGION_LABEL).trim().toLowerCase() !== "india" && (
                        <div className="flex justify-between">
                          <span className="text-slate-500 dark:text-slate-300">Region:</span>
                          <span className="font-semibold" style={{ color: mapProgramUiAccent }}>
                            {BIOCHAR_REGION_LABEL}
                          </span>
                        </div>
                      )}
                      <div
                        className={`${
                          String(BIOCHAR_REGION_LABEL).trim().toLowerCase() !== "india"
                            ? "mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f]"
                            : ""
                        }`}
                      >
                        <div className="text-[11px] uppercase tracking-wide mb-1 text-slate-500 dark:text-slate-400">
                          Districts ({markers.length})
                        </div>
                        <p className="text-[10px] leading-snug mb-2 text-slate-500 dark:text-slate-400">
                          Click a district or{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          to zoom the map.
                        </p>
                        {biodigesterShowSubmissionDots && biodigesterL1DotsHydrating && (
                          <p className="mb-2 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                            Plotting submission dots…
                          </p>
                        )}
                        <ul className="space-y-1">
                          {markers.map((m) => {
                            const dname = m.district || m.name;
                            const stLabel = m.state;
                            return (
                              <li
                                key={`${dname}-${stLabel || ""}-${String(m.center_lat)}`}
                                className="flex items-stretch justify-between gap-2 rounded-lg text-xs border border-transparent hover:border-slate-200/80 dark:hover:border-[#355848] hover:bg-slate-50/90 dark:hover:bg-[#142820]/80"
                              >
                                <button
                                  type="button"
                                  className="flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left text-slate-700 outline-none ring-offset-2 transition hover:text-[#123220] focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:text-slate-200 dark:hover:text-[#e8fff2] dark:ring-offset-[#0c1814]"
                                  onClick={() => focusMapOnVarriDistrict(m)}
                                  title={`Zoom map to ${dname}${stLabel ? `, ${stLabel}` : ""}`}
                                >
                                  <span className="flex items-center gap-1.5 min-w-0 w-full">
                                    <ZoomIn className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                                    <span className="truncate font-medium">{dname}</span>
                                  </span>
                                  {stLabel ? (
                                    <span className="pl-[22px] text-[10px] text-slate-500 dark:text-slate-400 truncate w-full">
                                      {stLabel}
                                    </span>
                                  ) : null}
                                </button>
                                <button
                                  type="button"
                                  className="flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:hover:bg-[#1a2e24] dark:ring-offset-[#0c1814]"
                                  style={{ color: mapProgramUiAccent }}
                                  onClick={() => focusMapOnVarriDistrict(m)}
                                  title={`Zoom map to ${dname}`}
                                >
                                  {Number(m.total_projects || 0).toLocaleString()}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </>
                  )}
                  {projectType === "biodigester" &&
                    drillLevel === 1 &&
                    biocharState &&
                    (!selectedDistrict || biodigesterRajasthanDistrictIsolate) && (
                      <>
                        <div className="flex justify-between items-baseline gap-2 border-b border-[#ccfbf1] pb-2 dark:border-[#134E4A]">
                          <span className="text-[11px] text-slate-600 dark:text-[#7CBEB4]">State:</span>
                          <span className="text-sm font-semibold" style={{ color: mapProgramUiAccent }}>
                            {biocharState}
                          </span>
                        </div>
                        <div className="mt-3 pt-1 border-t-0">
                          <div className="text-[11px] uppercase tracking-wide mb-1 text-slate-500 dark:text-[#7CBEB4]">
                            Districts ({markers.length})
                          </div>
                          {crumbNorm(biocharState) !== crumbNorm("Rajasthan") ? (
                            <p className="text-[10px] leading-snug mb-2 text-slate-500 dark:text-[#7CBEB4]">
                              Click a district or{" "}
                              <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                              to zoom the map.
                            </p>
                          ) : null}
                          {biodigesterShowSubmissionDots && biodigesterL1DotsHydrating && (
                            <p className="mb-2 text-[10px] leading-snug text-slate-500 dark:text-[#7CBEB4]">
                              Plotting submission dots…
                            </p>
                          )}
                          <ul className="space-y-1">
                            {markers.map((m) => {
                              const dname = m.district || m.name;
                              return (
                                <li
                                  key={dname || String(m.center_lat)}
                                  className="flex items-stretch justify-between gap-2 rounded-xl text-xs border border-transparent transition-colors hover:border-[#99f6e4]/80 hover:bg-[#ecfdf5]/80 dark:hover:border-[#134E4A] dark:hover:bg-[#06332f]/40"
                                >
                                  <button
                                    type="button"
                                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded-l-xl py-1.5 pl-1.5 pr-1 text-left text-slate-700 outline-none ring-offset-2 transition hover:text-[#042f2e] focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:text-[#CCFBF1] dark:hover:text-white dark:ring-offset-[#040f0e]"
                                    onClick={() => focusMapOnVarriDistrict(m)}
                                    title={`Zoom map to ${dname}`}
                                  >
                                    <ZoomIn className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                                    <span className="truncate font-medium">{dname}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="flex shrink-0 items-center rounded-r-xl px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-[#ecfdf5] focus-visible:ring-2 focus-visible:ring-teal-500/40 dark:hover:bg-[#0a4a44] dark:ring-offset-[#040f0e]"
                                    style={{ color: mapProgramUiAccent }}
                                    onClick={() => focusMapOnVarriDistrict(m)}
                                    title={`Zoom map to ${dname}`}
                                  >
                                  {Number(m.total_projects || 0).toLocaleString()}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                        <MapStatsPanelInsightsRow
                          shortcut={mapInsightsShortcut}
                          navigate={navigate}
                          buttonLabel="Show All"
                          onButtonClick={handleBiodigesterShowAllDistricts}
                        />
                      </div>
                    </>
                  )}
                  {projectType === "biochar" && drillLevel === 1 && biocharState && (
                      <>
                        <div
                          className={`flex justify-between items-baseline gap-2 pb-3 border-b ${
                            isBiochar ? "border-slate-200/70 dark:border-[#4a2415]" : ""
                          }`}
                        >
                          <span className={isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-300"}>
                            State:
                          </span>
                          <span
                            className="font-semibold text-right truncate max-w-[70%]"
                            style={{ color: mapProgramUiAccent }}
                          >
                            {biocharState}
                          </span>
                        </div>
                        <div
                          className={`flex justify-between items-baseline gap-2 mt-2 pt-2 border-t ${
                            isBiochar ? "border-slate-200/70 dark:border-[#4a2415]" : ""
                          }`}
                        >
                          <span className={`text-[11px] ${biocharDarkMuted}`}>Total net weight (T):</span>
                          <span
                            className="text-sm font-semibold tabular-nums"
                            style={{ color: mapProgramUiAccent }}
                          >
                            {markers
                              .reduce((sum, m) => sum + Number(m.total_projects || 0), 0)
                              .toLocaleString()}
                          </span>
                        </div>
                        <div className="mt-3 pt-1">
                          <div className={`text-[11px] uppercase tracking-wide mb-1 ${biocharDarkMuted}`}>
                            Districts ({markers.length})
                          </div>
                          <p className={`text-[10px] leading-snug mb-2 ${biocharDarkMuted}`}>
                            Click a district or{" "}
                            <Search className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                            to zoom the map. Values are net weight (T) from your dataset.
                          </p>
                          <ul className="space-y-1">
                            {[...markers]
                              .sort(
                                (a, b) =>
                                  Number(b.total_projects || 0) - Number(a.total_projects || 0),
                              )
                              .map((m) => {
                                const dname = m.district || m.name;
                                const rowKey = normalizeDistrictKey(dname);
                                const isRowHi = biocharL1ListHighlightKey === rowKey;
                                return (
                                  <li
                                    key={dname || String(m.center_lat)}
                                    className={`flex items-stretch justify-between gap-2 rounded-xl text-xs border transition-colors ${
                                      isRowHi
                                        ? "border-emerald-400/80 bg-[#1a0f09]/80 shadow-[0_0_0_1px_rgba(74,222,128,0.35)] dark:border-emerald-400/70 dark:bg-[#2a150d]/60"
                                        : isBiochar
                                          ? "border-transparent hover:border-[#5a2b18]/90 dark:hover:bg-[#2a150d]/85"
                                          : "border-transparent hover:border-slate-200/80 dark:hover:border-[#355848] hover:bg-slate-50/90 dark:hover:bg-[#142820]/80"
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      className={`flex min-w-0 flex-1 flex-col items-stretch gap-0.5 rounded-l-xl py-1.5 pl-1.5 pr-1 text-left outline-none ring-offset-2 transition focus-visible:ring-2 dark:ring-offset-[#0c1814] ${
                                        isBiochar
                                          ? "text-slate-200 focus-visible:ring-amber-700/40 dark:text-[#f5dcc0] dark:hover:text-[#FDEFD7]"
                                          : "text-slate-700 hover:text-[#123220] focus-visible:ring-[#1A4D2E]/40 dark:text-slate-200 dark:hover:text-[#e8fff2]"
                                      }`}
                                      onClick={() => {
                                        setBiocharL1ListHighlightKey(rowKey);
                                        focusMapOnVarriDistrict(m);
                                      }}
                                      title={`Zoom map to ${dname}${biocharState ? `, ${biocharState}` : ""}`}
                                    >
                                      <span className="flex min-w-0 items-center gap-1.5">
                                        <Search className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden />
                                        <span className="truncate font-medium">{dname}</span>
                                      </span>
                                      {biocharState ? (
                                        <span
                                          className={`pl-[22px] text-[10px] truncate w-full ${biocharDarkMuted}`}
                                        >
                                          {biocharState}
                                        </span>
                                      ) : null}
                                    </button>
                                    <button
                                      type="button"
                                      className={`flex shrink-0 items-center rounded-r-xl px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition dark:ring-offset-[#0c1814] ${
                                        isBiochar
                                          ? "focus-visible:ring-2 focus-visible:ring-amber-700/40 dark:hover:bg-[#2a150d]"
                                          : "hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:hover:bg-[#1a2e24]"
                                      }`}
                                      style={{ color: mapProgramUiAccent }}
                                      onClick={() => {
                                        setBiocharL1ListHighlightKey(rowKey);
                                        focusMapOnVarriDistrict(m);
                                      }}
                                      title={`Zoom map to ${dname}`}
                                    >
                                      {Number(m.total_projects || 0).toLocaleString()} T
                                    </button>
                                  </li>
                                );
                              })}
                          </ul>
                        </div>
                      </>
                    )}
                  {showDeepDrillStateLayer && (
                    <>
                      {String(BIOCHAR_REGION_LABEL).trim().toLowerCase() !== "india" && (
                        <div className="flex justify-between">
                          <span
                            className={
                              isBiochar
                                ? biocharDarkMuted
                                : "text-slate-500 dark:text-slate-300"
                            }
                          >
                            Region:
                          </span>
                          <span className="font-semibold" style={{ color: mapProgramUiAccent }}>
                            {BIOCHAR_REGION_LABEL}
                          </span>
                        </div>
                      )}
                      <div
                        className={`${
                          String(BIOCHAR_REGION_LABEL).trim().toLowerCase() !== "india"
                            ? "mt-3 pt-3 border-t border-slate-200/70 "
                            : ""
                        }${
                          isBiochar ? "dark:border-[#4a2415]" : "dark:border-[#2f4f3f]"
                        }`}
                      >
                        <div
                          className={`text-[11px] uppercase tracking-wide mb-1 ${
                            isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          States ({markers.length})
                        </div>
                        <p
                          className={`text-[10px] leading-snug mb-2 ${
                            isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          Click a state or{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          to zoom the map.
                          {projectType === "biodigester"
                            ? " Values are submission counts."
                            : " Values are in tons."}
                        </p>
                        <ul className="space-y-1">
                          {markers.map((m) => {
                            const sname = m.state || m.name;
                            return (
                              <li
                                key={sname || String(m.center_lat)}
                                className={`flex items-stretch justify-between gap-2 rounded-lg text-xs border border-transparent ${
                                  isBiochar
                                    ? "hover:border-[#5a2b18]/80 dark:hover:bg-[#2a150d]/90"
                                    : "hover:border-slate-200/80 dark:hover:border-[#355848] hover:bg-slate-50/90 dark:hover:bg-[#142820]/80"
                                }`}
                              >
                                <button
                                  type="button"
                                  className={`flex min-w-0 flex-1 items-center gap-1.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left outline-none ring-offset-2 transition focus-visible:ring-2 text-slate-700 dark:text-slate-200 dark:ring-offset-[#0c1814] ${
                                    isBiochar
                                      ? "focus-visible:ring-amber-700/40 dark:text-[#f5dcc0]"
                                      : "focus-visible:ring-[#1A4D2E]/40 dark:hover:text-[#e8fff2]"
                                  }`}
                                  onClick={() => focusMapOnBiocharState(m)}
                                  title={`Zoom map to ${sname}`}
                                >
                                  <ZoomIn
                                    className="h-3.5 w-3.5 shrink-0 opacity-70"
                                    aria-hidden
                                  />
                                  <span className="truncate font-medium">{sname}</span>
                                </button>
                                <button
                                  type="button"
                                  className={`flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition dark:ring-offset-[#0c1814] ${
                                    isBiochar
                                      ? "dark:hover:bg-[#2a150d] focus-visible:ring-2 focus-visible:ring-amber-700/40"
                                      : "hover:bg-white/80 dark:hover:bg-[#1a2e24] focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40"
                                  }`}
                                  style={{ color: mapProgramUiAccent }}
                                  onClick={() => focusMapOnBiocharState(m)}
                                  title={`Zoom map to ${sname}`}
                                >
                                  {Number(m.total_projects || 0).toLocaleString()}
                                  {projectType === "biodigester" ? "" : " T"}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </>
                  )}
                  {projectType === "biodigester" &&
                    drillLevel === 1 &&
                    biocharState &&
                    selectedDistrict &&
                    !biodigesterRajasthanDistrictIsolate && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-300">District:</span>
                        <span className="font-semibold truncate text-right max-w-[58%]" style={{ color: mapProgramUiAccent }}>
                          {selectedDistrict}
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>State</span>
                        <span className="font-medium text-slate-600 dark:text-slate-300">{biocharState}</span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f]">
                        <div className="text-[11px] uppercase tracking-wide mb-1 text-slate-500 dark:text-slate-400">
                          Mandals ({markers.length})
                        </div>
                        <p className="text-[10px] leading-snug mb-2 text-slate-500 dark:text-slate-400">
                          Click a mandal hub to open villages.{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          zooms the map.
                        </p>
                        <ul className="space-y-1">
                          {markers.map((m) => {
                            const mname = m.mandal || m.name;
                            return (
                              <li
                                key={mname || String(m.center_lat)}
                                className="flex items-stretch justify-between gap-2 rounded-lg text-xs border border-transparent hover:border-slate-200/80 dark:hover:border-[#355848] hover:bg-slate-50/90 dark:hover:bg-[#142820]/80"
                              >
                                <button
                                  type="button"
                                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left text-slate-700 outline-none ring-offset-2 transition hover:text-[#123220] focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:text-slate-200 dark:hover:text-[#e8fff2] dark:ring-offset-[#0c1814]"
                                  onClick={() => focusMapOnVarriDistrict(m)}
                                  title={`Zoom map to ${mname}`}
                                >
                                  <ZoomIn className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                                  <span className="truncate font-medium">{mname}</span>
                                </button>
                                <button
                                  type="button"
                                  className="flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:hover:bg-[#1a2e24] dark:ring-offset-[#0c1814]"
                                  style={{ color: mapProgramUiAccent }}
                                  onClick={() => focusMapOnVarriDistrict(m)}
                                  title={`Zoom map to ${mname}`}
                                >
                                  {Number(m.total_projects || 0).toLocaleString()}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                        <MapStatsPanelInsightsRow
                          shortcut={mapInsightsShortcut}
                          navigate={navigate}
                          buttonLabel="Show All"
                          onButtonClick={handleBiodigesterShowAllDistricts}
                        />
                      </div>
                    </>
                  )}
                  {!(
                    (projectType === "varri" && drillLevel === 0) ||
                    (projectType === "agroforestry" && drillLevel === 0) ||
                    (projectType === "biochar" && drillLevel === 0) ||
                    showDeepDrillStateLayer ||
                    (projectType === "biodigester" && drillLevel === 0) ||
                    (projectType === "biodigester" && drillLevel === 1) ||
                    (projectType === "biochar" && drillLevel === 1 && biocharState)
                  ) && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-300">
                      {isDeepDrillMapProject(projectType)
                        ? drillLevel === 0
                          ? "States:"
                          : drillLevel === 1
                            ? "Districts:"
                            : drillLevel === 2
                              ? projectType === "biodigester"
                                ? "Mandals:"
                                : "Sub-districts:"
                              : drillLevel === 3
                                ? "Villages:"
                                : "Records:"
                        : drillLevel === 0
                          ? "Districts:"
                          : drillLevel === 1
                            ? projectType === "varri"
                              ? "Villages:"
                              : "Blocks:"
                            : drillLevel === 2
                              ? projectType === "varri"
                                ? "Farmers:"
                                : "Villages:"
                              : "Farmers:"}
                    </span>
                    <span className="font-semibold" style={{ color: mapProgramUiAccent }}>
                      {drillLevel < fLevel ? markers.length : farmers.length}
                    </span>
                  </div>
                  )}
                  {drillLevel < fLevel &&
                    markers.length > 0 &&
                    !(projectType === "varri" && drillLevel === 0) &&
                    !(projectType === "agroforestry" && drillLevel === 0) &&
                    !(projectType === "biochar" && drillLevel === 0) &&
                    !(projectType === "biodigester" && drillLevel === 0) &&
                    !(projectType === "biodigester" && drillLevel === 1) &&
                    !(projectType === "biochar" && drillLevel === 1 && biocharState) &&
                    !showDeepDrillStateLayer && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-300">Total Records:</span>
                      <span className="font-semibold" style={{ color: mapProgramUiAccent }}>
                        {markers.reduce((sum, m) => sum + (m.total_projects || 0), 0).toLocaleString()}
                      </span>
                    </div>
                  )}
                </>
              )}
              {projectType === "biochar" && drillLevel >= fLevel && (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-300">RBP ID:</span>
                    <span className="font-semibold text-right" style={{ color: mapProgramUiAccent }}>
                      {selectedFarmer?.rbp_id || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-300">Procurement ID:</span>
                    <span className="font-semibold text-right" style={{ color: mapProgramUiAccent }}>
                      {selectedFarmer?.procurement_id || "—"}
                    </span>
                  </div>
                  {selectedFarmer &&
                    [
                      selectedFarmer.village,
                      selectedFarmer.mandal,
                      selectedFarmer.district,
                    ].some(Boolean) && (
                      <div className="flex justify-between gap-2 items-start pt-1">
                        <span className="text-slate-500 dark:text-slate-300 shrink-0">Location:</span>
                        <span className="font-semibold text-right text-xs leading-snug" style={{ color: mapProgramUiAccent }}>
                          {[
                            selectedFarmer.village,
                            selectedFarmer.mandal,
                            selectedFarmer.district,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </div>
                    )}
                </>
              )}
            </div>
            {loading && (
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                <Loader2 className="w-3 h-3 animate-spin" />
                Loading...
              </div>
            )}
          </Card>
        </div>
        )}
      </div>

      {/* Farmer Detail Sheet */}
      <Sheet
        open={!!selectedFarmer}
        onOpenChange={(open) => {
          if (!open) setSelectedFarmer(null);
        }}
      >
        <SheetContent
          className={`w-[400px] sm:w-[500px] overflow-y-auto ${
            isBiochar
              ? "dark:bg-[#120806] dark:!border-[#4a2415] dark:text-[#fdf0dc] [&>button]:opacity-100 [&>button]:border [&>button]:border-[#6b3219] [&>button]:bg-[#2a130a] [&>button]:text-[#f8c887] [&>button:hover]:bg-[#3a1a0d] [&>button_svg]:text-[#f8c887]"
              : isBiocharArtisanalMap
                ? "dark:bg-[#1C1410] dark:!border-[rgba(212,196,184,0.28)] dark:text-[#F5E6D3] [&>button]:opacity-100 [&>button]:border [&>button]:border-[rgba(212,196,184,0.35)] [&>button]:bg-[#2a1810] [&>button]:text-[#FDBA74] [&>button:hover]:bg-[#3a2418] [&>button_svg]:text-[#FDBA74]"
              : isBiodigester
                ? "dark:bg-[#040f0e] dark:!border-[#134E4A] dark:text-[#CCFBF1] [&>button]:opacity-100 [&>button]:border [&>button]:border-[#134E4A] [&>button]:bg-[#06332f] [&>button]:text-[#5EEAD4] [&>button:hover]:bg-[#0a4a44] [&>button_svg]:text-[#5EEAD4]"
                : ""
          }`}
        >
          {selectedFarmer && (
            <div className="space-y-6">
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${mapProgramUiAccent}20` }}>
                    {projectType === "varri" ? (
                      <Wheat className="w-6 h-6" style={{ color: mapProgramUiAccent }} />
                    ) : projectType === "biochar" ? (
                      <Flame className="w-6 h-6" style={{ color: mapProgramUiAccent }} />
                    ) : projectType === "biocharArtisanal" ? (
                      <Sparkles className="w-6 h-6" style={{ color: mapProgramUiAccent }} />
                    ) : projectType === "biodigester" ? (
                      <Droplets className="w-6 h-6" style={{ color: mapProgramUiAccent }} />
                    ) : projectType === "mangroves" ? (
                      <Waves className="w-6 h-6" style={{ color: mapProgramUiAccent }} />
                    ) : (
                      <Trees className="w-6 h-6" style={{ color: mapProgramUiAccent }} />
                    )}
                  </div>
                  <div>
                    <SheetTitle className={`text-[#123220] ${sheetInk}`}>
                      {selectedFarmer.farmer_name}
                    </SheetTitle>
                    <Badge
                      variant="outline"
                      className={
                        isBiochar
                          ? "dark:text-[#f8c887] dark:border-[#ba4f14]"
                          : isBiodigester
                            ? "dark:text-[#5EEAD4] dark:border-[#2DD4BF]"
                            : ""
                      }
                      style={{ color: mapProgramUiAccent, borderColor: mapProgramUiAccent }}
                    >
                      {projectType === "varri"
                        ? selectedFarmer.season
                        : projectType === "biochar"
                          ? `RBP ID: ${selectedBiocharRbpId || "—"}`
                          : projectType === "biocharArtisanal"
                            ? selectedFarmer.crop_type || "Enrollment"
                          : projectType === "biodigester"
                            ? selectedFarmer.status || "Biodigester"
                            : projectType === "mangroves"
                              ? selectedFarmer.mapping_status || "Mangrove site"
                          : "Coconut Plantation"}
                    </Badge>
                  </div>
                </div>
              </SheetHeader>

              {/* Contact Info */}
              <div className={`bg-[#F5F7F2] rounded-xl p-4 ${sheetHeroBg}`}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${mapProgramUiAccent}20` }}>
                    <User className="w-6 h-6" style={{ color: mapProgramUiAccent }} />
                  </div>
                  <div>
                    <h4 className={`font-semibold text-[#123220] ${sheetInk}`}>{selectedFarmer.farmer_name}</h4>
                    {selectedFarmer.farmer_phone && (
                      <p className={`text-sm text-slate-500 flex items-center gap-1 ${sheetMutedSoft}`}>
                        <Phone className="w-3 h-3" />
                        {selectedFarmer.farmer_phone}
                      </p>
                    )}
                    {(projectType === "biochar"
                      ? !!selectedBiocharRbpId
                      : !!(selectedFarmer.farmer_id || selectedFarmer.rbp_id)) && (
                      <p className={`text-xs text-slate-400 ${isBiochar ? "dark:text-[#e8cba8]" : isBiodigester ? "dark:text-[#99f6e4]" : "dark:text-slate-400"}`}>
                        ID:{" "}
                        {projectType === "biochar"
                          ? selectedBiocharRbpId ||
                            "—"
                          : selectedFarmer.farmer_id ||
                            selectedFarmer.rbp_id ||
                            selectedFarmer.procurement_id}
                      </p>
                    )}
                    {projectType === "biochar" && selectedFarmer.procurement_id && (
                      <p className={`text-xs text-slate-400 ${isBiochar ? "dark:text-[#e8cba8]" : isBiodigester ? "dark:text-[#99f6e4]" : "dark:text-slate-400"}`}>
                        Procurement ID: {selectedFarmer.procurement_id}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Details Grid */}
              <div className="space-y-4">
                <h4 className={`font-semibold text-[#123220] ${sheetInk}`}>Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className={`bg-white border border-[#E1F2E6] rounded-xl p-3 ${sheetFieldBg}`}>
                    <div className={`flex items-center gap-2 text-slate-500 text-xs mb-1 ${sheetMuted}`}>
                      <Layers className="w-3 h-3" />
                      {projectType === "biochar"
                        ? "Net weight (kg)"
                        : projectType === "biodigester"
                          ? "Water (L/day)"
                        : "Land Area"}
                    </div>
                    <p className={`font-semibold text-[#123220] ${sheetInk}`}>
                      {projectType === "biochar"
                        ? selectedFarmer.net_weight ?? "—"
                        : projectType === "biodigester"
                          ? selectedFarmer.water_requirement_l ?? "—"
                        : selectedFarmer.land_area == null || selectedFarmer.land_area === ""
                          ? "—"
                          : projectType === "varri" ||
                              projectType === "agroforestry" ||
                              projectType === "mangroves" ||
                              projectType === "biocharArtisanal"
                            ? `${selectedFarmer.land_area} acres`
                            : `${selectedFarmer.land_area} ha`}
                    </p>
                  </div>

                  {projectType === "biochar" && (
                    <>
                      <div className={`bg-white border border-[#E1F2E6] rounded-xl p-3 ${sheetFieldBg}`}>
                        <div className={`text-slate-500 text-xs mb-1 ${sheetMuted}`}>Gross weight (kg)</div>
                        <p className={`font-semibold text-[#123220] ${sheetInk}`}>
                          {selectedFarmer.gross_weight != null && selectedFarmer.gross_weight !== ""
                            ? Number(selectedFarmer.gross_weight).toLocaleString()
                            : "—"}
                        </p>
                      </div>
                      <div className={`bg-white border border-[#E1F2E6] rounded-xl p-3 ${sheetFieldBg}`}>
                        <div className={`text-slate-500 text-xs mb-1 ${sheetMuted}`}>Vehicle weight (kg)</div>
                        <p className={`font-semibold text-[#123220] ${sheetInk}`}>
                          {selectedFarmer.vehicle_weight != null && selectedFarmer.vehicle_weight !== ""
                            ? Number(selectedFarmer.vehicle_weight).toLocaleString()
                            : "—"}
                        </p>
                      </div>
                      <div className={`bg-white border border-[#E1F2E6] rounded-xl p-3 ${sheetFieldBg}`}>
                        <div className={`text-slate-500 text-xs mb-1 ${sheetMuted}`}>Vehicle</div>
                        <p className={`font-semibold text-[#123220] ${sheetInk}`}>
                          {selectedFarmer.vehicle_number || "—"}
                        </p>
                      </div>
                      <div className={`bg-white border border-[#E1F2E6] rounded-xl p-3 ${sheetFieldBg}`}>
                        <div className={`text-slate-500 text-xs mb-1 ${sheetMuted}`}>Source</div>
                        <p className={`font-semibold text-[#123220] ${sheetInk}`}>
                          {selectedFarmer.source || "—"}
                        </p>
                      </div>
                      <div className={`bg-white border border-[#E1F2E6] rounded-xl p-3 ${sheetFieldBg}`}>
                        <div className={`text-slate-500 text-xs mb-1 ${sheetMuted}`}>Procurement date</div>
                        <p className={`font-semibold text-[#123220] ${sheetInk}`}>
                          {selectedFarmer.procurement_date
                            ? String(selectedFarmer.procurement_date).slice(0, 10)
                            : "—"}
                        </p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Location */}
              <div className="space-y-3">
                <h4 className={`font-semibold text-[#123220] flex items-center gap-2 ${sheetInk}`}>
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: mapProgramUiAccent }} />
                  Location
                </h4>
                <div className={`text-sm space-y-1 text-slate-900 ${sheetInk}`}>
                  <p>
                    <span className={`text-slate-500 ${sheetMuted}`}>Village:</span>{" "}
                    {selectedFarmer.village || "—"}
                  </p>
                  <p>
                    <span className={`text-slate-500 ${sheetMuted}`}>
                      {projectType === "agroforestry" ? "Block" : "Mandal"}:
                    </span>{" "}
                    {selectedFarmer.mandal ||
                      selectedFarmer.block ||
                      selectedFarmer.subDistrict ||
                      "—"}
                  </p>
                  <p>
                    <span className={`text-slate-500 ${sheetMuted}`}>District:</span>{" "}
                    {selectedFarmer.district || "—"}
                  </p>
                  <p>
                    <span className={`text-slate-500 ${sheetMuted}`}>State:</span>{" "}
                    {selectedFarmer.state || "—"}
                  </p>
                  {Number.isFinite(Number(selectedFarmer.lat)) &&
                    Number.isFinite(Number(selectedFarmer.lng)) && (
                      <p className={`pt-1 border-t border-[#E1F2E6] mt-2 ${sheetBorderT}`}>
                        <span className={`text-slate-500 ${sheetMuted}`}>Coordinates:</span>{" "}
                        <span className={`font-mono text-[#123220] tabular-nums ${sheetMonoCoord}`}>
                          {Number(selectedFarmer.lat).toFixed(6)},{" "}
                          {Number(selectedFarmer.lng).toFixed(6)}
                        </span>
                        <a
                          href={`https://www.google.com/maps?q=${encodeURIComponent(
                            `${selectedFarmer.lat},${selectedFarmer.lng}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`block mt-2 text-xs font-medium underline ${sheetLinkDark}`}
                          style={{ color: mapProgramUiAccent }}
                        >
                          Open in Google Maps
                        </a>
                      </p>
                    )}
                </div>
              </div>

              {/* Dates */}
              {(selectedFarmer.sowing_date ||
                selectedFarmer.date_of_plantation ||
                (projectType === "biochar" && selectedFarmer.created_at) ||
                (projectType === "biodigester" && selectedFarmer.submitted_at)) && (
                <div className="space-y-3">
                  <h4 className={`font-semibold text-[#123220] ${sheetInk}`}>Timeline</h4>
                  <div className={`text-sm space-y-1 text-slate-900 ${sheetInk}`}>
                    {selectedFarmer.sowing_date && (
                      <p><span className={`text-slate-500 ${sheetMuted}`}>Sowing:</span> {selectedFarmer.sowing_date}</p>
                    )}
                    {selectedFarmer.harvest_date && (
                      <p><span className={`text-slate-500 ${sheetMuted}`}>Harvest:</span> {selectedFarmer.harvest_date}</p>
                    )}
                    {selectedFarmer.date_of_plantation && (
                      <p><span className={`text-slate-500 ${sheetMuted}`}>Plantation:</span> {selectedFarmer.date_of_plantation}</p>
                    )}
                    {projectType === "biochar" && selectedFarmer.created_at && (
                      <p>
                        <span className={`text-slate-500 ${sheetMuted}`}>Create time:</span>{" "}
                        {formatBiocharDateTime(selectedFarmer.created_at)}
                      </p>
                    )}
                    {projectType === "biodigester" && selectedFarmer.submitted_at && (
                      <p>
                        <span className={`text-slate-500 ${sheetMuted}`}>Submitted:</span>{" "}
                        {String(selectedFarmer.submitted_at).slice(0, 10)}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Agent Info */}
              {(selectedFarmer.agent_name ||
                selectedFarmer.created_by ||
                (projectType === "biodigester" && selectedFarmer.surveyor_name)) && (
                <div className="space-y-3">
                  <h4 className={`font-semibold text-[#123220] ${sheetInk}`}>Agent</h4>
                  <div className={`bg-[#F5F7F2] rounded-xl p-4 text-sm space-y-1 text-slate-900 ${sheetAgentBg}`}>
                    {selectedFarmer.agent_name && (
                      <p><span className={`text-slate-500 ${sheetMuted}`}>Name:</span> {selectedFarmer.agent_name}</p>
                    )}
                    {selectedFarmer.agent_number && (
                      <p><span className={`text-slate-500 ${sheetMuted}`}>Contact:</span> {selectedFarmer.agent_number}</p>
                    )}
                    {projectType === "biochar" && selectedFarmer.created_by && (
                      <p><span className={`text-slate-500 ${sheetMuted}`}>Created by:</span> {selectedFarmer.created_by}</p>
                    )}
                    {projectType === "biodigester" && selectedFarmer.surveyor_name && (
                      <p><span className={`text-slate-500 ${sheetMuted}`}>Surveyor:</span> {selectedFarmer.surveyor_name}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default MapView;
