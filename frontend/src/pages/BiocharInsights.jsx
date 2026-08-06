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
  BIOCHAR_STAKEHOLDER_NET_WEIGHT_TONS,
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

/** Match source labels case-insensitively; spaces → underscores (e.g. "Chilli stalks" → chilli_stalks). */
const normBiocharSourceChartKey = (name) =>
  String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

/** Stakeholder headline total; slice values scale proportionally from API totals. */
const BIOCHAR_INSIGHTS_DISPLAY_TOTAL_TONS = BIOCHAR_STAKEHOLDER_NET_WEIGHT_TONS;

/** Fixed “Total Net Weight” state split when AP + Telangana both appear (sums to display total). */
const BIOCHAR_STATE_STAKEHOLDER_TS_T = 8521;
const BIOCHAR_STATE_STAKEHOLDER_AP_T =
  BIOCHAR_INSIGHTS_DISPLAY_TOTAL_TONS - BIOCHAR_STATE_STAKEHOLDER_TS_T;

const normBiocharStateChartKey = (name) =>
  String(name || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

function biocharStakeholderStatePieFromSlices(slices) {
  if (!Array.isArray(slices) || slices.length === 0) return null;
  let apName = null;
  let tsName = null;
  for (const s of slices) {
    const k = normBiocharStateChartKey(s.name);
    if (k === "andhra pradesh") apName = s.name;
    if (k === "telangana") tsName = s.name;
  }
  if (!apName || !tsName) return null;
  return [
    { name: apName, value: BIOCHAR_STATE_STAKEHOLDER_AP_T },
    { name: tsName, value: BIOCHAR_STATE_STAKEHOLDER_TS_T },
  ];
}

/** Fixed “Source of Biomass” split when both sources appear (sums to {@link BIOCHAR_INSIGHTS_DISPLAY_TOTAL_TONS}). */
const BIOCHAR_SOURCE_STAKEHOLDER_JULIFLORA_T = 330;
const BIOCHAR_SOURCE_STAKEHOLDER_COTTON_T =
  BIOCHAR_INSIGHTS_DISPLAY_TOTAL_TONS - BIOCHAR_SOURCE_STAKEHOLDER_JULIFLORA_T;

/**
 * If the chart includes cotton_stalks and juliflora, return two slices with stakeholder tons; else null.
 */
function biocharStakeholderSourcePieFromSlices(slices) {
  if (!Array.isArray(slices) || slices.length === 0) return null;
  let cottonName = null;
  let juliName = null;
  for (const s of slices) {
    const k = normBiocharSourceChartKey(s.name);
    if (k === "cotton_stalks") cottonName = s.name;
    if (k === "juliflora") juliName = s.name;
  }
  if (!cottonName || !juliName) return null;
  return [
    { name: cottonName, value: BIOCHAR_SOURCE_STAKEHOLDER_COTTON_T },
    { name: juliName, value: BIOCHAR_SOURCE_STAKEHOLDER_JULIFLORA_T },
  ];
}

/** Integer slice values that sum exactly to targetTotal (largest slice absorbs rounding drift). */
function scalePieSlicesToTotal(slices, targetTotal) {
  if (!Array.isArray(slices) || slices.length === 0) return slices;
  const t = Math.round(Number(targetTotal));
  if (!Number.isFinite(t) || t <= 0) return slices;
  const vals = slices.map((s) => Math.max(0, Number(s.value || 0)));
  const sum = vals.reduce((a, b) => a + b, 0);
  if (sum <= 0) return slices.map((s) => ({ ...s, value: 0 }));
  const rounded = vals.map((v) => Math.round((v / sum) * t));
  let drift = t - rounded.reduce((a, b) => a + b, 0);
  const maxIdx = rounded.reduce((best, v, i, arr) => (v > arr[best] ? i : best), 0);
  rounded[maxIdx] = Math.max(0, rounded[maxIdx] + drift);
  return slices.map((s, i) => ({ ...s, value: rounded[i] }));
}

/** Omitted from overview district / sub-district charts only (data still in API/cache). */
const BIOCHAR_OVERVIEW_DISTRICT_EXCLUDE = new Set(["Hyderabad, Telangana"]);
const BIOCHAR_OVERVIEW_SUBDISTRICT_EXCLUDE = new Set(["Gachibowli, Hyderabad"]);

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

  const biocharInsightsScaleK = useMemo(() => {
    const raw = biocharHeadlineTotalNetWeight;
    if (!raw || !Number.isFinite(raw) || raw <= 0) return null;
    return BIOCHAR_INSIGHTS_DISPLAY_TOTAL_TONS / raw;
  }, [biocharHeadlineTotalNetWeight]);

  const biocharHeadlineDisplayTons = useMemo(
    () => (biocharInsightsScaleK != null ? BIOCHAR_INSIGHTS_DISPLAY_TOTAL_TONS : null),
    [biocharInsightsScaleK],
  );

  const stateStakeholderFixed = useMemo(
    () => biocharStakeholderStatePieFromSlices(statePieData),
    [statePieData],
  );

  const statePieDisplay = useMemo(() => {
    if (biocharInsightsScaleK == null) return statePieData;
    if (stateStakeholderFixed) return stateStakeholderFixed;
    return scalePieSlicesToTotal(statePieData, BIOCHAR_INSIGHTS_DISPLAY_TOTAL_TONS);
  }, [statePieData, biocharInsightsScaleK, stateStakeholderFixed]);

  const districtPieDisplayTarget = useMemo(() => {
    if (biocharInsightsScaleK == null) return null;
    return Math.round(biocharHeadlineDistrictTons * biocharInsightsScaleK);
  }, [biocharHeadlineDistrictTons, biocharInsightsScaleK]);

  const districtPieDisplay = useMemo(() => {
    if (biocharInsightsScaleK == null) return districtPieData;
    const t = districtPieDisplayTarget;
    if (t == null || t <= 0) return districtPieData;
    return scalePieSlicesToTotal(districtPieData, t);
  }, [districtPieData, districtPieDisplayTarget, biocharInsightsScaleK]);

  const clusterPieDisplayTarget = useMemo(() => {
    if (biocharInsightsScaleK == null) return null;
    return Math.max(0, Math.round(biocharHeadlineSubDistrictTons * biocharInsightsScaleK));
  }, [biocharHeadlineSubDistrictTons, biocharInsightsScaleK]);

  const subDistrictPieDisplay = useMemo(() => {
    if (biocharInsightsScaleK == null) return subDistrictPieData;
    const t = clusterPieDisplayTarget;
    if (t == null || t <= 0) return subDistrictPieData;
    return scalePieSlicesToTotal(subDistrictPieData, t);
  }, [subDistrictPieData, clusterPieDisplayTarget, biocharInsightsScaleK]);

  const sourceStakeholderFixed = useMemo(
    () => biocharStakeholderSourcePieFromSlices(sourcePieData),
    [sourcePieData],
  );

  const sourcePieDisplayTarget = useMemo(() => {
    if (biocharInsightsScaleK == null) return null;
    if (sourceStakeholderFixed) return BIOCHAR_INSIGHTS_DISPLAY_TOTAL_TONS;
    return Math.max(0, Math.round(biocharHeadlineSourceTons * biocharInsightsScaleK));
  }, [biocharInsightsScaleK, sourceStakeholderFixed, biocharHeadlineSourceTons]);

  const sourcePieDisplay = useMemo(() => {
    if (biocharInsightsScaleK == null) return sourcePieData;
    if (sourceStakeholderFixed) return sourceStakeholderFixed;
    const t = sourcePieDisplayTarget;
    if (t == null || t <= 0) return sourcePieData;
    return scalePieSlicesToTotal(sourcePieData, t);
  }, [sourcePieData, sourcePieDisplayTarget, biocharInsightsScaleK, sourceStakeholderFixed]);

  const statePieDisplayFills = useMemo(
    () => fillsByAscendingValues(statePieDisplay),
    [statePieDisplay],
  );
  const districtPieDisplayFills = useMemo(
    () => fillsByAscendingValues(districtPieDisplay),
    [districtPieDisplay],
  );
  const subDistrictPieDisplayFills = useMemo(
    () => fillsByAscendingValues(subDistrictPieDisplay),
    [subDistrictPieDisplay],
  );
  const sourcePieDisplayFills = useMemo(
    () => fillsByAscendingValues(sourcePieDisplay),
    [sourcePieDisplay],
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
                <div className="flex flex-wrap items-center gap-2">
                  <h1
                    className="font-bold text-xl tracking-tight"
                    style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
                  >
                    Biochar overview
                  </h1>
                </div>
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
                {Number(
                  (biocharHeadlineDisplayTons ?? biocharHeadlineTotalNetWeight) || 0,
                ).toLocaleString()}{" "}
                TONS
              </span>
            </h2>
            <p className="text-sm mt-1.5 leading-relaxed" style={{ color: theme.inkMuted }}>
             
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <VarriAnalyticsPieCard
              title="Total Net Weight"
              titleCount={
                !loading || stateRows.length > 0
                  ? biocharHeadlineDisplayTons ?? biocharHeadlineTotalNetWeight
                  : undefined
              }
              titleCountSuffix=" T"
              subtitle=""
              data={statePieDisplay}
              fills={statePieDisplayFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
              showTooltip={false}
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
              titleCount={
                !loading || districtRows.length > 0
                  ? districtPieDisplayTarget ?? biocharHeadlineDistrictTons
                  : undefined
              }
              titleCountSuffix=" T"
              subtitle=""
              data={districtPieDisplay}
              fills={districtPieDisplayFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
              showTooltip={false}
            />
            <VarriAnalyticsPieCard
              title="Clusters Wise"
              titleCount={
                !loading || subDistrictRows.length > 0
                  ? clusterPieDisplayTarget ?? biocharHeadlineSubDistrictTons
                  : undefined
              }
              titleCountSuffix=" T"
              subtitle=""
              data={subDistrictPieDisplay}
              fills={subDistrictPieDisplayFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
              showTooltip={false}
            />
            <VarriAnalyticsPieCard
              title="Source of Biomass"
              titleCount={
                !loading || sourceRows.length > 0
                  ? sourcePieDisplayTarget ?? biocharHeadlineSourceTons
                  : undefined
              }
              titleCountSuffix=" T"
              subtitle=""
              data={sourcePieDisplay}
              fills={sourcePieDisplayFills}
              loading={loading}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
              valueSuffix=" T"
              showTooltip={false}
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
