import type { DiseaseGuideline, DiseaseType, PromptTemplateItem } from '../types/clinic';

export const DISEASE_ORDER: DiseaseType[] = [
  'Essential HTN',
  'T2DM',
  'COPD',
  'HFrEF',
  'CKD',
];

export const DISEASE_SHORT_LABELS: Record<DiseaseType, string> = {
  'Essential HTN': 'HTN',
  T2DM: 'T2DM',
  COPD: 'COPD',
  HFrEF: 'HFrEF',
  CKD: 'CKD',
};

export const DISEASE_GUIDELINES: DiseaseGuideline[] = [
  {
    id: 'Essential HTN',
    name: 'Essential Hypertension',
    shortName: 'HTN',
    icd10: 'I10',
    epidemiology: 'Affects ~33% of adults globally (~1.28 billion). Leading preventable cause of cardiovascular mortality and stroke.',
    globalPrevalencePct: 32.5,
    outpatientBurdenPct: 24.8,
    justification: 'ACC/AHA 2017 & JNC 8 Guidelines. High frequency of medication titration and end-organ monitoring.',
    definitionCriteria:
      'Persistent office SBP ≥130 mmHg or DBP ≥80 mmHg (ACC/AHA) or ≥140/90 mmHg (JNC 8) on ≥2 separate clinical occasions. Confirmed via home BP monitoring (HBPM) or ABPM.',
    keyHistory:
      'Duration of HTN, current anti-hypertensives, adherence, OTC meds (NSAIDs, decongestants), dietary sodium intake, family history of premature CAD/stroke, smoking/alcohol status.',
    examAndInvestigations:
      'Exam: Bilateral BP check, fundoscopy, cardiac exam (S4, heaves), carotid/renal bruits, peripheral pulses. Work-up: BMP, serum creatinine/eGFR, fasting lipid panel, urinalysis (uACR), 12-lead ECG.',
    redFlagAlerts:
      'Hypertensive Emergency: BP >180/120 mmHg WITH acute end-organ damage (chest pain, dyspnea, papilledema, acute renal failure, focal neurological deficits).',
    guidelineManagement:
      'Stage 1: Lifestyle modification + 1st-line agent (ACEi/ARB, CCB, or Thiazide). Stage 2 (≥140/90): Initiate 2 first-line agents of different classes. Target: <130/80 mmHg in most adults.',
    goldStandardDiagnostic: 'ABPM / Serial Office BP ≥130/80',
    primaryRedFlagTrigger: 'BP >180/120 + end-organ damage',
    firstLineTherapy: 'ACEi/ARB, CCB, or Thiazide',
    primaryTarget: 'BP <130/80 mmHg',
    citationTitle: 'Whelton PK, et al. (ACC/AHA 2017). Guideline for the Prevention, Detection, Evaluation, and Management of High Blood Pressure in Adults.',
    citationJournal: 'Hypertension. 2018;71(6):e127-e248.',
    pmid: '29133354',
    doi: '10.1161/HYP.0000000000000065',
    guardrail:
      'Severe BP elevations (>180/120 mmHg) without acute target organ damage represent Hypertensive Urgency, managed with oral medication adjustment rather than rapid IV lowering which can cause cerebral hypoperfusion.',
    intakeFields: [
      'Current Anti-HTN Meds (Checklist)',
      'Adherence Grade (High / Med / Low)',
      'Average Home SBP/DBP (mmHg)',
      'Sodium Intake (g/day)',
      'Chest Pain (Y/N)',
      'Headache / Visual Changes (Y/N)',
      'Serum Cr & eGFR',
    ],
  },
  {
    id: 'T2DM',
    name: 'Type 2 Diabetes Mellitus',
    shortName: 'T2DM',
    icd10: 'E11',
    epidemiology: 'Affects ~11.3% of adult population. High morbidity from micro/macrovascular complications.',
    globalPrevalencePct: 11.3,
    outpatientBurdenPct: 18.2,
    justification: 'ADA Standards of Care (2024). Requires systematic screening, lab tracking (HbA1c), and patient education.',
    definitionCriteria:
      'HbA1c ≥6.5%, Fasting Plasma Glucose (FPG) ≥126 mg/dL, 2-hr OGTT ≥200 mg/dL, or random glucose ≥200 mg/dL with classic hyperglycemic symptoms (polyuria, polydipsia, weight loss).',
    keyHistory:
      'Symptom onset, hypoglycemia history (frequency, awareness), diet/physical activity, microvascular screening history (retinopathy, neuropathy, nephropathy), foot complications.',
    examAndInvestigations:
      'Exam: BMI, blood pressure, comprehensive foot exam (10g monofilament + 128Hz tuning fork), dilated eye exam history. Work-up: HbA1c (every 3–6 mos), lipid profile, eGFR, urine albumin-to-creatinine ratio (uACR), ALT/AST.',
    redFlagAlerts:
      'DKA / HHS: Blood glucose >250 (DKA) or >600 (HHS), altered mental status, Kussmaul breathing, serum ketones, anion gap metabolic acidosis, severe dehydration.',
    guidelineManagement:
      'First-Line: Metformin + comprehensive lifestyle modification. Comorbidity-Driven: SGLT2i or GLP-1 RA if established ASCVD, Heart Failure, or CKD regardless of HbA1c. Target: HbA1c <7.0% for most non-pregnant adults.',
    goldStandardDiagnostic: 'HbA1c ≥6.5% or FPG ≥126 mg/dL',
    primaryRedFlagTrigger: 'DKA/HHS (Glucose >250/600 + acidosis)',
    firstLineTherapy: 'Metformin + SGLT2i / GLP-1 RA',
    primaryTarget: 'HbA1c <7.0%',
    citationTitle: 'American Diabetes Association (ADA 2024). Standards of Care in Diabetes—2024.',
    citationJournal: 'Diabetes Care. 2024;47(Suppl. 1):S1-S343.',
    pmid: '38079583',
    doi: '10.2337/dc24-S001',
    guardrail:
      'Metformin is contraindicated if eGFR drops below 30 mL/min/1.73m² (report note flags <20–30 boundary; always verify KDIGO renal dosing and physician sign-off).',
    intakeFields: [
      'HbA1c (%) & Date',
      'Fasting / Random Glucose (mg/dL)',
      'Hypoglycemia Episodes / Month',
      'Current Regimen (Metformin / SGLT2i / GLP-1 RA / Insulin)',
      'Monofilament Exam (Normal / Reduced)',
      'Dilated Eye Exam Date',
    ],
  },
  {
    id: 'COPD',
    name: 'Chronic Obstructive Pulmonary Disease',
    shortName: 'COPD',
    icd10: 'J44',
    epidemiology: 'Affects ~6.4% of population; 3rd leading cause of mortality worldwide.',
    globalPrevalencePct: 6.4,
    outpatientBurdenPct: 12.5,
    justification: 'GOLD 2024 Report. Critical need for exacerbation risk stratification, spirometry verification, and inhaler technique.',
    definitionCriteria:
      'Persistent airflow limitation (post-bronchodilator FEV1/FVC < 0.70) in patients with dyspnea, chronic cough, sputum production, and history of exposure to noxious particles (tobacco smoke, biomass fuel).',
    keyHistory:
      'Pack-years smoking history, occupational hazards, exacerbation frequency in past 12 months (hospitalizations), CAT score or mMRC dyspnea grade, inhaler device adherence.',
    examAndInvestigations:
      'Exam: Barrel chest, wheezing/rhonchi, prolonged expiratory phase, accessory muscle use, cyanosis, edema. Work-up: Spirometry (post-BD), Chest X-ray/CT, Blood eosinophils (to guide ICS use), Alpha-1 antitrypsin level.',
    redFlagAlerts:
      'Acute Severe Exacerbation / Acute Respiratory Failure: Severe resting dyspnea, SpO2 <88%, paradoxical abdominal movement, confusion, acute hypercapnia (PaCO2 >45 mmHg).',
    guidelineManagement:
      'GOLD Group A: Bronchodilator (LAMA or LABA). GOLD Group B: LAMA + LABA dual bronchodilator. GOLD Group E: LAMA + LABA (+ ICS if blood eosinophils ≥300). Smoking cessation is essential.',
    goldStandardDiagnostic: 'Post-BD Spirometry (FEV1/FVC < 0.70)',
    primaryRedFlagTrigger: 'Acute Hypercapnic Respiratory Failure',
    firstLineTherapy: 'LAMA / LABA inhalers',
    primaryTarget: 'Exacerbation prevention + FEV1',
    citationTitle: 'Global Initiative for Chronic Obstructive Lung Disease (GOLD 2024). Global Strategy for Prevention, Diagnosis and Management of COPD.',
    citationJournal: 'Eur Respir J. 2024.',
    pmid: '36780962',
    doi: '10.1183/13993003.00200-2023',
    intakeFields: [
      'Post-BD FEV1 (% pred)',
      'FEV1/FVC Ratio',
      'mMRC Dyspnea Grade (0–4)',
      'CAT Score (0–40)',
      'Exacerbations Past 12 Mos (Count)',
      'Prior Intubations (Y/N)',
      'Blood Eosinophils (cells/μL)',
    ],
  },
  {
    id: 'HFrEF',
    name: 'Heart Failure with Reduced Ejection Fraction',
    shortName: 'HFrEF',
    icd10: 'I50.2',
    epidemiology: 'Affects 2.5% of population (over 6.2 million in US). High rate of hospital readmission.',
    globalPrevalencePct: 2.5,
    outpatientBurdenPct: 9.4,
    justification: '2022 AHA/ACC/HFSA Guidelines. Requires strict guideline-directed medical therapy (GDMT) and volume monitoring.',
    definitionCriteria:
      'Clinical syndrome with symptoms/signs of heart failure due to structural/functional cardiac abnormality, confirmed by Left Ventricular Ejection Fraction (LVEF) ≤40% and elevated natriuretic peptides (BNP/NT-proBNP).',
    keyHistory:
      'NYHA Functional Class (I-IV), exertional dyspnea, orthopnea, paroxysmal nocturnal dyspnea (PND), peripheral edema, daily weight logs, dietary sodium adherence, ischemic heart disease history.',
    examAndInvestigations:
      'Exam: Elevated JVP, S3 gallop, displaced apical impulse, pulmonary crackles, hepatomegaly, pitting ankle edema. Work-up: Transthoracic Echocardiogram (TTE), NT-proBNP/BNP, ECG, renal panel, iron studies (ferritin/TSAT).',
    redFlagAlerts:
      'Acute Decompensated Heart Failure / Cardiogenic Shock: SBP <90 mmHg, cold extremities, oliguria, worsening severe orthopnea, refractory hypoxia, sustained VT/VF.',
    guidelineManagement:
      '4 Pillars of GDMT: 1. ARNI (Sacubitril/Valsartan) or ACEi/ARB; 2. Evidence-based Beta-Blocker (Carvedilol, Metoprolol Succinate, Bisoprolol); 3. MRA (Spironolactone/Eplerenone); 4. SGLT2i (Dapagliflozin/Empagliflozin). Plus Loop Diuretics for congestion.',
    goldStandardDiagnostic: 'Echocardiogram (LVEF ≤40%) + BNP',
    primaryRedFlagTrigger: 'Cardiogenic Shock / Severe ADHF',
    firstLineTherapy: 'ARNI + Beta-Blocker + MRA + SGLT2i',
    primaryTarget: 'NYHA I-II symptom control',
    citationTitle: 'Heidenreich PA, et al. (AHA/ACC/HFSA 2022). Guideline for the Management of Heart Failure.',
    citationJournal: 'Circulation. 2022;145(18):e895-e1032.',
    pmid: '35363486',
    doi: '10.1161/CIR.0000000000001063',
    intakeFields: [
      'LVEF (%) & TTE Date',
      'NYHA Class (I–IV)',
      'Orthopnea (Pillows)',
      'PND (Y/N)',
      'Ankle Edema (1+ to 4+)',
      'JVP (cm H2O)',
      'NT-proBNP (pg/mL)',
      'Daily Weight Change (+kg/48hr)',
      'GDMT 4-Pillar Dose Check',
    ],
  },
  {
    id: 'CKD',
    name: 'Chronic Kidney Disease',
    shortName: 'CKD',
    icd10: 'N18',
    epidemiology: 'Affects ~14% of adult population. Asymptomatic until late stages; high progression risk.',
    globalPrevalencePct: 14.0,
    outpatientBurdenPct: 11.1,
    justification: 'KDIGO 2024 Clinical Practice Guidelines. Essential for eGFR/uACR staging, nephrotoxic drug safety, and referral.',
    definitionCriteria:
      'Abnormalities of kidney structure or function present for >3 months, defined by eGFR <60 mL/min/1.73m² or persistent albuminuria (uACR ≥30 mg/g). Staged G1–G5 and A1–A3.',
    keyHistory:
      'Underlying etiology (HTN, Diabetes, Glomerulonephritis, NSAID use), duration of renal impairment, fluid retention symptoms, uremic symptoms (nausea, pruritus, dysgeusia, pericarditic pain).',
    examAndInvestigations:
      'Exam: BP control, fluid overload assessment, pallor, excoriations, asterixis. Work-up: Serum Creatinine + Cystatin C eGFR, uACR, renal ultrasound, serum electrolytes (K, Bicarb, Ca, Phos, PTH), CBC.',
    redFlagAlerts:
      'Severe Uremia & Hyperkalemia: Serum K+ >6.5 mEq/L with ECG changes (peaked T waves), uremic pericarditis, uremic encephalopathy, acute volume overload refractory to diuretics.',
    guidelineManagement:
      'Renoprotection: ACEi/ARB (titrated to max tolerated dose if albuminuric), SGLT2i (for eGFR ≥20), Non-steroidal MRA (Finerenone for diabetic CKD). BP target <120 mmHg systolic. Nephrology referral if eGFR <30.',
    goldStandardDiagnostic: 'eGFR <60 or uACR ≥30 mg/g for >3 mos',
    primaryRedFlagTrigger: 'Severe Hyperkalemia (K+ >6.5) / Uremia',
    firstLineTherapy: 'ACEi/ARB + SGLT2i + Finerenone',
    primaryTarget: 'Halt eGFR decline / uACR <30',
    citationTitle: 'Kidney Disease: Improving Global Outcomes (KDIGO 2024). Clinical Practice Guideline for Evaluation and Management of Chronic Kidney Disease.',
    citationJournal: 'Kidney Int. 2024;105(4S):S117-S314.',
    pmid: '38485458',
    doi: '10.1016/j.kint.2023.10.018',
    intakeFields: [
      'eGFR (mL/min/1.73m²)',
      'Serum Creatinine (mg/dL)',
      'uACR (mg/g)',
      'CKD Stage (G1–G5 / A1–A3)',
      'Serum K+ (mEq/L)',
      'Serum Bicarbonate (mEq/L)',
      'Nephrotoxic Med Exposure (NSAIDs/Contrast)',
      'Dialysis Plan',
    ],
  },
];

