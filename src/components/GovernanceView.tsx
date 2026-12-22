import { Printer } from 'lucide-react';

export function GovernanceView() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Safety, Privacy & Tool Justification
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Arab Academy for Science, Technology & Maritime Transport · College of Medicine (New El-Alamein) · AI Minor Module 1
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap no-print"
        >
          <Printer className="h-3.5 w-3.5" />
          Print / Save Safety Statement
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-5">
          <h3 className="text-sm font-semibold text-ink">Synthetic Data Policy</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            All 35 baseline records (PAT-101 to PAT-135) and any showcase records added in this app are 100% synthetic. No real patient names, national IDs, phone numbers, or photographs may be entered or uploaded.
          </p>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5">
          <h3 className="text-sm font-semibold text-ink">Egyptian Law 151/2020 Alignment</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Designed around data minimization and local-only storage: case records persist inside the clinician’s browser (`localStorage`) with user-controlled CSV/JSON export. Server-side AI calls use stateless processing (`store: false`) so end-user queries are not retained.
          </p>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5">
          <h3 className="text-sm font-semibold text-ink">What AI May Not Do</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-ink-muted">
            <li>Make unverified diagnoses or replace physical examination and auscultation.</li>
            <li>Prescribe, adjust, or discontinue medications without an attending physician.</li>
            <li>Release any patient-facing English or Arabic summary prior to named doctor sign-off.</li>
            <li>Cite unverified guidelines, invented PMIDs, or unstated vital signs.</li>
          </ul>
        </section>

        <section className="rounded-xl border border-line bg-surface p-5">
          <h3 className="text-sm font-semibold text-ink">Human-in-the-Loop Checkpoints</h3>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm text-ink-muted">
            <li>Every AI Consult response displays an explicit AI-Generated label with clickable patient IDs and PMIDs.</li>
            <li>Phase 3 red-flag alerts require attending physician review and acknowledgment.</li>
            <li>Phase 4 release actions (Copy / Print) remain locked until doctor signature is recorded.</li>
            <li>All 6 KPIs provide direct drill-down to exact numerator and denominator rows.</li>
          </ul>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <h3 className="text-sm font-semibold text-ink">Tool Justification Table</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface-muted/50 font-medium text-ink-subtle">
                <th className="px-5 py-3">Component</th>
                <th className="px-4 py-3">Tool Chosen</th>
                <th className="px-5 py-3">Justification (Accuracy, Safety, Privacy, Workflow)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="px-5 py-3 font-medium text-ink whitespace-nowrap">Analytics & UI</td>
                <td className="px-4 py-3 font-mono text-ink-muted">React + TypeScript + Recharts</td>
                <td className="px-5 py-3 text-ink-muted">
                  Deterministic TypeScript calculation engine ensures every KPI matches the underlying patient log identically with instant updates and full numerator/denominator traceability.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-ink whitespace-nowrap">Data Persistence</td>
                <td className="px-4 py-3 font-mono text-ink-muted">Browser localStorage + CSV/JSON</td>
                <td className="px-5 py-3 text-ink-muted">
                  Zero external database exposure for synthetic testing; portable backups and repeatable baseline reset for TA showcases.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-ink whitespace-nowrap">Intake Form Sync</td>
                <td className="px-4 py-3 font-mono text-ink-muted">Google Forms API (OAuth 2.0)</td>
                <td className="px-5 py-3 text-ink-muted">
                  Free, structured 3-section intake form linked via least-privilege client-side OAuth (`forms.body` + `forms.responses.readonly`) with in-memory-only tokens and preview confirmation before import.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-ink whitespace-nowrap">Red-Flag Rule Engine</td>
                <td className="px-4 py-3 font-mono text-ink-muted">Deterministic TS Threshold Rules</td>
                <td className="px-5 py-3 text-ink-muted">
                  Evaluates vitals and biomarkers (BP, glucose, SpO2, Temp, K+, eGFR, pCO2, HCO3, NT-proBNP) deterministically—avoiding LLM hallucinations for safety-critical alerts.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-ink whitespace-nowrap">Server API Proxy</td>
                <td className="px-4 py-3 font-mono text-ink-muted">Express (Node.js)</td>
                <td className="px-5 py-3 text-ink-muted">
                  Keeps API credentials strictly server-side, validates request payloads, and prevents exposing secrets in browser code or network bundles.
                </td>
              </tr>
              <tr>
                <td className="px-5 py-3 font-medium text-ink whitespace-nowrap">AI Consult & Phase 4</td>
                <td className="px-4 py-3 font-mono text-ink-muted">Gemini (`gemini-helium`) via proxy</td>
                <td className="px-5 py-3 text-ink-muted">
                  Grounded in verified Phase 1 guidelines (PMIDs/DOIs) and live cohort data with stateless (`store: false`) calls, explicit AI-Generated labels, plain-language jargon/readability checks, and mandatory physician sign-off.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
