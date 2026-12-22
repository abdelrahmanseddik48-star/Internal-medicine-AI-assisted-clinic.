import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  FileSpreadsheet,
  FileText,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { DISEASE_ORDER } from '../data/phase1Knowledge';
import type { DashboardFilters, PatientCase } from '../types/clinic';
import { casesToCsv, downloadTextFile, parseImportedCases } from '../utils/csvAndReports';

interface CaseLogViewProps {
  cases: PatientCase[];
  allCases: PatientCase[];
  filters: DashboardFilters;
  onFilterChange: (patch: Partial<DashboardFilters>) => void;
  onResetFilters: () => void;
  onAddCase: () => void;
  onEditCase: (patient: PatientCase) => void;
  onDeleteCase: (patientId: string) => void;
  onSelectCase: (patient: PatientCase) => void;
  onOpenReport: (patientId: string) => void;
  onImportCases: (incoming: PatientCase[], mode: 'append' | 'replace') => void;
  onOpenGoogleForms: () => void;
  onResetBaseline: () => void;
}

type SortKey = 'id' | 'age' | 'diagnosis' | 'encounterDate' | 'acuityStatus';

export function CaseLogView({
  cases,
  allCases,
  filters,
  onFilterChange,
  onResetFilters,
  onAddCase,
  onEditCase,
  onDeleteCase,
  onSelectCase,
  onOpenReport,
  onImportCases,
  onOpenGoogleForms,
  onResetBaseline,
}: CaseLogViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('id');
  const [sortAsc, setSortAsc] = useState(true);
  const [importPreview, setImportPreview] = useState<{
    filename: string;
    validCases: PatientCase[];
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((prev) => !prev);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const sortedCases = useMemo(() => {
    return [...cases].sort((a, b) => {
      const mul = sortAsc ? 1 : -1;
      if (sortKey === 'age') return (a.age - b.age) * mul;
      return String(a[sortKey]).localeCompare(String(b[sortKey]), undefined, { numeric: true }) * mul;
    });
  }, [cases, sortKey, sortAsc]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const result = parseImportedCases(text, file.name);
      setImportPreview({
        filename: file.name,
        validCases: result.validCases,
        errors: result.errors,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            Master Synthetic Patient Case Log
          </h2>
          <p className="mt-1 text-sm text-ink-muted tabular-nums">
            Showing <span className="font-mono font-medium text-ink">{cases.length}</span> of{' '}
            <span className="font-mono">{allCases.length}</span> synthetic records · Changes update all charts and KPIs immediately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={onOpenGoogleForms}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal/50 bg-teal-soft px-3 py-2 text-xs font-semibold text-teal transition-colors hover:bg-teal/15 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Google Form
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV/JSON
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                casesToCsv(allCases),
                `im-clinic-cases-${new Date().toISOString().slice(0, 10)}.csv`,
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                JSON.stringify(allCases, null, 2),
                `im-clinic-cases-${new Date().toISOString().slice(0, 10)}.json`,
                'application/json'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={onResetBaseline}
            title="Restore original 35 synthetic baseline records"
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink-muted transition-colors hover:text-ink whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset 35
          </button>
          <button
            type="button"
            onClick={onAddCase}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-teal dark:text-slate-950 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Case
          </button>
        </div>
      </div>

      {/* Import Validation Preview Banner */}
      {importPreview && (
        <div className="rounded-xl border border-line-strong bg-surface p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Import Preview: {importPreview.filename}
              </h3>
              <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                {importPreview.validCases.length} valid records parsed
                {importPreview.errors.length > 0
                  ? ` · ${importPreview.errors.length} skipped rows`
                  : ' · Zero validation errors'}
              </p>
              {importPreview.errors.length > 0 && (
                <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-danger">
                  {importPreview.errors.slice(0, 4).map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setImportPreview(null)}
                className="rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={importPreview.validCases.length === 0}
                onClick={() => {
                  onImportCases(importPreview.validCases, 'append');
                  setImportPreview(null);
                }}
                className="rounded-lg border border-line bg-surface-muted px-3 py-1.5 text-xs font-medium text-ink hover:bg-line disabled:opacity-50"
              >
                Append ({importPreview.validCases.length})
              </button>
              <button
                type="button"
                disabled={importPreview.validCases.length === 0}
                onClick={() => {
                  onImportCases(importPreview.validCases, 'replace');
                  setImportPreview(null);
                }}
                className="rounded-lg bg-navy px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 dark:bg-teal dark:text-slate-950"
              >
                Replace Dataset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[240px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-subtle" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
            placeholder="Search ID, diagnosis, symptom, lab, or action..."
            className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-xs text-ink placeholder:text-ink-subtle focus:border-teal focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter diagnosis"
          value={filters.disease}
          onChange={(e) =>
            onFilterChange({ disease: e.target.value as DashboardFilters['disease'] })
          }
          className="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-teal focus:outline-none"
        >
          <option value="ALL">All diagnoses</option>
          {DISEASE_ORDER.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter acuity"
          value={filters.acuity}
          onChange={(e) =>
            onFilterChange({ acuity: e.target.value as DashboardFilters['acuity'] })
          }
          className="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-teal focus:outline-none"
        >
          <option value="ALL">All acuity</option>
          <option value="STABLE">Stable</option>
          <option value="RED FLAG">Red flag</option>
        </select>

        <select
          aria-label="Filter sex"
          value={filters.sex}
          onChange={(e) =>
            onFilterChange({ sex: e.target.value as DashboardFilters['sex'] })
          }
          className="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-teal focus:outline-none"
        >
          <option value="ALL">All sexes</option>
          <option value="M">Male</option>
          <option value="F">Female</option>
        </select>

        {(filters.search || filters.disease !== 'ALL' || filters.acuity !== 'ALL' || filters.sex !== 'ALL' || filters.month !== 'ALL') && (
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-medium text-teal hover:underline whitespace-nowrap"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* High-Density Data Table */}
      <div className="clinic-card overflow-hidden rounded-xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-line bg-surface-muted/70 font-medium text-ink-subtle">
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('id')}
                    className="inline-flex items-center gap-1 hover:text-ink whitespace-nowrap"
                  >
                    Patient ID <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('age')}
                    className="inline-flex items-center gap-1 hover:text-ink whitespace-nowrap"
                  >
                    Age / Sex <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('diagnosis')}
                    className="inline-flex items-center gap-1 hover:text-ink whitespace-nowrap"
                  >
                    Diagnosis <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('encounterDate')}
                    className="inline-flex items-center gap-1 hover:text-ink whitespace-nowrap"
                  >
                    Date <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">Vitals & Presentation</th>
                <th className="px-3 py-3">Biomarkers & Labs</th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('acuityStatus')}
                    className="inline-flex items-center gap-1 hover:text-ink whitespace-nowrap"
                  >
                    Acuity <ArrowDownUp className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">Disposition & Action</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sortedCases.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm text-ink-muted">
                    No cases match your current search or filters.
                  </td>
                </tr>
              ) : (
                sortedCases.map((c) => {
                  const isRed = c.acuityStatus === 'RED FLAG';
                  return (
                    <tr
                      key={c.id}
                      className={`transition-colors ${
                        isRed
                          ? 'bg-danger-soft/55 hover:bg-danger-soft/85'
                          : 'hover:bg-surface-muted/60'
                      }`}
                    >
                      <td className="px-4 py-3 align-top">
                        <button
                          type="button"
                          onClick={() => onSelectCase(c)}
                          className="font-mono font-semibold text-teal hover:underline whitespace-nowrap"
                        >
                          {c.id}
                        </button>
                        {!c.isBaseline && (
                          <div className="mt-0.5 text-[10px] font-medium text-ink-subtle">
                            Added live
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 align-top font-mono text-ink whitespace-nowrap tabular-nums">
                        {c.age}y / {c.sex}
                      </td>
                      <td className="px-3 py-3 align-top font-medium text-ink whitespace-nowrap">
                        {c.diagnosis}
                      </td>
                      <td className="px-3 py-3 align-top font-mono text-ink-muted whitespace-nowrap tabular-nums">
                        {c.encounterDate}
                      </td>
                      <td className="min-w-[200px] px-3 py-3 align-top">
                        <div className="font-mono text-ink tabular-nums">{c.vitalsRaw}</div>
                        <div className="mt-0.5 text-ink-muted">{c.symptom}</div>
                      </td>
                      <td className="min-w-[165px] px-3 py-3 align-top font-mono text-ink-muted">
                        {c.biomarkersRaw}
                      </td>
                      <td className="px-3 py-3 align-top whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            isRed ? 'text-danger' : 'text-stable'
                          }`}
                        >
                          {isRed ? c.acuityLabel : 'STABLE'}
                        </span>
                      </td>
                      <td className="min-w-[180px] px-3 py-3 align-top text-ink-muted">
                        {c.disposition}
                      </td>
                      <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenReport(c.id)}
                            title="Generate EN/AR patient summary"
                            className="rounded p-1.5 text-ink-muted hover:bg-surface hover:text-teal"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditCase(c)}
                            title="Edit case"
                            className="rounded p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteCase(c.id)}
                            title="Delete case"
                            className="rounded p-1.5 text-ink-muted hover:bg-danger-soft hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
