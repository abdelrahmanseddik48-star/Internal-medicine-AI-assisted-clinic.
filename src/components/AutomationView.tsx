import { ArrowRight, CheckCircle2, Download, Plus } from 'lucide-react';
import type { AutomationLogEntry } from '../types/clinic';
import { automationLogsToCsv, downloadTextFile } from '../utils/csvAndReports';

interface AutomationViewProps {
  logs: AutomationLogEntry[];
  onAcknowledge: (logId: string) => void;
  onSelectPatientId: (patientId: string) => void;
  onAddCase: () => void;
}

export function AutomationView({
  logs,
  onAcknowledge,
  onSelectPatientId,
  onAddCase,
}: AutomationViewProps) {
  const liveCount = logs.filter((l) => l.source === 'Live Trigger').length;
  const openCount = logs.filter((l) => l.status === 'Logged').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Phase 3 Red-Flag Audit & Automation Run Log
          </h2>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            <span className="font-mono font-medium text-ink">{logs.length}</span> total escalation events ·{' '}
            <span className="font-mono font-medium text-teal">{liveCount}</span> live showcase triggers ·{' '}
            <span className="font-mono font-medium text-danger">{openCount}</span> awaiting physician review
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={logs.length === 0}
            onClick={() =>
              downloadTextFile(
                automationLogsToCsv(logs),
                `im-clinic-red-flag-run-log-${new Date().toISOString().slice(0, 10)}.csv`,
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            disabled={logs.length === 0}
            onClick={() =>
              downloadTextFile(
                JSON.stringify(logs, null, 2),
                `im-clinic-red-flag-run-log-${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={onAddCase}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 dark:bg-teal dark:text-slate-950 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            Test with New Case
          </button>
        </div>
      </div>

      {/* Visual Workflow Pipeline Diagram */}
      <section className="rounded-xl border border-line bg-surface p-5">
        <h3 className="text-sm font-semibold text-ink">
          Automated Red-Flag Escalation Workflow
        </h3>
        <div className="mt-4 grid grid-cols-1 items-center gap-3 md:grid-cols-7">
          {[
            ['1. Intake Event', 'New or imported synthetic case entered'],
            ['2. Rule Evaluation', 'Checks BP, Glu, SpO2, Temp, K+, eGFR, NT-proBNP'],
            ['3. Severity Router', 'Routes CRITICAL vs HIGH alerts with role assignment'],
            ['4. Human Gate', 'Attending doctor reviews & signs before patient release'],
          ].map(([title, desc], idx) => (
            <div key={title} className="contents">
              <div className="rounded-lg border border-line bg-surface-muted/40 p-3.5 md:col-span-1">
                <div className="text-xs font-semibold text-ink">{title}</div>
                <p className="mt-1 text-[11px] leading-snug text-ink-muted">{desc}</p>
              </div>
              {idx < 3 && (
                <div className="hidden justify-center md:flex">
                  <ArrowRight className="h-4 w-4 text-ink-subtle" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Audit & Live Run Log Table */}
      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <h3 className="text-sm font-semibold text-ink">
            Red-Flag Incident Audit & Live Trigger Log
          </h3>
          <p className="mt-0.5 text-xs text-ink-subtle">
            Includes the 10 baseline high-acuity vignettes plus any live red-flag case added during this session.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface-muted/50 font-medium text-ink-subtle">
                <th className="px-4 py-3">Patient & Dx</th>
                <th className="px-3 py-3">Severity & Source</th>
                <th className="px-3 py-3">Clinical Trigger & Vitals</th>
                <th className="px-3 py-3">Immediate Action</th>
                <th className="px-3 py-3">Automation Hook</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className={
                    log.source === 'Live Trigger'
                      ? 'bg-teal-soft/30 hover:bg-teal-soft/50'
                      : 'hover:bg-surface-muted/50'
                  }
                >
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onSelectPatientId(log.patientId)}
                      className="font-mono font-semibold text-teal hover:underline"
                    >
                      {log.patientId}
                    </button>
                    <div className="mt-0.5 text-ink-muted">{log.diagnosis}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-ink-subtle tabular-nums">
                      {log.timestamp.slice(0, 10)}
                    </div>
                  </td>
                  <td className="px-3 py-3.5 align-top whitespace-nowrap">
                    <div
                      className={`font-semibold ${
                        log.severity === 'CRITICAL' ? 'text-danger' : 'text-urgent'
                      }`}
                    >
                      {log.severity}
                    </div>
                    <div className="mt-0.5 text-[11px] text-ink-subtle">{log.source}</div>
                  </td>
                  <td className="min-w-[200px] px-3 py-3.5 align-top">
                    <div className="font-medium text-ink">{log.triggerTitle}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-ink-muted">
                      {log.vitalsSummary}
                    </div>
                  </td>
                  <td className="min-w-[170px] px-3 py-3.5 align-top text-ink-muted">
                    {log.immediateAction}
                  </td>
                  <td className="min-w-[190px] px-3 py-3.5 align-top">
                    <div className="font-medium text-ink">{log.hookAction}</div>
                    <div className="mt-0.5 text-[11px] text-ink-subtle">
                      Assigned: {log.assignedRole}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                    {log.status === 'Logged' ? (
                      <button
                        type="button"
                        onClick={() => onAcknowledge(log.id)}
                        className="rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-muted"
                      >
                        Acknowledge
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-stable">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Reviewed
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
