import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { VarriAnalyticsPieCard } from "@/components/VarriAnalyticsPieCard";
import { ArrowLeft, Flame, Map as MapIcon } from "lucide-react";
import {
  getBiocharOverviewStats,
  getBiocharTempUploadOverviewStats,
  PROJECT_TYPES,
  BIOCHAR_STOCK_SUBDISTRICTS,
} from "@/data/supabaseApi";
import ThemeToggle from "@/components/ThemeToggle";

const BIOCHAR_PIE_RAMP = [
  "#FEF8EE",
  "#FDEFD7",
  "#FADCAE",
  "#F8C887",
  "#F39E44",
  "#EF8220",
  "#E16815",
  "#BA4F14",
  "#943F18",
  "#783516",
];

function fillsByAscendingValues(data, ramp = BIOCHAR_PIE_RAMP) {
  const n = data.length;
  if (!n) return [];
  const order = data.map((_, i) => i).sort((a, b) => data[a].value - data[b].value);
  const fills = new Array(n);
  order.forEach((dataIdx, rank) => {
    fills[dataIdx] = ramp[Math.min(rank, ramp.length - 1)];
  });
  return fills;
}

/** Omitted from overview district / sub-district charts only (data still in API/cache). */
const BIOCHAR_OVERVIEW_DISTRICT_EXCLUDE = new Set(["Hyderabad, Telangana"]);
const BIOCHAR_OVERVIEW_SUBDISTRICT_EXCLUDE = new Set(["Gachibowli, Hyderabad"]);

/** Match source labels case-insensitively; spaces → underscores (e.g. "Chilli stalks" → chilli_stalks). */
const normBiocharSourceChartKey = (name) =>
  String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");
const BIOCHAR_OVERVIEW_SOURCE_EXCLUDE_KEYS = new Set(["chilli_stalks"]);

