import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  Circle,
  CircleMarker,
  Marker,
  Polyline,
  Popup,
  Tooltip,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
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
  ChevronRight,
  Droplets,
  Filter,
  Home,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  User,
  Wheat,
  ZoomIn,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "next-themes";
import {
  VARRI_MAP_DARK_ACCENT,
  VARRI_MAP_DARK_HEADER_BG,
  VARRI_MAP_DARK_BORDER,
  VARRI_MAP_DARK_PAGE_BG,
  VARRI_MAP_LIGHT_HEADER_BORDER,
} from "@/theme/varriMapTheme";
import {
  BIO_GAS_RAJASTHAN_TOTAL,
  BIO_GAS_RAJASTHAN_META,
  BIO_GAS_RAJASTHAN_BY_DISTRICT,
  BIO_GAS_RAJASTHAN_DISTRICT_GEO,
  BIO_GAS_ALL_RADISU_MAP_HUB,
  BIO_GAS_TELANGANA_SINGLE_SITE_ROW,
  BIO_GAS_TELANGANA_SINGLE_SITE_GEO,
  BIO_GAS_TELANGANA_VARI_RING_PALETTE,
  BIO_GAS_TELANGANA_OVERVIEW,
  BIO_GAS_TELANGANA_HUB_COORDS_LABEL,
  BIO_GAS_TELANGANA_VARRI_HEADER_GREEN,
  BIO_GAS_TELANGANA_VARRI_PANEL_GRIDS,
  BIO_GAS_INSIGHTS_TELANGANA_STATE_KEY,
  BIO_GAS_INSIGHTS_TELANGANA_REGION,
  biodigesterRajasthanBufferRadiiM,
} from "@/data/bioGasRajasthanStatic";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const RAJ_BOUNDS = L.latLngBounds([23.05, 69.35], [30.25, 78.25]);
const RAJ_CENTER = [26.75, 74.35];
/** Initial zoom — higher = tighter on Rajasthan (installations easier to see). */
const RAJ_ZOOM = 7.55;

/** Single Telangana Bio-Gas project site (not a multi-district Varri layout). */
const TS_HUB = BIO_GAS_ALL_RADISU_MAP_HUB;
const TS_HUB_CENTER = [TS_HUB.lat, TS_HUB.lng];
const TS_HUB_ZOOM = 11.35;
const TS_HUB_FIT_BOUNDS = L.latLngBounds(
  [TS_HUB.lat - 0.14, TS_HUB.lng - 0.17],
  [TS_HUB.lat + 0.15, TS_HUB.lng + 0.14],
);

/** Rajasthan biodigester map chrome — matches insights dashboard (dark brown + burnt sienna + orange accent). */
const BG = {
  shell: "#3D150B",
  shellDeep: "#0D0805",
  border: "#6B2E18",
  panel: "rgba(61, 21, 11, 0.97)",
  input: "#2A0F08",
  accent: "#F06A1D",
  accentAlt: "#FF8F4D",
  accentStroke: "#9A3412",
  text: "#F9F1E8",
  muted: "#B8A69A",
  bright: "#F06A1D",
};

/** Pixel radius on map; larger than default so dots read on satellite tiles. */
const INSTALL_DOT_RADIUS_PX = 9;

const INSTALL_DOT = {
  color: BG.accentStroke,
  fillColor: BG.accent,
  fillOpacity: 0.92,
  weight: 2,
};

/** Varri reference: green fill, white stroke (submission dots on satellite). */
const VARRI_STYLE_INSTALL_DOT = {
  color: "#ffffff",
  fillColor: "#40916c",
  fillOpacity: 0.95,
  weight: 2,
};

/** Map chrome for Telangana Bio-Gas (Varri-style dark green shell). */
const TS_THEME = {
  shell: "#063526",
  shellDeep: "#041f1a",
  border: "rgba(255, 255, 255, 0.22)",
  panel: "rgba(6, 54, 38, 0.97)",
  input: "rgba(4, 40, 28, 0.95)",
  accent: "#22c55e",
  accentAlt: "#86efac",
  accentStroke: "#15803d",
  text: "#f8fafc",
  muted: "#94c9ad",
  bright: "#bbf7d0",
};

const varriBandVisualPathOptions = (bandKey) => {
  const b = BIO_GAS_TELANGANA_VARI_RING_PALETTE[bandKey];
  const fillOpacity =
    bandKey === "outer" ? 0.22 : bandKey === "mid" ? 0.3 : 0.38;
  return {
    color: b.stroke,
    fillColor: b.fill,
    fillOpacity,
    weight: 2,
    interactive: false,
    lineCap: "round",
    lineJoin: "round",
  };
};

/**
 * Concentric heat rings — vibrant blue → cyan → lime (reference: thin border + same hue at ~12–18% fill).
 * Overlaps stack so crossed areas read slightly stronger, like tinted glass on satellite.
 */
const HEAT_RING_PALETTE = [
  { stroke: "#0EA5E9", fill: "#0EA5E9" },
  { stroke: "#22D3EE", fill: "#22D3EE" },
  { stroke: "#A3E635", fill: "#A3E635" },
];

const heatRingPathOptions = (ringIndex) => {
  const c = HEAT_RING_PALETTE[ringIndex] ?? HEAT_RING_PALETTE[0];
  return {
    color: c.stroke,
    fillColor: c.fill,
    fillOpacity: 0.12 + ringIndex * 0.03,
    weight: 2.25,
    opacity: 1,
    lineCap: "round",
    lineJoin: "round",
  };
};

