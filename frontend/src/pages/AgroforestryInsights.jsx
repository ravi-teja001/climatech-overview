import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { VarriAnalyticsPieCard } from "@/components/VarriAnalyticsPieCard";
import { ArrowLeft, Map, Trees } from "lucide-react";
import {
  getAgroforestryFastDistrictMarkers,
  getAgroforestryStatsByBlock,
  getAgroforestryUniqueVillageCountByDistrict,
  getAgroforestryTotalRecordCount,
  AGRO_MAP_DISTRICTS,
  PROJECT_TYPES,
} from "@/data/supabaseApi";
import { AGRO_OVERVIEW, AGRO_OVERVIEW_DARK } from "@/theme/agroOverviewTheme";
import ThemeToggle from "@/components/ThemeToggle";

const PIE_RAMP = AGRO_OVERVIEW.pieBlueRamp;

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

const AGRO_OVERVIEW_CACHE_KEY = "agrigeo.agro.overview.v2";

const AgroforestryInsights = () => {
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { isLoggedIn } = React.useContext(AuthContext);

  const [districtRows, setDistrictRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(AGRO_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.districtRows) ? parsed.districtRows : [];
    } catch {
      return [];
    }
  });
  const [blockCountByDistrict, setBlockCountByDistrict] = useState(() => {
    try {
      const raw = window.localStorage.getItem(AGRO_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.blockCountByDistrict) ? parsed.blockCountByDistrict : [];
    } catch {
      return [];
    }
  });
  const [villageByDistrict, setVillageByDistrict] = useState(() => {
    try {
      const raw = window.localStorage.getItem(AGRO_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.villageByDistrict) ? parsed.villageByDistrict : [];
    } catch {
      return [];
    }
  });
  const [topBlockRows, setTopBlockRows] = useState(() => {
    try {
      const raw = window.localStorage.getItem(AGRO_OVERVIEW_CACHE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed?.topBlockRows) ? parsed.topBlockRows : [];
    } catch {
      return [];
    }
  });

  const hasCachedData =
    districtRows.length > 0 ||
    blockCountByDistrict.length > 0 ||
    villageByDistrict.length > 0 ||
    topBlockRows.length > 0;
  const [loading, setLoading] = useState(!hasCachedData);
  const [agroFullTableTotal, setAgroFullTableTotal] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getAgroforestryTotalRecordCount()
      .then((n) => {
        if (!cancelled) {
          setAgroFullTableTotal(typeof n === "number" && n >= 0 ? n : null);
        }
      })
      .catch(() => {
        if (!cancelled) setAgroFullTableTotal(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      setLoading(!hasCachedData);
      try {
        const districts = await getAgroforestryFastDistrictMarkers();
        if (cancelled) return;
        const sorted = [...(districts || [])].sort(
          (a, b) => (b.total_projects || 0) - (a.total_projects || 0),
        );
        const dr = sorted.map((d) => ({
          name: d.district || d.name,
          records: d.total_projects || 0,
        }));
        setDistrictRows(dr);
        // District overview is ready; deeper block/village analytics continue in the background.
        setLoading(false);

        const hubOrder = [...AGRO_MAP_DISTRICTS];
        const blockStatsByHub = await Promise.all(
          hubOrder.map(async (hub) => ({
            hub,
            blocks: await getAgroforestryStatsByBlock(hub),
          })),
        );
        if (cancelled) return;

        const blockCounts = blockStatsByHub.map(({ hub, blocks }) => ({
          name: hub,
          blocks: blocks.length,
          records: blocks.reduce((s, b) => s + (b.total_projects || 0), 0),
        }));

        const villageRows = await Promise.all(
          hubOrder.map(async (hub) => ({
            name: hub,
            villages: await getAgroforestryUniqueVillageCountByDistrict(hub),
          })),
        );
        if (cancelled) return;

        const mergedBlocks = blockStatsByHub.flatMap(({ hub, blocks }) =>
          (blocks || []).map((b) => ({
            blockName: b.block || b.name,
            district: hub,
            count: b.total_projects || 0,
          })),
        );
        mergedBlocks.sort((a, b) => b.count - a.count);
        const topN = mergedBlocks.slice(0, 12).map((b) => {
          const label = b.blockName.length > 28 ? `${b.blockName.slice(0, 26)}…` : b.blockName;
          return {
            name: `${label} (${b.district})`,
            value: b.count,
          };
        });

        setBlockCountByDistrict(
          blockCounts.map((x) => ({ name: x.name, value: x.blocks })),
        );
        setVillageByDistrict(
          villageRows.map((x) => ({ name: x.name, value: x.villages })),
        );
        setTopBlockRows(topN);

        try {
          window.localStorage.setItem(
            AGRO_OVERVIEW_CACHE_KEY,
            JSON.stringify({
              districtRows: dr,
              blockCountByDistrict: blockCounts.map((x) => ({
                name: x.name,
                value: x.blocks,
              })),
              villageByDistrict: villageRows.map((x) => ({
                name: x.name,
                value: x.villages,
              })),
              topBlockRows: topN,
            }),
          );
        } catch {
          /* ignore quota */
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cache read on mount only; omit hasCachedData to avoid refetch loops
  }, [isLoggedIn, navigate]);

  const recordsPieData = useMemo(
    () => districtRows.map((d) => ({ name: d.name, value: d.records })),
    [districtRows],
  );
  const recordsPieFills = useMemo(
    () => fillsByAscendingValues(recordsPieData),
    [recordsPieData],
  );
  const recordsPieTotal = useMemo(
    () => recordsPieData.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [recordsPieData],
  );
  /** Prefer API exact count so title matches dashboard / map when pie slices sum the same. */
  const totalFarmersHeadline = useMemo(() => {
    if (agroFullTableTotal != null && agroFullTableTotal >= 0) return agroFullTableTotal;
    return recordsPieTotal;
  }, [agroFullTableTotal, recordsPieTotal]);

  const blocksPieData = useMemo(() => blockCountByDistrict, [blockCountByDistrict]);
  const blocksPieFills = useMemo(
    () => fillsByAscendingValues(blocksPieData),
    [blocksPieData],
  );
  const blocksPieTotal = useMemo(
    () => blocksPieData.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [blocksPieData],
  );

  const villagePieData = useMemo(() => villageByDistrict, [villageByDistrict]);
  const villagePieFills = useMemo(
    () => fillsByAscendingValues(villagePieData),
    [villagePieData],
  );
  const villagePieTotal = useMemo(
    () => villagePieData.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [villagePieData],
  );

  const topBlocksPieData = useMemo(() => topBlockRows, [topBlockRows]);
  const topBlocksPieFills = useMemo(
    () => fillsByAscendingValues(topBlocksPieData),
    [topBlocksPieData],
  );
  const topBlocksPieTotal = useMemo(
    () => topBlocksPieData.reduce((s, d) => s + Number(d.value ?? 0), 0),
    [topBlocksPieData],
  );

  const theme = useMemo(
    () => (isDark ? { ...AGRO_OVERVIEW, ...AGRO_OVERVIEW_DARK } : AGRO_OVERVIEW),
    [isDark],
  );
  const cfg = PROJECT_TYPES.agroforestry;

  if (!isLoggedIn) return null;

  const cardTone = {
    analyticsBg: theme.analyticsBg,
    analyticsSubtitle: theme.analyticsSubtitle,
    analyticsAccent: theme.analyticsAccent,
  };

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: theme.pageBg }}
      data-testid="agroforestry-insights"
    >
      <header
        className={`sticky top-0 z-50 border-b backdrop-blur-md ${
          isDark ? "bg-[#223A18]/92" : "bg-white/90"
        }`}
        style={{ borderColor: theme.border }}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              className="rounded-xl transition-colors hover:bg-[rgba(72,139,37,0.12)] dark:hover:bg-[rgba(127,201,82,0.12)]"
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
                className="w-11 h-11 rounded-xl flex items-center justify-center shadow-sm"
                style={{
                  backgroundColor: theme.forestSoft,
                  boxShadow: theme.cardShadow,
                  border: `1px solid ${theme.headerRing}`,
                }}
              >
                <Trees className="w-6 h-6" style={{ color: theme.forest }} />
              </div>
              <div>
                <h1
                  className="font-bold text-xl tracking-tight"
                  style={{
                    fontFamily: "Manrope, sans-serif",
                    color: theme.ink,
                  }}
                >
                  Agroforestry overview
                </h1>
                <p className="text-xs mt-0.5" style={{ color: theme.inkMuted }}>
                  {cfg.fullName} · Karnataka
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Button
              className="rounded-xl text-white shadow-md border-0 transition-all hover:brightness-110 active:brightness-95"
              style={{ backgroundColor: theme.forest }}
              onClick={() =>
                navigate("/map/agroforestry", {
                  state: {
                    mapviewIndiaPeerDrill: {
                      projectType: "agroforestry",
                      mode: "state-overview",
                    },
                  },
                })
              }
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
            style={{ borderColor: theme.forest }}
          >
            <h2
              className="text-xl font-semibold tracking-tight flex flex-wrap items-baseline gap-3"
              style={{
                fontFamily: "Manrope, sans-serif",
                color: theme.ink,
              }}
            >
              <span>Distribution of acres values</span>
              <span className="text-lg font-bold tabular-nums" style={{ color: theme.forest }}>
                23,319.17 ACRES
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
              titleCount={
                recordsPieData.length > 0 ||
                (agroFullTableTotal != null && agroFullTableTotal >= 0)
                  ? totalFarmersHeadline
                  : undefined
              }
              subtitle=""
              data={recordsPieData}
              fills={recordsPieFills}
              loading={loading}
              {...cardTone}
            />
            <VarriAnalyticsPieCard
              title="Taluku Wise"
              titleCount={topBlocksPieData.length > 0 ? topBlocksPieTotal : undefined}
              subtitle=""
              data={topBlocksPieData}
              fills={topBlocksPieFills}
              loading={loading}
              {...cardTone}
            />
            <VarriAnalyticsPieCard
              title="Mandals per district"
              titleCount={blocksPieData.length > 0 ? blocksPieTotal : undefined}
              subtitle=""
              data={blocksPieData}
              fills={blocksPieFills}
              loading={loading}
              {...cardTone}
            />
            <VarriAnalyticsPieCard
              title="Villages by district"
              titleCount={villagePieData.length > 0 ? villagePieTotal : undefined}
              subtitle=""
              data={villagePieData}
              fills={villagePieFills}
              loading={loading}
              {...cardTone}
            />
          </div>
        </section>

        <div className="flex justify-center pb-10 pt-14">
          <Button
            size="lg"
            className="rounded-xl px-10 text-white shadow-lg border-0 transition-all hover:brightness-110 active:brightness-95"
            style={{ backgroundColor: theme.forest }}
            onClick={() =>
              navigate("/map/agroforestry", {
                state: {
                  mapviewIndiaPeerDrill: {
                    projectType: "agroforestry",
                    mode: "state-overview",
                  },
                },
              })
            }
          >
            <Map className="w-5 h-5 mr-2" />
            Continue to map
          </Button>
        </div>
      </main>
    </div>
  );
};

export default AgroforestryInsights;