const BiocharInsights = () => {
  const BIOCHAR_OVERVIEW_CACHE_KEY = "agrigeo.biochar.overview.v1";
  const BIOCHAR_TEMP_UPLOAD_CACHE_KEY = "agrigeo.biochar.tempUpload.v1";
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { isLoggedIn } = React.useContext(AuthContext);

  const [stateRows, setStateRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIOCHAR_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.stateRows) ? parsed.stateRows : [];
    } catch {
      return [];
    }
  });
  const [districtRows, setDistrictRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIOCHAR_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.districtRows) ? parsed.districtRows : [];
    } catch {
      return [];
    }
  });
  const [subDistrictRows, setSubDistrictRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIOCHAR_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.subDistrictRows) ? parsed.subDistrictRows : [];
    } catch {
      return [];
    }
  });
  const [sourceRows, setSourceRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIOCHAR_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.sourceRows) ? parsed.sourceRows : [];
    } catch {
      return [];
    }
  });
  const [stockPointRows, setStockPointRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIOCHAR_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.stockPointRows) ? parsed.stockPointRows : [];
    } catch {
      return [];
    }
  });
  const [totalNetWeightTon, setTotalNetWeightTon] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIOCHAR_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const n = Number(parsed?.totalNetWeightTon);
      return Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  });
  const [tempUploadStateRows, setTempUploadStateRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIOCHAR_TEMP_UPLOAD_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.stateRows) ? parsed.stateRows : [];
    } catch {
      return [];
    }
  });
  const [tempUploadTotalNetWeightTon, setTempUploadTotalNetWeightTon] = useState(() => {
    try {
      const raw = window.localStorage.getItem(BIOCHAR_TEMP_UPLOAD_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      const n = Number(parsed?.totalNetWeightTon);
      return Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  });

  const hasCachedData =
    stateRows.length > 0 ||
    districtRows.length > 0 ||
    subDistrictRows.length > 0 ||
    stockPointRows.length > 0 ||
    sourceRows.length > 0;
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
        const overview = await getBiocharOverviewStats();
        console.info("[BiocharInsights] overview totals", {
          totalRecords: overview?.totalRecords ?? 0,
          totalNetWeightTon: overview?.totalNetWeightTon ?? 0,
          stateRows: overview?.stateRows?.length ?? 0,
          districtRows: overview?.districtRows?.length ?? 0,
          subDistrictRows: overview?.subDistrictRows?.length ?? 0,
          stockPointRows: overview?.stockPointRows?.length ?? 0,
          sourceRows: overview?.sourceRows?.length ?? 0,
        });
        if (cancelled) return;
        setStateRows(overview.stateRows || []);
        setDistrictRows(overview.districtRows || []);
        setSubDistrictRows(overview.subDistrictRows || []);
        setStockPointRows(overview.stockPointRows || []);
        setSourceRows(overview.sourceRows || []);
        const ton = overview.totalNetWeightTon;
        setTotalNetWeightTon(ton != null && Number.isFinite(Number(ton)) ? Number(ton) : null);
        try {
          window.localStorage.setItem(
            BIOCHAR_OVERVIEW_CACHE_KEY,
            JSON.stringify({
              stateRows: overview.stateRows || [],
              districtRows: overview.districtRows || [],
              subDistrictRows: overview.subDistrictRows || [],
              stockPointRows: overview.stockPointRows || [],
              sourceRows: overview.sourceRows || [],
              totalNetWeightTon: ton != null && Number.isFinite(Number(ton)) ? Number(ton) : null,
            }),
          );
        } catch {
          // Ignore localStorage failures.
        }
      } catch (e) {
        console.error(e);
      }

      try {
        const tempUp = await getBiocharTempUploadOverviewStats();
        if (cancelled) return;
        setTempUploadStateRows(tempUp.stateRows || []);
        const tempTon = tempUp.totalNetWeightTon;
        setTempUploadTotalNetWeightTon(
          tempTon != null && Number.isFinite(Number(tempTon)) ? Number(tempTon) : null,
        );
        try {
          window.localStorage.setItem(
            BIOCHAR_TEMP_UPLOAD_CACHE_KEY,
            JSON.stringify({
              stateRows: tempUp.stateRows || [],
              totalNetWeightTon:
                tempTon != null && Number.isFinite(Number(tempTon)) ? Number(tempTon) : null,
            }),
          );
        } catch {
          // Ignore localStorage failures.
        }
      } catch (e) {
        console.warn("[BiocharInsights] temp upload overview", e);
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
    () =>
      districtRows
        .filter((r) => !BIOCHAR_OVERVIEW_DISTRICT_EXCLUDE.has(String(r.name || "").trim()))
        .slice(0, 8)
        .map((r) => ({ name: r.name, value: r.records || 0 })),
    [districtRows],
  );
  const subDistrictPieData = useMemo(
    () =>
      BIOCHAR_STOCK_SUBDISTRICTS.map(({ key, label }) => {
        const r = stockPointRows.find((x) => String(x?.key || "").trim().toLowerCase() === key);
        return { name: label, value: Number(r?.records || 0) };
      }),
    [stockPointRows],
  );
  const sourcePieData = useMemo(
    () =>
      sourceRows
        .filter((r) => !BIOCHAR_OVERVIEW_SOURCE_EXCLUDE_KEYS.has(normBiocharSourceChartKey(r.name)))
        .slice(0, 8)
        .map((r) => ({ name: r.name, value: r.records || 0 })),
    [sourceRows],
  );
  const tempUploadPieData = useMemo(
    () =>
      tempUploadStateRows.slice(0, 8).map((r) => ({ name: r.name, value: r.records || 0 })),
    [tempUploadStateRows],
  );

  const statePieFills = useMemo(() => fillsByAscendingValues(statePieData), [statePieData]);
  const districtPieFills = useMemo(() => fillsByAscendingValues(districtPieData), [districtPieData]);
  const subDistrictPieFills = useMemo(
    () => fillsByAscendingValues(subDistrictPieData),
    [subDistrictPieData],
  );
  const sourcePieFills = useMemo(() => fillsByAscendingValues(sourcePieData), [sourcePieData]);
  const tempUploadPieFills = useMemo(
    () => fillsByAscendingValues(tempUploadPieData),
    [tempUploadPieData],
  );

  const biocharHeadlineTotalNetWeight = useMemo(() => {
    if (totalNetWeightTon != null && Number.isFinite(Number(totalNetWeightTon))) {
      return Number(totalNetWeightTon);
    }
    return stateRows.reduce((s, r) => s + Number(r.records || 0), 0);
  }, [totalNetWeightTon, stateRows]);

  const biocharHeadlineDistrictTons = useMemo(
    () =>
      districtRows
        .filter((r) => !BIOCHAR_OVERVIEW_DISTRICT_EXCLUDE.has(String(r.name || "").trim()))
        .reduce((s, r) => s + Number(r.records || 0), 0),
    [districtRows],
  );

  const biocharHeadlineSubDistrictTons = useMemo(
    () => subDistrictPieData.reduce((s, r) => s + Number(r.value || 0), 0),
    [subDistrictPieData],
  );

  const biocharHeadlineSourceTons = useMemo(
    () =>
      sourceRows
        .filter((r) => !BIOCHAR_OVERVIEW_SOURCE_EXCLUDE_KEYS.has(normBiocharSourceChartKey(r.name)))
        .reduce((s, r) => s + Number(r.records || 0), 0),
    [sourceRows],
  );

  const biocharHeadlineTempUploadTons = useMemo(() => {
    if (tempUploadTotalNetWeightTon != null && Number.isFinite(Number(tempUploadTotalNetWeightTon))) {
      return Number(tempUploadTotalNetWeightTon);
    }
    return tempUploadStateRows.reduce((s, r) => s + Number(r.records || 0), 0);
  }, [tempUploadTotalNetWeightTon, tempUploadStateRows]);

  useEffect(() => {
    console.info("[BiocharInsights] render data", {
      loading,
      stateRows: stateRows.length,
      districtRows: districtRows.length,
      subDistrictRows: subDistrictRows.length,
      sourceRows: sourceRows.length,
      tempUploadStateRows: tempUploadStateRows.length,
      statePieData: statePieData.length,
      districtPieData: districtPieData.length,
      subDistrictPieData: subDistrictPieData.length,
      sourcePieData: sourcePieData.length,
      tempUploadPieData: tempUploadPieData.length,
    });
  }, [
    loading,
    stateRows.length,
    districtRows.length,
    subDistrictRows.length,
    stockPointRows.length,
    sourceRows.length,
    tempUploadStateRows.length,
    statePieData.length,
    districtPieData.length,
    subDistrictPieData.length,
    sourcePieData.length,
    tempUploadPieData.length,
  ]);

  const theme = useMemo(
    () =>
      isDark
        ? {
            pageBg: "#050403",
            headerBg: "rgba(42, 16, 8, 0.96)",
            ink: "#FDEFD7",
            inkMuted: "#D8BFA2",
            border: "#4A2415",
            forest: "#EF8220",
            forestSoft: "rgba(239, 130, 32, 0.2)",
            cardShadow: "0 10px 30px rgba(0,0,0,0.4)",
            analyticsBg: "#2A1008",
            analyticsSubtitle: "#E8CBA8",
            analyticsAccent: "#EF8220",
          }
        : {
            pageBg: "#FAF9F7",
            headerBg: "rgba(255, 255, 255, 0.9)",
            ink: "#40190A",
            inkMuted: "#783516",
            border: "#EDE7DE",
            forest: "#E16815",
            forestSoft: "rgba(225, 104, 21, 0.18)",
            cardShadow: "0 8px 26px rgba(120,53,22,0.15)",
            analyticsBg: "#40190A",
            analyticsSubtitle: "#FDEFD7",
            analyticsAccent: "#F39E44",
          },
    [isDark],
  );
  const cfg = PROJECT_TYPES.biochar;

  if (!isLoggedIn) return null;

  return (
    <div className="min-h-screen" style={{ backgroundColor: theme.pageBg }} data-testid="biochar-insights">
      <header
        className="sticky top-0 z-50 border-b backdrop-blur-md"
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
                className="w-11 h-11 rounded-xl flex items-center justify-center ring-1 shadow-sm ring-[#dce8e0]"
                style={{
                  backgroundColor: theme.forestSoft,
                  boxShadow: theme.cardShadow,
                }}
              >
                <Flame className="w-6 h-6" style={{ color: theme.forest }} />
              </div>
              <div>
                <h1
                  className="font-bold text-xl tracking-tight"
                  style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
                >
                  Biochar overview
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
              style={{ backgroundColor: theme.forest }}
              onClick={() => navigate("/map/biochar")}
            >
              <MapIcon className="w-4 h-4 mr-2" />
              Open map
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <section className="space-y-5">
          <div className="border-l-4 pl-5 py-0.5" style={{ borderColor: theme.forest }}>
            <h2
              className="text-xl font-semibold tracking-tight flex flex-wrap items-baseline gap-3"
              style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
            >
              <span>Total Collected Biomass</span>
              <span className="text-lg font-bold tabular-nums" style={{ color: theme.forest }}>
                {Number(biocharHeadlineTotalNetWeight || 0).toLocaleString()} TONS
              </span>
            </h2>
            <p className="text-sm mt-1.5 leading-relaxed" style={{ color: theme.inkMuted }}>
             
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <VarriAnalyticsPieCard
              title="Total Net Weight"
              titleCount={!loading || stateRows.length > 0 ? biocharHeadlineTotalNetWeight : undefined}
              titleCountSuffix=" T"
              subtitle="Raw biomass procurement net weight collected by state (tons)"
              data={statePieData}
              fills={statePieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
            />
            {/* <VarriAnalyticsPieCard
              title="Temp upload (staging)"
              titleCount={
                !loading || tempUploadStateRows.length > 0 ? biocharHeadlineTempUploadTons : undefined
              }
              titleCountSuffix=" T"
              subtitle="Net weight from temp_upload API by state (tons), separate from procurement totals"
              data={tempUploadPieData}
              fills={tempUploadPieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
            /> */}
            <VarriAnalyticsPieCard
              title="Top Districts"
              titleCount={!loading || districtRows.length > 0 ? biocharHeadlineDistrictTons : undefined}
              titleCountSuffix=" T"
              subtitle="Highest net-weight districts across the biochar dataset"
              data={districtPieData}
              fills={districtPieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
            />
            <VarriAnalyticsPieCard
              title="Clusters Wise"
              titleCount={!loading || subDistrictRows.length > 0 ? biocharHeadlineSubDistrictTons : undefined}
              titleCountSuffix=" T"
              subtitle="Four procurement stock points: Muthyalampadu, Madinapadu, Tanged, Mellacheruvu (tons)"
              data={subDistrictPieData}
              fills={subDistrictPieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
            />
            <VarriAnalyticsPieCard
              title="Source of Biomass"
              titleCount={!loading || sourceRows.length > 0 ? biocharHeadlineSourceTons : undefined}
              titleCountSuffix=" T"
              subtitle="Net weight contribution by biomass source category"
              data={sourcePieData}
              fills={sourcePieFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
            />
          </div>
        </section>

        <div className="flex justify-center pb-10 pt-14">
          <Button
            size="lg"
            className="rounded-xl px-10 text-white shadow-lg border-0 transition-all hover:brightness-110 active:brightness-95"
            style={{ backgroundColor: theme.forest }}
            onClick={() => navigate("/map/biochar")}
          >
            <MapIcon className="w-5 h-5 mr-2" />
            Continue to map
          </Button>
        </div>
      </main>
    </div>
  );
};

export default BiocharInsights;
