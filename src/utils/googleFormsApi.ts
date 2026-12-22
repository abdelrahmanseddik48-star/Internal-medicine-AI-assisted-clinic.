import type { DiseaseType, PatientCase, SexType } from '../types/clinic';
import { evaluateRedFlags } from './analytics';

export interface LinkedGoogleForm {
  formId: string;
  title: string;
  responderUri: string;
  editUri: string;
  linkedAt: string;
  lastSyncedAt?: string;
}

const LINKED_FORM_KEY = 'im-clinic-linked-google-form-v1';

export function loadLinkedGoogleForm(): LinkedGoogleForm | null {
  try {
    const raw = localStorage.getItem(LINKED_FORM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed.formId === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLinkedGoogleForm(form: LinkedGoogleForm | null): void {
  try {
    if (!form) localStorage.removeItem(LINKED_FORM_KEY);
    else localStorage.setItem(LINKED_FORM_KEY, JSON.stringify(form));
  } catch {
    // ignore storage errors
  }
}

export function extractFormId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/forms\/d\/([a-zA-Z0-9_-]{10,})/);
  if (urlMatch) return urlMatch[1];
  if (/^[a-zA-Z0-9_-]{10,}$/.test(trimmed)) return trimmed;
  return null;
}

export const INTAKE_FORM_TITLE =
  'Internal Medicine AI-Assisted Clinic — Synthetic Case Intake';

export const INTAKE_FORM_FIELDS_PREVIEW = [
  'Patient ID (Synthetic, required)',
  'Age (required)',
  'Sex: M / F (required)',
  'Primary Diagnosis: Essential HTN / T2DM / COPD / HFrEF / CKD (required)',
  'Encounter Date (required)',
  'SBP, DBP, HR, SpO2 (required vitals)',
  'TempC (optional)',
  'Symptom & Clinical Disposition (required)',
  'Optional biomarkers: eGFR, Potassium, Creatinine, uACR, HbA1c, Glucose, HCO3, FEV1_FVC, FEV1_Pred, pCO2, Eosinophils, LVEF, NT_proBNP',
];

function createTextQuestion(
  title: string,
  description: string,
  required: boolean,
  paragraph = false
) {
  return {
    title,
    description,
    questionItem: {
      question: {
        required,
        textQuestion: { paragraph },
      },
    },
  };
}

function createChoiceQuestion(
  title: string,
  description: string,
  type: 'RADIO' | 'DROP_DOWN',
  options: string[],
  required: boolean
) {
  return {
    title,
    description,
    questionItem: {
      question: {
        required,
        choiceQuestion: {
          type,
          options: options.map((value) => ({ value })),
          shuffle: false,
        },
      },
    },
  };
}

export async function createClinicIntakeGoogleForm(
  accessToken: string
): Promise<LinkedGoogleForm> {
  // Step 1: Create the empty Google Form
  const createRes = await fetch('https://forms.googleapis.com/v1/forms', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      info: {
        title: INTAKE_FORM_TITLE,
        documentTitle: 'IM AI Clinic — Synthetic Case Intake',
      },
    }),
  });

  if (createRes.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }
  const created = await createRes.json();
  if (!createRes.ok || !created.formId) {
    const errMsg =
      created?.error?.message || `Unable to create form (HTTP ${createRes.status}).`;
    throw new Error(errMsg);
  }

  const formId: string = created.formId;
  const safeFormId = encodeURIComponent(formId.trim());

  // Step 2: Populate description & all structured Phase 1/2 questions
  const items: Array<Record<string, unknown>> = [
    createTextQuestion(
      'Patient ID',
      'Synthetic ID only, e.g. PAT-136. Do NOT enter real patient names or national IDs.',
      true
    ),
    createTextQuestion('Age', 'Patient age in years (18–110).', true),
    createChoiceQuestion('Sex', 'Recorded biological sex.', 'RADIO', ['M', 'F'], true),
    createChoiceQuestion(
      'Primary Diagnosis',
      'Select one of the 5 core Internal Medicine clinic conditions.',
      'DROP_DOWN',
      ['Essential HTN', 'T2DM', 'COPD', 'HFrEF', 'CKD'],
      true
    ),
    {
      title: 'Encounter Date',
      description: 'Date of clinic encounter.',
      questionItem: {
        question: {
          required: true,
          dateQuestion: { includeTime: false, includeYear: true },
        },
      },
    },
    // Section 2: Vitals & Clinical Presentation
    {
      title: 'Vitals & Clinical Presentation',
      description: 'Enter measured vital signs and presenting symptoms.',
      pageBreakItem: {},
    },
    createTextQuestion('SBP', 'Systolic blood pressure in mmHg (e.g. 138).', true),
    createTextQuestion('DBP', 'Diastolic blood pressure in mmHg (e.g. 84).', true),
    createTextQuestion('HR', 'Heart rate in beats per minute (e.g. 76).', true),
    createTextQuestion('SpO2', 'Oxygen saturation percentage (e.g. 97).', true),
    createTextQuestion('TempC', 'Body temperature in °C (optional, e.g. 38.6).', false),
    createTextQuestion(
      'Symptom',
      'Presenting symptoms and red-flag exam findings (e.g. papilledema, orthopnea, Kussmaul breathing).',
      true,
      true
    ),
    createTextQuestion(
      'Clinical Disposition',
      'Planned GDMT action, medication titration, referral, or emergency stabilization.',
      true,
      true
    ),
    // Section 3: Disease-Specific Biomarkers
    {
      title: 'Disease-Specific Biomarkers (Optional)',
      description: 'Complete only the laboratory or diagnostic fields relevant to the primary diagnosis.',
      pageBreakItem: {},
    },
    createTextQuestion('eGFR', 'mL/min/1.73m² (HTN, T2DM, CKD).', false),
    createTextQuestion('Potassium', 'Serum K+ in mEq/L (HTN, CKD).', false),
    createTextQuestion('Creatinine', 'Serum Cr in mg/dL (HTN, CKD).', false),
    createTextQuestion('uACR', 'Urine albumin-to-creatinine ratio in mg/g (T2DM, CKD).', false),
    createTextQuestion('HbA1c', 'HbA1c % (T2DM).', false),
    createTextQuestion('Glucose', 'Blood glucose in mg/dL (T2DM).', false),
    createTextQuestion('HCO3', 'Serum bicarbonate in mEq/L (T2DM DKA check).', false),
    createTextQuestion('FEV1_FVC', 'Post-BD FEV1/FVC ratio, e.g. 0.54 (COPD).', false),
    createTextQuestion('FEV1_Pred', 'FEV1 % predicted (COPD).', false),
    createTextQuestion('pCO2', 'pCO2 in mmHg (COPD).', false),
    createTextQuestion('Eosinophils', 'Blood eosinophils in cells/uL (COPD).', false),
    createTextQuestion('LVEF', 'Left ventricular ejection fraction % (HFrEF).', false),
    createTextQuestion('NT_proBNP', 'NT-proBNP in pg/mL (HFrEF).', false),
  ];

  const requests = [
    {
      updateFormInfo: {
        info: {
          description:
            'Synthetic patients ONLY — no real names, national IDs, or images. Field titles match the Internal Medicine AI-Assisted Clinic Phase 2 Dashboard for one-click live sync and CSV import.',
        },
        updateMask: 'description',
      },
    },
    ...items.map((item, index) => ({
      createItem: {
        item,
        location: { index },
      },
    })),
  ];

  const batchRes = await fetch(
    `https://forms.googleapis.com/v1/forms/${safeFormId}:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ requests }),
    }
  );

  if (batchRes.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }
  if (!batchRes.ok) {
    const errBody = await batchRes.json().catch(() => null);
    throw new Error(
      errBody?.error?.message || `Form created, but adding fields failed (HTTP ${batchRes.status}).`
    );
  }

  return {
    formId,
    title: INTAKE_FORM_TITLE,
    responderUri:
      created.responderUri || `https://docs.google.com/forms/d/${formId}/viewform`,
    editUri: `https://docs.google.com/forms/d/${formId}/edit`,
    linkedAt: new Date().toISOString(),
  };
}

