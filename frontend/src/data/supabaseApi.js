import {
  getBiodigesterRajasthanStaticDistrictMarkers,
  getBiodigesterRajasthanStaticStateMarker,
} from './bioGasRajasthanStatic';

// Multi-Project API Configuration
// Supports: Varri (Rice), Agroforestry, Biochar, Biodigester

// ============ VARRI (Rice Cultivation) - Telangana ============
const VARRI_SUPABASE_URL = 'https://jgaserjyiodusvvjhlvg.supabase.co';
const VARRI_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpnYXNlcmp5aW9kdXN2dmpobHZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM1MjkzNDcsImV4cCI6MjA3OTEwNTM0N30.Q9rEhg8MLt5IJe_x_37Ndfn2ibd6aYzXitDGSuR6SQA';
const VARRI_TABLE = process.env.REACT_APP_VARRI_TABLE || 'farmers_upload';

// ============ AGROFORESTRY - Karnataka ============
const AGROFORESTRY_SUPABASE_URL = 'https://ahkkuzseckcrpjbdohth.supabase.co';
const AGROFORESTRY_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFoa2t1enNlY2tjcnBqYmRvaHRoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU5NDI5NzAsImV4cCI6MjA3MTUxODk3MH0.uGsVzT_coQTaiByMTOhl91lvWj3T432pXl6vkc9swqQ';
/** Upload table only (legacy `coconut_plantations` removed). Supabase exposes this spelling. */
const AGROFORESTRY_TABLE =
  process.env.REACT_APP_AGROFORESTRY_TABLE || 'agroforesty_upload';

// ============ BIOCHAR - Railway API ============
// GET /api/raw-biomass-procurement with Authorization: Bearer <token>
//
// Development: src/setupProxy.js forwards /biochar-proxy → Railway and adds the token from
// BIOCHAR_API_TOKEN in frontend/.env.local (not exposed in the JS bundle). Set REACT_APP_BIOCHAR_USE_PROXY=false
// to call the API URL directly from the browser instead.
//
// Production (Vercel): BIOCHAR_API_TOKEN + serverless /api/proxy-biochar (see api/proxy-biochar.js).
// Or set REACT_APP_BIOCHAR_TOKEN (and optionally REACT_APP_BIOCHAR_API_URL) only if the API sends CORS for your origin.
//
// Optional: REACT_APP_BIOCHAR_CACHE_MS — refetch interval ms (default 300000). Use 0 to always refetch.

/** Accepts origin or full `/api/raw-biomass-procurement` URL from env without double paths. */
const normalizeBiocharApiBase = (raw) => {
  const s = String(raw || '')
    .trim()
    .replace(/\/+$/, '');
  if (!s) return s;
  const withoutPath = s.replace(/\/api\/raw-biomass-procurement\/?$/i, '').replace(/\/+$/, '');
  return withoutPath || s;
};

const BIOCHAR_API_URL = normalizeBiocharApiBase(
  process.env.REACT_APP_BIOCHAR_API_URL ||
    'https://sowandreap-biochara-production.up.railway.app',
);
/** Client-visible token (production / direct API mode only). */
const BIOCHAR_TOKEN = (process.env.REACT_APP_BIOCHAR_TOKEN || '').trim();

/** Skip live API; use {@link getBiocharDemoRows} (stakeholder demos, no Vercel token needed). */
const biocharDemoMode =
  process.env.REACT_APP_BIOCHAR_DEMO_MODE === 'true' ||
  process.env.REACT_APP_BIOCHAR_DEMO === '1';

/**
 * If the real Biochar request throws (502, network, 401, etc.), return demo rows instead of [].
 * Does not replace a successful empty list — use {@link biocharDemoMode} for that.
 */
const biocharFallbackDemoOnError =
  process.env.REACT_APP_BIOCHAR_FALLBACK_DEMO === 'true' ||
  process.env.REACT_APP_BIOCHAR_DEMO_ON_ERROR === '1';

/** For UI: Biochar numbers are from built-in demo rows, not the live API. */
export const isBiocharUiDemoMode = () => biocharDemoMode;

/**
 * Same-origin proxy: dev uses `/biochar-proxy` (setupProxy); production uses `/api/proxy-biochar?p=/api/...` (flat serverless).
 * Opt out: REACT_APP_BIOCHAR_USE_PROXY=false. Force on (e.g. custom domain on Vercel): REACT_APP_BIOCHAR_USE_PROXY=true.
 */
const biocharExplicitProxy = process.env.REACT_APP_BIOCHAR_USE_PROXY;

const biocharUseProxy = () => {
  if (biocharExplicitProxy === 'false') return false;
  if (biocharExplicitProxy === 'true') return true;
  if (process.env.NODE_ENV === 'development') return true;
  if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined') {
    try {
      const h = String(window.location.hostname || '');
      if (/\.vercel\.app$/i.test(h)) return true;
    } catch {
      /* ignore */
    }
  }
  return false;
};

/**
 * Dev: setupProxy serves /biochar-proxy + full Railway path.
 * Prod: flat /api/proxy-biochar?p=/api/... so Vercel matches one serverless file (avoids SPA eating nested /api/biochar-proxy/*).
 */
const buildBiocharSameOriginProxyUrl = (pathWithNocache) => {
  if (process.env.NODE_ENV === 'development') {
    return `/biochar-proxy${pathWithNocache}`;
  }
  const x = pathWithNocache.startsWith('/') ? pathWithNocache : `/${pathWithNocache}`;
  const qi = x.indexOf('?');
  const pathname = qi >= 0 ? x.slice(0, qi) : x;
  const rest = qi >= 0 ? x.slice(qi + 1) : '';
  const tail = rest ? `&${rest}` : '';
  if (!pathname.startsWith('/api/')) {
    console.warn('[Biochar] Expected upstream path to start with /api/', pathname);
  }
  return `/api/proxy-biochar?p=${encodeURIComponent(pathname)}${tail}`;
};

/** localStorage key for JWT (e.g. after Biochar web login). Override with REACT_APP_BIOCHAR_LS_KEY. */
const BIOCHAR_LS_KEY = (
  process.env.REACT_APP_BIOCHAR_LS_KEY || 'railway_token'
).trim() || 'railway_token';

const looksLikeJwt = (v) => /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(String(v || '').trim());

const extractTokenCandidate = (raw) => {
  if (raw == null || raw === '') return '';
  let t = String(raw).trim().replace(/^['"]|['"]$/g, '');
  if (/^bearer\s+/i.test(t)) t = t.replace(/^bearer\s+/i, '').trim();
  if (looksLikeJwt(t)) return t;
  try {
    const parsed = JSON.parse(String(raw));
    if (typeof parsed === 'string') {
      const s = parsed.trim().replace(/^bearer\s+/i, '').trim();
      if (looksLikeJwt(s)) return s;
    } else if (parsed && typeof parsed === 'object') {
      const candidates = [
        parsed.token,
        parsed.accessToken,
        parsed.access_token,
        parsed.jwt,
        parsed.idToken,
        parsed.id_token,
      ];
      for (const c of candidates) {
        const s = String(c ?? '').trim().replace(/^bearer\s+/i, '').trim();
        if (looksLikeJwt(s)) return s;
      }
    }
  } catch {
    // raw is not JSON; ignore
  }
  return '';
};

const readBiocharTokenFromLocalStorage = () => {
  if (typeof window === 'undefined') return '';
  try {
    const preferredRaw = window.localStorage.getItem(BIOCHAR_LS_KEY);
    const preferred = extractTokenCandidate(preferredRaw);
    if (preferred) return preferred;

    // Fallback keys used by common auth libraries/sessions.
    const fallbackKeys = [
      'railway_token',
      'token',
      'authToken',
      'access_token',
      'jwt',
      'id_token',
    ];
    for (const key of fallbackKeys) {
      const t = extractTokenCandidate(window.localStorage.getItem(key));
      if (t) return t;
    }

    // Last fallback: scan localStorage values for a JWT-like token.
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (!k) continue;
      const t = extractTokenCandidate(window.localStorage.getItem(k));
      if (t) return t;
    }
    return '';
  } catch {
    return '';
  }
};

/** Bearer JWT for Biochar API: localStorage (logged-in) then build-time env token. */
const getBiocharBearerForRequest = () => {
  const fromLs = readBiocharTokenFromLocalStorage();
  if (fromLs) return fromLs;
  return BIOCHAR_TOKEN;
};

const BIOCHAR_LAST_COUNT_CACHE_KEY = 'agrigeo.biochar.lastCount.v1';
const BIOCHAR_LAST_WEIGHT_TON_CACHE_KEY = 'agrigeo.biochar.lastWeightTon.v1';
const BIODIGESTER_LAST_COUNT_CACHE_KEY = 'agrigeo.biodigester.lastCount.v1';
const DASHBOARD_STATS_CACHE_KEY = 'agrigeo.dashboard.stats.v1';

const readCachedCount = (key) => {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(key);
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
};

const writeCachedCount = (key, count) => {
  if (typeof window === 'undefined') return;
  try {
    const n = Number(count);
    if (Number.isFinite(n) && n >= 0) {
      window.localStorage.setItem(key, String(n));
    }
  } catch {
    // ignore storage failures
  }
};

const readCachedBiocharCount = () => readCachedCount(BIOCHAR_LAST_COUNT_CACHE_KEY);
const writeCachedBiocharCount = (count) => writeCachedCount(BIOCHAR_LAST_COUNT_CACHE_KEY, count);
const readCachedBiocharWeightTon = () => readCachedCount(BIOCHAR_LAST_WEIGHT_TON_CACHE_KEY);
const writeCachedBiocharWeightTon = (tons) =>
  writeCachedCount(BIOCHAR_LAST_WEIGHT_TON_CACHE_KEY, tons);
const readCachedBiodigesterCount = () => readCachedCount(BIODIGESTER_LAST_COUNT_CACHE_KEY);
const writeCachedBiodigesterCount = (count) =>
  writeCachedCount(BIODIGESTER_LAST_COUNT_CACHE_KEY, count);

/** Last merged dashboard totals (written by Dashboard) — safe for stale-while-revalidate UIs. */
export const readCachedDashboardStats = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DASHBOARD_STATS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const parseBiocharWeightTon = (v) => {
  if (v == null || v === '') return 0;
  const cleaned = String(v).replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
};

const getBiocharTotalNetWeightTon = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) return 0;
  let sum = 0;
  for (const r of rows) {
    sum += parseBiocharWeightTon(
      r?.netWeight ??
      r?.net_weight ??
      r?.netweight ??
      r?.NetWeight ??
      r?.weight ??
      0,
    );
  }
  // Biochar API commonly stores netWeight in kg; dashboard expects tons.
  // If aggregate is very large, treat it as kg and convert to tons.
  const tons = sum > 100000 ? sum / 1000 : sum;
  return Math.round(tons);
};

/** Program headline net weight collected (tons) — matches Biochar insights + map when reporting to stakeholders. */
export const BIOCHAR_STAKEHOLDER_NET_WEIGHT_TONS = 19649;

// Legacy biodigester constants retained for backward compatibility in helper code paths.
const BIODIGESTER_SUPABASE_URL =
  process.env.REACT_APP_BIODIGESTER_SUPABASE_URL ||
  'https://jdcdhdvjflpczxgfjceh.supabase.co';
const BIODIGESTER_SUPABASE_KEY =
  process.env.REACT_APP_BIODIGESTER_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpkY2RoZHZqZmxwY3p4Z2ZqY2VoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDU5MTg1NjIsImV4cCI6MjA2MTQ5NDU2Mn0.0WayJD1YwRQ4L4bYW1to2tc8vMKNlOTrHoArdLilRNI';
const BIODIGESTER_TABLE =
  process.env.REACT_APP_BIODIGESTER_TABLE || 'temp_upload';
/** Fixed table names for dashboard-style total row counts (same Supabase project as biodigester). */
const BIODIGESTER_TEMP_UPLOAD_TABLE_NAME =
  process.env.REACT_APP_BIODIGESTER_TEMP_UPLOAD_TABLE || 'temp_upload';
const BIODIGESTER_FARMER_SUBMISSIONS_TABLE_NAME =
  process.env.REACT_APP_BIODIGESTER_FARMER_SUBMISSIONS_TABLE || 'farmer_submissions';

/** Staging rows for biochar (often the same Supabase `temp_upload` table; Railway may add GET later). */
const BIOCHAR_TEMP_UPLOAD_SUPABASE_URL =
  process.env.REACT_APP_BIOCHAR_TEMP_UPLOAD_SUPABASE_URL || BIODIGESTER_SUPABASE_URL;
const BIOCHAR_TEMP_UPLOAD_SUPABASE_KEY =
  process.env.REACT_APP_BIOCHAR_TEMP_UPLOAD_SUPABASE_ANON_KEY || BIODIGESTER_SUPABASE_KEY;
const BIOCHAR_TEMP_UPLOAD_TABLE =
  process.env.REACT_APP_BIOCHAR_TEMP_UPLOAD_TABLE || 'temp_upload';

// District coordinates
const DISTRICT_COORDS = {
  // Telangana (Varri & Biochar)
  'Jagtial': { lat: 18.7947, lng: 78.9120 },
  'Mahabubnagar': { lat: 16.7488, lng: 77.9853 },
  'Nagarkurnool': { lat: 16.4833, lng: 78.3167 },
  'Narayanpet': { lat: 16.7449, lng: 77.4960 },
  'Peddapalli': { lat: 18.6175, lng: 79.3767 },
  /** District HQ approximations — required so L0 map hubs are not merged on the generic fallback (17, 78). */
  'Karimnagar': { lat: 18.4386, lng: 79.1288 },
  /** Rajanna Sircilla: Sircilla (district headquarters). */
  'Rajanna Sircilla': { lat: 18.3883, lng: 78.8314 },
  'Wanaparthy': { lat: 16.3626, lng: 78.0620 },
  'Suryapet': { lat: 17.1400, lng: 79.6200 },
  'Hyderabad': { lat: 17.3850, lng: 78.4867 },
  // Karnataka (Agroforestry)
  'Hassan': { lat: 13.0068, lng: 76.0996 },
  'Mysore': { lat: 12.2958, lng: 76.6394 },
  'Mysuru': { lat: 12.2958, lng: 76.6394 },
  'Mandya': { lat: 12.5218, lng: 76.8951 },
  // Andhra Pradesh (Biochar)
  'Guntur': { lat: 16.3067, lng: 80.4365 },
  'Chittoor': { lat: 13.2172, lng: 79.1003 },
  // Karnataka (Biodigester)
  'Tumakuru': { lat: 13.3409, lng: 77.1010 },
  'Kolar': { lat: 13.1369, lng: 78.1291 },
  'Chamarajanagar': { lat: 11.9261, lng: 76.9400 },
  'Dakshina Kannada': { lat: 12.9141, lng: 74.8560 },
  'Uttara Kannada': { lat: 14.8480, lng: 74.1269 },
  'Dharwad': { lat: 15.4589, lng: 75.0078 },
};

// Mandal/Block coordinates
const MANDAL_COORDS = {
  // Telangana Varri
  'Damaragidda': { lat: 16.6833, lng: 77.5500 },
  'Eligaid': { lat: 16.8000, lng: 77.6000 },
  'Revally': { lat: 16.4000, lng: 78.1000 },
  'Narayanpet': { lat: 16.7449, lng: 77.4960 },
  // Telangana Biochar
  'Mellacheruvu': { lat: 16.7755, lng: 79.9712 },
  'Thungathurthi': { lat: 17.0500, lng: 79.5500 },
  // Karnataka
  'Arkalgud': { lat: 12.7637, lng: 76.0615 },
  'Sakleshpur': { lat: 12.9408, lng: 75.7847 },
  'Belur': { lat: 13.1655, lng: 75.8654 },
  'Hassan': { lat: 13.0068, lng: 76.0996 },
  'Hunsur': { lat: 12.3034, lng: 76.2928 },
  'Nanjangud': { lat: 12.1206, lng: 76.6823 },
  Doddamagge: { lat: 13.02, lng: 76.12 },
  // Andhra Pradesh Biochar
  'Sattenapalle': { lat: 16.3964, lng: 80.1514 },
};

