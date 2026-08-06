/**
 * Dev-only: proxies /biochar-proxy → Biochar Railway API and injects Authorization
 * from BIOCHAR_API_TOKEN (or BIOCHAR_PROXY_TOKEN) so the JWT is not embedded in the client bundle.
 *
 * Add to frontend/.env.local:
 *   BIOCHAR_API_TOKEN=<paste JWT from your Biochar admin / API>
 *
 * If the browser already sends Authorization (e.g. JWT in localStorage `railway_token`),
 * that header is kept; env token is only applied when the client omits it.
 *
 * Restart `npm start` after changing env files.
 */
const path = require("path");
const { createProxyMiddleware } = require("http-proxy-middleware");

function resolveBiocharTokenFromEnv() {
  const raw =
    process.env.BIOCHAR_API_TOKEN ||
    process.env.BIOCHAR_PROXY_TOKEN ||
    process.env.REACT_APP_BIOCHAR_TOKEN ||
    "";
  const t = String(raw).trim().replace(/^['"]|['"]$/g, "");
  return t.length ? t : "";
}

module.exports = function setupProxy(app) {
  if (process.env.NODE_ENV !== "development") return;
  if (process.env.REACT_APP_BIOCHAR_USE_PROXY === "false") return;

  const feRoot = path.join(__dirname, "..");
  const repoRoot = path.join(feRoot, "..");
  // Precedence (last wins): frontend/.env → repo .env files → frontend/.env.local
  require("dotenv").config({ path: path.join(feRoot, ".env") });
  require("dotenv").config({ path: path.join(repoRoot, ".env") });
  require("dotenv").config({
    path: path.join(repoRoot, ".env.local"),
    override: true,
  });
  require("dotenv").config({
    path: path.join(feRoot, ".env.local"),
    override: true,
  });

  const rawTarget =
    process.env.BIOCHAR_API_TARGET ||
    process.env.REACT_APP_BIOCHAR_API_URL ||
    "https://sowandreap-biochara-production.up.railway.app";
  const target = String(rawTarget)
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api\/raw-biomass-procurement\/?$/i, "")
    .replace(/\/+$/, "");
  const token = resolveBiocharTokenFromEnv();

  app.use(
    "/biochar-proxy",
    createProxyMiddleware({
      target: target || String(rawTarget).trim().replace(/\/+$/, ""),
      changeOrigin: true,
      pathRewrite: { "^/biochar-proxy": "" },
      onProxyReq(proxyReq) {
        const existing = proxyReq.getHeader("authorization");
        if (existing && String(existing).trim()) {
          return;
        }
        if (token) {
          proxyReq.setHeader("Authorization", `Bearer ${token}`);
        }
      },
      logLevel: "warn",
    }),
  );

  if (!token) {
    console.warn(
      "[setupProxy] Biochar proxy: no server-side BIOCHAR_API_TOKEN / BIOCHAR_PROXY_TOKEN / REACT_APP_BIOCHAR_TOKEN. " +
        "Client requests must send Authorization (e.g. localStorage key `railway_token`) or add a JWT to frontend/.env.local.",
    );
  }
};
