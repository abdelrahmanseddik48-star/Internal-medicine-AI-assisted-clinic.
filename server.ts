import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

// Verified Phase 1 Reference Book — authoritative grounding context for AI answers
const VERIFIED_REFERENCE_BOOK = `
VERIFIED PHASE 1 INTERNAL MEDICINE REFERENCE BOOK (ALL CITATIONS CONFIRMED):

1. Essential Hypertension (ICD-10: I10)
   - Citation: Whelton PK, et al. (ACC/AHA 2017). Hypertension. 2018;71(6):e127-e248. PMID: 29133354 | DOI: 10.1161/HYP.0000000000000065
   - Diagnostic Criteria: Persistent office SBP >=130 mmHg or DBP >=80 mmHg (ACC/AHA) or >=140/90 mmHg (JNC 8) on >=2 separate clinical occasions. Confirmed via HBPM or ABPM.
   - Red Flags: Hypertensive Emergency = BP >180/120 mmHg WITH acute end-organ damage (chest pain, dyspnea, papilledema, acute renal failure, focal neurological deficits).
   - Clinical Guardrail: Severe BP elevations (>180/120 mmHg) WITHOUT acute target organ damage represent Hypertensive Urgency, managed with oral medication adjustment rather than rapid IV lowering.
   - First-Line Management: Stage 1: Lifestyle + 1st-line agent (ACEi/ARB, CCB, or Thiazide). Stage 2 (>=140/90): 2 first-line agents of different classes. Target: <130/80 mmHg in most adults.

2. Type 2 Diabetes Mellitus (T2DM) (ICD-10: E11)
   - Citation: American Diabetes Association (ADA 2024). Standards of Care in Diabetes—2024. Diabetes Care. 2024;47(Suppl. 1):S1-S343. PMID: 38079583 | DOI: 10.2337/dc24-S001
   - Diagnostic Criteria: HbA1c >=6.5%, FPG >=126 mg/dL, 2-hr OGTT >=200 mg/dL, or random glucose >=200 mg/dL with classic hyperglycemic symptoms.
   - Red Flags: DKA / HHS = Blood glucose >250 (DKA) or >600 (HHS), altered mental status, Kussmaul breathing, serum ketones, anion gap metabolic acidosis, severe dehydration; or Severe Hypoglycemia (Glu <54 mg/dL).
   - First-Line Management: Metformin + lifestyle. Comorbidity-driven: SGLT2i or GLP-1 RA if ASCVD, HF, or CKD regardless of HbA1c. Target: HbA1c <7.0% for most non-pregnant adults.
   - Renal Safety Guardrail: Check eGFR for Metformin dosing (Phase 1 prompt notes contraindication warning when eGFR drops below 20–30 mL/min/1.73m²; always require attending physician verification).

3. Chronic Obstructive Pulmonary Disease (COPD) (ICD-10: J44)
   - Citation: Global Initiative for Chronic Obstructive Lung Disease (GOLD 2024). Eur Respir J. 2024. PMID: 36780962 | DOI: 10.1183/13993003.00200-2023
   - Diagnostic Criteria: Persistent airflow limitation (post-bronchodilator FEV1/FVC < 0.70) with dyspnea, chronic cough, sputum, and noxious particle exposure.
   - Red Flags: Acute Severe Exacerbation / Acute Respiratory Failure = Severe resting dyspnea, SpO2 <88%, paradoxical abdominal movement, confusion, acute hypercapnia (PaCO2 >45 mmHg).
   - Management: GOLD A: LAMA or LABA. GOLD B: LAMA + LABA. GOLD E: LAMA + LABA (+ ICS if blood eosinophils >=300). Smoking cessation is essential.

4. Heart Failure with Reduced Ejection Fraction (HFrEF) (ICD-10: I50.2)
   - Citation: Heidenreich PA, et al. (AHA/ACC/HFSA 2022). Circulation. 2022;145(18):e895-e1032. PMID: 35363486 | DOI: 10.1161/CIR.0000000000001063
   - Diagnostic Criteria: Symptoms/signs of HF with LVEF <=40% and elevated BNP/NT-proBNP.
   - Red Flags: Acute Decompensated HF / Cardiogenic Shock = SBP <90 mmHg, cold extremities, oliguria, worsening severe orthopnea, refractory hypoxia, sustained VT/VF.
   - 4 Pillars of GDMT: (1) ARNI (Sacubitril/Valsartan) or ACEi/ARB, (2) Evidence-based Beta-Blocker (Carvedilol, Metoprolol Succinate, Bisoprolol), (3) MRA (Spironolactone/Eplerenone), (4) SGLT2i (Dapagliflozin/Empagliflozin). Plus Loop Diuretics for congestion.

5. Chronic Kidney Disease (CKD) (ICD-10: N18)
   - Citation: KDIGO 2024 Clinical Practice Guideline for Evaluation and Management of CKD. Kidney Int. 2024;105(4S):S117-S314. PMID: 38485458 | DOI: 10.1016/j.kint.2023.10.018
   - Diagnostic Criteria: Abnormalities of kidney structure or function >3 months (eGFR <60 mL/min/1.73m² or uACR >=30 mg/g). Staged G1–G5 and A1–A3.
   - Red Flags: Severe Uremia & Hyperkalemia (K+ >6.5 mEq/L with ECG changes / peaked T waves), uremic pericarditis, encephalopathy, acute volume overload refractory to diuretics.
   - Management: Renoprotection with ACEi/ARB (max tolerated if albuminuric), SGLT2i (eGFR >=20), Finerenone for diabetic CKD. BP target <120 mmHg systolic. Nephrology referral if eGFR <30.
`;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment. Please configure it in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getHttpStatusFromError(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const maybeStatus = (err as { status?: number }).status;
    if (typeof maybeStatus === 'number' && maybeStatus >= 400 && maybeStatus < 600) {
      return maybeStatus;
    }
  }
  return 500;
}

