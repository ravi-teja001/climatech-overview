#!/usr/bin/env node
/**
 * Build frontend/src/data/biocharArtisanalRecords.json from a tab-separated export.
 * Usage: node scripts/build-biochar-artisanal-json.mjs path/to/export.tsv
 *    or: cat export.tsv | node scripts/build-biochar-artisanal-json.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(__dirname, "../src/data/biocharArtisanalRecords.json");

function parseTsv(text) {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const header = lines[0].split("\t");
  const idx = (name) => header.indexOf(name);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split("\t");
    const get = (name) => {
      const j = idx(name);
      return j >= 0 ? (cols[j] ?? "").trim() : "";
    };
    const num = (name) => {
      const v = get(name);
      if (!v || v.toLowerCase() === "nan") return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    };
    let plots_count = 0;
    const pc = get("plots_count");
    if (pc) {
      const n = parseInt(pc, 10);
      plots_count = Number.isFinite(n) ? n : 0;
    }
    rows.push({
      id: get("id"),
      farmer_name: get("farmer_name"),
      state: get("state"),
      district: get("district"),
      mandal: get("mandal"),
      village: get("village"),
      crop_type: get("crop_type") || "Unknown",
      plots_count,
      total_mapped_area: num("total_mapped_area"),
      total_crop_area: num("total_crop_area"),
      kml_download_link: get("kml_download_link"),
      mapped_area_summary: get("mapped_area_summary"),
      agent_name: get("agent_name"),
    });
  }
  return rows.filter((r) => r.id);
}

const inPath = process.argv[2];
const raw = inPath
  ? fs.readFileSync(inPath, "utf8")
  : fs.readFileSync(0, "utf8");
const records = parseTsv(raw);
fs.writeFileSync(outPath, JSON.stringify(records, null, 0), "utf8");
console.error(`Wrote ${records.length} records → ${outPath}`);
