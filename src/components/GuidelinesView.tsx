import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import {
  COMMON_INTAKE_FIELDS,
  DISEASE_GUIDELINES,
  DISEASE_ORDER,
  PROMPT_LIBRARY,
} from '../data/phase1Knowledge';
import type { DiseaseType } from '../types/clinic';

type GuidelinesTab = 'chapters' | 'comparison' | 'prompts' | 'intake' | 'references';

const PROMPT_CATEGORIES = [
  'ALL',
  'Category A: Structured Intake',
  'Category B: Differential Diagnosis',
  'Category C: Diagnostic Work-Up & GDMT',
  'Category D: Patient Education (EN & AR)',
] as const;

export function GuidelinesView() {
  const [tab, setTab] = useState<GuidelinesTab>('chapters');
  const [activeDiseaseId, setActiveDiseaseId] = useState(DISEASE_GUIDELINES[0].id);
  const [promptDisease, setPromptDisease] = useState<DiseaseType | 'ALL'>('ALL');
  const [promptCategory, setPromptCategory] = useState<string>('ALL');

  const activeDisease =
    DISEASE_GUIDELINES.find((d) => d.id === activeDiseaseId) ?? DISEASE_GUIDELINES[0];

  const filteredPrompts = PROMPT_LIBRARY.filter((p) => {
    if (promptDisease !== 'ALL' && p.disease !== promptDisease) return false;
    if (promptCategory !== 'ALL' && p.category !== promptCategory) return false;
    return true;
  });

  const pmidUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;
  const doiUrl = (doi: string) => `https://doi.org/${doi}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Phase 1 Knowledge Library & Prompt Suite
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Evidence-based clinical chapters, comparison matrix, 20 disease-categorized prompts, intake forms, and working PMID/DOI links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1">
          {(
            [
              ['chapters', 'Disease Chapters'],
              ['comparison', 'Comparison Matrix'],
              ['prompts', `Prompt Library (${PROMPT_LIBRARY.length})`],
              ['intake', 'Intake Templates'],
              ['references', 'PMID / DOI'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                tab === id
                  ? 'bg-surface text-ink shadow-xs'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'chapters' && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {DISEASE_GUIDELINES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setActiveDiseaseId(d.id)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeDiseaseId === d.id
                    ? 'border-teal bg-teal-soft text-ink'
                    : 'border-line bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                {d.shortName} · {d.icd10}
              </button>
            ))}
          </div>

          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="border-b border-line px-6 py-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
                <span className="font-mono font-semibold text-teal">{activeDisease.icd10}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Global prevalence {activeDisease.globalPrevalencePct}%</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Outpatient burden {activeDisease.outpatientBurdenPct}%</span>
              </div>
              <h3 className="mt-1 text-lg font-semibold text-ink">{activeDisease.name}</h3>
            </div>
            <dl className="divide-y divide-line text-sm">
              {[
                ['Epidemiological Justification', activeDisease.epidemiology + ' ' + activeDisease.justification],
                ['Definition & Diagnostic Criteria', activeDisease.definitionCriteria],
                ['Key History Elements', activeDisease.keyHistory],
                ['Examination & Investigations', activeDisease.examAndInvestigations],
                ['Red Flag Alerts', activeDisease.redFlagAlerts],
                ['Guideline Management', activeDisease.guidelineManagement],
              ].map(([label, content]) => (
                <div
                  key={label}
                  className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-12 sm:gap-4"
                >
                  <dt className="text-xs font-semibold text-ink-subtle sm:col-span-3">
                    {label}
                  </dt>
                  <dd
                    className={`leading-relaxed sm:col-span-9 ${
                      label === 'Red Flag Alerts' ? 'font-medium text-danger' : 'text-ink'
                    }`}
                  >
                    {content}
                  </dd>
                </div>
              ))}
              <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-12 sm:gap-4">
                <dt className="text-xs font-semibold text-ink-subtle sm:col-span-3">
                  Verified Citation
                </dt>
                <dd className="leading-relaxed text-ink sm:col-span-9">
                  <p>
                    {activeDisease.citationTitle}{' '}
                    <span className="text-ink-muted">{activeDisease.citationJournal}</span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-4 text-xs">
                    <a
                      href={pmidUrl(activeDisease.pmid)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono font-semibold text-teal hover:underline"
                    >
                      PMID: {activeDisease.pmid}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <a
                      href={doiUrl(activeDisease.doi)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono font-semibold text-teal hover:underline"
                    >
                      DOI: {activeDisease.doi}
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </dd>
              </div>
              {activeDisease.guardrail && (
                <div className="bg-surface-muted/60 px-6 py-4 text-xs leading-relaxed text-ink-muted">
                  <span className="font-semibold text-ink">Clinical Guardrail: </span>
                  {activeDisease.guardrail}
                </div>
              )}
            </dl>
          </section>
        </div>
      )}

      {tab === 'comparison' && (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-line bg-surface-muted/50 font-medium text-ink-subtle">
                  <th className="px-5 py-3">Disease</th>
                  <th className="px-4 py-3">Gold Standard Diagnostic</th>
                  <th className="px-4 py-3">Primary Red Flag Trigger</th>
                  <th className="px-4 py-3">First-Line Pharmacotherapy</th>
                  <th className="px-5 py-3">Primary Guideline Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {DISEASE_GUIDELINES.map((d) => (
                  <tr key={d.id} className="hover:bg-surface-muted/50">
                    <td className="px-5 py-3.5 font-semibold text-ink whitespace-nowrap">
                      {d.shortName}
                      <div className="font-mono text-[11px] font-normal text-ink-subtle">
                        {d.icd10}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-ink">{d.goldStandardDiagnostic}</td>
                    <td className="px-4 py-3.5 font-medium text-danger">
                      {d.primaryRedFlagTrigger}
                    </td>
                    <td className="px-4 py-3.5 text-ink">{d.firstLineTherapy}</td>
                    <td className="px-5 py-3.5 font-mono text-ink">{d.primaryTarget}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === 'prompts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1">
                {(['ALL', ...DISEASE_ORDER] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setPromptDisease(d)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      promptDisease === d
                        ? 'bg-surface text-ink shadow-xs'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {d === 'ALL' ? 'All diseases' : d === 'Essential HTN' ? 'HTN' : d}
                  </button>
                ))}
              </div>
              <select
                aria-label="Filter prompt category"
                value={promptCategory}
                onChange={(e) => setPromptCategory(e.target.value)}
                className="rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink focus:border-teal focus:outline-none"
              >
                {PROMPT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'ALL' ? 'All categories (A–D)' : cat}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-xs text-ink-subtle tabular-nums">
              Showing <span className="font-mono font-semibold text-ink">{filteredPrompts.length}</span> of{' '}
              <span className="font-mono">{PROMPT_LIBRARY.length}</span> · 4 PDF-tested + 16 companion templates
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredPrompts.map((p) => (
              <article
                key={p.id}
                className="flex flex-col rounded-xl border border-line bg-surface p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-subtle">
                      <span className="font-medium text-ink">
                        {p.disease === 'Essential HTN' ? 'HTN' : p.disease}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{p.category}</span>
                    </div>
                    <h3 className="mt-0.5 text-sm font-semibold text-ink">{p.title}</h3>
                  </div>
                  {p.score !== undefined ? (
                    <span className="font-mono text-sm font-semibold text-teal tabular-nums whitespace-nowrap">
                      {p.score.toFixed(1)} / 10
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-ink-subtle whitespace-nowrap">
                      Companion
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-ink-subtle tabular-nums">
                  {p.sourceStatus === 'PDF Tested'
                    ? `Phase 1 PDF Tested · Grounding ${p.groundingScore}/10 · Safety ${p.safetyScore}/10`
                    : 'Disease-matrix companion template · Pending live test scoring'}
                </p>
                <pre className="mt-3 whitespace-pre-wrap rounded-lg border border-line bg-surface-muted/60 p-3 font-mono text-[11px] leading-relaxed text-ink">
                  {p.promptText}
                </pre>
                <dl className="mt-3 space-y-2 text-xs">
                  <div>
                    <dt className="font-semibold text-ink-subtle">Empirical Test Result</dt>
                    <dd className="mt-0.5 text-ink-muted">{p.empiricalResult}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-teal">Safety Guardrail</dt>
                    <dd className="mt-0.5 text-ink">{p.safetyGuardrail}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'intake' && (
        <div className="space-y-4">
          <section className="rounded-xl border border-line bg-surface p-5">
            <h3 className="text-sm font-semibold text-ink">
              Shared Demographics & Vitals (All Encounters)
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {COMMON_INTAKE_FIELDS.join(' · ')}
            </p>
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {DISEASE_GUIDELINES.map((d) => (
              <section key={d.id} className="rounded-xl border border-line bg-surface p-5">
                <div className="text-xs font-mono text-ink-subtle">{d.icd10}</div>
                <h3 className="mt-0.5 text-sm font-semibold text-ink">
                  {d.name} Intake Template
                </h3>
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-ink-muted">
                  {d.intakeFields.map((field) => (
                    <li key={field}>{field}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}

      {tab === 'references' && (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <ul className="divide-y divide-line">
            {DISEASE_GUIDELINES.map((d) => (
              <li key={d.id} className="px-6 py-4 text-sm">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <span className="font-semibold text-ink">{d.shortName}</span>
                  <span aria-hidden="true" className="text-ink-subtle">·</span>
                  <a
                    href={pmidUrl(d.pmid)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono font-semibold text-teal hover:underline"
                  >
                    PMID: {d.pmid}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <span aria-hidden="true" className="text-ink-subtle">·</span>
                  <a
                    href={doiUrl(d.doi)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono font-semibold text-teal hover:underline"
                  >
                    DOI: {d.doi}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="mt-1 text-ink">
                  {d.citationTitle}{' '}
                  <span className="text-ink-muted">{d.citationJournal}</span>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
