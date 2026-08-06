import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { VarriAnalyticsPieCard } from "@/components/VarriAnalyticsPieCard";
import { ArrowLeft, Droplets, Map } from "lucide-react";
import { getBiodigesterOverviewStats, PROJECT_TYPES } from "@/data/supabaseApi";
import { BIODIGESTER_HEADLINE_UNITS } from "@/data/biodigesterDisplayKpi";
import {
  BIO_GAS_RAJASTHAN_TOTAL,
  BIO_GAS_RAJASTHAN_BY_DISTRICT,
  BIO_GAS_RAJASTHAN_BY_BLOCK,
  BIO_GAS_RAJASTHAN_META,
} from "@/data/bioGasRajasthanStatic";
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

const RAJ_REGION = BIO_GAS_RAJASTHAN_META.region;

function mergeRajasthanIntoStateRows(apiRows) {
  const rows = Array.isArray(apiRows) ? apiRows.map((r) => ({ ...r })) : [];
  const idx = rows.findIndex((r) => String(r.name || "").toLowerCase() === RAJ_REGION.toLowerCase());
  if (idx >= 0) {
    rows[idx] = {
      ...rows[idx],
      records: Number(rows[idx].records || 0) + BIO_GAS_RAJASTHAN_TOTAL,
    };
  } else {
    rows.push({ name: RAJ_REGION, records: BIO_GAS_RAJASTHAN_TOTAL });
  }
  return rows.sort((a, b) => b.records - a.records);
}

function rajasthanDistrictInsightRows() {
  return BIO_GAS_RAJASTHAN_BY_DISTRICT.map((d) => ({
    name: `${d.name}, ${RAJ_REGION}`,
    records: d.value,
  }));
}

function mergeRajasthanDistrictRows(apiRows) {
  return [...(Array.isArray(apiRows) ? apiRows : []), ...rajasthanDistrictInsightRows()].sort(
    (a, b) => b.records - a.records,
  );
}

function rajasthanBlockAsSubDistrictRows() {
  return BIO_GAS_RAJASTHAN_BY_BLOCK.map((b) => ({
    name: `${b.name}, ${RAJ_REGION}`,
    records: b.value,
  }));
}

function mergeRajasthanSubDistrictRows(apiRows) {
  return [...(Array.isArray(apiRows) ? apiRows : []), ...rajasthanBlockAsSubDistrictRows()].sort(
    (a, b) => b.records - a.records,
  );
}

function mergeRajasthanStatusRows(apiRows) {
  return [
    ...(Array.isArray(apiRows) ? [...apiRows] : []),
    { name: `${RAJ_REGION} installations`, records: BIO_GAS_RAJASTHAN_TOTAL },
  ].sort((a, b) => b.records - a.records);
}

