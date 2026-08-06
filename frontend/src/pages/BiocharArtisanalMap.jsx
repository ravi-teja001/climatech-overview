import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChevronRight,
  Home,
  LogOut,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  User,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import {
  hasArtisanalPlotBoundary,
  searchArtisanalRecords,
  getArtisanalDashboardMetrics,
} from "@/data/biocharArtisanalAnalytics";
import {
  getArtisanalFarmerMapPoints,
  getArtisanalMandalHubMarkers,
  ARTISANAL_MAP_BOUNDS,
  ARTISANAL_MAP_CENTER,
  ARTISANAL_MAP_ZOOM,
} from "@/data/biocharArtisanalGeo";
import { BIOCHAR_ARTISANAL_OVERVIEW } from "@/theme/biocharArtisanalOverviewTheme";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const BG = {
  shell: "#2C1810",
  shellDeep: "#14100e",
  border: "#6B4E3D",
  panel: "rgba(36, 24, 18, 0.96)",
  input: "#1C1410",
  accent: "#FDBA74",
  accentStroke: "#C05621",
  text: "#F9F1E8",
  muted: "#B8A69A",
};

const DOT_MAPPED = {
  color: "#9A3412",
  fillColor: "#FDBA74",
  fillOpacity: 0.9,
  weight: 2,
};
const DOT_UNMAPPED = {
  color: "#57534E",
  fillColor: "#A8A29E",
  fillOpacity: 0.75,
  weight: 1.5,
};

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

