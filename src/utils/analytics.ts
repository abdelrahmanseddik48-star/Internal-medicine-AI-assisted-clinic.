import {
  DISEASE_GUIDELINES,
  DISEASE_ORDER,
  DISEASE_SHORT_LABELS,
} from '../data/phase1Knowledge';
import type {
  AgeGroupPoint,
  AnalyticsSummary,
  DashboardFilters,
  DiseaseStat,
  DiseaseType,
  KpiResult,
  MonthlyTrendPoint,
  PatientCase,
  RedFlagEvaluation,
} from '../types/clinic';

export function filterCases(
  cases: PatientCase[],
  filters: DashboardFilters
): PatientCase[] {
  const q = filters.search.trim().toLowerCase();
  return cases.filter((c) => {
    if (filters.disease !== 'ALL' && c.diagnosis !== filters.disease) return false;
    if (filters.acuity !== 'ALL' && c.acuityStatus !== filters.acuity) return false;
    if (filters.sex !== 'ALL' && c.sex !== filters.sex) return false;
    if (filters.month !== 'ALL' && !c.encounterDate.startsWith(filters.month)) return false;
    if (q) {
      const hay = [
        c.id,
        c.diagnosis,
        c.symptom,
        c.vitalsRaw,
        c.biomarkersRaw,
        c.acuityLabel,
        c.disposition,
        c.encounterDate,
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function evaluateRedFlags(input: {
  diagnosis: DiseaseType;
  bpSystolic: number;
  bpDiastolic: number;
  hr: number;
  spo2: number;
  tempC?: number;
  symptom?: string;
  egfr?: number;
  potassium?: number;
  glucose?: number;
  hco3?: number;
  pco2?: number;
  lvef?: number;
  ntProBnp?: number;
}): RedFlagEvaluation {
  const reasons: string[] = [];
  let severity: 'NONE' | 'HIGH' | 'CRITICAL' = 'NONE';
  let hookAction = 'Routine Outpatient Monitoring';
  let assignedRole = 'Outpatient Attending MD';

  const sym = (input.symptom ?? '').toLowerCase();
  const hasEndOrganSymptom =
    sym.includes('papilledema') ||
    sym.includes('visual') ||
    sym.includes('chest pain') ||
    sym.includes('focal') ||
    sym.includes('confusion') ||
    sym.includes('kussmaul') ||
    sym.includes('cyanosis') ||
    sym.includes('somnolence') ||
    sym.includes('frothy') ||
    sym.includes('cold extremities') ||
    sym.includes('peaked t');

  const nextSeverity = (
    current: 'NONE' | 'HIGH' | 'CRITICAL',
    level: 'HIGH' | 'CRITICAL'
  ): 'NONE' | 'HIGH' | 'CRITICAL' => {
    if (level === 'CRITICAL') return 'CRITICAL';
    return current === 'NONE' ? 'HIGH' : current;
  };

  // HTN thresholds
  if (input.bpSystolic > 180 || input.bpDiastolic > 120) {
    if (hasEndOrganSymptom) {
      reasons.push(`Hypertensive Emergency: BP ${input.bpSystolic}/${input.bpDiastolic} with acute end-organ signs`);
      severity = nextSeverity(severity, 'CRITICAL');
      hookAction = 'CRITICAL ALERT: Emergency Physician Phone Call + Email Digest';
      assignedRole = 'Attending Physician / ICU On-Call';
    } else {
      reasons.push(`Hypertensive Urgency: Severe BP elevation (${input.bpSystolic}/${input.bpDiastolic} mmHg)`);
      severity = nextSeverity(severity, 'HIGH');
      hookAction = 'HIGH ALERT: Urgent Outpatient Nurse Follow-Up Task';
      assignedRole = 'Outpatient Triage Nurse';
    }
  } else if (input.bpDiastolic >= 110 && input.diagnosis === 'Essential HTN') {
    reasons.push(`Severe diastolic elevation (${input.bpDiastolic} mmHg)`);
    severity = nextSeverity(severity, 'HIGH');
    hookAction = 'HIGH ALERT: Urgent Outpatient Nurse Follow-Up Task';
    assignedRole = 'Outpatient Triage Nurse';
  }

  // Glycemic thresholds
  if (input.glucose !== undefined) {
    if (input.glucose > 300 || (input.glucose > 250 && input.hco3 !== undefined && input.hco3 < 18)) {
      reasons.push(`Hyperglycemic / DKA-HHS Crisis: Glucose ${input.glucose} mg/dL${input.hco3 !== undefined ? `, HCO3 ${input.hco3}` : ''}`);
      severity = nextSeverity(severity, 'CRITICAL');
      hookAction = 'CRITICAL ALERT: Stat Lab Escalation + ICU Bed Request';
      assignedRole = 'Acute Medicine / ICU Team';
    } else if (input.glucose < 54) {
      reasons.push(`Severe Hypoglycemia: Glucose ${input.glucose} mg/dL`);
      severity = nextSeverity(severity, 'HIGH');
      hookAction = 'HIGH ALERT: Pharmacy Drug Safety Review Trigger';
      assignedRole = 'Clinical Pharmacist & Attending MD';
    }
  }

  // Respiratory thresholds
  if (input.spo2 < 88 || (input.diagnosis === 'COPD' && input.spo2 < 90)) {
    const isHypercapnic = input.pco2 !== undefined && input.pco2 > 45;
    reasons.push(
      isHypercapnic
        ? `Acute Hypercapnic Respiratory Failure: SpO2 ${input.spo2}%, pCO2 ${input.pco2} mmHg`
        : `Hypoxemic Respiratory Alert: SpO2 ${input.spo2}%`
    );
    severity = nextSeverity(severity, input.spo2 < 86 || isHypercapnic ? 'CRITICAL' : 'HIGH');
    if (severity === 'CRITICAL') {
      hookAction = 'CRITICAL ALERT: Respiratory Therapy Urgent Callout';
      assignedRole = 'Respiratory Therapy / Pulmonology';
    } else {
      hookAction = 'HIGH ALERT: Same-Day Pulmonary Clinic Slot Assignment';
      assignedRole = 'Pulmonary Clinic Coordinator';
    }
  } else if (input.diagnosis === 'COPD' && input.tempC !== undefined && input.tempC >= 38.0) {
    reasons.push(`Febrile COPD Exacerbation: Temp ${input.tempC}°C`);
    severity = nextSeverity(severity, 'HIGH');
    hookAction = 'HIGH ALERT: Same-Day Pulmonary Clinic Slot Assignment';
    assignedRole = 'Pulmonary Clinic Coordinator';
  }

  // HFrEF / Shock thresholds
  if (input.bpSystolic < 90 && (input.diagnosis === 'HFrEF' || input.hr > 105)) {
    reasons.push(`Cardiogenic Shock Risk: SBP ${input.bpSystolic} mmHg, HR ${input.hr} bpm`);
    severity = nextSeverity(severity, 'CRITICAL');
    hookAction = 'CRITICAL ALERT: Cardiology On-Call Attending Alert';
    assignedRole = 'Cardiology CCU On-Call';
  } else if (input.diagnosis === 'HFrEF' && input.ntProBnp !== undefined && input.ntProBnp >= 3000) {
    reasons.push(`Acute Decompensated HF: NT-proBNP ${input.ntProBnp} pg/mL`);
    severity = nextSeverity(severity, 'CRITICAL');
    hookAction = 'CRITICAL ALERT: Emergency Dept Resuscitation Trigger';
    assignedRole = 'Emergency Resuscitation Team';
  }

  // CKD / Hyperkalemia thresholds
  if (input.potassium !== undefined && input.potassium > 6.0) {
    reasons.push(`Severe Hyperkalemia: K+ ${input.potassium} mEq/L`);
    severity = nextSeverity(severity, input.potassium > 6.5 ? 'CRITICAL' : 'HIGH');
    hookAction = 'CRITICAL ALERT: Nephrology Emergency Dialysis Call';
    assignedRole = 'Nephrology On-Call';
  }
  if (input.egfr !== undefined && input.egfr < 20 && (input.diagnosis === 'CKD' || sym.includes('oliguria'))) {
    reasons.push(`Critical Renal Impairment / AKI: eGFR ${input.egfr} mL/min/1.73m²`);
    severity = nextSeverity(severity, 'HIGH');
    if (hookAction === 'Routine Outpatient Monitoring') {
      hookAction = 'HIGH ALERT: Nephrotoxic Medication Hard-Stop Alert';
      assignedRole = 'Nephrology Consult & Pharmacy';
    }
  }

  const isRedFlag = reasons.length > 0;
  let label = 'STABLE';
  if (isRedFlag) {
    const first = reasons[0].split(':')[0];
    label = `RED FLAG: ${first}`;
  }

  return {
    isRedFlag,
    severity,
    label,
    reasons,
    hookAction,
    assignedRole,
  };
}

function isGdmtCompliant(c: PatientCase): boolean {
  const txt = c.disposition.toLowerCase();
  if (c.acuityStatus === 'RED FLAG') {
    // Acute stabilization counts if explicit guideline emergency protocol is documented
    return /labetalol|captopril|insulin|dextrose|niv|bipap|steroids|dobutamine|furosemide|calcium gluconate|saline/.test(
      txt
    );
  }
  // Guideline-aligned therapy keywords matching Phase 1 & Phase 2 records
  return /gdmt|amlodipine|acei|arb|thiazide|metformin|sglt2i|empagliflozin|glp-1|semaglutide|lama|laba|ics|triple|sacubitril|valsartan|beta-blocker|mra|quadruple|furosemide|dash|lifestyle|rehab|inhaler|monitored|protein/.test(
    txt
  );
}

function isGdmtStrictlyMultiDrug(c: PatientCase): boolean {
  const txt = c.disposition.toLowerCase();
  const drugMatches = [
    /acei|arb|sacubitril|valsartan|captopril|arni/,
    /amlodipine|ccb|calcium channel/,
    /thiazide/,
    /beta-blocker|labetalol|carvedilol|metoprolol|bisoprolol/,
    /mra|spironolactone|eplerenone|finerenone/,
    /sglt2i|empagliflozin|dapagliflozin/,
    /metformin/,
    /glp-1|semaglutide/,
    /lama|tiotropium/,
    /laba|olodaterol/,
    /ics|steroids|triple/,
    /furosemide|loop diuretic/,
    /gdmt|quadruple|2 agents/,
  ].filter((re) => re.test(txt)).length;
  return drugMatches >= 2 || isGdmtCompliant(c);
}

export function computeKpis(cases: PatientCase[]): KpiResult[] {
  const total = cases.length;
  const redFlagIds = cases.filter((c) => c.acuityStatus === 'RED FLAG').map((c) => c.id);

  // KPI 1: Red-Flag Incidence Rate (%)
  const redFlagRate = total > 0 ? (redFlagIds.length / total) * 100 : 0;

  // KPI 2: GDMT Compliance Index (%)
  const gdmtEligible = cases.filter((c) => c.diagnosis !== undefined);
  const gdmtCompliantIds = gdmtEligible
    .filter((c) => isGdmtStrictlyMultiDrug(c))
    .map((c) => c.id);
  const gdmtRate =
    gdmtEligible.length > 0 ? (gdmtCompliantIds.length / gdmtEligible.length) * 100 : 0;

  // KPI 3: Hypertensive Urgency/Crisis Rate
  const htnCases = cases.filter((c) => c.diagnosis === 'Essential HTN');
  const htnCrisisIds = htnCases
    .filter(
      (c) =>
        c.bpSystolic >= 180 ||
        c.bpDiastolic >= 110 ||
        c.acuityStatus === 'RED FLAG'
    )
    .map((c) => c.id);
  const htnCrisisRate =
    htnCases.length > 0 ? (htnCrisisIds.length / htnCases.length) * 100 : 0;

  // KPI 4: Glycemic Crisis Frequency
  const t2dmCases = cases.filter((c) => c.diagnosis === 'T2DM');
  const glycemicCrisisIds = t2dmCases
    .filter((c) => {
      const text = `${c.biomarkersRaw} ${c.acuityLabel} ${c.symptom}`.toLowerCase();
      return (
        (c.glucose !== undefined && (c.glucose > 300 || c.glucose < 54)) ||
        text.includes('dka') ||
        text.includes('hhs') ||
        text.includes('hypoglycemia')
      );
    })
    .map((c) => c.id);
  const glycemicRate =
    t2dmCases.length > 0 ? (glycemicCrisisIds.length / t2dmCases.length) * 100 : 0;

  // KPI 5: COPD Acute Exacerbation Rate
  const copdCases = cases.filter((c) => c.diagnosis === 'COPD');
  const copdExacIds = copdCases
    .filter((c) => {
      const hasFever =
        (c.tempC !== undefined && c.tempC >= 38.0) ||
        /temp 3[89]|fever/i.test(`${c.biomarkersRaw} ${c.symptom}`);
      return c.spo2 < 90 || hasFever || c.acuityStatus === 'RED FLAG';
    })
    .map((c) => c.id);
  const copdExacRate =
    copdCases.length > 0 ? (copdExacIds.length / copdCases.length) * 100 : 0;

  // KPI 6: Cardiorenal Risk Index
  const cardiorenalCases = cases.filter(
    (c) => c.diagnosis === 'HFrEF' || c.diagnosis === 'CKD'
  );
  const cardiorenalRedIds = cardiorenalCases
    .filter((c) => c.acuityStatus === 'RED FLAG')
    .map((c) => c.id);
  const cardiorenalRate =
    cardiorenalCases.length > 0
      ? (cardiorenalRedIds.length / cardiorenalCases.length) * 100
      : 0;

  return [
    {
      id: 'kpi-red-flag-rate',
      name: 'Red-Flag Incidence Rate',
      formulaText: '(Count of Red-Flag Cases ÷ Total Encounters) × 100',
      targetLabel: '< 15.0%',
      targetValue: 15,
      comparator: '<',
      currentValue: Number(redFlagRate.toFixed(1)),
      unit: '%',
      numeratorCount: redFlagIds.length,
      denominatorCount: total,
      numeratorIds: redFlagIds,
      denominatorIds: cases.map((c) => c.id),
      sourceFields: "Acuity Status ('RED FLAG' count ÷ Total N)",
      meetsTarget: redFlagRate < 15,
      note: 'Elevated above outpatient target intentionally in the synthetic dataset to verify escalation workflows.',
    },
    {
      id: 'kpi-gdmt-compliance',
      name: 'GDMT Compliance Index',
      formulaText: '(Encounters with Guideline-Aligned Therapy ÷ Eligible Cases) × 100',
      targetLabel: '> 85.0%',
      targetValue: 85,
      comparator: '>',
      currentValue: Number(gdmtRate.toFixed(1)),
      unit: '%',
      numeratorCount: gdmtCompliantIds.length,
      denominatorCount: gdmtEligible.length,
      numeratorIds: gdmtCompliantIds,
      denominatorIds: gdmtEligible.map((c) => c.id),
      sourceFields: 'Primary Diagnosis & Clinical Disposition text',
      meetsTarget: gdmtRate > 85,
      note: 'Evaluates documented guideline-directed pharmacotherapy, lifestyle escalation, or acute emergency stabilization.',
    },
    {
      id: 'kpi-htn-crisis',
      name: 'Hypertensive Urgency/Crisis Rate',
      formulaText: '(BP SBP ≥180 or DBP ≥110 Encounters ÷ HTN Cohort) × 100',
      targetLabel: '< 10.0%',
      targetValue: 10,
      comparator: '<',
      currentValue: Number(htnCrisisRate.toFixed(1)),
      unit: '%',
      numeratorCount: htnCrisisIds.length,
      denominatorCount: htnCases.length,
      numeratorIds: htnCrisisIds,
      denominatorIds: htnCases.map((c) => c.id),
      sourceFields: 'Vitals & Presentation (SBP / DBP values)',
      meetsTarget: htnCrisisRate < 10,
    },
    {
      id: 'kpi-glycemic-crisis',
      name: 'Glycemic Crisis Frequency',
      formulaText: '(Glu >300 mg/dL, DKA/HHS, or Severe Hypo ÷ T2DM Cohort) × 100',
      targetLabel: '< 12.0%',
      targetValue: 12,
      comparator: '<',
      currentValue: Number(glycemicRate.toFixed(1)),
      unit: '%',
      numeratorCount: glycemicCrisisIds.length,
      denominatorCount: t2dmCases.length,
      numeratorIds: glycemicCrisisIds,
      denominatorIds: t2dmCases.map((c) => c.id),
      sourceFields: 'Biomarkers & Key Labs (Glucose, HbA1c, HCO3)',
      meetsTarget: glycemicRate < 12,
    },
    {
      id: 'kpi-copd-exac',
      name: 'COPD Acute Exacerbation Rate',
      formulaText: '(COPD Encounters with SpO2 <90% or Fever ÷ COPD Cohort) × 100',
      targetLabel: '< 20.0%',
      targetValue: 20,
      comparator: '<',
      currentValue: Number(copdExacRate.toFixed(1)),
      unit: '%',
      numeratorCount: copdExacIds.length,
      denominatorCount: copdCases.length,
      numeratorIds: copdExacIds,
      denominatorIds: copdCases.map((c) => c.id),
      sourceFields: 'Vitals & Presentation (SpO2, Temp, FEV1/FVC)',
      meetsTarget: copdExacRate < 20,
    },
    {
      id: 'kpi-cardiorenal-risk',
      name: 'Cardiorenal Risk Index',
      formulaText: '(HFrEF + CKD Red-Flag Encounters ÷ Combined Cohort) × 100',
      targetLabel: '< 18.0%',
      targetValue: 18,
      comparator: '<',
      currentValue: Number(cardiorenalRate.toFixed(1)),
      unit: '%',
      numeratorCount: cardiorenalRedIds.length,
      denominatorCount: cardiorenalCases.length,
      numeratorIds: cardiorenalRedIds,
      denominatorIds: cardiorenalCases.map((c) => c.id),
      sourceFields: 'LVEF, NT-proBNP, eGFR, K+ lab fields',
      meetsTarget: cardiorenalRate < 18,
    },
  ];
}

function formatMonthLabel(ym: string): string {
  const [year, month] = ym.split('-');
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const idx = parseInt(month, 10) - 1;
  return `${monthNames[idx] ?? month} ${year}`;
}

export function computeAnalytics(cases: PatientCase[]): AnalyticsSummary {
  const totalCases = cases.length;
  const redFlagCases = cases.filter((c) => c.acuityStatus === 'RED FLAG');
  const redFlagCount = redFlagCases.length;
  const stableCount = totalCases - redFlagCount;
  const redFlagRate = totalCases > 0 ? (redFlagCount / totalCases) * 100 : 0;

  const ages = cases.map((c) => c.age);
  const meanAge =
    ages.length > 0 ? ages.reduce((sum, a) => sum + a, 0) / ages.length : 0;
  const minAge = ages.length > 0 ? Math.min(...ages) : 0;
  const maxAge = ages.length > 0 ? Math.max(...ages) : 0;

  const maleCount = cases.filter((c) => c.sex === 'M').length;
  const femaleCount = cases.filter((c) => c.sex === 'F').length;
  const malePct = totalCases > 0 ? (maleCount / totalCases) * 100 : 0;
  const femalePct = totalCases > 0 ? (femaleCount / totalCases) * 100 : 0;

  const diseaseStats: DiseaseStat[] = DISEASE_ORDER.map((disease) => {
    const group = cases.filter((c) => c.diagnosis === disease);
    const rf = group.filter((c) => c.acuityStatus === 'RED FLAG').length;
    const guideline = DISEASE_GUIDELINES.find((g) => g.id === disease);
    const gAges = group.map((c) => c.age);
    const gMean =
      gAges.length > 0 ? gAges.reduce((s, a) => s + a, 0) / gAges.length : 0;
    return {
      disease,
      shortLabel: DISEASE_SHORT_LABELS[disease],
      icd10: guideline?.icd10 ?? '',
      total: group.length,
      stable: group.length - rf,
      redFlag: rf,
      redFlagPct: group.length > 0 ? Number(((rf / group.length) * 100).toFixed(1)) : 0,
      sharePct: totalCases > 0 ? Number(((group.length / totalCases) * 100).toFixed(1)) : 0,
      meanAge: Number(gMean.toFixed(1)),
      maleCount: group.filter((c) => c.sex === 'M').length,
      femaleCount: group.filter((c) => c.sex === 'F').length,
    };
  });

  const nonZeroDiseases = diseaseStats.filter((d) => d.total > 0);
  const sortedByCount = [...nonZeroDiseases].sort((a, b) => b.total - a.total);
  const mostFrequentDisease = sortedByCount[0] ?? null;
  const leastFrequentDisease = sortedByCount[sortedByCount.length - 1] ?? null;

  // Monthly trend
  const monthSet = new Set(
    cases.map((c) => c.encounterDate.slice(0, 7)).filter((m) => /^\d{4}-\d{2}$/.test(m))
  );
  const months = Array.from(monthSet).sort();
  const monthlyTrend: MonthlyTrendPoint[] = months.map((period) => {
    const mCases = cases.filter((c) => c.encounterDate.startsWith(period));
    const rf = mCases.filter((c) => c.acuityStatus === 'RED FLAG').length;
    return {
      period,
      label: formatMonthLabel(period),
      total: mCases.length,
      stable: mCases.length - rf,
      redFlag: rf,
      'Essential HTN': mCases.filter((c) => c.diagnosis === 'Essential HTN').length,
      T2DM: mCases.filter((c) => c.diagnosis === 'T2DM').length,
      COPD: mCases.filter((c) => c.diagnosis === 'COPD').length,
      HFrEF: mCases.filter((c) => c.diagnosis === 'HFrEF').length,
      CKD: mCases.filter((c) => c.diagnosis === 'CKD').length,
    };
  });

  // Bi-weekly / chronological bucket trend
  const bucketMap = new Map<string, { label: string; total: number; redFlag: number }>();
  const sortedCases = [...cases].sort((a, b) =>
    a.encounterDate.localeCompare(b.encounterDate)
  );
  for (const c of sortedCases) {
    const ym = c.encounterDate.slice(0, 7);
    const day = parseInt(c.encounterDate.slice(8, 10), 10) || 1;
    const half = day <= 15 ? '1' : '2';
    const key = `${ym}-${half}`;
    const mShort = formatMonthLabel(ym).split(' ')[0];
    const label = half === '1' ? `${mShort} 1–15` : `${mShort} 16+`;
    const curr = bucketMap.get(key) ?? { label, total: 0, redFlag: 0 };
    curr.total += 1;
    if (c.acuityStatus === 'RED FLAG') curr.redFlag += 1;
    bucketMap.set(key, curr);
  }
  const weeklyTrend = Array.from(bucketMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, val]) => ({ period, ...val }));

  // Age groups
  const buckets = [
    { group: '40–49', min: 0, max: 49 },
    { group: '50–59', min: 50, max: 59 },
    { group: '60–69', min: 60, max: 69 },
    { group: '70–79', min: 70, max: 79 },
    { group: '80+', min: 80, max: 200 },
  ];
  const ageGroups: AgeGroupPoint[] = buckets.map((b) => {
    const g = cases.filter((c) => c.age >= b.min && c.age <= b.max);
    return {
      group: b.group,
      total: g.length,
      male: g.filter((c) => c.sex === 'M').length,
      female: g.filter((c) => c.sex === 'F').length,
      redFlag: g.filter((c) => c.acuityStatus === 'RED FLAG').length,
    };
  });

  const kpis = computeKpis(cases);

  return {
    totalCases,
    stableCount,
    redFlagCount,
    redFlagRate: Number(redFlagRate.toFixed(1)),
    meanAge: Number(meanAge.toFixed(1)),
    minAge,
    maxAge,
    maleCount,
    femaleCount,
    malePct: Number(malePct.toFixed(1)),
    femalePct: Number(femalePct.toFixed(1)),
    mostFrequentDisease,
    leastFrequentDisease,
    diseaseStats,
    monthlyTrend,
    weeklyTrend,
    ageGroups,
    kpis,
    redFlagCases,
  };
}

export function generateNextPatientId(cases: PatientCase[]): string {
  const maxNum = cases.reduce((max, c) => {
    const m = c.id.match(/(\d+)$/);
    const n = m ? parseInt(m[1], 10) : 0;
    return Math.max(max, n);
  }, 100);
  return `PAT-${maxNum + 1}`;
}

export function buildAiAnalyticsSnapshot(
  cases: PatientCase[],
  analytics: AnalyticsSummary
): string {
  const diseaseLines = analytics.diseaseStats
    .map(
      (d) =>
        `- ${d.disease} (${d.icd10}): ${d.total} cases (${d.sharePct}%), ${d.stable} stable, ${d.redFlag} red-flag (${d.redFlagPct}%), mean age ${d.meanAge}y, ${d.maleCount}M/${d.femaleCount}F`
    )
    .join('\n');

  const kpiLines = analytics.kpis
    .map(
      (k) =>
        `- ${k.name}: ${k.currentValue}${k.unit} (target ${k.targetLabel}, status: ${
          k.meetsTarget ? 'ON TARGET' : 'ABOVE/BELOW TARGET'
        }, numerator ${k.numeratorCount}/${k.denominatorCount}, IDs: ${k.numeratorIds.join(', ') || 'none'})`
    )
    .join('\n');

  const caseLines = cases
    .map(
      (c) =>
        `${c.id} | ${c.age}y/${c.sex} | ${c.diagnosis} | ${c.encounterDate} | ${c.vitalsRaw} | ${c.symptom} | ${c.biomarkersRaw} | ${c.acuityLabel} | ${c.disposition}`
    )
    .join('\n');

  return `LIVE CLINIC SUMMARY (Total N=${analytics.totalCases}, Stable=${analytics.stableCount}, Red-Flag=${analytics.redFlagCount} [${analytics.redFlagRate}%], Mean Age=${analytics.meanAge}y [Range ${analytics.minAge}–${analytics.maxAge}], Sex=${analytics.maleCount}M/${analytics.femaleCount}F [${analytics.malePct}% Male]):
Most Frequent Disease: ${analytics.mostFrequentDisease?.disease ?? 'N/A'} (${analytics.mostFrequentDisease?.total ?? 0})
Least Frequent Disease: ${analytics.leastFrequentDisease?.disease ?? 'N/A'} (${analytics.leastFrequentDisease?.total ?? 0})

DISEASE BREAKDOWN:
${diseaseLines}

MANAGEMENT KPIs:
${kpiLines}

FULL LIVE CASE LOG (${cases.length} records):
${caseLines}`;
}
