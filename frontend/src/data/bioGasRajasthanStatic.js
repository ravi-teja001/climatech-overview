/**
 * Rajasthan biodigester installations (completed units) — reference dataset for charts + map.
 * Headline total 350 units; district/installer/block splits scale proportionally.
 */

export const BIO_GAS_RAJASTHAN_TOTAL = 350;

export const BIO_GAS_RAJASTHAN_META = {
  label: "Biodigester",
  subtitle: "Completed household digesters",
  region: "Rajasthan",
};

/**
 * Second India All-radisu L0 Bio-Gas hub — Telangana project HQ (17°41′43.3″N, 78°34′15.1″E).
 * The Rajasthan hub stays at the weighted centroid of {@link BIO_GAS_RAJASTHAN_DISTRICT_GEO}.
 */
export const BIO_GAS_ALL_RADISU_MAP_HUB = { lat: 17.695361, lng: 78.570861 };
export const BIO_GAS_ALL_RADISU_MAP_REGION = "Telangana";

/** DMS from project “Coordinates for project location” table (display only). */
export const BIO_GAS_TELANGANA_HUB_COORDS_LABEL = "17°41′43.3″N · 78°34′15.1″E";

/**
 * Buffer palette for Telangana Bio-Gas map (blue outer → green inner, red hub) — visual only, not Varri data.
 */
export const BIO_GAS_TELANGANA_VARI_RING_PALETTE = {
  outer: { stroke: "#1e88e5", fill: "#90caf9" },
  mid: { stroke: "#689f38", fill: "#c5e1a5" },
  inner: { stroke: "#aed581", fill: "#e8f5d4" },
  hubStroke: "#ffffff",
  hubFill: "#c62828",
};

/** Telangana Bio-Gas map chrome (ring scale uses totalFarmers). KPI lines use {@link BIO_GAS_TELANGANA_ALL_RADISU_TOOLTIP_LINES}. */
export const BIO_GAS_TELANGANA_OVERVIEW = {
  projectLabel: "Bio-Gas (All-radisu)",
  state: "Telangana",
  /** Scales buffer ring radii (internal; not shown in the Sites list). */
  totalFarmers: 58400,
};

/** Single project site — Shamirpet (Telangana plant hub). */
export const BIO_GAS_TELANGANA_SINGLE_SITE_NAME = "Shamirpet";

/**
 * One map row only: {@link BIO_GAS_ALL_RADISU_MAP_HUB} (17°41′43.3″N, 78°34′15.1″E). Ring size scales from headline farmer count.
 */
export const BIO_GAS_TELANGANA_SINGLE_SITE_ROW = {
  name: BIO_GAS_TELANGANA_SINGLE_SITE_NAME,
  value: BIO_GAS_TELANGANA_OVERVIEW.totalFarmers,
};

export const BIO_GAS_TELANGANA_SINGLE_SITE_GEO = {
  [BIO_GAS_TELANGANA_SINGLE_SITE_NAME]: {
    lat: BIO_GAS_ALL_RADISU_MAP_HUB.lat,
    lng: BIO_GAS_ALL_RADISU_MAP_HUB.lng,
  },
};

/**
 * Varri map stats-strip header green (same as {@link PROJECT_TYPES.varri} in MapView).
 */
export const BIO_GAS_TELANGANA_VARRI_HEADER_GREEN = "#059669";

/**
 * Two 3-column strips matching Varri Telangana map panel layout (Bio-Gas KPIs).
 */
export const BIO_GAS_TELANGANA_VARRI_PANEL_GRIDS = [
  {
    headers: ["Units of Capacity", "Capacity", "Litter Processed"],
    values: ["2", "2600 Cum", "36 TPD"],
  },
  {
    headers: ["Biogas Generated", "Electricity Gen. (Annual)", "Emission Reduction"],
    values: ["2600 Cum", "1000 MW", "27,639 tCo2Eq / Year"],
  },
];

/**
 * All-radisu map tooltips for the Telangana Bio-Gas hub (same figures as {@link BIO_GAS_TELANGANA_VARRI_PANEL_GRIDS}).
 */
export const BIO_GAS_TELANGANA_ALL_RADISU_TOOLTIP_LINES = [
  { label: "Units of Capacity", value: "2" },
  { label: "Capacity", value: "2600 Cum" },
  { label: "Litter Processed", value: "36 TPD" },
  { label: "Biogas Generated", value: "2600 Cum" },
  { label: "Electricity Generation (Annual)", value: "1000 MW" },
  { label: "Emission Reduction", value: "27,639 tCo2Eq / Year" },
];