const BiocharArtisanalMap = () => {
  const navigate = useNavigate();
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);
  const mapRef = useRef(null);
  const [search, setSearch] = useState("");
  const [highlightId, setHighlightId] = useState(null);

  const points = useMemo(() => getArtisanalFarmerMapPoints(), []);
  const hubs = useMemo(() => getArtisanalMandalHubMarkers(), []);
  const metrics = useMemo(() => getArtisanalDashboardMetrics(), []);

  const filteredFarmers = useMemo(() => searchArtisanalRecords(search), [search]);

  const fitOverview = useCallback(() => {
    const m = mapRef.current;
    if (!m) return;
    m.fitBounds(ARTISANAL_MAP_BOUNDS, { padding: [28, 28], maxZoom: 12 });
  }, []);

  const flyToFarmer = useCallback((id) => {
    const p = points.find((x) => x.id === id);
    const m = mapRef.current;
    if (!p || !m) return;
    setHighlightId(id);
    m.flyTo([p.lat, p.lng], 14, { duration: 0.75 });
  }, [points]);

  useEffect(() => {
    const t = setTimeout(fitOverview, 400);
    return () => clearTimeout(t);
  }, [fitOverview]);

  const handleLogout = () => {
    logout();
    navigate("/dashboard", { replace: true });
  };

  if (!isLoggedIn) return null;

  const headerStyle = {
    backgroundColor: BG.shell,
    borderBottomColor: BG.border,
  };
  const panelStyle = {
    backgroundColor: BG.panel,
    borderColor: BG.border,
  };

  return (
    <div
      className="h-screen flex flex-col overflow-hidden"
      style={{ backgroundColor: BG.shellDeep, color: BG.text }}
      data-testid="biochar-artisanal-map"
    >
      <header
        className="shrink-0 z-[1100] border-b backdrop-blur-md px-3 sm:px-5 py-2.5 sm:py-3"
        style={headerStyle}
      >
        <div className="max-w-[1800px] mx-auto flex flex-wrap items-center gap-2 sm:gap-3">
          <nav
            className="flex flex-wrap items-center gap-1 text-[11px] sm:text-xs min-w-0 flex-1"
            aria-label="Breadcrumb"
          >
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="inline-flex items-center gap-0.5 font-medium shrink-0 hover:opacity-95"
              style={{ color: BG.muted }}
            >
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-50" style={{ color: BG.muted }} />
            <button
              type="button"
              onClick={() => navigate("/insights/biochar-artisanal")}
              className="shrink-0 font-medium rounded-sm hover:underline underline-offset-2 text-left"
              style={{ color: BIOCHAR_ARTISANAL_OVERVIEW.accent }}
            >
              Biochar · Artisanal
            </button>
            <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-50" style={{ color: BG.muted }} />
            <span className="font-semibold truncate" style={{ color: BG.accent }}>
              Map · Vikarabad
            </span>
          </nav>
          <div className="flex items-center gap-2 ml-auto shrink-0">
            <Button
              type="button"
              size="sm"
              className="rounded-xl text-[#2C1810] border-0 shadow-md hover:brightness-105"
              style={{ backgroundColor: BG.accent }}
              onClick={() => navigate("/insights/biochar-artisanal")}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Overview
            </Button>
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-xl hover:opacity-95"
                  style={{
                    borderColor: BG.border,
                    backgroundColor: `${BG.input}e6`,
                    color: BG.text,
                  }}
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

      <div className="flex-1 min-h-0 flex relative">
        <aside
          className="hidden md:flex w-[min(100%,320px)] lg:w-[360px] shrink-0 flex-col border-r z-[1000]"
          style={panelStyle}
        >
          <div className="p-3 border-b space-y-2" style={{ borderColor: BG.border }}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: BG.muted }}>
                Vikarabad artisanal
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
                onClick={fitOverview}
                title="Fit map"
              >
                <RefreshCw className="w-4 h-4" style={{ color: BG.accent }} />
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-lg px-2 py-2" style={{ backgroundColor: BG.input }}>
                <div className="text-lg font-bold tabular-nums" style={{ color: BG.accent }}>
                  {metrics.farmers.toLocaleString()}
                </div>
                <div className="text-[10px] uppercase tracking-wide" style={{ color: BG.muted }}>
                  Farmers
                </div>
              </div>
              <div className="rounded-lg px-2 py-2" style={{ backgroundColor: BG.input }}>
                <div className="text-lg font-bold tabular-nums leading-tight" style={{ color: BG.accent }}>
                  {metrics.cropAcres.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <div className="text-[10px] uppercase tracking-wide" style={{ color: BG.muted }}>
                  Crop acres
                </div>
              </div>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 opacity-45" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search farmer, village, mandal…"
                className="pl-9 rounded-xl border text-sm h-9"
                style={{
                  borderColor: BG.border,
                  backgroundColor: BG.input,
                  color: BG.text,
                }}
              />
            </div>
          </div>
          <ScrollArea className="flex-1 min-h-0">
            <ul className="p-2 space-y-1">
              {(search.trim().length >= 2 ? filteredFarmers : hubs).map((row) => {
                if (search.trim().length >= 2 && row.id) {
                  return (
                    <li key={row.id}>
                      <button
                        type="button"
                        className="w-full text-left rounded-lg px-3 py-2 text-sm transition-colors hover:brightness-110"
                        style={{
                          backgroundColor: highlightId === row.id ? `${BG.accent}33` : BG.input,
                          color: BG.text,
                        }}
                        onClick={() => flyToFarmer(row.id)}
                      >
                        <span className="font-medium block truncate">{row.farmer_name || row.id}</span>
                        <span className="text-xs opacity-80">
                          {[row.village, row.mandal].filter(Boolean).join(" · ")}
                        </span>
                      </button>
                    </li>
                  );
                }
                if (row.mandal && row.total_projects != null) {
                  return (
                    <li key={row.mandal}>
                      <button
                        type="button"
                        className="w-full text-left rounded-lg px-3 py-2 text-sm"
                        style={{ backgroundColor: BG.input, color: BG.text }}
                        onClick={() => {
                          const m = mapRef.current;
                          if (!m) return;
                          m.flyTo([row.center_lat, row.center_lng], 11.5, { duration: 0.75 });
                        }}
                      >
                        <span className="font-medium">{row.mandal}</span>
                        <span className="text-xs opacity-80 block">
                          {row.total_projects} farmers · {Number(row.total_area || 0).toFixed(0)} crop ac
                        </span>
                      </button>
                    </li>
                  );
                }
                return null;
              })}
            </ul>
          </ScrollArea>
          <p className="p-3 text-[10px] leading-snug border-t" style={{ borderColor: BG.border, color: BG.muted }}>
            Dots are jittered around mandal hubs (no GPS in export). Amber = mapped boundary / area on file.
          </p>
        </aside>

        <div className="flex-1 min-h-0 relative">
          <MapContainer
            center={ARTISANAL_MAP_CENTER}
            zoom={ARTISANAL_MAP_ZOOM}
            className="absolute inset-0 z-0"
            scrollWheelZoom
            maxZoom={19}
            style={{ background: BG.shellDeep }}
          >
            <MapInstanceRef mapRef={mapRef} />
            <TileLayer
              attribution='&copy; <a href="https://www.google.com/maps">Google</a>'
              url="https://mt{s}.google.com/vt/lyrs=s&hl=en&x={x}&y={y}&z={z}"
              subdomains={["0", "1", "2", "3"]}
              maxNativeZoom={21}
              maxZoom={22}
            />
            {points.map((p) => {
              const mapped = hasArtisanalPlotBoundary(p);
              const opts = mapped ? DOT_MAPPED : DOT_UNMAPPED;
              const r = highlightId === p.id ? 10 : 6;
              return (
                <CircleMarker
                  key={p.id}
                  center={[p.lat, p.lng]}
                  radius={r}
                  pathOptions={opts}
                  eventHandlers={{ click: () => setHighlightId(p.id) }}
                >
                  <Popup>
                    <div className="text-sm max-w-[220px]">
                      <div className="font-semibold">{p.farmer_name}</div>
                      <div className="text-xs text-slate-600 mt-1">
                        {[p.village, p.mandal, p.district].filter(Boolean).join(" · ")}
                      </div>
                      <div className="text-xs mt-1">Crop: {p.crop_type}</div>
                      {p.total_crop_area != null && (
                        <div className="text-xs">Crop acres: {p.total_crop_area}</div>
                      )}
                      {mapped && <div className="text-xs text-emerald-700 mt-1">Mapped / KML on file</div>}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>

          <div
            className="md:hidden absolute bottom-3 left-3 right-3 z-[500] rounded-xl border p-3 shadow-lg backdrop-blur-md"
            style={{ ...panelStyle, maxHeight: "40vh" }}
          >
            <div className="flex items-center gap-2 mb-2">
              <MapPin className="w-4 h-4 shrink-0" style={{ color: BG.accent }} />
              <span className="text-sm font-medium">Vikarabad · {metrics.farmers} farmers</span>
              <Button type="button" size="sm" variant="secondary" className="ml-auto h-8" onClick={fitOverview}>
                Reset
              </Button>
            </div>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search…"
              className="h-9 text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BiocharArtisanalMap;
