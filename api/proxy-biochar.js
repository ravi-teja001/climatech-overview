/**
 * Flat Vercel serverless: GET /api/proxy-biochar?p=/api/raw-biomass-procurement&_t=...
 * Avoids nested /api/biochar-proxy/... which often falls through to CRA index.html.
 */

const DEFAULT_TARGET = 'https://sowandreap-biochara-production.up.railway.app';

const normalizeBiocharApiBase = (raw) => {
  const s = String(raw || '')
    .trim()
    .replace(/\/+$/, '');
  if (!s) return s;
  const withoutPath = s.replace(/\/api\/raw-biomass-procurement\/?$/i, '').replace(/\/+$/, '');
  return withoutPath || s;
};

/** Reject JWTs / garbage mistakenly stored in *API_URL (common Vercel misconfig). */
const isValidHttpOriginBase = (s) => {
  if (!s || typeof s !== 'string') return false;
  const t = s.trim();
  if (!/^https?:\/\//i.test(t)) return false;
  try {
    const u = new URL(t);
    return Boolean(u.hostname);
  } catch {
    return false;
  }
};

const resolveTargetBase = () => {
  const candidates = [
    process.env.BIOCHAR_API_TARGET,
    process.env.BIOCHAR_API_URL,
    process.env.REACT_APP_BIOCHAR_API_URL,
  ];
  for (const raw of candidates) {
    const n = normalizeBiocharApiBase(raw);
    if (isValidHttpOriginBase(n)) return n;
  }
  return DEFAULT_TARGET;
};

const isAllowedUpstreamPath = (p) =>
  typeof p === 'string' && p.startsWith('/api/') && !p.includes('..') && p.length < 512;

module.exports = async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, Cache-Control, Pragma');
    return res.status(204).end();
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD, OPTIONS');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers.host || 'localhost';
  let full;
  try {
    full = new URL(req.url || '/', `${proto}://${host}`);
  } catch {
    return res.status(400).json({ error: 'Bad request URL' });
  }

  const pRaw = full.searchParams.get('p') || '/api/raw-biomass-procurement';
  const p = pRaw.startsWith('/') ? pRaw : `/${pRaw}`;
  if (!isAllowedUpstreamPath(p)) {
    return res.status(400).json({ error: 'Invalid or missing p=/api/...' });
  }

  const targetBase = resolveTargetBase();

  const forwardQs = new URLSearchParams();
  full.searchParams.forEach((value, key) => {
    if (key !== 'p') forwardQs.append(key, value);
  });
  const qs = forwardQs.toString();
  const targetUrl = `${targetBase}${p}${qs ? `?${qs}` : ''}`;

  const envToken = (process.env.BIOCHAR_API_TOKEN || process.env.BIOCHAR_PROXY_TOKEN || '').trim();
  const clientAuth = req.headers.authorization;
  const headers = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache',
    Pragma: 'no-cache',
  };
  if (clientAuth && String(clientAuth).trim()) {
    headers.Authorization = clientAuth;
  } else if (envToken) {
    headers.Authorization = `Bearer ${envToken}`;
  }

  try {
    const r = await fetch(targetUrl, { method: req.method, headers, redirect: 'follow' });
    const buf = Buffer.from(await r.arrayBuffer());
    const ct = r.headers.get('content-type');
    res.status(r.status);
    if (ct) res.setHeader('Content-Type', ct);
    res.send(buf);
  } catch (e) {
    res.status(502).json({
      error: 'Biochar proxy upstream failed',
      message: String(e?.message || e),
    });
  }
};