function formatFriendlyGeminiError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return msg;
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return 'Gemini API key was rejected or lacks permission. Please verify your key in Settings > Secrets.';
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return 'Gemini API quota limit reached. Please wait a moment and try again, or check billing in Settings > Secrets.';
  }
  return `Unable to reach the Gemini AI service: ${msg}`;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.post('/api/consult', async (req, res) => {
  try {
    const body = req.body ?? {};
    const question = typeof body.question === 'string' ? body.question.trim() : '';
    const liveDataSnapshot =
      typeof body.liveDataSnapshot === 'string' ? body.liveDataSnapshot : '';
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

    if (!question) {
      res.status(400).json({ error: 'Please enter a clinical question.' });
      return;
    }
    if (question.length > 2000) {
      res.status(400).json({ error: 'Question must be under 2000 characters.' });
      return;
    }

    const ai = getGeminiClient();

    const conversationText = history
      .filter(
        (m: unknown): m is { role: string; content: string } =>
          typeof m === 'object' &&
          m !== null &&
          typeof (m as { role?: unknown }).role === 'string' &&
          typeof (m as { content?: unknown }).content === 'string'
      )
      .map((m: { role: string; content: string }) =>
        `${m.role === 'user' ? 'Doctor' : 'AI Assistant'}: ${m.content.slice(0, 600)}`
      )
      .join('\n');

    const systemInstruction = `You are a grounded Internal Medicine Clinical Analytics Assistant supporting attending physicians and clinic management.
You MUST answer using ONLY TWO authoritative sources provided below:
(1) The Verified Phase 1 Internal Medicine Reference Book (with PMIDs and DOIs).
(2) The Live Synthetic Patient Case Log & Computed KPI Snapshot.

STRICT RULES:
- Never fabricate patient IDs, labs, vital signs, percentages, PMIDs, or DOIs.
- Always state exact numbers directly matching the Live Clinic Summary (e.g., Total N, Red-Flag %, specific PAT-xxx IDs).
- Cite the relevant guideline and PMID (e.g., "ACC/AHA 2017, PMID: 29133354") in citedGuidelines.
- List every specific patient ID you mention inside referencedPatientIds (e.g., ["PAT-103", "PAT-106"]).
- If the user asks about a fact outside the dataset or guidelines, explicitly state what is missing rather than guessing.
- Keep answers crisp, structured, clinically actionable, and scannable (use short bullet lines when listing patients or actions).
- Include a concise clinical safetyNote reminding that this is AI-generated decision support requiring attending physician verification.

${VERIFIED_REFERENCE_BOOK}`;

    const promptInput = `${liveDataSnapshot}

${conversationText ? `RECENT CONVERSATION:\n${conversationText}\n` : ''}
DOCTOR'S QUESTION:
${question}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptInput,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            answer: {
              type: 'string',
              description:
                'Clear, structured clinical analytics response grounded in the live dataset and verified guidelines.',
            },
            citedGuidelines: {
              type: 'array',
              items: { type: 'string' },
              description: 'Guideline citations with PMID or DOI referenced in the answer.',
            },
            referencedPatientIds: {
              type: 'array',
              items: { type: 'string' },
              description: 'Exact synthetic Patient IDs (e.g., PAT-103) referenced in the answer.',
            },
            safetyNote: {
              type: 'string',
              description:
                'Short physician verification and scope guardrail note.',
            },
          },
          required: ['answer', 'citedGuidelines', 'referencedPatientIds', 'safetyNote'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() ?? '';
    if (!rawText) {
      throw new Error('Empty response returned from Gemini.');
    }

    let parsed: {
      answer: string;
      citedGuidelines: string[];
      referencedPatientIds: string[];
      safetyNote: string;
    };
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = {
        answer: rawText,
        citedGuidelines: [],
        referencedPatientIds: [],
        safetyNote: 'AI-generated output. Verify all clinical details against primary guidelines and patient charts.',
      };
    }

    res.json({
      answer: String(parsed.answer ?? ''),
      citedGuidelines: Array.isArray(parsed.citedGuidelines)
        ? parsed.citedGuidelines.map(String)
        : [],
      referencedPatientIds: Array.isArray(parsed.referencedPatientIds)
        ? parsed.referencedPatientIds.map(String)
        : [],
      safetyNote: String(
        parsed.safetyNote ??
          'AI-generated output — must be verified by an attending physician.'
      ),
      isAiGenerated: true,
    });
  } catch (err) {
    res.status(getHttpStatusFromError(err)).json({
      error: formatFriendlyGeminiError(err),
    });
  }
});

app.post('/api/patient-summary', async (req, res) => {
  try {
    const patient = req.body?.patient;
    if (!patient || typeof patient !== 'object' || typeof patient.id !== 'string') {
      res.status(400).json({ error: 'Valid patient record is required.' });
      return;
    }

    const allowedFormats = ['SOAP Note', 'Discharge Summary', 'Referral Letter'];
    const rawFormat =
      typeof req.body?.reportFormat === 'string' ? req.body.reportFormat : 'SOAP Note';
    const reportFormat = allowedFormats.includes(rawFormat) ? rawFormat : 'SOAP Note';
    const additionalHistory =
      typeof req.body?.additionalHistory === 'string'
        ? req.body.additionalHistory.trim().slice(0, 2000)
        : '';

    const ai = getGeminiClient();

    const systemInstruction = `You are a dual-audience Internal Medicine clinical documentation assistant fulfilling Phase 4 of the project brief.
Generate ONE cohesive packet grounded ONLY in the provided synthetic patient record, optional additional history, and the Verified Phase 1 Reference Book below:

1. clinicalReport (Doctor-Facing): Write a crisp, accurate, guideline-grounded **${reportFormat}**.
   - Use standard medical headings appropriate for a ${reportFormat} (SOAP Note -> Subjective / Objective / Assessment / Plan; Discharge Summary -> Presentation & History / Key Findings / Disposition & Follow-Up / Return Precautions; Referral Letter -> Addressed to appropriate specialty / Clinical Summary / Current Management & Request).
   - Cite the matching verified Phase 1 guideline, PMID, and DOI.
   - Include red-flag evaluation and safety guardrails when triggered.
   - Explicitly note "Pending Attending Physician Signature".
   - Never fabricate labs, vitals, or unstated patient history.

2. englishSummary & arabicSummary (Matching Patient-Facing Handout, Phase 1 Category D rules):
   - Translate the plan into warm, plain instructions at a 6th-grade reading level in BOTH Clear English and Modern Standard Arabic (العربية الفصحى المبسطة).
   - FORBIDDEN JARGON in englishSummary AND arabicSummary: Never use acronyms or jargon like "GDMT", "ARNI", "EF", "LVEF", "orthopnea", "HFrEF", "ACEi", "SGLT2i", "MRA", "PND", "HbA1c" (say "your long-term blood sugar test"), "eGFR" (say "your kidney filter number"), "uACR", "hypercapnia", "hyperkalemia", "DKA", or "HHS".
   - Cover: (1) Simple status (urgent vs routine), (2) Daily care steps, (3) Today's plan in plain words, (4) Emergency warning signs.
   - End BOTH patient versions with:
     English: "Mandatory Notice: This summary must be reviewed and signed by your attending physician before discharge."
     Arabic: "تنبيه إلزامي: يجب مراجعة هذا الملخص وتوقيعه من الطبيب المعالج قبل تسليمه للمريض."

${VERIFIED_REFERENCE_BOOK}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Generate a ${reportFormat} plus matching English and Modern Standard Arabic plain-language patient guides for this synthetic record:\n${JSON.stringify(
        {
          id: patient.id,
          age: patient.age,
          sex: patient.sex,
          diagnosis: patient.diagnosis,
          encounterDate: patient.encounterDate,
          vitals: patient.vitalsRaw,
          symptom: patient.symptom,
          biomarkers: patient.biomarkersRaw,
          acuityLabel: patient.acuityLabel,
          disposition: patient.disposition,
          additionalHistory: additionalHistory || 'None provided',
        },
        null,
        2
      )}`,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            clinicalReport: { type: 'string' },
            englishSummary: { type: 'string' },
            arabicSummary: { type: 'string' },
          },
          required: ['clinicalReport', 'englishSummary', 'arabicSummary'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() ?? '';
    if (!rawText) {
      throw new Error('Empty response returned from Gemini.');
    }

    const parsed = JSON.parse(rawText);
    res.json({
      clinicalReport: String(parsed.clinicalReport ?? ''),
      englishSummary: String(parsed.englishSummary ?? ''),
      arabicSummary: String(parsed.arabicSummary ?? ''),
      reportFormat,
      generatedBy: 'AI-Assisted (Gemini)',
    });
  } catch (err) {
    res.status(getHttpStatusFromError(err)).json({
      error: formatFriendlyGeminiError(err),
    });
  }
});

// Mount Vite in dev or serve static production build
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');
  const useStatic = isProd && fs.existsSync(distPath);

  if (useStatic) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Internal Medicine AI Clinic server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