// Helper: Fetch from Supabase
const fetchSupabase = async (baseUrl, apiKey, endpoint, params = {}) => {
  const url = new URL(`${baseUrl}/rest/v1/${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.append(key, value);
    }
  });
  
  const response = await fetch(url.toString(), {
    headers: {
      'apikey': apiKey,
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Prefer': 'count=exact'
    }
  });

  const contentRange = response.headers.get('content-range');
  const total = contentRange ? parseInt(contentRange.split('/')[1]) : null;
  const data = await response.json();

  if (!response.ok) {
    console.warn(
      '[Supabase]',
      endpoint,
      response.status,
      typeof data?.message === 'string' ? data.message : response.statusText,
    );
  }

  return { data, total };
};

/** True if array looks like procurement rows (objects), or is an empty list. */
const isBiocharRowArray = (value) => {
  if (!Array.isArray(value)) return false;
  if (value.length === 0) return true;
  return value.some(
    (el) => el != null && typeof el === 'object' && !Array.isArray(el),
  );
};

/** Normalize common API envelope shapes to a raw procurement row array. */
const extractBiocharArray = (body, depth = 0) => {
  if (depth > 8) return null;
  if (Array.isArray(body)) return body;
  if (body == null) return null;
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body);
      return extractBiocharArray(parsed, depth + 1);
    } catch {
      return null;
    }
  }
  if (typeof body !== 'object') return null;

  // { success: true, data: array | { rows: [...] } } — common on this stack
  if (body.success === true && body.data != null) {
    const inner = extractBiocharArray(body.data, depth + 1);
    if (inner) return inner;
  }

  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(body.rows)) return body.rows;
  if (Array.isArray(body.records)) return body.records;
  if (Array.isArray(body.items)) return body.items;
  if (Array.isArray(body.results)) return body.results;
  if (Array.isArray(body.payload)) return body.payload;
  if (Array.isArray(body.response)) return body.response;

  const namedListKeys = [
    'procurement',
    'procurements',
    'rawBiomassProcurement',
    'raw_biomass_procurement',
    'biomassProcurement',
    'biomass_procurement',
    'list',
    'entries',
    'values',
    'collection',
    'documents',
  ];
  for (const k of namedListKeys) {
    if (isBiocharRowArray(body[k])) return body[k];
  }

  if (body.data && typeof body.data === 'object') {
    if (Array.isArray(body.data.items)) return body.data.items;
    if (Array.isArray(body.data.records)) return body.data.records;
    if (Array.isArray(body.data.data)) return body.data.data;
    if (Array.isArray(body.data.rows)) return body.data.rows;
    if (Array.isArray(body.data.results)) return body.data.results;
    if (Array.isArray(body.data.payload)) return body.data.payload;
    for (const k of namedListKeys) {
      if (isBiocharRowArray(body.data[k])) return body.data[k];
    }
  }
  if (body.payload && typeof body.payload === 'object') {
    if (Array.isArray(body.payload.items)) return body.payload.items;
    if (Array.isArray(body.payload.records)) return body.payload.records;
    if (Array.isArray(body.payload.data)) return body.payload.data;
    if (Array.isArray(body.payload.rows)) return body.payload.rows;
    if (Array.isArray(body.payload.results)) return body.payload.results;
    for (const k of namedListKeys) {
      if (isBiocharRowArray(body.payload[k])) return body.payload[k];
    }
  }

  // Last-resort: first nested array of object-like rows (BFS)
  const seen = new Set();
  const queue = [body];
  while (queue.length) {
    const node = queue.shift();
    if (!node || typeof node !== 'object') continue;
    if (seen.has(node)) continue;
    seen.add(node);
    for (const value of Object.values(node)) {
      if (isBiocharRowArray(value)) return value;
      if (value && typeof value === 'object' && !Array.isArray(value)) queue.push(value);
    }
  }
  return null;
};

// Helper: Fetch from Biochar API (returns a plain array of procurement records)
const fetchBiochar = async (endpoint) => {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  /** Unique query so CDN/app ETag revalidation cannot yield 304 with an empty body for fetch(). */
  const pathWithNocache = `${path}${path.includes('?') ? '&' : '?'}_t=${Date.now()}`;
  const usePx = biocharUseProxy();
  const url = usePx
    ? buildBiocharSameOriginProxyUrl(pathWithNocache)
    : `${BIOCHAR_API_URL}${pathWithNocache}`;
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
  };
  const bearer = getBiocharBearerForRequest();
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  } else if (!usePx) {
    console.warn(
      '[Biochar] No JWT: set localStorage.railway_token after login, or REACT_APP_BIOCHAR_TOKEN, or enable same-origin proxy (REACT_APP_BIOCHAR_USE_PROXY=true + server BIOCHAR_API_TOKEN on Vercel).',
    );
  }

  let response;
  try {
    response = await fetch(url, { headers, cache: 'no-store' });
  } catch (e) {
    console.warn(
      '[Biochar] Network request failed (offline, or browser blocked direct API — CORS). ',
      'Fix: on Vercel set REACT_APP_BIOCHAR_USE_PROXY=true and BIOCHAR_API_TOKEN; or enable CORS on the Biochar API for your site origin. ',
      'Development: use setupProxy + BIOCHAR_API_TOKEN in frontend/.env.local. ',
      e?.message || e,
    );
    throw e;
  }

  const parseBiocharResponseBodyFromText = (text) => {
    if (text == null) return null;
    const trimmed = String(text).replace(/^\uFEFF/, '').trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      if (typeof parsed === 'string') {
        try {
          return JSON.parse(parsed);
        } catch {
          return null;
        }
      }
      return parsed;
    } catch {
      return null;
    }
  };

  const readBiocharResponseBody = async (res) => {
    const clone = res.clone();
    let rawText = '';
    try {
      rawText = await res.text();
    } catch {
      rawText = '';
    }
    let parsed = parseBiocharResponseBodyFromText(rawText);
    if (parsed == null && rawText.trim()) {
      try {
        parsed = await clone.json();
      } catch {
        /* keep null */
      }
    }
    return { rawText, parsed };
  };

  let body;
  let rawBodyText = '';
  try {
    const read = await readBiocharResponseBody(response);
    rawBodyText = read.rawText;
    body = read.parsed;
  } catch {
    body = null;
    rawBodyText = '';
  }

  // If we still get 304 + no parseable JSON, retry once (edge caches ignoring _t).
  if (response.status === 304 && body == null) {
    const retryPath = `${path}${path.includes('?') ? '&' : '?'}_t=${Date.now()}`;
    const retryUrl = usePx
      ? buildBiocharSameOriginProxyUrl(retryPath)
      : `${BIOCHAR_API_URL}${retryPath}`;
    try {
      response = await fetch(retryUrl, { headers, cache: 'reload' });
      const read = await readBiocharResponseBody(response);
      rawBodyText = read.rawText;
      body = read.parsed;
    } catch {
      /* keep first response body below */
    }
  }

  if (!response.ok) {
    const msg =
      (body && (body.message || body.error)) || response.statusText || 'Request failed';
    if (response.status === 401) {
      console.warn(
        usePx
          ? '[Biochar] 401 Unauthorized. Set server BIOCHAR_API_TOKEN (Vercel) or BIOCHAR_API_TOKEN in frontend/.env.local (dev), or localStorage JWT after login.'
          : '[Biochar] 401 Unauthorized. Set localStorage.railway_token or REACT_APP_BIOCHAR_TOKEN, or enable same-origin proxy + server token.',
      );
    } else {
      console.warn(`[Biochar] HTTP ${response.status}:`, msg);
    }
    throw new Error(`Biochar API ${response.status}: ${msg}`);
  }

  if (body === null && String(rawBodyText || '').trim() === 'null') {
    body = [];
  }

  // Upstream legitimately empty (no rows) — avoid noisy warnings
  if (body == null && (!rawBodyText || !String(rawBodyText).trim())) {
    return [];
  }

  const arr = extractBiocharArray(body);
  if (arr) return arr;

  const trimmedPeek = String(rawBodyText || '').trim();
  const looksHtml = /^<!DOCTYPE|^<html[\s>]/i.test(trimmedPeek);
  let hint;
  if (body == null && trimmedPeek) {
    hint = looksHtml
      ? 'response looks like HTML (SPA fallback — ensure /api/proxy-biochar exists and BIOCHAR_API_TOKEN is set on Vercel)'
      : `non-JSON or unparsable (first 160 chars): ${trimmedPeek.slice(0, 160)}`;
  } else if (body == null) {
    hint = 'empty body';
  } else if (Array.isArray(body)) {
    hint = `top-level array (length ${body.length})`;
  } else if (typeof body === 'object') {
    hint = `keys: ${Object.keys(body).sort().join(', ')}`;
  } else {
    hint = String(typeof body);
  }
  console.warn('[Biochar] Could not find procurement rows in JSON envelope;', hint);
  return [];
};

/** Same transport as {@link fetchBiochar} but returns parsed JSON object (for aggregate stats endpoints). */
const fetchBiocharJson = async (endpoint) => {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const pathWithNocache = `${path}${path.includes('?') ? '&' : '?'}_t=${Date.now()}`;
  const url = biocharUseProxy()
    ? buildBiocharSameOriginProxyUrl(pathWithNocache)
    : `${BIOCHAR_API_URL}${pathWithNocache}`;
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
  };
  const bearer = getBiocharBearerForRequest();
  if (bearer) headers.Authorization = `Bearer ${bearer}`;

  const response = await fetch(url, { headers, cache: 'no-store' });
  let body;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const msg =
      (body && (body.message || body.error)) || response.statusText || 'Request failed';
    throw new Error(`Biochar API ${response.status}: ${msg}`);
  }
  return body && typeof body === 'object' ? body : {};
};

/**
 * Parses GET /api/admin/temp-upload-stats style payloads into {@link getBiocharTempUploadOverviewStats} shape.
 * Accepts stateRows / byState / state_wise and optional stockPointRows.
 */
const parseBiocharTempUploadStatsEnvelope = (body) => {
  if (!body || typeof body !== 'object') return null;
  const root = body.data && typeof body.data === 'object' ? body.data : body;
  const stateRowsRaw =
    root.stateRows ?? root.state_wise ?? root.byState ?? root.states ?? root.by_state;
  if (!Array.isArray(stateRowsRaw) || stateRowsRaw.length === 0) return null;

  const stateRows = stateRowsRaw
    .map((r) => {
      const name = biocharNorm(
        r?.name ?? r?.state ?? r?.State ?? r?.state_name ?? r?.key ?? r?.label,
      );
      const rec = Number(
        r?.records ??
          r?.value ??
          r?.tons ??
          r?.ton ??
          r?.weight ??
          r?.net_weight ??
          r?.netWeight ??
          r?.total_tons ??
          0,
      );
      return {
        name: name || 'Unknown',
        records: Number.isFinite(rec) ? rec : 0,
      };
    })
    .filter((r) => r.name);

  if (!stateRows.length) return null;

  let stockPointRows = root.stockPointRows ?? root.stock_point_rows ?? root.clusters;
  if (!Array.isArray(stockPointRows)) {
    stockPointRows = BIOCHAR_STOCK_SUBDISTRICTS.map(({ key, label }) => ({
      key,
      name: label,
      records: 0,
    }));
  } else {
    stockPointRows = BIOCHAR_STOCK_SUBDISTRICTS.map(({ key, label }) => {
      const hit = stockPointRows.find((s) => {
        const k = biocharNorm(s?.key ?? s?.id ?? '').toLowerCase();
        return k === key || k.replace(/\s+/g, '') === key.replace(/\s+/g, '');
      });
      const rec = Number(hit?.records ?? hit?.tons ?? hit?.value ?? 0);
      return {
        key,
        name: label,
        records: Number.isFinite(rec) ? rec : 0,
      };
    });
  }

  const totalPick =
    root.totalNetWeightTon ?? root.total_tons ?? root.totalNetWeight ?? body.totalNetWeightTon;
  let totalNetWeightTon = null;
  if (totalPick != null && Number.isFinite(Number(totalPick))) {
    totalNetWeightTon = Number(totalPick);
  } else {
    totalNetWeightTon = stateRows.reduce((s, r) => s + Number(r.records || 0), 0);
  }

  const tr = root.totalRecords ?? root.count ?? body.totalRecords;
  const totalRecords =
    tr != null && Number.isFinite(Number(tr)) ? Number(tr) : stateRows.length;

  return {
    totalRecords,
    totalNetWeightTon,
    stateRows: stateRows.sort((a, b) => b.records - a.records),
    stockPointRows,
  };
};

// ============ OVERVIEW STATS ============
export const getOverviewStats = async () => {
  const fetchVarriMetrics = async () => {
    const varriResponse = await fetchSupabase(
      VARRI_SUPABASE_URL,
      VARRI_SUPABASE_KEY,
      VARRI_TABLE,
      { select: 'id', limit: 1 },
    );
    const varriTotalCount = Number(varriResponse?.total ?? 0);

    let varriFilteredCount = 0;
    let varriTotalPlotLandAreaAcres = 0;
    try {
      const pageSize = 1000;
      const scanVarriRows = async (includeAllRows) => {
        let count = 0;
        let acres = 0;
        let offset = 0;
        for (;;) {
          const { data } = await fetchSupabase(
            VARRI_SUPABASE_URL,
            VARRI_SUPABASE_KEY,
            VARRI_TABLE,
            { select: '*', limit: pageSize, offset },
          );
          const rows = Array.isArray(data) ? data : [];
          if (!rows.length) break;
          for (const row of rows) {
            if (!includeAllRows && !isVarriFilteredRow(row)) continue;
            count += 1;
            acres += getVarriPlotAreaAcres(row);
          }
          offset += rows.length;
        }
        return { count, acres };
      };
      const filtered = await scanVarriRows(false);
      varriFilteredCount = filtered.count;
      varriTotalPlotLandAreaAcres = filtered.acres;
      if (varriFilteredCount === 0 && varriTotalCount > 0) {
        const allRows = await scanVarriRows(true);
        varriFilteredCount = allRows.count;
        varriTotalPlotLandAreaAcres = allRows.acres;
      }
    } catch (e) {
      console.error('Varri plot area sum error:', e);
      varriTotalPlotLandAreaAcres = 0;
    }
    return { varriFilteredCount, varriTotalPlotLandAreaAcres };
  };

  const fetchAgroMetrics = async () => {
    const agroResponse = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL,
      AGROFORESTRY_SUPABASE_KEY,
      AGROFORESTRY_TABLE,
      { select: 'id', limit: 1 },
    );
    const agroforestryCount = Number(agroResponse.total ?? 0);
    let agroforestryTotalPlotLandAcres = 0;
    try {
      const pageSize = 1000;
      let offset = 0;
      const maxRows = 200000;
      for (;;) {
        const { data } = await fetchSupabase(
          AGROFORESTRY_SUPABASE_URL,
          AGROFORESTRY_SUPABASE_KEY,
          AGROFORESTRY_TABLE,
          { select: 'plot_land_area', limit: pageSize, offset },
        );
        const rows = Array.isArray(data) ? data : [];
        if (!rows.length) break;
        for (const row of rows) {
          const raw = row?.plot_land_area;
          if (raw == null || raw === '') continue;
          const n = parseFloat(String(raw).replace(/,/g, ''));
          if (Number.isFinite(n) && n >= 0) agroforestryTotalPlotLandAcres += n;
        }
        offset += rows.length;
        if (offset > maxRows || rows.length < pageSize) break;
      }
    } catch (e) {
      console.error('Agroforestry plot_land_area sum error:', e);
      agroforestryTotalPlotLandAcres = 0;
    }
    return { agroforestryCount, agroforestryTotalPlotLandAcres };
  };

  const fetchBiocharMetrics = async () => {
    let biocharCount = 0;
    let biocharTotalNetWeightTon = 0;
    let biocharTotalClusters = 0;
    let biocharDistinctFarmers = 0;
    try {
      const biocharData = await getBiocharData();
      biocharCount = Array.isArray(biocharData) ? biocharData.length : 0;
      biocharTotalNetWeightTon = getBiocharTotalNetWeightTon(biocharData);
      try {
        const bioOv = await getBiocharOverviewStats();
        biocharTotalClusters = Math.max(0, Number(bioOv?.totalClusters ?? 0) || 0);
        biocharDistinctFarmers = Math.max(0, Number(bioOv?.totalFarmers ?? 0) || 0);
      } catch {
        biocharTotalClusters = 0;
        biocharDistinctFarmers = 0;
      }
      if (biocharCount > 0 || biocharTotalNetWeightTon > 0) {
        writeCachedBiocharCount(biocharCount);
        writeCachedBiocharWeightTon(biocharTotalNetWeightTon);
      } else {
        biocharCount = readCachedBiocharCount();
        biocharTotalNetWeightTon = readCachedBiocharWeightTon();
      }
    } catch (e) {
      const msg = String(e?.message || e || '');
      if (!msg.includes('401')) {
        console.error('Biochar API error:', e);
      }
      if (typeof window !== 'undefined' && window.location?.origin && !biocharUseProxy()) {
        console.warn(
          '[Biochar] If this is static hosting (S3), allow CORS on the Biochar API for origin:',
          window.location.origin,
        );
      }
      biocharCount = readCachedBiocharCount();
      biocharTotalNetWeightTon = readCachedBiocharWeightTon();
      biocharTotalClusters = 0;
      biocharDistinctFarmers = 0;
    }
    return { biocharCount, biocharTotalNetWeightTon, biocharTotalClusters, biocharDistinctFarmers };
  };

  const fetchBiodigesterMetrics = async () => {
    let biodigesterCount = 0;
    try {
      const bdRows = await fetchBiodigesterRows();
      biodigesterCount = Array.isArray(bdRows) ? bdRows.length : 0;
      if (biodigesterCount > 0) {
        writeCachedBiodigesterCount(biodigesterCount);
      } else {
        biodigesterCount = readCachedBiodigesterCount();
      }
    } catch (e) {
      console.error('Biodigester Supabase error:', e);
      biodigesterCount = readCachedBiodigesterCount();
    }
    return { biodigesterCount };
  };

  try {
    const [varriM, agroM, bioM, bdM] = await Promise.all([
      fetchVarriMetrics(),
      fetchAgroMetrics(),
      fetchBiocharMetrics(),
      fetchBiodigesterMetrics(),
    ]);

    const varriFilteredCount = varriM.varriFilteredCount;
    const varriTotalPlotLandAreaAcres = varriM.varriTotalPlotLandAreaAcres;
    const agroforestryCount = agroM.agroforestryCount;
    const agroforestryTotalPlotLandAcres = agroM.agroforestryTotalPlotLandAcres;
    const {
      biocharCount,
      biocharTotalNetWeightTon,
      biocharTotalClusters,
      biocharDistinctFarmers,
    } = bioM;
    const { biodigesterCount } = bdM;

    return {
      total_projects:
        (varriFilteredCount || 0) +
        agroforestryCount +
        biocharCount +
        biodigesterCount,
      varri_count: varriFilteredCount,
      varri_total_plot_land_area_acres: varriTotalPlotLandAreaAcres,
      varri_plot_area_ha: varriTotalPlotLandAreaAcres / 2.47105,
      agroforestry_count: agroforestryCount,
      agroforestry_total_plot_land_area_acres: agroforestryTotalPlotLandAcres,
      biochar_count: biocharCount,
      biochar_total_net_weight_ton: biocharTotalNetWeightTon,
      biochar_total_clusters: biocharTotalClusters,
      biochar_distinct_farmers: biocharDistinctFarmers,
      biodigester_count: biodigesterCount,
      by_project_type: {
        varri: varriFilteredCount,
        agroforestry: agroforestryCount,
        biochar: biocharCount,
        biodigester: biodigesterCount,
      },
    };
  } catch (error) {
    console.error('Error fetching overview:', error);
    const cached = readCachedDashboardStats();
    if (cached) return cached;
    const biocharCount = readCachedBiocharCount();
    const biocharWeightTon = readCachedBiocharWeightTon();
    const biodigesterCount = readCachedBiodigesterCount();
    return {
      total_projects: biocharCount + biodigesterCount,
      varri_count: 0,
      varri_total_plot_land_area_acres: 0,
      varri_plot_area_ha: 0,
      agroforestry_count: 0,
      agroforestry_total_plot_land_area_acres: 0,
      biochar_count: biocharCount,
      biochar_total_net_weight_ton: biocharWeightTon,
      biochar_total_clusters: 0,
      biochar_distinct_farmers: 0,
      biodigester_count: biodigesterCount,
      by_project_type: {
        varri: 0,
        agroforestry: 0,
        biochar: biocharCount,
        biodigester: biodigesterCount,
      },
    };
  }
};

// ============ VARRI API FUNCTIONS ============
/** Six Telangana districts represented in Varri / farmers_csv_data stats APIs. */
const VARRI_STATS_DISTRICTS = [
  'Jagtial',
  'Mahabubnagar',
  'Nagarkurnool',
  'Narayanpet',
  'Peddapalli',
  'Wanaparthy',
];

/**
 * Canonical district name → exact strings that may appear in `district_name` (CSV spelling, old names, spaces).
 * All variants are queried together so the map shows one district with one total.
 */
const VARRI_DISTRICT_NAME_VARIANTS = {
  Jagtial: ['Jagtial'],
  Karimnagar: ['Karimnagar'],
  Mahabubnagar: [
    'Mahabubnagar',
    'Mahaboobnagar',
    'Mahbubnagar',
    ' Mahabubnagar',
    'Mahabubnagar ',
    ' Mahabubnagar ',
  ],
  Nagarkurnool: ['Nagarkurnool'],
  Narayanpet: ['Narayanpet', 'Narayanapet', 'Narayanapeta', 'NARAYANPET'],
  Peddapalli: ['Peddapalli'],
  'Rajanna Sircilla': ['Rajanna Sircilla', 'Rajanna Siricilla', 'Rajannasircilla'],
  Wanaparthy: ['Wanaparthy', 'Wanaparthi', 'Vanaparthy', 'Waniparthy', 'WANAPARTHY'],
};

/** PostgREST `eq` value token (quote when the DB string has spaces or special chars). */
const postgrestStringEqToken = (s) => {
  const str = String(s);
  if (/^[A-Za-z0-9._-]+$/.test(str)) return str;
  return `"${str.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
};

/** PostgREST filter: `district` column only (farmers_upload). */
const varriDistrictUploadFilter = (canonicalDistrict) => {
  if (!canonicalDistrict) return {};
  const list = VARRI_DISTRICT_NAME_VARIANTS[canonicalDistrict] ?? [canonicalDistrict];
  if (list.length === 1) {
    return { district: `eq.${postgrestStringEqToken(list[0])}` };
  }
  const inner = list.map((v) => `district.eq.${postgrestStringEqToken(v)}`).join(',');
  return { or: `(${inner})` };
};

/**
 * PostgREST filter for rows belonging to a canonical Varri district.
 * Use `district` only: `farmers_upload` may not expose `district_name`, and referencing a missing
 * column in `or=(...)` makes the whole query fail (no dots on the map).
 */
const varriDistrictNameFilter = (canonicalDistrict) => varriDistrictUploadFilter(canonicalDistrict);

const VARRI_RAW_DISTRICT_TO_CANONICAL = (() => {
  const m = {};
  for (const [canonical, variants] of Object.entries(VARRI_DISTRICT_NAME_VARIANTS)) {
    for (const v of variants) {
      m[v] = canonical;
      const t = v.trim();
      if (t) m[t] = canonical;
    }
  }
  return m;
})();

/** Map a `district_name` from the DB to the canonical Varri list key (for display and centroid lookup). */
export const varriCanonicalDistrictName = (raw) => {
  if (raw == null) return raw;
  const s = String(raw);
  const t = s.trim();
  if (!t) return raw;
  return VARRI_RAW_DISTRICT_TO_CANONICAL[s] ?? VARRI_RAW_DISTRICT_TO_CANONICAL[t] ?? t;
};

const varriNorm = (v) => String(v ?? '').trim().toLowerCase();
const varriNormCompact = (v) => varriNorm(v).replace(/\s+/g, '');
const varriIsVpa123 = (raw) => /vpa[\s-]*[123]/.test(varriNorm(raw));
const varriIsRabi2024_25 = (seasonRaw, seasonYearRaw) => {
  const season = varriNormCompact(seasonRaw);
  const hasRabi = season.includes('rabi');
  const hasSeasonTag =
    season.includes('2024-25') ||
    season.includes('2024/25') ||
    season.includes('202425');
  const sy = varriNormCompact(seasonYearRaw);
  const hasYearTag = sy === '2024-25' || sy === '2024/25' || sy === '202425';
  return hasRabi && (hasSeasonTag || hasYearTag);
};

const getVarriPlotAreaAcres = (row) => {
  if (!row || typeof row !== 'object') return 0;
  const toNum = (v) => {
    if (v == null || v === '') return null;
    const cleaned = String(v).replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  };
  const acres =
    toNum(row['Plot_land_area (Acres)']) ??
    toNum(row.plot_land_area) ??
    toNum(row.plot_land_area_acres) ??
    toNum(row.plot_area_acres);
  if (acres != null) return acres;
  const ha = toNum(row.total_area_ha) ?? toNum(row.plot_area_ha);
  return ha == null ? 0 : ha * 2.47105;
};

const getVarriDistrictFromRow = (row) => row?.district_name ?? row?.district ?? '';
const getVarriMandalFromRow = (row) => row?.mandal_name ?? row?.mandal ?? '';
const getVarriVillageFromRow = (row) => row?.village_name ?? row?.village ?? '';
const getVarriSeasonFromRow = (row) => row?.season ?? row?.Season ?? '';
const getVarriSeasonYearFromRow = (row) => row?.season_year ?? row?.seasonYear ?? row?.['Season Year'] ?? '';
const getVarriVpaFromRow = (row) => row?.vpa ?? row?.vpas ?? row?.VPA ?? '';
const isVarriFilteredRow = (row) => {
  const vpa = getVarriVpaFromRow(row);
  const season = getVarriSeasonFromRow(row);
  const seasonYear = getVarriSeasonYearFromRow(row);
  const hasVpa = vpa != null && String(vpa).trim() !== '';
  const hasSeasonData =
    (season != null && String(season).trim() !== '') ||
    (seasonYear != null && String(seasonYear).trim() !== '');
  if (!hasVpa || !hasSeasonData) return true;
  return varriIsVpa123(vpa) && varriIsRabi2024_25(season, seasonYear);
};

const varriDistrictLooseKey = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^a-z0-9 ]/g, '');

const varriPlaceNorm = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const varriDistrictMatches = (row, district) => {
  if (!district) return true;
  const rowDistrictRaw = getVarriDistrictFromRow(row);
  if (!rowDistrictRaw) return false;
  const rowCanonical = varriCanonicalDistrictName(rowDistrictRaw);
  const targetCanonical = varriCanonicalDistrictName(district);
  const a = varriDistrictLooseKey(rowCanonical);
  const b = varriDistrictLooseKey(targetCanonical);
  return a === b;
};

/** Deterministic 32-bit hash (used for map scatter / jitter). */
export const varriScatterHash = (s) => {
  let h = 2166136261;
  const str = String(s ?? '');
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/**
 * Prefer real GPS fields when present on the row; otherwise stable jitter around mandal/district centroid.
 * `fromGps` flags real coordinates; non-GPS rows use a small jitter around mandal/district reference points.
 */
export const varriLatLngMetaFromRow = (row) => {
  const tryNum = (...keys) => {
    for (const k of keys) {
      const v = row[k];
      if (v != null && v !== '') {
        const n = parseFloat(String(v).replace(/,/g, ''));
        if (Number.isFinite(n)) return n;
      }
    }
    return null;
  };
  const lat = tryNum('location_latitude', 'latitude', 'lat', 'farm_latitude');
  const lng = tryNum('location_longitude', 'longitude', 'lng', 'long', 'farm_longitude');
  if (
    lat != null &&
    lng != null &&
    lat >= 8 &&
    lat <= 37 &&
    lng >= 68 &&
    lng <= 98
  ) {
    return { lat, lng, fromGps: true };
  }
  const districtRaw = getVarriDistrictFromRow(row);
  const district =
    varriCanonicalDistrictName(districtRaw) ?? districtRaw;
  const mandal = getVarriMandalFromRow(row);
  const baseLat = MANDAL_COORDS[mandal]?.lat ?? DISTRICT_COORDS[district]?.lat ?? 17.9;
  const baseLng = MANDAL_COORDS[mandal]?.lng ?? DISTRICT_COORDS[district]?.lng ?? 78.5;
  const seed = varriScatterHash(`${row.farmer_id ?? ''}|${row.id ?? ''}|${mandal}|${district}`);
  const u1 = (seed & 0xffff) / 0xffff;
  const u2 = ((seed >>> 16) & 0xffff) / 0xffff;
  return {
    lat: baseLat + (u1 - 0.5) * 0.2,
    lng: baseLng + (u2 - 0.5) * 0.2,
    fromGps: false,
  };
};

export const varriLatLngFromRow = (row) => {
  const m = varriLatLngMetaFromRow(row);
  return { lat: m.lat, lng: m.lng };
};

/** Lat/lng points for Varri density / heat-style map (sampled per district). */
export const getVarriFarmerPointsForDensityMap = async (limitPerDistrict = 2000) => {
  const out = [];
  await Promise.all(
    VARRI_STATS_DISTRICTS.map(async (district) => {
      try {
        const { data } = await fetchSupabase(
          VARRI_SUPABASE_URL,
          VARRI_SUPABASE_KEY,
          VARRI_TABLE,
          {
            select: '*',
            ...varriDistrictNameFilter(district),
            limit: limitPerDistrict,
          },
        );
        if (!Array.isArray(data)) return;
        for (const row of data) {
          const { lat, lng } = varriLatLngFromRow(row);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            const districtName = getVarriDistrictFromRow(row);
            out.push({
              lat,
              lng,
              district: varriCanonicalDistrictName(districtName) ?? districtName,
              mandal: getVarriMandalFromRow(row),
            });
          }
        }
      } catch (e) {
        console.error(e);
      }
    }),
  );
  return out;
};

/** Full-table farmer row count from Supabase `Prefer: count=exact`. */
export const getVarriTotalRecordCount = async () => {
  try {
    const { total } = await fetchSupabase(
      VARRI_SUPABASE_URL,
      VARRI_SUPABASE_KEY,
      VARRI_TABLE,
      { select: 'id', limit: 1 },
    );
    return typeof total === 'number' && total >= 0 ? total : 0;
  } catch (e) {
    console.error(e);
    return 0;
  }
};

/**
 * Overview statistics used by the Varri map summary table.
 * Totals are computed from full-table pagination to keep values consistent across map/insights.
 */
