import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { VarriAnalyticsPieCard } from "@/components/VarriAnalyticsPieCard";
import {
  ArrowLeft,
  Map,
  Wheat,
} from "lucide-react";
import {
  getVarriStatsByDistrict,
  getVarriStatsByMandal,
  getVarriStatsBySeason,
  getVarriUniqueVillageCountByDistrict,
  PROJECT_TYPES,
} from "@/data/supabaseApi";
import { VARRI_OVERVIEW } from "@/theme/varriOverviewTheme";
import ThemeToggle from "@/components/ThemeToggle";

const PIE_BLUE_RAMP = VARRI_OVERVIEW.pieBlueRamp;

function fillsByAscendingValues(data, ramp = PIE_BLUE_RAMP) {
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

const VarriInsights = () => {
  const VARRI_OVERVIEW_CACHE_KEY = "agrigeo.varri.overview.v3";
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { isLoggedIn } = React.useContext(AuthContext);
  const [districtRows, setDistrictRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(VARRI_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.districtRows) ? parsed.districtRows : [];
    } catch {
      return [];
    }
  });
  const [mandalSummary, setMandalSummary] = useState(() => {
    try {
      const raw = window.localStorage.getItem(VARRI_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.mandalSummary) ? parsed.mandalSummary : [];
    } catch {
      return [];
    }
  });
  const [seasonRows, setSeasonRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(VARRI_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.seasonRows) ? parsed.seasonRows : [];
    } catch {
      return [];
    }
  });
  const hasCachedData = districtRows.length > 0 || mandalSummary.length > 0 || seasonRows.length > 0;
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
        const districts = await getVarriStatsByDistrict();
        if (cancelled) return;
        const sorted = [...(districts || [])].sort(
          (a, b) => (b.total_projects || 0) - (a.total_projects || 0),
        );
        setDistrictRows(
          sorted.map((d) => ({
            name: d.district || d.name,
            records: d.total_projects || 0,
          })),
        );

        const [mandalData, seasonStats] = await Promise.all([
          Promise.all(
            sorted.map(async (d) => {
              const dist = d.district || d.name;
              const [mandals, villages] = await Promise.all([
                getVarriStatsByMandal(dist),
                getVarriUniqueVillageCountByDistrict(dist),
              ]);
              return {
                name: dist,
                mandals: (mandals || []).length,
                villages,
                records: d.total_projects || 0,
              };
            }),
          ),
          getVarriStatsBySeason(),
        ]);
        if (!cancelled) {
          setMandalSummary(mandalData);
          setSeasonRows(seasonStats || []);
          try {
            window.localStorage.setItem(
              VARRI_OVERVIEW_CACHE_KEY,
              JSON.stringify({
                districtRows: sorted.map((d) => ({
                  name: d.district || d.name,
                  records: d.total_projects || 0,
                })),
                mandalSummary: mandalData,
                seasonRows: seasonStats || [],
              }),
            );
          } catch {
            // Ignore localStorage failures.
          }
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

  const recordsPieData = useMemo(
    () =>
      districtRows.map((d) => ({
        name: d.name,
        value: d.records,
      })),
    [districtRows],
  );

  const mandalPieData = useMemo(
    () =>
      mandalSummary.map((m) => ({
        name: m.name,
        value: m.mandals,
        villages: m.villages ?? 0,
      })),
    [mandalSummary],
  );

  const recordsPieFills = useMemo(
    () => fillsByAscendingValues(recordsPieData),
    [recordsPieData],
  );

  const recordsPieTotal = useMemo(
    () =>
      recordsPieData.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [recordsPieData],
  );

  const mandalPieFills = useMemo(
    () => fillsByAscendingValues(mandalPieData),
    [mandalPieData],
  );

  const villagePieData = useMemo(
    () =>
      mandalSummary.map((m) => ({
        name: m.name,
        value: m.villages ?? 0,
      })),
    [mandalSummary],
  );

  const villagePieFills = useMemo(
    () => fillsByAscendingValues(villagePieData),
    [villagePieData],
  );

  const seasonPieData = useMemo(
    () =>
      (seasonRows || []).map((r) => ({
        name: r.name,
        value: r.value,
      })),
    [seasonRows],
  );

  const seasonPieFills = useMemo(
    () => fillsByAscendingValues(seasonPieData),
    [seasonPieData],
  );

  const seasonPieTotal = useMemo(
    () => seasonPieData.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [seasonPieData],
  );

  const mandalPieTotal = useMemo(
    () => mandalPieData.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [mandalPieData],
  );

  const villagePieTotal = useMemo(
    () => villagePieData.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [villagePieData],
  );

  const theme = useMemo(
    () =>
      isDark
        ? {
            ...VARRI_OVERVIEW,
            pageBg: "#081610",
            ink: "#E9FFF3",
            inkMuted: "#9FC0AF",
            border: "#274438",
            borderStrong: "#355a4a",
            forest: "#35F38E",
            forestSoft: "rgba(53, 243, 142, 0.18)",
          }
        : VARRI_OVERVIEW,
    [isDark],
  );
  const cfg = PROJECT_TYPES.varri;

  if (!isLoggedIn) return null;

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: theme.pageBg }}
      data-testid="varri-insights"
    >
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur-md ${
          isDark ? "bg-[#0c1b15]/90" : "bg-white/90"
        }`}
        style={{ borderColor: theme.border }}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              className="rounded-xl transition-colors hover:bg-[rgba(12,124,90,0.1)]"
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
                className="w-11 h-11 rounded-xl flex items-center justify-center ring-1 shadow-sm ring-[#dce8e0]"
                style={{
                  backgroundColor: theme.forestSoft,
                  boxShadow: theme.cardShadow,
                }}
              >
                <Wheat
                  className="w-6 h-6"
                  style={{ color: theme.forest }}
                />
              </div>
              <div>
                <h1
                  className="font-bold text-xl tracking-tight"
                  style={{
                    fontFamily: "Manrope, sans-serif",
                    color: theme.ink,
                  }}
                >
                  Varri overview
                </h1>
                <p
                  className="text-xs mt-0.5"
                  style={{ color: theme.inkMuted }}
                >
                  {cfg.fullName} · Telangana
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              className="rounded-xl text-white shadow-md border-0 transition-all hover:brightness-110 active:brightness-95"
              style={{ backgroundColor: "#05aa51" }}
              onClick={() => navigate("/map/varri")}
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
            className="border-l-4 pl-5 py-0.5"
            style={{
              borderColor: theme.forest,
            }}
          >
            <h2
              className="text-xl font-semibold tracking-tight flex items-baseline gap-3"
              style={{
                fontFamily: "Manrope, sans-serif",
                  color: theme.ink,
              }}
            >
              <span>Distribution of acres values</span>
              <span className="text-lg font-bold tabular-nums" style={{ color: theme.forest }}>
                74,989.15 ACRES
              </span>
            </h2>
            <p
              className="text-sm mt-1.5 leading-relaxed"
              style={{ color: theme.inkMuted }}
            >
             
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 items-stretch">
            <VarriAnalyticsPieCard
              title="Total farmers"
              titleCount={recordsPieData.length > 0 ? recordsPieTotal : undefined}
              subtitle="Farmers aggregated per Telangana district"
              data={recordsPieData}
              fills={recordsPieFills}
              loading={loading}
            />
            <VarriAnalyticsPieCard
              title="VPAS wise farmers"
              titleCount={seasonPieData.length > 0 ? seasonPieTotal : undefined}
              subtitle="Farmers grouped by VPAS classification"
              data={seasonPieData}
              fills={seasonPieFills}
              loading={loading}
            />
            <VarriAnalyticsPieCard
              title="Mandals per district"
              titleCount={mandalPieData.length > 0 ? mandalPieTotal : undefined}
              subtitle="Mandal count with Varri data in each Telangana district"
              data={mandalPieData}
              fills={mandalPieFills}
              loading={loading}
            />
            <VarriAnalyticsPieCard
              title="Villages by district"
              titleCount={villagePieData.length > 0 ? villagePieTotal : undefined}
              subtitle="Distinct villages with Varri farmer records in each Telangana district"
              data={villagePieData}
              fills={villagePieFills}
              loading={loading}
            />
          </div>
        </section>

        <div className="flex justify-center pb-10 pt-14">
          <Button
            size="lg"
            className="rounded-xl px-10 text-white shadow-lg border-0 transition-all hover:brightness-110 active:brightness-95"
            style={{ backgroundColor: "#05aa51" }}
            onClick={() => navigate("/map/varri")}
          >
            <Map className="w-5 h-5 mr-2" />
            Continue to map
          </Button>
        </div>
      </main>
    </div>
  );
};

export default VarriInsights;