function normalizeDisease(raw: string): DiseaseType | null {
  const s = raw.trim().toLowerCase();
  if (s.includes('htn') || s.includes('hyper')) return 'Essential HTN';
  if (s.includes('t2dm') || s.includes('diab')) return 'T2DM';
  if (s.includes('copd') || s.includes('pulm')) return 'COPD';
  if (s.includes('hf') || s.includes('heart')) return 'HFrEF';
  if (s.includes('ckd') || s.includes('kidney')) return 'CKD';
  return null;
}

function toNum(v: string | undefined): number | undefined {
  if (!v || !v.trim()) return undefined;
  const n = Number(v.trim());
  return Number.isFinite(n) ? n : undefined;
}

export interface FormSyncResult {
  formTitle: string;
  responderUri: string;
  totalResponses: number;
  validCases: PatientCase[];
  errors: string[];
}

export async function fetchGoogleFormCases(
  accessToken: string,
  formId: string
): Promise<FormSyncResult> {
  const safeFormId = encodeURIComponent(formId.trim());

  const [formRes, respRes] = await Promise.all([
    fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
    fetch(`https://forms.googleapis.com/v1/forms/${safeFormId}/responses`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    }),
  ]);

  if (formRes.status === 401 || respRes.status === 401) {
    throw new Error('AUTH_EXPIRED');
  }

  const formJson = await formRes.json().catch(() => null);
  if (!formRes.ok || !formJson) {
    throw new Error(
      formJson?.error?.message || `Unable to read Google Form metadata (HTTP ${formRes.status}).`
    );
  }

  const respJson = await respRes.json().catch(() => null);
  if (!respRes.ok) {
    throw new Error(
      respJson?.error?.message || `Unable to read Google Form responses (HTTP ${respRes.status}).`
    );
  }

  // Build map: questionId -> normalized title
  const questionTitleById = new Map<string, string>();
  const formItems: Array<{
    title?: string;
    questionItem?: { question?: { questionId?: string } };
  }> = Array.isArray(formJson.items) ? formJson.items : [];

  for (const item of formItems) {
    const qId = item.questionItem?.question?.questionId;
    if (qId && item.title) {
      questionTitleById.set(qId, item.title.trim().toLowerCase());
    }
  }

  const responses: Array<{
    responseId?: string;
    createTime?: string;
    answers?: Record<string, { textAnswers?: { answers?: Array<{ value?: string }> } }>;
  }> = Array.isArray(respJson?.responses) ? respJson.responses : [];

  const validCases: PatientCase[] = [];
  const errors: string[] = [];

  responses.forEach((resp, idx) => {
    const answers = resp.answers ?? {};
    const fieldValues = new Map<string, string>();
    for (const [qId, ans] of Object.entries(answers)) {
      const title = questionTitleById.get(qId);
      const val = ans?.textAnswers?.answers
        ?.map((a) => a.value ?? '')
        .filter(Boolean)
        .join(', ');
      if (title && val) {
        fieldValues.set(title, val.trim());
      }
    }

    const pick = (...keys: string[]): string => {
      for (const k of keys) {
        const v = fieldValues.get(k.toLowerCase());
        if (v !== undefined) return v;
      }
      return '';
    };

    const id = pick('patient id', 'id');
    const age = toNum(pick('age'));
    const diagnosis = normalizeDisease(pick('primary diagnosis', 'diagnosis', 'disease'));
    if (!id || age === undefined || age < 1 || age > 120 || !diagnosis) {
      errors.push(`Response ${idx + 1}: skipped (missing valid Patient ID, Age, or Primary Diagnosis).`);
      return;
    }

    const sexRaw = pick('sex').toUpperCase();
    const sex: SexType = sexRaw.startsWith('F') ? 'F' : 'M';
    const encounterDate =
      pick('encounter date', 'date').slice(0, 10) ||
      (resp.createTime ? resp.createTime.slice(0, 10) : new Date().toISOString().slice(0, 10));

    const bpSystolic = toNum(pick('sbp')) ?? 126;
    const bpDiastolic = toNum(pick('dbp')) ?? 80;
    const hr = toNum(pick('hr')) ?? 76;
    const spo2 = toNum(pick('spo2')) ?? 97;
    const tempC = toNum(pick('tempc', 'temp'));
    const symptom = pick('symptom') || 'Outpatient encounter (Google Form)';
    const disposition = pick('clinical disposition', 'disposition') || 'Standard guideline follow-up';

    const egfr = toNum(pick('egfr'));
    const potassium = toNum(pick('potassium', 'k+'));
    const creatinine = toNum(pick('creatinine', 'cr'));
    const uacr = toNum(pick('uacr'));
    const hba1c = toNum(pick('hba1c'));
    const glucose = toNum(pick('glucose', 'glu'));
    const hco3 = toNum(pick('hco3'));
    const fev1Fvc = toNum(pick('fev1_fvc', 'fev1/fvc'));
    const fev1Pred = toNum(pick('fev1_pred'));
    const pco2 = toNum(pick('pco2'));
    const eosinophils = toNum(pick('eosinophils'));
    const lvef = toNum(pick('lvef'));
    const ntProBnp = toNum(pick('nt_probnp', 'nt-probnp'));

    const bioParts: string[] = [];
    if (hba1c !== undefined) bioParts.push(`HbA1c ${hba1c}%`);
    if (egfr !== undefined) bioParts.push(`eGFR ${egfr}`);
    if (glucose !== undefined) bioParts.push(`Glu ${glucose}`);
    if (hco3 !== undefined) bioParts.push(`HCO3 ${hco3}`);
    if (potassium !== undefined) bioParts.push(`K+ ${potassium}`);
    if (creatinine !== undefined) bioParts.push(`Cr ${creatinine}`);
    if (uacr !== undefined) bioParts.push(`uACR ${uacr} mg/g`);
    if (fev1Fvc !== undefined) bioParts.push(`FEV1/FVC ${fev1Fvc}`);
    if (fev1Pred !== undefined) bioParts.push(`FEV1 ${fev1Pred}% pred`);
    if (pco2 !== undefined) bioParts.push(`pCO2 ${pco2} mmHg`);
    if (eosinophils !== undefined) bioParts.push(`Eosinophils ${eosinophils}`);
    if (lvef !== undefined) bioParts.push(`LVEF ${lvef}%`);
    if (ntProBnp !== undefined) bioParts.push(`NT-proBNP ${ntProBnp}`);

    const evaluation = evaluateRedFlags({
      diagnosis,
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

    validCases.push({
      id,
      age,
      sex,
      diagnosis,
      encounterDate,
      bpSystolic,
      bpDiastolic,
      hr,
      spo2,
      tempC,
      symptom,
      vitalsRaw: `BP ${bpSystolic}/${bpDiastolic}, HR ${hr}, SpO2 ${spo2}%${
        tempC !== undefined ? `, Temp ${tempC}°C` : ''
      }`,
      biomarkersRaw: bioParts.length > 0 ? bioParts.join(', ') : 'Labs pending',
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
      acuityStatus: evaluation.isRedFlag ? 'RED FLAG' : 'STABLE',
      acuityLabel: evaluation.label,
      disposition,
      isBaseline: false,
      createdAt: resp.createTime ?? new Date().toISOString(),
    });
  });

  return {
    formTitle: String(formJson?.info?.title ?? INTAKE_FORM_TITLE),
    responderUri:
      formJson.responderUri || `https://docs.google.com/forms/d/${formId}/viewform`,
    totalResponses: responses.length,
    validCases,
    errors,
  };
}