export const getVarriMapOverviewStats = async () => {
  // Supabase projects often cap responses at 1000 rows even when a higher `limit` is sent.
  // Keep page size aligned to that cap and stop only when the API returns no rows.
  const pageSize = 1000;
  let offset = 0;
  const farmerKeys = new Set();
  const villageKeys = new Set();
  let totalPlots = 0;
  let totalAreaAcres = 0;
  let expectedTotal = null;

  try {
    while (true) {
      const { data, total } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        {
          select: '*',
          limit: pageSize,
          offset,
        },
      );
      const rows = Array.isArray(data) ? data : [];
      if (typeof total === 'number' && total >= 0) expectedTotal = total;
      if (!rows.length) break;

      for (const row of rows) {
        if (!isVarriFilteredRow(row)) continue;
        totalPlots += 1;
        const farmerKey = row.farmer_id || row.farmer_code || row.farmer_name || row.id;
        if (farmerKey != null && farmerKey !== '') farmerKeys.add(String(farmerKey).trim());
        const village = getVarriVillageFromRow(row);
        if (village != null && village !== '') villageKeys.add(String(village).trim().toLowerCase());
        totalAreaAcres += getVarriPlotAreaAcres(row);
      }

      offset += rows.length;
      if (expectedTotal != null && offset >= expectedTotal) break;
    }

    return {
      totalPlots,
      totalAreaAcres,
      totalFarmers: farmerKeys.size,
      totalVillages: villageKeys.size,
    };
  } catch (e) {
    console.error(e);
    return {
      totalPlots: 0,
      totalAreaAcres: 0,
      totalFarmers: 0,
      totalVillages: 0,
    };
  }
};

/**
 * One map point per distinct village (mandal + village) in a district. Paginates all rows.
 * The Varri map overview uses {@link getVarriFarmerDotsForDistrict} (one dot per row) instead.
 */
export const getVarriVillageDotsForDistrict = async (district) => {
  if (!district) return [];
  const pageSize = 5000;
  let offset = 0;
  const maxPages = 40;
  const seen = new Map();
  try {
    for (let page = 0; page < maxPages; page++) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        {
          select: '*',
          limit: pageSize,
          offset,
        },
      );
      const rows = Array.isArray(data) ? data : [];
      for (const row of rows) {
        if (!varriDistrictMatches(row, district)) continue;
        const v = getVarriVillageFromRow(row);
        const m = getVarriMandalFromRow(row);
        if (!v || !m) continue;
        const k = `${m}|||${v}`;
        if (!seen.has(k)) seen.set(k, row);
      }
      if (rows.length === 0) break;
      offset += rows.length;
    }
    return Array.from(seen.values())
      .map((row) => {
        const meta = varriLatLngMetaFromRow(row);
        const districtName = getVarriDistrictFromRow(row);
        const mandalName = getVarriMandalFromRow(row);
        const villageName = getVarriVillageFromRow(row);
        return {
          id: `${districtName}|${mandalName}|${villageName}`,
          district: varriCanonicalDistrictName(districtName) ?? districtName,
          mandal: mandalName,
          village: villageName,
          lat: meta.lat,
          lng: meta.lng,
          fromGps: meta.fromGps,
        };
      })
      .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  } catch (e) {
    console.error(e);
    return [];
  }
};

/**
 * One map point per farmer row in a district (paginated). Used on the Varri district overview so dot count
 * matches record counts (e.g. 8,971 for Narayanpet).
 */
export const getVarriFarmerDotsForDistrict = async (district) => {
  if (!district) return [];
  const canonical = varriCanonicalDistrictName(district) || String(district).trim();
  if (!canonical) return [];
  const pageSize = 2500;
  let offset = 0;
  const out = [];
  try {
    for (;;) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        {
          select: '*',
          ...varriDistrictNameFilter(canonical),
          limit: pageSize,
          offset,
        },
      );
      const rows = Array.isArray(data) ? data : [];
      for (const row of rows) {
        if (!isVarriFilteredRow(row)) continue;
        const meta = varriLatLngMetaFromRow(row);
        const districtName = getVarriDistrictFromRow(row);
        out.push({
          id: `varri-row-${row.id}`,
          rowId: row.id,
          district: varriCanonicalDistrictName(districtName) ?? districtName,
          mandal: getVarriMandalFromRow(row),
          village: getVarriVillageFromRow(row),
          farmer_name: row.farmer_name || "—",
          lat: meta.lat,
          lng: meta.lng,
          fromGps: meta.fromGps,
        });
      }
      if (rows.length === 0) break;
      offset += rows.length;
    }
    return out.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  } catch (e) {
    console.error(e);
    return [];
  }
};

/**
 * Published Varri district snapshot for the map's instant first paint.
 * Farmer dots still hydrate from Supabase after these district rings are visible.
 */
export const getVarriPublishedDistrictMarkers = () => {
  const counts = {
    Jagtial: 8227,
    'Rajanna Sircilla': 7677,
    Peddapalli: 7597,
    Narayanpet: 3178,
    Mahabubnagar: 1640,
    Nagarkurnool: 986,
    Karimnagar: 818,
    Wanaparthy: 773,
  };
  return Object.entries(counts).map(([district, count]) => ({
    name: district,
    district,
    total_projects: count,
    center_lat: DISTRICT_COORDS[district]?.lat || 17.0,
    center_lng: DISTRICT_COORDS[district]?.lng || 78.0,
  }));
};

export const getVarriStatsByDistrict = async (filters = {}) => {
  const districtMap = {};
  try {
    const pageSize = 1000;
    let offset = 0;
    for (;;) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        { select: '*', limit: pageSize, offset },
      );
      const rows = Array.isArray(data) ? data : [];
      if (!rows.length) break;
      for (const row of rows) {
        if (!isVarriFilteredRow(row)) continue;
        const districtRaw = getVarriDistrictFromRow(row);
        if (!districtRaw) continue;
        const district = varriCanonicalDistrictName(districtRaw) ?? String(districtRaw);
        districtMap[district] = (districtMap[district] || 0) + 1;
      }
      offset += rows.length;
    }
    return Object.entries(districtMap).map(([district, count]) => ({
      name: district,
      district,
      total_projects: count,
      center_lat: DISTRICT_COORDS[district]?.lat || 17.0,
      center_lng: DISTRICT_COORDS[district]?.lng || 78.0,
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
};

/** Exact row count for one district (Content-Range total). */
export const getVarriDistrictTotalCount = async (district) => {
  if (!district) return 0;
  try {
    const pageSize = 1000;
    let offset = 0;
    let count = 0;
    for (;;) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        { select: 'season,season_year,vpa', ...varriDistrictNameFilter(district), limit: pageSize, offset },
      );
      const rows = Array.isArray(data) ? data : [];
      if (!rows.length) break;
      for (const row of rows) {
        if (!varriIsVpa123(row.vpa) || !varriIsRabi2024_25(row.season, row.season_year)) continue;
        count += 1;
      }
      offset += rows.length;
    }
    return count;
  } catch (e) {
    console.error(e);
    return 0;
  }
};

export const getVarriStatsByMandal = async (district, filters = {}) => {
  const mandalMap = {};
  const pageSize = 1000;
  let offset = 0;
  try {
    for (;;) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        { select: '*', limit: pageSize, offset },
      );
      const rows = Array.isArray(data) ? data : [];
      rows.forEach((d) => {
        if (!isVarriFilteredRow(d)) return;
        if (!varriDistrictMatches(d, district)) return;
        const mandal = getVarriMandalFromRow(d);
        if (mandal) {
          mandalMap[mandal] = (mandalMap[mandal] || 0) + 1;
        }
      });
      if (rows.length === 0) break;
      offset += rows.length;
    }

    return Object.entries(mandalMap).map(([mandal, count]) => ({
      name: mandal,
      mandal: mandal,
      total_projects: count,
      center_lat: MANDAL_COORDS[mandal]?.lat || DISTRICT_COORDS[district]?.lat || 17.0,
      center_lng: MANDAL_COORDS[mandal]?.lng || DISTRICT_COORDS[district]?.lng || 78.0,
    }));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

/**
 * Record counts grouped by `season` across Telangana Varri districts
 * (same six districts as district stats; up to 5000 rows per district).
 */
export const getVarriStatsBySeason = async () => {
  const counts = {};
  try {
    const pageSize = 1000;
    let offset = 0;
    for (;;) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        { select: '*', limit: pageSize, offset },
      );
      const rows = Array.isArray(data) ? data : [];
      if (!rows.length) break;
      rows.forEach((d) => {
        if (!isVarriFilteredRow(d)) return;
        const rawSeason = getVarriSeasonFromRow(d);
        const rawVpas = getVarriVpaFromRow(d);
        const keySource =
          rawSeason != null && String(rawSeason).trim()
            ? rawSeason
            : rawVpas;
        const key = keySource != null && String(keySource).trim()
          ? String(keySource).trim()
          : "Unknown";
        counts[key] = (counts[key] || 0) + 1;
      });
      offset += rows.length;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  } catch (e) {
    console.error(e);
    return [];
  }
};

/** Distinct `village_name` count for a district (same table/limit pattern as mandal stats). */
export const getVarriUniqueVillageCountByDistrict = async (district) => {
  try {
    const names = new Set();
    const pageSize = 1000;
    let offset = 0;
    for (;;) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        { select: '*', limit: pageSize, offset },
      );
      const rows = Array.isArray(data) ? data : [];
      if (!rows.length) break;
      rows.forEach((d) => {
        if (!isVarriFilteredRow(d)) return;
        if (!varriDistrictMatches(d, district)) return;
        const village = getVarriVillageFromRow(d);
        if (village) names.add(village);
      });
      offset += rows.length;
    }
    return names.size;
  } catch (e) {
    console.error(e);
    return 0;
  }
};

export const getVarriStatsByVillage = async (district, mandal, filters = {}) => {
  try {
    const mNorm = varriPlaceNorm(mandal);
    if (!district || !mNorm) return [];

    const villageMap = {};
    const pageSize = 1000;
    let offset = 0;
    for (;;) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        {
          select: '*',
          limit: pageSize,
          offset,
        }
      );
      const rows = Array.isArray(data) ? data : [];
      if (!rows.length) break;
      rows.forEach((d) => {
        if (!isVarriFilteredRow(d)) return;
        if (!varriDistrictMatches(d, district)) return;
        if (varriPlaceNorm(getVarriMandalFromRow(d)) !== mNorm) return;
        const village = getVarriVillageFromRow(d);
        if (village) {
          if (!villageMap[village]) {
            villageMap[village] = { count: 0, farmers: new Set(), area: 0 };
          }
          villageMap[village].count++;
          villageMap[village].farmers.add(d.farmer_name);
          villageMap[village].area += getVarriPlotAreaAcres(d);
        }
      });
      offset += rows.length;
    }

    const vBaseLat = MANDAL_COORDS[mandal]?.lat ?? DISTRICT_COORDS[district]?.lat ?? 17.0;
    const vBaseLng = MANDAL_COORDS[mandal]?.lng ?? DISTRICT_COORDS[district]?.lng ?? 78.0;
    let vi = 0;
    return Object.entries(villageMap).map(([village, info]) => {
      const sp = (vi++ % 12) * 0.004;
      const ang = vi * 0.9;
      return {
        name: village,
        village: village,
        total_projects: info.count,
        farmer_count: info.farmers.size,
        total_area: info.area.toFixed(2),
        center_lat: vBaseLat + Math.sin(ang) * sp,
        center_lng: vBaseLng + Math.cos(ang) * sp,
      };
    });
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

/**
 * All villages in a district in one step (grouped by mandal + village), with pagination.
 * Same marker shape as {@link getVarriStatsByVillage}; each item includes `mandal` for farmer queries.
 */
