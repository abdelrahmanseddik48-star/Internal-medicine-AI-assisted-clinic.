import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, FilterX } from 'lucide-react';
import { DISEASE_ORDER } from '../data/phase1Knowledge';
import type {
  AnalyticsSummary,
  DashboardFilters,
  DiseaseType,
  NavSection,
} from '../types/clinic';

interface OverviewViewProps {
  analytics: AnalyticsSummary;
  filteredCaseIds: string[];
  availableMonths: string[];
  totalUnfilteredCount: number;
  filters: DashboardFilters;
  isDark: boolean;
  onFilterChange: (patch: Partial<DashboardFilters>) => void;
  onResetFilters: () => void;
  onOpenTraceability: (title: string, subtitle: string, ids: string[], denominatorIds?: string[]) => void;
  onNavigate: (section: NavSection) => void;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

function formatMonthLabel(ym: string): string {
  const [year, month] = ym.split('-');
  const idx = Number(month) - 1;
  if (!year || !Number.isFinite(idx) || idx < 0 || idx > 11) return ym;
  return `${MONTH_NAMES[idx]} ${year}`;
}

export function OverviewView({
  analytics,
  filteredCaseIds,
  availableMonths,
  totalUnfilteredCount,
  filters,
  isDark,
  onFilterChange,
  onResetFilters,
  onOpenTraceability,
  onNavigate,
}: OverviewViewProps) {
  const axisColor = isDark ? '#94a3b8' : '#4a5e72';
  const gridColor = isDark ? '#1e293b' : '#e2e9f0';
  const stableColor = isDark ? '#38bdf8' : '#0e2a47';
  const tealColor = isDark ? '#2dd4bf' : '#0b7a75';
  const redFlagColor = isDark ? '#f87171' : '#c62828';
  const femaleColor = isDark ? '#64748b' : '#8ea4b8';

  const tooltipStyle = {
    backgroundColor: isDark ? '#111827' : '#ffffff',
    borderColor: isDark ? '#334155' : '#cbd5e1',
    color: isDark ? '#f1f5f9' : '#0f172a',
    fontSize: '12px',
    borderRadius: '8px',
    boxShadow: isDark
      ? '0 8px 24px rgba(0, 0, 0, 0.45)'
      : '0 8px 24px rgba(15, 23, 42, 0.08)',
  };

  const hasActiveFilter =
    filters.disease !== 'ALL' ||
    filters.acuity !== 'ALL' ||
    filters.sex !== 'ALL' ||
    filters.month !== 'ALL' ||
    filters.search.trim().length > 0;

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-surface-muted p-1">
            {(['ALL', ...DISEASE_ORDER] as const).map((d) => {
              const active = filters.disease === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onFilterChange({ disease: d })}
                  className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {d === 'ALL' ? 'All diseases' : d === 'Essential HTN' ? 'HTN' : d}
                </button>
              );
            })}
          </div>

          <select
            aria-label="Filter by acuity status"
            value={filters.acuity}
            onChange={(e) =>
              onFilterChange({ acuity: e.target.value as DashboardFilters['acuity'] })
            }
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink focus:border-teal focus:outline-none"
          >
            <option value="ALL">All acuity</option>
            <option value="STABLE">Stable only</option>
            <option value="RED FLAG">Red flag only</option>
          </select>

          <select
            aria-label="Filter by sex"
            value={filters.sex}
            onChange={(e) =>
              onFilterChange({ sex: e.target.value as DashboardFilters['sex'] })
            }
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink focus:border-teal focus:outline-none"
          >
            <option value="ALL">All sexes</option>
            <option value="M">Male</option>
            <option value="F">Female</option>
          </select>

          <select
            aria-label="Filter by month"
            value={filters.month}
            onChange={(e) => onFilterChange({ month: e.target.value })}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink focus:border-teal focus:outline-none"
          >
            <option value="ALL">All months</option>
            {availableMonths.map((ym) => (
              <option key={ym} value={ym}>
                {formatMonthLabel(ym)}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:text-ink whitespace-nowrap shrink-0"
            >
              <FilterX className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>

        <p className="text-xs text-ink-subtle tabular-nums">
          Showing <span className="font-mono font-medium text-ink">{analytics.totalCases}</span> of{' '}
          <span className="font-mono">{totalUnfilteredCount}</span> synthetic encounters
        </p>
      </div>

      {/* Headline KPI Row (single-elevation cards, clickable for full traceability) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() =>
            onOpenTraceability(
              'Total Encounters',
              'All synthetic patient records matching the active filters.',
              filteredCaseIds
            )
          }
          className="clinic-card group rounded-xl border border-line bg-navy p-5 text-left text-white transition-all hover:opacity-95 dark:border-teal/30 dark:bg-teal-soft dark:text-ink"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-200 dark:text-teal">
            <span>Total Case Volume</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-teal-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 dark:text-teal" />
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold tracking-tight tabular-nums">
            {analytics.totalCases}
          </div>
          <p className="mt-1.5 text-xs text-slate-300 tabular-nums dark:text-ink-muted">
            {analytics.stableCount} stable · {analytics.redFlagCount} red-flag · 100% synthetic
          </p>
        </button>

        <button
          type="button"
          onClick={() =>
            onOpenTraceability(
              'Red-Flag Alerts',
              `(${analytics.redFlagCount} ÷ ${analytics.totalCases}) × 100 = ${analytics.redFlagRate}% · Outpatient target < 15.0%`,
              analytics.redFlagCases.map((c) => c.id)
            )
          }
          className={`clinic-card group rounded-xl border p-5 text-left transition-all ${
            analytics.redFlagRate >= 15
              ? 'border-danger/30 bg-danger-soft/55 hover:border-danger/50'
              : 'border-line bg-surface hover:border-line-strong'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Red-Flag Alerts</span>
            <span className="text-xs font-semibold text-danger">
              {analytics.redFlagRate >= 15 ? 'Above target' : 'On target'}
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-danger tabular-nums">
            {analytics.redFlagRate.toFixed(1)}%
          </div>
          <p className="mt-1.5 text-xs text-ink-subtle tabular-nums">
            {analytics.redFlagCount} of {analytics.totalCases} cases · Target &lt; 15.0%
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('cases')}
          className="clinic-card group rounded-xl border border-line bg-surface p-5 text-left transition-all hover:border-teal/40"
        >
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Disease Frequency Range</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-teal" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-ink">
            {analytics.mostFrequentDisease
              ? `${analytics.mostFrequentDisease.shortLabel} (${analytics.mostFrequentDisease.total})`
              : 'No data'}
          </div>
          <p className="mt-1.5 text-xs text-ink-subtle tabular-nums">
            Most frequent vs. least:{' '}
            {analytics.leastFrequentDisease
              ? `${analytics.leastFrequentDisease.shortLabel} (${analytics.leastFrequentDisease.total})`
              : '—'}
          </p>
        </button>

        <div className="clinic-card rounded-xl border border-line bg-surface p-5 text-left">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Mean Patient Age</span>
            <span className="font-mono text-xs text-ink-subtle tabular-nums">
              {analytics.minAge}–{analytics.maxAge}y
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-semibold tracking-tight text-ink tabular-nums">
            {analytics.meanAge.toFixed(1)}y
          </div>
          <p className="mt-1.5 text-xs text-ink-subtle tabular-nums">
            {analytics.maleCount} Male ({analytics.malePct}%) · {analytics.femaleCount} Female ({analytics.femalePct}%)
          </p>
        </div>
      </div>

      {/* Empty state if active filters leave zero rows */}
      {analytics.totalCases === 0 ? (
        <div className="rounded-xl border border-line bg-surface p-12 text-center">
          <p className="text-base font-semibold text-ink">No matching patient encounters</p>
          <p className="mt-1 text-sm text-ink-muted">
            Adjust or reset your disease, acuity, sex, or month filters to view analytics.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-4 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-teal dark:text-slate-950"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Primary Charts Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Case Breakdown by Disease & Acuity */}
            <section className="clinic-card rounded-xl border border-line bg-surface p-5 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-4">
                <div>
                  <h2 className="text-sm font-semibold text-ink">
                    Case Volume by Disease & Acuity
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-subtle">
                    Click any bar to filter the dashboard to that cohort.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('kpis')}
                  className="text-xs font-medium text-teal hover:underline whitespace-nowrap shrink-0"
                >
                  Open KPI formulas
                </button>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.diseaseStats}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                    onClick={(state) => {
                      const label = state?.activeLabel;
                      if (label) {
                        const match = analytics.diseaseStats.find((d) => d.shortLabel === label);
                        if (match) {
                          const next: DiseaseType | 'ALL' =
                            filters.disease === match.disease ? 'ALL' : match.disease;
                          onFilterChange({ disease: next });
                        }
                      }
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', color: axisColor }} />
                    <Bar
                      dataKey="stable"
                      name="Stable / Routine"
                      stackId="acuity"
                      fill={stableColor}
                      radius={[0, 0, 0, 0]}
                      className="cursor-pointer"
                    />
                    <Bar
                      dataKey="redFlag"
                      name="Red-Flag Crisis"
                      stackId="acuity"
                      fill={redFlagColor}
                      radius={[4, 4, 0, 0]}
                      className="cursor-pointer"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Encounters Trend Over Time */}
            <section className="clinic-card rounded-xl border border-line bg-surface p-5 lg:col-span-5">
              <div className="pb-4">
                <h2 className="text-sm font-semibold text-ink">
                  Encounter & Red-Flag Trend
                </h2>
                <p className="mt-0.5 text-xs text-ink-subtle">
                  Bi-weekly outpatient volume across the recorded timeline.
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={analytics.weeklyTrend}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="clinicTealArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={tealColor} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={tealColor} stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="clinicDangerArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={redFlagColor} stopOpacity={0.24} />
                        <stop offset="95%" stopColor={redFlagColor} stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: axisColor, fontSize: 11 }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: axisColor }} />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Total Cases"
                      stroke={tealColor}
                      strokeWidth={2.5}
                      fill="url(#clinicTealArea)"
                      dot={{ r: 3.5, fill: tealColor, strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="redFlag"
                      name="Red Flags"
                      stroke={redFlagColor}
                      strokeWidth={2}
                      fill="url(#clinicDangerArea)"
                      dot={{ r: 3.5, fill: redFlagColor, strokeWidth: 0 }}
                      activeDot={{ r: 5 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Secondary Charts Grid: Age/Sex Demographics + Mean Age by Disease */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="clinic-card rounded-xl border border-line bg-surface p-5 lg:col-span-6">
              <div className="pb-4">
                <h2 className="text-sm font-semibold text-ink">
                  Age & Sex Distribution
                </h2>
                <p className="mt-0.5 text-xs text-ink-subtle">
                  Patient counts stratified by age decade and recorded sex.
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.ageGroups}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="group"
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px', color: axisColor }} />
                    <Bar dataKey="male" name="Male" fill={tealColor} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="female" name="Female" fill={femaleColor} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="clinic-card rounded-xl border border-line bg-surface p-5 lg:col-span-6">
              <div className="pb-4">
                <h2 className="text-sm font-semibold text-ink">
                  Mean Age Profile per Disease Cohort
                </h2>
                <p className="mt-0.5 text-xs text-ink-subtle">
                  Average patient age (years) within each core internal medicine cohort.
                </p>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.diseaseStats}
                    margin={{ top: 8, right: 12, left: -12, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="shortLabel"
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={{ stroke: gridColor }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 90]}
                      tick={{ fill: axisColor, fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(val: unknown) => [`${val} years`, 'Mean Age']}
                    />
                    <Bar dataKey="meanAge" name="Mean Age (y)" radius={[4, 4, 0, 0]}>
                      {analytics.diseaseStats.map((entry) => (
                        <Cell
                          key={entry.disease}
                          fill={entry.redFlagPct >= 30 ? redFlagColor : tealColor}
                          fillOpacity={entry.total === 0 ? 0.25 : 0.9}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Traceable Cohort Snapshot Table + Quick KPI Strip */}
          <section className="clinic-card overflow-hidden rounded-xl border border-line bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  KPI Health Snapshot
                </h2>
                <p className="mt-0.5 text-xs text-ink-subtle">
                  Click any indicator to inspect its exact numerator and denominator patient IDs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('kpis')}
                className="text-xs font-medium text-teal hover:underline whitespace-nowrap shrink-0"
              >
                Full formula matrix
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-surface-muted/60 text-xs font-medium text-ink-subtle">
                    <th className="px-5 py-3">Management KPI</th>
                    <th className="px-5 py-3 text-right">Current</th>
                    <th className="px-5 py-3 text-right">Target</th>
                    <th className="px-5 py-3 text-right">Fraction</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Trace</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {analytics.kpis.map((kpi) => (
                    <tr
                      key={kpi.id}
                      onClick={() =>
                        onOpenTraceability(
                          kpi.name,
                          `${kpi.formulaText} · Target ${kpi.targetLabel}`,
                          kpi.numeratorIds,
                          kpi.denominatorIds
                        )
                      }
                      className="cursor-pointer transition-colors hover:bg-surface-muted"
                    >
                      <td className="px-5 py-3 font-medium text-ink">{kpi.name}</td>
                      <td className="px-5 py-3 text-right font-mono font-semibold text-ink tabular-nums">
                        {kpi.currentValue.toFixed(1)}
                        {kpi.unit}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-ink-muted tabular-nums">
                        {kpi.targetLabel}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs text-ink-muted tabular-nums">
                        {kpi.numeratorCount} / {kpi.denominatorCount}
                      </td>
                      <td className="px-5 py-3 text-xs font-semibold">
                        <span className={kpi.meetsTarget ? 'text-stable' : 'text-danger'}>
                          {kpi.meetsTarget ? 'On target' : 'Needs action'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right text-xs font-medium text-teal">
                        View cases
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
