import React, { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { VarriAnalyticsPieCard } from "@/components/VarriAnalyticsPieCard";
import { ArrowLeft, Map, Sparkles } from "lucide-react";
import { BIOCHAR_ARTISANAL_OVERVIEW } from "@/theme/biocharArtisanalOverviewTheme";
import ThemeToggle from "@/components/ThemeToggle";
import {
  artisanalPieByMandal,
  artisanalPieByCrop,
  artisanalPieMappingStatus,
  artisanalPieByAgent,
  getArtisanalDashboardMetrics,
} from "@/data/biocharArtisanalAnalytics";

const PIE_RAMP = BIOCHAR_ARTISANAL_OVERVIEW.pieCopperRamp;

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

const BiocharArtisanalInsights = () => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { isLoggedIn } = React.useContext(AuthContext);

  const mandalPie = useMemo(() => artisanalPieByMandal(), []);
  const cropPie = useMemo(() => artisanalPieByCrop(), []);
  const statusPie = useMemo(() => artisanalPieMappingStatus(), []);
  const agentPie = useMemo(() => artisanalPieByAgent(), []);
  const metrics = useMemo(() => getArtisanalDashboardMetrics(), []);

  const mandalFills = useMemo(() => fillsByAscendingValues(mandalPie), [mandalPie]);
  const cropFills = useMemo(() => fillsByAscendingValues(cropPie), [cropPie]);
  const statusFills = useMemo(() => fillsByAscendingValues(statusPie), [statusPie]);
  const agentFills = useMemo(() => fillsByAscendingValues(agentPie), [agentPie]);

  const mandalTotal = useMemo(
    () => mandalPie.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [mandalPie],
  );
  const cropTotal = useMemo(
    () => cropPie.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [cropPie],
  );
  const statusTotal = useMemo(
    () => statusPie.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [statusPie],
  );
  const agentTotal = useMemo(
    () => agentPie.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [agentPie],
  );

  const theme = useMemo(
    () =>
      isDark
        ? {
            ...BIOCHAR_ARTISANAL_OVERVIEW,
            pageBg: "#14100e",
            ink: "#F9F1E8",
            inkMuted: "#B8A69A",
            border: "#4A3428",
            borderStrong: "#6B4E3D",
          }
        : BIOCHAR_ARTISANAL_OVERVIEW,
    [isDark],
  );

  const openMap = () => navigate("/map/biochar-artisanal");

  if (!isLoggedIn) return null;

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: theme.pageBg }}
      data-testid="biochar-artisanal-insights"
    >
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur-md ${
          isDark ? "bg-[#1a1410]/92" : "bg-white/90"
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
                <Sparkles className="w-6 h-6" style={{ color: theme.accent }} />
              </div>
              <div>
                <h1
                  className="font-bold text-xl tracking-tight"
                  style={{ fontFamily: "Manrope, sans-serif", color: theme.ink }}
                >
                  Biochar · Artisanal overview
                </h1>
                <p className="text-xs mt-0.5" style={{ color: theme.inkMuted }}>
                  Vikarabad · field plots & crop extent (static extract)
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
              <span>Program footprint</span>
              <span className="text-lg font-bold tabular-nums" style={{ color: theme.accent }}>
                {metrics.farmers.toLocaleString()} farmers
              </span>
              <span className="text-base font-semibold text-slate-600 dark:text-slate-400">
                ·{" "}
                {metrics.cropAcres.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                crop acres (stated) · {metrics.plots.toLocaleString()} plots (rows)
              </span>
            </h2>
            <p className="text-sm mt-1.5 leading-relaxed" style={{ color: theme.inkMuted }}>
              Mapped area total (where reported):{" "}
              <span className="font-semibold tabular-nums" style={{ color: theme.ink }}>
                {metrics.mappedAcres.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{" "}
                acres
              </span>
              . Replace with live API when available; refresh JSON via{" "}
              <code className="text-xs opacity-90">scripts/build-biochar-artisanal-json.mjs</code>.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <VarriAnalyticsPieCard
              title="Farmers by mandal"
              titleCount={mandalPie.length > 0 ? mandalTotal : undefined}
              subtitle=""
              data={mandalPie}
              fills={mandalFills}
              loading={false}
              analyticsBg={BIOCHAR_ARTISANAL_OVERVIEW.analyticsBg}
              analyticsSubtitle={BIOCHAR_ARTISANAL_OVERVIEW.analyticsSubtitle}
              analyticsAccent={BIOCHAR_ARTISANAL_OVERVIEW.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Farmers by crop"
              titleCount={cropPie.length > 0 ? cropTotal : undefined}
              subtitle=""
              data={cropPie}
              fills={cropFills}
              loading={false}
              analyticsBg={BIOCHAR_ARTISANAL_OVERVIEW.analyticsBg}
              analyticsSubtitle={BIOCHAR_ARTISANAL_OVERVIEW.analyticsSubtitle}
              analyticsAccent={BIOCHAR_ARTISANAL_OVERVIEW.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Plot mapping status"
              titleCount={statusPie.length > 0 ? statusTotal : undefined}
              subtitle=""
              data={statusPie}
              fills={statusFills}
              loading={false}
              analyticsBg={BIOCHAR_ARTISANAL_OVERVIEW.analyticsBg}
              analyticsSubtitle={BIOCHAR_ARTISANAL_OVERVIEW.analyticsSubtitle}
              analyticsAccent={BIOCHAR_ARTISANAL_OVERVIEW.analyticsAccent}
            />
            <VarriAnalyticsPieCard
              title="Top agents (rows)"
              titleCount={agentPie.length > 0 ? agentTotal : undefined}
              subtitle=""
              data={agentPie}
              fills={agentFills}
              loading={false}
              analyticsBg={BIOCHAR_ARTISANAL_OVERVIEW.analyticsBg}
              analyticsSubtitle={BIOCHAR_ARTISANAL_OVERVIEW.analyticsSubtitle}
              analyticsAccent={BIOCHAR_ARTISANAL_OVERVIEW.analyticsAccent}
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

export default BiocharArtisanalInsights;
