import { MANGROVES_RECORDS } from "@/data/mangrovesDataset";

export function parsePlotDetailsAcres(plotDetails) {
  if (!plotDetails || typeof plotDetails !== "string") return 0;
  let sum = 0;
  let m;
  const re = /Plot\s*\d+\s*:\s*([\d.]+)\s*acres/gi;
  while ((m = re.exec(plotDetails)) !== null) {
    const n = Number(m[1]);
    if (Number.isFinite(n)) sum += n;
  }
  return sum;
}

/** District rows for MapView markers (centroid + counts). */
export function getMangroveDistrictMarkersForMap() {
  const byDist = new Map();
  for (const r of MANGROVES_RECORDS) {
    const d = String(r.district || "Unknown").trim() || "Unknown";
    if (!byDist.has(d)) {
      byDist.set(d, { rows: [], latSum: 0, lngSum: 0, n: 0 });
    }
    const g = byDist.get(d);
    g.rows.push(r);
    const la = Number(r.latitude);
    const ln = Number(r.longitude);
    if (Number.isFinite(la) && Number.isFinite(ln)) {
      g.latSum += la;
      g.lngSum += ln;
      g.n += 1;
    }
  }
  return [...byDist.entries()]
    .map(([district, g]) => ({
      district,
      name: district,
      center_lat: g.n ? g.latSum / g.n : null,
      center_lng: g.n ? g.lngSum / g.n : null,
      total_projects: g.rows.length,
      farmer_count: g.rows.length,
      total_area: g.rows.reduce((s, x) => s + parsePlotDetailsAcres(x.plot_details), 0),
    }))
    .filter((m) => m.center_lat != null && m.center_lng != null);
}

export function searchMangroveLocations(query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (q.length < 2) return [];
  const out = [];
  const seen = new Set();
  for (const r of MANGROVES_RECORDS) {
    const hay = [r.village, r.block, r.district, r.state]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    if (!hay.includes(q)) continue;
    const la = Number(r.latitude);
    const ln = Number(r.longitude);
    const key = `${r.farmer_id}|${r.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      type: "village",
      project_type: "mangroves",
      name: r.village || r.block || r.district,
      village: r.village || "",
      block: r.block || "",
      district: r.district,
      state: r.state,
      lat: Number.isFinite(la) ? la : undefined,
      lng: Number.isFinite(ln) ? ln : undefined,
      farmer_id: r.farmer_id,
    });
    if (out.length >= 14) break;
  }
  return out;
}

function normStatus(s) {
  const t = String(s ?? "").trim().toLowerCase();
  if (!t) return "Recorded";
  if (t === "pending") return "Pending review";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function blockLabel(row) {
  const b = String(row.block ?? "").trim();
  if (b) return b;
  const d = String(row.district ?? "").trim();
  return d ? `${d} · block N/A` : "Unspecified";
}

/**
 * KPIs for dashboard + insights headline.
 */
export function getMangroveDashboardMetrics(records = MANGROVES_RECORDS) {
  const sites = records.length;
  const plots = records.reduce((s, r) => s + Number(r.plots_count || 0), 0);
  const acres = records.reduce((s, r) => s + parsePlotDetailsAcres(r.plot_details), 0);
  return { sites, plots, acres };
}

export function mangrovePieByDistrict(records = MANGROVES_RECORDS) {
  const m = new Map();
  for (const r of records) {
    const name = String(r.district || "Unknown").trim() || "Unknown";
    m.set(name, (m.get(name) || 0) + 1);
  }
  return [...m.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function mangrovePiePlotsByDistrict(records = MANGROVES_RECORDS) {
  const m = new Map();
  for (const r of records) {
    const name = String(r.district || "Unknown").trim() || "Unknown";
    m.set(name, (m.get(name) || 0) + Number(r.plots_count || 0));
  }
  return [...m.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function mangrovePieByBlock(records = MANGROVES_RECORDS) {
  const m = new Map();
  for (const r of records) {
    const name = blockLabel(r);
    m.set(name, (m.get(name) || 0) + 1);
  }
  return [...m.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function mangrovePieMappingStatus(records = MANGROVES_RECORDS) {
  const m = new Map();
  for (const r of records) {
    const name = normStatus(r.mapping_status);
    m.set(name, (m.get(name) || 0) + 1);
  }
  return [...m.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}