/**
 * Shamirpet / Telangana Bio-Gas insights table only (dashboard + map overview CTA).
 * Columns: metric · numeric value · unit (first row carries capacity in the unit column per product brief).
 */
export const BIO_GAS_TELANGANA_INSIGHTS_KPI_ROWS = [
  { label: "Units of Capacity", value: "2", unit: "2600 Cum" },
  { label: "Litter Processed", value: "36", unit: "TPD" },
  { label: "Biogas Generated", value: "2600", unit: "Cum" },
  { label: "Electricity Generation (Annual)", value: "1000", unit: "MW" },
  { label: "Emission Reduction", value: "27639", unit: "tCo2Eq / Year" },
];

/** `useLocation` state key + `?region=telangana` for Bio-Gas Telangana KPI insights layout. */
export const BIO_GAS_INSIGHTS_TELANGANA_STATE_KEY = "bioGasInsightsRegion";
export const BIO_GAS_INSIGHTS_TELANGANA_REGION = "telangana";

/** Approximate district HQs for map markers. */
export const BIO_GAS_RAJASTHAN_DISTRICT_GEO = {
  Udaipur: { lat: 24.5854, lng: 73.7125 },
  Tonk: { lat: 26.1647, lng: 75.7891 },
  Pali: { lat: 25.7711, lng: 73.3234 },
  Sirohi: { lat: 24.8856, lng: 72.8526 },
  Banswara: { lat: 23.5465, lng: 74.4349 },
  Kota: { lat: 25.1825, lng: 75.839 },
  Jhalawar: { lat: 24.5973, lng: 76.1608 },
  Bundi: { lat: 25.4413, lng: 75.6404 },
  Jalore: { lat: 25.1256, lng: 72.1417 },
};

/** Sums to {@link BIO_GAS_RAJASTHAN_TOTAL}. */
export const BIO_GAS_RAJASTHAN_BY_DISTRICT = [
  { name: "Udaipur", value: 116 },
  { name: "Banswara", value: 52 },
  { name: "Tonk", value: 49 },
  { name: "Sirohi", value: 49 },
  { name: "Pali", value: 45 },
  { name: "Jhalawar", value: 13 },
  { name: "Kota", value: 11 },
  { name: "Bundi", value: 9 },
  { name: "Jalore", value: 6 },
].sort((a, b) => b.value - a.value);

/** Sums to {@link BIO_GAS_RAJASTHAN_TOTAL}. */
export const BIO_GAS_RAJASTHAN_BY_INSTALLER = [
  { name: "Jagdish", value: 79 },
  { name: "Prakash", value: 71 },
  { name: "Surendra", value: 52 },
  { name: "Rajendra", value: 41 },
  { name: "Basu ram", value: 34 },
  { name: "Mangi lal", value: 30 },
  { name: "Chenaram", value: 22 },
  { name: "Govind", value: 9 },
  { name: "Dinesh", value: 6 },
  { name: "Abhay Thakur", value: 6 },
].sort((a, b) => b.value - a.value);

/**
 * Headline program metrics for biodigester map legend (L1: Rajasthan, AP, Karnataka, Odisha, …) — same figures as product brief; not per-state Supabase roll-ups.
 * @returns {Array<{ label: string, value: string }>}
 */
export function getBiodigesterRajasthanMapPanelKpiLines() {
  const n = (x) => Number(x).toLocaleString("en-IN");
  return [
    { label: "Units Installed", value: n(1000) },
    { label: "Households benefitted", value: n(4000) },
    { label: "Biogas Generated", value: `${n(600000)} Cum` },
    { label: "Slurry Produced", value: "30 mn litres" },
    { label: "Emission Reduction", value: `${n(6000)} tCO₂e / Year` },
  ];
}

/**
 * Top blocks + remainder — sums to {@link BIO_GAS_RAJASTHAN_TOTAL}.
 */
export const BIO_GAS_RAJASTHAN_BY_BLOCK = [
  { name: "Kherwada", value: 45 },
  { name: "Garhi", value: 41 },
  { name: "Bali", value: 34 },
  { name: "Gogunda", value: 26 },
  { name: "Niwai", value: 22 },
  { name: "Pindwara", value: 19 },
  { name: "Abu Road", value: 15 },
  { name: "Uniyara", value: 15 },
  { name: "Other blocks", value: 133 },
].sort((a, b) => b.value - a.value);

/** Leaflet frame for the Biodigester map default (Rajasthan installations overview). */
export const BIODIGESTER_RAJASTHAN_MAP_VIEW = { lat: 26.75, lng: 74.0, zoom: 6.85 };