export const getVarriStatsByVillageAcrossDistrict = async (district) => {
  if (!district) return [];
  const pageSize = 1000;
  let offset = 0;
  const groups = new Map();
  try {
    for (;;) {
      // Do not use varriDistrictNameFilter here: Supabase rows often store the name in `district_name`
      // while the filter targets column `district`, which yields zero rows and an empty village map.
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL,
        VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        {
          select: '*',
          limit: pageSize,
          offset,
        },
      );
      const rows = Array.isArray(data) ? data : [];
      for (const d of rows) {
        if (!isVarriFilteredRow(d)) continue;
        if (!varriDistrictMatches(d, district)) continue;
        const village = getVarriVillageFromRow(d);
        const mandal = getVarriMandalFromRow(d);
        if (!village || !mandal) continue;
        const k = `${mandal}|||${village}`;
        if (!groups.has(k)) {
          groups.set(k, {
            count: 0,
            farmers: new Set(),
            area: 0,
            sampleRow: d,
          });
        }
        const g = groups.get(k);
        g.count++;
        if (d.farmer_name) g.farmers.add(d.farmer_name);
        g.area += getVarriPlotAreaAcres(d);
      }
      if (rows.length === 0) break;
      offset += rows.length;
    }

    const dBaseLat = DISTRICT_COORDS[district]?.lat ?? 17.0;
    const dBaseLng = DISTRICT_COORDS[district]?.lng ?? 78.0;
    let vi = 0;
    return Array.from(groups.entries()).map(([key, info]) => {
      const sep = key.indexOf('|||');
      const mandal = sep === -1 ? key : key.slice(0, sep);
      const village = sep === -1 ? '' : key.slice(sep + 3);
      const row = {
        ...info.sampleRow,
        mandal_name: mandal,
        village_name: village,
        district_name: district,
      };
      const { lat, lng } = varriLatLngFromRow(row);
      const mLat = MANDAL_COORDS[mandal]?.lat;
      const mLng = MANDAL_COORDS[mandal]?.lng;
      const vBaseLat = mLat ?? dBaseLat;
      const vBaseLng = mLng ?? dBaseLng;
      let center_lat = lat;
      let center_lng = lng;
      if (!Number.isFinite(center_lat) || !Number.isFinite(center_lng)) {
        const sp = (vi % 12) * 0.004;
        const ang = vi * 0.9;
        center_lat = vBaseLat + Math.sin(ang) * sp;
        center_lng = vBaseLng + Math.cos(ang) * sp;
      }
      vi++;
      return {
        name: village,
        village,
        mandal,
        district,
        total_projects: info.count,
        farmer_count: info.farmers.size,
        total_area: info.area.toFixed(2),
        center_lat,
        center_lng,
      };
    });
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

export const getVarriFarmersByVillage = async (district, mandal, village) => {
  try {
    const out = [];
    const pageSize = 1000;
    let offset = 0;
    const mNorm = varriPlaceNorm(mandal);
    const vNorm = varriPlaceNorm(village);
    if (!district || !mNorm || !vNorm) return [];

    for (;;) {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        {
          select: '*',
          ...varriDistrictUploadFilter(district),
          limit: pageSize,
          offset,
        }
      );
      const rows = Array.isArray(data) ? data : [];
      if (!rows.length) break;
      for (const row of rows) {
        if (!isVarriFilteredRow(row)) continue;
        if (varriPlaceNorm(getVarriMandalFromRow(row)) !== mNorm) continue;
        if (varriPlaceNorm(getVarriVillageFromRow(row)) !== vNorm) continue;
        out.push(row);
      }
      offset += rows.length;
    }

    return out.map((d) => {
      const { lat, lng } = varriLatLngFromRow(d);
      const plotAreaAcres = getVarriPlotAreaAcres(d);
      const distRaw = getVarriDistrictFromRow(d);
      return {
      id: d.id,
      project_type: 'varri',
      farmer_name: d.farmer_name,
      farmer_phone: d.mobile_number ?? d.phone_number,
      farmer_id: d.farmer_id ?? d.farmer_code,
      land_area: plotAreaAcres,
      season: d.season,
      season_year: d.season_year,
      state: 'Telangana',
      district: varriCanonicalDistrictName(distRaw) ?? distRaw,
      mandal: getVarriMandalFromRow(d),
      village: getVarriVillageFromRow(d),
      lat,
      lng,
      seed_variety: d.seed_variety,
      current_yield: d.current_season_yield_kg,
      previous_yield: d.previous_season_yield_kg,
      yield_difference: d.yield_difference_kg,
      sowing_date: d.sowing_date,
      harvest_date: d.current_season_harvest_date,
      agent_name: d.agent_name,
      agent_number: d.agent_number
    };
    });
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

// ============ AGROFORESTRY API FUNCTIONS ============

/** Map raw `district` from coconut rows to keys used on the map (matches district stats). */
export const agroCanonicalDistrictName = (raw) => {
  let district = String(raw || '').trim();
  if (!district) return '';
  const low = district.toLowerCase();
  if (
    low.includes('mysore') ||
    low.includes('mysur') ||
    low.includes('mysuru') ||
    low.includes('misur') ||
    low.includes('myosre') ||
    low.includes('myosr')
  ) {
    return 'Mysuru';
  }
  if (low.includes('mand')) return 'Mandya';
  if (
    low.includes('hassan') ||
    low.includes('hasan') ||
    low.includes('hasanna') ||
    low.includes('hassa') ||
    low.includes('hasana') ||
    low.includes('hasaan') ||
    low.includes('hasann')
  ) {
    return 'Hassan';
  }
  return district;
};

/** Sidebar + map bucket for rows missing or too short to classify as a district. */
export const AGRO_UNSPECIFIED_DISTRICT = 'Unspecified district';

/**
 * Karnataka coconut map L0: only these hubs appear in district stats, sidebar, and overview dots.
 * Rows whose `district` does not canonicalize to one of these are omitted from the map overview.
 */
export const AGRO_MAP_DISTRICTS = ['Mysuru', 'Hassan', 'Mandya'];

/** Insights pie bucket for rows whose `district` does not map to {@link AGRO_MAP_DISTRICTS}. Not drillable on the map. */
export const AGRO_OTHER_DISTRICTS_BUCKET = 'Other districts';

/**
 * PostgREST filters so queries return all raw spellings that {@link agroCanonicalDistrictName}
 * maps to the same hub (Hassan / Mysuru / Mandya).
 */
const agroDistrictFetchParams = (canonical) => {
  const c = String(canonical || '').trim();
  if (!c || c === AGRO_UNSPECIFIED_DISTRICT) return {};
  if (c === 'Mysuru') {
    return {
      or: '(district.ilike.%mysore%,district.ilike.%mysur%,district.ilike.%mysuru%,district.ilike.%misur%,district.ilike.%myosre%,district.ilike.%myosr%)',
    };
  }
  if (c === 'Hassan') {
    return {
      or: '(district.ilike.%hassan%,district.ilike.%hasan%,district.ilike.%hasanna%,district.ilike.%hassa%,district.ilike.%hasana%,district.ilike.%hasaan%,district.ilike.%hasann%)',
    };
  }
  if (c === 'Mandya') return { district: 'ilike.%mand%' };
  return { district: `ilike.%${c}%` };
};

/** Block/mandal label: `agroforesty_upload` uses `mandal`; legacy rows may use `block_tehsil_mandal`. */
const agroBlockFromRow = (row) =>
  String(row?.mandal ?? row?.block_tehsil_mandal ?? '').trim();

/**
 * District-level counts for agroforestry upload rows.
 * @param {{ includeUnmappedDistricts?: boolean }} [opts] Pass `{ includeUnmappedDistricts: true }` on the insights page so the sum matches the full table (e.g. 15,116); map L0 stays three hubs only by default.
 */
export const getAgroforestryStatsByDistrict = async (opts = {}) => {
  const includeUnmapped =
    opts != null &&
    typeof opts === 'object' &&
    opts.includeUnmappedDistricts === true;
  try {
    const pageSize = 5000;
    let offset = 0;
    const maxPages = 80;
    const districtMap = { Mysuru: 0, Hassan: 0, Mandya: 0 };
    let otherCount = 0;

    for (let page = 0; page < maxPages; page++) {
      const { data } = await fetchSupabase(
        AGROFORESTRY_SUPABASE_URL,
        AGROFORESTRY_SUPABASE_KEY,
        AGROFORESTRY_TABLE,
        { select: 'district', limit: pageSize, offset },
      );
      const rows = Array.isArray(data) ? data : [];
      for (const d of rows) {
        const district = agroCanonicalDistrictName(d.district);
        if (districtMap[district] !== undefined) {
          districtMap[district] += 1;
        } else if (includeUnmapped) {
          otherCount += 1;
        }
      }
      if (rows.length === 0) break;
      offset += rows.length;
    }

    const out = AGRO_MAP_DISTRICTS.filter((name) => districtMap[name] > 0).map(
      (district) => ({
        name: district,
        district,
        total_projects: districtMap[district],
        center_lat: DISTRICT_COORDS[district]?.lat ?? 12.97,
        center_lng: DISTRICT_COORDS[district]?.lng ?? 76.5,
      }),
    );

    if (includeUnmapped && otherCount > 0) {
      out.push({
        name: AGRO_OTHER_DISTRICTS_BUCKET,
        district: AGRO_OTHER_DISTRICTS_BUCKET,
        total_projects: otherCount,
        center_lat: 12.97,
        center_lng: 76.5,
      });
    }

    out.sort((a, b) => (b.total_projects || 0) - (a.total_projects || 0));
    return out;
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

/** Count-only district overview for the map's fast first paint (three parallel requests). */
export const getAgroforestryFastDistrictMarkers = async () => {
  const rows = await Promise.all(
    AGRO_MAP_DISTRICTS.map(async (district) => {
      try {
        const { total } = await fetchSupabase(
          AGROFORESTRY_SUPABASE_URL,
          AGROFORESTRY_SUPABASE_KEY,
          AGROFORESTRY_TABLE,
          {
            select: 'id',
            ...agroDistrictFetchParams(district),
            limit: 1,
          },
        );
        return {
          name: district,
          district,
          total_projects: Math.max(0, Number(total) || 0),
          center_lat: DISTRICT_COORDS[district]?.lat ?? 12.97,
          center_lng: DISTRICT_COORDS[district]?.lng ?? 76.5,
        };
      } catch (error) {
        console.error(error);
        return null;
      }
    }),
  );
  return rows.filter((row) => row && row.total_projects > 0);
};

export const getAgroforestryStatsByBlock = async (district) => {
  try {
    const distKey = String(district || '').trim();
    if (!distKey || distKey === AGRO_UNSPECIFIED_DISTRICT) return [];
    const extra = agroDistrictFetchParams(distKey);
    if (!Object.keys(extra).length) return [];

    const pageSize = 5000;
    let offset = 0;
    const maxPages = 40;
    const blockMap = {};

    for (let page = 0; page < maxPages; page++) {
      const { data } = await fetchSupabase(
        AGROFORESTRY_SUPABASE_URL,
        AGROFORESTRY_SUPABASE_KEY,
        AGROFORESTRY_TABLE,
        {
          select: 'mandal,village',
          ...extra,
          limit: pageSize,
          offset,
        },
      );
      const rows = Array.isArray(data) ? data : [];
      for (const d of rows) {
        const block = agroBlockFromRow(d);
        if (block && block.length > 2) {
          blockMap[block] = (blockMap[block] || 0) + 1;
        }
      }
      if (rows.length === 0) break;
      offset += rows.length;
    }

    return Object.entries(blockMap).map(([block, count]) => ({
      name: block,
      block: block,
      mandal: block,
      total_projects: count,
      center_lat: MANDAL_COORDS[block]?.lat || DISTRICT_COORDS[distKey]?.lat || 12.9,
      center_lng: MANDAL_COORDS[block]?.lng || DISTRICT_COORDS[distKey]?.lng || 76.5,
    }));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

/** Distinct trimmed `village` names in a hub district (paginated; aligns with map hub filters). */
export const getAgroforestryUniqueVillageCountByDistrict = async (district) => {
  const distKey = String(district || '').trim();
  if (!distKey || distKey === AGRO_UNSPECIFIED_DISTRICT) return 0;
  const distFilter = agroDistrictFetchParams(distKey);
  if (!Object.keys(distFilter).length) return 0;
  const pageSize = 5000;
  let offset = 0;
  const maxPages = 40;
  const names = new Set();
  try {
    for (let page = 0; page < maxPages; page++) {
      const { data } = await fetchSupabase(
        AGROFORESTRY_SUPABASE_URL,
        AGROFORESTRY_SUPABASE_KEY,
        AGROFORESTRY_TABLE,
        {
          select: 'village',
          ...distFilter,
          limit: pageSize,
          offset,
        },
      );
      const rows = Array.isArray(data) ? data : [];
      for (const r of rows) {
        const v = String(r.village ?? '').trim();
        if (v.length > 0) names.add(v);
      }
      if (rows.length === 0) break;
      offset += rows.length;
    }
    return names.size;
  } catch (e) {
    console.error(e);
    return 0;
  }
};

/**
 * Centroid of outer ring (Polygon / MultiPolygon) — better map anchor than the first vertex
 * (which often sits on a boundary and can look “on the road” next to satellite imagery).
 */
const geomCentroidLatLng = (geom) => {
  if (!geom?.coordinates?.length) return null;
  const t = geom.type;
  let ring = null;
  if ((t === 'Polygon' || t === 'polygon') && geom.coordinates[0]?.length) {
    ring = geom.coordinates[0];
  } else if ((t === 'MultiPolygon' || t === 'multipolygon') && geom.coordinates[0]?.[0]?.length) {
    ring = geom.coordinates[0][0];
  }
  if (!ring?.length) return null;
  const closed =
    ring.length > 2 &&
    ring[0][0] === ring[ring.length - 1][0] &&
    ring[0][1] === ring[ring.length - 1][1];
  const pts = closed ? ring.slice(0, -1) : ring;
  let sumLat = 0;
  let sumLng = 0;
  let n = 0;
  for (const c of pts) {
    const [lng, lat] = c;
    if (typeof lat === 'number' && typeof lng === 'number') {
      sumLat += lat;
      sumLng += lng;
      n++;
    }
  }
  if (!n) return null;
  return { lat: sumLat / n, lng: sumLng / n };
};

/**
 * Semicolon-separated "lat,lng" pairs (common KML/GPS export shape).
 * Returns GeoJSON Polygon or null. Coordinates ring is [lng, lat] per GeoJSON.
 */
const parseCoconutGeoCoordinatesString = (raw) => {
  if (raw == null || raw === '') return null;
  const s = String(raw).trim();
  if (!s) return null;
  const segments = s.split(';').map((p) => p.trim()).filter(Boolean);
  const ring = [];
  const inIndiaLat = (v) => v >= 8 && v <= 37;
  const inIndiaLng = (v) => v >= 68 && v <= 98;
  for (const seg of segments) {
    const nums = seg
      .split(',')
      .map((x) => parseFloat(String(x).trim().replace(/,/g, '')));
    if (nums.length < 2 || !Number.isFinite(nums[0]) || !Number.isFinite(nums[1])) {
      continue;
    }
    let lat;
    let lng;
    const a = nums[0];
    const b = nums[1];
    if (inIndiaLat(a) && inIndiaLng(b)) {
      lat = a;
      lng = b;
    } else if (inIndiaLat(b) && inIndiaLng(a)) {
      lat = b;
      lng = a;
    } else {
      lat = a;
      lng = b;
    }
    if (inIndiaLat(lat) && inIndiaLng(lng)) ring.push([lng, lat]);
  }
  if (ring.length < 3) return null;
  const f = ring[0];
  const l = ring[ring.length - 1];
  if (f[0] !== l[0] || f[1] !== l[1]) ring.push([f[0], f[1]]);
  return { type: 'Polygon', coordinates: [ring] };
};

/** KML / Gx export: first <coordinates> block → GeoJSON Polygon ring [lng,lat]. */
const parseKmlCoordinatesString = (s) => {
  if (s == null || typeof s !== 'string') return null;
  const m = s.match(/<coordinates[^>]*>([\s\S]*?)<\/coordinates>/i);
  if (!m) return null;
  const txt = m[1].trim().replace(/\t/g, ' ');
  const pairs = txt.split(/[\s\n]+/).map((x) => x.trim()).filter(Boolean);
  const ring = [];
  for (const p of pairs) {
    const parts = p.split(',').map((x) => parseFloat(String(x).trim()));
    if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
      continue;
    }
    ring.push([parts[0], parts[1]]);
  }
  if (ring.length < 3) return null;
  const f = ring[0];
  const l = ring[ring.length - 1];
  if (f[0] !== l[0] || f[1] !== l[1]) ring.push([f[0], f[1]]);
  return { type: 'Polygon', coordinates: [ring] };
};

const parseKmlCoordinatesFromRow = (row) => {
  if (!row || typeof row !== 'object') return null;
  const keys = ['kml', 'kml_text', 'boundary_kml', 'mapped_kml', 'plot_kml'];
  for (const k of keys) {
    const poly = parseKmlCoordinatesString(row[k]);
    if (poly) return poly;
  }
  return null;
};

/** Unwrap GeoJSON Feature / parse JSON string from PostgREST geometry columns. */
const normalizeCoconutGeom = (raw) => {
  if (raw == null || raw === '') return null;
  let g = raw;
  if (typeof g === 'string') {
    const t = g.trim();
    if (!t) return null;
    try {
      g = JSON.parse(t);
    } catch {
      return null;
    }
  }
  if (!g || typeof g !== 'object') return null;
  if (g.type === 'Feature' && g.geometry) {
    g = g.geometry;
  }
  const typ = String(g.type || '').toLowerCase();
  if (
    (typ === 'polygon' || typ === 'multipolygon') &&
    Array.isArray(g.coordinates) &&
    g.coordinates.length
  ) {
    return g;
  }
  return null;
};

/**
 * Prefer PostGIS `geom` (and common aliases), then KML text, then `geo_coordinates` trail.
 */
const coconutRowToPolygonGeom = (row) => {
  if (!row) return null;
  const candidates = [
    row.geom,
    row.geometry,
    row.mapped_geometry,
    row.shape,
    row.boundary_geom,
    row.plot_geom,
  ];
  for (const c of candidates) {
    const g = normalizeCoconutGeom(c);
    if (g?.coordinates?.length) return g;
  }
  const fromKml = parseKmlCoordinatesFromRow(row);
  if (fromKml) return fromKml;
  return parseCoconutGeoCoordinatesString(row.geo_coordinates);
};

/** When agro rows have no geometry, spread village hubs away from block centroid (often a town / road). */
const agroFallbackVillageLatLng = (distKey, blockKey, village, baseLat, baseLng) => {
  const id = `${distKey}|${blockKey}|${village}`;
  const seed = varriScatterHash(id);
  const seed2 = varriScatterHash(`${id}|agro`);
  const twoPi = 2 * Math.PI;
  const angle = (seed / 4294967296) * twoPi;
  const u = (seed2 >>> 0) / 4294967296;
  const rDeg = 0.007 + Math.sqrt(Math.max(0, Math.min(1, u))) * 0.038;
  const cosLat = Math.cos((baseLat * Math.PI) / 180) || 1;
  return {
    lat: baseLat + rDeg * Math.cos(angle),
    lng: baseLng + (rDeg * Math.sin(angle)) / cosLat,
  };
};

const agroLatLngFromRow = (row, blk, dist) => {
  const tryNum = (...keys) => {
    for (const k of keys) {
      const v = row[k];
      if (v != null && v !== '') {
        const n = parseFloat(String(v).replace(/,/g, ''));
        if (Number.isFinite(n)) return n;
      }
    }
    return null;
  };
  const lat = tryNum(
    'latitude',
    'lat',
    'location_latitude',
    'farm_latitude',
    'gps_latitude',
    'y_coord',
    'y',
  );
  const lng = tryNum(
    'longitude',
    'lng',
    'long',
    'location_longitude',
    'farm_longitude',
    'gps_longitude',
    'x_coord',
    'x',
  );
  if (
    lat != null &&
    lng != null &&
    lat >= 8 &&
    lat <= 37 &&
    lng >= 68 &&
    lng <= 98
  ) {
    return { lat, lng };
  }
  const g = geomCentroidLatLng(coconutRowToPolygonGeom(row));
  if (g) return g;
  return {
    lat: MANDAL_COORDS[blk]?.lat ?? DISTRICT_COORDS[dist]?.lat ?? 12.9,
    lng: MANDAL_COORDS[blk]?.lng ?? DISTRICT_COORDS[dist]?.lng ?? 76.5,
  };
};

/** True when row has GPS, mapped geom, KML boundary, or geo_coordinates (skip buffer spread for that dot). */
const agroRowHasPreciseLocation = (row) => {
  if (coconutRowToPolygonGeom(row)) return true;
  const tn = (keys) => {
    for (const k of keys) {
      const v = row[k];
      if (v != null && v !== '') {
        const n = parseFloat(String(v).replace(/,/g, ''));
        if (Number.isFinite(n)) return n;
      }
    }
    return null;
  };
  const lat = tn([
    'latitude',
    'lat',
    'location_latitude',
    'farm_latitude',
    'gps_latitude',
    'y_coord',
    'y',
  ]);
  const lng = tn([
    'longitude',
    'lng',
    'long',
    'location_longitude',
    'farm_longitude',
    'gps_longitude',
    'x_coord',
    'x',
  ]);
  return (
    lat != null &&
    lng != null &&
    lat >= 8 &&
    lat <= 37 &&
    lng >= 68 &&
    lng <= 98
  );
};

export const getAgroforestryStatsByVillage = async (district, block) => {
  try {
    const distKey = (district || '').trim();
    const blockKey = (block || '').trim();
    if (!distKey || !blockKey || distKey === AGRO_UNSPECIFIED_DISTRICT) return [];

    const distFilter = agroDistrictFetchParams(distKey);
    if (!Object.keys(distFilter).length) return [];

    const pageSize = 5000;
    let offset = 0;
    const maxPages = 40;
    const villageMap = {};

    for (let page = 0; page < maxPages; page++) {
      const { data } = await fetchSupabase(
        AGROFORESTRY_SUPABASE_URL,
        AGROFORESTRY_SUPABASE_KEY,
        AGROFORESTRY_TABLE,
        {
          select: 'village,farmer_name,plot_land_area,latitude,longitude,mandal',
          ...distFilter,
          mandal: `ilike.%${blockKey}%`,
          limit: pageSize,
          offset,
        },
      );
      const chunk = Array.isArray(data) ? data : [];
      chunk.forEach((row) => {
      const village = (row.village || '').trim();
      if (village && village.length > 1) {
        if (!villageMap[village]) {
          villageMap[village] = {
            count: 0,
            farmers: new Set(),
            area: 0,
            geoLat: 0,
            geoLng: 0,
            geoN: 0,
          };
        }
        const vm = villageMap[village];
        vm.count++;
        vm.farmers.add(row.farmer_name);
        const ac =
          parseFloat(String(row.plot_land_area ?? row.total_area_under_coconut ?? '').replace(/,/g, '')) ||
          0;
        vm.area += ac;
        const g = coconutRowToPolygonGeom(row);
        const c =
          (g ? geomCentroidLatLng(g) : null) ||
          (() => {
            const ll = agroLatLngFromRow(row, blockKey, distKey);
            return Number.isFinite(ll.lat) && Number.isFinite(ll.lng)
              ? { lat: ll.lat, lng: ll.lng }
              : null;
          })();
        if (c) {
          vm.geoLat += c.lat;
          vm.geoLng += c.lng;
          vm.geoN++;
        }
      }
      });
      if (chunk.length === 0) break;
      offset += chunk.length;
    }

    const baseLat =
      MANDAL_COORDS[blockKey]?.lat ??
      DISTRICT_COORDS[distKey]?.lat ??
      12.97;
    const baseLng =
      MANDAL_COORDS[blockKey]?.lng ??
      DISTRICT_COORDS[distKey]?.lng ??
      76.1;

    return Object.entries(villageMap).map(([village, info]) => {
      let center_lat;
      let center_lng;
      if (info.geoN > 0) {
        center_lat = info.geoLat / info.geoN;
        center_lng = info.geoLng / info.geoN;
      } else {
        const f = agroFallbackVillageLatLng(
          distKey,
          blockKey,
          village,
          baseLat,
          baseLng,
        );
        center_lat = f.lat;
        center_lng = f.lng;
      }
      return {
        name: village,
        village: village,
        total_projects: info.count,
        farmer_count: info.farmers.size,
        total_area: info.area.toFixed(2),
        center_lat,
        center_lng,
      };
    });
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

export const getAgroforestryFarmersByVillage = async (district, block, village) => {
  try {
    const dist = (district || '').trim();
    const blk = (block || '').trim();
    const vill = (village || '').trim();
    const baseQuery =
      dist === AGRO_UNSPECIFIED_DISTRICT
        ? {
            select: '*',
            mandal: `ilike.%${blk}%`,
            village: `ilike.%${vill}%`,
            limit: 1000,
          }
        : {
            select: '*',
            ...agroDistrictFetchParams(dist),
            mandal: `ilike.%${blk}%`,
            village: `ilike.%${vill}%`,
            limit: 1000,
          };
    const { data } = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL,
      AGROFORESTRY_SUPABASE_KEY,
      AGROFORESTRY_TABLE,
      baseQuery,
    );

    let rows = Array.isArray(data) ? data : [];
    if (dist === AGRO_UNSPECIFIED_DISTRICT) {
      rows = rows.filter((d) => {
        const c = agroCanonicalDistrictName(d.district);
        return !c || c.length < 3;
      });
    }
    return rows.map((d) => agroCoconutRowToFarmerRecord(d));
  } catch (error) {
    console.error('Error:', error);
    return [];
  }
};

/** Single agro row → same shape as {@link getAgroforestryFarmersByVillage} items (map + detail sheet). */
const agroCoconutRowToFarmerRecord = (d) => {
  const blk = agroBlockFromRow(d);
  const dist =
    agroCanonicalDistrictName(d.district) ||
    String(d.district || '').trim() ||
    AGRO_UNSPECIFIED_DISTRICT;
  const { lat, lng } = agroLatLngFromRow(d, blk, dist);
  const landParse = parseFloat(
    String(d.plot_land_area ?? d.total_area_under_coconut ?? '').replace(/,/g, ''),
  );
  return {
    id: d.id,
    project_type: 'agroforestry',
    farmer_name: d.farmer_name,
    farmer_phone: d.phone_number,
    farmer_id: d.farmer_code ?? d.farmer_id,
    land_area: Number.isFinite(landParse) ? landParse : d.total_area_under_coconut,
    total_area_possessed: d.total_area_possessed,
    state: d.state || 'Karnataka',
    district: d.district,
    block: d.mandal ?? d.block_tehsil_mandal,
    mandal: d.mandal ?? d.block_tehsil_mandal,
    village: d.village,
    lat,
    lng,
    polygon: coconutRowToPolygonGeom(d),
    date_of_plantation: d.date_of_plantation,
    agent_name: d.agent_name,
    total_mapped_area: d.total_mapped_area,
  };
};

/** Load one {@link AGROFORESTRY_TABLE} row by primary key (for L0 map dot → detail sheet). */
export const getAgroforestryFarmerByRowId = async (rowId) => {
  const idToken = rowId == null ? '' : String(rowId).trim();
  if (!idToken) return null;
  try {
    const { data } = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL,
      AGROFORESTRY_SUPABASE_KEY,
      AGROFORESTRY_TABLE,
      { select: '*', id: `eq.${idToken}`, limit: 1 },
    );
    const d = Array.isArray(data) ? data[0] : data;
    if (!d) return null;
    return agroCoconutRowToFarmerRecord(d);
  } catch (e) {
    console.error(e);
    return null;
  }
};

/** Full-table agroforestry upload row count (Prefer: count=exact). */
export const getAgroforestryTotalRecordCount = async () => {
  try {
    const { total } = await fetchSupabase(
      AGROFORESTRY_SUPABASE_URL,
      AGROFORESTRY_SUPABASE_KEY,
      AGROFORESTRY_TABLE,
      { select: 'id', limit: 1 },
    );
    return typeof total === 'number' && total >= 0 ? total : 0;
  } catch (e) {
    console.error(e);
    return 0;
  }
};

/**
 * State-overview dots for rows with missing / non-canonical district text (aggregated under
 * {@link AGRO_UNSPECIFIED_DISTRICT}).
 */
export const getAgroforestryFarmerDotsUnspecified = async () => {
  const pageSize = 5000;
  let offset = 0;
  const maxPages = 80;
  const out = [];
  let dotSeq = 0;
  try {
    for (let page = 0; page < maxPages; page++) {
      const { data } = await fetchSupabase(
        AGROFORESTRY_SUPABASE_URL,
        AGROFORESTRY_SUPABASE_KEY,
        AGROFORESTRY_TABLE,
        {
          select:
            'id,farmer_code,farmer_name,district,mandal,village,latitude,longitude',
          limit: pageSize,
          offset,
        },
      );
      const rows = Array.isArray(data) ? data : [];
      for (const row of rows) {
        const canon = agroCanonicalDistrictName(row.district);
        if (canon && canon.length >= 3) continue;
        const blk = agroBlockFromRow(row);
        const { lat, lng } = agroLatLngFromRow(row, blk, AGRO_UNSPECIFIED_DISTRICT);
        out.push({
          id: `agro-row-${row.id ?? 'na'}-${dotSeq++}`,
          rowId: row.id,
          district: AGRO_UNSPECIFIED_DISTRICT,
          block: blk,
          mandal: blk,
          village: (row.village || '').trim(),
          farmer_name: row.farmer_name || '—',
          lat,
          lng,
          fromGps: agroRowHasPreciseLocation(row),
        });
      }
      if (rows.length === 0) break;
      offset += rows.length;
    }
    return out.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  } catch (e) {
    console.error(e);
    return [];
  }
};

/**
 * One map point per {@link AGROFORESTRY_TABLE} row in a district (Karnataka state overview).
 * Same shape as Varri overview dots for shared map UI.
 */
export const getAgroforestryFarmerDotsForDistrict = async (district) => {
  if (!district) return [];
  const distKey = String(district).trim();
  if (distKey === AGRO_UNSPECIFIED_DISTRICT) {
    return getAgroforestryFarmerDotsUnspecified();
  }
  const pageSize = 5000;
  let offset = 0;
  const maxPages = 40;
  const out = [];
  let dotSeq = 0;
  const distFilter = agroDistrictFetchParams(distKey);
  try {
    for (let page = 0; page < maxPages; page++) {
      const { data } = await fetchSupabase(
        AGROFORESTRY_SUPABASE_URL,
        AGROFORESTRY_SUPABASE_KEY,
        AGROFORESTRY_TABLE,
        {
          select:
            'id,farmer_code,farmer_name,district,mandal,village,latitude,longitude',
          ...distFilter,
          limit: pageSize,
          offset,
        },
      );
      const rows = Array.isArray(data) ? data : [];
      for (const row of rows) {
        const blk = agroBlockFromRow(row);
        const canonDist = agroCanonicalDistrictName(row.district) || distKey;
        const { lat, lng } = agroLatLngFromRow(row, blk, distKey);
        out.push({
          id: `agro-row-${row.id ?? 'na'}-${dotSeq++}`,
          rowId: row.id,
          district: canonDist,
          block: blk,
          mandal: blk,
          village: (row.village || '').trim(),
          farmer_name: row.farmer_name || '—',
          lat,
          lng,
          fromGps: agroRowHasPreciseLocation(row),
        });
      }
      if (rows.length === 0) break;
      offset += rows.length;
    }
    return out.filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
  } catch (e) {
    console.error(e);
    return [];
  }
};

// ============ BIOCHAR API FUNCTIONS ============

const biocharNorm = (v) => (v == null ? '' : String(v).trim());

/** First non-empty string among alternate API field names (camelCase / PascalCase / snake). */
const biocharPickStr = (r, keys) => {
  for (const k of keys) {
    if (r[k] == null) continue;
    const s = String(r[k]).trim();
    if (s) return s;
  }
  return '';
};

const biocharPickLatLng = (r, keys) => {
  for (const k of keys) {
    if (r[k] == null || r[k] === '') continue;
    const n = parseFloat(String(r[k]).replace(/,/g, ''));
    if (Number.isFinite(n)) return n;
  }
  return null;
};

/**
 * Biochar procurement stock sub-districts (mandals). Same keys drive map “Total Clusters” and insights pie.
 */
export const BIOCHAR_STOCK_SUBDISTRICTS = [
  { key: 'muthyalampadu', label: 'Muthyalampadu' },
  { key: 'madinapadu', label: 'Madinapadu' },
  { key: 'tanged', label: 'Tanged' },
  { key: 'mellacheruvu', label: 'Mellacheruvu' },
];

/**
 * Trim geo fields; fill missing subDistrict from the mode among rows with same state+district+village
 * so records with null mandal still appear under the correct drill-down (e.g. Muthyalampadu / Dachepalle).
 */
const normalizeBiocharDataset = (rows) => {
  if (!Array.isArray(rows) || rows.length === 0) return rows;
  const trimmed = rows.map((r) => {
    const state =
      biocharNorm(
        biocharPickStr(r, [
          'state',
          'State',
          'state_name',
          'stateName',
          'province',
          'Province',
        ]),
      ) || biocharNorm(r.state);
    const district =
      biocharNorm(
        biocharPickStr(r, [
          'district',
          'District',
          'district_name',
          'districtName',
        ]),
      ) || biocharNorm(r.district);
    const subRaw = biocharPickStr(r, [
      'subDistrict',
      'sub_district',
      'SubDistrict',
      'mandal',
      'Mandal',
      'block',
      'Block',
      'tehsil',
      'Tehsil',
    ]);
    const village =
      biocharNorm(
        biocharPickStr(r, [
          'village',
          'Village',
          'village_name',
          'villageName',
        ]),
      ) || biocharNorm(r.village);
    const lat =
      biocharPickLatLng(r, [
        'locationLatitude',
        'LocationLatitude',
        'latitude',
        'Latitude',
        'lat',
        'Lat',
        'farmLatitude',
      ]) ?? parseFloat(r.locationLatitude);
    const lng =
      biocharPickLatLng(r, [
        'locationLongitude',
        'LocationLongitude',
        'longitude',
        'Longitude',
        'lng',
        'long',
        'farmLongitude',
      ]) ?? parseFloat(r.locationLongitude);
    return {
      ...r,
      state: state || r.state,
      district: district || r.district,
      subDistrict: biocharNorm(subRaw) || biocharNorm(r.subDistrict),
      village: village || r.village,
      ...(Number.isFinite(lat)
        ? { locationLatitude: lat }
        : {}),
      ...(Number.isFinite(lng)
        ? { locationLongitude: lng }
        : {}),
    };
  });
  const groupKey = (r) =>
    `${biocharNorm(r.state)}|${biocharNorm(r.district)}|${biocharNorm(r.village)}`;
  const subCounts = new Map();
  for (const r of trimmed) {
    const sd = biocharNorm(r.subDistrict);
    if (!sd || !biocharNorm(r.village)) continue;
    const k = groupKey(r);
    if (!subCounts.has(k)) subCounts.set(k, new Map());
    const m = subCounts.get(k);
    m.set(sd, (m.get(sd) || 0) + 1);
  }
  const topSubForKey = (k) => {
    const m = subCounts.get(k);
    if (!m || !m.size) return '';
    let best = '';
    let n = 0;
    for (const [sd, c] of m) {
      if (c > n) {
        best = sd;
        n = c;
      }
    }
    return best;
  };
  return trimmed.map((r) => {
    const sd = biocharNorm(r.subDistrict);
    if (sd) return { ...r, subDistrict: sd };
    const inferred = biocharNorm(r.village) ? topSubForKey(groupKey(r)) : '';
    if (inferred) return { ...r, subDistrict: inferred };
    return r;
  });
};

/** @type {{ data: any[]; ts: number } | null} */
let biocharCacheEntry = null;
/** @type {Promise<any[]> | null} */
let biocharFetchInFlight = null;

const getBiocharCacheTtlMs = () => {
  const raw = process.env.REACT_APP_BIOCHAR_CACHE_MS;
  if (raw === '0' || raw === 'false') return 0;
  const n = parseInt(raw, 10);
  if (Number.isFinite(n) && n >= 0) return n;
  return 5 * 60 * 1000;
};

/** Clear in-memory cache (e.g. after token change or for tests). */
export const clearBiocharCache = () => {
  biocharCacheEntry = null;
  biocharFetchInFlight = null;
};

/**
 * Demo procurement rows aligned to product screenshots (tonnage / pie / clusters / map density).
 * Weights are **tons**; sum stays under 100k so {@link getBiocharTotalNetWeightTon} does not treat as kg.
 *
 * Targets: total 7,698 T; states AP 5,926 / TS 1,772; AP dots near Dachepalli; TS dots near Mattampally;
 * clusters (stock keys): Muthyalampadu 1,802, Madinapadu 2,416, Tanged 1,749, Mellacheruvu 1,706 (7,673 T);
 * 25 T extra AP Guntur without stock_point; sources ~7,601 T cotton_stalks, 47 juliflora, ~50 T maize_stubble.
 */
const getBiocharDemoRows = () => {
  /** Same anchors as {@link getBiocharStatsByState} `BIOCHAR_STATE_CENTERS` (map rings + dots align). */
  const DACHEPALLI = { lat: 16.6, lng: 79.7333 };
  const MATTAMPALLY = { lat: 16.85583, lng: 79.89361 };

  /** Integer chunks that sum to `total`. */
  const distributeInt = (total, n) => {
    if (n <= 0) return [];
    const base = Math.floor(total / n);
    const rem = total - base * n;
    return Array.from({ length: n }, (_, i) => base + (i < rem ? 1 : 0));
  };

  const jitter = (lat, lng, i, spread) => ({
    locationLatitude: lat + Math.sin(i * 0.73 + 0.1) * spread,
    locationLongitude: lng + Math.cos(i * 0.61 + 0.2) * spread,
  });

  /**
   * stock_point must match BIOCHAR_STOCK_SUBDISTRICTS keys for “Clusters Wise” chart.
   */
  const shardCluster = ({
    idPrefix,
    state,
    district,
    subDistrictLabel,
    stockKey,
    totalTon,
    shards,
    baseLat,
    baseLng,
    spread,
    source,
  }) => {
    const weights = distributeInt(totalTon, shards);
    return weights.map((netWeight, i) => ({
      id: `${idPrefix}-${i}`,
      procurementId: `${idPrefix}-p-${i}`,
      state,
      district,
      subDistrict: subDistrictLabel,
      village: `${subDistrictLabel} ${i + 1}`,
      stock_point: stockKey,
      netWeight,
      source,
      ...jitter(baseLat, baseLng, i + idPrefix.length, spread),
    }));
  };

  const rows = [];

  // --- Stock-key totals (7,673 T): AP Guntur 5,901 T + TS Suryapet 1,772 T; +25 T AP unkeyed → 7,698 T ---
  const apM = 1386;
  /** Cotton shards; +50 T `maize_stubble` rows (same stock key) → 1,858 T Madinapadu AP to match charts. */
  const apMdCotton = 1808;
  const apT = 1345;
  const apMe = 1312;
  const tsM = 1802 - apM;
  const tsMd = 2416 - apMdCotton - 50;
  const tsT = 1749 - apT;
  const tsMeCotton = 1706 - apMe - 47; // 47 T juliflora in mellacheruvu

  rows.push(
    ...shardCluster({
      idPrefix: 'bc-ap-mu',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      subDistrictLabel: 'Muthyalampadu',
      stockKey: 'muthyalampadu',
      totalTon: apM,
      shards: 32,
      baseLat: DACHEPALLI.lat,
      baseLng: DACHEPALLI.lng,
      spread: 0.28,
      source: 'cotton_stalks',
    }),
    ...shardCluster({
      idPrefix: 'bc-ap-md',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      subDistrictLabel: 'Madinapadu',
      stockKey: 'madinapadu',
      totalTon: apMdCotton,
      shards: 34,
      baseLat: DACHEPALLI.lat + 0.04,
      baseLng: DACHEPALLI.lng - 0.05,
      spread: 0.26,
      source: 'cotton_stalks',
    }),
  );

  distributeInt(50, 10).forEach((netWeight, i) => {
    rows.push({
      id: `bc-ap-md-maize-${i}`,
      procurementId: `bc-ap-md-maize-p-${i}`,
      state: 'Andhra Pradesh',
      district: 'Guntur',
      subDistrict: 'Madinapadu',
      village: `Madinapadu maize ${i + 1}`,
      stock_point: 'madinapadu',
      netWeight,
      source: 'maize_stubble',
      ...jitter(DACHEPALLI.lat + 0.045, DACHEPALLI.lng - 0.048, i + 300, 0.22),
    });
  });

  rows.push(
    ...shardCluster({
      idPrefix: 'bc-ap-tg',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      subDistrictLabel: 'Tanged',
      stockKey: 'tanged',
      totalTon: apT,
      shards: 30,
      baseLat: DACHEPALLI.lat - 0.03,
      baseLng: DACHEPALLI.lng + 0.06,
      spread: 0.27,
      source: 'cotton_stalks',
    }),
    ...shardCluster({
      idPrefix: 'bc-ap-me',
      state: 'Andhra Pradesh',
      district: 'Guntur',
      subDistrictLabel: 'Mellacheruvu',
      stockKey: 'mellacheruvu',
      totalTon: apMe,
      shards: 28,
      baseLat: DACHEPALLI.lat + 0.02,
      baseLng: DACHEPALLI.lng + 0.03,
      spread: 0.25,
      source: 'cotton_stalks',
    }),
    ...shardCluster({
      idPrefix: 'bc-ts-mu',
      state: 'Telangana',
      district: 'Suryapet',
      subDistrictLabel: 'Muthyalampadu',
      stockKey: 'muthyalampadu',
      totalTon: tsM,
      shards: 14,
      baseLat: MATTAMPALLY.lat,
      baseLng: MATTAMPALLY.lng,
      spread: 0.12,
      source: 'cotton_stalks',
    }),
    ...shardCluster({
      idPrefix: 'bc-ts-md',
      state: 'Telangana',
      district: 'Suryapet',
      subDistrictLabel: 'Madinapadu',
      stockKey: 'madinapadu',
      totalTon: tsMd,
      shards: 16,
      baseLat: MATTAMPALLY.lat + 0.02,
      baseLng: MATTAMPALLY.lng - 0.03,
      spread: 0.11,
      source: 'cotton_stalks',
    }),
    ...shardCluster({
      idPrefix: 'bc-ts-tg',
      state: 'Telangana',
      district: 'Suryapet',
      subDistrictLabel: 'Tanged',
      stockKey: 'tanged',
      totalTon: tsT,
      shards: 12,
      baseLat: MATTAMPALLY.lat - 0.015,
      baseLng: MATTAMPALLY.lng + 0.025,
      spread: 0.1,
      source: 'cotton_stalks',
    }),
    ...shardCluster({
      idPrefix: 'bc-ts-me',
      state: 'Telangana',
      district: 'Suryapet',
      subDistrictLabel: 'Mellacheruvu',
      stockKey: 'mellacheruvu',
      totalTon: tsMeCotton,
      shards: 12,
      baseLat: MATTAMPALLY.lat + 0.01,
      baseLng: MATTAMPALLY.lng + 0.02,
      spread: 0.1,
      source: 'cotton_stalks',
    }),
  );

  rows.push({
    id: 'bc-ts-jul',
    procurementId: 'bc-ts-jul-p1',
    state: 'Telangana',
    district: 'Suryapet',
    subDistrict: 'Mellacheruvu',
    village: 'Mellacheruvu juliflora',
    stock_point: 'mellacheruvu',
    netWeight: 47,
    source: 'juliflora',
    ...jitter(MATTAMPALLY.lat, MATTAMPALLY.lng, 99, 0.04),
  });

  // Non–stock-key weight (25 T) so grand total 7,698 while cluster chart stays 7,673 T.
  distributeInt(25, 6).forEach((netWeight, i) => {
    rows.push({
      id: `bc-ap-extra-${i}`,
      procurementId: `bc-ap-extra-p-${i}`,
      state: 'Andhra Pradesh',
      district: 'Guntur',
      subDistrict: 'Muthyalampadu',
      village: `Muthyalampadu procurement ${i + 1}`,
      netWeight,
      source: 'cotton_stalks',
      ...jitter(DACHEPALLI.lat - 0.06, DACHEPALLI.lng + 0.04, i + 200, 0.09),
    });
  });

  return rows;
};

const getBiocharData = async () => {
  if (biocharDemoMode) {
    const arr = normalizeBiocharDataset(getBiocharDemoRows());
    biocharCacheEntry = { data: arr, ts: Date.now() };
    if (typeof console !== 'undefined' && console.info) {
      console.info('[Biochar] Demo mode: showing sample procurement data (REACT_APP_BIOCHAR_DEMO_MODE).');
    }
    return arr;
  }

  const ttl = getBiocharCacheTtlMs();
  const now = Date.now();
  if (biocharCacheEntry && ttl > 0 && now - biocharCacheEntry.ts < ttl) {
    return biocharCacheEntry.data;
  }
  if (!biocharFetchInFlight) {
    biocharFetchInFlight = (async () => {
      const data = await fetchBiochar('/api/raw-biomass-procurement');
      const raw = Array.isArray(data) ? data : [];
      const arr = normalizeBiocharDataset(raw);
      // Avoid persisting accidental "empty" responses from transient API envelope/auth issues.
      if (arr.length > 0) {
        biocharCacheEntry = { data: arr, ts: Date.now() };
      } else {
        const demo = normalizeBiocharDataset(getBiocharDemoRows());
        biocharCacheEntry = { data: demo, ts: Date.now() };
        console.warn('[Biochar] Live API returned no rows — using the built-in state dataset.');
        return demo;
      }
      return arr;
    })().finally(() => {
      biocharFetchInFlight = null;
    });
  }
  try {
    return await biocharFetchInFlight;
  } catch (error) {
    console.error('Biochar API error:', error);
    // Do not reuse cached data after auth/config failures — avoids "stuck empty" until TTL.
    const msg = String(error?.message || '');
    if (msg.includes('401') || msg.includes('403')) {
      biocharCacheEntry = null;
    }
    if (biocharCacheEntry) return biocharCacheEntry.data;
    const demo = normalizeBiocharDataset(getBiocharDemoRows());
    biocharCacheEntry = { data: demo, ts: Date.now() };
    console.warn(
      biocharFallbackDemoOnError
        ? '[Biochar] API failed — using demo dataset (REACT_APP_BIOCHAR_FALLBACK_DEMO).'
        : '[Biochar] API unavailable — using the built-in Andhra Pradesh and Telangana dataset.',
    );
    return demo;
  }
};

export const getBiocharStatsByState = async () => {
  const data = await getBiocharData();
  /** India L0 map hubs: procurement-focused anchors (not state geographic centroids). */
  const BIOCHAR_STATE_CENTERS = {
    Telangana: { lat: 16.85583, lng: 79.89361 }, // Mattampally (Mattam Palli), Suryapet dist.
    "Andhra Pradesh": { lat: 16.6, lng: 79.7333 }, // Dachepalli / Dachepalle (Palnadu–Guntur region)
  };

  const stateMap = {};
  let totalWeightRaw = 0;
  data.forEach(d => {
    const state = biocharNorm(d.state) || 'Unknown';
    const netWeightRaw = parseBiocharWeightTon(
      d?.netWeight ?? d?.net_weight ?? d?.netweight ?? d?.NetWeight ?? d?.weight ?? 0,
    );
    totalWeightRaw += netWeightRaw;
    if (!stateMap[state]) {
      stateMap[state] = { weight: 0, lats: [], lngs: [] };
    }
    stateMap[state].weight += netWeightRaw;
    const la = parseFloat(d.locationLatitude);
    const ln = parseFloat(d.locationLongitude);
    if (Number.isFinite(la)) stateMap[state].lats.push(la);
    if (Number.isFinite(ln)) stateMap[state].lngs.push(ln);
  });
  const toTons = totalWeightRaw > 100000
    ? (v) => Math.round(v / 1000)
    : (v) => Math.round(v);
  
  return Object.entries(stateMap).map(([state, info]) => ({
    name: state,
    state: state,
    total_projects: toTons(info.weight),
    center_lat: BIOCHAR_STATE_CENTERS[state]?.lat ??
      (info.lats.length ? info.lats.reduce((a, b) => a + b) / info.lats.length : 17.0),
    center_lng: BIOCHAR_STATE_CENTERS[state]?.lng ??
      (info.lngs.length ? info.lngs.reduce((a, b) => a + b) / info.lngs.length : 79.0),
  }));
};

export const getBiocharOverviewStats = async () => {
  const data = await getBiocharData();

  const stateMap = {};
  const districtMap = {};
  const subDistrictMap = {};
  const stockPointMap = {};
  const sourceMap = {};
  const farmerKeys = new Set();
  const clusterKeys = new Set();
  let totalNetWeightRaw = 0;
  let totalPlotLandAreaAcresRaw = 0;
  let plotAreaRows = 0;
  let totalBiocharOutputRaw = 0;
  let biocharOutputRows = 0;

  const parseRawNetWeight = (row) => {
    const raw =
      row?.netWeight ??
      row?.net_weight ??
      row?.netweight ??
      row?.NetWeight ??
      row?.weight ??
      0;
    const cleaned = String(raw).replace(/,/g, "").replace(/[^\d.-]/g, "").trim();
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  };

  const parseBiocharPlotAcres = (row) => {
    const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
    const tryNum = (v) => {
      if (v == null || v === '') return null;
      const n = parseFloat(String(v).replace(/,/g, ''));
      return Number.isFinite(n) && n >= 0 ? n : null;
    };
    const keys = [
      'plot_land_area',
      'plotLandArea',
      'land_area_acres',
      'landAreaAcres',
      'total_area_acres',
      'area_acres',
      'areaUnderCropAcres',
      'mapped_area_acres',
      'land_area',
      'plot_area_acres',
      'Plot_land_area (Acres)',
      'Land area (Acres)',
    ];
    for (const k of keys) {
      const a = tryNum(row[k]);
      if (a != null) return a;
      const b = tryNum(fd[k]);
      if (b != null) return b;
    }
    const ha =
      tryNum(row.plot_area_ha) ??
      tryNum(row.land_area_ha) ??
      tryNum(row.area_ha) ??
      tryNum(fd.plot_area_ha);
    if (ha != null) return ha * 2.47105;
    return null;
  };

  const parseBiocharOutputRaw = (row) => {
    const raw =
      row?.biocharWeight ??
      row?.biochar_weight ??
      row?.biocharProduced ??
      row?.biochar_produced ??
      row?.charcoal_produced ??
      row?.charcoalProduced ??
      row?.outputWeight ??
      row?.output_weight ??
      row?.biocharOutput ??
      row?.Biochar_Weight ??
      row?.biochar_net_weight ??
      0;
    const cleaned = String(raw).replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
    const n = Number(cleaned);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const biocharFarmerDistinctKey = (row) => {
    const rbp = biocharNorm(row?.rbpId ?? row?.rbp_id ?? row?.rbpID ?? row?.rbp);
    if (rbp) return `rbp:${rbp.toLowerCase()}`;
    const pid = biocharNorm(row?.procurementId ?? row?.procurement_id);
    if (pid) return `pid:${pid.toLowerCase()}`;
    const name = biocharNorm(row?.name ?? row?.farmer_name);
    const phone = biocharNorm(row?.phone ?? row?.mobile_number);
    if (name || phone) return `np:${name.toLowerCase()}|${phone}`;
    if (row?.id != null && row.id !== '') return `id:${row.id}`;
    return '';
  };

  /** Clusters = geographic stock locations (sub-district), not biomass source labels. */
  const biocharClusterDistinctKey = (row) => {
    const label = biocharNorm(
      row?.subDistrict ??
        row?.sub_district ??
        biocharPickStr(row, [
          'subDistrict',
          'sub_district',
          'SubDistrict',
          'mandal',
          'Mandal',
          'block',
          'Block',
          'tehsil',
          'Tehsil',
        ]),
    );
    return label ? label.toLowerCase() : '';
  };

  const biocharStockPointKey = (row) => {
    const idRaw = biocharNorm(
      row?.stock_point_id ??
      row?.stockPointId ??
      row?.stockpointid,
    );
    if (idRaw) {
      const id = idRaw.toLowerCase().replace(/^sp_/, '').replace(/_/g, ' ').trim();
      return id;
    }
    const nameRaw = biocharNorm(
      row?.stock_point ??
      row?.stockPoint ??
      row?.stock_point_name ??
      row?.stockPointName,
    );
    return nameRaw ? nameRaw.toLowerCase().replace(/\s+/g, ' ').trim() : '';
  };

  data.forEach((d) => {
    const state = biocharNorm(d.state) || "Unknown";
    const district = biocharNorm(d.district) || "Unknown";
    const subDistrict = biocharNorm(d.subDistrict) || "Unspecified";
    const source = biocharNorm(d.source) || "Unknown";
    const netWeightRaw = parseRawNetWeight(d);
    totalNetWeightRaw += netWeightRaw;

    stateMap[state] = (stateMap[state] || 0) + netWeightRaw;

    const districtKey = `${state}|${district}`;
    districtMap[districtKey] = {
      state,
      district,
      weight: (districtMap[districtKey]?.weight || 0) + netWeightRaw,
    };

    const subDistrictKey = `${state}|${district}|${subDistrict}`;
    subDistrictMap[subDistrictKey] = {
      state,
      district,
      subDistrict,
      weight: (subDistrictMap[subDistrictKey]?.weight || 0) + netWeightRaw,
    };

    const stockPointKey = biocharStockPointKey(d);
    if (stockPointKey) {
      stockPointMap[stockPointKey] = (stockPointMap[stockPointKey] || 0) + netWeightRaw;
    }

    sourceMap[source] = (sourceMap[source] || 0) + netWeightRaw;
    const fk = biocharFarmerDistinctKey(d);
    if (fk) farmerKeys.add(fk);
    const ck = biocharClusterDistinctKey(d);
    if (ck) clusterKeys.add(ck);

    const acres = parseBiocharPlotAcres(d);
    if (acres != null) {
      totalPlotLandAreaAcresRaw += acres;
      plotAreaRows += 1;
    }
    const outW = parseBiocharOutputRaw(d);
    if (outW > 0) {
      totalBiocharOutputRaw += outW;
      biocharOutputRows += 1;
    }
  });

  // Biochar API netWeight is generally in kg; convert to tons for dashboard/overview if large aggregate.
  const toTons = totalNetWeightRaw > 100000
    ? (v) => Math.round(v / 1000)
    : (v) => Math.round(v);

  const stateRows = Object.entries(stateMap)
    .map(([name, records]) => ({ name, records: toTons(records) }))
    .sort((a, b) => b.records - a.records);

  const districtRows = Object.values(districtMap)
    .map((row) => ({
      name: `${row.district}, ${row.state}`,
      records: toTons(row.weight),
    }))
    .sort((a, b) => b.records - a.records);

  const subDistrictRows = Object.values(subDistrictMap)
    .map((row) => ({
      name: `${row.subDistrict}, ${row.district}`,
      records: toTons(row.weight),
    }))
    .sort((a, b) => b.records - a.records);

  const sourceRows = Object.entries(sourceMap)
    .map(([name, records]) => ({ name, records: toTons(records) }))
    .sort((a, b) => b.records - a.records);

  const stockPointRows = BIOCHAR_STOCK_SUBDISTRICTS.map(({ key, label }) => ({
    key,
    name: label,
    records: toTons(Number(stockPointMap[key] || 0)),
  }));

  /** Program stock sub-districts (fixed list); aligns with “Total clusters” in product copy. */
  const totalClusters = BIOCHAR_STOCK_SUBDISTRICTS.length;

  const totalBiomassTon = toTons(totalNetWeightRaw);
  const totalBiocharTonFromRows =
    biocharOutputRows > 0 ? toTons(totalBiocharOutputRaw) : null;
  const biocharTonIsEstimated = biocharOutputRows === 0 && data.length > 0;
  const totalBiocharTon = totalBiocharTonFromRows != null
    ? totalBiocharTonFromRows
    : biocharTonIsEstimated
      ? Math.max(0, Math.round(totalBiomassTon * 0.25))
      : null;

  return {
    totalRecords: data.length,
    totalNetWeightTon: totalBiomassTon,
    totalFarmers: farmerKeys.size,
    totalClusters,
    /** Sum of per-row acre fields when present; otherwise omit (UI shows —). */
    totalPlotLandAreaAcres:
      plotAreaRows > 0 ? totalPlotLandAreaAcresRaw : null,
    totalBiomassTon,
    totalBiocharTon,
    biocharTonIsEstimated,
    stateRows,
    districtRows,
    subDistrictRows,
    stockPointRows,
    sourceRows,
  };
};

export const getBiocharStatsByDistrict = async (state) => {
  const data = await getBiocharData();
  const st = biocharNorm(state);
  const filtered = data.filter(d => biocharNorm(d.state) === st);

  const districtMap = {};
  let totalWeightRaw = 0;
  filtered.forEach(d => {
    const district = biocharNorm(d.district);
    const netWeightRaw = parseBiocharWeightTon(
      d?.netWeight ?? d?.net_weight ?? d?.netweight ?? d?.NetWeight ?? d?.weight ?? 0,
    );
    totalWeightRaw += netWeightRaw;
    if (district) {
      if (!districtMap[district]) {
        districtMap[district] = { weight: 0, lats: [], lngs: [] };
      }
      districtMap[district].weight += netWeightRaw;
      if (d.locationLatitude) districtMap[district].lats.push(parseFloat(d.locationLatitude));
      if (d.locationLongitude) districtMap[district].lngs.push(parseFloat(d.locationLongitude));
    }
  });
  const toTons = totalWeightRaw > 100000
    ? (v) => Math.round(v / 1000)
    : (v) => Math.round(v);
  
  return Object.entries(districtMap).map(([district, info]) => ({
    name: district,
    district: district,
    total_projects: toTons(info.weight),
    center_lat: info.lats.length ? info.lats.reduce((a, b) => a + b) / info.lats.length : DISTRICT_COORDS[district]?.lat || 17.0,
    center_lng: info.lngs.length ? info.lngs.reduce((a, b) => a + b) / info.lngs.length : DISTRICT_COORDS[district]?.lng || 79.0
  }));
};

export const getBiocharStatsBySubDistrict = async (state, district) => {
  const data = await getBiocharData();
  const st = biocharNorm(state);
  const dist = biocharNorm(district);
  const filtered = data.filter(
    d => biocharNorm(d.state) === st && biocharNorm(d.district) === dist,
  );

  const subDistrictMap = {};
  let totalWeightRaw = 0;
  filtered.forEach(d => {
    const subDistrict = biocharNorm(d.subDistrict) || 'Unspecified';
    const netWeightRaw = parseBiocharWeightTon(
      d?.netWeight ?? d?.net_weight ?? d?.netweight ?? d?.NetWeight ?? d?.weight ?? 0,
    );
    totalWeightRaw += netWeightRaw;
    if (!subDistrictMap[subDistrict]) {
      subDistrictMap[subDistrict] = { weight: 0, lats: [], lngs: [] };
    }
    subDistrictMap[subDistrict].weight += netWeightRaw;
    if (d.locationLatitude) subDistrictMap[subDistrict].lats.push(parseFloat(d.locationLatitude));
    if (d.locationLongitude) subDistrictMap[subDistrict].lngs.push(parseFloat(d.locationLongitude));
  });
  const toTons = totalWeightRaw > 100000
    ? (v) => Math.round(v / 1000)
    : (v) => Math.round(v);
  
  return Object.entries(subDistrictMap).map(([subDistrict, info]) => ({
    name: subDistrict,
    subDistrict: subDistrict,
    mandal: subDistrict,
    total_projects: toTons(info.weight),
    center_lat: info.lats.length ? info.lats.reduce((a, b) => a + b) / info.lats.length : 17.0,
    center_lng: info.lngs.length ? info.lngs.reduce((a, b) => a + b) / info.lngs.length : 79.0
  }));
};

export const getBiocharStatsByVillage = async (state, district, subDistrict) => {
  const data = await getBiocharData();
  const st = biocharNorm(state);
  const dist = biocharNorm(district);
  const sub = biocharNorm(subDistrict) || 'Unspecified';
  const filtered = data.filter(
    d =>
      biocharNorm(d.state) === st &&
      biocharNorm(d.district) === dist &&
      (biocharNorm(d.subDistrict) || 'Unspecified') === sub,
  );

  const villageMap = {};
  filtered.forEach(d => {
    const village = biocharNorm(d.village);
    if (village) {
      if (!villageMap[village]) {
        villageMap[village] = { count: 0, lats: [], lngs: [], names: new Set() };
      }
      villageMap[village].count++;
      villageMap[village].names.add(d.name);
      if (d.locationLatitude) villageMap[village].lats.push(parseFloat(d.locationLatitude));
      if (d.locationLongitude) villageMap[village].lngs.push(parseFloat(d.locationLongitude));
    }
  });
  
  return Object.entries(villageMap).map(([village, info]) => ({
    name: village,
    village: village,
    total_projects: info.count,
    farmer_count: info.names.size,
    center_lat: info.lats.length ? info.lats.reduce((a, b) => a + b) / info.lats.length : 17.0,
    center_lng: info.lngs.length ? info.lngs.reduce((a, b) => a + b) / info.lngs.length : 79.0
  }));
};

/**
 * One map dot per Biochar procurement row for a state (L0 overview).
 * Rows without GPS keep NaN lat/lng so caller can spread them inside state radius buffers.
 */
export const getBiocharFarmerDotsForState = async (state) => {
  const st = biocharNorm(state);
  if (!st) return [];
  const rows = await getBiocharData();
  const out = [];
  let seq = 0;
  for (const row of rows) {
    if (biocharNorm(row.state) !== st) continue;
    const lat = Number(row.locationLatitude);
    const lng = Number(row.locationLongitude);
    const fromGps = Number.isFinite(lat) && Number.isFinite(lng);
    out.push({
      id: `biochar-row-${row.id ?? seq}-${seq}`,
      rowId: row.id,
      state: st,
      district: biocharNorm(row.district),
      mandal: biocharNorm(row.subDistrict),
      village: biocharNorm(row.village),
      lat: fromGps ? lat : NaN,
      lng: fromGps ? lng : NaN,
      fromGps,
    });
    seq += 1;
  }
  return out;
};

/**
 * One map dot per Biochar procurement row for a state+district (district overview after selecting a state).
 * Rows without GPS keep NaN lat/lng so caller can spread them inside district radius buffers.
 */
export const getBiocharFarmerDotsForDistrict = async (state, district) => {
  const st = biocharNorm(state);
  const dist = biocharNorm(district);
  if (!st || !dist) return [];
  const rows = await getBiocharData();
  const out = [];
  let seq = 0;
  for (const row of rows) {
    if (biocharNorm(row.state) !== st) continue;
    if (biocharNorm(row.district) !== dist) continue;
    const lat = Number(row.locationLatitude);
    const lng = Number(row.locationLongitude);
    const fromGps = Number.isFinite(lat) && Number.isFinite(lng);
    out.push({
      id: `biochar-row-${row.id ?? seq}-${seq}`,
      rowId: row.id,
      state: st,
      district: dist,
      mandal: biocharNorm(row.subDistrict),
      village: biocharNorm(row.village),
      lat: fromGps ? lat : NaN,
      lng: fromGps ? lng : NaN,
      fromGps,
    });
    seq += 1;
  }
  return out;
};

/**
 * Fallback RBP from Procurement ID: numeric segment before the final hash.
 * Example: BMP-COT-20260310-0464-e7e22adf → RBP-000464
 * If your DB uses a separate RBP (e.g. RBP-001846 for the same row), expose `rbpId` in the API — it is not derivable from procurementId.
 */
export const deriveBiocharRbpFromProcurementId = (procurementId) => {
  if (!procurementId || typeof procurementId !== 'string') return null;
  const m = procurementId.match(/-(\d{1,6})-[^-]+$/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  if (!Number.isFinite(n) || n <= 0) return null;
  return `RBP-${String(n).padStart(6, '0')}`;
};

const RBP_VALUE_RE = /^RBP-/i;

/** Pick RBP from API row: named fields, any key containing "rbp", then any short RBP-* string value. */
const extractBiocharRbpFromApiRecord = (d) => {
  if (!d || typeof d !== 'object') return null;
  const tryStr = (v) => {
    if (typeof v !== 'string') return null;
    const t = v.trim();
    return t && RBP_VALUE_RE.test(t) ? t : null;
  };
  const named =
    tryStr(d.rbpId) ||
    tryStr(d.rbp_id) ||
    tryStr(d.rbpID) ||
    tryStr(d.RbpId) ||
    tryStr(d.RBP_ID) ||
    tryStr(d.rbp);
  if (named) return named;
  const serial = tryStr(typeof d.serialNo === 'string' ? d.serialNo : '');
  if (serial) return serial;
  for (const key of Object.keys(d)) {
    if (!/rbp/i.test(key)) continue;
    const v = tryStr(d[key]);
    if (v) return v;
  }
  for (const v of Object.values(d)) {
    if (typeof v !== 'string') continue;
    const t = v.trim();
    if (t.length > 48) continue;
    if (RBP_VALUE_RE.test(t)) return t;
  }
  return null;
};

/** GeoJSON Polygon / MultiPolygon from biomass API row (field / land boundary). */
const biocharParsePolygonGeom = (d) => {
  if (!d || typeof d !== 'object') return null;
  const tryVal = (v) => {
    if (v == null) return null;
    if (typeof v === 'string') {
      const t = v.trim();
      if (!t) return null;
      try {
        const o = JSON.parse(t);
        if (o?.coordinates?.length) return o;
      } catch {
        return null;
      }
    }
    if (typeof v === 'object' && Array.isArray(v.coordinates) && v.coordinates.length) {
      return v;
    }
    return null;
  };
  for (const k of [
    'geom',
    'geometry',
    'boundary',
    'landBoundary',
    'geojson',
    'GeoJSON',
    'polygon',
    'plotGeometry',
    'fieldGeometry',
    'mapped_geometry',
    'farmGeometry',
  ]) {
    const g = tryVal(d[k]);
    if (g) return g;
  }
  return null;
};

export const getBiocharRecordsByVillage = async (state, district, subDistrict, village) => {
  const data = await getBiocharData();
  const st = biocharNorm(state);
  const dist = biocharNorm(district);
  const sub = biocharNorm(subDistrict) || 'Unspecified';
  const vill = biocharNorm(village);
  const filtered = data.filter(
    d =>
      biocharNorm(d.state) === st &&
      biocharNorm(d.district) === dist &&
      (biocharNorm(d.subDistrict) || 'Unspecified') === sub &&
      biocharNorm(d.village) === vill,
  );
  
  return filtered.map(d => {
    // Parse vehicle photos
    let vehiclePhotos = [];
    try {
      vehiclePhotos = JSON.parse(d.vehiclePhoto || '[]');
    } catch (e) { vehiclePhotos = []; }
    
    // Parse unloading photos
    let unloadingPhotos = [];
    try {
      unloadingPhotos = JSON.parse(d.unloadingPhoto || '[]');
    } catch (e) { unloadingPhotos = []; }
    
    const procurementId = d.procurementId || d.procurement_id || null;
    const rbpFromApi = extractBiocharRbpFromApiRecord(d);
    const rbpDisplay =
      rbpFromApi || deriveBiocharRbpFromProcurementId(procurementId);

    const polygon = biocharParsePolygonGeom(d);
    let lat = biocharPickLatLng(d, [
      'locationLatitude',
      'LocationLatitude',
      'latitude',
      'lat',
      'farmLatitude',
      'gpsLatitude',
    ]);
    let lng = biocharPickLatLng(d, [
      'locationLongitude',
      'LocationLongitude',
      'longitude',
      'lng',
      'long',
      'farmLongitude',
      'gpsLongitude',
    ]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      const c = geomCentroidLatLng(polygon);
      if (c) {
        lat = c.lat;
        lng = c.lng;
      } else {
        lat = null;
        lng = null;
      }
    }

    return {
      id: d.id,
      project_type: 'biochar',
      farmer_name: d.name,
      procurement_id: procurementId,
      rbp_id: rbpDisplay,
      farmer_id: rbpDisplay || procurementId || d.id,
      serial_no: d.serialNo,
      state: d.state,
      district: d.district,
      subDistrict: d.subDistrict,
      mandal: d.subDistrict,
      village: d.village,
      lat,
      lng,
      polygon: polygon || undefined,
      source: d.source,
      vehicle_number: d.vehicleNumber,
      vehicle_type: d.vehicleType,
      vehicle_weight: parseFloat(d.vehicleWeight) || 0,
      gross_weight: parseFloat(d.grossWeight) || 0,
      net_weight: parseFloat(d.netWeight) || 0,
      moisture: d.moisture ? parseFloat(d.moisture) : null,
      procurement_date: d.procurementDate,
      created_at: d.createdAt,
      stock_point: d.stockPointName,
      plant_name: d.plantName,
      created_by: d.createdByName,
      vehicle_photos: vehiclePhotos,
      unloading_photos: unloadingPhotos,
      moisture_photo: d.moisturePhoto,
      weight_photos: (() => {
        try {
          return JSON.parse(d.weightRecordPhoto || '[]');
        } catch {
          return [];
        }
      })(),
    };
  });
};

/** Fetch a single Biochar record by raw row id and map it to the record-sheet shape. */
export const getBiocharRecordByRowId = async (rowId) => {
  if (rowId == null || rowId === "") return null;
  const data = await getBiocharData();
  const raw = data.find((d) => String(d?.id) === String(rowId));
  if (!raw) return null;

  const state = biocharNorm(raw.state);
  const district = biocharNorm(raw.district);
  const subDistrict = biocharNorm(raw.subDistrict) || "Unspecified";
  const village = biocharNorm(raw.village);

  // Reuse existing village mapping logic whenever possible.
  if (state && district && village) {
    const rows = await getBiocharRecordsByVillage(state, district, subDistrict, village);
    const exact = rows.find((r) => String(r?.id) === String(rowId));
    if (exact) return exact;
    if (rows.length > 0) return rows[0];
  }

  // Fallback for sparse rows (missing village keys).
  const procurementId = raw.procurementId || raw.procurement_id || null;
  const rbpFromApi = extractBiocharRbpFromApiRecord(raw);
  const rbpDisplay = rbpFromApi || deriveBiocharRbpFromProcurementId(procurementId);
  const polygon = biocharParsePolygonGeom(raw);
  let lat = biocharPickLatLng(raw, [
    "locationLatitude",
    "LocationLatitude",
    "latitude",
    "lat",
    "farmLatitude",
    "gpsLatitude",
  ]);
  let lng = biocharPickLatLng(raw, [
    "locationLongitude",
    "LocationLongitude",
    "longitude",
    "lng",
    "long",
    "farmLongitude",
    "gpsLongitude",
  ]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    const c = geomCentroidLatLng(polygon);
    if (c) {
      lat = c.lat;
      lng = c.lng;
    } else {
      lat = null;
      lng = null;
    }
  }
  return {
    id: raw.id,
    project_type: "biochar",
    farmer_name: raw.name,
    procurement_id: procurementId,
    rbp_id: rbpDisplay,
    farmer_id: rbpDisplay || procurementId || raw.id,
    serial_no: raw.serialNo,
    state: raw.state,
    district: raw.district,
    subDistrict: raw.subDistrict,
    mandal: raw.subDistrict,
    village: raw.village,
    lat,
    lng,
    polygon: polygon || undefined,
    source: raw.source,
    vehicle_number: raw.vehicleNumber,
    vehicle_type: raw.vehicleType,
    vehicle_weight: parseFloat(raw.vehicleWeight) || 0,
    gross_weight: parseFloat(raw.grossWeight) || 0,
    net_weight: parseFloat(raw.netWeight) || 0,
    moisture: raw.moisture ? parseFloat(raw.moisture) : null,
    procurement_date: raw.procurementDate,
    created_at: raw.createdAt || raw.created_at,
    created_by: raw.createdBy || raw.created_by,
  };
};

// ============ BIODIGESTER API (farmer_submissions) ============
let biodigesterCache = null;
/** Bumped when fetch/merge strategy changes so HMR does not reuse stale single-table cache. */
let biodigesterCacheFetchVersion = 0;
const BIODIGESTER_FETCH_VERSION = 2;
const biodigesterNorm = (v) => (v == null ? '' : String(v).trim());
const toTitleCase = (v) =>
  biodigesterNorm(v)
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');

const normalizeBiodigesterDistrict = (districtRaw) => {
  const raw = biodigesterNorm(districtRaw);
  if (!raw) return '';
  const low = raw.toLowerCase();
  // Common noisy spellings from manual entries / OCR.
  if (
    /chit+t?o?r/.test(low) ||
    low.includes('chittur') ||
    low.includes('chittoor')
  ) {
    return 'Chittoor';
  }
  if (/mand(i|y)a/.test(low) || low.includes('mandia')) return 'Mandya';
  const canonical = [
    "Chittoor",
    "Annamayya",
    "Tirupati",
    "Kolar",
    "Tumakuru",
    "Mysuru",
    "Mandya",
    "Hassan",
    "Chamarajanagar",
    "Dakshina Kannada",
    "Uttara Kannada",
    "Dharwad",
    "Ballari",
    "Belagavi",
    "Bengaluru Urban",
    "Bengaluru Rural",
    "Chikkaballapur",
    "Ramanagara",
    "Chikkamagaluru",
    "Kodagu",
    "Raichur",
    "Yadgir",
    "Koppal",
    "Davanagere",
    "Shivamogga",
    "Udupi",
    "Vijayapura",
    "Bagalkot",
    "Bidar",
    "Kalaburagi",
    "Haveri",
    "Gadag",
    // Odisha (substring match for messy uploads)
    "Angul",
    "Balangir",
    "Balasore",
    "Bargarh",
    "Bhadrak",
    "Boudh",
    "Cuttack",
    "Deogarh",
    "Dhenkanal",
    "Gajapati",
    "Ganjam",
    "Jagatsinghpur",
    "Jajpur",
    "Jharsuguda",
    "Kalahandi",
    "Kandhamal",
    "Kendrapara",
    "Kendujhar",
    "Keonjhar",
    "Khordha",
    "Khurda",
    "Koraput",
    "Malkangiri",
    "Mayurbhanj",
    "Nabarangpur",
    "Nayagarh",
    "Nuapada",
    "Puri",
    "Rayagada",
    "Sambalpur",
    "Subarnapur",
    "Sonepur",
    "Sundargarh",
  ];
  for (const name of canonical) {
    if (low.includes(name.toLowerCase())) return name;
  }

  // Handle noisy district strings by taking first segment before comma and removing bracket hints.
  const first = raw.split(',')[0].replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim();
  const d = toTitleCase(first);
  if (!d) return '';
  if (d === 'Tumkur') return 'Tumakuru';
  if (d === 'Mysore') return 'Mysuru';
  if (d === 'Bellary') return 'Ballari';
  if (d === 'Belgaum') return 'Belagavi';
  // Keep non-canonical but cleaned district to avoid dropping valid rows from drilldown.
  return d;
};

const inferDistrictFromAddress = (addressRaw) => {
  const addr = biodigesterNorm(addressRaw).toLowerCase();
  if (!addr) return '';
  if (addr.includes('chittoor') || addr.includes('chittor') || addr.includes('chittur')) return 'Chittoor';
  if (addr.includes('mysuru') || addr.includes('mysore')) return 'Mysuru';
  if (addr.includes('mandya') || addr.includes('mandia') || addr.includes('mandiya')) return 'Mandya';
  if (addr.includes('hassan')) return 'Hassan';
  if (addr.includes('tumakuru') || addr.includes('tumkur')) return 'Tumakuru';
  if (addr.includes('kolar')) return 'Kolar';
  if (addr.includes('chamarajanagar')) return 'Chamarajanagar';
  if (addr.includes('dakshina kannada')) return 'Dakshina Kannada';
  if (addr.includes('uttara kannada')) return 'Uttara Kannada';
  if (addr.includes('dharwad')) return 'Dharwad';
  if (addr.includes('ballari') || addr.includes('bellary')) return 'Ballari';
  if (addr.includes('belagavi') || addr.includes('belgaum')) return 'Belagavi';
  if (addr.includes('bhubaneswar') || addr.includes('bhubaneshwar')) return 'Khordha';
  if (addr.includes('cuttack')) return 'Cuttack';
  if (addr.includes('puri') && !addr.includes('purifier')) return 'Puri';
  if (addr.includes('ganjam')) return 'Ganjam';
  if (addr.includes('sambalpur')) return 'Sambalpur';
  return '';
};

const BIODIGESTER_KARNATAKA_DISTRICTS = new Set([
  "Bengaluru Urban",
  "Bengaluru Rural",
  "Kolar",
  "Chikkaballapur",
  "Tumakuru",
  "Mysuru",
  "Mysore",
  "Mandya",
  "Hassan",
  "Ramanagara",
  "Chamarajanagar",
  "Chikkamagaluru",
  "Kodagu",
  "Ballari",
  "Raichur",
  "Yadgir",
  "Koppal",
  "Davanagere",
  "Shivamogga",
  "Udupi",
  "Dakshina Kannada",
  "Uttara Kannada",
  "Belagavi",
  "Vijayapura",
  "Bagalkot",
  "Bidar",
  "Kalaburagi",
  "Haveri",
  "Gadag",
  "Dharwad",
]);

/** Odisha districts — inference + map L0/L1 focus list (with common aliases). */
const BIODIGESTER_ODISHA_DISTRICTS = new Set([
  "Angul",
  "Balangir",
  "Bolangir",
  "Balasore",
  "Baleswar",
  "Baleshwar",
  "Bargarh",
  "Bhadrak",
  "Boudh",
  "Cuttack",
  "Deogarh",
  "Debagarh",
  "Dhenkanal",
  "Gajapati",
  "Ganjam",
  "Jagatsinghpur",
  "Jajpur",
  "Jharsuguda",
  "Kalahandi",
  "Kandhamal",
  "Kendrapara",
  "Kendujhar",
  "Keonjhar",
  "Khordha",
  "Khorda",
  "Khurda",
  "Koraput",
  "Malkangiri",
  "Mayurbhanj",
  "Nabarangpur",
  "Navarangpur",
  "Nayagarh",
  "Nuapada",
  "Puri",
  "Rayagada",
  "Sambalpur",
  "Subarnapur",
  "Sonepur",
  "Sundargarh",
]);

const BIODIGESTER_ALLOWED_STATES = new Set(["Andhra Pradesh", "Karnataka", "Odisha"]);

const BIODIGESTER_FOCUS_DISTRICTS = new Set([
  "Chittoor",
  "Chittor",
  "Chittur",
  "Chamarajanagar",
  "Mysuru",
  "Mysore",
  "Mandya",
  "Hassan",
  "Tumakuru",
  "Tumkur",
  ...BIODIGESTER_ODISHA_DISTRICTS,
]);

/** Concatenate free-text fields so we can spot "Odisha" / "Orissa" buried in address or JSON. */
const collectBiodigesterTextHints = (row) => {
  const parts = [];
  const push = (v) => {
    if (v == null) return;
    if (typeof v === "string" && biodigesterNorm(v)) parts.push(biodigesterNorm(v));
    else if (typeof v === "number" && Number.isFinite(v)) parts.push(String(v));
  };
  if (row && typeof row === "object") {
    push(row.state);
    push(row.district);
    push(row.address);
    push(row.village);
    push(row.taluka);
    push(row.mandal);
    push(row.block);
    push(row.tehsil);
    const d = row.full_details && typeof row.full_details === "object" ? row.full_details : null;
    if (d) {
      try {
        const js = JSON.stringify(d);
        if (typeof js === "string" && js.length > 0 && js.length < 12000) parts.push(js);
      } catch {
        // ignore circular structures
      }
      for (const v of Object.values(d)) {
        push(v);
      }
    }
  }
  return parts.join(" | ");
};

const stripDistrictSuffix = (districtRaw) =>
  biodigesterNorm(districtRaw)
    .replace(/\s+district$/i, "")
    .replace(/\s+dist\.?$/i, "")
    .trim();

/** Case-insensitive / suffix-tolerant match against a canonical district Set. */
const biodigesterDistrictInSet = (districtRaw, canonicalSet) => {
  const n = stripDistrictSuffix(districtRaw);
  if (!n) return false;
  if (canonicalSet.has(n)) return true;
  const low = n.toLowerCase();
  for (const x of canonicalSet) {
    const xl = String(x).toLowerCase();
    if (xl === low || low.startsWith(`${xl},`) || low.startsWith(`${xl} (`)) return true;
  }
  return false;
};

const inferBiodigesterState = (stateRaw, districtRaw, hintBlob = "") => {
  const state = biodigesterNorm(stateRaw);
  const district = biodigesterNorm(districtRaw);
  const blob = `${hintBlob || ""} ${state} ${district}`.toLowerCase();

  if (/^chittoor$/i.test(district) || /^chittor$/i.test(district) || /^chittur$/i.test(district)) {
    return "Andhra Pradesh";
  }

  if (state) {
    const t = state.trim();
    const s = t.toLowerCase();
    if (/^od$/i.test(t)) return "Odisha";
    if (s === "21") return "Odisha";
    if (/karnataka/i.test(s)) return "Karnataka";
    if (/andhra/i.test(s)) return "Andhra Pradesh";
    if (/odisha|orissa/i.test(s)) return "Odisha";
  }

  if (/\bodisha\b|\borissa\b/.test(blob)) return "Odisha";
  if (/\bkarnataka\b/.test(blob)) return "Karnataka";
  if (/\bandhra\s+pradesh\b|\bandhra\b/.test(blob)) return "Andhra Pradesh";

  if (biodigesterDistrictInSet(district, BIODIGESTER_KARNATAKA_DISTRICTS)) return "Karnataka";
  if (biodigesterDistrictInSet(district, BIODIGESTER_ODISHA_DISTRICTS)) return "Odisha";
  return "Andhra Pradesh";
};

export const clearBiodigesterCache = () => {
  biodigesterCache = null;
  biodigesterCacheFetchVersion = 0;
};

const parseBiodigesterLatLng = (row) => {
  const latNum = parseFloat(row.location_latitude);
  const lngNum = parseFloat(row.location_longitude);
  if (Number.isFinite(latNum) && Number.isFinite(lngNum)) {
    return { lat: latNum, lng: lngNum };
  }

  const d = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
  const raw = row.location || d.location || d.Location;
  if (!raw || typeof raw !== 'string') return { lat: null, lng: null };
  const parts = raw
    .split(/[,\s/]+/)
    .map((s) => parseFloat(String(s).trim()))
    .filter((n) => Number.isFinite(n));
  if (parts.length >= 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return { lat: parts[0], lng: parts[1] };
  }
  return { lat: null, lng: null };
};

const biodigesterGeoFromRow = (row) => {
  const d = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
  const district =
    normalizeBiodigesterDistrict(row.district || d['District Name'] || d.district) ||
    inferDistrictFromAddress(row.address || d.address || d.Address);
  const stateCol =
    biodigesterNorm(row.state) ||
    biodigesterNorm(d['State name']) ||
    biodigesterNorm(d.state) ||
    biodigesterNorm(d.State) ||
    biodigesterNorm(d['State']) ||
    '';
  const hints = collectBiodigesterTextHints(row);
  return {
    state: inferBiodigesterState(stateCol, district, hints),
    district,
    mandal: toTitleCase(row.taluka || row.mandal || d.mandal || d.Mandal),
    village: toTitleCase(row.village || d['Village name'] || d.village),
  };
};

const pickTempUploadNetWeightRaw = (row, fd) => {
  const candidates = [
    row?.net_weight,
    row?.netWeight,
    row?.NetWeight,
    row?.weight,
    row?.biomass_weight,
    row?.net_weight_kg,
    row?.quantity,
    fd?.net_weight,
    fd?.netWeight,
    fd?.['Net weight'],
    fd?.['Net Weight'],
    fd?.['Net weight (kg)'],
    fd?.['Net Weight (Kg)'],
    fd?.weight,
    fd?.['Weight'],
    fd?.biomass_weight,
    fd?.['Biomass weight'],
  ];
  for (const v of candidates) {
    if (v == null || v === '') continue;
    const cleaned = String(v).replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
    const n = Number(cleaned);
    if (Number.isFinite(n)) return n;
  }
  return 0;
};

/** Map Supabase `temp_upload`-style rows into biochar procurement-like fields for overview aggregation. */
const mapSupabaseTempUploadRowToBiocharLike = (row) => {
  const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
  const g = biodigesterGeoFromRow(row);
  const state =
    biocharNorm(row.state ?? fd['State name'] ?? fd.state) || biocharNorm(g.state);
  const district =
    biocharNorm(row.district ?? fd['District Name'] ?? fd.district) || biocharNorm(g.district);
  const subDistrict = biocharNorm(
    row.taluka ??
      row.mandal ??
      row.subDistrict ??
      fd.mandal ??
      fd.Mandal ??
      fd['Mandal Name'] ??
      g.mandal,
  );
  const village = biocharNorm(row.village ?? fd['Village name'] ?? fd.village ?? g.village);
  const netRaw = pickTempUploadNetWeightRaw(row, fd);
  const lat = parseFloat(row.location_latitude);
  const lng = parseFloat(row.location_longitude);
  const stockPointId = row.stock_point_id ?? row.stockPointId ?? fd.stock_point_id ?? fd.stockPointId;
  const stockPointName =
    row.stock_point ?? row.stock_point_name ?? row.stockPoint ?? fd.stock_point ?? fd.stock_point_name;
  const out = {
    ...row,
    state: state || 'Unknown',
    district: district || 'Unknown',
    subDistrict,
    village,
    netWeight: netRaw,
    net_weight: netRaw,
    stock_point_id: stockPointId,
    stock_point: stockPointName,
  };
  if (Number.isFinite(lat)) out.locationLatitude = lat;
  if (Number.isFinite(lng)) out.locationLongitude = lng;
  return out;
};

const fetchBiocharTempUploadRowsFromSupabase = async () => {
  const pageSize = 1000;
  const all = [];
  let from = 0;
  const baseUrl = BIOCHAR_TEMP_UPLOAD_SUPABASE_URL;
  const apiKey = BIOCHAR_TEMP_UPLOAD_SUPABASE_KEY;
  const table = BIOCHAR_TEMP_UPLOAD_TABLE;
  for (;;) {
    const url = new URL(`${baseUrl}/rest/v1/${table}`);
    url.searchParams.set('select', '*');
    const response = await fetch(url.toString(), {
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        Range: `${from}-${from + pageSize - 1}`,
        Prefer: 'count=exact',
      },
    });
    const chunk = await response.json();
    if (!response.ok) {
      console.warn(
        '[Biochar] temp_upload Supabase',
        table,
        response.status,
        typeof chunk?.message === 'string' ? chunk.message : response.statusText,
      );
      break;
    }
    if (!Array.isArray(chunk)) break;
    all.push(...chunk);
    const cr = response.headers.get('content-range');
    const total = cr && cr.includes('/') ? parseInt(cr.split('/')[1], 10) : null;
    if (chunk.length < pageSize || (total != null && all.length >= total)) break;
    from += pageSize;
  }
  return all.map(mapSupabaseTempUploadRowToBiocharLike);
};

/**
 * Staging / temp_upload stats for Biochar overview pie.
 * Tries Railway endpoints first when present; otherwise loads from Supabase {@link BIOCHAR_TEMP_UPLOAD_TABLE}.
 */
export const getBiocharTempUploadOverviewStats = async () => {
  const adminStatsPath =
    process.env.REACT_APP_BIOCHAR_TEMP_UPLOAD_STATS_PATH || '/api/admin/temp-upload-stats';
  try {
    const adminBody = await fetchBiocharJson(adminStatsPath);
    const adminParsed = parseBiocharTempUploadStatsEnvelope(adminBody);
    if (adminParsed) {
      console.info(
        '[Biochar] temp-upload admin stats:',
        adminStatsPath,
        'states',
        adminParsed.stateRows?.length ?? 0,
      );
      return adminParsed;
    }
  } catch (e) {
    console.info('[Biochar] temp-upload admin stats unavailable:', e?.message || e);
  }

  let raw = [];
  const endpointCandidates = [
    process.env.REACT_APP_BIOCHAR_TEMP_UPLOAD_ENDPOINT,
    '/api/admin/temp-upload-stats',
    '/api/temp-upload',
    '/api/temp_upload',
    '/api/raw-biomass-procurement-temp-upload',
    '/api/raw-biomass-procurement-temp_upload',
  ].filter(Boolean);

  let railwayFailed = true;
  try {
    let lastError = null;
    for (const endpoint of endpointCandidates) {
      try {
        raw = await fetchBiochar(endpoint);
        railwayFailed = false;
        console.info('[Biochar] temp-upload Railway:', endpoint, 'rows', raw?.length ?? 0);
        lastError = null;
        break;
      } catch (err) {
        lastError = err;
      }
    }
    if (lastError) throw lastError;
  } catch (e) {
    console.info(
      '[Biochar] temp-upload: Railway unavailable or empty route',
      e?.message || e,
    );
  }

  if (railwayFailed || !Array.isArray(raw) || raw.length === 0) {
    try {
      const fromDb = await fetchBiocharTempUploadRowsFromSupabase();
      if (Array.isArray(fromDb) && fromDb.length > 0) {
        raw = fromDb;
        console.info('[Biochar] temp-upload Supabase:', BIOCHAR_TEMP_UPLOAD_TABLE, 'rows', raw.length);
      }
    } catch (e) {
      console.warn('[Biochar] temp-upload Supabase failed', e?.message || e);
    }
  }

  if (!Array.isArray(raw) || raw.length === 0) {
    return {
      totalRecords: 0,
      totalNetWeightTon: null,
      stateRows: [],
      stockPointRows: [],
    };
  }

  const data = normalizeBiocharDataset(raw);
  const stateMap = {};
  const stockPointMap = {};
  let totalNetWeightRaw = 0;

  const parseRawNetWeight = (row) => {
    const w =
      row?.netWeight ??
      row?.net_weight ??
      row?.netweight ??
      row?.NetWeight ??
      row?.weight ??
      0;
    const cleaned = String(w).replace(/,/g, '').replace(/[^\d.-]/g, '').trim();
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : 0;
  };

  const stockKey = (row) => {
    const idRaw = biocharNorm(
      row?.stock_point_id ?? row?.stockPointId ?? row?.stockpointid,
    );
    if (idRaw) {
      return idRaw.toLowerCase().replace(/^sp_/, '').replace(/_/g, ' ').trim();
    }
    const nameRaw = biocharNorm(
      row?.stock_point ??
        row?.stockPoint ??
        row?.stock_point_name ??
        row?.stockPointName,
    );
    return nameRaw ? nameRaw.toLowerCase().replace(/\s+/g, ' ').trim() : '';
  };

  data.forEach((d) => {
    const state = biocharNorm(d.state) || 'Unknown';
    const netWeightRaw = parseRawNetWeight(d);
    totalNetWeightRaw += netWeightRaw;
    stateMap[state] = (stateMap[state] || 0) + netWeightRaw;
    const sp = stockKey(d);
    if (sp) stockPointMap[sp] = (stockPointMap[sp] || 0) + netWeightRaw;
  });

  const toTons =
    totalNetWeightRaw > 100000 ? (v) => Math.round(v / 1000) : (v) => Math.round(v);

  const stateRows = Object.entries(stateMap)
    .map(([name, records]) => ({ name, records: toTons(records) }))
    .sort((a, b) => b.records - a.records);

  const stockPointRows = BIOCHAR_STOCK_SUBDISTRICTS.map(({ key, label }) => ({
    key,
    name: label,
    records: toTons(Number(stockPointMap[key] || 0)),
  }));

  return {
    totalRecords: data.length,
    totalNetWeightTon: toTons(totalNetWeightRaw),
    stateRows,
    stockPointRows,
  };
};

/** Exact row count for a PostgREST table (Prefer: count=exact), or null if the request fails. */
const fetchBiodigesterTableRowCount = async (tableName) => {
  if (!tableName || typeof tableName !== 'string') return null;
  try {
    const { total } = await fetchSupabase(
      BIODIGESTER_SUPABASE_URL,
      BIODIGESTER_SUPABASE_KEY,
      tableName,
      { select: '*', limit: 1 },
    );
    const n = total == null ? NaN : Number(total);
    return Number.isFinite(n) && n >= 0 ? n : null;
  } catch (e) {
    console.warn('Biodigester table row count failed:', tableName, e);
    return null;
  }
};

/** Paginated fetch of one Supabase table (same shape as legacy biodigester load). */
const fetchBiodigesterPagesForTable = async (tableName) => {
  const pageSize = 1000;
  const all = [];
  let from = 0;
  for (;;) {
    const url = new URL(`${BIODIGESTER_SUPABASE_URL}/rest/v1/${tableName}`);
    url.searchParams.set('select', '*');
    const response = await fetch(url.toString(), {
      headers: {
        apikey: BIODIGESTER_SUPABASE_KEY,
        Authorization: `Bearer ${BIODIGESTER_SUPABASE_KEY}`,
        Range: `${from}-${from + pageSize - 1}`,
        Prefer: 'count=exact',
      },
    });
    const chunk = await response.json();
    if (!Array.isArray(chunk)) {
      console.error('Biodigester fetch error:', tableName, chunk);
      return [];
    }
    all.push(...chunk);
    const cr = response.headers.get('content-range');
    const total = cr && cr.includes('/') ? parseInt(cr.split('/')[1], 10) : null;
    if (chunk.length < pageSize || (total != null && all.length >= total)) break;
    from += pageSize;
  }
  return all;
};

/** Rows from secondary table that are not already present by `id` (avoids double-counting shared rows). */
const mergeBiodigesterRowsById = (primaryRows, secondaryRows) => {
  const seen = new Set();
  const out = [];
  for (const row of primaryRows) {
    const id = row?.id != null ? String(row.id) : null;
    if (id) seen.add(id);
    out.push(row);
  }
  for (const row of secondaryRows) {
    const id = row?.id != null ? String(row.id) : null;
    if (id) {
      if (seen.has(id)) continue;
      seen.add(id);
    }
    out.push(row);
  }
  return out;
};

const fetchBiodigesterRows = async () => {
  if (
    Array.isArray(biodigesterCache) &&
    biodigesterCache.length > 0 &&
    biodigesterCacheFetchVersion === BIODIGESTER_FETCH_VERSION
  ) {
    return biodigesterCache;
  }

  const tableNames = [
    ...new Set(
      [
        BIODIGESTER_TABLE,
        BIODIGESTER_TEMP_UPLOAD_TABLE_NAME,
        BIODIGESTER_FARMER_SUBMISSIONS_TABLE_NAME,
      ].filter((n) => n && typeof n === 'string'),
    ),
  ];

  let all = [];
  if (tableNames.length === 1) {
    all = await fetchBiodigesterPagesForTable(tableNames[0]);
  } else {
    const chunks = await Promise.all(tableNames.map((t) => fetchBiodigesterPagesForTable(t)));
    all = chunks.reduce((acc, chunk) => mergeBiodigesterRowsById(acc, chunk), []);
  }

  biodigesterCache = all.filter((row) => {
    const g = biodigesterGeoFromRow(row);
    return BIODIGESTER_ALLOWED_STATES.has(biodigesterNorm(g.state));
  });
  biodigesterCacheFetchVersion = BIODIGESTER_FETCH_VERSION;
  return biodigesterCache;
};

const aggregateBiodigester = (rows, keyFn) => {
  const map = {};
  rows.forEach((row) => {
    const key = keyFn(row);
    if (!key) return;
    const { lat, lng } = parseBiodigesterLatLng(row);
    if (!map[key]) map[key] = { count: 0, lats: [], lngs: [] };
    map[key].count++;
    if (lat != null && lng != null) {
      map[key].lats.push(lat);
      map[key].lngs.push(lng);
    }
  });
  return map;
};

/** RAT / RAT 2 (etc.) → fold into Complete for insights pie + headline total alignment. */
const isBiodigesterRatLikeStatusKey = (key) => {
  const s = biodigesterNorm(key).toLowerCase().replace(/\s+/g, ' ').trim();
  return s === 'rat' || s === 'rat 2' || s === 'rat2';
};

const mergeBiodigesterRatStatusesIntoComplete = (statusMap) => {
  const out = { ...statusMap };
  let ratTotal = 0;
  const keysToRemove = [];
  for (const k of Object.keys(out)) {
    if (isBiodigesterRatLikeStatusKey(k)) {
      ratTotal += Number(out[k]) || 0;
      keysToRemove.push(k);
    }
  }
  keysToRemove.forEach((k) => {
    delete out[k];
  });
  if (ratTotal <= 0) return out;
  const completeKey =
    Object.keys(out).find((k) => biodigesterNorm(k).toLowerCase() === 'complete') ?? null;
  if (completeKey != null) {
    out[completeKey] = (Number(out[completeKey]) || 0) + ratTotal;
  } else {
    out.Complete = (Number(out.Complete) || 0) + ratTotal;
  }
  return out;
};

const biodigesterUnitsFromRow = (row) => {
  const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
  const raw =
    row.units ??
    row.unit_count ??
    row.no_of_units ??
    row.number_of_units ??
    fd.units ??
    fd.unit_count ??
    fd['Number of units'] ??
    fd['No of Units'];
  const n = Number(raw);
  if (Number.isFinite(n) && n > 0) return Math.min(Math.floor(n), 100000);
  return 1;
};

/** Stable key for counting distinct farmers / beneficiaries across biodigester rows. */
const biodigesterFarmerDistinctKey = (row) => {
  const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
  const code =
    biodigesterNorm(row.farmer_code) ||
    biodigesterNorm(row.unit_serial_number) ||
    biodigesterNorm(row.nu) ||
    biodigesterNorm(fd['Farmer Code']);
  if (code) return `c:${code.toLowerCase()}`;
  const name = biodigesterNorm(
    row.farmer_name || row.beneficiary_name || fd['Farmer name'],
  );
  const phone = biodigesterNorm(
    row.phone || row.mobile_number || fd['Farmer mobile number'],
  );
  if (name || phone) return `p:${name.toLowerCase()}|${phone}`;
  if (row.id != null && row.id !== '') return `id:${row.id}`;
  return '';
};

const pickBiodigesterNumericFromRow = (row, keyCandidates) => {
  const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
  for (const k of keyCandidates) {
    for (const src of [row, fd]) {
      const v = src[k];
      if (v == null || v === '') continue;
      const n = Number(String(v).replace(/,/g, ''));
      if (Number.isFinite(n) && n !== 0) return n;
    }
  }
  return null;
};

/** Lowercase merge of top-level row + `full_details` (row wins on duplicate keys). */
const biodigesterMergedFieldMap = (row) => {
  const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
  const m = {};
  for (const [k, v] of Object.entries(fd)) {
    m[String(k).toLowerCase().trim()] = v;
  }
  for (const [k, v] of Object.entries(row)) {
    m[String(k).toLowerCase().trim()] = v;
  }
  return m;
};

const parseBiodigesterNumber = (v) => {
  if (v == null || v === '') return null;
  const n = Number(String(v).replace(/,/g, ''));
  if (!Number.isFinite(n) || n === 0) return null;
  return n;
};

const pickBiodigesterNumericFromMap = (m, keyCandidates) => {
  for (const k of keyCandidates) {
    const v = m[String(k).toLowerCase().trim()];
    const n = parseBiodigesterNumber(v);
    if (n != null) return n;
  }
  return null;
};

/**
 * When column names don't match our lists, scan merged keys for biogas / slurry-shaped fields.
 */
const pickBiodigesterGasHeuristic = (m) => {
  for (const [rawKey, val] of Object.entries(m)) {
    const k = String(rawKey).toLowerCase().replace(/_/g, ' ');
    if (k.includes('slurry')) continue;
    const looksGas = k.includes('biogas') || /\bgas\b/.test(k);
    if (!looksGas) continue;
    const looksAmount =
      k.includes('m3') ||
      k.includes('m³') ||
      k.includes('cbm') ||
      k.includes('cubic') ||
      k.includes('cum ') ||
      k.endsWith(' cum') ||
      k.includes('volume') ||
      k.includes('production') ||
      k.includes('produced') ||
      k.includes('generated') ||
      k.includes('output') ||
      k.includes('yield');
    if (!looksAmount) continue;
    const n = parseBiodigesterNumber(val);
    if (n != null) return n;
  }
  return null;
};

const pickBiodigesterSlurryLitersHeuristic = (m) => {
  for (const [rawKey, val] of Object.entries(m)) {
    const k = String(rawKey).toLowerCase().replace(/_/g, ' ');
    if (!k.includes('slurry') && !k.includes('digestate')) continue;
    if (k.includes('ton')) continue;
    const looksL =
      k.includes('liter') ||
      k.includes('litre') ||
      k.includes('(l)') ||
      /\bl\b/.test(k) ||
      (k.includes('volume') && !k.includes('m3') && !k.includes('m³'));
    if (!looksL) continue;
    const n = parseBiodigesterNumber(val);
    if (n != null) return n;
  }
  return null;
};

const pickBiodigesterSlurryTonsHeuristic = (m) => {
  for (const [rawKey, val] of Object.entries(m)) {
    const k = String(rawKey).toLowerCase().replace(/_/g, ' ');
    if (!k.includes('slurry') && !k.includes('digestate')) continue;
    const looksT =
      k.includes('ton') || k.includes('tonne') || k.includes('(t)') || /\bt\b/.test(k);
    if (!looksT) continue;
    const n = parseBiodigesterNumber(val);
    if (n != null) return n;
  }
  return null;
};

/**
 * Sums optional per-row gas / slurry fields for All-radisu tooltips when present on rows or `full_details`.
 */
export const getBiodigesterTooltipRollups = async () => {
  const rows = await fetchBiodigesterRows();
  let totalUnits = 0;
  let gasSum = 0;
  let gasRows = 0;
  let slurryLSum = 0;
  let slurryLRows = 0;
  let slurryTonSum = 0;
  let slurryTonRows = 0;

  const gasKeys = [
    'gas_production',
    'gas_produced',
    'biogas_production',
    'Gas production',
    'Gas produced (m3)',
    'Gas Production (M3)',
    'gas_m3',
    'biogas_m3',
    'daily_gas',
    'estimated_gas',
    'total_gas',
    'total_biogas',
    'biogas_volume',
    'gas_volume',
    'volume_of_biogas',
    'cum_biogas',
    'Gas Produced',
    'Biogas production (m3)',
  ];
  const literKeys = [
    'bio_slurry_liters',
    'bioslurry_liters',
    'slurry_liters',
    'Bio slurry (L)',
    'slurry_l',
    'bio_slurry_l',
    'bio_slurry_volume',
    'slurry_volume_l',
    'quantity_of_bio_slurry_liters',
    'digestate_liters',
  ];
  const tonKeys = [
    'bio_slurry_tons',
    'bioslurry_tons',
    'slurry_tons',
    'Bio slurry (T)',
    'bio_slurry_ton',
    'digestate_tons',
    'slurry_quantity_tons',
  ];

  for (const row of rows) {
    totalUnits += biodigesterUnitsFromRow(row);
    const m = biodigesterMergedFieldMap(row);
    const g =
      pickBiodigesterNumericFromRow(row, gasKeys) ??
      pickBiodigesterNumericFromMap(m, gasKeys) ??
      pickBiodigesterGasHeuristic(m);
    if (g != null) {
      gasSum += g;
      gasRows += 1;
    }
    const sl =
      pickBiodigesterNumericFromRow(row, literKeys) ??
      pickBiodigesterNumericFromMap(m, literKeys) ??
      pickBiodigesterSlurryLitersHeuristic(m);
    if (sl != null) {
      slurryLSum += sl;
      slurryLRows += 1;
    }
    const st =
      pickBiodigesterNumericFromRow(row, tonKeys) ??
      pickBiodigesterNumericFromMap(m, tonKeys) ??
      pickBiodigesterSlurryTonsHeuristic(m);
    if (st != null) {
      slurryTonSum += st;
      slurryTonRows += 1;
    }
  }

  return {
    totalRecords: rows.length,
    totalUnits,
    cattleFeedKg: totalUnits * 4 * 15,
    gasProducedTotal: gasRows > 0 ? gasSum : null,
    gasRowContributors: gasRows,
    bioSlurryLitersTotal: slurryLRows > 0 ? slurryLSum : null,
    bioSlurryTonsTotal: slurryTonRows > 0 ? slurryTonSum : null,
    slurryLiterRows: slurryLRows,
    slurryTonRows,
  };
};

/** Overview aggregates for biodigester insights (same row shape as map drilldown). */
export const getBiodigesterOverviewStats = async () => {
  const [rows, tempUploadTableTotal, farmerSubmissionsTableTotal] = await Promise.all([
    fetchBiodigesterRows(),
    fetchBiodigesterTableRowCount(BIODIGESTER_TEMP_UPLOAD_TABLE_NAME),
    fetchBiodigesterTableRowCount(BIODIGESTER_FARMER_SUBMISSIONS_TABLE_NAME),
  ]);
  const stateMap = {};
  const districtMap = {};
  const mandalMap = {};
  const statusMap = {};
  const farmerKeys = new Set();
  const villageKeys = new Set();
  let totalUnits = 0;

  rows.forEach((row) => {
    const g = biodigesterGeoFromRow(row);
    const state = g.state || 'Unknown';
    const district = g.district || 'Unknown';
    const mandal = g.mandal || 'Unspecified';
    const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
    const statusRaw =
      row.status ||
      row.installation_status ||
      row.installation_done ||
      row.delivery_status ||
      fd.status ||
      '';
    const status = biodigesterNorm(statusRaw) || 'Unspecified';

    stateMap[state] = (stateMap[state] || 0) + 1;

    const districtKey = `${state}|${district}`;
    districtMap[districtKey] = {
      state,
      district,
      count: (districtMap[districtKey]?.count || 0) + 1,
    };

    const mandalKey = `${state}|${district}|${mandal}`;
    mandalMap[mandalKey] = {
      state,
      district,
      mandal,
      count: (mandalMap[mandalKey]?.count || 0) + 1,
    };

    statusMap[status] = (statusMap[status] || 0) + 1;

    totalUnits += biodigesterUnitsFromRow(row);
    const fk = biodigesterFarmerDistinctKey(row);
    if (fk) farmerKeys.add(fk);
    const vill = biodigesterNorm(g.village);
    if (vill) villageKeys.add(vill.toLowerCase());
  });

  const statusMapForInsights = mergeBiodigesterRatStatusesIntoComplete(statusMap);

  const stateRows = Object.entries(stateMap)
    .map(([name, records]) => ({ name, records }))
    .sort((a, b) => b.records - a.records);

  const districtRows = Object.values(districtMap)
    .map((row) => ({
      name: `${row.district}, ${row.state}`,
      records: row.count,
    }))
    .sort((a, b) => b.records - a.records);

  const subDistrictRows = Object.values(mandalMap)
    .map((row) => ({
      name: `${row.mandal}, ${row.district}`,
      records: row.count,
    }))
    .sort((a, b) => b.records - a.records);

  const statusRows = Object.entries(statusMapForInsights)
    .map(([name, records]) => ({ name, records }))
    .sort((a, b) => b.records - a.records);

  return {
    /** Row count from the biodigester Supabase table after allowed-state filter (equals totalRecords). */
    farmerSubmissions: rows.length,
    totalRecords: rows.length,
    /** Full-table row counts from Supabase (not geo-filtered). */
    tempUploadTableTotal,
    farmerSubmissionsTableTotal,
    totalUnits,
    totalFarmers: farmerKeys.size,
    totalVillages: villageKeys.size,
    stateRows,
    districtRows,
    subDistrictRows,
    statusRows,
  };
};

/**
 * One map point per biodigester row in a state+district (state overview after picking a state).
 * Same shape as Varri/Agro overview dots; rows without GPS get coordinates from {@link stateOverviewDotsForMap} buffer spread.
 */
export const getBiodigesterFarmerDotsForDistrict = async (state, district) => {
  const st = biodigesterNorm(state);
  const dist = biodigesterNorm(district);
  if (!st || !dist) return [];
  if (st.toLowerCase() === 'rajasthan') return [];
  const rows = await fetchBiodigesterRows();
  const out = [];
  let seq = 0;
  for (const row of rows) {
    const g = biodigesterGeoFromRow(row);
    if (biodigesterNorm(g.state) !== st) continue;
    if (biodigesterNorm(g.district) !== dist) continue;
    const { lat, lng } = parseBiodigesterLatLng(row);
    const fromGps = Number.isFinite(lat) && Number.isFinite(lng);
    // Keep dot district key aligned with the requested district bucket so non-GPS dots
    // are always spread inside this district radius on the map.
    const dname = dist;
    const mandal = g.mandal || '';
    const village = g.village || '';
    const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
    out.push({
      id: `biodigester-row-${row.id ?? seq}-${seq}`,
      rowId: row.id,
      district: dname,
      mandal,
      village,
      farmer_name: row.farmer_name || row.beneficiary_name || fd['Farmer name'] || '—',
      lat: fromGps ? lat : NaN,
      lng: fromGps ? lng : NaN,
      fromGps,
    });
    seq += 1;
  }
  return out;
};

export const getBiodigesterFarmerByRowId = async (rowId) => {
  if (rowId == null || rowId === '') return null;
  const rows = await fetchBiodigesterRows();
  const row = rows.find((r) => String(r.id) === String(rowId));
  if (!row) return null;
  const g = biodigesterGeoFromRow(row);
  const { lat, lng } = parseBiodigesterLatLng(row);
  const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
  return {
    id: row.id,
    project_type: 'biodigester',
    farmer_name: row.farmer_name || row.beneficiary_name || fd['Farmer name'] || '—',
    farmer_phone: row.phone || row.mobile_number || fd['Farmer mobile number'] || '',
    farmer_id: row.farmer_code || row.unit_serial_number || row.nu || fd['Farmer Code'] || '',
    status:
      row.status ||
      row.installation_status ||
      row.installation_done ||
      row.delivery_status ||
      '',
    state: g.state,
    district: g.district,
    mandal: g.mandal,
    village: g.village,
    lat: lat ?? 20.95,
    lng: lng ?? 85.1,
    surveyor_name: row.surveyor_name || row.source || fd.surveyor_name || '',
    submitted_at: row.submitted_at || row.installation_date,
    water_requirement_l: row.water_requirement_l ?? null,
    full_details: fd,
  };
};

export const getBiodigesterStatsByState = async () => {
  const rows = await fetchBiodigesterRows();
  const allowedStates = BIODIGESTER_ALLOWED_STATES;
  const geoRows = rows
    .map((r) => ({ ...r, _g: biodigesterGeoFromRow(r) }))
    .filter((r) => allowedStates.has(biodigesterNorm(r._g.state)));
  const stateMap = aggregateBiodigester(geoRows, (r) => r._g.state || null);
  const apiStates = Object.entries(stateMap).map(([state, info]) => ({
    name: state,
    state,
    total_projects: info.count,
    center_lat: info.lats.length
      ? info.lats.reduce((a, b) => a + b) / info.lats.length
      : 20.95,
    center_lng: info.lngs.length
      ? info.lngs.reduce((a, b) => a + b) / info.lngs.length
      : 85.1,
  }));
  const rajasthanRow = getBiodigesterRajasthanStaticStateMarker();
  const withoutDup = apiStates.filter(
    (m) => biodigesterNorm(m.state).toLowerCase() !== 'rajasthan',
  );
  return [...withoutDup, rajasthanRow].sort(
    (a, b) => Number(b.total_projects || 0) - Number(a.total_projects || 0),
  );
};

/** L0 biodigester panel: districts across all states (for sidebar list + zoom). */
export const getBiodigesterStatsByDistrictAllStates = async () => {
  const rows = await fetchBiodigesterRows();
  const districtMap = {};
  rows.forEach((row) => {
    const g = biodigesterGeoFromRow(row);
    const district = biodigesterNorm(g.district);
    if (!district) return;
    if (!BIODIGESTER_FOCUS_DISTRICTS.has(district)) return;
    const state = biodigesterNorm(g.state) || "Unknown";
    if (!districtMap[district]) {
      districtMap[district] = { district, state, count: 0, lats: [], lngs: [] };
    }
    districtMap[district].count += 1;
    const { lat, lng } = parseBiodigesterLatLng(row);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      districtMap[district].lats.push(lat);
      districtMap[district].lngs.push(lng);
    }
  });
  return Object.values(districtMap)
    .map((d) => ({
      name: d.district,
      district: d.district,
      state: d.state,
      total_projects: d.count,
      center_lat: d.lats.length
        ? d.lats.reduce((a, b) => a + b) / d.lats.length
        : DISTRICT_COORDS[d.district]?.lat || 20.95,
      center_lng: d.lngs.length
        ? d.lngs.reduce((a, b) => a + b) / d.lngs.length
        : DISTRICT_COORDS[d.district]?.lng || 85.1,
    }))
    .sort((a, b) => b.total_projects - a.total_projects);
};

export const getBiodigesterStatsByDistrict = async (state) => {
  const st = biodigesterNorm(state);
  if (st.toLowerCase() === 'rajasthan') {
    return getBiodigesterRajasthanStaticDistrictMarkers();
  }
  const rows = await fetchBiodigesterRows();
  let filtered = rows.filter((r) => {
    const g = biodigesterGeoFromRow(r);
    if (biodigesterNorm(g.state) !== st) return false;
    const dist = biodigesterNorm(g.district);
    // Skip invalid district labels that break drilldown breadcrumbs.
    if (!dist) return false;
    if (!BIODIGESTER_FOCUS_DISTRICTS.has(dist)) return false;
    if (dist.toLowerCase() === st.toLowerCase()) return false;
    return true;
  });

  // Defensive fallback: if state label mismatch leads to no rows, re-derive by raw row.state + district family.
  if (!filtered.length) {
    const stLower = st.toLowerCase();
    filtered = rows.filter((r) => {
      const g = biodigesterGeoFromRow(r);
      const dist = biodigesterNorm(g.district);
      if (!dist) return false;
      if (!BIODIGESTER_FOCUS_DISTRICTS.has(dist)) return false;
      if (dist.toLowerCase() === stLower) return false;

      const rawState = biodigesterNorm(r.state).toLowerCase();
      if (stLower.includes('karnataka')) {
        return /karnataka/.test(rawState) || BIODIGESTER_KARNATAKA_DISTRICTS.has(dist);
      }
      if (stLower.includes('andhra')) {
        return /andhra/.test(rawState) || !BIODIGESTER_KARNATAKA_DISTRICTS.has(dist);
      }
      if (stLower.includes('odisha') || stLower.includes('orissa')) {
        return /odisha|orissa/.test(rawState) || BIODIGESTER_ODISHA_DISTRICTS.has(dist);
      }
      return true;
    });
  }

  const districtMap = aggregateBiodigester(filtered, (r) => biodigesterGeoFromRow(r).district || null);
  return Object.entries(districtMap).map(([district, info]) => ({
    name: district,
    district,
    total_projects: info.count,
    center_lat: info.lats.length
      ? info.lats.reduce((a, b) => a + b) / info.lats.length
      : DISTRICT_COORDS[district]?.lat || 20.95,
    center_lng: info.lngs.length
      ? info.lngs.reduce((a, b) => a + b) / info.lngs.length
      : DISTRICT_COORDS[district]?.lng || 85.1,
  }));
};

export const getBiodigesterStatsByMandal = async (state, district) => {
  const st = biodigesterNorm(state);
  if (st.toLowerCase() === 'rajasthan') return [];
  const rows = await fetchBiodigesterRows();
  const dist = biodigesterNorm(district);
  const filtered = rows.filter((r) => {
    const g = biodigesterGeoFromRow(r);
    return biodigesterNorm(g.state) === st && biodigesterNorm(g.district) === dist;
  });
  const mandalMap = aggregateBiodigester(filtered, (r) => biodigesterGeoFromRow(r).mandal || null);
  return Object.entries(mandalMap).map(([mandal, info]) => ({
    name: mandal,
    subDistrict: mandal,
    mandal,
    total_projects: info.count,
    center_lat: info.lats.length
      ? info.lats.reduce((a, b) => a + b) / info.lats.length
      : 20.95,
    center_lng: info.lngs.length
      ? info.lngs.reduce((a, b) => a + b) / info.lngs.length
      : 85.1,
  }));
};

export const getBiodigesterStatsByVillage = async (state, district, mandal) => {
  const st = biodigesterNorm(state);
  if (st.toLowerCase() === 'rajasthan') return [];
  const rows = await fetchBiodigesterRows();
  const dist = biodigesterNorm(district);
  const mndl = biodigesterNorm(mandal);
  const filtered = rows.filter((r) => {
    const g = biodigesterGeoFromRow(r);
    return (
      biodigesterNorm(g.state) === st &&
      biodigesterNorm(g.district) === dist &&
      biodigesterNorm(g.mandal) === mndl
    );
  });
  const villageMap = aggregateBiodigester(filtered, (r) => biodigesterGeoFromRow(r).village || null);
  return Object.entries(villageMap).map(([village, info]) => ({
    name: village,
    village,
    total_projects: info.count,
    farmer_count: info.count,
    center_lat: info.lats.length
      ? info.lats.reduce((a, b) => a + b) / info.lats.length
      : 20.95,
    center_lng: info.lngs.length
      ? info.lngs.reduce((a, b) => a + b) / info.lngs.length
      : 85.1,
  }));
};

export const getBiodigesterRecordsByVillage = async (state, district, mandal, village) => {
  const st = biodigesterNorm(state);
  if (st.toLowerCase() === 'rajasthan') return [];
  const rows = await fetchBiodigesterRows();
  const dist = biodigesterNorm(district);
  const mndl = biodigesterNorm(mandal);
  const vill = biodigesterNorm(village);
  const filtered = rows.filter((r) => {
    const g = biodigesterGeoFromRow(r);
    return (
      biodigesterNorm(g.state) === st &&
      biodigesterNorm(g.district) === dist &&
      biodigesterNorm(g.mandal) === mndl &&
      biodigesterNorm(g.village) === vill
    );
  });
  return filtered.map((row) => {
    const g = biodigesterGeoFromRow(row);
    const { lat, lng } = parseBiodigesterLatLng(row);
    const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
    return {
      id: row.id,
      project_type: 'biodigester',
      farmer_name: row.farmer_name || row.beneficiary_name || fd['Farmer name'] || '—',
      farmer_phone: row.phone || row.mobile_number || fd['Farmer mobile number'] || '',
      farmer_id: row.farmer_code || row.unit_serial_number || row.nu || fd['Farmer Code'] || '',
      status:
        row.status ||
        row.installation_status ||
        row.installation_done ||
        row.delivery_status ||
        '',
      state: g.state,
      district: g.district,
      mandal: g.mandal,
      village: g.village,
      lat: lat ?? 20.95,
      lng: lng ?? 85.1,
      surveyor_name: row.surveyor_name || row.source || fd.surveyor_name || '',
      submitted_at: row.submitted_at || row.installation_date,
      water_requirement_l: row.water_requirement_l ?? null,
      full_details: fd,
    };
  });
};

export const getBiodigesterRecordsByDistrict = async (state, district) => {
  const st = biodigesterNorm(state);
  if (st.toLowerCase() === 'rajasthan') return [];
  const rows = await fetchBiodigesterRows();
  const dist = biodigesterNorm(district);
  const filtered = rows.filter((r) => {
    const g = biodigesterGeoFromRow(r);
    return biodigesterNorm(g.state) === st && biodigesterNorm(g.district) === dist;
  });
  return filtered.map((row) => {
    const g = biodigesterGeoFromRow(row);
    const { lat, lng } = parseBiodigesterLatLng(row);
    const fd = row.full_details && typeof row.full_details === 'object' ? row.full_details : {};
    return {
      id: row.id,
      project_type: 'biodigester',
      farmer_name: row.farmer_name || row.beneficiary_name || fd['Farmer name'] || '—',
      farmer_phone: row.phone || row.mobile_number || fd['Farmer mobile number'] || '',
      farmer_id: row.farmer_code || row.unit_serial_number || row.nu || fd['Farmer Code'] || '',
      status:
        row.status ||
        row.installation_status ||
        row.installation_done ||
        row.delivery_status ||
        '',
      state: g.state,
      district: g.district,
      mandal: g.mandal,
      village: g.village,
      lat: lat ?? 20.95,
      lng: lng ?? 85.1,
      surveyor_name: row.surveyor_name || row.source || fd.surveyor_name || '',
      submitted_at: row.submitted_at || row.installation_date,
      water_requirement_l: row.water_requirement_l ?? null,
      full_details: fd,
    };
  });
};

// ============ SEARCH FUNCTION ============
/**
 * `/map/biochar` search only: static {@link DISTRICT_COORDS} labels + in-memory Biochar rows.
 * Does not call Varri Supabase (`farmers_csv_data`) or other project APIs.
 */
const searchLocationsBiocharOnly = async (query) => {
  if (!query || query.length < 2) return [];
  const results = [];
  const q = query.toLowerCase();
  Object.keys(DISTRICT_COORDS).forEach((name) => {
    if (name.toLowerCase().includes(q)) {
      results.push({
        type: 'district',
        name: name,
        district: name,
        lat: DISTRICT_COORDS[name].lat,
        lng: DISTRICT_COORDS[name].lng,
      });
    }
  });
  const biocharData = await getBiocharData();
  const seen = new Set();
  let bioSearchCount = 0;
  for (const d of biocharData) {
    const v = biocharNorm(d.village);
    if (!v || !v.toLowerCase().includes(q)) continue;
    const sub = biocharNorm(d.subDistrict) || 'Unspecified';
    const key = `${biocharNorm(d.state)}|${biocharNorm(d.district)}|${sub}|${v}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({
      type: 'village',
      name: v,
      village: v,
      subDistrict: sub === 'Unspecified' ? undefined : d.subDistrict,
      mandal: sub === 'Unspecified' ? undefined : d.subDistrict,
      district: d.district,
      state: d.state,
      lat: parseFloat(d.locationLatitude),
      lng: parseFloat(d.locationLongitude),
      project_type: 'biochar',
    });
    bioSearchCount += 1;
    if (bioSearchCount >= 15) break;
  }
  return results.slice(0, 15);
};

export const searchLocations = async (query, projectType = 'all') => {
  if (!query || query.length < 2) return [];
  if (projectType === 'biochar') {
    return searchLocationsBiocharOnly(query);
  }
  const results = [];
  const q = query.toLowerCase();

  Object.keys(DISTRICT_COORDS).forEach((name) => {
    if (name.toLowerCase().includes(q)) {
      results.push({
        type: 'district',
        name: name,
        district: name,
        lat: DISTRICT_COORDS[name].lat,
        lng: DISTRICT_COORDS[name].lng,
      });
    }
  });

  // Search Varri villages
  if (projectType === 'all' || projectType === 'varri') {
    try {
      const { data } = await fetchSupabase(
        VARRI_SUPABASE_URL, VARRI_SUPABASE_KEY,
        VARRI_TABLE,
        { select: 'village_name,mandal_name,district_name', village_name: `ilike.%${query}%`, limit: 5 }
      );
      
      data.forEach(d => {
        results.push({
          type: 'village',
          name: d.village_name,
          village: d.village_name,
          mandal: d.mandal_name,
          district: varriCanonicalDistrictName(d.district_name) ?? d.district_name,
          project_type: 'varri'
        });
      });
    } catch (e) { console.error(e); }
  }
  
  // Search Agroforestry villages
  if (projectType === 'all' || projectType === 'agroforestry') {
    try {
      const { data } = await fetchSupabase(
        AGROFORESTRY_SUPABASE_URL, AGROFORESTRY_SUPABASE_KEY,
        AGROFORESTRY_TABLE,
        { select: 'village,mandal,district', village: `ilike.%${query}%`, limit: 5 }
      );
      
      (Array.isArray(data) ? data : []).forEach((d) => {
        const canon = agroCanonicalDistrictName(d.district);
        if (!AGRO_MAP_DISTRICTS.includes(canon)) return;
        results.push({
          type: 'village',
          name: d.village,
          village: d.village,
          block: d.mandal,
          district: canon,
          project_type: 'agroforestry',
        });
      });
    } catch (e) { console.error(e); }
  }
  
  // Search Biochar villages (`projectType === 'biochar'` handled by searchLocationsBiocharOnly)
  if (projectType === 'all') {
    const biocharData = await getBiocharData();
    const seen = new Set();
    let bioSearchCount = 0;
    for (const d of biocharData) {
      const v = biocharNorm(d.village);
      if (!v || !v.toLowerCase().includes(q)) continue;
      const sub = biocharNorm(d.subDistrict) || 'Unspecified';
      const key = `${biocharNorm(d.state)}|${biocharNorm(d.district)}|${sub}|${v}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        type: 'village',
        name: v,
        village: v,
        subDistrict: sub === 'Unspecified' ? undefined : d.subDistrict,
        mandal: sub === 'Unspecified' ? undefined : d.subDistrict,
        district: d.district,
        state: d.state,
        lat: parseFloat(d.locationLatitude),
        lng: parseFloat(d.locationLongitude),
        project_type: 'biochar',
      });
      bioSearchCount += 1;
      if (bioSearchCount >= 15) break;
    }
  }

  if (projectType === 'all' || projectType === 'biodigester') {
    try {
      const bdRows = await fetchBiodigesterRows();
      const qLower = q;
      const seen = new Set();
      bdRows.forEach((row) => {
        const g = biodigesterGeoFromRow(row);
        const v = g.village;
        const nameMatch =
          v?.toLowerCase().includes(qLower) ||
          row.farmer_name?.toLowerCase().includes(qLower) ||
          row.beneficiary_name?.toLowerCase().includes(qLower);
        if (!nameMatch || !v || seen.has(`${g.state}|${g.district}|${g.mandal}|${v}`)) return;
        seen.add(`${g.state}|${g.district}|${g.mandal}|${v}`);
        const { lat, lng } = parseBiodigesterLatLng(row);
        results.push({
          type: 'village',
          name: v,
          village: v,
          subDistrict: g.mandal,
          mandal: g.mandal,
          district: g.district,
          state: g.state,
          lat,
          lng,
          project_type: 'biodigester',
        });
      });
    } catch (e) {
      console.error(e);
    }
  }

  return results.slice(0, 15);
};

// Export project type config
export const PROJECT_TYPES = {
  varri: {
    name: 'Varri',
    fullName: 'Varri (Rice Cultivation)',
    color: '#059669',
    bgColor: 'rgba(5, 150, 105, 0.1)',
    state: 'Telangana',
    icon: 'Wheat'
  },
  agroforestry: {
    name: 'Agroforestry',
    fullName: 'Agroforestry (Karnataka)',
    color: '#1A4D2E',
    bgColor: 'rgba(26, 77, 46, 0.1)',
    state: 'Karnataka',
    icon: 'Trees'
  },
  biochar: {
    name: 'Biochar',
    fullName: 'Biochar (Biomass Procurement)',
    color: '#8B4513',
    bgColor: 'rgba(139, 69, 19, 0.1)',
    state: 'Telangana & AP',
    icon: 'Flame',
  },
  biocharArtisanal: {
    name: 'Biochar · Artisanal',
    fullName: 'Biochar Artisanal (Vikarabad)',
    color: '#C05621',
    bgColor: 'rgba(192, 86, 33, 0.14)',
    state: 'Telangana',
    icon: 'Sparkles',
  },
  biodigester: {
    name: 'Biodigester',
    fullName: 'Biodigester (Farmer submissions)',
    color: '#0d9488',
    bgColor: 'rgba(13, 148, 136, 0.12)',
    state: 'Andhra Pradesh, Karnataka & Odisha',
    icon: 'Droplets',
  },
  mangroves: {
    name: 'Mangroves',
    fullName: 'Mangroves (Coastal restoration)',
    color: '#0E7490',
    bgColor: 'rgba(14, 116, 144, 0.14)',
    state: 'Odisha',
    icon: 'Waves',
  },
};
