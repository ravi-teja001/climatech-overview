import { BIOCHAR_ARTISANAL_RECORDS } from "./biocharArtisanalRecords";

/** Approximate mandal hubs in Vikarabad district (for map clustering). Extend when new mandals appear in data. */
const MANDAL_CENTERS = {
  Pargi: { lat: 17.3528, lng: 77.8167 },
  Pudur: { lat: 17.4047, lng: 77.8747 },
  Manchanpalle: { lat: 17.392, lng: 77.848 },
  Kadlapur: { lat: 17.328, lng: 77.792 },
  Syedmalkapur: { lat: 17.318, lng: 77.805 },
  Naskal: { lat: 17.36, lng: 77.83 },
  Madharam: { lat: 17.338, lng: 77.818 },
  Nagulapalle: { lat: 17.365, lng: 77.798 },
  Basireddipalle: { lat: 17.342, lng: 77.772 },
  Rangapur: { lat: 17.308, lng: 77.785 },
  "Rangapur Thanda": { lat: 17.305, lng: 77.788 },
  Mallemoniguda: { lat: 17.355, lng: 77.86 },
  Mallemonigudam: { lat: 17.355, lng: 77.86 },
  Roopkhanpet: { lat: 17.29, lng: 77.77 },
  Nazeerabad: { lat: 17.348, lng: 77.808 },
  Barkatpalle: { lat: 17.37, lng: 77.88 },
  Sirgapalle: { lat: 17.4, lng: 77.82 },
  "Hanuman Ganji Thanda": { lat: 17.322, lng: 77.815 },
};

function hashId(id) {
  let h = 2166136261;
  const s = String(id || "");
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

/** One point per farmer — jittered around mandal hub (no GPS in source). */
export function getArtisanalFarmerMapPoints(records = BIOCHAR_ARTISANAL_RECORDS) {
  return records.map((r) => {
    const hub = MANDAL_CENTERS[r.mandal] || { lat: 17.33, lng: 77.9 };
    const h = hashId(r.id);
    const a = (h % 360) * (Math.PI / 180);
    const rad = 0.012 + ((h >>> 8) % 800) / 100000;
    const dLat = Math.cos(a) * rad;
    const dLng = (Math.sin(a) * rad) / Math.cos((hub.lat * Math.PI) / 180 || 1e-6);
    return {
      ...r,
      lat: hub.lat + dLat,
      lng: hub.lng + dLng,
    };
  });
}

export function getArtisanalMandalHubMarkers(records = BIOCHAR_ARTISANAL_RECORDS) {
  const byM = new Map();
  for (const r of records) {
    const m = String(r.mandal || "Unknown").trim() || "Unknown";
    if (!byM.has(m)) byM.set(m, { mandal: m, count: 0, cropAcres: 0 });
    const g = byM.get(m);
    g.count += 1;
    const c = Number(r.total_crop_area);
    if (Number.isFinite(c)) g.cropAcres += c;
  }
  return [...byM.values()].map((g) => {
    const hub = MANDAL_CENTERS[g.mandal] || { lat: 17.33, lng: 77.9 };
    return {
      name: g.mandal,
      mandal: g.mandal,
      /** MapView ring isolate key (one hub per mandal; same pattern as Varri district name). */
      district: g.mandal,
      state: "Telangana",
      total_projects: g.count,
      farmer_count: g.count,
      total_area: g.cropAcres,
      center_lat: hub.lat,
      center_lng: hub.lng,
    };
  });
}

export const ARTISANAL_MAP_BOUNDS = [
  [17.15, 77.65],
  [17.55, 78.05],
];

export const ARTISANAL_MAP_CENTER = [17.36, 77.87];
export const ARTISANAL_MAP_ZOOM = 10.2;
