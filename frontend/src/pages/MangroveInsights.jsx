import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { VarriAnalyticsPieCard } from "@/components/VarriAnalyticsPieCard";
import { ArrowLeft, Map, Waves } from "lucide-react";
import { MANGROVE_OVERVIEW } from "@/theme/mangroveOverviewTheme";
import ThemeToggle from "@/components/ThemeToggle";
import { MANGROVES_RECORDS } from "@/data/mangrovesDataset";
import {
  mangrovePieByDistrict,
  mangrovePieByBlock,
  mangrovePieMappingStatus,
  mangrovePiePlotsByDistrict,
} from "@/data/mangrovesAnalytics";
import { MANGROVE_PUBLISHED_KPIS } from "@/data/mangrovePublishedKpis";

const PIE_RAMP = MANGROVE_OVERVIEW.pieTealRamp;

function fillsByAscendingValues(data, ramp = PIE_RAMP) {
  const n = data.length;
  if (!n) return [];
  const order = data
    .map((_, i) => i)
    .sort((a, b) => data[a].value - data[b].value);
  const fills = new Array(n);
  order.forEach((dataIdx, rank) => {
    fills[dataIdx] = ramp[Math.min(rank, ramp.length - 1)];
  });
  return fills;
}

const MangroveInsights = () => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { isLoggedIn } = React.useContext(AuthContext);

  const districtPie = useMemo(() => mangrovePieByDistrict(MANGROVES_RECORDS), []);
  const blockPie = useMemo(() => mangrovePieByBlock(MANGROVES_RECORDS), []);
  const statusPie = useMemo(() => mangrovePieMappingStatus(MANGROVES_RECORDS), []);
  const plotsDistrictPie = useMemo(() => mangrovePiePlotsByDistrict(MANGROVES_RECORDS), []);

  const districtFills = useMemo(() => fillsByAscendingValues(districtPie), [districtPie]);
  const blockFills = useMemo(() => fillsByAscendingValues(blockPie), [blockPie]);
  const statusFills = useMemo(() => fillsByAscendingValues(statusPie), [statusPie]);
  const plotsDistFills = useMemo(() => fillsByAscendingValues(plotsDistrictPie), [plotsDistrictPie]);

  const districtTotal = useMemo(
    () => districtPie.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [districtPie],
  );
  const blockTotal = useMemo(
    () => blockPie.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [blockPie],
  );
  const statusTotal = useMemo(
    () => statusPie.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [statusPie],
  );
  const plotsDistTotal = useMemo(
    () => plotsDistrictPie.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [plotsDistrictPie],
  );

  const theme = useMemo(
    () =>
      isDark
        ? {
            ...MANGROVE_OVERVIEW,
            pageBg: "#071318",
            ink: "#E0F7FA",
            inkMuted: "#8FB8C4",
            border: "#1E3A45",
            borderStrong: "#2D4D5A",
          }
        : MANGROVE_OVERVIEW,
    [isDark],
  );

  const openMap = () => navigate("/map/mangroves");

  if (!isLoggedIn) return null;

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: theme.pageBg }}
      data-testid="mangrove-insights"
    >
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur-md ${
          isDark ? "bg-[#0a1a20]/92" : "bg-white/90"
        }`}
        style={{ borderColor: theme.border }}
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
            <div
              className="h-8 w-px hidden sm:block"
              style={{ backgroundColor: theme.border }}
            />
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center ring-1 shadow-sm"
                style={{
                  backgroundColor: theme.accentSoft,
                  borderColor: theme.border,
                  boxShadow: theme.cardShadow,
                }}
              >
                <Waves className="w-6 h-6" style={{ color: theme.accent }} />
              </div>
              <div>
                <h1
                  className="font-bold text-xl tracking-tight"
                  style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
                >
                  Mangroves overview
                </h1>
                <p className="text-xs mt-0.5" style={{ color: theme.inkMuted }}>
                  Coastal restoration · Odisha pilot sites
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              className="rounded-xl text-white shadow-md border-0 transition-all hover:brightness-110 active:brightness-95"
              style={{ backgroundColor: theme.accent }}
              onClick={openMap}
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
              <span>Program headline</span>
              <span className="text-lg font-bold tabular-nums" style={{ color: theme.accent }}>
                {MANGROVE_PUBLISHED_KPIS.programAreaAcres.toLocaleString()} acres
              </span>
              <span className="text-base font-semibold text-slate-600 dark:text-slate-400">
                · {MANGROVE_PUBLISHED_KPIS.mappedSites.toLocaleString()} mapped sites ·{" "}
                {MANGROVE_PUBLISHED_KPIS.totalPlots.toLocaleString()} plots
              </span>
            </h2>
            <p className="text-sm mt-2 leading-relaxed" style={{ color: theme.inkMuted }}>
              <span className="font-semibold text-[#0c4a6e] dark:text-[#99f6e4]">
                {MANGROVE_PUBLISHED_KPIS.farmers.toLocaleString()}
              </span>{" "}
              farmers ·{" "}
              <span className="font-semibold text-[#0c4a6e] dark:text-[#99f6e4]">
                {MANGROVE_PUBLISHED_KPIS.villages.toLocaleString()}
              </span>{" "}
              villages · {MANGROVE_PUBLISHED_KPIS.plantationsPerHa} ·{" "}
              <span className="font-bold" style={{ color: theme.ink }}>
                {MANGROVE_PUBLISHED_KPIS.emissionReduction}
              </span>
            </p>
            <p className="text-xs mt-1.5 leading-relaxed" style={{ color: theme.inkMuted }}>
              Restoration (stated):{" "}
              {MANGROVE_PUBLISHED_KPIS.restorationAreaAcres.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{" "}
              acres · India hub outer buffer {MANGROVE_PUBLISHED_KPIS.outerBufferKm} km. Pie charts below use
              the static extract (Balasore & Jagatsinghpur); replace with API when available.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <VarriAnalyticsPieCard
              title="Sites by district"
              titleCount={districtPie.length > 0 ? districtTotal : undefined}
              subtitle=""
              data={districtPie}
              fills={districtFills}
              loading={false}
              analyticsBg={MANGROVE_OVERVIEW.analyticsBg}
              analyticsSubtitle={MANGROVE_OVERVIEW.analyticsSubtitle}
              analyticsAccent={MANGROVE_OVERVIEW.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Plots by district"
              titleCount={plotsDistrictPie.length > 0 ? plotsDistTotal : undefined}
              subtitle=""
              data={plotsDistrictPie}
              fills={plotsDistFills}
              loading={false}
              analyticsBg={MANGROVE_OVERVIEW.analyticsBg}
              analyticsSubtitle={MANGROVE_OVERVIEW.analyticsSubtitle}
              analyticsAccent={MANGROVE_OVERVIEW.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Sites by block / area"
              titleCount={blockPie.length > 0 ? blockTotal : undefined}
              subtitle=""
              data={blockPie}
              fills={blockFills}
              loading={false}
              analyticsBg={MANGROVE_OVERVIEW.analyticsBg}
              analyticsSubtitle={MANGROVE_OVERVIEW.analyticsSubtitle}
              analyticsAccent={MANGROVE_OVERVIEW.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Mapping status"
              titleCount={statusPie.length > 0 ? statusTotal : undefined}
              subtitle=""
              data={statusPie}
              fills={statusFills}
              loading={false}
              analyticsBg={MANGROVE_OVERVIEW.analyticsBg}
              analyticsSubtitle={MANGROVE_OVERVIEW.analyticsSubtitle}
              analyticsAccent={MANGROVE_OVERVIEW.analyticsAccent}
            />
          </div>
        </section>

        <div className="flex justify-center pb-10 pt-14">
          <Button
            size="lg"
            className="rounded-xl px-10 text-white shadow-lg border-0 transition-all hover:brightness-110 active:brightness-95"
            style={{ backgroundColor: theme.accent }}
            onClick={openMap}
          >
            <Map className="w-5 h-5 mr-2" />
            Continue to map
          </Button>
        </div>
      </main>
    </div>
  );
};

export default MangroveInsights;
