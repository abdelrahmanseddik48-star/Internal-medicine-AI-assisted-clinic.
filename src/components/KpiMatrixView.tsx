import { ArrowUpRight } from 'lucide-react';
import type { KpiResult } from '../types/clinic';

interface KpiMatrixViewProps {
  kpis: KpiResult[];
  totalCases: number;
  onOpenTraceability: (
    title: string,
    subtitle: string,
    ids: string[],
    denominatorIds?: string[]
  ) => void;
}

export function KpiMatrixView({
  kpis,
  totalCases,
  onOpenTraceability,
}: KpiMatrixViewProps) {
  const metCount = kpis.filter((k) => k.meetsTarget).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            KPI Definitions & Traceability Matrix
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-muted">
            Every operational figure on the dashboard is mathematically defined below and linked directly to its underlying synthetic patient records (N ={' '}
            <span className="font-mono font-medium text-ink tabular-nums">{totalCases}</span>).
          </p>
        </div>
        <div className="text-right text-xs text-ink-subtle tabular-nums">
          <span className="font-mono text-sm font-semibold text-ink">{metCount}</span> of{' '}
          <span className="font-mono">{kpis.length}</span> KPIs currently on target
        </div>
      </div>

      {/* KPI Detailed Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {kpis.map((kpi) => {
          const pctWidth = Math.min(100, Math.max(0, kpi.currentValue));
          return (
            <article
              key={kpi.id}
              className="clinic-card flex flex-col justify-between rounded-xl border border-line bg-surface p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{kpi.name}</h3>
                    <p className="mt-0.5 text-xs text-ink-subtle">
                      Target threshold: <span className="font-mono">{kpi.targetLabel}</span>
                    </p>
                  </div>
                  <span
                    className={`whitespace-nowrap shrink-0 text-xs font-semibold ${
                      kpi.meetsTarget ? 'text-stable' : 'text-danger'
                    }`}
                  >
                    {kpi.meetsTarget ? 'On target' : 'Threshold exceeded'}
                  </span>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <div className="font-mono text-3xl font-semibold text-ink tabular-nums">
                    {kpi.currentValue.toFixed(1)}
                    <span className="text-lg text-ink-muted">{kpi.unit}</span>
                  </div>
                  <div className="font-mono text-xs text-ink-muted tabular-nums">
                    Numerator {kpi.numeratorCount} ÷ Cohort {kpi.denominatorCount}
                  </div>
                </div>

                {/* Simple visual progress bar relative to 100% */}
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      kpi.meetsTarget ? 'bg-stable' : 'bg-danger'
                    }`}
                    style={{ width: `${pctWidth}%` }}
                  />
                </div>

                <dl className="mt-4 space-y-2 border-t border-line pt-3 text-xs">
                  <div>
                    <dt className="font-medium text-ink-subtle">Mathematical Formula</dt>
                    <dd className="mt-0.5 font-mono text-ink">{kpi.formulaText}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-ink-subtle">Raw Data Source Fields</dt>
                    <dd className="mt-0.5 text-ink-muted">{kpi.sourceFields}</dd>
                  </div>
                  {kpi.note && (
                    <div>
                      <dt className="font-medium text-ink-subtle">Clinical Context</dt>
                      <dd className="mt-0.5 text-ink-muted">{kpi.note}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <span className="truncate font-mono text-xs text-ink-subtle">
                  {kpi.numeratorIds.length > 0
                    ? kpi.numeratorIds.slice(0, 4).join(', ') +
                      (kpi.numeratorIds.length > 4 ? ` +${kpi.numeratorIds.length - 4}` : '')
                    : 'No flagged IDs'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenTraceability(
                      kpi.name,
                      `${kpi.formulaText} · Target ${kpi.targetLabel}`,
                      kpi.numeratorIds,
                      kpi.denominatorIds
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal hover:underline whitespace-nowrap shrink-0"
                >
                  Inspect records
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Summary Audit Table matching Phase 2 PDF format */}
      <section className="clinic-card overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <h3 className="text-sm font-semibold text-ink">
            Complete Traceability Summary Table
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface-muted/60 font-medium text-ink-subtle">
                <th className="px-5 py-3">Management KPI</th>
                <th className="px-5 py-3">Mathematical Formula & Logic</th>
                <th className="px-5 py-3 text-right">Live Value</th>
                <th className="px-5 py-3 text-right">Target</th>
                <th className="px-5 py-3">Primary Raw Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {kpis.map((kpi) => (
                <tr key={`row-${kpi.id}`} className="hover:bg-surface-muted">
                  <td className="px-5 py-3 font-medium text-ink whitespace-nowrap">
                    {kpi.name}
                  </td>
                  <td className="px-5 py-3 font-mono text-ink-muted">{kpi.formulaText}</td>
                  <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums">
                    <span className={kpi.meetsTarget ? 'text-stable' : 'text-danger'}>
                      {kpi.currentValue.toFixed(1)}
                      {kpi.unit}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono text-ink-muted whitespace-nowrap tabular-nums">
                    {kpi.targetLabel}
                  </td>
                  <td className="px-5 py-3 text-ink-muted">{kpi.sourceFields}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
