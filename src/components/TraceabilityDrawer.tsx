import { useEffect, useState } from 'react';
import { FileText, X } from 'lucide-react';
import type { PatientCase } from '../types/clinic';

interface TraceabilityDrawerProps {
  open: boolean;
  title: string;
  subtitle: string;
  numeratorIds: string[];
  denominatorIds?: string[];
  allCases: PatientCase[];
  onClose: () => void;
  onSelectPatient: (patient: PatientCase) => void;
  onOpenReportForPatient: (patientId: string) => void;
}

export function TraceabilityDrawer({
  open,
  title,
  subtitle,
  numeratorIds,
  denominatorIds,
  allCases,
  onClose,
  onSelectPatient,
  onOpenReportForPatient,
}: TraceabilityDrawerProps) {
  const [scope, setScope] = useState<'numerator' | 'denominator'>('numerator');

  useEffect(() => {
    if (open) setScope('numerator');
  }, [open, title]);

  if (!open) return null;

  const numSet = new Set(numeratorIds);
  const effectiveNumCases =
    numeratorIds.length > 0
      ? allCases.filter((c) => numSet.has(c.id))
      : denominatorIds === undefined
      ? allCases
      : [];

  const denSet = denominatorIds ? new Set(denominatorIds) : null;
  const effectiveDenCases = denSet ? allCases.filter((c) => denSet.has(c.id)) : allCases;

  const activeRows =
    scope === 'denominator' && denominatorIds ? effectiveDenCases : effectiveNumCases;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-line bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-ink">{title}</h2>
            <p className="mt-1 text-xs text-ink-muted">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close traceability drawer"
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {denominatorIds && (
          <div className="flex items-center gap-2 border-b border-line px-6 py-3">
            <div className="flex items-center gap-1 rounded-lg bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => setScope('numerator')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  scope === 'numerator'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Flagged / Numerator ({effectiveNumCases.length})
              </button>
              <button
                type="button"
                onClick={() => setScope('denominator')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  scope === 'denominator'
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                Full Cohort ({effectiveDenCases.length})
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {activeRows.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-muted">
              No records fall inside this calculation subset.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {activeRows.map((p) => (
                <li key={p.id} className="py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectPatient(p);
                            onClose();
                          }}
                          className="font-mono font-semibold text-teal hover:underline"
                        >
                          {p.id}
                        </button>
                        <span aria-hidden="true" className="text-ink-subtle">·</span>
                        <span className="text-ink-muted tabular-nums">
                          {p.age}y / {p.sex}
                        </span>
                        <span aria-hidden="true" className="text-ink-subtle">·</span>
                        <span className="font-medium text-ink">{p.diagnosis}</span>
                        <span aria-hidden="true" className="text-ink-subtle">·</span>
                        <span
                          className={`font-semibold ${
                            p.acuityStatus === 'RED FLAG' ? 'text-danger' : 'text-stable'
                          }`}
                        >
                          {p.acuityStatus}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-ink-muted">{p.vitalsRaw} · {p.biomarkersRaw}</p>
                      <p className="mt-1 text-xs text-ink-subtle">{p.disposition}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenReportForPatient(p.id);
                        onClose();
                      }}
                      title="Open bilingual patient summary"
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-line px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink whitespace-nowrap"
                    >
                      <FileText className="h-3 w-3" />
                      Summary
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
