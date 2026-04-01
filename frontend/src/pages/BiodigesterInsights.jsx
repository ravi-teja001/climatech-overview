import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { VarriAnalyticsPieCard } from "@/components/VarriAnalyticsPieCard";
import { ArrowLeft, Droplets, Map } from "lucide-react";
import { getBiodigesterOverviewStats, PROJECT_TYPES } from "@/data/supabaseApi";
import ThemeToggle from "@/components/ThemeToggle";

const BIODIGESTER_PIE_RAMP = [
  "#ECFEFF",
  "#CFFAFE",
  "#A5F3FC",
  "#5EEAD4",
  "#2DD4BF",
  "#14B8A6",
  "#0D9488",
  "#0F766E",
  "#115E59",
  "#134E4A",
];

function fillsByAscendingValues(data, ramp = BIODIGESTER_PIE_RAMP) {
  const n = data.length;
  if (!n) return [];
  const order = data.map((_, i) => i).sort((a, b) => data[a].value - data[b].value);
  const fills = new Array(n);
  order.forEach((dataIdx, rank) => {
    fills[dataIdx] = ramp[Math.min(rank, ramp.length - 1)];
  });
  return fills;
}

const BiodigesterInsights = () => {
  const BIODIGESTER_OVERVIEW_CACHE_KEY = "agrigeo.biodigester.overview.v2";
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { isLoggedIn } = React.useContext(AuthContext);

  const [stateRows, setStateRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIODIGESTER_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.stateRows) ? parsed.stateRows : [];
    } catch {
      return [];
    }
  });
  const [districtRows, setDistrictRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIODIGESTER_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.districtRows) ? parsed.districtRows : [];
    } catch {
      return [];
    }
  });
  const [subDistrictRows, setSubDistrictRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIODIGESTER_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.subDistrictRows) ? parsed.subDistrictRows : [];
    } catch {
      return [];
    }
  });
  const [statusRows, setStatusRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIODIGESTER_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.statusRows) ? parsed.statusRows : [];
    } catch {
      return [];
    }
  });

  const hasCachedData =
    stateRows.length > 0 ||
    districtRows.length > 0 ||
    subDistrictRows.length > 0 ||
    statusRows.length > 0;
  const [loading, setLoading] = useState(!hasCachedData);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(!hasCachedData);
      try {
        const overview = await getBiodigesterOverviewStats();
        if (cancelled) return;
        setStateRows(overview.stateRows || []);
        setDistrictRows(overview.districtRows || []);
        setSubDistrictRows(overview.subDistrictRows || []);
        setStatusRows(overview.statusRows || []);
        try {
          window.localStorage.setItem(
            BIODIGESTER_OVERVIEW_CACHE_KEY,
            JSON.stringify({
              stateRows: overview.stateRows || [],
              districtRows: overview.districtRows || [],
              subDistrictRows: overview.subDistrictRows || [],
              statusRows: overview.statusRows || [],
            }),
          );
        } catch {
          // Ignore localStorage failures.
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, navigate]); // eslint-disable-line react-hooks/exhaustive-deps -- omit hasCachedData (avoid refetch after hydrate)

  const statePieData = useMemo(
    () => stateRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [stateRows],
  );
  const districtPieData = useMemo(
    () => districtRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [districtRows],
  );
  const mandalPieData = useMemo(
    () => subDistrictRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [subDistrictRows],
  );
  const statusPieData = useMemo(
    () => statusRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [statusRows],
  );

  const statePieFills = useMemo(() => fillsByAscendingValues(statePieData), [statePieData]);
  const stateRecordsHeadline = useMemo(
    () => stateRows.reduce((s, r) => s + Number(r.records || 0), 0),
    [stateRows],
  );
  const districtRecordsHeadline = useMemo(
    () => districtRows.reduce((s, r) => s + Number(r.records || 0), 0),
    [districtRows],
  );
  const mandalRecordsHeadline = useMemo(
    () => subDistrictRows.reduce((s, r) => s + Number(r.records || 0), 0),
    [subDistrictRows],
  );
  const statusRecordsHeadline = useMemo(
    () => statusRows.reduce((s, r) => s + Number(r.records || 0), 0),
    [statusRows],
  );
  const districtPieFills = useMemo(() => fillsByAscendingValues(districtPieData), [districtPieData]);
  const mandalPieFills = useMemo(() => fillsByAscendingValues(mandalPieData), [mandalPieData]);
  const statusPieFills = useMemo(() => fillsByAscendingValues(statusPieData), [statusPieData]);

  const theme = useMemo(
    () =>
      isDark
        ? {
            pageBg: "#040f0e",
            headerBg: "rgba(6, 22, 20, 0.92)",
            ink: "#CCFBF1",
            inkMuted: "#7CBEB4",
            border: "#134E4A",
            accent: "#2DD4BF",
            accentSoft: "rgba(45, 212, 191, 0.18)",
            cardShadow: "0 10px 30px rgba(0,0,0,0.45)",
            analyticsBg: "#0B4741",
            analyticsSubtitle: "#B8F5EC",
            analyticsAccent: "#5EEAD4",
          }
        : {
            pageBg: "#F0FDFA",
            headerBg: "rgba(255, 255, 255, 0.92)",
            ink: "#042F2E",
            inkMuted: "#115E59",
            border: "#CCFBF1",
            accent: "#0D9488",
            accentSoft: "rgba(13, 148, 136, 0.15)",
            cardShadow: "0 8px 26px rgba(13, 148, 136, 0.12)",
            analyticsBg: "#0F766E",
            analyticsSubtitle: "#ECFEFF",
            analyticsAccent: "#5EEAD4",
          },
    [isDark],
  );
  const cfg = PROJECT_TYPES.biodigester;

  if (!isLoggedIn) return null;

  return (
    <div className="min-h-screen" style={{ backgroundColor: theme.pageBg }} data-testid="biodigester-insights">
      <header
        className="sticky top-0 z-10 border-b backdrop-blur-md"
        style={{ borderColor: theme.border, backgroundColor: theme.headerBg }}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              className="rounded-xl transition-colors"
              style={{ color: theme.ink }}
              onClick={() => navigate("/dashboard")}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <div className="h-8 w-px hidden sm:block" style={{ backgroundColor: theme.border }} />
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center ring-1 shadow-sm ring-teal-200/60 dark:ring-teal-800/50"
                style={{
                  backgroundColor: theme.accentSoft,
                  boxShadow: theme.cardShadow,
                }}
              >
                <Droplets className="w-6 h-6" style={{ color: theme.accent }} />
              </div>
              <div>
                <h1
                  className="font-bold text-xl tracking-tight"
                  style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
                >
                  Biodigester overview
                </h1>
                <p className="text-xs mt-0.5" style={{ color: theme.inkMuted }}>
                  {cfg.fullName}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              className="rounded-xl text-white shadow-md border-0 transition-all hover:brightness-110 active:brightness-95"
              style={{ backgroundColor: theme.accent }}
              onClick={() => navigate("/map/biodigester")}
            >
              <Map className="w-4 h-4 mr-2" />
              Open map
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <section className="space-y-5">
          <div className="border-l-4 pl-5 py-0.5" style={{ borderColor: theme.accent }}>
            <h2
              className="text-xl font-semibold tracking-tight flex flex-wrap items-baseline gap-3"
              style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
            >
              <span>Farmer Submissions</span>
              <span className="text-lg font-bold tabular-nums" style={{ color: theme.accent }}>
                1,100 UNITS
              </span>
            </h2>
            <p className="text-sm mt-1.5 leading-relaxed" style={{ color: theme.inkMuted }}>
            
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <VarriAnalyticsPieCard
              title="State wise Farmer"
              titleCount={!loading || stateRows.length > 0 ? stateRecordsHeadline : undefined}
              subtitle="Farmer submissions grouped by inferred state"
              data={statePieData}
              fills={statePieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Districts Wise"
              titleCount={!loading || districtRows.length > 0 ? districtRecordsHeadline : undefined}
              subtitle="Districts with the most biodigester records"
              data={districtPieData}
              fills={districtPieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Mandals / Talukas Wise"
              titleCount={!loading || subDistrictRows.length > 0 ? mandalRecordsHeadline : undefined}
              subtitle="Sub-district units with the highest submission counts"
              data={mandalPieData}
              fills={mandalPieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Farmer submissions"
              titleCount={!loading || statusRows.length > 0 ? statusRecordsHeadline : undefined}
              subtitle="Distribution by installation / delivery status fields"
              data={statusPieData}
              fills={statusPieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
          </div>
        </section>
      </main>
    </div>
  );
};

export default BiodigesterInsights;
