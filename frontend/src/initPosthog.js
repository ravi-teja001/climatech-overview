import posthog from "posthog-js";

/**
 * Loads PostHog only when REACT_APP_POSTHOG_KEY is set at build time.
 * Vercel: set in vercel.json build.env or dashboard (public project key is OK in client).
 */
export function initPosthog() {
  if (typeof window === "undefined") return;
  const key = (process.env.REACT_APP_POSTHOG_KEY || "").trim();
  const host = (process.env.REACT_APP_POSTHOG_HOST || "https://us.i.posthog.com").replace(/\/$/, "");
  if (!key) return;
  posthog.init(key, {
    api_host: host,
    person_profiles: "identified_only",
    session_recording: {
      recordCrossOriginIframes: true,
      capturePerformance: false,
    },
  });
}
