export type DiseaseType = 'Essential HTN' | 'T2DM' | 'COPD' | 'HFrEF' | 'CKD';
export type SexType = 'M' | 'F';
export type AcuityStatus = 'STABLE' | 'RED FLAG';
export type NavSection =
  | 'overview'
  | 'kpis'
  | 'cases'
  | 'consult'
  | 'guidelines'
  | 'automation'
  | 'reports'
  | 'governance';

export interface PatientCase {
  id: string;
  age: number;
  sex: SexType;
  diagnosis: DiseaseType;
  encounterDate: string; // YYYY-MM-DD
  bpSystolic: number;
  bpDiastolic: number;
  hr: number;
  spo2: number;
  tempC?: number;
  symptom: string;
  vitalsRaw: string;
  biomarkersRaw: string;
  // Optional structured numeric biomarkers for exact KPI & red-flag evaluation
  egfr?: number;
  potassium?: number;
  creatinine?: number;
  uacr?: number;
  hba1c?: number;
  glucose?: number;
  hco3?: number;
  fev1Fvc?: number;
  fev1Pred?: number;
  pco2?: number;
  eosinophils?: number;
  lvef?: number;
  ntProBnp?: number;
  nyhaClass?: string;
  acuityStatus: AcuityStatus;
  acuityLabel: string; // e.g. 'STABLE' or 'RED FLAG: HTN Emergency'
  disposition: string;
  isBaseline?: boolean;
  createdAt?: string;
}

export interface RedFlagEvaluation {
  isRedFlag: boolean;
  severity: 'NONE' | 'HIGH' | 'CRITICAL';
  label: string;
  reasons: string[];
  hookAction: string;
  assignedRole: string;
}

export interface KpiResult {
  id: string;
  name: string;
  formulaText: string;
  targetLabel: string;
  targetValue: number;
  comparator: '<' | '>';
  currentValue: number;
  unit: string;
  numeratorCount: number;
  denominatorCount: number;
  numeratorIds: string[];
  denominatorIds: string[];
  sourceFields: string;
  meetsTarget: boolean;
  note?: string;
}

export interface DiseaseStat {
  disease: DiseaseType;
  shortLabel: string;
  icd10: string;
  total: number;
  stable: number;
  redFlag: number;
  redFlagPct: number;
  sharePct: number;
  meanAge: number;
  maleCount: number;
  femaleCount: number;
}

export interface MonthlyTrendPoint {
  period: string;
  label: string;
  total: number;
  stable: number;
  redFlag: number;
  'Essential HTN': number;
  T2DM: number;
  COPD: number;
  HFrEF: number;
  CKD: number;
}

export interface AgeGroupPoint {
  group: string;
  total: number;
  male: number;
  female: number;
  redFlag: number;
}

export interface AnalyticsSummary {
  totalCases: number;
  stableCount: number;
  redFlagCount: number;
  redFlagRate: number;
  meanAge: number;
  minAge: number;
  maxAge: number;
  maleCount: number;
  femaleCount: number;
  malePct: number;
  femalePct: number;
  mostFrequentDisease: DiseaseStat | null;
  leastFrequentDisease: DiseaseStat | null;
  diseaseStats: DiseaseStat[];
  monthlyTrend: MonthlyTrendPoint[];
  weeklyTrend: { period: string; label: string; total: number; redFlag: number }[];
  ageGroups: AgeGroupPoint[];
  kpis: KpiResult[];
  redFlagCases: PatientCase[];
}

export interface AutomationLogEntry {
  id: string;
  timestamp: string;
  patientId: string;
  diagnosis: DiseaseType;
  severity: 'CRITICAL' | 'HIGH';
  triggerTitle: string;
  vitalsSummary: string;
  immediateAction: string;
  hookAction: string;
  assignedRole: string;
  status: 'Logged' | 'Acknowledged';
  source: 'Baseline Audit' | 'Live Trigger';
}

export type ClinicalReportFormat =
  | 'SOAP Note'
  | 'Discharge Summary'
  | 'Referral Letter';

export interface PatientReportRecord {
  patientId: string;
  reportFormat?: ClinicalReportFormat;
  additionalHistory?: string;
  clinicalReport?: string;
  englishSummary: string;
  arabicSummary: string;
  generatedBy: 'Verified Template' | 'AI-Assisted (Gemini)';
  generatedAt: string;
  signedByDoctor: string;
  signedAt: string;
  status: 'Draft' | 'Signed';
  doctorVerified: boolean;
}

export interface ConsultMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citedGuidelines?: string[];
  citedPatientIds?: string[];
  safetyNote?: string;
  isAiGenerated?: boolean;
  timestamp: string;
  error?: boolean;
}

export interface DiseaseGuideline {
  id: DiseaseType;
  name: string;
  shortName: string;
  icd10: string;
  epidemiology: string;
  globalPrevalencePct: number;
  outpatientBurdenPct: number;
  justification: string;
  definitionCriteria: string;
  keyHistory: string;
  examAndInvestigations: string;
  redFlagAlerts: string;
  guidelineManagement: string;
  goldStandardDiagnostic: string;
  primaryRedFlagTrigger: string;
  firstLineTherapy: string;
  primaryTarget: string;
  citationTitle: string;
  citationJournal: string;
  pmid: string;
  doi: string;
  guardrail?: string;
  intakeFields: string[];
}

export interface PromptTemplateItem {
  id: string;
  disease: DiseaseType;
  category: string;
  title: string;
  score?: number;
  groundingScore?: number;
  safetyScore?: number;
  sourceStatus: 'PDF Tested' | 'Companion Template';
  targetApplication: string;
  promptText: string;
  empiricalResult: string;
  safetyGuardrail: string;
}

export interface DashboardFilters {
  search: string;
  disease: DiseaseType | 'ALL';
  acuity: AcuityStatus | 'ALL';
  sex: SexType | 'ALL';
  month: string; // 'ALL' | '2026-10' | '2026-11' | '2026-12' | etc.
}
