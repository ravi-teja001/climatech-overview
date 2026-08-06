/**
 * Static artisanal biochar farmer rows (Vikarabad). Source: program export.
 * Regenerate JSON with: `node scripts/build-biochar-artisanal-json.mjs < path/to/export.tsv`
 */
import raw from "./biocharArtisanalRecords.json";

export const BIOCHAR_ARTISANAL_RECORDS = Array.isArray(raw) ? raw : [];
