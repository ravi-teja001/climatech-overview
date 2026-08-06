/**
 * Writes .env.production.local for `npm run build` (Biochar JWT + API URL).
 * Sources (merged, later overrides): repo .env, repo .env.local, frontend/.env.local
 * API URL: REACT_APP_BIOCHAR_API_URL > BIOCHAR_API_TARGET > VITE_API_BASE_URL > default Railway
 * Used by deploy-s3.sh. .env.production.local is gitignored.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const repoRoot = path.join(root, '..');
const envLocalPath = path.join(root, '.env.local');
const outPath = path.join(root, '.env.production.local');

const DEFAULT_API = 'https://sowandreap-biochara-production.up.railway.app';

function parseDotEnv(content) {
  const m = {};
  for (const line of content.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith('#')) continue;
    const eq = t.indexOf('=');
    if (eq < 1) continue;
    let key = t.slice(0, eq).trim();
    let val = t.slice(eq + 1).trim();
    if (key.startsWith('export ')) key = key.slice(7).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    m[key] = val;
  }
  return m;
}

/** Merge later files over earlier (repo .env → repo .env.local → frontend/.env.local). */
function loadMergedEnv() {
  const paths = [
    path.join(repoRoot, '.env'),
    path.join(repoRoot, '.env.local'),
    envLocalPath,
  ].filter((p) => fs.existsSync(p));
  let merged = {};
  for (const p of paths) {
    try {
      merged = { ...merged, ...parseDotEnv(fs.readFileSync(p, 'utf8')) };
    } catch {
      /* skip */
    }
  }
  return merged;
}

let token = '';
let apiUrl = DEFAULT_API;
let tempStatsPath = '/api/admin/temp-upload-stats';

const parsed = loadMergedEnv();
token = (parsed.BIOCHAR_API_TOKEN || '').trim();

if (parsed.REACT_APP_BIOCHAR_API_URL && String(parsed.REACT_APP_BIOCHAR_API_URL).trim()) {
  apiUrl = String(parsed.REACT_APP_BIOCHAR_API_URL).trim().replace(/\/$/, '');
} else if (parsed.BIOCHAR_API_TARGET && String(parsed.BIOCHAR_API_TARGET).trim()) {
  apiUrl = String(parsed.BIOCHAR_API_TARGET).trim().replace(/\/$/, '');
} else if (parsed.VITE_API_BASE_URL && String(parsed.VITE_API_BASE_URL).trim()) {
  apiUrl = String(parsed.VITE_API_BASE_URL).trim().replace(/\/$/, '');
  console.log('[ensure-production-env] Using VITE_API_BASE_URL → REACT_APP_BIOCHAR_API_URL');
}

if (
  parsed.REACT_APP_BIOCHAR_TEMP_UPLOAD_STATS_PATH &&
  String(parsed.REACT_APP_BIOCHAR_TEMP_UPLOAD_STATS_PATH).trim()
) {
  tempStatsPath = String(parsed.REACT_APP_BIOCHAR_TEMP_UPLOAD_STATS_PATH).trim();
}

if (!token) {
  if (fs.existsSync(outPath)) {
    console.warn(
      '[ensure-production-env] No BIOCHAR_API_TOKEN in .env.local — using existing .env.production.local',
    );
    process.exit(0);
  }
  console.error(
    '[ensure-production-env] Add BIOCHAR_API_TOKEN to frontend/.env.local (dev proxy token) or create .env.production.local manually.',
  );
  process.exit(1);
}

const body = [
  `REACT_APP_BIOCHAR_API_URL=${apiUrl}`,
  `REACT_APP_BIOCHAR_TOKEN=${token}`,
  `REACT_APP_BIOCHAR_TEMP_UPLOAD_STATS_PATH=${tempStatsPath}`,
  '',
].join('\n');

fs.writeFileSync(outPath, body);
console.log('[ensure-production-env] Wrote .env.production.local (Biochar JWT for production build)');
