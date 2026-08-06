/**
 * Stakeholder / program headline figures for Mangroves (Odisha).
 * Source: product reference — India L0 tooltip (farmers, area, villages, plantations, emissions) + map stats/footer still use mapped sites, plots, restoration, buffer where needed.
 */
export const MANGROVE_PUBLISHED_KPIS = {
  /** Map / India L0 tooltip (image 1) */
  mappedSites: 49,
  totalPlots: 141,
  restorationAreaAcres: 811.11,
  /** Shown on outer-buffer band tooltip footer */
  outerBufferKm: 78.0,
  /** Headline table (image 2) */
  farmers: 97,
  programAreaAcres: 815,
  villages: 50,
  plantationsPerHa: "2,500 per ha",
  emissionReduction: "4,950 tCO₂e / Year",
};

/** Lines for All-radisu / Leaflet program tooltips (Odisha hub card). */
export function getMangroveProgramTooltipKpiLines() {
  const p = MANGROVE_PUBLISHED_KPIS;
  return [
    { label: "Farmers", value: p.farmers.toLocaleString() },
    {
      label: "Program area",
      value: `${p.programAreaAcres.toLocaleString()} acres`,
    },
    { label: "Villages", value: p.villages.toLocaleString() },
    { label: "Plantations", value: p.plantationsPerHa },
    { label: "Emission reduction", value: p.emissionReduction },
  ];
}

/** Subline under map stats card (restoration + buffer from reference). */
export function getMangroveMapStatsFooterNote() {
  const p = MANGROVE_PUBLISHED_KPIS;
  return `Restoration ${p.restorationAreaAcres.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} acres · Outer buffer ${p.outerBufferKm} km`;
}

/** MapView bottom stats panel: six headline cells. */
export function getMangroveMapStatsPanelCells() {
  const p = MANGROVE_PUBLISHED_KPIS;
  return [
    { label: "Farmers", value: p.farmers.toLocaleString() },
    { label: "Area (acres)", value: p.programAreaAcres.toLocaleString() },
    { label: "Villages", value: p.villages.toLocaleString() },
    { label: "Plantations", value: p.plantationsPerHa },
    { label: "Emission reduction", value: p.emissionReduction },
    {
      label: "Mapped sites · plots",
      value: `${p.mappedSites.toLocaleString()} · ${p.totalPlots.toLocaleString()}`,
    },
  ];
}
