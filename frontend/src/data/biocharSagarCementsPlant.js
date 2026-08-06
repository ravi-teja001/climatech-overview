/**
 * Industrial Biochar map: Sagar Cements fixed POIs (stakeholder / program markers).
 *
 * - Telangana: Mattampally — https://maps.app.goo.gl/RV4deH2RWV6vicMB8
 * - Andhra Pradesh: Dachepalli integrated cement works — WGS84 16.648359, 79.702465
 *   (e.g. Global Energy Monitor “Dachepalli Cement Plant” location map).
 */

/** @typedef {{ id: string, title: string, subtitle: string, lat: number, lng: number, stateKey: string, googleMapsUrl: string, matchMode: 'stateOverviewOrDistrict' | 'stateDrill1Always', districtKey?: string }} BiocharSagarPlant */

/** @type {BiocharSagarPlant[]} */
export const BIOCHAR_SAGAR_CEMENTS_PLANTS = [
  {
    id: "sagar-cements-mattampally-ts",
    title: "Sagar Cements Limited plant",
    subtitle: "Mattampally · Telangana",
    lat: 16.767183,
    lng: 79.8623625,
    stateKey: "telangana",
    googleMapsUrl: "https://maps.app.goo.gl/RV4deH2RWV6vicMB8",
    matchMode: "stateOverviewOrDistrict",
    districtKey: "suryapet",
  },
  {
    id: "sagar-cements-dachepalli-ap",
    title: "Sagar Cements Limited plant",
    subtitle: "Dachepalli · Andhra Pradesh",
    lat: 16.648359,
    lng: 79.702465,
    stateKey: "andhra pradesh",
    googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=16.648359%2C79.702465",
    matchMode: "stateDrill1Always",
  },
];

/**
 * @param {BiocharSagarPlant} plant
 * @param {string} stateNorm normalized state key (same rules as MapView `normalizeDistrictKey`)
 * @param {string} districtNorm normalized district key
 * @param {string} districtTrimmed raw trimmed district name
 */
export function biocharSagarPlantVisible(plant, stateNorm, districtNorm, districtTrimmed) {
  if (plant.stateKey !== stateNorm) return false;
  if (plant.matchMode === "stateOverviewOrDistrict") {
    const dk = plant.districtKey || "";
    return !districtTrimmed || districtNorm === dk;
  }
  if (plant.matchMode === "stateDrill1Always") return true;
  return false;
}
