import { BIOCHAR_ARTISANAL_RECORDS } from "./biocharArtisanalRecords";
import { getArtisanalFarmerMapPoints } from "./biocharArtisanalGeo";

function pieFromMap(countMap) {
  return [...countMap.entries()]
    .map(([name, value]) => ({ name, value }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
}

/** @param {(r: object) => string} keyFn */
function aggregateCount(keyFn, records = BIOCHAR_ARTISANAL_RECORDS) {
  const m = new Map();
  for (const r of records) {
    const k = String(keyFn(r) || "").trim() || "Unknown";
    m.set(k, (m.get(k) || 0) + 1);
  }
  return pieFromMap(m, "name");
}

export function artisanalPieByMandal(records = BIOCHAR_ARTISANAL_RECORDS) {
  return aggregateCount((r) => r.mandal, records);
}

export function artisanalPieByCrop(records = BIOCHAR_ARTISANAL_RECORDS) {
  return aggregateCount((r) => r.crop_type, records);
}

export function hasArtisanalPlotBoundary(r) {
  const kml = String(r.kml_download_link || "").trim();
  const ma = r.total_mapped_area;
  return Boolean(kml) || (ma != null && Number.isFinite(Number(ma)) && Number(ma) > 0);
}

/** Farmers with KML / mapped area vs recorded only */
export function artisanalPieMappingStatus(records = BIOCHAR_ARTISANAL_RECORDS) {
  let mapped = 0;
  let notMapped = 0;
  for (const r of records) {
    if (hasArtisanalPlotBoundary(r)) mapped += 1;
    else notMapped += 1;
  }
  const out = [];
  if (mapped) out.push({ name: "Plot boundary / mapped area", value: mapped });
  if (notMapped) out.push({ name: "No boundary yet", value: notMapped });
  return out;
}

export function artisanalPieByAgent(records = BIOCHAR_ARTISANAL_RECORDS) {
  return aggregateCount((r) => r.agent_name || "Unassigned", records).slice(0, 12);
}

export function getArtisanalUniqueVillageCount(records = BIOCHAR_ARTISANAL_RECORDS) {
  return new Set(
    records.map((r) => String(r.village || "").trim().toLowerCase()).filter(Boolean),
  ).size;
}

/** Map search: same shape as mangrove search results for MapView handlers. */
export function searchArtisanalMapLocations(query, records = BIOCHAR_ARTISANAL_RECORDS) {
  const rows = searchArtisanalRecords(query, records);
  const pts = new Map(getArtisanalFarmerMapPoints(records).map((p) => [p.id, p]));
  return rows.map((r) => {
    const p = pts.get(r.id);
    return {
      type: "village",
      project_type: "biocharArtisanal",
      name: r.village || r.mandal || r.farmer_name,
      village: r.village || "",
      mandal: r.mandal || "",
      district: r.district || "Vikarabad",
      state: r.state || "Telangana",
      lat: p?.lat,
      lng: p?.lng,
      farmer_row_id: r.id,
    };
  });
}

/** Stakeholder farm-land headline (Dashboard card + map program metrics). */
export const ARTISANAL_PUBLISHED_FARM_LAND_ACRES = 6000;

/**
 * Published headline metrics for India L0 hub tooltip (Projects by Type) — stakeholder figures, not row sums.
 */
export function getArtisanalIndiaL0TooltipLines() {
  const n = (x) => Number(x).toLocaleString("en-IN");
  return [
    { label: "Kontikis", value: n(18) },
    { label: "Farm Land", value: `${n(ARTISANAL_PUBLISHED_FARM_LAND_ACRES)} acres` },
    { label: "Villages", value: n(20) },
    { label: "Biomass Collected", value: n(9000) },
    { label: "Biochar Produced", value: n(2700) },
    { label: "Emission Reduction", value: `${n(5400)} tCo2Eq / Year` },
  ];
}

export function getArtisanalDashboardMetrics(records = BIOCHAR_ARTISANAL_RECORDS) {
  const farmers = records.length;
  let cropAcres = 0;
  let mappedAcres = 0;
  let plots = 0;
  for (const r of records) {
    const c = Number(r.total_crop_area);
    const m = Number(r.total_mapped_area);
    if (Number.isFinite(c)) cropAcres += c;
    if (Number.isFinite(m)) mappedAcres += m;
    plots += Number(r.plots_count) || 0;
  }
  return { farmers, cropAcres, mappedAcres, plots };
}

export function searchArtisanalRecords(query, records = BIOCHAR_ARTISANAL_RECORDS) {
  const q = String(query ?? "")
    .trim()
    .toLowerCase();
  if (q.length < 2) return [];
  const out = [];
  for (const r of records) {
    const hay = [r.farmer_name, r.village, r.mandal, r.district, r.crop_type]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!hay.includes(q)) continue;
    out.push(r);
    if (out.length >= 20) break;
  }
  return out;
}
