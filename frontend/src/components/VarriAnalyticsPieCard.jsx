import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { VARRI_OVERVIEW } from "@/theme/varriOverviewTheme";
import {
  PieChart,
  Pie,
  Cell,
  Sector,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const ACTIVE_OUTER_RADIUS_DELTA = 14;

function pieActiveShape(props) {
  const { outerRadius, ...rest } = props;
  const r = Number(outerRadius);
  return (
    <Sector
      {...rest}
      outerRadius={Number.isFinite(r) ? r + ACTIVE_OUTER_RADIUS_DELTA : outerRadius}
      stroke="#000"
      strokeWidth={1}
    />
  );
}

/** Right column: dot + label + value. */
function AnalyticsSideLegend({ data, fills, legendEmphasized, valueSuffix = "" }) {
  const style = { fontFamily: "Manrope, sans-serif" };

  const rowGap = legendEmphasized
    ? "space-y-5 lg:space-y-6 text-[14px]"
    : "space-y-4 lg:space-y-5 text-[13px]";
  const legendW = legendEmphasized
    ? "w-full lg:w-[min(100%,440px)] xl:min-w-[300px]"
    : "w-full lg:w-[min(100%,240px)]";

  return (
    <ul
      className={`${legendW} lg:shrink-0 ${rowGap} pt-2 lg:pt-0`}
      style={style}
    >
      {data.map((d, i) => {
        const v = Number(d.value ?? 0);
        return (
          <li
            key={d.name}
            className="flex items-center justify-between gap-6 leading-snug"
          >
            <span className="flex items-center gap-3.5 min-w-0 flex-1">
              <span
                className={`shrink-0 rounded-full ring-1 ring-black/45 ${
                  legendEmphasized ? "h-3 w-3" : "h-2.5 w-2.5"
                }`}
                style={{ backgroundColor: fills[i] }}
              />
              <span
                className={
                  legendEmphasized
                    ? "font-semibold text-white truncate"
                    : "font-semibold text-slate-200/95 truncate"
                }
                title={d.name}
              >
                {d.name}
              </span>
            </span>
            <span
              className={
                legendEmphasized
                  ? "tabular-nums font-semibold text-white/90 shrink-0 text-right tracking-tight"
                  : "tabular-nums font-semibold text-white/90 shrink-0 text-right"
              }
            >
              {v.toLocaleString()}{valueSuffix}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function pieSliceTooltip({
  active,
  payload,
  accentColor = VARRI_OVERVIEW.analyticsAccent,
  valueSuffix = "",
}) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  const district = row?.name ?? payload[0]?.name ?? "";
  const count = Number(row?.value ?? payload[0]?.value ?? 0);
  return (
    <div
      className="rounded-xl border border-slate-600 px-3.5 py-2.5 shadow-lg"
      style={{
        background: "#0f172a",
        fontFamily: "Manrope, sans-serif",
        fontSize: 14,
        fontWeight: 600,
      }}
    >
      <span className="text-slate-100">{district}</span>
      <span className="text-slate-500">: </span>
      <span
        className="tabular-nums"
        style={{ color: accentColor }}
      >
        {count.toLocaleString()}{valueSuffix}
      </span>
    </div>
  );
}

/**
 * Dark analytics pie: pie on the left, legend on the right (dot · label · count).
 */
export function VarriAnalyticsPieCard({
  title,
  /** Shown next to the title (e.g. sum of slice values). */
  titleCount,
  /** Appended to titleCount in the headline, e.g. " T". */
  titleCountSuffix = "",
  subtitle,
  data,
  fills,
  loading,
  analyticsBg = VARRI_OVERVIEW.analyticsBg,
  analyticsSubtitle = VARRI_OVERVIEW.analyticsSubtitle,
  analyticsAccent = VARRI_OVERVIEW.analyticsAccent,
  /** Wider pie + legend row (e.g. full-width section like Records reference). */
  fullWidthRow = false,
  /** Optional unit suffix for legend and tooltip values, e.g. " T". */
  valueSuffix = "",
  /** When false, slice hover tooltip is omitted (e.g. Biochar overview). */
  showTooltip = true,
}) {
  const hasData = data?.length > 0;
  const legendEmphasized = Boolean(fullWidthRow);

  const cardShadow =
    "0 24px 48px rgba(0, 0, 0, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.04)";
  const serif = "Georgia, 'Times New Roman', serif";

  const chartBlock = (
    <div className={fullWidthRow ? "min-h-[320px] w-full" : "min-h-[300px] w-full"}>
      {loading ? (
        <Skeleton
          className={`w-full rounded-2xl bg-white/[0.06] ${
            fullWidthRow ? "h-[320px]" : "h-[300px]"
          }`}
        />
      ) : !hasData ? (
        <p className="text-slate-500 text-sm text-center py-24">No data</p>
      ) : (
        <div
          className={
            fullWidthRow
              ? "flex w-full flex-col lg:flex-row lg:items-center lg:justify-between gap-10 lg:gap-14 xl:gap-20 xl:px-2"
              : "flex w-full flex-col lg:flex-row lg:items-center lg:justify-between gap-8 lg:gap-6"
          }
        >
          <div
            className={
              fullWidthRow
                ? "h-[280px] w-full max-w-[340px] mx-auto lg:mx-0 lg:flex-[0_1_380px] lg:min-w-0 xl:max-w-[400px] xl:h-[300px]"
                : "h-[260px] w-full max-w-[300px] mx-auto lg:mx-0 lg:flex-[1.1] lg:min-w-0 sm:h-[280px]"
            }
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={0}
                  outerRadius="92%"
                  paddingAngle={1}
                  activeShape={pieActiveShape}
                  stroke="#000"
                  strokeWidth={1}
                  label={false}
                >
                  {data.map((_, i) => (
                    <Cell
                      key={i}
                      fill={fills[i]}
                      stroke="#000"
                      strokeWidth={1}
                    />
                  ))}
                </Pie>
                {showTooltip ? (
                  <Tooltip
                    content={(props) =>
                      pieSliceTooltip({
                        ...props,
                        accentColor: analyticsAccent,
                        valueSuffix,
                      })
                    }
                    cursor={{ fill: "rgba(148, 163, 184, 0.12)" }}
                  />
                ) : null}
              </PieChart>
            </ResponsiveContainer>
          </div>
          <AnalyticsSideLegend
            data={data}
            fills={fills}
            legendEmphasized={legendEmphasized}
            valueSuffix={valueSuffix}
          />
        </div>
      )}
    </div>
  );

  return (
    <div
      className="h-full rounded-3xl p-7 sm:p-8 ring-1 ring-inset ring-white/[0.08]"
      style={{
        backgroundColor: analyticsBg,
        boxShadow: cardShadow,
      }}
    >
      {/* Reference: centered serif headline (label bold + value regular), sans subtitle, pie | legend body */}
      <div className="mb-6 text-center">
        <div className="flex flex-wrap items-baseline justify-center gap-x-2.5 gap-y-1">
          <h2
            className="text-xl font-bold tracking-tight text-white sm:text-2xl"
            style={{ fontFamily: serif }}
          >
            {title}
          </h2>
          {titleCount != null && Number.isFinite(Number(titleCount)) ? (
            <span
              className="text-xl font-normal tabular-nums tracking-tight text-white sm:text-2xl"
              style={{ fontFamily: serif }}
              aria-label={`Total ${Number(titleCount).toLocaleString()}${titleCountSuffix ? titleCountSuffix.trim() : ""}`}
            >
              {Number(titleCount).toLocaleString()}
              {titleCountSuffix}
            </span>
          ) : null}
        </div>
        <p
          className={`mx-auto mt-2.5 text-sm leading-relaxed ${
            fullWidthRow ? "max-w-2xl" : "max-w-lg"
          }`}
          style={{
            color: analyticsSubtitle,
            fontFamily: "Inter, system-ui, sans-serif",
          }}
        >
          {subtitle}
        </p>
      </div>
      {chartBlock}
    </div>
  );
}

export default VarriAnalyticsPieCard;
