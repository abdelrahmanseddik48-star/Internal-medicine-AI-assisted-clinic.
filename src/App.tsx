import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BellRing,
  BookOpen,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { BASELINE_AUTOMATION_LOGS, BASELINE_CASES } from './data/baselineCases';
import type {
  AutomationLogEntry,
  DashboardFilters,
  NavSection,
  PatientCase,
  PatientReportRecord,
} from './types/clinic';
import {
  computeAnalytics,
  evaluateRedFlags,
  filterCases,
} from './utils/analytics';
import {
  loadAutomationLogs,
  loadCases,
  loadReports,
  loadTheme,
  saveAutomationLogs,
  saveCases,
  saveReports,
  saveTheme,
} from './utils/storage';
import { OverviewView } from './components/OverviewView';
import { KpiMatrixView } from './components/KpiMatrixView';
import { CaseLogView } from './components/CaseLogView';
import { AiConsultView } from './components/AiConsultView';
import { GuidelinesView } from './components/GuidelinesView';
import { AutomationView } from './components/AutomationView';
import { ReportsView } from './components/ReportsView';
import { GovernanceView } from './components/GovernanceView';
import { TraceabilityDrawer } from './components/TraceabilityDrawer';
import { PatientDetailModal } from './components/PatientDetailModal';
import { CaseIntakeDrawer } from './components/CaseIntakeDrawer';
import { GoogleFormsModal } from './components/GoogleFormsModal';

const NAV_ITEMS: { id: NavSection; label: string; group: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', group: 'Phase 2 · Management', icon: LayoutDashboard },
  { id: 'kpis', label: 'KPI Matrix', group: 'Phase 2 · Management', icon: Activity },
  { id: 'cases', label: 'Case Log', group: 'Phase 2 · Management', icon: ClipboardList },
  { id: 'consult', label: 'AI Consult', group: 'Phase 2 · Management', icon: MessageSquareText },
  { id: 'guidelines', label: 'Knowledge & Prompts', group: 'Connected Phases', icon: BookOpen },
  { id: 'automation', label: 'Red-Flag Log', group: 'Connected Phases', icon: BellRing },
  { id: 'reports', label: 'Clinical Reports', group: 'Connected Phases', icon: FileText },
  { id: 'governance', label: 'Safety & Tools', group: 'Connected Phases', icon: ShieldCheck },
];

