import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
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
} from "lucide-react";
import {
  getVarriStatsByDistrict,
  getVarriStatsByVillage,
  getVarriStatsByVillageAcrossDistrict,
  getVarriFarmersByVillage,
  getVarriFarmerPointsForDensityMap,
  getVarriTotalRecordCount,
  getVarriMapOverviewStats,
  getVarriFarmerDotsForDistrict,
  getVarriDistrictTotalCount,
  getAgroforestryStatsByDistrict,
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
  getBiocharFarmerDotsForState,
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
  getBiodigesterStatsByDistrictAllStates,
  getBiodigesterFarmerDotsForDistrict,
  getBiodigesterFarmerByRowId,
  searchLocations,
  PROJECT_TYPES,
  deriveBiocharRbpFromProcurementId,
  varriScatterHash,
} from "@/data/supabaseApi";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "next-themes";
import {
  AGRO_L0_DOT_FILL,
  AGRO_L0_DOT_STROKE,
  AGRO_MAP_DARK_ACCENT,
} from "@/theme/agroMapTheme";

/** Drill level at which we show per-record markers (Varri: district → all villages → farmers; agro: +1 mandal step). */
const farmerDrillLevel = (pt) => {
  if (pt === "biochar" || pt === "biodigester") return 4;
  if (pt === "varri") return 2;
  return 3;
};

const isDeepDrillMapProject = (pt) => pt === "biochar" || pt === "biodigester";

/** Indian state for Varri map breadcrumbs (after country “India”). */
const VARRI_REGION_STATE = "Telangana";

/** Karnataka label for Agroforestry map breadcrumbs (after country “India”). */
const AGROFORESTRY_REGION_STATE = "Karnataka";

/** Biochar L0 map is multi-state; sidebar label matches map center config. */
const BIOCHAR_REGION_LABEL = "India";

/** Default frame for Varri L0 admin (six district hubs + large buffer rings) — state-wide satellite overview. */
const VARRI_TELANGANA_OVERVIEW = { lat: 17.38, lng: 78.58, zoom: 6 };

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

/** Concentric coverage radii (meters) scaled by district record count — reference: blue outer, greens inner, red center. */
const varriDistrictBufferRadiiM = (totalProjects) => {
  const t = Math.max(1, Number(totalProjects) || 1);
  const s = Math.sqrt(t);
  // Keep rings large enough for dense districts, but avoid excessive overlap between nearby district hubs.
  const inner = Math.min(28000, Math.max(8500, 4800 + s * 86));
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

const normalizeDistrictKey = (value) =>
  String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^a-z0-9 ]/g, "");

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
  districtKey = "",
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
  // Keep rings well below nearest inter-hub distance so adjacent districts
  // remain clearly separate at overview zoom levels.
  let maxOuter = Math.max(3800, minD * 0.34);
  if (districtKey === "rajanna sircilla") {
    // User-requested local reduction for clearer separation near Karimnagar.
    maxOuter = Math.max(3200, maxOuter * 0.76);
  }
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

