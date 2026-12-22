import { BASELINE_AUTOMATION_LOGS, BASELINE_CASES } from '../data/baselineCases';
import type {
  AutomationLogEntry,
  PatientCase,
  PatientReportRecord,
} from '../types/clinic';

const KEYS = {
  cases: 'im-clinic-cases-v1',
  automation: 'im-clinic-automation-v1',
  reports: 'im-clinic-reports-v1',
  theme: 'im-clinic-theme',
};

export function loadCases(): PatientCase[] {
  try {
    const raw = localStorage.getItem(KEYS.cases);
    if (!raw) return BASELINE_CASES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : BASELINE_CASES;
  } catch {
    return BASELINE_CASES;
  }
}

export function saveCases(cases: PatientCase[]): void {
  try {
    localStorage.setItem(KEYS.cases, JSON.stringify(cases));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export function loadAutomationLogs(): AutomationLogEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.automation);
    if (!raw) return BASELINE_AUTOMATION_LOGS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : BASELINE_AUTOMATION_LOGS;
  } catch {
    return BASELINE_AUTOMATION_LOGS;
  }
}

export function saveAutomationLogs(logs: AutomationLogEntry[]): void {
  try {
    localStorage.setItem(KEYS.automation, JSON.stringify(logs));
  } catch {
    // ignore
  }
}

export function loadReports(): Record<string, PatientReportRecord> {
  try {
    const raw = localStorage.getItem(KEYS.reports);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveReports(reports: Record<string, PatientReportRecord>): void {
  try {
    localStorage.setItem(KEYS.reports, JSON.stringify(reports));
  } catch {
    // ignore
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const raw = localStorage.getItem(KEYS.theme);
    return raw === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}
