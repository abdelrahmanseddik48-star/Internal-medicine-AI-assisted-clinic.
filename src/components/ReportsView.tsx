import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Copy,
  FileText,
  Lock,
  Pencil,
  Printer,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  ClinicalReportFormat,
  PatientCase,
  PatientReportRecord,
} from '../types/clinic';
import {
  buildVerifiedBilingualSummary,
  buildVerifiedClinicalReport,
  checkPlainLanguageJargon,
} from '../utils/csvAndReports';

interface ReportsViewProps {
  cases: PatientCase[];
  initialPatientId: string | null;
  savedReports: Record<string, PatientReportRecord>;
  onSaveReport: (report: PatientReportRecord) => void;
  onNotify: (message: string) => void;
}

const REPORT_FORMATS: ClinicalReportFormat[] = [
  'SOAP Note',
  'Discharge Summary',
  'Referral Letter',
];

export function ReportsView({
  cases,
  initialPatientId,
  savedReports,
  onSaveReport,
  onNotify,
}: ReportsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    initialPatientId ?? cases[0]?.id ?? 'PAT-101'
  );
  const [reportFormat, setReportFormat] = useState<ClinicalReportFormat>('SOAP Note');
  const [additionalHistory, setAdditionalHistory] = useState('');
  const [doctorName, setDoctorName] = useState('Dr. Attending Consultant');
  const [verifiedCheck, setVerifiedCheck] = useState(false);
  const [editing, setEditing] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    if (initialPatientId && cases.some((c) => c.id === initialPatientId)) {
      setSelectedId(initialPatientId);
    }
  }, [initialPatientId, cases]);

  const patient = cases.find((c) => c.id === selectedId) ?? cases[0];
  const existing = patient ? savedReports[patient.id] : undefined;

  // Keep local format & history inputs synced when switching patients
  useEffect(() => {
    setAiError('');
    setEditing(false);
    if (existing?.reportFormat) {
      setReportFormat(existing.reportFormat);
    } else {
      setReportFormat('SOAP Note');
    }
    setAdditionalHistory(existing?.additionalHistory ?? '');
    setVerifiedCheck(existing?.status === 'Signed');
    if (existing?.signedByDoctor) {
      setDoctorName(existing.signedByDoctor);
    }
  }, [selectedId, existing?.status, existing?.signedByDoctor, existing?.reportFormat, existing?.additionalHistory]);

  const currentReport: PatientReportRecord | null = useMemo(() => {
    if (!patient) return null;
    if (existing) {
      return {
        ...existing,
        reportFormat: existing.reportFormat ?? 'SOAP Note',
        clinicalReport:
          existing.clinicalReport ??
          buildVerifiedClinicalReport(
            patient,
            existing.reportFormat ?? 'SOAP Note',
            existing.additionalHistory
          ),
      };
    }
    const fallbackPatient = buildVerifiedBilingualSummary(patient);
    const fallbackClinical = buildVerifiedClinicalReport(
      patient,
      reportFormat,
      additionalHistory
    );
    return {
      patientId: patient.id,
      reportFormat,
      additionalHistory,
      clinicalReport: fallbackClinical,
      englishSummary: fallbackPatient.englishSummary,
      arabicSummary: fallbackPatient.arabicSummary,
      generatedBy: 'Verified Template',
      generatedAt: new Date().toISOString(),
      signedByDoctor: '',
      signedAt: '',
      status: 'Draft',
      doctorVerified: false,
    };
  }, [patient, existing, reportFormat, additionalHistory]);

  const jargonCheck = useMemo(() => {
    if (!currentReport) return null;
    return checkPlainLanguageJargon(
      currentReport.englishSummary,
      currentReport.arabicSummary
    );
  }, [currentReport]);

  if (!patient || !currentReport) {
    return (
      <div className="rounded-xl border border-line bg-surface p-10 text-center text-sm text-ink-muted">
        Add a synthetic patient case first to generate a Phase 4 clinical and patient report.
      </div>
    );
  }

  const handleFormatSwitch = (nextFormat: ClinicalReportFormat) => {
    setReportFormat(nextFormat);
    setAiError('');
    // If an existing saved report exists for this patient, switch its clinical draft immediately
    if (existing) {
      const updatedClinical = buildVerifiedClinicalReport(
        patient,
        nextFormat,
        additionalHistory
      );
      onSaveReport({
        ...currentReport,
        reportFormat: nextFormat,
        additionalHistory,
        clinicalReport: updatedClinical,
        generatedBy: 'Verified Template',
        generatedAt: new Date().toISOString(),
        status: 'Draft',
        doctorVerified: false,
        signedByDoctor: '',
        signedAt: '',
      });
      setVerifiedCheck(false);
    }
  };

  const handleGenerateTemplate = () => {
    setAiError('');
    const t = buildVerifiedBilingualSummary(patient);
    const clinical = buildVerifiedClinicalReport(
      patient,
      reportFormat,
      additionalHistory
    );
    onSaveReport({
      patientId: patient.id,
      reportFormat,
      additionalHistory,
      clinicalReport: clinical,
      englishSummary: t.englishSummary,
      arabicSummary: t.arabicSummary,
      generatedBy: 'Verified Template',
      generatedAt: new Date().toISOString(),
      signedByDoctor: '',
      signedAt: '',
      status: 'Draft',
      doctorVerified: false,
    });
    setVerifiedCheck(false);
    setEditing(false);
    onNotify(`Loaded verified ${reportFormat} + EN/AR template draft for ${patient.id}.`);
  };

  const handleGenerateWithGemini = async () => {
    setAiError('');
    setAiLoading(true);
    try {
      const res = await fetch('/api/patient-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient,
          reportFormat,
          additionalHistory,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      onSaveReport({
        patientId: patient.id,
        reportFormat,
        additionalHistory,
        clinicalReport: data.clinicalReport,
        englishSummary: data.englishSummary,
        arabicSummary: data.arabicSummary,
        generatedBy: 'AI-Assisted (Gemini)',
        generatedAt: new Date().toISOString(),
        signedByDoctor: '',
        signedAt: '',
        status: 'Draft',
        doctorVerified: false,
      });
      setVerifiedCheck(false);
      setEditing(false);
      onNotify(
        `Generated AI-assisted ${reportFormat} + EN/AR draft for ${patient.id}. Physician sign-off required.`
      );
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Unable to generate AI clinical report packet.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleFieldEdit = (
    field: 'clinicalReport' | 'englishSummary' | 'arabicSummary',
    value: string
  ) => {
    onSaveReport({
      ...currentReport,
      reportFormat,
      additionalHistory,
      [field]: value,
      // Any edit invalidates prior signature so unsigned changes cannot be released
      status: 'Draft',
      doctorVerified: false,
      signedByDoctor: '',
      signedAt: '',
    });
    setVerifiedCheck(false);
  };

  const handleSignOff = () => {
    const signer = doctorName.trim();
    if (!signer || !verifiedCheck) return;
    onSaveReport({
      ...currentReport,
      reportFormat,
      additionalHistory,
      signedByDoctor: signer,
      signedAt: new Date().toISOString(),
      status: 'Signed',
      doctorVerified: true,
    });
    setEditing(false);
    onNotify(`${reportFormat} + EN/AR packet for ${patient.id} signed by ${signer}.`);
  };

  const handleCopyRelease = async () => {
    if (currentReport.status !== 'Signed') return;
    const text = [
      `=== ${currentReport.reportFormat ?? reportFormat} (${patient.id}) ===`,
      currentReport.clinicalReport ?? '',
      '',
      '=== ENGLISH PATIENT GUIDE ===',
      currentReport.englishSummary,
      '',
      '=== ARABIC PATIENT GUIDE ===',
      currentReport.arabicSummary,
      '',
      `Signed & Approved by: ${currentReport.signedByDoctor} on ${currentReport.signedAt.slice(0, 16).replace('T', ' ')} UTC`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Signed Phase 4 packet copied to clipboard.');
    } catch {
      onNotify('Copy unavailable in this browser context.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4 no-print">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Phase 4 Clinical Report & Bilingual Patient Packet
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Generate a guideline-grounded SOAP Note, Discharge Summary, or Referral Letter with a matching plain-language EN/AR patient guide · Nothing is released unsigned.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Select patient for report"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-lg border border-line bg-surface px-3 py-2 font-mono text-xs text-ink focus:border-teal focus:outline-none"
          >
            {cases.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id} · {c.diagnosis} · {c.acuityStatus}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleGenerateTemplate}
            className="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted whitespace-nowrap"
          >
            Load Verified Template
          </button>

          <button
            type="button"
            disabled={aiLoading}
            onClick={() => void handleGenerateWithGemini()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50 dark:bg-teal dark:text-slate-950 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {aiLoading ? 'Generating...' : 'Generate with Gemini AI'}
          </button>
        </div>
      </div>

      {/* Format Picker + Optional History Input */}
      <section className="space-y-4 rounded-xl border border-line bg-surface p-5 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink-muted">Report Format:</span>
            <div className="flex items-center gap-1 rounded-lg bg-surface-muted p-1">
              {REPORT_FORMATS.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => handleFormatSwitch(fmt)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    reportFormat === fmt
                      ? 'bg-surface text-ink shadow-xs'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink whitespace-nowrap"
          >
            <Pencil className="h-3.5 w-3.5" />
            {editing ? 'Done editing' : 'Edit text before signing'}
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-ink-muted">
            Additional Patient History (optional — included in both template and AI report)
          </span>
          <textarea
            rows={2}
            value={additionalHistory}
            onChange={(e) => setAdditionalHistory(e.target.value)}
            placeholder="e.g., 10-year history of hypertension, prior ACEi cough, allergy to penicillin, home BP averaging 156/92..."
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-teal focus:outline-none"
          />
        </label>
      </section>

      {aiError && (
        <div className="flex items-start gap-2 rounded-xl border border-danger/40 bg-danger-soft px-4 py-3 text-xs text-danger no-print">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>{aiError}</div>
        </div>
      )}

      {/* Selected Patient Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono font-semibold text-ink">{patient.id}</span>
          <span aria-hidden="true" className="text-ink-subtle">·</span>
          <span className="text-ink-muted tabular-nums">
            {patient.age}y / {patient.sex}
          </span>
          <span aria-hidden="true" className="text-ink-subtle">·</span>
          <span className="font-medium text-ink">{patient.diagnosis}</span>
          <span aria-hidden="true" className="text-ink-subtle">·</span>
          <span
            className={
              patient.acuityStatus === 'RED FLAG'
                ? 'font-semibold text-danger'
                : 'font-semibold text-stable'
            }
          >
            {patient.acuityLabel}
          </span>
          <span aria-hidden="true" className="text-ink-subtle">·</span>
          <span className="font-mono text-ink-subtle">{patient.vitalsRaw}</span>
        </div>
        <div className="text-xs font-semibold">
          {currentReport.status === 'Signed' ? (
            <span className="inline-flex items-center gap-1 text-stable">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Signed & Approved
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-urgent">
              <Lock className="h-3.5 w-3.5" />
              Draft — Not Released
            </span>
          )}
        </div>
      </div>

      {/* Doctor-Facing Clinical Report */}
      <section className="rounded-xl border border-line bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-teal" />
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Doctor-Facing Clinical Report — {currentReport.reportFormat ?? reportFormat}
              </h3>
              <p className="text-[11px] text-ink-subtle">
                Source: {currentReport.generatedBy} · Grounded in Phase 1 guidelines & PMIDs
              </p>
            </div>
          </div>
          {currentReport.generatedBy === 'AI-Assisted (Gemini)' && (
            <span className="text-[11px] font-semibold text-teal">
              AI-Generated — Verify Before Signing
            </span>
          )}
        </div>

        {editing ? (
          <textarea
            rows={12}
            value={currentReport.clinicalReport ?? ''}
            onChange={(e) => handleFieldEdit('clinicalReport', e.target.value)}
            className="mt-4 w-full rounded-lg border border-line bg-canvas p-3 font-mono text-xs leading-6 text-ink focus:border-teal focus:outline-none"
          />
        ) : (
          <pre className="mt-4 whitespace-pre-wrap font-mono text-xs leading-6 text-ink">
            {currentReport.clinicalReport}
          </pre>
        )}
      </section>

      {/* Automated Plain-Language Readability & Jargon Safety Check */}
      {jargonCheck && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-5 py-3 text-xs ${
            jargonCheck.passed
              ? 'border-stable/30 bg-stable-soft text-stable'
              : 'border-urgent/40 bg-urgent-soft text-urgent'
          }`}
        >
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 font-medium">
              {jargonCheck.passed ? (
                <ShieldCheck className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              {jargonCheck.passed ? (
                <span>
                  Plain-language check passed — 0 forbidden clinical jargon terms detected in patient EN/AR guides.
                </span>
              ) : (
                <span>
                  Jargon flagged in patient version: {jargonCheck.foundTerms.join(', ')} — consider simplifying before signing.
                </span>
              )}
            </div>
            <p className="pl-6 text-[11px] opacity-90">
              EN Readability: Grade {jargonCheck.englishGradeLevel} ({jargonCheck.readabilityLabel}) · Avg {jargonCheck.englishAvgWordsPerSentence} words/line · AR avg {jargonCheck.arabicAvgWordsPerSentence} words/line
            </p>
          </div>
          <span className="font-mono text-[11px] opacity-90 tabular-nums whitespace-nowrap">
            EN {jargonCheck.englishWordCount} words · AR {jargonCheck.arabicWordCount} words
          </span>
        </div>
      )}

      {/* Parallel EN & AR Patient Guides */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-6">
          <div className="border-b border-line pb-3">
            <h3 className="text-sm font-semibold text-ink">
              English Patient Guide (Plain Language)
            </h3>
            <p className="mt-0.5 text-[11px] text-ink-subtle">
              6th-grade reading level · No unexplained acronyms
            </p>
          </div>
          {editing ? (
            <textarea
              rows={11}
              value={currentReport.englishSummary}
              onChange={(e) => handleFieldEdit('englishSummary', e.target.value)}
              className="mt-4 w-full rounded-lg border border-line bg-canvas p-3 text-sm leading-7 text-ink focus:border-teal focus:outline-none"
            />
          ) : (
            <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-ink">
              {currentReport.englishSummary}
            </div>
          )}
        </section>

        <section
          dir="rtl"
          className="font-arabic rounded-xl border border-line bg-surface p-6 text-right"
        >
          <div className="border-b border-line pb-3">
            <h3 className="text-sm font-semibold text-ink">
              ملخص المريض باللغة العربية المبسّطة
            </h3>
            <p className="mt-0.5 text-[11px] text-ink-subtle">
              لغة واضحة خالية من المصطلحات الطبية المعقدة
            </p>
          </div>
          {editing ? (
            <textarea
              rows={11}
              dir="rtl"
              value={currentReport.arabicSummary}
              onChange={(e) => handleFieldEdit('arabicSummary', e.target.value)}
              className="font-arabic mt-4 w-full rounded-lg border border-line bg-canvas p-3 text-sm leading-8 text-ink focus:border-teal focus:outline-none"
            />
          ) : (
            <div className="mt-4 whitespace-pre-wrap text-sm leading-8 text-ink">
              {currentReport.arabicSummary}
            </div>
          )}
        </section>
      </div>

      {/* Print-Only Signature Verification Block */}
      {currentReport.status === 'Signed' && (
        <div className="hidden rounded-xl border border-line bg-surface p-5 text-xs print:block">
          <div className="font-semibold text-ink">
            Approved & Electronically Signed Clinical Packet
          </div>
          <p className="mt-1 font-mono text-ink-muted">
            Signed by: {currentReport.signedByDoctor} · Date:{' '}
            {currentReport.signedAt.slice(0, 16).replace('T', ' ')} UTC · Format:{' '}
            {currentReport.reportFormat ?? reportFormat}
          </p>
        </div>
      )}

      {/* Mandatory Attending Physician Sign-Off Gate */}
      <section className="rounded-xl border border-line bg-surface p-5 no-print">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h3 className="text-sm font-semibold text-ink">
              Mandatory Attending Physician Sign-Off
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              Per Phase 4 rules and Egyptian Law 151/2020 human-in-the-loop checkpoints, release actions (Copy / Print) stay locked until a named physician verifies both the clinical report and the EN/AR patient guide.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="text-xs">
                <span className="sr-only">Attending Physician Name</span>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  placeholder="Enter signing doctor name"
                  className="w-60 rounded-lg border border-line bg-canvas px-3 py-2 text-xs text-ink focus:border-teal focus:outline-none"
                />
              </label>

              <label className="flex items-center gap-2 text-xs text-ink">
                <input
                  type="checkbox"
                  checked={verifiedCheck}
                  onChange={(e) => setVerifiedCheck(e.target.checked)}
                  className="h-4 w-4 rounded border-line text-teal focus:ring-teal"
                />
                I verified clinical report accuracy and plain-language safety in EN & AR.
              </label>
            </div>

            {currentReport.status === 'Signed' && (
              <p className="mt-2 font-mono text-xs text-stable">
                Signed by {currentReport.signedByDoctor} on{' '}
                {currentReport.signedAt.slice(0, 16).replace('T', ' ')} UTC
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!verifiedCheck || !doctorName.trim()}
              onClick={handleSignOff}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-40 dark:bg-teal dark:text-slate-950 whitespace-nowrap"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {currentReport.status === 'Signed' ? 'Update Signature' : 'Sign & Approve Packet'}
            </button>

            <button
              type="button"
              disabled={currentReport.status !== 'Signed'}
              onClick={() => void handleCopyRelease()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-40 whitespace-nowrap"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Signed Packet
            </button>

            <button
              type="button"
              disabled={currentReport.status !== 'Signed'}
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted disabled:opacity-40 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