/** Varri L0: one canvas layer for ~60k farmer row dots (avoids React CircleMarker + Popup per point). */
function VarriFarmerCanvasDots({
  dots,
  onVillageDrill,
  fillColor = VARRI_VILLAGE_DOT_FILL,
  dotRadius = 3,
  strokeColor = "#ffffff",
  strokeWidth = 1,
  fillOpacity = 0.88,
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

    const renderer = L.canvas({ padding: 0.55 });
    const pathOptions = {
      radius: dotRadius,
      weight: strokeWidth,
      color: strokeColor,
      fillColor: fillColor,
      fillOpacity,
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
        cm._mapviewVarriDot = dot;
        cm.on("click", (e) => {
          const d = e.target._mapviewVarriDot;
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
  }, [dots, fillColor, dotRadius, fillOpacity, strokeColor, strokeWidth]);

  return null;
}

/** Cursor-following summary when the pointer is inside a Varri district outer buffer (browse-by-district L0). */
function VarriDistrictRadiusHover({ active, markers, varriRadiiByDistrictKey, varriRingCenterByKey }) {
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
          varriRadiiByDistrictKey && varriRadiiByDistrictKey.has(dk)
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
      className="pointer-events-none rounded-xl border border-[#cde8d8] bg-white/95 px-3 py-2 text-left shadow-lg dark:border-[#355848] dark:bg-[#10241b]/95"
      style={{
        position: "absolute",
        left: hover.x,
        top: hover.y,
        zIndex: 4500,
        minWidth: 210,
        transform: "translate(-50%, calc(-100% - 10px))",
      }}
    >
      <div className="text-[10px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
        District
      </div>
      <div className="font-semibold text-sm leading-tight text-[#123220] dark:text-[#e8fff2]">
        {hover.name}
      </div>
      <div className="mt-2 flex justify-between gap-6 text-xs">
        <span className="text-slate-600 dark:text-slate-300">Records</span>
        <span className="font-semibold tabular-nums text-[#123220] dark:text-[#e8fff2]">
          {hover.records.toLocaleString()}
        </span>
      </div>
      <div className="mt-1.5 text-[11px] leading-snug text-slate-700 dark:text-slate-200">
        Inner {(hover.inner / 1000).toFixed(1)} km · Mid {(hover.mid / 1000).toFixed(1)} km · Outer{" "}
        {(hover.outer / 1000).toFixed(1)} km
      </div>
    </div>,
    map.getContainer(),
  );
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

const BIOCHAR_COVERAGE_COLORS = ["#C84C3A", "#238C7A", "#7D5DB3", "#A86A2E"];
const getBiocharCoverageColor = (index) =>
  BIOCHAR_COVERAGE_COLORS[index % BIOCHAR_COVERAGE_COLORS.length];
const getBiocharCoverageRadius = (totalProjects, level) => {
  const safeTotal = Math.max(1, Number(totalProjects) || 1);
  const baseByLevel = [90000, 55000, 30000, 16000];
  const base = baseByLevel[Math.max(0, Math.min(level, baseByLevel.length - 1))];
  const dynamic = Math.min(Math.sqrt(safeTotal) * 1200, 22000);
  return base + dynamic;
};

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

const createCustomIcon = (color) => {
  return L.divIcon({
    className: "custom-div-icon",
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
};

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

const MapView = () => {
  const navigate = useNavigate();
  const { projectType: urlProjectType } = useParams();
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);

  const VALID_PROJECT_TYPES = ["varri", "agroforestry", "biochar", "biodigester"];
  const projectType =
    urlProjectType && VALID_PROJECT_TYPES.includes(urlProjectType)
      ? urlProjectType
      : "biodigester";

  // Map centers for different project types
  const MAP_CENTERS = {
    varri: { ...VARRI_TELANGANA_OVERVIEW, state: "India" },
    agroforestry: { lat: 12.9716, lng: 76.5, zoom: 8, state: "India" },
    biochar: { lat: 16.85, lng: 79.35, zoom: 7, state: "India" },
    biodigester: { lat: 12.9, lng: 77.4, zoom: 7, state: "India" },
  };

  const safeCenter = MAP_CENTERS[projectType] || MAP_CENTERS.varri;
  const [mapCenter, setMapCenter] = useState([safeCenter.lat, safeCenter.lng]);
  const [mapZoom, setMapZoom] = useState(safeCenter.zoom);
  
  // Drilldown state
  const [drillLevel, setDrillLevel] = useState(0);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedMandal, setSelectedMandal] = useState(null);
  const [selectedVillage, setSelectedVillage] = useState(null);
  /** Varri: “admin” = Telangana district rings + farmer dots (default); “density” = binned heatmap (via reset). */
  const [varriViewMode, setVarriViewMode] = useState("admin");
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
  /** Biodigester L0/L1: one canvas dot per submission row per district. */
  const [biodigesterOverviewRecordDots, setBiodigesterOverviewRecordDots] = useState([]);
  const [biodigesterL1DotsHydrating, setBiodigesterL1DotsHydrating] = useState(false);
  /** Biochar L0: one canvas dot per procurement row per state. */
  const [biocharOverviewRecordDots, setBiocharOverviewRecordDots] = useState([]);
  /** Varri L1: full district row count (e.g. 8,971) — not the capped mandal sample sum. */
  const [varriDistrictRecordTotal, setVarriDistrictRecordTotal] = useState(null);
  /** Biochar: full procurement row count from Railway API (same source as overview stats). */
  const [biocharTotalCount, setBiocharTotalCount] = useState(null);
  /** Biochar L0: tons / distinct farmers / distinct clusters from overview stats. */
  const [biocharL0Kpis, setBiocharL0Kpis] = useState(null);
  /** Biochar L1 sidebar: highlighted district row after zoom-from-list (map data only). */
  const [biocharL1ListHighlightKey, setBiocharL1ListHighlightKey] = useState(null);
  /** Biodigester: full submission count from Supabase (same source as insights overview). */
  const [biodigesterTotalCount, setBiodigesterTotalCount] = useState(null);
  /** Biodigester L0: units / distinct farmers / distinct villages from {@link getBiodigesterOverviewStats}. */
  const [biodigesterL0Kpis, setBiodigesterL0Kpis] = useState(null);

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
      const base = varriDistrictBufferRadiiNeighborCapped(h.total, h.lat, h.lng, neighborPts, h.key);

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
      // Narayanpet: many rows widen even high percentiles; cap vs 99th %ile + record-count nominal so one
      // district does not dwarf the rest of the state map.
      let spreadMax = dMax;
      if (h.key === "narayanpet") {
        spreadMax = Math.min(dMax, p99 * 1.18 + 5000, nominalOuter * 1.4, 62000);
      } else if (p999 > 2500 && dMax > p999 * 1.32 + 5000) {
        spreadMax = p999 * 1.18 + 4500;
      }
      const ABS_MAX_OUTER_M = 92000;
      let needOuter = Math.max(
        base.outer,
        Math.min(spreadMax * 1.25 + 3800, ABS_MAX_OUTER_M),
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

  const projectConfig = PROJECT_TYPES[projectType];
  const projectColor = projectConfig?.color || "#1A4D2E";
  const isBiochar = projectType === "biochar";
  const isBiodigester = projectType === "biodigester";
  const isAgroforestryMap = projectType === "agroforestry";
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
    : isAgroforestryMap
      ? "glass-panel-agro"
      : "glass-panel dark:border-[#2f4f3f] dark:bg-[#10241b]/90";
  const mapMarkerColor = isBiochar ? "#BA4F14" : projectColor;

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
  const biodigesterMapPanelStyle = !isBiodigester
    ? undefined
    : resolvedTheme === "dark"
      ? { backgroundColor: "rgba(11, 71, 65, 0.97)", borderColor: "#134E4A" }
      : { backgroundColor: "rgba(255, 255, 255, 0.94)", borderColor: "#CCFBF1" };
  const biodigesterPageBg =
    !isBiodigester ? undefined : resolvedTheme === "dark" ? "#040f0e" : "#F0FDFA";
  /** Dark: use analytics bar color (#0B4741) so the strip reads clearly over satellite; avoid near-black + blur reading as “no header”. */
  const biodigesterHeaderShellStyle = !isBiodigester
    ? undefined
    : resolvedTheme === "dark"
      ? {
          backgroundColor: "#0B4741",
          borderBottomColor: "#134E4A",
        }
      : {
          backgroundColor: "rgba(255, 255, 255, 0.92)",
          borderBottomColor: "#CCFBF1",
        };
  const biodigesterLeafletBg =
    !isBiodigester ? undefined : resolvedTheme === "dark" ? "#040f0e" : "#dff5f2";
  const mapOverlayPanelStyle = isBiochar
    ? biocharMapPanelStyle
    : isBiodigester
      ? biodigesterMapPanelStyle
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
  const agroMapUiAccent = useMemo(() => {
    if (!isAgroforestryMap) return projectColor;
    return resolvedTheme === "dark" ? AGRO_MAP_DARK_ACCENT : projectColor;
  }, [isAgroforestryMap, resolvedTheme, projectColor]);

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
          totalUnits:
            typeof s.totalUnits === "number" && Number.isFinite(s.totalUnits)
              ? s.totalUnits
              : typeof s.totalRecords === "number"
                ? s.totalRecords
                : null,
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
    if (projectType !== "varri") {
      setVarriOverviewRecordDots([]);
      return;
    }

    // L0 admin (six districts): one dot per farmer row per district on the overview map
    if (
      varriViewMode === "admin" &&
      drillLevel === 0 &&
      markers.length > 0
    ) {
      const districts = markers
        .map((m) => m.district || m.name)
        .filter(Boolean);
      if (!districts.length) {
        setVarriOverviewRecordDots([]);
        return;
      }
      let cancelled = false;
      setVarriL0DotsHydrating(true);
      Promise.all(districts.map((d) => getVarriFarmerDotsForDistrict(d)))
        .then((chunks) => {
          if (!cancelled) setVarriOverviewRecordDots(chunks.flat());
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
  }, [projectType, varriViewMode, drillLevel, markers, selectedDistrict]);

  useEffect(() => {
    if (projectType !== "agroforestry") {
      setAgroOverviewRecordDots([]);
      return;
    }
    if (drillLevel !== 0 || markers.length === 0) {
      setAgroOverviewRecordDots([]);
      return;
    }
    const districts = markers.map((m) => m.district || m.name).filter(Boolean);
    if (!districts.length) {
      setAgroOverviewRecordDots([]);
      return;
    }
    let cancelled = false;
    setAgroL0DotsHydrating(true);
    promisePool(
      districts.map((d) => () => getAgroforestryFarmerDotsForDistrict(d)),
      5,
    )
      .then((chunks) => {
        if (cancelled) return;
        const flat = chunks.flat();
        // Single setState after fetch; L0 dots draw via Leaflet canvas (see AgroPlantationCanvasDots).
        setAgroOverviewRecordDots(flat);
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
  }, [projectType, drillLevel, markers]);

  useEffect(() => {
    if (projectType !== "biochar") {
      setBiocharOverviewRecordDots([]);
      return;
    }
    if (drillLevel !== 1 || markers.length === 0) {
      setBiocharOverviewRecordDots([]);
      return;
    }
    const taskFns = markers
      .map((m) => m.district || m.name)
      .filter(Boolean)
      .map((d) => () => getBiocharFarmerDotsForDistrict(biocharState || "", d));
    if (!taskFns.length) {
      setBiocharOverviewRecordDots([]);
      return;
    }
    let cancelled = false;
    promisePool(
      taskFns,
      4,
    )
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
    if (!(drillLevel === 0 || drillLevel === 1) || markers.length === 0) {
      setBiodigesterOverviewRecordDots([]);
      return;
    }

    const taskFns = markers.map(
      (m) => () =>
        getBiodigesterFarmerDotsForDistrict(
          m.state || biocharState || "",
          m.district || m.name,
        ),
    );
    let cancelled = false;
    setBiodigesterL1DotsHydrating(true);
    promisePool(taskFns, 5)
      .then((chunks) => {
        if (!cancelled) setBiodigesterOverviewRecordDots(chunks.flat());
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
  }, [projectType, drillLevel, markers, biocharState]);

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
    setFarmers([]);
    if (projectType === "varri") {
      setVarriViewMode("admin");
      setMarkers([]);
      setVarriOverviewRecordDots([]);
      setAgroOverviewRecordDots([]);
      setBiodigesterOverviewRecordDots([]);
      setBiocharOverviewRecordDots([]);
      setVarriDistrictRecordTotal(null);
      setVarriDensityPoints([]);
      setMapCenter([VARRI_TELANGANA_OVERVIEW.lat, VARRI_TELANGANA_OVERVIEW.lng]);
      setMapZoom(VARRI_TELANGANA_OVERVIEW.zoom);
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
        data = await getVarriStatsByDistrict();
      } else if (projectType === "agroforestry") {
        data = await getAgroforestryStatsByDistrict();
      } else if (projectType === "biochar") {
        data = await getBiocharStatsByState();
      } else if (projectType === "biodigester") {
        data = await getBiodigesterStatsByState();
      }
      setMarkers(data || []);
    } catch (error) {
      console.error("Error loading districts:", error);
    } finally {
      setLoading(false);
    }
  };

  // Handle search
  useEffect(() => {
    const doSearch = async () => {
      if (searchQuery.length < 2) {
        setSearchResults([]);
        return;
      }
      setSearching(true);
      try {
        const results = await searchLocations(searchQuery, projectType);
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

  // Handle district click (L0 → L1), or biochar state click (L0 → L1)
  const handleDistrictClick = async (item) => {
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
        const fromMarker = Number(item.total_projects);
        const [villages, countFromApi] = await Promise.all([
          getVarriStatsByVillageAcrossDistrict(dist),
          Number.isFinite(fromMarker) && fromMarker > 0
            ? Promise.resolve(fromMarker)
            : getVarriDistrictTotalCount(dist),
        ]);
        data = villages;
        const total =
          Number.isFinite(fromMarker) && fromMarker > 0 ? fromMarker : countFromApi;
        setVarriDistrictRecordTotal(total > 0 ? total : null);
      } else if (projectType === "agroforestry") {
        setVarriDistrictRecordTotal(null);
        data = await getAgroforestryStatsByBlock(dist);
      }
      setMarkers(data || []);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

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
      const districtAtL1 = selectedDistrict || item.district || item.name;
      if (!districtAtL1) {
        setLoading(false);
        return;
      }
      setSelectedDistrict(districtAtL1);
      const sub = item.subDistrict || item.mandal || item.name;
      setSelectedMandal(sub);
      setSelectedVillage(null);
      try {
        const mandals = await getBiodigesterStatsByMandal(biocharState, districtAtL1);
        if (!Array.isArray(mandals) || mandals.length === 0) {
          // Some districts may not have mandal tags; show all district submissions as dots.
          const records = await getBiodigesterRecordsByDistrict(biocharState, districtAtL1);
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
              districtAtL1,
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
      navigate(`/map/${result.project_type}`);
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
    if (projectType === "varri") {
      const center = MAP_CENTERS.varri;
      setVarriViewMode("density");
      setDrillLevel(0);
      setSelectedDistrict(null);
      setVarriDistrictRecordTotal(null);
      setSelectedMandal(null);
      setSelectedVillage(null);
      setBiocharState(null);
      setMapCenter([center.lat, center.lng]);
      setMapZoom(center.zoom);
      setFarmers([]);
      setMarkers([]);
      setLoading(true);
      getVarriFarmerPointsForDensityMap()
        .then(setVarriDensityPoints)
        .catch(console.error)
        .finally(() => setLoading(false));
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
    setVarriViewMode("admin");
    setDrillLevel(0);
    setSelectedDistrict(null);
    setVarriDistrictRecordTotal(null);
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

  /** L0 sidebar: zoom map to a district hub and buffer (stays on state overview). */
  const focusMapOnVarriDistrict = (item) => {
    const dk = normalizeDistrictKey(item?.district || item?.name || "");
    const rc = projectType === "varri" ? varriL0RingCenterByDistrictKey.get(dk) : null;
    const lat = rc ? Number(rc.lat) : Number(item?.center_lat);
    const lng = rc ? Number(rc.lng) : Number(item?.center_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const n = Number(item?.total_projects) || 0;
    const { outer } =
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
          : varriDistrictBufferRadiiM(n || 1);
    const cosLat = Math.cos((lat * Math.PI) / 180) || 1;
    const spanDeg = (outer * 2.4) / (111320 * cosLat);
    // Higher zoom = closer in (max 14 ≈ village/mandal scale while still seeing district buffer).
    let z = 12;
    if (spanDeg > 0.9) z = 10;
    else if (spanDeg > 0.55) z = 11;
    else if (spanDeg > 0.32) z = 12;
    else if (spanDeg > 0.18) z = 13;
    else z = 14;
    setMapCenter([lat, lng]);
    setMapZoom(Math.min(14, Math.max(9, z)));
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

  /** Open farmer pins for a village from a district-level dot (skips mandal map step). */
  const handleVarriVillageDotDrill = async (dot) => {
    const dist = selectedDistrict || dot.district;
    if (!dist || !dot.mandal || !dot.village) return;
    setLoading(true);
    setSelectedDistrict(dist);
    setSelectedMandal(dot.mandal);
    setSelectedVillage(dot.village);
    setMapCenter([dot.lat, dot.lng]);
    setMapZoom(13);
    setDrillLevel(2);
    try {
      const data = await getVarriFarmersByVillage(dist, dot.mandal, dot.village);
      setFarmers(data || []);
      setMarkers([]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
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

  /** Biodigester L1: dot → village submissions map (skips mandal cluster step), or single record if geo incomplete. */
  const handleBiodigesterDotDrill = async (dot) => {
    const dist = String(dot.district || "").trim();
    const mandal = String(dot.mandal || "").trim();
    const village = String(dot.village || "").trim();
    const st = biocharState;
    if (!st || !dist) return;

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
      handleResetView();
      return;
    }

    if (isDeepDrillMapProject(projectType)) {
      setFarmers([]);
      if (projectType === "biodigester") {
        if (level === 1) {
          setDrillLevel(0);
          setBiocharState(null);
          setSelectedDistrict(null);
          setSelectedMandal(null);
          setSelectedVillage(null);
          const data = await getBiodigesterStatsByState();
          setMarkers(data || []);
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
        setDrillLevel(0);
        setSelectedDistrict(null);
        setSelectedMandal(null);
        setSelectedVillage(null);
        setFarmers([]);
        const data = await getVarriStatsByDistrict();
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

  /** Biochar / Biodigester overview: spread or clamp dots inside active district/state buffers. Varri + Agro use raw coordinates. */
  const stateOverviewDotsForMap = useMemo(() => {
    const biodigesterDistrictView =
      projectType === "biodigester" && (drillLevel === 0 || drillLevel === 1);
    const biocharStateView = projectType === "biochar" && drillLevel === 0;
    const biocharDistrictView = projectType === "biochar" && drillLevel === 1;
    const biocharOverviewView = biocharStateView || biocharDistrictView;
    const rawDots =
      projectType === "varri"
        ? varriOverviewRecordDots
        : projectType === "agroforestry"
          ? agroOverviewRecordDots
          : biocharOverviewView
            ? biocharOverviewRecordDots
            : biodigesterDistrictView
              ? biodigesterOverviewRecordDots
            : [];
    /** Varri L0 admin: show each row at {@link varriLatLngMetaFromRow} coords (real GPS or mandal/district jitter). Do not re-spread around the hub — that looked artificial. */
    const useBufferSpread =
      (biodigesterDistrictView || biocharOverviewView) &&
      markers.length > 0 &&
      rawDots.length > 0;
    if (!useBufferSpread) {
      return rawDots;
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
    markers.forEach((item) => {
      const dname =
        biocharStateView
          ? (item.state || item.name)
          : (item.district || item.name);
      const hubLat = Number(item.center_lat);
      const hubLng = Number(item.center_lng);
      if (!dname || !Number.isFinite(hubLat) || !Number.isFinite(hubLng)) return;
      const outer =
        projectType === "biochar"
          ? getBiocharCoverageRadius(item.total_projects, drillLevel)
          : projectType === "varri"
            ? (varriL0RadiiByDistrictKey.get(normalizeDistrictKey(dname))?.outer ??
              varriDistrictBufferRadiiM(item.total_projects).outer)
            : varriDistrictBufferRadiiM(item.total_projects).outer;
      hubByDistrict.set(normalizeDistrictKey(dname), { hubLat, hubLng, outer });
    });
    return rawDots.map((dot) => {
      const dotKey = normalizeDistrictKey(biocharStateView ? dot.state : dot.district);
      const ctx = hubByDistrict.get(dotKey);
      if (!ctx) return dot;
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
      if (biodigesterDistrictView && dot.fromGps) {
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
  }, [
    projectType,
    drillLevel,
    markers,
    varriL0RadiiByDistrictKey,
    varriOverviewRecordDots,
    agroOverviewRecordDots,
    biodigesterOverviewRecordDots,
    biocharOverviewRecordDots,
  ]);

  if (!isLoggedIn) return null;

  const stateName = MAP_CENTERS[projectType]?.state || "India";
  const fLevel = farmerDrillLevel(projectType);
  const showDeepDrillStateLayer =
    isDeepDrillMapProject(projectType) &&
    drillLevel === 0;
  const showDistrictRingsWithCanvasDots =
    (projectType === "varri" && drillLevel === 0 && varriViewMode === "admin") ||
    (projectType === "agroforestry" && drillLevel === 0) ||
    (projectType === "biochar" && drillLevel === 1) ||
    (projectType === "biodigester" && (drillLevel === 0 || drillLevel === 1));
  const showVarriDensityLayer =
    projectType === "varri" &&
    varriViewMode === "density" &&
    drillLevel === 0;
  /** Initial overview loader for map projects; hide once cluster markers are ready. */
  const overviewMapLoading =
    drillLevel < fLevel &&
    loading &&
    markers.length === 0 &&
    (projectType !== "varri" || varriViewMode === "admin");
  const overviewLoadingLabel =
    projectType === "varri"
      ? "Loading Varri districts..."
      : projectType === "agroforestry"
        ? "Loading Agroforestry districts..."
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
      : (projectType === "biochar" || projectType === "biodigester") && drillLevel === 0
        ? null
      : projectType === "biochar" && drillLevel === 1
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

  const handleBiocharCoverageClick = (event, fallbackItem) => {
    const clickLat = event?.latlng?.lat;
    const clickLng = event?.latlng?.lng;
    const nearest = pickNearestMarkerByLatLng(markers, clickLat, clickLng);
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
                  : projectType === "varri" || projectType === "agroforestry"
                    ? `${farmer.land_area} acres`
                    : `${farmer.land_area} ha`}
            </span>
          </div>
        </div>
        <Button
          size="sm"
          className="w-full mt-3 text-xs"
          style={{ backgroundColor: agroMapUiAccent }}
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
          : isBiochar || isBiodigester
            ? ""
            : `bg-[#F5F7F2] dark:bg-[#0b1712]`
      }`}
      style={
        isBiochar
          ? { backgroundColor: biocharPageBg }
          : isBiodigester
            ? { backgroundColor: biodigesterPageBg }
            : undefined
      }
      data-testid="map-view"
    >
      {/* Header — agro & biochar use inline dark fills so they match insights pages regardless of utility order. */}
      <header
        className={`z-50 border-b ${
          isBiodigester
            ? "backdrop-blur-sm dark:!bg-[#0B4741] dark:border-[#134E4A]"
            : "backdrop-blur-md"
        } ${
          isAgroforestryMap && !isBiochar
            ? "border-[#c5ddcc] dark:border-[#30551F]"
            : isBiochar
              ? ""
              : isBiodigester
                ? ""
                : "border-[#E1F2E6] bg-white dark:border-[#274236] dark:bg-[#0f1f18]"
        }`}
        style={
          isAgroforestryMap && !isBiochar
            ? {
                backgroundColor:
                  resolvedTheme === "dark" ? "#223A18" : "rgba(255, 255, 255, 0.96)",
                borderBottomColor:
                  resolvedTheme === "dark" ? "#30551F" : "#c5ddcc",
              }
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
                    ? "dark:text-[#CCFBF1] dark:hover:bg-[#0B4741]/55"
                    : "dark:text-[#dcf8e9] dark:hover:bg-[#173227]"
              }`}
              data-testid="back-to-dashboard"
            >
              <Home className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden />
            {/* Breadcrumb: India → District → Mandal → Village (Varri) */}
            <div className="flex items-center text-sm flex-wrap gap-y-1">
              <button
                type="button"
                onClick={() => handleBreadcrumbClick(0)}
                className="font-medium hover:text-[#1A4D2E]"
                style={{ color: agroMapUiAccent }}
                title="Country · density overview"
              >
                {stateName}
              </button>
              {projectType === "varri" && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                    State
                  </span>
                  <button
                    type="button"
                    onClick={goVarriStateDistrictOverview}
                    className="font-medium hover:text-[#1A4D2E] dark:hover:text-[#9ce9c1]"
                    style={{ color: agroMapUiAccent }}
                    title="Telangana · district map (radii & villages)"
                  >
                    {VARRI_REGION_STATE}
                  </button>
                </>
              )}
              {projectType === "agroforestry" && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <span className="text-xs text-slate-500 dark:text-slate-400 mr-1 shrink-0">
                    State
                  </span>
                  <button
                    type="button"
                    onClick={goAgroStateDistrictOverview}
                    className="font-medium hover:text-[#1A4D2E] dark:hover:text-[#9ce9c1]"
                    style={{ color: agroMapUiAccent }}
                    title="Karnataka · district map (coconut plantations)"
                  >
                    {AGROFORESTRY_REGION_STATE}
                  </button>
                </>
              )}
              {showDeepStateCrumb && (
                <>
                  <ChevronRight className="w-4 h-4 mx-1 text-slate-400 dark:text-slate-300 shrink-0" />
                  <button
                    type="button"
                    onClick={() => handleBreadcrumbClick(1)}
                    className="font-medium hover:text-[#1A4D2E]"
                    style={{ color: agroMapUiAccent }}
                  >
                    {biocharState}
                  </button>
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
                    className="font-medium hover:text-[#1A4D2E]"
                    style={{ color: agroMapUiAccent }}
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
                    className="font-medium hover:text-[#1A4D2E]"
                    style={{ color: agroMapUiAccent }}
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
                    className="font-medium hover:text-[#1A4D2E]"
                    style={{ color: agroMapUiAccent }}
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
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  className={`rounded-xl ${
                    isBiochar
                      ? "dark:border-[#5a2b18] dark:text-[#f5dcc0]"
                      : isBiodigester
                        ? "dark:border-[#134E4A] dark:text-[#CCFBF1]"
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
                : undefined
          }
          zoomControl={false}
          maxZoom={22}
          preferCanvas
        >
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
          <VarriDistrictRadiusHover
            active={
              !showVarriDensityLayer &&
              (((projectType === "varri" && varriViewMode === "admin") &&
                drillLevel === 0) ||
                (projectType === "agroforestry" && drillLevel === 0) ||
                (projectType === "biodigester" && drillLevel === 0))
            }
            markers={markers}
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
                  const coverageColor = getBiocharCoverageColor(index);
                  const coverageRadius = getBiocharCoverageRadius(
                    item.total_projects,
                    drillLevel,
                  );

                  return (
                    <React.Fragment key={`${name}-${index}`}>
                      <Circle
                        center={[lat, lng]}
                        radius={coverageRadius}
                        pathOptions={{
                          color: coverageColor,
                          fillColor: coverageColor,
                          fillOpacity: 0.22,
                          weight: 3,
                        }}
                        eventHandlers={{
                          click: (e) => handleBiocharCoverageClick(e, item),
                        }}
                      >
                        <Tooltip direction="top" offset={[0, -6]} opacity={1} sticky>
                          <div className="min-w-[130px] px-0.5 py-0.5">
                            <div className="text-xs font-semibold leading-tight text-[#2c1810]">
                              {name}
                            </div>
                            <div className="mt-1 text-[11px] tabular-nums font-medium text-[#5c3d2e]">
                              {projectType === "biochar" ? (
                                <>
                                  {Number(item.total_projects ?? 0).toLocaleString()} T
                                  <span className="font-normal text-[#6b5348]">
                                    {" "}
                                    net weight
                                  </span>
                                </>
                              ) : (
                                <>
                                  {Number(item.total_projects ?? 0).toLocaleString()}{" "}
                                  <span className="font-normal">submissions</span>
                                </>
                              )}
                            </div>
                          </div>
                        </Tooltip>
                        <Popup>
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
                              <div className="flex justify-between">
                                <span className="text-slate-500">Coverage radius:</span>
                                <span className="font-medium">
                                  {(coverageRadius / 1000).toFixed(1)} km
                                </span>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              className="w-full mt-3 text-xs"
                              style={{ backgroundColor: agroMapUiAccent }}
                              onClick={() => drillIntoMarker(item)}
                            >
                              Drill Down
                            </Button>
                          </div>
                        </Popup>
                      </Circle>
                      <Marker
                        position={[lat, lng]}
                        icon={createCustomIcon(coverageColor)}
                        eventHandlers={{ click: () => drillIntoMarker(item) }}
                      />
                    </React.Fragment>
                  );
                })}
              </>
            ) : showDistrictRingsWithCanvasDots ? (
              <>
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

                  const dkey = normalizeDistrictKey(item.district || item.name || "");
                  const varriRc =
                    projectType === "varri" ? varriL0RingCenterByDistrictKey.get(dkey) : null;
                  const ringLat = varriRc ? varriRc.lat : lat;
                  const ringLng = varriRc ? varriRc.lng : lng;

                  const { inner, mid, outer } =
                    projectType === "biochar"
                      ? (() => {
                          const outerR = getBiocharCoverageRadius(item.total_projects, drillLevel);
                          return {
                            inner: Math.round(outerR * 0.42),
                            mid: Math.round(outerR * 0.7),
                            outer: outerR,
                          };
                        })()
                      : projectType === "varri"
                        ? (varriL0RadiiByDistrictKey.get(dkey) ??
                          varriDistrictBufferRadiiM(item.total_projects))
                        : projectType === "agroforestry"
                          ? agroDistrictBufferRadiiM(item.total_projects, item.district || item.name || "")
                          : varriDistrictBufferRadiiM(item.total_projects);

                  const districtPopupInner = () => (
                    <div className="p-2 min-w-[200px]">
                      <h4 className="font-semibold text-[#123220] dark:text-[#e8fff2] mb-2">{name}</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 dark:text-slate-400">Records:</span>
                          <span className="font-semibold tabular-nums text-right text-slate-800 dark:text-slate-100">
                            {Number(item.total_projects || 0).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2 items-start">
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">Buffer radii:</span>
                          <span className="font-medium text-right text-xs leading-snug text-slate-800 dark:text-slate-100">
                            Inner {(inner / 1000).toFixed(1)} km · Mid{" "}
                            {(mid / 1000).toFixed(1)} km · Outer {(outer / 1000).toFixed(1)}{" "}
                            km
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
                              {projectType === "agroforestry" ? "acres" : "ha"}
                            </span>
                          </div>
                        )}
                      </div>
                      {projectType === "agroforestry" ? (
                        <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                          Click any green plantation dot on the map to open that village or record (same idea
                          as Varri). Use the sidebar to zoom a district hub.
                        </p>
                      ) : projectType === "biodigester" ? (
                        <p className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                          Click any dot to jump to that village’s submissions. Rows without mandal/village open
                          the record sheet directly.
                        </p>
                      ) : (
                        <Button
                          size="sm"
                          className="w-full mt-3 text-xs"
                          style={{ backgroundColor: agroMapUiAccent }}
                          onClick={() => drillIntoMarker(item)}
                        >
                          Drill Down
                        </Button>
                      )}
                    </div>
                  );

                  return (
                    <React.Fragment key={`${name}-${index}`}>
                      {/* Visual buffers (non-interactive so one layer can capture radius clicks) */}
                      <Circle
                        center={[ringLat, ringLng]}
                        radius={outer}
                        pathOptions={{
                          color: "#1565c0",
                          fillColor: "#1e88e5",
                          fillOpacity: 0.22,
                          weight: 1,
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={[ringLat, ringLng]}
                        radius={mid}
                        pathOptions={{
                          color: "#558b2f",
                          fillColor: "#689f38",
                          fillOpacity: 0.3,
                          weight: 1,
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={[ringLat, ringLng]}
                        radius={inner}
                        pathOptions={{
                          color: "#7cb342",
                          fillColor: "#aed581",
                          fillOpacity: 0.38,
                          weight: 1,
                          interactive: false,
                        }}
                      />
                      <Circle
                        center={[ringLat, ringLng]}
                        radius={outer}
                        pathOptions={{
                          stroke: false,
                          fillColor: "#000000",
                          fillOpacity: 0.012,
                          weight: 0,
                        }}
                      >
                        <Popup>{districtPopupInner()}</Popup>
                      </Circle>
                      <CircleMarker
                        center={[ringLat, ringLng]}
                        radius={7}
                        pathOptions={{
                          color: "#ffffff",
                          fillColor: "#c62828",
                          fillOpacity: 0.95,
                          weight: 3,
                        }}
                      >
                        <Popup>{districtPopupInner()}</Popup>
                      </CircleMarker>
                    </React.Fragment>
                  );
                })}
                {projectType === "varri" && (
                  <VarriFarmerCanvasDots
                    dots={stateOverviewDotsForMap}
                    onVillageDrill={handleVarriVillageDotDrill}
                    fillColor="#4fc5a4"
                    fillOpacity={0.32}
                    dotRadius={4.2}
                    strokeColor="#ffffff"
                    strokeWidth={2}
                  />
                )}
                {projectType === "agroforestry" && (
                  <AgroPlantationCanvasDots
                    dots={stateOverviewDotsForMap}
                    onDrill={handleAgroDotDrill}
                  />
                )}
                {projectType === "biodigester" && (
                  <VarriFarmerCanvasDots
                    dots={stateOverviewDotsForMap}
                    onVillageDrill={handleBiodigesterDotDrill}
                    fillColor="#14b8a6"
                    dotRadius={4.6}
                  />
                )}
                {projectType === "biochar" && drillLevel === 1 && (
                  <VarriFarmerCanvasDots
                    dots={stateOverviewDotsForMap}
                    onVillageDrill={handleBiocharOverviewDotDrill}
                    fillColor="#EF8220"
                    dotRadius={4.8}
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
                              style={{ backgroundColor: agroMapUiAccent }}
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
              <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 ${isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "dark:text-slate-300"}`} />
              <Input
                placeholder="Search district, block, village..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`pl-10 rounded-xl bg-white/80 ${
                  isAgroforestryMap && !isBiochar
                    ? "border-[#b8d4c4] text-[#123220] placeholder:text-slate-500 dark:bg-[#223A18] dark:border-[rgba(160,219,123,0.22)] dark:text-[#F2FAEB] dark:placeholder:text-[#C5EAAC]"
                    : isBiochar
                      ? biocharDarkInput
                      : isBiodigester
                        ? biodigesterDarkInput
                        : "dark:bg-[#10251c] dark:border-[#355848] dark:text-[#e6fff2] dark:placeholder:text-slate-400"
                }`}
                data-testid="map-search-input"
              />
              {searching && (
                <Loader2 className={`absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 ${isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "dark:text-slate-300"} animate-spin`} />
              )}
              {searchResults.length > 0 && (
                <Card className={`absolute top-full left-0 right-0 mt-2 rounded-xl overflow-hidden shadow-lg z-[100] bg-white ${
                  isBiochar
                    ? "dark:bg-[#1a0f09] dark:border-[#5a2b18]"
                    : isBiodigester
                      ? "dark:bg-[#06332f] dark:border-[#134E4A]"
                      : isAgroforestryMap
                        ? "dark:bg-[#223A18] dark:border-[rgba(160,219,123,0.22)]"
                        : "dark:bg-[#0f221a] dark:border-[#355848]"
                }`}>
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
                              : isAgroforestryMap
                                ? "dark:hover:bg-[#30551F] dark:border-[rgba(160,219,123,0.15)]"
                                : "dark:hover:bg-[#183428] dark:border-[#2d4b3d]"
                        }`}
                      >
                        <MapPin className="w-4 h-4" style={{ color: agroMapUiAccent }} />
                        <div>
                          <p className="font-medium text-[#123220] dark:text-[#e8fff2]">{result.name}</p>
                      <p className={`text-xs text-slate-500 capitalize ${isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "dark:text-slate-300"}`}>{result.type}</p>
                        </div>
                      </button>
                    ))}
                  </ScrollArea>
                </Card>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Filter className={`w-4 h-4 text-slate-500 ${isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "dark:text-slate-300"}`} />
                <span className="text-sm font-medium text-[#123220] dark:text-[#e8fff2]">Project Type</span>
              </div>

              <Select
                value={projectType}
                onValueChange={(v) => navigate(`/map/${v}`)}
              >
                <SelectTrigger
                  className={`rounded-xl ${
                    isAgroforestryMap && !isBiochar
                      ? "border-[#b8d4c4] text-[#123220] dark:bg-[#223A18] dark:border-[rgba(160,219,123,0.22)] dark:text-[#F2FAEB]"
                      : isBiochar
                        ? biocharDarkInput
                        : isBiodigester
                          ? biodigesterDarkInput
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
                        : isAgroforestryMap
                          ? "dark:bg-[#223A18] dark:border-[rgba(160,219,123,0.22)] dark:text-[#F2FAEB]"
                          : "dark:bg-[#10251c] dark:border-[#355848] dark:text-[#e6fff2]"
                  }
                >
                  <SelectItem value="varri">
                    <div className="flex items-center gap-2">
                      <Wheat className="w-4 h-4 text-green-600" />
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
                    Biodigester - submissions map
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
            drillLevel === 0)) && (
          <div className="absolute top-4 right-4 z-10">
            <Button
              onClick={handleResetView}
              className={`bg-white hover:bg-[#E1F2E6] rounded-xl shadow-lg dark:border ${
                isBiochar
                  ? "text-[#1A4D2E] dark:bg-[#1a0f09] dark:hover:bg-[#2a150d] dark:text-[#f5dcc0] dark:border-[#5a2b18]"
                  : isBiodigester
                    ? "text-[#0D9488] dark:bg-[#06332f] dark:hover:bg-[#0a4a44] dark:text-[#CCFBF1] dark:border-[#134E4A]"
                    : isAgroforestryMap
                      ? "text-[#1A4D2E] dark:bg-[#223A18] dark:hover:bg-[#30551F] dark:text-[#7FC952] dark:border-[rgba(160,219,123,0.22)]"
                      : "text-[#1A4D2E] dark:bg-[#0f241b] dark:hover:bg-[#173227] dark:text-[#9ce9c1] dark:border-[#2f4f3f]"
              }`}
              data-testid="reset-view-btn"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Reset to {projectType === "varri" ? "density overview" : stateName}
            </Button>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-4 right-4 z-10">
          <Card
            className={`${mapOverlayCardClass} rounded-2xl p-4 shadow-xl`}
            style={mapOverlayPanelStyle}
          >
            <div className="flex items-center gap-2 mb-2">
              {projectType === "varri" ? (
                <Wheat className="w-5 h-5 text-green-600" />
              ) : projectType === "biochar" ? (
                <Flame className="w-5 h-5 text-amber-800" />
              ) : projectType === "biodigester" ? (
                <Droplets className="w-5 h-5 text-teal-600" />
              ) : (
                <Trees className="w-5 h-5" style={{ color: agroMapUiAccent }} />
              )}
              <span className="text-sm font-semibold text-[#123220] dark:text-[#e8fff2]">
                {projectConfig?.fullName || "Project"}
              </span>
            </div>
            <p className={`text-xs text-slate-500 ${isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "dark:text-slate-300"}`}>
              {projectType === "biodigester" && drillLevel >= 1 && selectedDistrict && biocharState
                ? `${selectedDistrict} · ${biocharState}`
                : projectType === "biodigester" && drillLevel >= 1 && biocharState
                  ? biocharState
                  : stateName}
            </p>
            {((projectType === "varri" &&
              !showVarriDensityLayer &&
              drillLevel === 0) ||
              (projectType === "agroforestry" && drillLevel === 0) ||
              (projectType === "biodigester" && drillLevel === 0)) && (
                <div
                  className={`mt-3 pt-2 border-t border-slate-200/80 space-y-2 ${
                    projectType === "agroforestry"
                      ? "dark:border-[rgba(160,219,123,0.22)]"
                      : projectType === "biodigester"
                        ? "dark:border-[#134E4A]"
                        : "dark:border-[#2f4f3f]"
                  }`}
                >
                  <p
                    className={`text-[10px] uppercase tracking-wide ${isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                  >
                    District coverage
                  </p>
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
                    <span>Inner / mid / outer radius (size ∝ records)</span>
                  </div>
                </div>
              )}
            {showDeepDrillStateLayer && (
              <div
                className={`mt-3 pt-2 border-t border-slate-200/80 space-y-2 ${
                  isBiochar
                    ? "dark:border-[#4a2415]"
                    : isBiodigester
                      ? "dark:border-[#134E4A]"
                      : "dark:border-[#2f4f3f]"
                }`}
              >
                <p
                  className={`text-[10px] uppercase tracking-wide ${
                    isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  State coverage
                </p>
                <div
                  className={`flex items-center gap-2 text-[10px] ${
                    isBiochar ? biocharDarkText : isBiodigester ? biodigesterDarkText : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <span
                    className="shrink-0 h-3 w-3 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: isBiochar ? "#BA4F14" : agroMapUiAccent }}
                  />
                  <span>Center hub (state centroid)</span>
                </div>
                <div
                  className={`flex items-center gap-2 text-[10px] ${
                    isBiochar ? biocharDarkText : isBiodigester ? biodigesterDarkText : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <span
                    className="shrink-0 h-3 w-8 rounded-full border border-slate-300/60 dark:border-slate-500 opacity-90"
                    style={{
                      background: isBiochar
                        ? "linear-gradient(90deg, #C84C3A55, #238C7A55, #7D5DB355)"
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
                    isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  Tap a circle or hub to drill into districts in that state.
                </p>
              </div>
            )}
            {projectType === "agroforestry" && drillLevel >= fLevel && (
              <div className="mt-3 pt-2 border-t border-slate-200/80 dark:border-[#2f4f3f] space-y-1">
                <p
                  className={`text-[10px] uppercase tracking-wide ${isBiochar ? biocharDarkMuted : isBiodigester ? biodigesterDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                >
                  Mapped land (village)
                </p>
              </div>
            )}
          </Card>
        </div>

        {/* Stats Panel */}
        <div className="absolute bottom-4 left-4 z-10">
          <Card
            className={`${mapOverlayCardClass} rounded-2xl p-4 shadow-xl min-w-[200px]`}
            style={mapOverlayPanelStyle}
          >
            {projectType === "varri" && (
              drillLevel === 0 ? (
                <div className="mb-3 rounded-xl border border-[#cde8d8] bg-white/90 dark:border-[#2f4f3f] dark:bg-[#0c1814]/95 overflow-hidden">
                  <div className="grid grid-cols-3 text-center">
                    {["Total Area (acres)", "Total Farmers", "Total Villages"].map((label) => (
                      <div key={label} className="px-1.5 py-2 text-[10px] sm:text-[11px] font-medium text-white bg-[#1f6625] border-r border-[#d9e9de] dark:border-[#2f4f3f] last:border-r-0">
                        {label}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 border-t border-[#d9e9de] dark:border-[#2f4f3f] text-center bg-[#f3f7f4] dark:bg-[#13261b]">
                    <div className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold text-[#2c3e50] dark:text-[#d9f4e3] border-r border-[#d9e9de] dark:border-[#2f4f3f]">
                      {varriOverviewStats?.totalAreaAcres != null
                        ? Number(varriOverviewStats.totalAreaAcres).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : "—"}
                    </div>
                    <div className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold text-[#2c3e50] dark:text-[#d9f4e3] border-r border-[#d9e9de] dark:border-[#2f4f3f]">
                      {varriOverviewStats?.totalFarmers != null
                        ? Number(varriOverviewStats.totalFarmers).toLocaleString()
                        : "—"}
                    </div>
                    <div className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold text-[#2c3e50] dark:text-[#d9f4e3]">
                      {varriOverviewStats?.totalVillages != null
                        ? Number(varriOverviewStats.totalVillages).toLocaleString()
                        : "—"}
                    </div>
                  </div>
                  {varriViewMode === "admin" && varriL0DotsHydrating && (
                    <p className="px-3 py-2 text-left text-[10px] leading-snug text-slate-500 dark:text-slate-400 border-t border-[#d9e9de] dark:border-[#2f4f3f]">
                      Loading farmer locations…
                    </p>
                  )}
                </div>
              ) : (
                <div
                  className={`mb-3 rounded-xl px-3 py-3 text-center border ${isBiochar ? "border-[#5a2b18] bg-[#1a0f09]/90" : "border-[#cde8d8] bg-white/90 dark:border-[#2f4f3f] dark:bg-[#0c1814]/95"}`}
                >
                  <div
                    className="text-2xl sm:text-[1.65rem] font-bold tabular-nums tracking-tight"
                    style={{ color: agroMapUiAccent }}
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
                      style={{ color: agroMapUiAccent }}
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
                  {agroL0DotsHydrating && (
                    <p className="px-3 py-2 text-left text-[10px] leading-snug text-slate-500 dark:text-slate-400 border-t border-[#C5EAAC] dark:border-[rgba(160,219,123,0.22)]">
                      Loading plantation locations…
                    </p>
                  )}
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
                    style={{ color: agroMapUiAccent }}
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
                </div>
              ))}
            {projectType === "biochar" && drillLevel === 0 && (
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
                    style={{ color: agroMapUiAccent }}
                  >
                    {biocharL0Kpis?.totalTons != null
                      ? Number(biocharL0Kpis.totalTons).toLocaleString()
                      : biocharTotalCount != null
                        ? biocharTotalCount.toLocaleString()
                        : deepDrillL0MarkersTotal != null
                          ? deepDrillL0MarkersTotal.toLocaleString()
                          : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#f39e44] border-r border-[#4a2415] dark:border-[#5a2b18] dark:text-[#f6b36e]"
                    style={{ color: agroMapUiAccent }}
                  >
                    {biocharL0Kpis?.totalFarmers != null
                      ? Number(biocharL0Kpis.totalFarmers).toLocaleString()
                      : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#f39e44] dark:text-[#f6b36e]"
                    style={{ color: agroMapUiAccent }}
                  >
                    {biocharL0Kpis?.totalClusters != null
                      ? Number(biocharL0Kpis.totalClusters).toLocaleString()
                      : "—"}
                  </div>
                </div>
                {!loading &&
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
              </div>
            )}
            {projectType === "biodigester" && drillLevel === 0 && (
              <div className="mb-3 rounded-xl border border-[#99f6e4] bg-white/90 dark:border-[#134E4A] dark:bg-[#0B4741]/95 overflow-hidden">
                <div className="grid grid-cols-3 text-center">
                  {["Total Units", "Total Farmers", "Total Villages"].map((label) => (
                    <div
                      key={label}
                      className="px-1.5 py-2 text-[10px] sm:text-[11px] font-medium text-white bg-[#0D9488] border-r border-[#CCFBF1] dark:bg-[#0F766E] dark:border-[#134E4A] last:border-r-0"
                    >
                      {label}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 border-t border-[#99f6e4] dark:border-[#134E4A] text-center bg-[#ecfdf5] dark:bg-[#042f2e]">
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#115E59] border-r border-[#99f6e4] dark:border-[#134E4A] dark:text-[#CCFBF1]"
                    style={{ color: agroMapUiAccent }}
                  >
                    {biodigesterL0Kpis?.totalUnits != null
                      ? Number(biodigesterL0Kpis.totalUnits).toLocaleString()
                      : biodigesterTotalCount != null
                        ? biodigesterTotalCount.toLocaleString()
                        : deepDrillL0MarkersTotal != null
                          ? deepDrillL0MarkersTotal.toLocaleString()
                          : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#115E59] border-r border-[#99f6e4] dark:border-[#134E4A] dark:text-[#CCFBF1]"
                    style={{ color: agroMapUiAccent }}
                  >
                    {biodigesterL0Kpis?.totalFarmers != null
                      ? Number(biodigesterL0Kpis.totalFarmers).toLocaleString()
                      : "—"}
                  </div>
                  <div
                    className="px-1.5 py-2 text-[11px] sm:text-xs font-semibold tabular-nums text-[#115E59] dark:text-[#CCFBF1]"
                    style={{ color: agroMapUiAccent }}
                  >
                    {biodigesterL0Kpis?.totalVillages != null
                      ? Number(biodigesterL0Kpis.totalVillages).toLocaleString()
                      : "—"}
                  </div>
                </div>
              </div>
            )}
            {statsPanelTitle ? (
              <h4 className="text-sm font-semibold text-[#123220] dark:text-[#e8fff2] mb-3">
                {statsPanelTitle}
              </h4>
            ) : null}
            <div className="space-y-2 text-sm">
              {!showVarriDensityLayer && (
                <>
                  {projectType === "varri" && drillLevel === 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-300">State:</span>
                        <span className="font-semibold" style={{ color: agroMapUiAccent }}>
                          {VARRI_REGION_STATE}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f]">
                        <div
                          className={`text-[11px] uppercase tracking-wide mb-1 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Districts ({varriL0DistrictRows.length})
                        </div>
                        <p
                          className={`text-[10px] leading-snug mb-2 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Click a district or{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          to zoom the map.
                        </p>
                        <ul className="space-y-1">
                          {varriL0DistrictRows.map((m) => {
                            const dname = m.district || m.name;
                            return (
                              <li
                                key={dname || String(m.center_lat)}
                                className="flex items-stretch justify-between gap-2 rounded-lg text-xs border border-transparent hover:border-slate-200/80 dark:hover:border-[#355848] hover:bg-slate-50/90 dark:hover:bg-[#142820]/80"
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
                                  style={{ color: agroMapUiAccent }}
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
                        <span className="font-semibold" style={{ color: agroMapUiAccent }}>
                          {AGROFORESTRY_REGION_STATE}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f]">
                        <div
                          className={`text-[11px] uppercase tracking-wide mb-1 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Districts ({markers.length})
                        </div>
                        <p
                          className={`text-[10px] leading-snug mb-2 ${isBiochar ? biocharDarkMuted : "text-slate-500 dark:text-slate-400"}`}
                        >
                          Click a district or{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          to zoom the map.
                        </p>
                        <ul className="space-y-1">
                          {markers.map((m) => {
                            const dname = m.district || m.name;
                            return (
                              <li
                                key={dname || String(m.center_lat)}
                                className="flex items-stretch justify-between gap-2 rounded-lg text-xs border border-transparent hover:border-slate-200/80 dark:hover:border-[#355848] hover:bg-slate-50/90 dark:hover:bg-[#142820]/80"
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
                                  style={{ color: agroMapUiAccent }}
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
                  {projectType === "biodigester" && drillLevel === 0 && !showDeepDrillStateLayer && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-300">Region:</span>
                        <span className="font-semibold" style={{ color: agroMapUiAccent }}>
                          {BIOCHAR_REGION_LABEL}
                        </span>
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f]">
                        <div className="text-[11px] uppercase tracking-wide mb-1 text-slate-500 dark:text-slate-400">
                          Districts ({markers.length})
                        </div>
                        <p className="text-[10px] leading-snug mb-2 text-slate-500 dark:text-slate-400">
                          Click a district or{" "}
                          <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                          to zoom the map.
                        </p>
                        {biodigesterL1DotsHydrating && (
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
                                  style={{ color: agroMapUiAccent }}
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
                    !selectedDistrict && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-slate-500 dark:text-slate-300">State:</span>
                          <span className="font-semibold" style={{ color: agroMapUiAccent }}>
                            {biocharState}
                          </span>
                        </div>
                        <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f]">
                          <div className="text-[11px] uppercase tracking-wide mb-1 text-slate-500 dark:text-slate-400">
                            Districts ({markers.length})
                          </div>
                          <p className="text-[10px] leading-snug mb-2 text-slate-500 dark:text-slate-400">
                            Click a district or{" "}
                            <ZoomIn className="inline-block h-3 w-3 align-text-bottom opacity-80" aria-hidden />{" "}
                            to zoom the map.
                          </p>
                          {biodigesterL1DotsHydrating && (
                            <p className="mb-2 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                              Plotting submission dots…
                            </p>
                          )}
                          <ul className="space-y-1">
                            {markers.map((m) => {
                              const dname = m.district || m.name;
                              return (
                                <li
                                  key={dname || String(m.center_lat)}
                                  className="flex items-stretch justify-between gap-2 rounded-lg text-xs border border-transparent hover:border-slate-200/80 dark:hover:border-[#355848] hover:bg-slate-50/90 dark:hover:bg-[#142820]/80"
                                >
                                  <button
                                    type="button"
                                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded-l-lg py-1.5 pl-1.5 pr-1 text-left text-slate-700 outline-none ring-offset-2 transition hover:text-[#123220] focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:text-slate-200 dark:hover:text-[#e8fff2] dark:ring-offset-[#0c1814]"
                                    onClick={() => focusMapOnVarriDistrict(m)}
                                    title={`Zoom map to ${dname}`}
                                  >
                                    <ZoomIn className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                                    <span className="truncate font-medium">{dname}</span>
                                  </button>
                                  <button
                                    type="button"
                                    className="flex shrink-0 items-center rounded-r-lg px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:hover:bg-[#1a2e24] dark:ring-offset-[#0c1814]"
                                    style={{ color: agroMapUiAccent }}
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
                  {projectType === "biochar" &&
                    drillLevel === 1 &&
                    biocharState &&
                    !selectedDistrict && (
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
                            style={{ color: agroMapUiAccent }}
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
                            style={{ color: agroMapUiAccent }}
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
                                      className={`flex min-w-0 flex-1 items-center gap-1.5 rounded-l-xl py-1.5 pl-1.5 pr-1 text-left outline-none ring-offset-2 transition focus-visible:ring-2 dark:ring-offset-[#0c1814] ${
                                        isBiochar
                                          ? "text-slate-200 focus-visible:ring-amber-700/40 dark:text-[#f5dcc0] dark:hover:text-[#FDEFD7]"
                                          : "text-slate-700 hover:text-[#123220] focus-visible:ring-[#1A4D2E]/40 dark:text-slate-200 dark:hover:text-[#e8fff2]"
                                      }`}
                                      onClick={() => {
                                        setBiocharL1ListHighlightKey(rowKey);
                                        focusMapOnVarriDistrict(m);
                                      }}
                                      title={`Zoom map to ${dname}`}
                                    >
                                      <Search className="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden />
                                      <span className="truncate font-medium">{dname}</span>
                                    </button>
                                    <button
                                      type="button"
                                      className={`flex shrink-0 items-center rounded-r-xl px-2 py-1.5 font-semibold tabular-nums outline-none ring-offset-2 transition dark:ring-offset-[#0c1814] ${
                                        isBiochar
                                          ? "focus-visible:ring-2 focus-visible:ring-amber-700/40 dark:hover:bg-[#2a150d]"
                                          : "hover:bg-white/80 focus-visible:ring-2 focus-visible:ring-[#1A4D2E]/40 dark:hover:bg-[#1a2e24]"
                                      }`}
                                      style={{ color: agroMapUiAccent }}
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
                        <span className="font-semibold" style={{ color: agroMapUiAccent }}>
                          {BIOCHAR_REGION_LABEL}
                        </span>
                      </div>
                      <div
                        className={`mt-3 pt-3 border-t border-slate-200/70 ${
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
                          to zoom the map. Values are in tons.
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
                                  style={{ color: agroMapUiAccent }}
                                  onClick={() => focusMapOnBiocharState(m)}
                                  title={`Zoom map to ${sname}`}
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
                  {projectType === "biodigester" && drillLevel === 1 && biocharState && selectedDistrict && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-500 dark:text-slate-300">District:</span>
                        <span className="font-semibold truncate text-right max-w-[58%]" style={{ color: agroMapUiAccent }}>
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
                                  style={{ color: agroMapUiAccent }}
                                  onClick={() => focusMapOnVarriDistrict(m)}
                                  title={`Zoom map to ${mname}`}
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
                  {!(
                    (projectType === "varri" && drillLevel === 0) ||
                    (projectType === "agroforestry" && drillLevel === 0) ||
                    showDeepDrillStateLayer ||
                    (projectType === "biodigester" && drillLevel === 0) ||
                    (projectType === "biodigester" && drillLevel === 1) ||
                    (projectType === "biochar" &&
                      drillLevel === 1 &&
                      biocharState &&
                      !selectedDistrict)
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
                    <span className="font-semibold" style={{ color: agroMapUiAccent }}>
                      {drillLevel < fLevel ? markers.length : farmers.length}
                    </span>
                  </div>
                  )}
                  {drillLevel < fLevel &&
                    markers.length > 0 &&
                    !(projectType === "varri" && drillLevel === 1) &&
                    !(projectType === "varri" && drillLevel === 0) &&
                    !(projectType === "agroforestry" && drillLevel === 0) &&
                    !(projectType === "biodigester" && drillLevel === 0) &&
                    !(projectType === "biodigester" && drillLevel === 1) &&
                    !(
                      projectType === "biochar" &&
                      drillLevel === 1 &&
                      biocharState &&
                      !selectedDistrict
                    ) &&
                    !showDeepDrillStateLayer && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-300">Total Records:</span>
                      <span className="font-semibold" style={{ color: agroMapUiAccent }}>
                        {markers.reduce((sum, m) => sum + (m.total_projects || 0), 0).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {projectType === "varri" && drillLevel === 1 && (
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-300">District records:</span>
                      <span
                        className="font-semibold tabular-nums"
                        style={{ color: agroMapUiAccent }}
                      >
                        {varriDistrictRecordTotal != null
                          ? varriDistrictRecordTotal.toLocaleString()
                          : "—"}
                      </span>
                    </div>
                  )}
                </>
              )}
              {projectType === "biochar" && drillLevel >= fLevel && (
                <>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-300">RBP ID:</span>
                    <span className="font-semibold text-right" style={{ color: agroMapUiAccent }}>
                      {selectedFarmer?.rbp_id || "—"}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-300">Procurement ID:</span>
                    <span className="font-semibold text-right" style={{ color: agroMapUiAccent }}>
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
                        <span className="font-semibold text-right text-xs leading-snug" style={{ color: agroMapUiAccent }}>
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
              : isBiodigester
                ? "dark:bg-[#040f0e] dark:!border-[#134E4A] dark:text-[#CCFBF1] [&>button]:opacity-100 [&>button]:border [&>button]:border-[#134E4A] [&>button]:bg-[#06332f] [&>button]:text-[#5EEAD4] [&>button:hover]:bg-[#0a4a44] [&>button_svg]:text-[#5EEAD4]"
                : ""
          }`}
        >
          {selectedFarmer && (
            <div className="space-y-6">
              <SheetHeader>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${agroMapUiAccent}20` }}>
                    {projectType === "varri" ? (
                      <Wheat className="w-6 h-6" style={{ color: agroMapUiAccent }} />
                    ) : projectType === "biochar" ? (
                      <Flame className="w-6 h-6" style={{ color: agroMapUiAccent }} />
                    ) : projectType === "biodigester" ? (
                      <Droplets className="w-6 h-6" style={{ color: agroMapUiAccent }} />
                    ) : (
                      <Trees className="w-6 h-6" style={{ color: agroMapUiAccent }} />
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
                      style={{ color: agroMapUiAccent, borderColor: agroMapUiAccent }}
                    >
                      {projectType === "varri"
                        ? selectedFarmer.season
                        : projectType === "biochar"
                          ? `RBP ID: ${selectedBiocharRbpId || "—"}`
                          : projectType === "biodigester"
                            ? selectedFarmer.status || "Biodigester"
                          : "Coconut Plantation"}
                    </Badge>
                  </div>
                </div>
              </SheetHeader>

              {/* Contact Info */}
              <div className={`bg-[#F5F7F2] rounded-xl p-4 ${sheetHeroBg}`}>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${agroMapUiAccent}20` }}>
                    <User className="w-6 h-6" style={{ color: agroMapUiAccent }} />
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
                          : projectType === "varri" || projectType === "agroforestry"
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
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: agroMapUiAccent }} />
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
                          style={{ color: agroMapUiAccent }}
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