/** Multiplier vs legacy formula — larger on-screen footprint at state zoom. */
const HEAT_RING_RADIUS_SCALE = 1.85;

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

/** Varri-style elbow + horizontal shelf for isolate site callout (MapView parity). */
const bioGasTelanganaCalloutGeometry = (hubLat, hubLng, bearingDeg, distM, outerRingRadiusM = null) => {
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

function bioGasTelanganaIsolateFitBounds(hubLat, hubLng, outerM, labelLat, labelLng) {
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

const bioGasEscapeHtmlForCallout = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Varri isolate–style pill: caption + site name + buffer km only (no record / farmer line).
 */
const bioGasTelanganaSiteCalloutDivIcon = ({ siteName, innerKm, midKm, outerKm, captionUpper = "SITE" }) => {
  const nameEsc = bioGasEscapeHtmlForCallout(siteName);
  const ik = bioGasEscapeHtmlForCallout(String(innerKm));
  const mk = bioGasEscapeHtmlForCallout(String(midKm));
  const ok = bioGasEscapeHtmlForCallout(String(outerKm));
  const capEsc = bioGasEscapeHtmlForCallout(captionUpper);
  const w = 252;
  const h = 72;
  const shell =
    "background:rgba(6,54,38,0.92);border:1px solid rgba(255,255,255,0.35);box-shadow:0 4px 20px rgba(0,0,0,0.5)";
  const html = `<div style="pointer-events:none;box-sizing:border-box;width:${w}px;padding:9px 12px 10px;border-radius:12px;font-family:Manrope,system-ui,sans-serif;color:#f8fafc;text-align:left;text-transform:none;${shell};text-shadow:0 1px 2px rgba(0,0,0,0.55)">
    <div style="font-size:9px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;opacity:0.72;margin-bottom:4px">${capEsc}</div>
    <div style="font-size:13px;font-weight:800;line-height:1.2;margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${nameEsc}</div>
    <div style="font-size:9px;font-weight:700;line-height:1.3;opacity:0.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Inner ${ik} km · Mid ${mk} km · Outer ${ok} km</div>
  </div>`;
  return L.divIcon({
    className: "bio-gas-ts-site-isolate-label",
    html: html.replace(/\n\s*/g, ""),
    iconSize: [w, h],
    iconAnchor: [0, Math.round(h / 2)],
  });
};

/** Deterministic pseudo-random dots per district (installation-like points). */
function seedHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function makeInstallationDots(districtName, hubLat, hubLng, count) {
  const dots = [];
  let s = seedHash(districtName);
  const next = () => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return s / 0xffffffff;
  };
  const spread = 0.14 + Math.min(0.32, Math.sqrt(Math.max(1, count)) * 0.028);
  for (let i = 0; i < count; i++) {
    const a = next() * Math.PI * 2;
    const r = Math.sqrt(next()) * spread;
    const dLat = r * Math.cos(a);
    const dLng = (r * Math.sin(a)) / Math.cos((hubLat * Math.PI) / 180 || 1e-6);
    dots.push({
      id: `${districtName}-${i}`,
      lat: hubLat + dLat,
      lng: hubLng + dLng,
      district: districtName,
    });
  }
  return dots;
}

function MapInstanceRef({ mapRef }) {
  const map = useMap();
  useEffect(() => {
    mapRef.current = map;
    return () => {
      mapRef.current = null;
    };
  }, [map, mapRef]);
  return null;
}

const BioGasRajasthanMap = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { resolvedTheme } = useTheme();
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);
  const mapRef = useRef(null);
  const [search, setSearch] = useState("");
  /** null = Rajasthan overview (rings only); set = district drill (installation dots for that district). */
  const [focusedDistrict, setFocusedDistrict] = useState(null);

  const isTelanganaVarriStyle = useMemo(() => {
    const q = new URLSearchParams(location.search || "").get("region");
    if (q === "telangana") return true;
    return location.state?.bioGasMapRegion === "telangana";
  }, [location.search, location.state]);

  useEffect(() => {
    setFocusedDistrict(null);
    setSearch("");
  }, [isTelanganaVarriStyle]);

  const theme = isTelanganaVarriStyle ? TS_THEME : BG;
  const mapModeSelectValue = isTelanganaVarriStyle ? "bio-gas-ts" : "bio-gas-raj";

  const tsVarriChrome = useMemo(() => {
    if (!isTelanganaVarriStyle) return null;
    const isDark = resolvedTheme === "dark";
    return {
      isDark,
      accent: isDark ? VARRI_MAP_DARK_ACCENT : BIO_GAS_TELANGANA_VARRI_HEADER_GREEN,
      headerBg: isDark ? VARRI_MAP_DARK_HEADER_BG : "rgba(255, 255, 255, 0.96)",
      headerBorder: isDark ? VARRI_MAP_DARK_BORDER : VARRI_MAP_LIGHT_HEADER_BORDER,
      pageBg: isDark ? VARRI_MAP_DARK_PAGE_BG : "#ecf8f3",
      mapBg: isDark ? VARRI_MAP_DARK_PAGE_BG : "#d8efe6",
    };
  }, [isTelanganaVarriStyle, resolvedTheme]);

  const districtRows = useMemo(() => {
    if (isTelanganaVarriStyle) return [BIO_GAS_TELANGANA_SINGLE_SITE_ROW];
    return [...BIO_GAS_RAJASTHAN_BY_DISTRICT].sort((a, b) => b.value - a.value);
  }, [isTelanganaVarriStyle]);

  const districtGeo = isTelanganaVarriStyle
    ? BIO_GAS_TELANGANA_SINGLE_SITE_GEO
    : BIO_GAS_RAJASTHAN_DISTRICT_GEO;

  const filteredDistricts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return districtRows;
    return districtRows.filter((r) => r.name.toLowerCase().includes(q));
  }, [districtRows, search]);

  const installationDots = useMemo(() => {
    if (isTelanganaVarriStyle) return [];
    const all = [];
    for (const row of districtRows) {
      const g = districtGeo[row.name];
      if (!g) continue;
      all.push(...makeInstallationDots(row.name, g.lat, g.lng, row.value));
    }
    return all;
  }, [districtRows, districtGeo, isTelanganaVarriStyle]);

  /** Telangana drill-in: Varri-style leader line + floating pill (no farmer / record row). */
  const telanganaFocusedCallout = useMemo(() => {
    if (!isTelanganaVarriStyle || !focusedDistrict) return null;
    const g = districtGeo[focusedDistrict];
    const row = districtRows.find((r) => r.name === focusedDistrict);
    if (!g || !row) return null;
    const radii = biodigesterRajasthanBufferRadiiM(row.value);
    const outerM = Number(radii.outer);
    const distM = Number.isFinite(outerM)
      ? Math.min(148000, Math.max(16000, outerM * 1.12 + 4800))
      : 24000;
    const { leaderLinePositions, labelLat, labelLng } = bioGasTelanganaCalloutGeometry(
      g.lat,
      g.lng,
      40,
      distM,
      Number.isFinite(outerM) ? outerM : null,
    );
    return {
      hubLat: g.lat,
      hubLng: g.lng,
      labelLat,
      labelLng,
      leaderLinePositions,
      siteName: row.name,
      innerKm: (Number(radii.inner) / 1000).toFixed(1),
      midKm: (Number(radii.mid) / 1000).toFixed(1),
      outerKm: (Number(radii.outer) / 1000).toFixed(1),
    };
  }, [isTelanganaVarriStyle, focusedDistrict, districtGeo, districtRows]);

  const flyToStateOverview = useCallback(() => {
    const m = mapRef.current;
    if (!m) return;
    if (isTelanganaVarriStyle) {
      m.fitBounds(TS_HUB_FIT_BOUNDS, { padding: [28, 28], maxZoom: 12.5 });
    } else {
      m.fitBounds(RAJ_BOUNDS, { padding: [22, 22], maxZoom: 8.5 });
    }
  }, [isTelanganaVarriStyle]);

  const flyToDistrict = useCallback(
    (name) => {
      const g = districtGeo[name];
      const m = mapRef.current;
      if (!g || !m) return;
      const z = isTelanganaVarriStyle ? 12.85 : 9;
      m.flyTo([g.lat, g.lng], z, { duration: 0.85 });
    },
    [districtGeo, isTelanganaVarriStyle],
  );

  const openDistrict = useCallback(
    (name) => {
      if (!name || !districtGeo[name]) return;
      setFocusedDistrict(name);
      const m = mapRef.current;
      if (isTelanganaVarriStyle && m) {
        const g = districtGeo[name];
        const row = districtRows.find((r) => r.name === name);
        if (g && row) {
          const radii = biodigesterRajasthanBufferRadiiM(row.value);
          const outerM = Number(radii.outer);
          const distM = Number.isFinite(outerM)
            ? Math.min(148000, Math.max(16000, outerM * 1.12 + 4800))
            : 24000;
          const { labelLat, labelLng } = bioGasTelanganaCalloutGeometry(
            g.lat,
            g.lng,
            40,
            distM,
            Number.isFinite(outerM) ? outerM : null,
          );
          const b = bioGasTelanganaIsolateFitBounds(g.lat, g.lng, outerM, labelLat, labelLng);
          if (b?.isValid?.()) {
            m.fitBounds(b, { padding: [40, 44], maxZoom: 13.4 });
            return;
          }
        }
      }
      flyToDistrict(name);
    },
    [districtGeo, districtRows, flyToDistrict, isTelanganaVarriStyle],
  );

  const backToStateOverview = useCallback(() => {
    setFocusedDistrict(null);
    flyToStateOverview();
  }, [flyToStateOverview]);

  const goBioGasInsights = useCallback(() => {
    navigate("/insights/bio-gas-rajasthan", {
      state: isTelanganaVarriStyle
        ? { [BIO_GAS_INSIGHTS_TELANGANA_STATE_KEY]: BIO_GAS_INSIGHTS_TELANGANA_REGION }
        : {},
    });
  }, [isTelanganaVarriStyle, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/dashboard", { replace: true });
  };

  if (!isLoggedIn) return null;

  const panelStyle = {
    backgroundColor: theme.panel,
    borderColor: theme.border,
  };
  const headerStyle = {
    backgroundColor: theme.shell,
    borderBottomColor: theme.border,
  };
  const regionLabel = isTelanganaVarriStyle
    ? BIO_GAS_TELANGANA_OVERVIEW.state
    : BIO_GAS_RAJASTHAN_META.region;
  const overviewButtonLabel = isTelanganaVarriStyle ? "Bio-Gas overview" : "Biodigester overview";
  const navAccent = isTelanganaVarriStyle && tsVarriChrome ? tsVarriChrome.accent : theme.accent;
  const navMuted = isTelanganaVarriStyle ? undefined : theme.muted;

  return (
    <div
      className={`h-screen flex flex-col overflow-hidden ${
        isTelanganaVarriStyle ? "varri-map-page-shell text-[#123220] dark:text-[#ecfff4]" : ""
      }`}
      style={
        isTelanganaVarriStyle && tsVarriChrome
          ? { backgroundColor: tsVarriChrome.pageBg }
          : { backgroundColor: theme.shellDeep, color: theme.text }
      }
      data-testid="bio-gas-rajasthan-map"
    >
      <header
        className={`shrink-0 z-[1100] border-b backdrop-blur-md px-3 sm:px-5 py-2.5 sm:py-3 ${
          isTelanganaVarriStyle ? "border-[#cde8d8] dark:border-[#274438]" : ""
        }`}
        style={
          isTelanganaVarriStyle && tsVarriChrome
            ? {
                backgroundColor: tsVarriChrome.headerBg,
                borderBottomColor: tsVarriChrome.headerBorder,
              }
            : headerStyle
        }
      >
        <div className="max-w-[1800px] mx-auto flex flex-wrap items-center gap-2 sm:gap-3">
          <nav
            className="flex flex-wrap items-center gap-1 text-[11px] sm:text-xs min-w-0 flex-1"
            aria-label="Breadcrumb"
          >
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className={`inline-flex items-center gap-0.5 font-medium shrink-0 hover:opacity-95 ${
                isTelanganaVarriStyle ? "text-slate-600 dark:text-slate-300" : ""
              }`}
              style={navMuted ? { color: navMuted } : undefined}
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
            <ChevronRight
              className={`w-3.5 h-3.5 shrink-0 opacity-50 ${
                isTelanganaVarriStyle ? "text-slate-500 dark:text-slate-400" : ""
              }`}
              style={navMuted ? { color: navMuted } : undefined}
            />
            <button
              type="button"
              onClick={() => navigate("/all-radisu")}
              className="shrink-0 font-medium rounded-sm hover:underline underline-offset-2 text-left"
              style={{ color: navAccent }}
              title="India-level map · all program radii"
            >
              Projects by Type
            </button>
            <ChevronRight
              className={`w-3.5 h-3.5 shrink-0 opacity-50 ${
                isTelanganaVarriStyle ? "text-slate-500 dark:text-slate-400" : ""
              }`}
              style={navMuted ? { color: navMuted } : undefined}
            />
            <button
              type="button"
              onClick={() => navigate("/all-radisu")}
              className={`shrink-0 rounded-sm hover:underline underline-offset-2 ${isTelanganaVarriStyle ? "text-slate-600 dark:text-slate-300" : ""}`}
              style={navMuted ? { color: navMuted } : undefined}
              title="India-level map · all program radii"
            >
              India
            </button>
            <ChevronRight
              className={`w-3.5 h-3.5 shrink-0 opacity-50 ${
                isTelanganaVarriStyle ? "text-slate-500 dark:text-slate-400" : ""
              }`}
              style={navMuted ? { color: navMuted } : undefined}
            />
            {isTelanganaVarriStyle ? (
              <span
                className="shrink-0 text-slate-600 dark:text-slate-300"
                style={navMuted ? { color: navMuted } : undefined}
              >
                State
              </span>
            ) : null}
            {isTelanganaVarriStyle ? (
              <ChevronRight
                className="w-3.5 h-3.5 shrink-0 opacity-50 text-slate-500 dark:text-slate-400"
                style={navMuted ? { color: navMuted } : undefined}
              />
            ) : null}
            {focusedDistrict ? (
              <>
                <button
                  type="button"
                  onClick={backToStateOverview}
                  className="shrink-0 font-medium rounded-sm hover:underline underline-offset-2 text-left"
                  style={{ color: navAccent }}
                  title="Back to state overview (rings only)"
                >
                  {regionLabel}
                </button>
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 opacity-50 ${
                    isTelanganaVarriStyle ? "text-slate-500 dark:text-slate-400" : ""
                  }`}
                  style={navMuted ? { color: navMuted } : undefined}
                />
                <span className="font-semibold truncate" style={{ color: navAccent }}>
                  {focusedDistrict}
                </span>
              </>
            ) : (
              <span className="font-semibold truncate" style={{ color: navAccent }}>
                {regionLabel}
              </span>
            )}
          </nav>
          <div className="flex items-center gap-2 ml-auto shrink-0">
            <Button
              type="button"
              size="sm"
              className={`rounded-xl text-white border-0 shadow-md hover:brightness-110 ${
                isTelanganaVarriStyle ? "hover:opacity-95" : ""
              }`}
              style={{
                backgroundColor: isTelanganaVarriStyle
                  ? BIO_GAS_TELANGANA_VARRI_HEADER_GREEN
                  : theme.accent,
              }}
              onClick={goBioGasInsights}
            >
              {isTelanganaVarriStyle ? (
                <Wheat className="w-4 h-4 mr-2" />
              ) : (
                <Droplets className="w-4 h-4 mr-2" />
              )}
              {overviewButtonLabel}
            </Button>
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={`rounded-xl hover:opacity-95 ${
                    isTelanganaVarriStyle
                      ? "border-[#cde8d8] bg-white/80 text-[#123220] dark:border-[rgba(53,243,142,0.28)] dark:bg-[#0c1b15]/90 dark:text-[#E9FFF3]"
                      : ""
                  }`}
                  style={
                    isTelanganaVarriStyle
                      ? undefined
                      : {
                          borderColor: theme.border,
                          backgroundColor: `${theme.input}e6`,
                          color: theme.text,
                        }
                  }
                >
                  <User className="w-4 h-4 sm:mr-1.5" />
                  <span className="hidden sm:inline">{user?.name || "User"}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <div className="flex-1 min-h-0 relative">
        <MapContainer
          key={isTelanganaVarriStyle ? "bio-gas-ts" : "bio-gas-raj"}
          center={isTelanganaVarriStyle ? TS_HUB_CENTER : RAJ_CENTER}
          zoom={isTelanganaVarriStyle ? TS_HUB_ZOOM : RAJ_ZOOM}
          className="absolute inset-0 z-0"
          scrollWheelZoom
          maxZoom={22}
          style={{
            background:
              isTelanganaVarriStyle && tsVarriChrome
                ? tsVarriChrome.mapBg
                : theme.shellDeep,
          }}
        >
          <MapInstanceRef mapRef={mapRef} />
          <TileLayer
            attribution='&copy; <a href="https://www.google.com/maps">Google</a>'
            url="https://mt{s}.google.com/vt/lyrs=s&hl=en&x={x}&y={y}&z={z}"
            subdomains={["0", "1", "2", "3"]}
            maxNativeZoom={21}
            maxZoom={22}
          />

          {focusedDistrict &&
            installationDots
              .filter((d) => d.district === focusedDistrict)
              .map((d) => (
                <CircleMarker
                  key={d.id}
                  center={[d.lat, d.lng]}
                  radius={INSTALL_DOT_RADIUS_PX}
                  pathOptions={isTelanganaVarriStyle ? VARRI_STYLE_INSTALL_DOT : INSTALL_DOT}
                >
                  <Tooltip direction="top" offset={[0, -4]} opacity={0.95}>
                    <span className="text-xs font-medium text-stone-800">{d.district}</span>
                  </Tooltip>
                  <Popup>
                    <div
                      className="font-[Manrope,sans-serif] text-sm min-w-[140px] rounded-md px-0.5"
                      style={{ color: "#2A0F08" }}
                    >
                      <div
                        className="text-[10px] font-bold uppercase"
                        style={{ color: isTelanganaVarriStyle ? navAccent : theme.accent }}
                      >
                        {isTelanganaVarriStyle ? "Bio-Gas" : "Biodigester"}
                      </div>
                      <div className="font-semibold">{d.district}</div>
                      <div className="text-xs mt-0.5 opacity-75">
                        {isTelanganaVarriStyle ? "Project coordinate" : "Installation"}
                      </div>
                    </div>
                  </Popup>
                </CircleMarker>
              ))}

          {districtRows.map((row) => {
            if (focusedDistrict && row.name !== focusedDistrict) return null;
            const g = districtGeo[row.name];
            if (!g) return null;

            if (isTelanganaVarriStyle) {
              const { inner, mid, outer } = biodigesterRajasthanBufferRadiiM(row.value);
              const bands = [
                ["outer", outer],
                ["mid", mid],
                ["inner", inner],
              ];
              return (
                <React.Fragment key={`rings-${row.name}`}>
                  {bands.map(([bandKey, radiusM]) => (
                    <Circle
                      key={`${row.name}-${String(bandKey)}`}
                      center={[g.lat, g.lng]}
                      radius={radiusM}
                      interactive={false}
                      pathOptions={varriBandVisualPathOptions(bandKey)}
                    />
                  ))}
                  <CircleMarker
                    center={[g.lat, g.lng]}
                    radius={7}
                    pathOptions={{
                      color: VARRI_STYLE_INSTALL_DOT.color,
                      fillColor: VARRI_STYLE_INSTALL_DOT.fillColor,
                      fillOpacity: VARRI_STYLE_INSTALL_DOT.fillOpacity,
                      weight: VARRI_STYLE_INSTALL_DOT.weight,
                    }}
                  />
                  {!focusedDistrict && (
                    <Circle
                      center={[g.lat, g.lng]}
                      radius={outer}
                      pathOptions={{
                        stroke: false,
                        fillColor: "#000000",
                        fillOpacity: 0.001,
                        weight: 0,
                        interactive: true,
                      }}
                      eventHandlers={{
                        click: () => openDistrict(row.name),
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -6]} opacity={0.92}>
                        <span className="text-xs font-medium text-stone-800">
                          {row.name} · {BIO_GAS_TELANGANA_HUB_COORDS_LABEL} — click to show project point
                        </span>
                      </Tooltip>
                    </Circle>
                  )}
                </React.Fragment>
              );
            }

            const base =
              (9500 + Math.sqrt(Math.max(1, row.value)) * 900) * HEAT_RING_RADIUS_SCALE;
            const rings = [base * 1.38, base * 0.94, base * 0.56];
            const outerM = rings[0];
            return (
              <React.Fragment key={`rings-${row.name}`}>
                {rings.map((radiusM, i) => (
                  <Circle
                    key={`${row.name}-r-${i}`}
                    center={[g.lat, g.lng]}
                    radius={radiusM}
                    interactive={false}
                    pathOptions={heatRingPathOptions(i)}
                  />
                ))}
                {!focusedDistrict && (
                  <Circle
                    center={[g.lat, g.lng]}
                    radius={outerM}
                    pathOptions={{
                      stroke: false,
                      fillColor: "#000000",
                      fillOpacity: 0.001,
                      weight: 0,
                      interactive: true,
                    }}
                    eventHandlers={{
                      click: () => openDistrict(row.name),
                    }}
                  >
                    <Tooltip direction="top" offset={[0, -6]} opacity={0.92}>
                      <span className="text-xs font-medium text-stone-800">
                        {row.name} · {row.value.toLocaleString()} units — click for installations
                      </span>
                    </Tooltip>
                  </Circle>
                )}
              </React.Fragment>
            );
          })}

          {telanganaFocusedCallout ? (
            <>
              <Polyline
                positions={telanganaFocusedCallout.leaderLinePositions}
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
                key={`ts-callout-${telanganaFocusedCallout.siteName}`}
                position={[telanganaFocusedCallout.labelLat, telanganaFocusedCallout.labelLng]}
                zIndexOffset={5000}
                interactive={false}
                keyboard={false}
                icon={bioGasTelanganaSiteCalloutDivIcon({
                  siteName: telanganaFocusedCallout.siteName,
                  innerKm: telanganaFocusedCallout.innerKm,
                  midKm: telanganaFocusedCallout.midKm,
                  outerKm: telanganaFocusedCallout.outerKm,
                })}
              />
            </>
          ) : null}
        </MapContainer>

        {/* Top-left: Varri-style glass filter (Telangana) · Rajasthan biodigester stack */}
        <div
          className={`absolute z-[1000] w-[min(100%,20rem)] space-y-2 pointer-events-none ${
            isTelanganaVarriStyle ? "top-4 left-4" : "top-3 left-3"
          }`}
        >
          <div
            className={`pointer-events-auto ${
              isTelanganaVarriStyle
                ? "glass-panel-varri rounded-2xl p-4 shadow-xl"
                : "rounded-2xl border p-3 shadow-xl backdrop-blur-md border-l-[3px]"
            }`}
            style={isTelanganaVarriStyle ? undefined : { ...panelStyle, borderLeftColor: theme.accent }}
          >
            {isTelanganaVarriStyle ? (
              <div className="flex items-center gap-2 mb-3 text-sm font-medium text-[#123220] dark:text-[#e8fff2]">
                <Filter className="w-4 h-4 opacity-80" aria-hidden />
                Project Type
              </div>
            ) : null}
            <div className="relative">
              <Search
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 dark:text-[#9FC0AF]"
                style={!isTelanganaVarriStyle ? { color: theme.muted } : undefined}
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isTelanganaVarriStyle
                    ? "Search district, block, village…"
                    : "Search district, block, village…"
                }
                className={`h-9 pl-9 rounded-xl placeholder:opacity-80 ${
                  isTelanganaVarriStyle
                    ? "border-[#a8e0d0] text-[#123220] placeholder:text-slate-500 dark:bg-[#0c1b15] dark:border-[rgba(53,243,142,0.22)] dark:text-[#E9FFF3] dark:placeholder:text-[#9FC0AF]"
                    : "placeholder:text-[#B8A69A]"
                }`}
                style={
                  isTelanganaVarriStyle
                    ? undefined
                    : {
                        borderColor: theme.border,
                        backgroundColor: theme.input,
                        color: theme.text,
                      }
                }
              />
            </div>
            <div className="mt-2.5">
              <Select
                value={mapModeSelectValue}
                onValueChange={(v) => {
                  if (v === "bio-gas-ts") {
                    navigate("/biogas-map", {
                      state: { bioGasMapRegion: "telangana" },
                      replace: true,
                    });
                  } else {
                    navigate("/biogas-map", { replace: true, state: {} });
                  }
                }}
              >
                <SelectTrigger
                  className={`h-9 rounded-xl text-left ${
                    isTelanganaVarriStyle
                      ? "border-[#a8e0d0] text-[#123220] dark:bg-[#0c1b15] dark:border-[rgba(53,243,142,0.22)] dark:text-[#E9FFF3]"
                      : ""
                  }`}
                  style={
                    isTelanganaVarriStyle
                      ? undefined
                      : {
                          borderColor: theme.border,
                          backgroundColor: theme.input,
                          color: theme.text,
                        }
                  }
                >
                  <SelectValue placeholder="Map mode" />
                </SelectTrigger>
                <SelectContent
                  className={
                    isTelanganaVarriStyle
                      ? "dark:bg-[#0c1b15] dark:border-[rgba(53,243,142,0.22)] dark:text-[#E9FFF3]"
                      : undefined
                  }
                >
                  <SelectItem value="bio-gas-ts">
                    <div className="flex items-center gap-2">
                      <Droplets
                        className="w-4 h-4 shrink-0"
                        style={{ color: BIO_GAS_TELANGANA_VARRI_HEADER_GREEN }}
                      />
                      Bio-Gas — Telangana (project site)
                    </div>
                  </SelectItem>
                  <SelectItem value="bio-gas-raj">Biodigester — Rajasthan installations</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Reset: Varri-style (Telangana) · Rajasthan */}
        <div
          className={`absolute z-[1000] pointer-events-none ${
            isTelanganaVarriStyle ? "top-4 right-4" : "top-3 right-3"
          }`}
        >
          <Button
            type="button"
            size="sm"
            variant="outline"
            className={`pointer-events-auto rounded-xl shadow-lg ${
              isTelanganaVarriStyle
                ? "text-[#059669] bg-white hover:bg-[#d1fae5] border-[#cde8d8] dark:bg-[#0c1b15] dark:hover:bg-[#142920] dark:text-[#35F38E] dark:border-[#274438]"
                : "backdrop-blur-sm hover:brightness-105"
            }`}
            style={
              isTelanganaVarriStyle
                ? undefined
                : {
                    borderColor: theme.border,
                    backgroundColor: `${theme.input}f2`,
                    color: theme.text,
                  }
            }
            onClick={flyToStateOverview}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {isTelanganaVarriStyle
              ? "Reset to district overview (all radii)"
              : "Reset to Rajasthan"}
          </Button>
        </div>

        {/* Telangana: Varri-style stats panel bottom-left; Rajasthan: district list bottom-left */}
        {isTelanganaVarriStyle ? (
          <div className="absolute bottom-4 left-4 z-[1000] w-[min(100%,22rem)] max-h-[min(calc(100dvh-6rem),560px)] pointer-events-none flex flex-col">
            <div className="glass-panel-varri rounded-2xl p-4 shadow-xl pointer-events-auto flex flex-col min-h-0 max-h-full overflow-hidden">
              <div className="shrink-0 space-y-2 mb-2">
                <h4 className="text-sm font-semibold text-[#123220] dark:text-[#e8fff2]">{regionLabel}</h4>
                <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-snug">
                  {focusedDistrict
                    ? `Showing project point in ${focusedDistrict}`
                    : `One project site · click buffer ring or row for the coordinate point`}
                </p>
              </div>

              {BIO_GAS_TELANGANA_VARRI_PANEL_GRIDS.map((grid, gi) => (
                <div
                  key={gi}
                  className="mb-3 rounded-xl border border-[#cde8d8] bg-white/90 dark:border-[rgba(53,243,142,0.28)] dark:bg-[rgba(24,48,38,0.42)] overflow-hidden backdrop-blur-sm last:mb-2"
                >
                  <div className="grid grid-cols-3 text-center">
                    {grid.headers.map((label) => (
                      <div
                        key={label}
                        className="px-1 py-2 text-[9px] sm:text-[10px] font-medium text-white border-r border-[#d9e9de] dark:border-[rgba(53,243,142,0.2)] last:border-r-0 leading-tight"
                        style={{ backgroundColor: BIO_GAS_TELANGANA_VARRI_HEADER_GREEN }}
                      >
                        {label}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 border-t border-[#d9e9de] dark:border-[rgba(53,243,142,0.22)] text-center bg-[#f0faf6] dark:bg-[rgba(18,36,28,0.4)]">
                    {grid.values.map((v, vi) => (
                      <div
                        key={vi}
                        className={`px-1.5 py-2 text-[10px] sm:text-[11px] font-semibold tabular-nums text-[#2c3e50] dark:text-[#d9f4e3] ${
                          vi < 2
                            ? "border-r border-[#d9e9de] dark:border-[rgba(53,243,142,0.18)]"
                            : ""
                        }`}
                      >
                        {v}
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <p className="text-[9px] leading-snug text-slate-600 dark:text-slate-400 shrink-0 mb-3 px-0.5">
                Coordinates: {BIO_GAS_TELANGANA_HUB_COORDS_LABEL}
              </p>

              <div className="flex justify-between text-xs mb-2 shrink-0">
                <span className="text-slate-500 dark:text-slate-300">State:</span>
                <span className="font-semibold" style={{ color: navAccent }}>
                  {BIO_GAS_TELANGANA_OVERVIEW.state}
                </span>
              </div>

              <div className="mt-1 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f] shrink-0">
                <div className="text-[11px] uppercase tracking-wide mb-2 text-slate-500 dark:text-slate-400">
                  Sites ({filteredDistricts.length})
                </div>
                {focusedDistrict ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full mb-2 text-xs font-medium border-[#1A4D2E]/35 bg-white/70 text-[#123220] hover:bg-[#E1F2E6] dark:border-[rgba(53,243,142,0.35)] dark:bg-[rgba(20,40,32,0.45)] dark:text-[#d9f4e3] dark:hover:bg-[rgba(30,52,42,0.65)]"
                    onClick={backToStateOverview}
                  >
                    Show all
                  </Button>
                ) : null}
                <ul className="space-y-1 max-h-[min(28vh,220px)] overflow-y-auto pr-0.5">
                  {filteredDistricts.map((r) => (
                    <li key={r.name}>
                      <button
                        type="button"
                        className="flex w-full items-center gap-1.5 rounded-lg py-1.5 px-1.5 text-left text-xs border border-transparent text-slate-700 transition hover:bg-slate-50/90 hover:border-slate-200/80 hover:text-[#123220] dark:text-slate-200 dark:hover:bg-[#142820]/80 dark:hover:border-[#355848] dark:hover:text-[#e8fff2]"
                        onClick={() => openDistrict(r.name)}
                      >
                        <ZoomIn className="h-3.5 w-3.5 shrink-0 opacity-70" aria-hidden />
                        <span className="truncate font-medium">{r.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200/70 dark:border-[#2f4f3f] shrink-0">
                <Button
                  type="button"
                  size="sm"
                  className="w-full rounded-xl text-white border-0 hover:brightness-110"
                  style={{ backgroundColor: BIO_GAS_TELANGANA_VARRI_HEADER_GREEN }}
                  onClick={goBioGasInsights}
                >
                  <Wheat className="w-4 h-4 mr-2" />
                  {overviewButtonLabel}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="absolute bottom-4 left-3 z-[1000] w-[min(100%,18.5rem)] max-h-[min(52vh,420px)] pointer-events-none">
            <div
              className="rounded-2xl border shadow-xl backdrop-blur-md flex flex-col overflow-hidden pointer-events-auto max-h-full border-l-[3px]"
              style={{ ...panelStyle, borderLeftColor: theme.accent }}
            >
              <div
                className="px-3.5 pt-3 pb-2 border-b"
                style={{ borderColor: `${theme.border}cc` }}
              >
                <h4 className="text-sm font-semibold tracking-tight" style={{ color: theme.text }}>
                  {regionLabel}
                </h4>
                <p className="text-[10px] mt-0.5" style={{ color: theme.muted }}>
                  {focusedDistrict
                    ? `Showing installations in ${focusedDistrict}`
                    : `Districts (${districtRows.length})`}
                </p>
              </div>
              {focusedDistrict && (
                <div className="px-2 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="w-full rounded-xl text-xs h-8"
                    style={{ borderColor: theme.border, color: theme.text }}
                    onClick={backToStateOverview}
                  >
                    ← All districts (rings only)
                  </Button>
                </div>
              )}
              <ScrollArea className="flex-1 min-h-0 max-h-[min(38vh,320px)]">
                <ul className="p-2 space-y-0.5">
                  {filteredDistricts.map((r) => (
                    <li key={r.name}>
                      <button
                        type="button"
                        onClick={() => openDistrict(r.name)}
                        className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-white/[0.06]"
                      >
                        <span className="font-medium truncate" style={{ color: theme.text }}>
                          {r.name}
                        </span>
                        <span
                          className="flex items-center gap-1.5 shrink-0 tabular-nums font-semibold"
                          style={{ color: theme.bright }}
                        >
                          {r.value.toLocaleString()}
                          <MapPin className="w-3.5 h-3.5" style={{ color: theme.muted }} />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </ScrollArea>
              <div className="p-2.5 border-t" style={{ borderColor: `${theme.border}cc` }}>
                <Button
                  type="button"
                  size="sm"
                  className="w-full rounded-xl text-white border-0 hover:brightness-110"
                  style={{ backgroundColor: theme.accent }}
                  onClick={goBioGasInsights}
                >
                  <Droplets className="w-4 h-4 mr-2" />
                  {overviewButtonLabel}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Legend: Varri-style bottom-right (Telangana); Rajasthan bottom-right */}
        <div className="absolute bottom-4 right-4 z-[1000] pointer-events-none max-w-[15.5rem]">
          <div
            className={`pointer-events-auto flex items-start gap-2.5 ${
              isTelanganaVarriStyle
                ? "glass-panel-varri rounded-2xl p-4 shadow-xl"
                : "rounded-xl border px-3 py-2.5 shadow-lg backdrop-blur-md border-l-[3px]"
            }`}
            style={isTelanganaVarriStyle ? undefined : { ...panelStyle, borderLeftColor: theme.accent }}
          >
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                isTelanganaVarriStyle
                  ? "border-[#cde8d8] bg-white/80 dark:border-[rgba(53,243,142,0.25)] dark:bg-[#0c1b15]/80"
                  : ""
              }`}
              style={
                isTelanganaVarriStyle
                  ? undefined
                  : { backgroundColor: theme.input, borderColor: theme.border }
              }
            >
              <Droplets
                className="w-4 h-4"
                style={{ color: isTelanganaVarriStyle ? BIO_GAS_TELANGANA_VARRI_HEADER_GREEN : theme.accent }}
              />
            </div>
            <div className="min-w-0">
              {isTelanganaVarriStyle ? (
                <>
                  <div className="text-xs font-semibold leading-tight text-[#123220] dark:text-[#e8fff2]">
                    {BIO_GAS_TELANGANA_OVERVIEW.projectLabel}
                  </div>
                  <div className="text-[10px] mt-0.5 text-slate-600 dark:text-slate-400">
                    State {BIO_GAS_TELANGANA_OVERVIEW.state}
                  </div>
                  <ul className="text-[10px] mt-2 space-y-1.5 leading-snug text-slate-600 dark:text-slate-300">
                    <li className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full border-2 shrink-0"
                        style={{
                          borderColor: BIO_GAS_TELANGANA_VARI_RING_PALETTE.hubStroke,
                          backgroundColor: BIO_GAS_TELANGANA_VARI_RING_PALETTE.hubFill,
                        }}
                      />
                      <span>Red circle — center hub</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span
                        className="w-8 h-2.5 rounded-sm shrink-0 mt-0.5 border border-white/30"
                        style={{
                          background:
                            "linear-gradient(90deg, #90caf9 0%, #c5e1a5 50%, #e8f5d4 100%)",
                        }}
                      />
                      <span>Per project site: inner / mid / outer (size ∝ records)</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full border-2 shrink-0"
                        style={{
                          borderColor: "#ffffff",
                          backgroundColor: "#40916c",
                        }}
                      />
                      <span>Green dot — project point at listed coordinates (after site click)</span>
                    </li>
                  </ul>
                </>
              ) : (
                <>
                  <div className="text-xs font-semibold leading-tight" style={{ color: theme.text }}>
                    Biodigester (Installations)
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: theme.muted }}>
                    {BIO_GAS_RAJASTHAN_META.region}
                  </div>
                  <div className="text-[10px] mt-1 tabular-nums opacity-95" style={{ color: theme.bright }}>
                    {focusedDistrict
                      ? `${(
                          BIO_GAS_RAJASTHAN_BY_DISTRICT.find((x) => x.name === focusedDistrict)?.value ?? 0
                        ).toLocaleString()} units in district`
                      : `${BIO_GAS_RAJASTHAN_TOTAL.toLocaleString()} units · dots after district click`}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BioGasRajasthanMap;