const INITIAL_FILTERS: DashboardFilters = {
  search: '',
  disease: 'ALL',
  acuity: 'ALL',
  sex: 'ALL',
  month: 'ALL',
};

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Overview Analytics',
  kpis: 'KPI Definitions & Traceability',
  cases: 'Synthetic Case Log',
  consult: 'AI Clinical Consult',
  guidelines: 'Phase 1 Knowledge & Prompts',
  automation: 'Phase 3 Red-Flag Automation',
  reports: 'Phase 4 Clinical & Patient Reports (EN / AR)',
  governance: 'Safety & Governance',
};

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [section, setSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [cases, setCases] = useState<PatientCase[]>(() => loadCases());
  const [automationLogs, setAutomationLogs] = useState<AutomationLogEntry[]>(() =>
    loadAutomationLogs()
  );
  const [savedReports, setSavedReports] = useState<Record<string, PatientReportRecord>>(() =>
    loadReports()
  );
  const [filters, setFilters] = useState<DashboardFilters>(INITIAL_FILTERS);

  const [intakeOpen, setIntakeOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<PatientCase | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<PatientCase | null>(null);
  const [reportPatientId, setReportPatientId] = useState<string | null>(null);
  const [googleFormsOpen, setGoogleFormsOpen] = useState(false);

  const [traceability, setTraceability] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
    numeratorIds: string[];
    denominatorIds?: string[];
  }>({
    open: false,
    title: '',
    subtitle: '',
    numeratorIds: [],
  });

  const [toast, setToast] = useState<string | null>(null);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveCases(cases);
  }, [cases]);

  useEffect(() => {
    saveAutomationLogs(automationLogs);
  }, [automationLogs]);

  useEffect(() => {
    saveReports(savedReports);
  }, [savedReports]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3600);
  };

  const filteredCases = useMemo(() => filterCases(cases, filters), [cases, filters]);
  const filteredAnalytics = useMemo(() => computeAnalytics(filteredCases), [filteredCases]);
  const fullAnalytics = useMemo(() => computeAnalytics(cases), [cases]);

  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    cases.forEach((c) => {
      if (/^\d{4}-\d{2}/.test(c.encounterDate)) {
        months.add(c.encounterDate.slice(0, 7));
      }
    });
    return Array.from(months).sort();
  }, [cases]);

  const unreviewedAlertsCount = useMemo(
    () => automationLogs.filter((l) => l.status === 'Logged').length,
    [automationLogs]
  );

  const handleFilterChange = (patch: Partial<DashboardFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => setFilters(INITIAL_FILTERS);

  const handleOpenAddCase = () => {
    setEditingCase(null);
    setIntakeOpen(true);
  };

  const handleOpenEditCase = (patient: PatientCase) => {
    setEditingCase(patient);
    setIntakeOpen(true);
  };

  const handleSaveCase = (patient: PatientCase, isEdit: boolean) => {
    setCases((prev) => {
      if (isEdit) {
        return prev.map((c) => (c.id === patient.id ? patient : c));
      }
      return [...prev, patient];
    });

    const evalResult = evaluateRedFlags({
      diagnosis: patient.diagnosis,
      bpSystolic: patient.bpSystolic,
      bpDiastolic: patient.bpDiastolic,
      hr: patient.hr,
      spo2: patient.spo2,
      tempC: patient.tempC,
      symptom: patient.symptom,
      egfr: patient.egfr,
      potassium: patient.potassium,
      glucose: patient.glucose,
      hco3: patient.hco3,
      pco2: patient.pco2,
      lvef: patient.lvef,
      ntProBnp: patient.ntProBnp,
    });

    if (evalResult.isRedFlag) {
      const entry: AutomationLogEntry = {
        id: `LIVE-${patient.id}-${Date.now()}`,
        timestamp: new Date().toISOString(),
        patientId: patient.id,
        diagnosis: patient.diagnosis,
        severity: evalResult.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
        triggerTitle: evalResult.reasons[0] ?? patient.acuityLabel,
        vitalsSummary: `${patient.vitalsRaw} · ${patient.biomarkersRaw}`,
        immediateAction: patient.disposition,
        hookAction: evalResult.hookAction,
        assignedRole: evalResult.assignedRole,
        status: 'Logged',
        source: 'Live Trigger',
      };
      setAutomationLogs((prev) => [entry, ...prev]);
      showToast(
        `${isEdit ? 'Updated' : 'Added'} ${patient.id} — RED FLAG triggered in Phase 3 Automation Log.`
      );
    } else {
      showToast(
        `${isEdit ? 'Updated' : 'Added'} ${patient.id}. Dashboard KPIs and charts recalculated.`
      );
    }
  };

  const handleDeleteCase = (patientId: string) => {
    setCases((prev) => prev.filter((c) => c.id !== patientId));
    showToast(`Deleted synthetic record ${patientId}.`);
  };

  const handleImportCases = (incoming: PatientCase[], mode: 'append' | 'replace') => {
    const newLogs: AutomationLogEntry[] = [];
    const checkAndQueueAlert = (c: PatientCase) => {
      const ev = evaluateRedFlags({
        diagnosis: c.diagnosis,
        bpSystolic: c.bpSystolic,
        bpDiastolic: c.bpDiastolic,
        hr: c.hr,
        spo2: c.spo2,
        tempC: c.tempC,
        symptom: c.symptom,
        egfr: c.egfr,
        potassium: c.potassium,
        glucose: c.glucose,
        hco3: c.hco3,
        pco2: c.pco2,
        lvef: c.lvef,
        ntProBnp: c.ntProBnp,
      });
      if (ev.isRedFlag) {
        newLogs.push({
          id: `SYNC-${c.id}-${Date.now()}-${newLogs.length}`,
          timestamp: new Date().toISOString(),
          patientId: c.id,
          diagnosis: c.diagnosis,
          severity: ev.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
          triggerTitle: ev.reasons[0] ?? c.acuityLabel,
          vitalsSummary: `${c.vitalsRaw} · ${c.biomarkersRaw}`,
          immediateAction: c.disposition,
          hookAction: ev.hookAction,
          assignedRole: ev.assignedRole,
          status: 'Logged',
          source: 'Live Trigger',
        });
      }
    };

    if (mode === 'replace') {
      incoming.forEach(checkAndQueueAlert);
      setCases(incoming);
      if (newLogs.length > 0) {
        setAutomationLogs((prev) => [...newLogs, ...prev]);
      }
      showToast(
        `Replaced dataset with ${incoming.length} records${
          newLogs.length > 0 ? ` (${newLogs.length} red-flag alerts logged)` : ''
        }.`
      );
    } else {
      const existingIds = new Set(cases.map((c) => c.id.toLowerCase()));
      const unique = incoming.filter((c) => !existingIds.has(c.id.toLowerCase()));
      unique.forEach(checkAndQueueAlert);
      if (unique.length > 0) {
        setCases((prev) => [...prev, ...unique]);
      }
      if (newLogs.length > 0) {
        setAutomationLogs((prev) => [...newLogs, ...prev]);
      }
      showToast(
        unique.length > 0
          ? `Added ${unique.length} new record(s)${
              newLogs.length > 0 ? ` · ${newLogs.length} red-flag alert(s) logged` : ''
            }.`
          : 'All synced records were already present in the Case Log.'
      );
    }
  };

  const handleResetBaseline = () => {
    setCases(BASELINE_CASES);
    setAutomationLogs(BASELINE_AUTOMATION_LOGS);
    setFilters(INITIAL_FILTERS);
    showToast('Restored original 35 synthetic baseline records (PAT-101 to PAT-135).');
  };

  const handleAcknowledgeLog = (logId: string) => {
    setAutomationLogs((prev) =>
      prev.map((l) => (l.id === logId ? { ...l, status: 'Acknowledged' } : l))
    );
    showToast('Red-flag alert marked as reviewed by attending clinician.');
  };

  const handleSelectPatientById = (patientId: string) => {
    const found = cases.find((c) => c.id === patientId);
    if (found) setSelectedPatient(found);
    else showToast(`Patient ${patientId} is not in the current case log.`);
  };

  const handleOpenReport = (patientId: string) => {
    setReportPatientId(patientId);
    setSection('reports');
  };

  const handleOpenTraceability = (
    title: string,
    subtitle: string,
    ids: string[],
    denominatorIds?: string[]
  ) => {
    setTraceability({
      open: true,
      title,
      subtitle,
      numeratorIds: ids,
      denominatorIds,
    });
  };

  const handleSaveReport = (report: PatientReportRecord) => {
    setSavedReports((prev) => ({ ...prev, [report.patientId]: report }));
  };

  const isDark = theme === 'dark';

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex min-h-16 items-center justify-between border-b border-white/10 px-5 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" fill="#0d9488" fillOpacity="0.22" />
            <path
              d="M12 7v10M7 12h10"
              stroke="#5eead4"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span className="text-[13px] font-bold leading-snug tracking-tight text-white">
            Internal medicine AI assisted clinic
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation menu"
          className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {['Phase 2 · Management', 'Connected Phases'].map((groupName) => (
          <div key={groupName}>
            <div className="px-3 pb-2 text-[11px] font-medium text-slate-400">
              {groupName}
            </div>
            <ul className="space-y-1">
              {NAV_ITEMS.filter((item) => item.group === groupName).map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-teal-400/18 text-teal-200 ring-1 ring-inset ring-teal-300/25'
                          : 'text-slate-300 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-teal-300' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.id === 'automation' && unreviewedAlertsCount > 0 && (
                        <span className="font-mono text-[11px] font-semibold text-rose-300 tabular-nums">
                          {unreviewedAlertsCount}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-white/10 px-5 py-4 text-[11px] leading-relaxed text-slate-300">
        <div className="font-semibold text-white">Synthetic Cohort Only</div>
        <div className="mt-0.5 tabular-nums text-slate-400">
          {cases.length} cases · {fullAnalytics.redFlagCount} red-flag · Law 151/2020
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink">
      {/* Desktop Sidebar */}
      <aside className="clinic-sidebar hidden w-[252px] shrink-0 border-r lg:block no-print">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="clinic-sidebar relative z-10 h-full w-[264px] border-r shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Breadcrumb left — Actions right */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-surface/95 px-4 shadow-[0_1px_2px_rgba(14,42,71,0.03)] backdrop-blur-sm sm:px-6 lg:px-8 no-print">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-ink-muted hover:bg-surface-muted hover:text-ink lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-ink-subtle sm:inline whitespace-nowrap">
                Internal Medicine Clinic
              </span>
              <span aria-hidden="true" className="hidden text-ink-subtle sm:inline">
                /
              </span>
              <h1 className="truncate font-semibold text-ink">
                {SECTION_TITLES[section]}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddCase}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-navy px-3.5 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-teal dark:text-slate-950 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Case
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {section === 'overview' && (
            <OverviewView
              analytics={filteredAnalytics}
              filteredCaseIds={filteredCases.map((c) => c.id)}
              availableMonths={availableMonths}
              totalUnfilteredCount={cases.length}
              filters={filters}
              isDark={isDark}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
              onOpenTraceability={handleOpenTraceability}
              onNavigate={setSection}
            />
          )}

          {section === 'kpis' && (
            <KpiMatrixView
              kpis={fullAnalytics.kpis}
              totalCases={cases.length}
              onOpenTraceability={handleOpenTraceability}
            />
          )}

          {section === 'cases' && (
            <CaseLogView
              cases={filteredCases}
              allCases={cases}
              filters={filters}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
              onAddCase={handleOpenAddCase}
              onEditCase={handleOpenEditCase}
              onDeleteCase={handleDeleteCase}
              onSelectCase={setSelectedPatient}
              onOpenReport={handleOpenReport}
              onImportCases={handleImportCases}
              onOpenGoogleForms={() => setGoogleFormsOpen(true)}
              onResetBaseline={handleResetBaseline}
            />
          )}

          {section === 'consult' && (
            <AiConsultView
              cases={cases}
              analytics={fullAnalytics}
              onSelectPatientId={handleSelectPatientById}
            />
          )}

          {section === 'guidelines' && <GuidelinesView />}

          {section === 'automation' && (
            <AutomationView
              logs={automationLogs}
              onAcknowledge={handleAcknowledgeLog}
              onSelectPatientId={handleSelectPatientById}
              onAddCase={handleOpenAddCase}
            />
          )}

          {section === 'reports' && (
            <ReportsView
              cases={cases}
              initialPatientId={reportPatientId}
              savedReports={savedReports}
              onSaveReport={handleSaveReport}
              onNotify={showToast}
            />
          )}

          {section === 'governance' && <GovernanceView />}
        </main>

        <footer className="border-t border-line px-4 py-4 text-xs text-ink-subtle sm:px-6 lg:px-8 no-print">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
            <span>
              Internal Medicine AI-Assisted Clinic · Synthetic dataset only · Egyptian Law 151/2020 compliant
            </span>
            <span>AASTMT College of Medicine · New El-Alamein Campus · AI Minor Module 1</span>
          </div>
        </footer>
      </div>

      {/* Drawers & Modals */}
      <TraceabilityDrawer
        open={traceability.open}
        title={traceability.title}
        subtitle={traceability.subtitle}
        numeratorIds={traceability.numeratorIds}
        denominatorIds={traceability.denominatorIds}
        allCases={cases}
        onClose={() => setTraceability((prev) => ({ ...prev, open: false }))}
        onSelectPatient={setSelectedPatient}
        onOpenReportForPatient={handleOpenReport}
      />

      <PatientDetailModal
        patient={selectedPatient}
        onClose={() => setSelectedPatient(null)}
        onEdit={handleOpenEditCase}
        onDelete={handleDeleteCase}
        onOpenReport={handleOpenReport}
      />

      <CaseIntakeDrawer
        open={intakeOpen}
        editingCase={editingCase}
        allCases={cases}
        onClose={() => setIntakeOpen(false)}
        onSave={handleSaveCase}
      />

      <GoogleFormsModal
        open={googleFormsOpen}
        existingCases={cases}
        onClose={() => setGoogleFormsOpen(false)}
        onImportCases={handleImportCases}
        onNotify={showToast}
      />

      {/* Non-blocking Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-lg border border-line-strong bg-surface px-4 py-3 text-xs font-medium text-ink shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
