import { FileText, Pencil, Trash2, X } from 'lucide-react';
import { DISEASE_GUIDELINES } from '../data/phase1Knowledge';
import type { PatientCase } from '../types/clinic';

interface PatientDetailModalProps {
  patient: PatientCase | null;
  onClose: () => void;
  onEdit: (patient: PatientCase) => void;
  onDelete: (patientId: string) => void;
  onOpenReport: (patientId: string) => void;
}

export function PatientDetailModal({
  patient,
  onClose,
  onEdit,
  onDelete,
  onOpenReport,
}: PatientDetailModalProps) {
  if (!patient) return null;

  const guideline = DISEASE_GUIDELINES.find((g) => g.id === patient.diagnosis);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Patient ${patient.id}`}
        className="relative z-10 w-full max-w-2xl overflow-hidden rounded-xl border border-line bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
              <span className="font-mono font-semibold text-ink">{patient.id}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{patient.encounterDate}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {patient.age}y / {patient.sex === 'M' ? 'Male' : 'Female'}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={`font-semibold ${
                  patient.acuityStatus === 'RED FLAG' ? 'text-danger' : 'text-stable'
                }`}
              >
                {patient.acuityLabel}
              </span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-ink">
              {patient.diagnosis} {guideline ? `(${guideline.icd10})` : ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close patient details"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5 text-sm">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="border-b border-line pb-2">
              <div className="text-xs text-ink-subtle">Blood Pressure</div>
              <div className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                {patient.bpSystolic}/{patient.bpDiastolic}
              </div>
            </div>
            <div className="border-b border-line pb-2">
              <div className="text-xs text-ink-subtle">Heart Rate</div>
              <div className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                {patient.hr} bpm
              </div>
            </div>
            <div className="border-b border-line pb-2">
              <div className="text-xs text-ink-subtle">SpO2</div>
              <div className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                {patient.spo2}%
              </div>
            </div>
            <div className="border-b border-line pb-2">
              <div className="text-xs text-ink-subtle">Temp</div>
              <div className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                {patient.tempC ? `${patient.tempC}°C` : '—'}
              </div>
            </div>
          </div>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium text-ink-subtle">Symptom Presentation</dt>
              <dd className="mt-0.5 text-ink">{patient.symptom}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-subtle">Biomarkers & Key Labs</dt>
              <dd className="mt-0.5 font-mono text-xs text-ink">{patient.biomarkersRaw}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-ink-subtle">
                Clinical Disposition & GDMT Action
              </dt>
              <dd className="mt-0.5 text-ink">{patient.disposition}</dd>
            </div>
          </dl>

          {guideline && (
            <div className="rounded-lg border border-line bg-surface-muted/60 p-4 text-xs">
              <div className="font-semibold text-ink">
                Verified Guideline Reference ({guideline.icd10})
              </div>
              <p className="mt-1 text-ink-muted">{guideline.primaryTarget} · {guideline.firstLineTherapy}</p>
              <p className="mt-1 font-mono text-ink-subtle">
                PMID: {guideline.pmid} · DOI: {guideline.doi}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={() => {
              onDelete(patient.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-danger transition-colors hover:bg-danger-soft"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete case
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onEdit(patient);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenReport(patient.id);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-teal dark:text-slate-950"
            >
              <FileText className="h-3.5 w-3.5" />
              Patient Summary (EN/AR)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
