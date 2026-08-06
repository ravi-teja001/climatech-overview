import React, { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { VarriAnalyticsPieCard } from "@/components/VarriAnalyticsPieCard";
import { ArrowLeft, Factory, Map } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import {
  BIO_GAS_RAJASTHAN_TOTAL,
  BIO_GAS_RAJASTHAN_META,
  BIO_GAS_RAJASTHAN_BY_DISTRICT,
  BIO_GAS_RAJASTHAN_BY_INSTALLER,
  BIO_GAS_RAJASTHAN_BY_BLOCK,
  BIO_GAS_TELANGANA_INSIGHTS_KPI_ROWS,
  BIO_GAS_TELANGANA_OVERVIEW,
  BIO_GAS_TELANGANA_SINGLE_SITE_NAME,
  BIO_GAS_INSIGHTS_TELANGANA_STATE_KEY,
  BIO_GAS_INSIGHTS_TELANGANA_REGION,
} from "@/data/bioGasRajasthanStatic";

const PIE_RAMP = [
  "#FFF7ED",
  "#FFEDD5",
  "#FED7AA",
  "#FDBA74",
  "#FB923C",
  "#F97316",
  "#EA580C",
  "#C2410C",
  "#9A3412",
  "#7C2D12",
];

function fillsByAscendingValues(data, ramp = PIE_RAMP) {
  const n = data.length;
  if (!n) return [];
  const order = data.map((_, i) => i).sort((a, b) => data[a].value - data[b].value);
  const fills = new Array(n);
  order.forEach((dataIdx, rank) => {
    fills[dataIdx] = ramp[Math.min(rank, ramp.length - 1)];
  });
  return fills;
}

/** Telangana Bio-Gas insights pie — light → deep green (Varri-adjacent). */
const TS_KPI_PIE_RAMP = [
  "#ECFDF5",
  "#D1FAE5",
  "#A7F3D0",
  "#6EE7B7",
  "#34D399",
  "#10B981",
  "#059669",
  "#047857",
  "#065F46",
];

function useTelanganaInsightsRoute() {
  const location = useLocation();
  return useMemo(() => {
    const q = new URLSearchParams(location.search || "").get("region");
    if (q === BIO_GAS_INSIGHTS_TELANGANA_REGION) return true;
    return location.state?.[BIO_GAS_INSIGHTS_TELANGANA_STATE_KEY] === BIO_GAS_INSIGHTS_TELANGANA_REGION;
  }, [location.search, location.state]);
}

const BioGasRajasthanInsights = () => {
  const navigate = useNavigate();
  const isTelanganaInsights = useTelanganaInsightsRoute();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { isLoggedIn } = React.useContext(AuthContext);

  const theme = useMemo(
    () =>
      isDark
        ? {
            pageBg: "#0c0a09",
            headerBg: "rgba(41, 24, 12, 0.96)",
            ink: "#FFEDD5",
            inkMuted: "#D6C4B4",
            border: "#5C3D26",
            accent: "#F97316",
            accentSoft: "rgba(249, 115, 22, 0.18)",
            cardShadow: "0 10px 30px rgba(0,0,0,0.45)",
            analyticsBg: "#431407",
            analyticsSubtitle: "#FED7AA",
            analyticsAccent: "#FB923C",
          }
        : {
            pageBg: "#FFFBF5",
            headerBg: "rgba(255, 255, 255, 0.92)",
            ink: "#431407",
            inkMuted: "#7C2D12",
            border: "#FED7AA",
            accent: "#EA580C",
            accentSoft: "rgba(234, 88, 12, 0.15)",
            cardShadow: "0 8px 26px rgba(124,45,18,0.12)",
            analyticsBg: "#431407",
            analyticsSubtitle: "#FFEDD5",
            analyticsAccent: "#FB923C",
          },
    [isDark],
  );

  const tsTheme = useMemo(
    () =>
      isDark
        ? {
            pageBg: "#0a1612",
            headerBg: "rgba(15, 36, 28, 0.96)",
            ink: "#f8fafc",
            inkMuted: "#9FC0AF",
            border: "rgba(212, 165, 116, 0.45)",
            accent: "#d4a574",
            accentSoft: "rgba(212, 165, 116, 0.14)",
            pieCardBg: "#071a14",
            pieSubtitle: "#9FC0AF",
            pieAccent: "#d4a574",
          }
        : {
            pageBg: "#ecf8f3",
            headerBg: "rgba(255, 255, 255, 0.94)",
            ink: "#123220",
            inkMuted: "#3d5c4f",
            border: "rgba(180, 83, 9, 0.35)",
            accent: "#b45309",
            accentSoft: "rgba(180, 83, 9, 0.12)",
            pieCardBg: "#0f291f",
            pieSubtitle: "#D1FAE5",
            pieAccent: "#FDBA74",
          },
    [isDark],
  );

  /** Pie slice weight = headline value; legend shows metric + number (units in label where helpful). */
  const telanganaPieData = useMemo(
    () =>
      BIO_GAS_TELANGANA_INSIGHTS_KPI_ROWS.map((row) => {
        const v = Number(String(row.value).replace(/,/g, ""));
        const unit = String(row.unit || "").trim();
        const name =
          row.label === "Units of Capacity" && unit
            ? `${row.label} (${row.value} · ${unit})`
            : unit
              ? `${row.label} (${unit})`
              : row.label;
        return {
          name,
          value: Number.isFinite(v) && v >= 0 ? v : 0,
        };
      }),
    [],
  );

  const telanganaPieFills = useMemo(
    () => fillsByAscendingValues(telanganaPieData, TS_KPI_PIE_RAMP),
    [telanganaPieData],
  );

  const districtPie = useMemo(
    () => BIO_GAS_RAJASTHAN_BY_DISTRICT.map((r) => ({ name: r.name, value: r.value })),
    [],
  );
  const installerPie = useMemo(
    () => BIO_GAS_RAJASTHAN_BY_INSTALLER.map((r) => ({ name: r.name, value: r.value })),
    [],
  );
  const blockPie = useMemo(
    () => BIO_GAS_RAJASTHAN_BY_BLOCK.map((r) => ({ name: r.name, value: r.value })),
    [],
  );

  const districtFills = useMemo(() => fillsByAscendingValues(districtPie), [districtPie]);
  const installerFills = useMemo(() => fillsByAscendingValues(installerPie), [installerPie]);
  const blockFills = useMemo(() => fillsByAscendingValues(blockPie), [blockPie]);

  if (!isLoggedIn) return null;

  const openTelanganaMap = () =>
    navigate("/biogas-map", { state: { bioGasMapRegion: BIO_GAS_INSIGHTS_TELANGANA_REGION } });

  if (isTelanganaInsights) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: tsTheme.pageBg }} data-testid="bio-gas-rajasthan-insights">
        <header
          className="sticky top-0 z-50 border-b backdrop-blur-md"
          style={{ borderColor: tsTheme.border, backgroundColor: tsTheme.headerBg }}
        >
          <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                className="rounded-xl transition-colors"
                style={{ color: tsTheme.ink }}
                onClick={() => navigate("/dashboard")}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
              <div className="h-8 w-px hidden sm:block" style={{ backgroundColor: tsTheme.border }} />
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center ring-1 shadow-sm"
                  style={{
                    backgroundColor: tsTheme.accentSoft,
                    boxShadow: "0 6px 20px rgba(0,0,0,0.2)",
                    borderColor: tsTheme.border,
                  }}
                >
                  <Factory className="w-6 h-6" style={{ color: tsTheme.accent }} />
                </div>
                <div>
                  <h1
                    className="font-bold text-xl tracking-tight"
                    style={{ fontFamily: "Manrope, sans-serif", color: tsTheme.ink }}
                  >
                    Bio-Gas
                  </h1>
                  <p className="text-xs mt-0.5" style={{ color: tsTheme.inkMuted }}>
                    Household digesters · {BIO_GAS_TELANGANA_SINGLE_SITE_NAME},{" "}
                    {BIO_GAS_TELANGANA_OVERVIEW.state}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <Button
                className="rounded-xl text-white shadow-md border transition-all hover:brightness-110 active:brightness-95"
                style={{
                  backgroundColor: "#059669",
                  borderColor: "rgba(255,255,255,0.2)",
                }}
                onClick={openTelanganaMap}
              >
                <Map className="w-4 h-4 mr-2" />
                Open map
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-10">
          <VarriAnalyticsPieCard
            title="Shamirpet"
            titleCount={telanganaPieData.length}
            titleCountSuffix=" KPIs"
            subtitle="Program metrics · slice size follows headline values (mixed units — visual mix only). Hover slices for detail."
            data={telanganaPieData}
            fills={telanganaPieFills}
            loading={false}
            analyticsBg={tsTheme.pieCardBg}
            analyticsSubtitle={tsTheme.pieSubtitle}
            analyticsAccent={tsTheme.pieAccent}
            fullWidthRow
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: theme.pageBg }} data-testid="bio-gas-rajasthan-insights">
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
                className="w-11 h-11 rounded-xl flex items-center justify-center ring-1 shadow-sm ring-orange-200/40"
                style={{
                  backgroundColor: theme.accentSoft,
                  boxShadow: theme.cardShadow,
                }}
              >
                <Factory className="w-6 h-6" style={{ color: theme.accent }} />
              </div>
              <div>
                <h1
                  className="font-bold text-xl tracking-tight"
                  style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
                >
                  {BIO_GAS_RAJASTHAN_META.label}
                </h1>
                <p className="text-xs mt-0.5" style={{ color: theme.inkMuted }}>
                  {BIO_GAS_RAJASTHAN_META.subtitle} · {BIO_GAS_RAJASTHAN_META.region}
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              className="rounded-xl text-white shadow-md border-0 transition-all hover:brightness-110 active:brightness-95"
              style={{ backgroundColor: theme.accent }}
              onClick={() => navigate("/biogas-map")}
            >
              <Map className="w-4 h-4 mr-2" />
              Open map
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10">
        <section className="space-y-5">
          <div
            className="flex flex-wrap items-center gap-4 rounded-xl border px-4 py-3.5 sm:gap-5 sm:px-5 sm:py-4"
            style={{
              backgroundColor: isDark ? "rgba(67, 20, 7, 0.45)" : "#FFF7ED",
              borderColor: isDark ? theme.border : "#FDBA74",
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
              Installations overview
            </h2>
            <span
              className="shrink-0 text-lg font-bold tabular-nums tracking-tight sm:text-xl"
              style={{ color: theme.accent }}
            >
              {BIO_GAS_RAJASTHAN_TOTAL.toLocaleString()} units
            </span>
          </div>
          <p className="text-sm leading-relaxed pl-1" style={{ color: theme.inkMuted }}>
            Charts use a program dataset ({BIO_GAS_RAJASTHAN_TOTAL.toLocaleString()} completed
            installations). No tabular farmer list is shown here — use the map for geography.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <VarriAnalyticsPieCard
              title="District wise"
              titleCount={BIO_GAS_RAJASTHAN_TOTAL}
              subtitle=""
              data={districtPie}
              fills={districtFills}
              loading={false}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Installer wise"
              titleCount={BIO_GAS_RAJASTHAN_TOTAL}
              subtitle=""
              data={installerPie}
              fills={installerFills}
              loading={false}
              analyticsBg={theme.analyticsBg}
              analyticsSubtitle={theme.analyticsSubtitle}
              analyticsAccent={theme.analyticsAccent}
            />
            <div className="md:col-span-2">
              <VarriAnalyticsPieCard
                title="Block wise"
                titleCount={BIO_GAS_RAJASTHAN_TOTAL}
                subtitle="Top blocks + other"
                data={blockPie}
                fills={blockFills}
                loading={false}
                analyticsBg={theme.analyticsBg}
                analyticsSubtitle={theme.analyticsSubtitle}
                analyticsAccent={theme.analyticsAccent}
                fullWidthRow
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default BioGasRajasthanInsights;