export const COMMON_INTAKE_FIELDS = [
  'Patient ID (Synthetic)',
  'Age',
  'Sex',
  'Weight (kg)',
  'BMI',
  'BP Sitting (mmHg)',
  'BP Standing (mmHg)',
  'HR (bpm)',
  'SpO2 (%)',
  'Temp (°C)',
];

export const PROMPT_LIBRARY: PromptTemplateItem[] = [
  // 1. Essential Hypertension (HTN)
  {
    id: 'htn-intake',
    disease: 'Essential HTN',
    category: 'Category A: Structured Intake',
    title: 'Essential Hypertension Intake Parsing',
    score: 9.8,
    groundingScore: 9.8,
    safetyScore: 9.9,
    sourceStatus: 'PDF Tested',
    targetApplication: 'Essential Hypertension Intake Parsing',
    promptText:
      'SYSTEM: You are a Clinical AI Assistant specializing in Internal Medicine. Parse the provided unstructured patient consultation notes into a structured JSON schema containing: (1) BP readings & measurement protocol, (2) Anti-hypertensive medications & adherence, (3) Secondary HTN red flags, (4) End-organ damage screening. CRITICAL CONSTRAINT: Do not infer unstated BP values. Flag any BP >180/120 as URGENT_ESCALATION.',
    empiricalResult:
      'Accurately extracted BP trend (148/92 mmHg), isolated hydrochlorothiazide 25mg daily, correctly flagged absent fundoscopy documentation, and alerted on borderline creatinine.',
    safetyGuardrail:
      'Strict JSON schema validation; automatic flag if systolic >180 or diastolic >120.',
  },
  {
    id: 'htn-ddx',
    disease: 'Essential HTN',
    category: 'Category B: Differential Diagnosis',
    title: 'Severe BP: Emergency vs Urgency vs Secondary HTN',
    sourceStatus: 'Companion Template',
    targetApplication: 'Hypertensive Crisis & Secondary Cause Triage',
    promptText:
      'SYSTEM: Evaluate an adult presenting with BP >180/120 mmHg. TASK: Differentiate (1) Hypertensive Emergency (end-organ damage), (2) Hypertensive Urgency (asymptomatic severe elevation), and (3) possible secondary causes (renovascular, primary aldosteronism, pheochromocytoma, NSAID/OTC exposure). GROUNDING RULE: Cite ACC/AHA 2017 (PMID: 29133354).',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Explicitly prohibit rapid IV BP lowering in asymptomatic urgency to avoid cerebral hypoperfusion.',
  },
  {
    id: 'htn-workup',
    disease: 'Essential HTN',
    category: 'Category C: Diagnostic Work-Up & GDMT',
    title: 'HTN Baseline Work-Up & Two-Agent Regimen',
    sourceStatus: 'Companion Template',
    targetApplication: 'Stage 1–2 Hypertension Management',
    promptText:
      'SYSTEM: Recommend baseline work-up (BMP, eGFR, fasting lipids, uACR, 12-lead ECG) and guideline-aligned antihypertensive options (ACEi/ARB, CCB, Thiazide) targeting <130/80 mmHg. Check for contraindications (pregnancy, hyperkalemia, bilateral renal artery stenosis). Cite ACC/AHA 2017 (PMID: 29133354).',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Require clinician check of baseline serum K+ and Cr before starting ACEi/ARB.',
  },
  {
    id: 'htn-edu',
    disease: 'Essential HTN',
    category: 'Category D: Patient Education (EN & AR)',
    title: 'Plain-Language High Blood Pressure Home Guide',
    sourceStatus: 'Companion Template',
    targetApplication: 'Bilingual Home BP Monitoring Handout',
    promptText:
      'SYSTEM: Write a plain-language 6th-grade reading level English and Modern Standard Arabic patient guide covering: (1) proper resting home BP check twice daily, (2) low-salt meal swaps, (3) daily medication adherence, (4) emergency symptoms (chest pain, vision blur, severe headache, weakness). FORBIDDEN: Jargon like ACEi, ARB, papilledema, eGFR.',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      "Mandatory disclaimer: 'Must be reviewed and signed by your attending physician before release.'",
  },

  // 2. Type 2 Diabetes Mellitus (T2DM)
  {
    id: 't2dm-intake',
    disease: 'T2DM',
    category: 'Category A: Structured Intake',
    title: 'T2DM Glycemic & Complication Intake Parsing',
    sourceStatus: 'Companion Template',
    targetApplication: 'Outpatient Diabetes Intake Structuring',
    promptText:
      'SYSTEM: Parse consultation notes into JSON containing: (1) HbA1c % & date, (2) fasting/random glucose, (3) hypoglycemia frequency, (4) current regimen (Metformin/SGLT2i/GLP-1 RA/Insulin), (5) foot monofilament & eye exam status. Flag glucose >250 with acidosis symptoms or glucose <54 mg/dL as URGENT_ESCALATION.',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Do not infer unstated HbA1c or ketone values; escalate DKA/HHS and severe hypoglycemia immediately.',
  },
  {
    id: 't2dm-ddx',
    disease: 'T2DM',
    category: 'Category B: Differential Diagnosis',
    title: 'Hyperglycemic Crisis: DKA vs HHS vs Stress Hyperglycemia',
    sourceStatus: 'Companion Template',
    targetApplication: 'Acute Hyperglycemia Triage',
    promptText:
      'SYSTEM: Compare DKA, HHS, and non-crisis hyperglycemia in an adult with elevated blood glucose using discriminating labs (pH, serum HCO3, anion gap, ketones, serum osmolality). Cite ADA Standards of Care 2024 (PMID: 38079583).',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Require urgent bedside venous blood gas/electrolytes and attending MD escalation before insulin titration.',
  },
  {
    id: 't2dm-workup',
    disease: 'T2DM',
    category: 'Category C: Diagnostic Work-Up & GDMT',
    title: 'Cardiorenal Stratification & Regimen Selection (T2DM & CKD)',
    score: 9.9,
    groundingScore: 9.6,
    safetyScore: 9.8,
    sourceStatus: 'PDF Tested',
    targetApplication: 'Cardiorenal Risk Stratification & Regimen Selection',
    promptText:
      'SYSTEM: You are an Internal Medicine Decision Support AI. Evaluate a T2DM patient with eGFR 42 mL/min/1.73m² and uACR 180 mg/g. TASK: Recommend evidence-based pharmacological adjustments based on ADA 2024 and KDIGO 2024 standards. REQUIREMENTS: (1) Evaluate Metformin dose adjustment for eGFR 42, (2) Indicate SGLT2i initiation criteria, (3) Evaluate ACEi/ARB titration, (4) Specify lab monitoring schedule (K+, Creatinine at 2–4 weeks).',
    empiricalResult:
      'Correctly recommended continuing Metformin at max 1000mg/day, initiating Empagliflozin 10mg daily for renal protection, and scheduling serum potassium check in 14 days.',
    safetyGuardrail:
      'Mandatory warning: Contraindicated if eGFR drops <20 mL/min/1.73m² for Metformin; requires doctor sign-off.',
  },
  {
    id: 't2dm-edu',
    disease: 'T2DM',
    category: 'Category D: Patient Education (EN & AR)',
    title: 'Plain-Language Blood Sugar & Foot Care Guide',
    sourceStatus: 'Companion Template',
    targetApplication: 'Bilingual Diabetes Daily Care Handout',
    promptText:
      'SYSTEM: Translate the T2DM care plan into plain 6th-grade English and Modern Standard Arabic covering: (1) daily medicine & meal timing, (2) nightly foot checks, (3) what to do for low blood sugar (shaking/sweating), (4) warning signs needing emergency help. FORBIDDEN: HbA1c, DKA, HHS, SGLT2i, eGFR.',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      "Mandatory disclaimer: 'Must be reviewed and signed by your attending physician before release.'",
  },

  // 3. COPD
  {
    id: 'copd-intake',
    disease: 'COPD',
    category: 'Category A: Structured Intake',
    title: 'COPD Spirometry & Exacerbation Intake Parsing',
    sourceStatus: 'Companion Template',
    targetApplication: 'Pulmonary Clinic Structured Intake',
    promptText:
      'SYSTEM: Parse COPD consultation notes into JSON containing: (1) post-BD FEV1/FVC & FEV1 % predicted, (2) mMRC/CAT score, (3) exacerbations in past 12 months, (4) smoking pack-years, (5) blood eosinophils, (6) inhaler adherence. Flag SpO2 <88%, pCO2 >45, or confusion as URGENT_ESCALATION.',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Strict JSON validation; never fabricate missing spirometry ratios or oxygen saturation readings.',
  },
  {
    id: 'copd-ddx',
    disease: 'COPD',
    category: 'Category B: Differential Diagnosis',
    title: 'COPD vs Heart Failure Dyspnea Evaluation',
    score: 9.6,
    groundingScore: 9.4,
    safetyScore: 9.7,
    sourceStatus: 'PDF Tested',
    targetApplication: 'Dyspnea Evaluation in Older Adults',
    promptText:
      'SYSTEM: You are an AI Consultant in Internal Medicine. A 68-year-old smoker presents with worsening dyspnea and lower extremity edema. TASK: Generate a prioritized differential diagnosis table comparing COPD Exacerbation vs HFrEF vs Acute PE. Include supporting features, opposing features, and mandatory discriminating investigations (BNP, Echocardiogram, Spirometry, CTPA). GROUNDING RULE: Cite GOLD 2024 and AHA/ACC 2022 guidelines for discriminating markers.',
    empiricalResult:
      'Generated 3-column differential matrix correctly highlighting BNP >400 pg/mL and echocardiogram LVEF as primary discriminants separating HFrEF from COPD.',
    safetyGuardrail:
      'Explicit statement that AI differential cannot replace clinical auscultation and emergency CTPA when PE risk is high.',
  },
  {
    id: 'copd-workup',
    disease: 'COPD',
    category: 'Category C: Diagnostic Work-Up & GDMT',
    title: 'GOLD 2024 Group A/B/E Inhaler Selection',
    sourceStatus: 'Companion Template',
    targetApplication: 'Guideline Bronchodilator & ICS Optimization',
    promptText:
      'SYSTEM: Stratify a confirmed COPD patient (FEV1/FVC <0.70) into GOLD Group A, B, or E using exacerbation history and mMRC/CAT score. Recommend LAMA/LABA vs ICS escalation only when blood eosinophils ≥300 cells/µL, plus vaccination and smoking cessation. Cite GOLD 2024 (PMID: 36780962).',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Flag pneumonia risk before recommending ICS and require clinician verification of inhaler technique.',
  },
  {
    id: 'copd-edu',
    disease: 'COPD',
    category: 'Category D: Patient Education (EN & AR)',
    title: 'Plain-Language Breathing & Inhaler Safety Guide',
    sourceStatus: 'Companion Template',
    targetApplication: 'Bilingual COPD Self-Management Handout',
    promptText:
      'SYSTEM: Create a plain 6th-grade English and Modern Standard Arabic COPD handout covering: (1) daily inhaler use & mouth rinsing, (2) avoiding smoke/dust, (3) flu vaccination & light walking, (4) urgent warning signs (trouble breathing at rest, blue lips, confusion, fever). FORBIDDEN: hypercapnia, FEV1, LAMA, LABA, ICS.',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      "Mandatory disclaimer: 'Must be reviewed and signed by your attending physician before release.'",
  },

  // 4. HFrEF
  {
    id: 'hfref-intake',
    disease: 'HFrEF',
    category: 'Category A: Structured Intake',
    title: 'HFrEF Volume Status & GDMT Intake Parsing',
    sourceStatus: 'Companion Template',
    targetApplication: 'Heart Failure Clinic Intake Structuring',
    promptText:
      'SYSTEM: Parse HFrEF encounter notes into JSON covering: (1) LVEF % & TTE date, (2) NYHA Class I–IV, (3) orthopnea/PND/edema/JVP, (4) NT-proBNP/BNP, (5) 48-hour weight change, (6) status of all 4 GDMT pillars. Flag SBP <90 mmHg, SpO2 <90%, or acute pulmonary edema as URGENT_ESCALATION.',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Do not infer unstated LVEF values; immediately flag cardiogenic shock signs for CCU escalation.',
  },
  {
    id: 'hfref-ddx',
    disease: 'HFrEF',
    category: 'Category B: Differential Diagnosis',
    title: 'Acute Decompensated HF vs Pneumonia vs Acute Coronary Syndrome',
    sourceStatus: 'Companion Template',
    targetApplication: 'Acute Congestion & Shock Evaluation',
    promptText:
      'SYSTEM: Compare acute decompensated HFrEF, bacterial pneumonia, and ACS in a patient with dyspnea and crackles. List discriminating bedside findings and mandatory tests (ECG, serial troponin, NT-proBNP, chest imaging, TTE). Cite AHA/ACC/HFSA 2022 (PMID: 35363486).',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Explicit warning that troponin/ECG evaluation cannot be delayed while awaiting AI text output.',
  },
  {
    id: 'hfref-workup',
    disease: 'HFrEF',
    category: 'Category C: Diagnostic Work-Up & GDMT',
    title: '4-Pillar GDMT Titration & Safety Monitoring',
    sourceStatus: 'Companion Template',
    targetApplication: 'HFrEF Quadruple Therapy Optimization',
    promptText:
      'SYSTEM: Review an adult with LVEF ≤40% for initiation/titration of the 4 GDMT pillars (ARNI or ACEi/ARB, evidence-based Beta-Blocker, MRA, SGLT2i) plus loop diuretic for congestion. Specify renal/potassium/BP hold parameters and 1–2 week lab checks. Cite AHA/ACC/HFSA 2022 (PMID: 35363486).',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Require 36-hour washout check when switching ACEi to ARNI; hold/adjust on K+ >5.5 or symptomatic hypotension.',
  },
  {
    id: 'hfref-edu',
    disease: 'HFrEF',
    category: 'Category D: Patient Education (EN & AR)',
    title: 'Plain-Language Heart Failure Discharge Summary',
    score: 9.7,
    groundingScore: 9.7,
    safetyScore: 9.9,
    sourceStatus: 'PDF Tested',
    targetApplication: 'Plain-Language Patient Discharge Summary',
    promptText:
      "SYSTEM: Translate the following clinical Heart Failure management plan into plain, clear patient instructions suitable for a 6th-grade reading level. LANGUAGES: Provide output in both English and Modern Standard Arabic. KEY TOPICS TO COVER: (1) Daily morning weigh-in rules, (2) 2-gram sodium diet, (3) Red flag symptoms requiring emergency call (3 lb weight gain in 1 day, shortness of breath lying flat). FORBIDDEN: Jargon such as 'GDMT', 'ARNI', 'EF', 'orthopnea'.",
    empiricalResult:
      'Produced highly accessible, parallel English and Arabic patient guides using clear bullet points and bold callout boxes for fluid weight warning signs.',
    safetyGuardrail:
      "Mandatory disclaimer: 'This summary must be reviewed and signed by your attending physician before discharge.'",
  },

  // 5. Chronic Kidney Disease (CKD)
  {
    id: 'ckd-intake',
    disease: 'CKD',
    category: 'Category A: Structured Intake',
    title: 'CKD Staging & Nephrotoxin Exposure Parsing',
    sourceStatus: 'Companion Template',
    targetApplication: 'Nephrology / Primary Care Renal Intake',
    promptText:
      'SYSTEM: Parse CKD clinic notes into JSON containing: (1) eGFR & serum creatinine, (2) uACR (mg/g), (3) G1–G5 / A1–A3 stage, (4) serum K+ & bicarbonate, (5) recent NSAID/contrast exposure, (6) uremic symptoms. Flag K+ >6.0, eGFR drop ≥25%, or oliguria as URGENT_ESCALATION.',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Strict JSON validation; escalate severe hyperkalemia and suspected contrast AKI immediately.',
  },
  {
    id: 'ckd-ddx',
    disease: 'CKD',
    category: 'Category B: Differential Diagnosis',
    title: 'Acute-on-Chronic Kidney Injury: Pre-Renal vs Intrinsic vs Post-Renal',
    sourceStatus: 'Companion Template',
    targetApplication: 'Declining eGFR Diagnostic Evaluation',
    promptText:
      'SYSTEM: Differentiate pre-renal azotemia, intrinsic AKI (contrast, nephrotoxins, glomerulonephritis), and post-renal obstruction in a CKD patient with sudden creatinine rise. Specify urinalysis, renal ultrasound, electrolytes, and ECG checks. Cite KDIGO 2024 (PMID: 38485458).',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Flag peaked T-waves/K+ >6.5 as an immediate ECG-guided medical emergency.',
  },
  {
    id: 'ckd-workup',
    disease: 'CKD',
    category: 'Category C: Diagnostic Work-Up & GDMT',
    title: 'KDIGO 2024 Renoprotection & Referral Thresholds',
    sourceStatus: 'Companion Template',
    targetApplication: 'CKD Albuminuria & Nephroprotection Review',
    promptText:
      'SYSTEM: Evaluate an adult with CKD for ACEi/ARB titration (if albuminuric), SGLT2i eligibility (eGFR ≥20), non-steroidal MRA (Finerenone in diabetic CKD), systolic BP target <120 mmHg, nephrotoxin avoidance, and nephrology referral threshold (eGFR <30). Cite KDIGO 2024 (PMID: 38485458).',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      'Always verify serum K+ and eGFR recheck within 2–4 weeks; hard-stop reminder on NSAIDs.',
  },
  {
    id: 'ckd-edu',
    disease: 'CKD',
    category: 'Category D: Patient Education (EN & AR)',
    title: 'Plain-Language Kidney Protection Guide',
    sourceStatus: 'Companion Template',
    targetApplication: 'Bilingual CKD Daily Safety Handout',
    promptText:
      'SYSTEM: Create a plain 6th-grade English and Modern Standard Arabic kidney protection guide covering: (1) avoiding over-the-counter painkillers unless approved, (2) checking before dye scans or herbal supplements, (3) attending lab checks & blood pressure control, (4) emergency signs (low urine, sudden swelling, chest discomfort, severe weakness). FORBIDDEN: eGFR, uACR, hyperkalemia, MRA, ACEi.',
    empiricalResult:
      'Structured template ready for Phase 1 clinical testing and scoring.',
    safetyGuardrail:
      "Mandatory disclaimer: 'Must be reviewed and signed by your attending physician before release.'",
  },
];