/**
 * District hub rows for MapView / Supabase-shaped drill — same totals as {@link BIO_GAS_RAJASTHAN_BY_DISTRICT}.
 * @returns {Array<{ name: string, district: string, state: string, total_projects: number, center_lat: number, center_lng: number }>}
 */
export function getBiodigesterRajasthanStaticDistrictMarkers() {
  return BIO_GAS_RAJASTHAN_BY_DISTRICT.map(({ name, value }) => {
    const geo = BIO_GAS_RAJASTHAN_DISTRICT_GEO[name];
    return {
      name,
      district: name,
      state: "Rajasthan",
      total_projects: value,
      center_lat: geo?.lat ?? 26.9124,
      center_lng: geo?.lng ?? 75.7873,
    };
  });
}

/** Single India L0 state hub row (weighted centroid of {@link getBiodigesterRajasthanStaticDistrictMarkers}). */
export function getBiodigesterRajasthanStaticStateMarker() {
  const districts = getBiodigesterRajasthanStaticDistrictMarkers();
  const sumLat = districts.reduce((s, m) => s + Number(m.center_lat), 0);
  const sumLng = districts.reduce((s, m) => s + Number(m.center_lng), 0);
  const n = districts.length || 1;
  return {
    name: "Rajasthan",
    state: "Rajasthan",
    total_projects: BIO_GAS_RAJASTHAN_TOTAL,
    center_lat: sumLat / n,
    center_lng: sumLng / n,
  };
}

const normKey = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

/** Same inner/mid/outer scale as MapView `varriDistrictBufferRadiiM` (installations ∝ count). */
export function biodigesterRajasthanBufferRadiiM(totalProjects) {
  const t = Math.max(1, Number(totalProjects) || 1);
  const s = Math.sqrt(t);
  const inner = Math.min(30000, Math.max(9000, 5200 + s * 92));
  const mid = Math.round(inner * 1.45);
  const outer = Math.round(inner * 2.25);
  return { inner, mid, outer };
}

function scatterHash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function spreadInDisk(hubLat, hubLng, radiusM, seedStr) {
  const seed = scatterHash32(seedStr);
  const seed2 = scatterHash32(`${seedStr}|buf`);
  const twoPi = 2 * Math.PI;
  const angle = (seed / 4294967296) * twoPi;
  const u = (seed2 >>> 0) / 4294967296;
  const rM = Math.sqrt(Math.max(0, Math.min(1, u))) * radiusM * 0.98;
  const cosLat = Math.cos((hubLat * Math.PI) / 180) || 1;
  const dLat = (rM * Math.cos(angle)) / 111320;
  const dLng = (rM * Math.sin(angle)) / (111320 * cosLat);
  return { lat: hubLat + dLat, lng: hubLng + dLng };
}

/**
 * Deterministic “installation” dots inside the inner buffer only (reference dataset; no per-row GPS).
 * @param {string} districtName
 * @returns {Array<{ id: string, rowId: string, district: string, mandal: string, village: string, farmer_name: string, lat: number, lng: number, fromGps: boolean, _rajasthanReference: boolean }>}
 */
export function getBiodigesterRajasthanSyntheticDotsForDistrict(districtName) {
  const key = normKey(districtName);
  if (!key) return [];
  const row = BIO_GAS_RAJASTHAN_BY_DISTRICT.find((r) => normKey(r.name) === key);
  if (!row) return [];
  const geo = BIO_GAS_RAJASTHAN_DISTRICT_GEO[row.name];
  const hubLat = Number(geo?.lat);
  const hubLng = Number(geo?.lng);
  if (!Number.isFinite(hubLat) || !Number.isFinite(hubLng)) return [];
  const n = Math.max(1, Math.round(Number(row.value) || 0));
  const { inner } = biodigesterRajasthanBufferRadiiM(n);
  const dots = [];
  for (let i = 0; i < n; i++) {
    const pos = spreadInDisk(hubLat, hubLng, inner, `raj-bd|${row.name}|${i}`);
    dots.push({
      id: `raj-bd-${normKey(row.name)}-${i}`,
      rowId: `raj-synth-${row.name}-${i}`,
      district: row.name,
      mandal: "",
      village: "",
      farmer_name: `Installation ${i + 1}`,
      lat: pos.lat,
      lng: pos.lng,
      fromGps: true,
      _rajasthanReference: true,
    });
  }
  return dots;
}

/** All reference installation dots for every Rajasthan district (state L1 map overview). */
export function getBiodigesterRajasthanSyntheticDotsAllDistricts() {
  return BIO_GAS_RAJASTHAN_BY_DISTRICT.flatMap((r) =>
    getBiodigesterRajasthanSyntheticDotsForDistrict(r.name),
  );
}