const BiodigesterInsights = () => {
  const BIODIGESTER_OVERVIEW_CACHE_KEY = "agrigeo.biodigester.overview.v6";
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
  const [farmerSubmissions, setFarmerSubmissions] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIODIGESTER_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const n = parsed?.farmerSubmissions;
      return typeof n === "number" && Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  });
  const [tempUploadTableTotal, setTempUploadTableTotal] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIODIGESTER_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const n = parsed?.tempUploadTableTotal;
      return typeof n === "number" && Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  });
  const [farmerSubmissionsTableTotal, setFarmerSubmissionsTableTotal] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIODIGESTER_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const n = parsed?.farmerSubmissionsTableTotal;
      return typeof n === "number" && Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  });

  const hasCachedData =
    stateRows.length > 0 ||
    districtRows.length > 0 ||
    subDistrictRows.length > 0 ||
    statusRows.length > 0 ||
    farmerSubmissions != null ||
    tempUploadTableTotal != null ||
    farmerSubmissionsTableTotal != null;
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
        const fs =
          typeof overview.farmerSubmissions === "number" && Number.isFinite(overview.farmerSubmissions)
            ? overview.farmerSubmissions
            : typeof overview.totalRecords === "number" && Number.isFinite(overview.totalRecords)
              ? overview.totalRecords
              : null;
        setFarmerSubmissions(fs);
        const tu =
          typeof overview.tempUploadTableTotal === "number" &&
          Number.isFinite(overview.tempUploadTableTotal)
            ? overview.tempUploadTableTotal
            : null;
        const fst =
          typeof overview.farmerSubmissionsTableTotal === "number" &&
          Number.isFinite(overview.farmerSubmissionsTableTotal)
            ? overview.farmerSubmissionsTableTotal
            : null;
        setTempUploadTableTotal(tu);
        setFarmerSubmissionsTableTotal(fst);
        try {
          window.localStorage.setItem(
            BIODIGESTER_OVERVIEW_CACHE_KEY,
            JSON.stringify({
              stateRows: overview.stateRows || [],
              districtRows: overview.districtRows || [],
              subDistrictRows: overview.subDistrictRows || [],
              statusRows: overview.statusRows || [],
              farmerSubmissions: fs,
              tempUploadTableTotal: tu,
              farmerSubmissionsTableTotal: fst,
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

  const mergedStateRows = useMemo(() => mergeRajasthanIntoStateRows(stateRows), [stateRows]);
  const mergedDistrictRows = useMemo(() => mergeRajasthanDistrictRows(districtRows), [districtRows]);
  const mergedSubDistrictRows = useMemo(
    () => mergeRajasthanSubDistrictRows(subDistrictRows),
    [subDistrictRows],
  );
  const mergedStatusRows = useMemo(() => mergeRajasthanStatusRows(statusRows), [statusRows]);

  const statePieData = useMemo(
    () => mergedStateRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [mergedStateRows],
  );
  const districtPieData = useMemo(
    () => mergedDistrictRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [mergedDistrictRows],
  );
  const mandalPieData = useMemo(
    () => mergedSubDistrictRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [mergedSubDistrictRows],
  );
  const statusPieData = useMemo(
    () => mergedStatusRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [mergedStatusRows],
  );

  const statePieFills = useMemo(() => fillsByAscendingValues(statePieData), [statePieData]);
  const stateRecordsHeadline = useMemo(
    () => mergedStateRows.reduce((s, r) => s + Number(r.records || 0), 0),
    [mergedStateRows],
  );
  const districtRecordsHeadline = useMemo(
    () => mergedDistrictRows.reduce((s, r) => s + Number(r.records || 0), 0),
    [mergedDistrictRows],
  );
  const mandalRecordsHeadline = useMemo(
    () => mergedSubDistrictRows.reduce((s, r) => s + Number(r.records || 0), 0),
    [mergedSubDistrictRows],
  );
  const statusRecordsHeadline = useMemo(
    () => mergedStatusRows.reduce((s, r) => s + Number(r.records || 0), 0),
    [mergedStatusRows],
  );

  const combinedTableRecordCount = useMemo(() => {
    if (farmerSubmissions == null) return null;
    return farmerSubmissions + BIO_GAS_RAJASTHAN_TOTAL;
  }, [farmerSubmissions]);
  const districtPieFills = useMemo(() => fillsByAscendingValues(districtPieData), [districtPieData]);
  const mandalPieFills = useMemo(() => fillsByAscendingValues(mandalPieData), [mandalPieData]);
  const statusPieFills = useMemo(() => fillsByAscendingValues(statusPieData), [statusPieData]);

  /** Match All-radisu / MapView peer drill: land on top state by submissions (includes Rajasthan totals). */
  const biodigesterMapOpenState = useMemo(() => {
    const sorted = [...mergedStateRows].sort(
      (a, b) => Number(b.records || 0) - Number(a.records || 0),
    );
    const top = sorted[0];
    const drillLabel = String(top?.name || "Karnataka").trim() || "Karnataka";
    const markerKey = drillLabel.toLowerCase().replace(/\s+/g, " ").replace(/[^a-z0-9 ]/g, "");
    return {
      mapviewIndiaPeerDrill: {
        projectType: "biodigester",
        markerKey,
        drillLabel,
      },
    };
  }, [mergedStateRows]);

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
              onClick={() => navigate("/map/biodigester", { state: biodigesterMapOpenState })}
            >
              <Map className="w-4 h-4 mr-2" />
              Open map
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <section className="space-y-5">
          <div className="space-y-4">
            <div
              className="flex flex-wrap items-center gap-4 rounded-xl border px-4 py-3.5 sm:gap-5 sm:px-5 sm:py-4"
              style={{
                backgroundColor: isDark ? "rgba(6, 22, 20, 0.55)" : "#ecfdf5",
                borderColor: isDark ? theme.border : "#bbf7d0",
              }}
            >
              <div
                className="w-1.5 min-h-[2.75rem] shrink-0 rounded-full self-stretch sm:min-h-[3rem]"
                style={{ backgroundColor: theme.accent }}
                aria-hidden
              />
              <h2
                className="min-w-0 flex-1 text-base font-semibold tracking-tight sm:text-lg"
                style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
              >
                Farmer Submissions
              </h2>
              <span
                className="shrink-0 text-lg font-bold tabular-nums tracking-tight sm:text-xl"
                style={{ color: theme.accent }}
              >
                {loading
                  ? "…"
                  : `${BIODIGESTER_HEADLINE_UNITS.toLocaleString()} UNITS INSTALLED`}
              </span>
            </div>
            <p className="text-sm leading-relaxed pl-1" style={{ color: theme.inkMuted }}>
              Map and charts below use{" "}
              <span className="font-medium" style={{ color: theme.ink }}>
                {loading && combinedTableRecordCount == null
                  ? "…"
                  : combinedTableRecordCount != null
                    ? `${combinedTableRecordCount.toLocaleString()} records`
                    : "—"}
              </span>{" "}
              in Andhra Pradesh, Karnataka, Odisha and {RAJ_REGION} (merged biodigester tables, including{" "}
              {RAJ_REGION.toLowerCase()} installations).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <VarriAnalyticsPieCard
              title="State wise Farmer"
              titleCount={!loading ? stateRecordsHeadline : undefined}
              subtitle=""
              data={statePieData}
              fills={statePieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Districts Wise"
              titleCount={!loading ? districtRecordsHeadline : undefined}
              subtitle=""
              data={districtPieData}
              fills={districtPieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Mandals / Talukas Wise"
              titleCount={!loading ? mandalRecordsHeadline : undefined}
              subtitle=""
              data={mandalPieData}
              fills={mandalPieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Farmer submissions"
              titleCount={!loading ? statusRecordsHeadline : undefined}
              subtitle=""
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