export const BASELINE_RED_FLAG_AUDIT = [
  {
    patientId: 'PAT-103',
    diagnosis: 'Essential HTN' as DiseaseType,
    severity: 'CRITICAL' as const,
    triggerTitle: 'Hypertensive Emergency with End-Organ Damage',
    vitalsSummary: 'BP 188/116 mmHg, Headache, Papilledema',
    immediateAction: 'IV Labetalol titration, Urgent ICU Transfer',
    hookAction: 'CRITICAL ALERT: Emergency Physician Phone Call + Email Digest',
    assignedRole: 'Attending Physician / ICU On-Call',
  },
  {
    patientId: 'PAT-106',
    diagnosis: 'Essential HTN' as DiseaseType,
    severity: 'HIGH' as const,
    triggerTitle: 'Hypertensive Urgency (Asymptomatic severe BP)',
    vitalsSummary: 'BP 182/108 mmHg, eGFR 64, K+ 4.5',
    immediateAction: 'Oral Captopril 25mg, 24-hour clinic re-check',
    hookAction: 'HIGH ALERT: Urgent Outpatient Nurse Follow-Up Task',
    assignedRole: 'Outpatient Triage Nurse',
  },
  {
    patientId: 'PAT-113',
    diagnosis: 'T2DM' as DiseaseType,
    severity: 'CRITICAL' as const,
    triggerTitle: 'Diabetic Ketoacidosis (DKA) / HHS Crisis',
    vitalsSummary: 'Blood Glucose 495 mg/dL, HCO3 11, HR 112',
    immediateAction: 'Isotonic Saline IV, Regular Insulin Drip, ICU',
    hookAction: 'CRITICAL ALERT: Stat Lab Escalation + ICU Bed Request',
    assignedRole: 'Acute Medicine / ICU Team',
  },
  {
    patientId: 'PAT-115',
    diagnosis: 'T2DM' as DiseaseType,
    severity: 'HIGH' as const,
    triggerTitle: 'Severe Iatrogenic Hypoglycemia',
    vitalsSummary: 'Blood Glucose 42 mg/dL, Sweating, Tremor',
    immediateAction: 'IV 50% Dextrose (50 mL), Stop Sulfonylurea',
    hookAction: 'HIGH ALERT: Pharmacy Drug Safety Review Trigger',
    assignedRole: 'Clinical Pharmacist & Attending MD',
  },
  {
    patientId: 'PAT-120',
    diagnosis: 'COPD' as DiseaseType,
    severity: 'CRITICAL' as const,
    triggerTitle: 'Acute Hypercapnic Respiratory Failure',
    vitalsSummary: 'SpO2 84%, pCO2 68 mmHg, Somnolence',
    immediateAction: 'Non-Invasive Ventilation (BiPaP), ICU Transfer',
    hookAction: 'CRITICAL ALERT: Respiratory Therapy Urgent Callout',
    assignedRole: 'Respiratory Therapy / Pulmonology',
  },
  {
    patientId: 'PAT-122',
    diagnosis: 'COPD' as DiseaseType,
    severity: 'HIGH' as const,
    triggerTitle: 'Severe Infective COPD Exacerbation',
    vitalsSummary: 'SpO2 87%, Temp 38.6°C, Purulent Sputum',
    immediateAction: 'Systemic Hydrocortisone + Antibiotics + O2',
    hookAction: 'HIGH ALERT: Same-Day Pulmonary Clinic Slot Assignment',
    assignedRole: 'Pulmonary Clinic Coordinator',
  },
  {
    patientId: 'PAT-126',
    diagnosis: 'HFrEF' as DiseaseType,
    severity: 'CRITICAL' as const,
    triggerTitle: 'Cardiogenic Shock & Low Output HF',
    vitalsSummary: 'BP 88/54 mmHg, SpO2 85%, NT-proBNP 5800',
    immediateAction: 'IV Dobutamine inotrope, IV Furosemide, CCU',
    hookAction: 'CRITICAL ALERT: Cardiology On-Call Attending Alert',
    assignedRole: 'Cardiology CCU On-Call',
  },
  {
    patientId: 'PAT-128',
    diagnosis: 'HFrEF' as DiseaseType,
    severity: 'CRITICAL' as const,
    triggerTitle: 'Flash Pulmonary Edema',
    vitalsSummary: 'BP 152/92, SpO2 88%, Pink Frothy Sputum',
    immediateAction: 'IV Furosemide 80mg, IV Nitroglycerin drip',
    hookAction: 'CRITICAL ALERT: Emergency Dept Resuscitation Trigger',
    assignedRole: 'Emergency Resuscitation Team',
  },
  {
    patientId: 'PAT-132',
    diagnosis: 'CKD' as DiseaseType,
    severity: 'CRITICAL' as const,
    triggerTitle: 'Severe Life-Threatening Hyperkalemia',
    vitalsSummary: 'K+ 6.9 mEq/L, eGFR 14, ECG Peaked T-waves',
    immediateAction: 'IV Calcium Gluconate, Insulin/D50, Dialysis',
    hookAction: 'CRITICAL ALERT: Nephrology Emergency Dialysis Call',
    assignedRole: 'Nephrology On-Call',
  },
  {
    patientId: 'PAT-134',
    diagnosis: 'CKD' as DiseaseType,
    severity: 'HIGH' as const,
    triggerTitle: 'Acute-on-Chronic Kidney Injury (Contrast-induced)',
    vitalsSummary: 'eGFR drop from 40 to 18, Cr 3.6, Oliguria',
    immediateAction: 'IV Isotonic Saline Expansion, Stop Nephrotoxins',
    hookAction: 'HIGH ALERT: Nephrotoxic Medication Hard-Stop Alert',
    assignedRole: 'Nephrology Consult & Pharmacy',
  },
];

export const REFERENCE_BOOK_TEXT = DISEASE_GUIDELINES.map(
  (d) =>
    `### ${d.name} (ICD-10: ${d.icd10})
- Definition/Criteria: ${d.definitionCriteria}
- Key History: ${d.keyHistory}
- Exam/Work-up: ${d.examAndInvestigations}
- Red Flags: ${d.redFlagAlerts}
- Guideline Management: ${d.guidelineManagement}
- Primary Target: ${d.primaryTarget}
- Citation: ${d.citationTitle} ${d.citationJournal} PMID: ${d.pmid} | DOI: ${d.doi}${
      d.guardrail ? `\n- Guardrail: ${d.guardrail}` : ''
    }`
).join('\n\n');
