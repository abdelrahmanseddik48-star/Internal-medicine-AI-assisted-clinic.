import { DISEASE_GUIDELINES } from '../data/phase1Knowledge';
import type {
  AcuityStatus,
  AutomationLogEntry,
  ClinicalReportFormat,
  DiseaseType,
  PatientCase,
  SexType,
} from '../types/clinic';
import { evaluateRedFlags } from './analytics';

const VALID_DISEASES: DiseaseType[] = [
  'Essential HTN',
  'T2DM',
  'COPD',
  'HFrEF',
  'CKD',
];

function escapeCsvCell(value: string | number | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function casesToCsv(cases: PatientCase[]): string {
  const headers = [
    'Patient ID',
    'Age',
    'Sex',
    'Primary Diagnosis',
    'Encounter Date',
    'SBP',
    'DBP',
    'HR',
    'SpO2',
    'TempC',
    'Symptom',
    'Vitals',
    'Biomarkers',
    'eGFR',
    'Potassium',
    'Creatinine',
    'uACR',
    'HbA1c',
    'Glucose',
    'HCO3',
    'FEV1_FVC',
    'FEV1_Pred',
    'pCO2',
    'Eosinophils',
    'LVEF',
    'NT_proBNP',
    'Acuity Status',
    'Acuity Label',
    'Clinical Disposition',
  ];

  const rows = cases.map((c) =>
    [
      c.id,
      c.age,
      c.sex,
      c.diagnosis,
      c.encounterDate,
      c.bpSystolic,
      c.bpDiastolic,
      c.hr,
      c.spo2,
      c.tempC ?? '',
      c.symptom,
      c.vitalsRaw,
      c.biomarkersRaw,
      c.egfr ?? '',
      c.potassium ?? '',
      c.creatinine ?? '',
      c.uacr ?? '',
      c.hba1c ?? '',
      c.glucose ?? '',
      c.hco3 ?? '',
      c.fev1Fvc ?? '',
      c.fev1Pred ?? '',
      c.pco2 ?? '',
      c.eosinophils ?? '',
      c.lvef ?? '',
      c.ntProBnp ?? '',
      c.acuityStatus,
      c.acuityLabel,
      c.disposition,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

export function automationLogsToCsv(logs: AutomationLogEntry[]): string {
  const headers = [
    'Log ID',
    'Timestamp',
    'Patient ID',
    'Diagnosis',
    'Severity',
    'Source',
    'Trigger Title',
    'Vitals & Labs',
    'Immediate Action',
    'Automation Hook',
    'Assigned Role',
    'Review Status',
  ];

  const rows = logs.map((l) =>
    [
      l.id,
      l.timestamp,
      l.patientId,
      l.diagnosis,
      l.severity,
      l.source,
      l.triggerTitle,
      l.vitalsSummary,
      l.immediateAction,
      l.hookAction,
      l.assignedRole,
      l.status,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
        if (ch === '\r') i++;
        row.push(cell.trim());
        if (row.some((v) => v.length > 0)) rows.push(row);
        row = [];
        cell = '';
      } else if (ch === '\r') {
        row.push(cell.trim());
        if (row.some((v) => v.length > 0)) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((v) => v.length > 0)) rows.push(row);
  }
  return rows;
}

function normalizeDisease(raw: string): DiseaseType | null {
  const s = raw.trim().toLowerCase();
  if (s.includes('htn') || s.includes('hyper')) return 'Essential HTN';
  if (s.includes('t2dm') || s.includes('diab')) return 'T2DM';
  if (s.includes('copd') || s.includes('pulm')) return 'COPD';
  if (s.includes('hf') || s.includes('heart')) return 'HFrEF';
  if (s.includes('ckd') || s.includes('kidney')) return 'CKD';
  const exact = VALID_DISEASES.find((d) => d.toLowerCase() === s);
  return exact ?? null;
}

function toNum(v: unknown): number | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export interface ImportResult {
  validCases: PatientCase[];
  errors: string[];
}

export function parseImportedCases(content: string, filename: string): ImportResult {
  const errors: string[] = [];
  const validCases: PatientCase[] = [];

  if (filename.toLowerCase().endsWith('.json')) {
    try {
      const parsed = JSON.parse(content);
      const arr = Array.isArray(parsed) ? parsed : parsed?.cases;
      if (!Array.isArray(arr)) {
        return { validCases: [], errors: ['JSON must be an array of patient cases or { "cases": [...] }.'] };
      }
      arr.forEach((raw, idx) => {
        const disease = normalizeDisease(String(raw.diagnosis ?? raw['Primary Diagnosis'] ?? ''));
        const id = String(raw.id ?? raw['Patient ID'] ?? '').trim();
        const age = toNum(raw.age ?? raw['Age']);
        const sexRaw = String(raw.sex ?? raw['Sex'] ?? 'M').trim().toUpperCase();
        const sex: SexType = sexRaw.startsWith('F') ? 'F' : 'M';
        if (!id || !disease || age === undefined || age < 1 || age > 120) {
          errors.push(`Row ${idx + 1}: missing valid ID, diagnosis, or age.`);
          return;
        }
        const bpSystolic = toNum(raw.bpSystolic ?? raw.SBP) ?? 120;
        const bpDiastolic = toNum(raw.bpDiastolic ?? raw.DBP) ?? 80;
        const hr = toNum(raw.hr ?? raw.HR) ?? 75;
        const spo2 = toNum(raw.spo2 ?? raw.SpO2) ?? 97;
        const tempC = toNum(raw.tempC ?? raw.TempC);
        const symptom = String(raw.symptom ?? raw.Symptom ?? 'Routine outpatient follow-up');
        const evaluation = evaluateRedFlags({
          diagnosis: disease,
          bpSystolic,
          bpDiastolic,
          hr,
          spo2,
          tempC,
          symptom,
          egfr: toNum(raw.egfr ?? raw.eGFR),
          potassium: toNum(raw.potassium ?? raw.Potassium),
          glucose: toNum(raw.glucose ?? raw.Glucose),
          hco3: toNum(raw.hco3 ?? raw.HCO3),
          pco2: toNum(raw.pco2 ?? raw.pCO2),
          lvef: toNum(raw.lvef ?? raw.LVEF),
          ntProBnp: toNum(raw.ntProBnp ?? raw.NT_proBNP),
        });
        const acuityStatus: AcuityStatus =
          String(raw.acuityStatus ?? '').toUpperCase().includes('RED') || evaluation.isRedFlag
            ? 'RED FLAG'
            : 'STABLE';
        validCases.push({
          id,
          age,
          sex,
          diagnosis: disease,
          encounterDate: String(raw.encounterDate ?? '2026-12-15').slice(0, 10),
          bpSystolic,
          bpDiastolic,
          hr,
          spo2,
          tempC,
          symptom,
          vitalsRaw: String(raw.vitalsRaw ?? `BP ${bpSystolic}/${bpDiastolic}, HR ${hr}, SpO2 ${spo2}%`),
          biomarkersRaw: String(raw.biomarkersRaw ?? 'Pending labs'),
          egfr: toNum(raw.egfr ?? raw.eGFR),
          potassium: toNum(raw.potassium ?? raw.Potassium),
          creatinine: toNum(raw.creatinine ?? raw.Creatinine),
          uacr: toNum(raw.uacr ?? raw.uACR),
          hba1c: toNum(raw.hba1c ?? raw.HbA1c),
          glucose: toNum(raw.glucose ?? raw.Glucose),
          hco3: toNum(raw.hco3 ?? raw.HCO3),
          fev1Fvc: toNum(raw.fev1Fvc ?? raw.FEV1_FVC),
          fev1Pred: toNum(raw.fev1Pred ?? raw.FEV1_Pred),
          pco2: toNum(raw.pco2 ?? raw.pCO2),
          eosinophils: toNum(raw.eosinophils ?? raw.Eosinophils),
          lvef: toNum(raw.lvef ?? raw.LVEF),
          ntProBnp: toNum(raw.ntProBnp ?? raw.NT_proBNP),
          acuityStatus,
          acuityLabel: String(raw.acuityLabel ?? evaluation.label),
          disposition: String(raw.disposition ?? 'Standard guideline follow-up'),
        });
      });
      return { validCases, errors };
    } catch {
      return { validCases: [], errors: ['Invalid JSON file format.'] };
    }
  }

  // CSV parsing
  const rows = parseCsvLines(content);
  if (rows.length < 2) {
    return { validCases: [], errors: ['CSV file must contain a header row and at least one data row.'] };
  }
  const headers = rows[0].map((h) => h.toLowerCase().trim());
  const get = (row: string[], keys: string[]): string => {
    for (const k of keys) {
      const idx = headers.indexOf(k.toLowerCase());
      if (idx !== -1 && row[idx] !== undefined) return row[idx];
    }
    return '';
  };

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const id = get(r, ['patient id', 'id']).trim();
    const disease = normalizeDisease(get(r, ['primary diagnosis', 'diagnosis', 'disease']));
    const age = toNum(get(r, ['age']));
    const sexRaw = get(r, ['sex']).toUpperCase();
    const sex: SexType = sexRaw.startsWith('F') ? 'F' : 'M';
    if (!id || !disease || age === undefined || age < 1 || age > 120) {
      errors.push(`Line ${i + 1}: skipped (missing valid Patient ID, Diagnosis, or Age).`);
      continue;
    }
    const bpSystolic = toNum(get(r, ['sbp', 'bpsystolic'])) ?? 126;
    const bpDiastolic = toNum(get(r, ['dbp', 'bpdiastolic'])) ?? 80;
    const hr = toNum(get(r, ['hr'])) ?? 76;
    const spo2 = toNum(get(r, ['spo2'])) ?? 97;
    const tempC = toNum(get(r, ['tempc', 'temp']));
    const symptom = get(r, ['symptom']) || 'Outpatient check';
    const egfr = toNum(get(r, ['egfr']));
    const potassium = toNum(get(r, ['potassium', 'k+']));
    const creatinine = toNum(get(r, ['creatinine', 'cr']));
    const uacr = toNum(get(r, ['uacr']));
    const hba1c = toNum(get(r, ['hba1c']));
    const glucose = toNum(get(r, ['glucose', 'glu']));
    const hco3 = toNum(get(r, ['hco3']));
    const fev1Fvc = toNum(get(r, ['fev1_fvc', 'fev1/fvc']));
    const fev1Pred = toNum(get(r, ['fev1_pred']));
    const pco2 = toNum(get(r, ['pco2']));
    const eosinophils = toNum(get(r, ['eosinophils']));
    const lvef = toNum(get(r, ['lvef']));
    const ntProBnp = toNum(get(r, ['nt_probnp', 'nt-probnp']));

    const evaluation = evaluateRedFlags({
      diagnosis: disease,
      bpSystolic,
      bpDiastolic,
      hr,
      spo2,
      tempC,
      symptom,
      egfr,
      potassium,
      glucose,
      hco3,
      pco2,
      lvef,
      ntProBnp,
    });
    const rawStatus = get(r, ['acuity status', 'acuitystatus']).toUpperCase();
    const acuityStatus: AcuityStatus =
      rawStatus.includes('RED') || evaluation.isRedFlag ? 'RED FLAG' : 'STABLE';

    validCases.push({
      id,
      age,
      sex,
      diagnosis: disease,
      encounterDate: (get(r, ['encounter date', 'encounterdate', 'date']) || '2026-12-15').slice(0, 10),
      bpSystolic,
      bpDiastolic,
      hr,
      spo2,
      tempC,
      symptom,
      vitalsRaw: get(r, ['vitals', 'vitalsraw']) || `BP ${bpSystolic}/${bpDiastolic}, HR ${hr}, SpO2 ${spo2}%`,
      biomarkersRaw: get(r, ['biomarkers', 'biomarkersraw']) || 'Imported labs',
      egfr,
      potassium,
      creatinine,
      uacr,
      hba1c,
      glucose,
      hco3,
      fev1Fvc,
      fev1Pred,
      pco2,
      eosinophils,
      lvef,
      ntProBnp,
      acuityStatus,
      acuityLabel: get(r, ['acuity label', 'acuitylabel']) || evaluation.label,
      disposition: get(r, ['clinical disposition', 'disposition']) || 'Standard guideline follow-up',
    });
  }

  return { validCases, errors };
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Offline plain-language bilingual summary matching Phase 1 Category D rules (no jargon!)
export function buildVerifiedBilingualSummary(c: PatientCase): {
  englishSummary: string;
  arabicSummary: string;
} {
  const isUrgent = c.acuityStatus === 'RED FLAG';

  const guidanceByDisease: Record<DiseaseType, { en: string[]; ar: string[]; warnEn: string; warnAr: string }> = {
    'Essential HTN': {
      en: [
        'Check your blood pressure at home once in the morning and once in the evening after resting quietly for 5 minutes.',
        'Limit table salt, pickled foods, and salty snacks. Aim for fresh fruits, vegetables, and home-cooked meals.',
        'Take your blood pressure pills every day as ordered, even when you feel well.',
      ],
      ar: [
        'قم بقياس ضغط الدم في المنزل صباحاً ومساءً بعد الجلوس بهدوء لمدة ٥ دقائق.',
        'قلّل من الملح والأطعمة المالحة والمخللات، وأكثر من الخضروات والفواكه الطازجة والطعام المنزلي.',
        'تناول أدوية ضغط الدم يومياً في موعدها حتى لو كنت تشعر بتحسن.',
      ],
      warnEn: 'Severe headache, blurred vision, chest pain, trouble breathing, or weakness on one side of your body.',
      warnAr: 'صداع شديد، أو تشوش في الرؤية، أو ألم في الصدر، أو صعوبة في التنفس، أو ضعف مفاجئ في أحد جانبي الجسم.',
    },
    T2DM: {
      en: [
        'Keep taking your blood sugar medicine as your doctor explained and do not skip meals.',
        'Check your feet every evening for cuts, redness, or numbness, and wear comfortable closed shoes.',
        'Keep a small sugary snack or juice with you in case your blood sugar feels too low (shaky or sweaty).',
      ],
      ar: [
        'التزم بتناول أدوية السكر كما وصفها طبيبك ولا تهمل وجباتك اليومية.',
        'افحص قدميك كل مساء للتأكد من عدم وجود جروح أو احمرار أو تنميل، وارتدِ حذاءً مريحاً ومغلقاً.',
        'احتفظ بحلوى صغيرة أو عصير معك تحسباً لهبوط السكر (مثل الرجفة أو التعرق الشديد).',
      ],
      warnEn: 'Heavy fast breathing, extreme thirst, confusion, severe sleepiness, shaking, or sweating that does not improve.',
      warnAr: 'تنفس سريع وعميق، أو عطش شديد، أو تشوش ذهن، أو نعاس شديد، أو رجفة وتعرق لا يتحسنان.',
    },
    COPD: {
      en: [
        'Use your breathing inhalers every day as shown by the nurse, and rinse your mouth after steroid inhalers.',
        'Stay away from cigarette smoke, dust, and strong chemical fumes.',
        'Ask about your yearly flu shot and gentle walking exercises to keep your lungs strong.',
      ],
      ar: [
        'استخدم بخاخات التنفس يومياً بالطريقة التي شرحتها الممرضة، واغسل فمك بالماء بعد بخاخ الكورتيزون.',
        'ابتعد تماماً عن دخان السجائر والغبار والروائح الكيميائية القوية.',
        'احرص على لقاح الإنفلونزا السنوي والمشي الخفيف المنتظم لتقوية التنفس.',
      ],
      warnEn: 'Feeling very short of breath while resting, blue lips or fingernails, fever, confusion, or thick colored mucus.',
      warnAr: 'ضيق شديد في التنفس أثناء الراحة، أو ازرقاق الشفتين أو الأظافر، أو حمى، أو تشوش، أو بلغم سميك متغير اللون.',
    },
    HFrEF: {
      en: [
        'Weigh yourself every morning after using the bathroom and before breakfast, and write the number down.',
        'Limit salt to less than 2 grams per day (about one level teaspoon in total from all food and drinks).',
        'Take your heart medicines every day and keep your follow-up blood test appointments.',
      ],
      ar: [
        'قِس وزنك كل صباح بعد دخول الحمام وقبل الإفطار، وسجّل الرقم يومياً في دفتر خاص.',
        'قلّل الملح إلى أقل من جرامين يومياً (حوالي ملعقة صغيرة ممسوحة من جميع الأطعمة).',
        'تناول أدوية القلب بانتظام يومياً ولا تفوّت مواعيد تحاليل الدم والمتابعة.',
      ],
      warnEn: 'Gaining 3 pounds (about 1.5 kg) in 1 day or 5 pounds in a week, needing extra pillows to breathe at night, or severe ankle swelling.',
      warnAr: 'زيادة الوزن بمقدار ١.٥ كجم في يوم واحد (أو ٢.٥ كجم في أسبوع)، أو ضيق التنفس عند الاستلقاء، أو تورم شديد في القدمين والكاحلين.',
    },
    CKD: {
      en: [
        'Avoid over-the-counter painkillers like ibuprofen or naproxen unless your doctor approves them.',
        'Check with your doctor before taking herbal supplements or having any scan with dye.',
        'Keep your blood pressure well controlled and attend all scheduled kidney blood and urine checks.',
      ],
      ar: [
        'تجنّب مسكنات الألم التي تُصرف بدون وصفة (مثل الإيبوبروفين) إلا بعد موافقة طبيبك.',
        'استشر طبيبك قبل تناول أي أعشاب أو مكملات أو إجراء أشعة بالصبغة.',
        'حافظ على ضبط ضغط الدم والتزم بمواعيد تحاليل الدم والبول الدورية لمتابعة الكلى.',
      ],
      warnEn: 'Making much less urine than usual, sudden swelling, chest discomfort, severe tiredness, muscle weakness, or ongoing nausea.',
      warnAr: 'انخفاض ملحوظ في كمية البول، أو تورم مفاجئ، أو ألم في الصدر، أو إرهاق شديد، أو ضعف في العضلات، أو غثيان مستمر.',
    },
  };

  const g = guidanceByDisease[c.diagnosis];
  const enHeader = isUrgent
    ? `IMPORTANT — URGENT VISIT (${c.id}): During your clinic visit on ${c.encounterDate}, our team found urgent readings that need immediate medical care.`
    : `YOUR CARE SUMMARY (${c.id}): Thank you for visiting the Internal Medicine clinic on ${c.encounterDate}. Your readings were stable for ongoing outpatient care.`;

  const arHeader = isUrgent
    ? `هام — زيارة عاجلة (${c.id}): خلال زيارتك للعيادة بتاريخ ${c.encounterDate}، تبيّن وجود قراءات تحتاج إلى رعاية طبية فورية.`
    : `ملخص رعايتك الصحية (${c.id}): شكراً لزيارتك عيادة الباطنة بتاريخ ${c.encounterDate}. كانت قراءاتك مستقرة مع الاستمرار على خطة المتابعة.`;

  const plainPlanEn = isUrgent
    ? 'Our medical team is arranging urgent same-day care and close monitoring based on your readings today.'
    : 'Continue your prescribed daily medicines, follow the lifestyle steps above, and attend your scheduled follow-up visit.';

  const plainPlanAr = isUrgent
    ? 'يقوم الفريق الطبي بترتيب رعاية عاجلة ومتابعة دقيقة اليوم بناءً على قراءاتك.'
    : 'استمر على أدويتك اليومية الموصوفة، واتبع خطوات العناية أعلاه، والتزم بموعد المتابعة القادم.';

  const englishSummary = [
    enHeader,
    '',
    'Your Daily Care Steps:',
    ...g.en.map((step) => `• ${step}`),
    '',
    'Today’s Plan From Your Visit:',
    `• ${plainPlanEn}`,
    '',
    'When to Call Emergency Help Right Away:',
    `• ${g.warnEn}`,
    '',
    'Mandatory Notice: This summary must be reviewed and signed by your attending physician before discharge.',
  ].join('\n');

  const arabicSummary = [
    arHeader,
    '',
    'خطوات العناية اليومية:',
    ...g.ar.map((step) => `• ${step}`),
    '',
    'خطة المتابعة بعد زيارة اليوم:',
    `• ${plainPlanAr}`,
    '',
    'متى يجب طلب الطوارئ فوراً:',
    `• ${g.warnAr}`,
    '',
    'تنبيه إلزامي: يجب مراجعة هذا الملخص وتوقيعه من الطبيب المعالج قبل تسليمه للمريض.',
  ].join('\n');

  return { englishSummary, arabicSummary };
}

export function buildVerifiedClinicalReport(
  c: PatientCase,
  format: ClinicalReportFormat,
  additionalHistory?: string
): string {
  const g = DISEASE_GUIDELINES.find((d) => d.id === c.diagnosis);
  const evalResult = evaluateRedFlags({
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
  const historyNote = additionalHistory?.trim()
    ? additionalHistory.trim()
    : 'No supplemental longitudinal history provided.';
  const sexFull = c.sex === 'M' ? 'Male' : 'Female';
  const citationLine = g
    ? `${g.citationTitle} ${g.citationJournal} PMID: ${g.pmid} | DOI: ${g.doi}`
    : 'Verified Phase 1 guideline library';
  const redFlagLine = evalResult.isRedFlag
    ? `ACTIVE RED FLAG (${evalResult.severity}): ${evalResult.reasons.join('; ')}. Automation Hook: ${evalResult.hookAction}.`
    : 'No acute red-flag criteria triggered on current encounter values.';

  if (format === 'SOAP Note') {
    return [
      `INTERNAL MEDICINE SOAP NOTE — SYNTHETIC RECORD ${c.id}`,
      `Date: ${c.encounterDate} | Patient: ${c.age}y ${sexFull} | Diagnosis: ${c.diagnosis}${g ? ` (ICD-10: ${g.icd10})` : ''}`,
      '',
      'SUBJECTIVE (S):',
      `- Presenting Symptoms: ${c.symptom}`,
      `- Additional History: ${historyNote}`,
      `- Key Guideline History Domains: ${g?.keyHistory ?? 'Standard internal medicine history.'}`,
      '',
      'OBJECTIVE (O):',
      `- Vitals: ${c.vitalsRaw}`,
      `- Biomarkers & Key Labs: ${c.biomarkersRaw}`,
      `- Triage Acuity: ${c.acuityLabel}`,
      '',
      'ASSESSMENT (A):',
      `- Primary Problem: ${c.age}y ${sexFull} with ${c.diagnosis}${g ? ` (${g.icd10})` : ''}, status: ${c.acuityStatus}.`,
      `- Red-Flag Evaluation: ${redFlagLine}`,
      '',
      'PLAN (P):',
      `- Clinical Disposition & GDMT Action: ${c.disposition}`,
      `- Guideline Management Target: ${g?.primaryTarget ?? 'Per clinical guideline'} | First-line: ${g?.firstLineTherapy ?? 'Standard therapy'}`,
      g?.guardrail ? `- Clinical Guardrail: ${g.guardrail}` : '',
      `- Required Physician Action: Review labs, verify medication safety/renal dosing, and sign before patient release.`,
      '',
      `Reference Citation: ${citationLine}`,
    ]
      .filter((line) => line !== '')
      .join('\n');
  }

  if (format === 'Discharge Summary') {
    return [
      `CLINICAL DISCHARGE / ENCOUNTER SUMMARY — SYNTHETIC RECORD ${c.id}`,
      `Encounter Date: ${c.encounterDate} | Demographics: ${c.age}y ${sexFull}`,
      `Primary Diagnosis: ${c.diagnosis}${g ? ` (ICD-10: ${g.icd10})` : ''} | Acuity: ${c.acuityLabel}`,
      '',
      'PRESENTATION & HISTORY:',
      `- Reason for Encounter: ${c.symptom}`,
      `- Supplemental History: ${historyNote}`,
      '',
      'KEY FINDINGS & INVESTIGATIONS:',
      `- Vitals: ${c.vitalsRaw}`,
      `- Laboratory / Diagnostic Summary: ${c.biomarkersRaw}`,
      `- Red-Flag Safety Review: ${redFlagLine}`,
      '',
      'DISPOSITION & FOLLOW-UP PLAN:',
      `- Documented Action: ${c.disposition}`,
      `- Recommended Work-Up & Monitoring: ${g?.examAndInvestigations ?? 'Routine follow-up labs.'}`,
      `- Outpatient Target: ${g?.primaryTarget ?? 'Guideline target'}`,
      `- Return / Emergency Precautions: ${g?.redFlagAlerts ?? 'Return urgently for acute worsening symptoms.'}`,
      '',
      `Evidence Basis: ${citationLine}`,
      'Sign-Off Requirement: Attending physician signature required prior to releasing the matching EN/AR patient handout.',
    ].join('\n');
  }

  // Referral Letter
  const targetSpecialty =
    c.diagnosis === 'CKD'
      ? 'Nephrology Service'
      : c.diagnosis === 'HFrEF'
      ? 'Cardiology / Heart Failure Clinic'
      : c.diagnosis === 'COPD'
      ? 'Pulmonology / Respiratory Medicine'
      : c.diagnosis === 'T2DM'
      ? 'Endocrinology & Diabetes Service'
      : 'Cardiovascular / Complex Hypertension Clinic';

  return [
    `CLINICAL REFERRAL LETTER — SYNTHETIC RECORD ${c.id}`,
    `Date: ${c.encounterDate} | Priority: ${c.acuityStatus === 'RED FLAG' ? 'URGENT / IMMEDIATE' : 'Routine Outpatient'}`,
    `To: ${targetSpecialty}`,
    `From: Internal Medicine AI-Assisted Clinic (Pending Attending Signature)`,
    '',
    'Dear Colleague,',
    `I am referring synthetic patient ${c.id} (${c.age}-year-old ${sexFull}) for specialist evaluation and ongoing management of ${c.diagnosis}${g ? ` (ICD-10: ${g.icd10})` : ''}.`,
    '',
    'CLINICAL SUMMARY:',
    `- Presentation: ${c.symptom}`,
    `- Additional History: ${historyNote}`,
    `- Vitals: ${c.vitalsRaw}`,
    `- Key Labs & Diagnostics: ${c.biomarkersRaw}`,
    `- Triage / Safety Status: ${redFlagLine}`,
    '',
    'CURRENT MANAGEMENT & REQUEST:',
    `- Initial Clinic Action: ${c.disposition}`,
    `- Specific Referral Request: Specialist co-management, diagnostic verification (${g?.goldStandardDiagnostic ?? 'per guideline'}), and therapy optimization targeting ${g?.primaryTarget ?? 'guideline goals'}.`,
    g?.guardrail ? `- Safety Note: ${g.guardrail}` : '',
    '',
    `Guideline Citation: ${citationLine}`,
    '',
    'Sincerely,',
    'Attending Physician (Signature Required Prior to Release)',
  ]
    .filter((line) => line !== '')
    .join('\n');
}

export interface JargonCheckResult {
  passed: boolean;
  foundTerms: string[];
  englishWordCount: number;
  arabicWordCount: number;
  englishGradeLevel: number;
  englishAvgWordsPerSentence: number;
  arabicAvgWordsPerSentence: number;
  readabilityLabel: string;
}

const FORBIDDEN_JARGON_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: 'GDMT', regex: /\bgdmt\b/i },
  { label: 'ARNI', regex: /\barni\b/i },
  { label: 'LVEF', regex: /\blvef\b/i },
  { label: 'EF', regex: /\bef\b/i },
  { label: 'HFrEF', regex: /\bhfref\b/i },
  { label: 'orthopnea', regex: /\borthopnea\b/i },
  { label: 'PND', regex: /\bpnd\b/i },
  { label: 'ACEi', regex: /\bacei\b/i },
  { label: 'SGLT2i', regex: /\bsglt2i\b/i },
  { label: 'MRA', regex: /\bmra\b/i },
  { label: 'HbA1c', regex: /\bhba1c\b/i },
  { label: 'eGFR', regex: /\begfr\b/i },
  { label: 'uACR', regex: /\buacr\b/i },
  { label: 'hypercapnia', regex: /\bhypercapnia\b/i },
  { label: 'hyperkalemia', regex: /\bhyperkalemia\b/i },
  { label: 'DKA', regex: /\bdka\b/i },
  { label: 'HHS', regex: /\bhhs\b/i },
];

function countEnglishSyllables(word: string): number {
  const cleaned = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!cleaned) return 0;
  if (cleaned.length <= 3) return 1;
  const trimmed = cleaned.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

function splitSentencesCount(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  // Treat bullets / line breaks / terminal punctuation as sentence boundaries
  const parts = cleaned
    .split(/(?:[.!?؟]+|\n+)/)
    .map((s) => s.replace(/^[•\-*\s]+/, '').trim())
    .filter((s) => s.length > 0 && /[\p{L}\p{N}]/u.test(s));
  return Math.max(1, parts.length);
}

export function checkPlainLanguageJargon(
  englishText: string,
  arabicText: string
): JargonCheckResult {
  const combined = `${englishText}\n${arabicText}`;
  const foundTerms = FORBIDDEN_JARGON_PATTERNS.filter((p) =>
    p.regex.test(combined)
  ).map((p) => p.label);

  const enWords = englishText.trim() ? englishText.trim().split(/\s+/) : [];
  const arWords = arabicText.trim() ? arabicText.trim().split(/\s+/) : [];
  const englishWordCount = enWords.length;
  const arabicWordCount = arWords.length;

  const enSentences = splitSentencesCount(englishText);
  const arSentences = splitSentencesCount(arabicText);

  const englishAvgWordsPerSentence =
    enSentences > 0 ? Math.round((englishWordCount / enSentences) * 10) / 10 : 0;
  const arabicAvgWordsPerSentence =
    arSentences > 0 ? Math.round((arabicWordCount / arSentences) * 10) / 10 : 0;

  const totalSyllables = enWords.reduce((sum, w) => sum + countEnglishSyllables(w), 0);
  const rawGrade =
    englishWordCount > 0 && enSentences > 0
      ? 0.39 * (englishWordCount / enSentences) + 11.8 * (totalSyllables / englishWordCount) - 15.59
      : 0;
  const englishGradeLevel = Math.max(1, Math.round(rawGrade * 10) / 10);

  const readabilityLabel =
    englishGradeLevel <= 6.5
      ? 'Easy to read (Target ≤ Grade 6–7)'
      : englishGradeLevel <= 8.5
      ? 'Moderate (Grade 7–8)'
      : 'Complex — consider shorter sentences';

  return {
    passed: foundTerms.length === 0,
    foundTerms,
    englishWordCount,
    arabicWordCount,
    englishGradeLevel,
    englishAvgWordsPerSentence,
    arabicAvgWordsPerSentence,
    readabilityLabel,
  };
}

