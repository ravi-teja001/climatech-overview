import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "next-themes";
import { AuthContext } from "@/App";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Trees,
  Flame,
  Droplets,
  User,
  LogOut,
  ChevronRight,
  Wheat,
} from "lucide-react";
import { getOverviewStats } from "@/data/supabaseApi";
import ThemeToggle from "@/components/ThemeToggle";
import BrandLogo from "@/components/BrandLogo";

const Dashboard = () => {
  const DASHBOARD_STATS_CACHE_KEY = "agrigeo.dashboard.stats.v1";
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const { user, isLoggedIn, logout } = React.useContext(AuthContext);
  const [stats, setStats] = useState(() => {
    try {
      const raw = window.localStorage.getItem(DASHBOARD_STATS_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(() => !Boolean(stats));
  const hasInitialCachedStats = React.useRef(Boolean(stats));

  const getBiocharDisplayValue = (s) => {
    const ton = Number(s?.biochar_total_net_weight_ton ?? 0);
    if (Number.isFinite(ton) && ton > 0) return `${Math.round(ton)}`;
    return `${Number(s?.biochar_count ?? 0).toLocaleString()}`;
  };

  const varriPlotLandAcres = (v) => {
    const n = Number(v ?? 0);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  const projectCards = [
    {
      key: "varri",
      name: "Varri",
      subtitle: "Rice Cultivation",
      icon: <Wheat className="w-6 h-6" strokeWidth={1.75} />,
      color: "#02A951",
      valueLight: "#02924a",
      valueDark: "#6EFFA8",
      bgColor: "rgba(2, 169, 81, 0.22)",
      hoverBorder: "hover:border-[#02A951]/40 dark:hover:border-[#6EFFA8]/45",
      image: "https://sowandreap-chara.s3.ap-south-2.amazonaws.com/environmental.webp",
      state: "Telangana",
    },
    {
      key: "agroforestry",
      name: "Agroforestry",
      subtitle: "Coconut Plantation",
      icon: <Trees className="w-6 h-6" strokeWidth={1.75} />,
      color: "#1A4D2E",
      valueLight: "#14532d",
      valueDark: "#A8F0CB",
      bgColor: "rgba(26, 77, 46, 0.2)",
      hoverBorder: "hover:border-emerald-700/35 dark:hover:border-[#A8F0CB]/40",
      image: "https://sowandreap-chara.s3.ap-south-2.amazonaws.com/coconut.jpg",
      state: "Karnataka",
    },
    {
      key: "biochar",
      name: "Biochar",
      subtitle: "Net Weight Collected",
      icon: <Flame className="w-6 h-6" strokeWidth={1.75} />,
      color: "#8B4513",
      valueLight: "#9a3412",
      valueDark: "#F8C887",
      bgColor: "rgba(139, 69, 19, 0.22)",
      hoverBorder: "hover:border-amber-700/40 dark:hover:border-[#F8C887]/45",
      image: "https://sowandreap-chara.s3.ap-south-2.amazonaws.com/11.webp",
      state: "Telangana & AP",
    },
    {
      key: "biodigester",
      name: "Biodigester",
      subtitle: "Farmer submissions",
      icon: <Droplets className="w-6 h-6" strokeWidth={1.75} />,
      color: "#0d9488",
      valueLight: "#0f766e",
      valueDark: "#6CEADB",
      bgColor: "rgba(13, 148, 136, 0.22)",
      hoverBorder: "hover:border-teal-600/40 dark:hover:border-[#6CEADB]/45",
      image: "https://sowandreap-chara.s3.ap-south-2.amazonaws.com/biodigestor+(1).webp",
      state: "Andhra Pradesh, Karnataka & Rajasthan",
    },
  ];

  const getProjectMetricDisplay = (projectKey) => {
    if (loading) return { kind: "loading" };
    if (projectKey === "varri") {
      const a = varriPlotLandAcres(stats?.varri_total_plot_land_area_acres);
      if (a > 0) {
        return {
          kind: "parts",
          value: Number(stats.varri_total_plot_land_area_acres).toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
          unit: "acres",
        };
      }
      return { kind: "raw", text: "—" };
    }
    if (projectKey === "agroforestry") {
      const acres = Number(stats?.agroforestry_total_plot_land_area_acres ?? 0);
      if (Number.isFinite(acres) && acres > 0) {
        return {
          kind: "parts",
          value: acres.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }),
          unit: "acres",
        };
      }
      const n = stats?.by_project_type?.agroforestry ?? 0;
      return n > 0 ? { kind: "raw", text: `${Number(n).toLocaleString()}` } : { kind: "raw", text: "—" };
    }
    if (projectKey === "biochar") {
      const ton = Number(stats?.biochar_total_net_weight_ton ?? 0);
      if (Number.isFinite(ton) && ton > 0) {
        return { kind: "parts", value: Math.round(ton).toLocaleString(), unit: "tons" };
      }
      return { kind: "raw", text: getBiocharDisplayValue(stats) };
    }
    if (projectKey === "biodigester") {
      const n = stats?.by_project_type?.biodigester ?? 0;
      return { kind: "parts", value: n.toLocaleString(), unit: "units" };
    }
    return { kind: "raw", text: (stats?.by_project_type?.[projectKey] ?? 0).toLocaleString() };
  };

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    const toCount = (v) => {
      const n = Number(v ?? 0);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    };

    const toAcres = (v) => {
      const n = Number(v ?? 0);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    };

    const mergeProjectCounts = (incoming, previous) => {
      if (!incoming || typeof incoming !== "object") return previous || incoming;
      const prev = previous && typeof previous === "object" ? previous : {};

      const prevByType = prev.by_project_type && typeof prev.by_project_type === "object"
        ? prev.by_project_type
        : {};
      const nextByType = incoming.by_project_type && typeof incoming.by_project_type === "object"
        ? incoming.by_project_type
        : {};

      const keepNonZero = (nextVal, prevVal) => {
        const n = toCount(nextVal);
        const p = toCount(prevVal);
        return n === 0 && p > 0 ? p : n;
      };

      const keepNonZeroAcres = (nextVal, prevVal) => {
        const n = toAcres(nextVal);
        const p = toAcres(prevVal);
        return n === 0 && p > 0 ? p : n;
      };

      const mergedByType = {
        ...nextByType,
        biochar: keepNonZero(nextByType.biochar, prevByType.biochar ?? prev.biochar_count),
        biodigester: keepNonZero(nextByType.biodigester, prevByType.biodigester ?? prev.biodigester_count),
      };

      const merged = {
        ...incoming,
        by_project_type: mergedByType,
        varri_count: toCount(incoming.varri_count ?? mergedByType.varri),
        agroforestry_count: toCount(incoming.agroforestry_count ?? mergedByType.agroforestry),
        biochar_count: toCount(incoming.biochar_count ?? mergedByType.biochar),
        biochar_total_net_weight_ton: toCount(
          incoming.biochar_total_net_weight_ton ?? prev.biochar_total_net_weight_ton,
        ),
        biodigester_count: toCount(incoming.biodigester_count ?? mergedByType.biodigester),
        varri_total_plot_land_area_acres: keepNonZeroAcres(
          incoming.varri_total_plot_land_area_acres,
          prev.varri_total_plot_land_area_acres,
        ),
        agroforestry_total_plot_land_area_acres: keepNonZeroAcres(
          incoming.agroforestry_total_plot_land_area_acres,
          prev.agroforestry_total_plot_land_area_acres,
        ),
      };

      merged.by_project_type = {
        ...mergedByType,
        varri: toCount(merged.varri_count),
        agroforestry: toCount(merged.agroforestry_count),
        biochar: toCount(merged.biochar_count),
        biodigester: toCount(merged.biodigester_count),
      };
      merged.total_projects =
        merged.by_project_type.varri +
        merged.by_project_type.agroforestry +
        merged.by_project_type.biochar +
        merged.by_project_type.biodigester;

      return merged;
    };
    
    const fetchStats = async () => {
      // If cached stats exist, keep values visible and refresh in background.
      setLoading(!hasInitialCachedStats.current);
      try {
        const data = await getOverviewStats();
        setStats((prev) => {
          const merged = mergeProjectCounts(data, prev);
          try {
            window.localStorage.setItem(
              DASHBOARD_STATS_CACHE_KEY,
              JSON.stringify(merged),
            );
          } catch {
            // Ignore storage failures (private mode / quota).
          }
          return merged;
        });
      } catch (error) {
        console.error('Error loading stats:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchStats();
  }, [isLoggedIn, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleProjectClick = (projectKey) => {
    if (projectKey === "varri") {
      navigate("/insights/varri");
      return;
    }
    if (projectKey === "agroforestry") {
      navigate("/insights/agroforestry");
      return;
    }
    if (projectKey === "biochar") {
      navigate("/insights/biochar");
      return;
    }
    if (projectKey === "biodigester") {
      navigate("/insights/biodigester");
      return;
    }
    navigate(`/map/${projectKey}`);
  };

  if (!isLoggedIn) return null;

  return (
    <div className="min-h-screen bg-[#F5F7F2] dark:bg-[#0b1712] dashboard-shell" data-testid="dashboard">
      {/* Header */}
      <header className="bg-white/90 dark:bg-[#0f1f18]/90 border-b border-[#E1F2E6] dark:border-[#274236] sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo />
          </div>

          <div className="flex items-center gap-4">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="rounded-xl flex items-center gap-2 dark:border-[#365545] dark:text-[#d9f7e7]" data-testid="user-menu-btn">
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">{user?.name || "User"}</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={handleLogout} data-testid="logout-btn">
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Section */}
        <div className="mb-8 dashboard-hero rounded-3xl p-7 md:p-8 border border-[#DDEFE3] dark:border-[#2c4a3d]">
          <h2 className="text-2xl md:text-3xl font-bold text-[#123220] dark:text-[#ecfff4] mb-2" style={{ fontFamily: 'Manrope, sans-serif' }}>
            Welcome To, Sow & Reap
          </h2>
          <p className="text-slate-600 dark:text-slate-300 max-w-3xl">
            Track agricultural sustainability projects across India with geo-drilldown capabilities.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge className="bg-white dark:bg-[#163126] text-[#1A4D2E] dark:text-[#a2ebc4] border border-[#CFE8D8] dark:border-[#325846]">Live API data</Badge>
            <Badge className="bg-white dark:bg-[#163126] text-[#1A4D2E] dark:text-[#a2ebc4] border border-[#CFE8D8] dark:border-[#325846]">Geo drilldown</Badge>
            <Badge className="bg-white dark:bg-[#163126] text-[#1A4D2E] dark:text-[#a2ebc4] border border-[#CFE8D8] dark:border-[#325846]">Multi-project tracking</Badge>
          </div>
        </div>

        {/* Project Cards */}
        <div className="mb-10">
          <div className="mb-8 max-w-2xl">
            <p
              className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#3F8F5E] dark:text-[#6effa8]/85 mb-2"
              style={{ fontFamily: "Manrope, sans-serif" }}
            >
              Programs
            </p>
            <h3
              className="text-2xl md:text-[1.75rem] font-bold text-[#123220] dark:text-[#ecfff4] tracking-tight"
              style={{ fontFamily: "Manrope, sans-serif" }}
            >
              Projects by Type
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              Open insights for a program or view everything on the map with district drilldown.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-5 md:gap-6 projects-grid">
            {projectCards.map((project) => {
              const metric = getProjectMetricDisplay(project.key);
              const valueColor = isDark ? project.valueDark : project.valueLight;
              return (
                <Card
                  key={project.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleProjectClick(project.key)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleProjectClick(project.key);
                    }
                  }}
                  data-testid={`project-card-${project.key}`}
                  className={[
                    "project-card-premium overflow-hidden rounded-[1.25rem]",
                    "flex h-full flex-col",
                    "border border-[#E1F2E6] dark:border-[#2a4236]/90",
                    "bg-white dark:bg-[#0c1814]",
                    "lift-hover group cursor-pointer project-tile",
                    project.hoverBorder,
                  ].join(" ")}
                >
                  <div className="relative h-[11.5rem] shrink-0 sm:h-48 overflow-hidden">
                    <img
                      src={project.image}
                      alt={project.name}
                      className="project-card-media absolute inset-0 w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10"
                      aria-hidden
                    />
                    <div
                      className="absolute top-3.5 left-3.5 w-11 h-11 rounded-2xl flex items-center justify-center shadow-lg backdrop-blur-md border border-white/15"
                      style={{ backgroundColor: project.bgColor }}
                    >
                      <span style={{ color: project.color }}>{project.icon}</span>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                      <Badge className="bg-white/92 dark:bg-[#0a1612]/75 text-slate-800 dark:text-[#dff9ea] text-[11px] font-medium px-2.5 py-0.5 border border-white/50 dark:border-[#3d6b52]/55 shadow-sm backdrop-blur-sm">
                        {project.state}
                      </Badge>
                      <div
                        className="project-card-chevron-wrap flex h-9 w-9 items-center justify-center rounded-full bg-black/25 text-white/95 backdrop-blur-sm border border-white/10"
                        aria-hidden
                      >
                        <ChevronRight className="w-4 h-4" strokeWidth={2.25} />
                      </div>
                    </div>
                  </div>
                  <div className="relative flex flex-1 flex-col p-5 sm:p-6 border-t border-[#eef6f1] dark:border-white/[0.06]">
                    <h4
                      className="break-normal text-lg font-semibold leading-snug tracking-tight text-[#123220] dark:text-[#f0fff7]"
                      style={{ fontFamily: "Manrope, sans-serif" }}
                    >
                      {project.name}
                    </h4>
                    <p className="mt-1 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {project.subtitle}
                    </p>
                    <div className="mt-auto border-t border-[#e6eeea] pt-3 dark:border-white/[0.08]">
                      <div className="flex flex-wrap items-baseline justify-end gap-x-2 gap-y-0.5 text-right">
                        {metric.kind === "loading" ? (
                          <Skeleton className="h-9 w-28" />
                        ) : metric.kind === "parts" ? (
                          <>
                            <span
                              className="text-[1.65rem] font-bold tabular-nums tracking-tight leading-none sm:text-[1.75rem]"
                              style={{ color: valueColor, fontFamily: "Manrope, sans-serif" }}
                            >
                              {metric.value}
                            </span>
                            <span
                              className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-85"
                              style={{ color: valueColor }}
                            >
                              {metric.unit}
                            </span>
                          </>
                        ) : (
                          <span
                            className="text-2xl font-bold tabular-nums leading-none"
                            style={{ color: valueColor, fontFamily: "Manrope, sans-serif" }}
                          >
                            {metric.text}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

      </main>
    </div>
  );
};

export default Dashboard;
