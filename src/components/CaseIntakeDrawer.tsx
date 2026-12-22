import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { DISEASE_ORDER } from '../data/phase1Knowledge';
import type { DiseaseType, PatientCase, SexType } from '../types/clinic';
import { evaluateRedFlags, generateNextPatientId } from '../utils/analytics';

interface CaseIntakeDrawerProps {
  open: boolean;
  editingCase: PatientCase | null;
  allCases: PatientCase[];
  onClose: () => void;
  onSave: (patient: PatientCase, isEdit: boolean) => void;
}

export function CaseIntakeDrawer({
  open,
  editingCase,
  allCases,
  onClose,
  onSave,
}: CaseIntakeDrawerProps) {
  const [id, setId] = useState('');
  const [age, setAge] = useState('62');
  const [sex, setSex] = useState<SexType>('M');
  const [diagnosis, setDiagnosis] = useState<DiseaseType>('Essential HTN');
  const [encounterDate, setEncounterDate] = useState('2026-12-21');
  const [bpSystolic, setBpSystolic] = useState('138');
  const [bpDiastolic, setBpDiastolic] = useState('84');
  const [hr, setHr] = useState('76');
  const [spo2, setSpo2] = useState('97');
  const [tempC, setTempC] = useState('');
  const [symptom, setSymptom] = useState('');
  const [disposition, setDisposition] = useState('');

  // Disease-specific fields matching Phase 1 Intake Templates
  const [egfr, setEgfr] = useState('');
  const [potassium, setPotassium] = useState('');
  const [creatinine, setCreatinine] = useState('');
  const [uacr, setUacr] = useState('');
  const [hba1c, setHba1c] = useState('');
  const [glucose, setGlucose] = useState('');
  const [hco3, setHco3] = useState('');
  const [fev1Fvc, setFev1Fvc] = useState('');
  const [fev1Pred, setFev1Pred] = useState('');
  const [pco2, setPco2] = useState('');
  const [eosinophils, setEosinophils] = useState('');
  const [lvef, setLvef] = useState('');
  const [ntProBnp, setNtProBnp] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingCase) {
      setId(editingCase.id);
      setAge(String(editingCase.age));
      setSex(editingCase.sex);
      setDiagnosis(editingCase.diagnosis);
      setEncounterDate(editingCase.encounterDate);
      setBpSystolic(String(editingCase.bpSystolic));
      setBpDiastolic(String(editingCase.bpDiastolic));
      setHr(String(editingCase.hr));
      setSpo2(String(editingCase.spo2));
      setTempC(editingCase.tempC !== undefined ? String(editingCase.tempC) : '');
      setSymptom(editingCase.symptom);
      setDisposition(editingCase.disposition);
      setEgfr(editingCase.egfr !== undefined ? String(editingCase.egfr) : '');
      setPotassium(editingCase.potassium !== undefined ? String(editingCase.potassium) : '');
      setCreatinine(editingCase.creatinine !== undefined ? String(editingCase.creatinine) : '');
      setUacr(editingCase.uacr !== undefined ? String(editingCase.uacr) : '');
      setHba1c(editingCase.hba1c !== undefined ? String(editingCase.hba1c) : '');
      setGlucose(editingCase.glucose !== undefined ? String(editingCase.glucose) : '');
      setHco3(editingCase.hco3 !== undefined ? String(editingCase.hco3) : '');
      setFev1Fvc(editingCase.fev1Fvc !== undefined ? String(editingCase.fev1Fvc) : '');
      setFev1Pred(editingCase.fev1Pred !== undefined ? String(editingCase.fev1Pred) : '');
      setPco2(editingCase.pco2 !== undefined ? String(editingCase.pco2) : '');
      setEosinophils(editingCase.eosinophils !== undefined ? String(editingCase.eosinophils) : '');
      setLvef(editingCase.lvef !== undefined ? String(editingCase.lvef) : '');
      setNtProBnp(editingCase.ntProBnp !== undefined ? String(editingCase.ntProBnp) : '');
    } else {
      setId(generateNextPatientId(allCases));
      setAge('62');
      setSex('M');
      setDiagnosis('Essential HTN');
      setEncounterDate('2026-12-21');
      setBpSystolic('138');
      setBpDiastolic('84');
      setHr('76');
      setSpo2('97');
      setTempC('');
      setSymptom('Routine outpatient follow-up');
      setDisposition('Continue ACEi + lifestyle sodium restriction');
      setEgfr('74');
      setPotassium('4.3');
      setCreatinine('1.0');
      setUacr('');
      setHba1c('');
      setGlucose('');
      setHco3('');
      setFev1Fvc('');
      setFev1Pred('');
      setPco2('');
      setEosinophils('');
      setLvef('');
      setNtProBnp('');
    }
  }, [open, editingCase, allCases]);

  const optNum = (val: string): number | undefined => {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : undefined;
  };

  const liveEval = useMemo(
    () =>
      evaluateRedFlags({
        diagnosis,
        bpSystolic: Number(bpSystolic) || 0,
        bpDiastolic: Number(bpDiastolic) || 0,
        hr: Number(hr) || 0,
        spo2: Number(spo2) || 0,
        tempC: optNum(tempC),
        symptom,
        egfr: optNum(egfr),
        potassium: optNum(potassium),
        glucose: optNum(glucose),
        hco3: optNum(hco3),
        pco2: optNum(pco2),
        lvef: optNum(lvef),
        ntProBnp: optNum(ntProBnp),
      }),
    [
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
    ]
  );

  const applyPreset = (type: 'htn-crisis' | 't2dm-routine' | 'ckd-hyperkalemia') => {
    if (type === 'htn-crisis') {
      setDiagnosis('Essential HTN');
      setAge('56');
      setSex('F');
      setBpSystolic('194');
      setBpDiastolic('122');
      setHr('98');
      setSpo2('96');
      setEgfr('61');
      setPotassium('4.4');
      setCreatinine('1.2');
      setSymptom('Severe occipital headache, visual blurring, papilledema');
      setDisposition('EMERGENCY: IV Labetalol titration, ICU Transfer');
    } else if (type === 't2dm-routine') {
      setDiagnosis('T2DM');
      setAge('54');
      setSex('M');
      setBpSystolic('128');
      setBpDiastolic('78');
      setHr('72');
      setSpo2('98');
      setHba1c('7.6');
      setGlucose('158');
      setEgfr('82');
      setSymptom('Mild polyuria, seeking medication adjustment');
      setDisposition('Continue Metformin 1000mg BID + add SGLT2i (Empagliflozin 10mg)');
    } else {
      setDiagnosis('CKD');
      setAge('72');
      setSex('M');
      setBpSystolic('154');
      setBpDiastolic('90');
      setHr('86');
      setSpo2('94');
      setEgfr('16');
      setPotassium('6.8');
      setCreatinine('3.9');
      setSymptom('Weakness, nausea, peaked T waves on ECG');
      setDisposition('EMERGENCY: IV Calcium Gluconate, Insulin/D50, Nephrology Dialysis Consult');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = id.trim();
    const numAge = Number(age);
    const numSbp = Number(bpSystolic);
    const numDbp = Number(bpDiastolic);
    const numHr = Number(hr);
    const numSpo2 = Number(spo2);

    if (!cleanId) return setError('Synthetic Patient ID is required.');
    if (!editingCase && allCases.some((c) => c.id.toLowerCase() === cleanId.toLowerCase())) {
      return setError(`Patient ID "${cleanId}" already exists.`);
    }
    if (!Number.isFinite(numAge) || numAge < 18 || numAge > 110) {
      return setError('Age must be between 18 and 110.');
    }
    if (!Number.isFinite(numSbp) || numSbp < 50 || numSbp > 280) {
      return setError('Systolic BP must be between 50 and 280 mmHg.');
    }
    if (!Number.isFinite(numDbp) || numDbp < 30 || numDbp > 180) {
      return setError('Diastolic BP must be between 30 and 180 mmHg.');
    }
    if (!Number.isFinite(numSpo2) || numSpo2 < 50 || numSpo2 > 100) {
      return setError('SpO2 must be between 50% and 100%.');
    }

    const bioParts: string[] = [];
    if (diagnosis === 'Essential HTN') {
      if (egfr) bioParts.push(`eGFR ${egfr}`);
      if (potassium) bioParts.push(`K+ ${potassium}`);
      if (creatinine) bioParts.push(`Cr ${creatinine}`);
    } else if (diagnosis === 'T2DM') {
      if (hba1c) bioParts.push(`HbA1c ${hba1c}%`);
      if (egfr) bioParts.push(`eGFR ${egfr}`);
      if (glucose) bioParts.push(`Glu ${glucose}`);
      if (hco3) bioParts.push(`HCO3 ${hco3}`);
    } else if (diagnosis === 'COPD') {
      if (fev1Fvc) bioParts.push(`FEV1/FVC ${fev1Fvc}`);
      if (fev1Pred) bioParts.push(`FEV1 ${fev1Pred}% pred`);
      if (pco2) bioParts.push(`pCO2 ${pco2} mmHg`);
      if (eosinophils) bioParts.push(`Eosinophils ${eosinophils}`);
      if (tempC) bioParts.push(`Temp ${tempC}°C`);
    } else if (diagnosis === 'HFrEF') {
      if (lvef) bioParts.push(`LVEF ${lvef}%`);
      if (ntProBnp) bioParts.push(`NT-proBNP ${ntProBnp}`);
    } else if (diagnosis === 'CKD') {
      if (egfr) bioParts.push(`eGFR ${egfr}`);
      if (uacr) bioParts.push(`uACR ${uacr} mg/g`);
      if (potassium) bioParts.push(`K+ ${potassium} mEq/L`);
      if (creatinine) bioParts.push(`Cr ${creatinine}`);
    }

    const patient: PatientCase = {
      id: cleanId,
      age: numAge,
      sex,
      diagnosis,
      encounterDate,
      bpSystolic: numSbp,
      bpDiastolic: numDbp,
      hr: numHr,
      spo2: numSpo2,
      tempC: optNum(tempC),
      symptom: symptom.trim() || 'Routine outpatient check',
      vitalsRaw: `BP ${numSbp}/${numDbp}, HR ${numHr}, SpO2 ${numSpo2}%${
        tempC ? `, Temp ${tempC}°C` : ''
      }`,
      biomarkersRaw: bioParts.length > 0 ? bioParts.join(', ') : 'Labs pending',
      egfr: optNum(egfr),
      potassium: optNum(potassium),
      creatinine: optNum(creatinine),
      uacr: optNum(uacr),
      hba1c: optNum(hba1c),
      glucose: optNum(glucose),
      hco3: optNum(hco3),
      fev1Fvc: optNum(fev1Fvc),
      fev1Pred: optNum(fev1Pred),
      pco2: optNum(pco2),
      eosinophils: optNum(eosinophils),
      lvef: optNum(lvef),
      ntProBnp: optNum(ntProBnp),
      acuityStatus: liveEval.isRedFlag ? 'RED FLAG' : 'STABLE',
      acuityLabel: liveEval.label,
      disposition: disposition.trim() || 'Standard guideline follow-up',
      isBaseline: editingCase?.isBaseline ?? false,
      createdAt: editingCase?.createdAt ?? new Date().toISOString(),
    };

    onSave(patient, Boolean(editingCase));
    onClose();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={editingCase ? 'Edit Synthetic Case' : 'Add Synthetic Patient Case'}
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-line bg-surface shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-ink">
              {editingCase ? `Edit Case ${editingCase.id}` : 'Structured Doctor Intake — Add Synthetic Case'}
            </h2>
            <p className="mt-0.5 text-xs text-ink-subtle">
              Phase 1 intake template · Synthetic data only · No real patient names or IDs.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close intake drawer"
            className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5 text-xs">
            {/* Quick presets for live showcase testing */}
            {!editingCase && (
              <div className="space-y-1.5">
                <div className="font-medium text-ink-subtle">Quick Synthetic Showcase Presets</div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => applyPreset('htn-crisis')}
                    className="rounded-md border border-line bg-surface-muted px-2.5 py-1.5 font-medium text-danger hover:bg-danger-soft"
                  >
                    HTN Emergency (Red Flag)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('ckd-hyperkalemia')}
                    className="rounded-md border border-line bg-surface-muted px-2.5 py-1.5 font-medium text-danger hover:bg-danger-soft"
                  >
                    CKD K+ 6.8 (Red Flag)
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('t2dm-routine')}
                    className="rounded-md border border-line bg-surface-muted px-2.5 py-1.5 font-medium text-stable hover:bg-stable-soft"
                  >
                    Routine T2DM (Stable)
                  </button>
                </div>
              </div>
            )}

            {/* Live Red-Flag Preview */}
            <div
              className={`rounded-lg border p-3.5 ${
                liveEval.isRedFlag
                  ? 'border-danger/40 bg-danger-soft text-danger'
                  : 'border-stable/30 bg-stable-soft text-stable'
              }`}
            >
              <div className="flex items-start gap-2 font-semibold">
                {liveEval.isRedFlag && <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
                <div>
                  <div>
                    Live Triage Status: {liveEval.isRedFlag ? `${liveEval.severity} — ${liveEval.label}` : 'STABLE (Routine Outpatient)'}
                  </div>
                  {liveEval.isRedFlag ? (
                    <p className="mt-1 font-normal opacity-90">
                      Phase 3 automation trigger ready: {liveEval.hookAction}
                    </p>
                  ) : (
                    <p className="mt-1 font-normal opacity-90">
                      No emergency red-flag thresholds crossed.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-danger/40 bg-danger-soft px-3.5 py-2.5 font-medium text-danger">
                {error}
              </div>
            )}

            {/* Demographics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="space-y-1">
                <span className="font-medium text-ink-muted">Patient ID</span>
                <input
                  value={id}
                  disabled={Boolean(editingCase)}
                  onChange={(e) => setId(e.target.value)}
                  className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink disabled:bg-surface-muted focus:border-teal focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-ink-muted">Age (y)</span>
                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink tabular-nums focus:border-teal focus:outline-none"
                />
              </label>
              <label className="space-y-1">
                <span className="font-medium text-ink-muted">Sex</span>
                <select
                  value={sex}
                  onChange={(e) => setSex(e.target.value as SexType)}
                  className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 text-ink focus:border-teal focus:outline-none"
                >
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-medium text-ink-muted">Date</span>
                <input
                  type="date"
                  value={encounterDate}
                  onChange={(e) => setEncounterDate(e.target.value)}
                  className="w-full rounded-lg border border-line bg-surface px-2 py-2 font-mono text-ink focus:border-teal focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-medium text-ink-muted">Primary Diagnosis</span>
              <select
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value as DiseaseType)}
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 font-medium text-ink focus:border-teal focus:outline-none"
              >
                {DISEASE_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>

            {/* Common Vitals */}
            <div className="space-y-2 border-t border-line pt-4">
              <div className="font-semibold text-ink">Common Vitals</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <label className="space-y-1">
                  <span className="text-ink-muted">SBP</span>
                  <input
                    type="number"
                    value={bpSystolic}
                    onChange={(e) => setBpSystolic(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink tabular-nums focus:border-teal focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-ink-muted">DBP</span>
                  <input
                    type="number"
                    value={bpDiastolic}
                    onChange={(e) => setBpDiastolic(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink tabular-nums focus:border-teal focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-ink-muted">HR (bpm)</span>
                  <input
                    type="number"
                    value={hr}
                    onChange={(e) => setHr(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink tabular-nums focus:border-teal focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-ink-muted">SpO2 (%)</span>
                  <input
                    type="number"
                    value={spo2}
                    onChange={(e) => setSpo2(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink tabular-nums focus:border-teal focus:outline-none"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-ink-muted">Temp (°C)</span>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="37.0"
                    value={tempC}
                    onChange={(e) => setTempC(e.target.value)}
                    className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink tabular-nums focus:border-teal focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {/* Dynamic Disease-Specific Intake Fields */}
            <div className="space-y-2 border-t border-line pt-4">
              <div className="font-semibold text-ink">
                {diagnosis} Specific Biomarkers (Phase 1 Intake)
              </div>
              {diagnosis === 'Essential HTN' && (
                <div className="grid grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="text-ink-muted">eGFR</span>
                    <input type="number" value={egfr} onChange={(e) => setEgfr(e.target.value)} placeholder="72" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">Serum K+ (mEq/L)</span>
                    <input type="number" step="0.1" value={potassium} onChange={(e) => setPotassium(e.target.value)} placeholder="4.3" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">Creatinine (mg/dL)</span>
                    <input type="number" step="0.1" value={creatinine} onChange={(e) => setCreatinine(e.target.value)} placeholder="1.0" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                </div>
              )}

              {diagnosis === 'T2DM' && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="space-y-1">
                    <span className="text-ink-muted">HbA1c (%)</span>
                    <input type="number" step="0.1" value={hba1c} onChange={(e) => setHba1c(e.target.value)} placeholder="7.5" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">Glucose (mg/dL)</span>
                    <input type="number" value={glucose} onChange={(e) => setGlucose(e.target.value)} placeholder="160" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">eGFR</span>
                    <input type="number" value={egfr} onChange={(e) => setEgfr(e.target.value)} placeholder="75" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">HCO3 (mEq/L)</span>
                    <input type="number" value={hco3} onChange={(e) => setHco3(e.target.value)} placeholder="24" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                </div>
              )}

              {diagnosis === 'COPD' && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="space-y-1">
                    <span className="text-ink-muted">FEV1/FVC</span>
                    <input type="number" step="0.01" value={fev1Fvc} onChange={(e) => setFev1Fvc(e.target.value)} placeholder="0.56" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">FEV1 (% pred)</span>
                    <input type="number" value={fev1Pred} onChange={(e) => setFev1Pred(e.target.value)} placeholder="60" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">pCO2 (mmHg)</span>
                    <input type="number" value={pco2} onChange={(e) => setPco2(e.target.value)} placeholder="42" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">Eosinophils</span>
                    <input type="number" value={eosinophils} onChange={(e) => setEosinophils(e.target.value)} placeholder="200" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                </div>
              )}

              {diagnosis === 'HFrEF' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-ink-muted">LVEF (%)</span>
                    <input type="number" value={lvef} onChange={(e) => setLvef(e.target.value)} placeholder="32" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">NT-proBNP (pg/mL)</span>
                    <input type="number" value={ntProBnp} onChange={(e) => setNtProBnp(e.target.value)} placeholder="1200" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                </div>
              )}

              {diagnosis === 'CKD' && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <label className="space-y-1">
                    <span className="text-ink-muted">eGFR</span>
                    <input type="number" value={egfr} onChange={(e) => setEgfr(e.target.value)} placeholder="44" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">Serum K+</span>
                    <input type="number" step="0.1" value={potassium} onChange={(e) => setPotassium(e.target.value)} placeholder="4.6" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">Creatinine</span>
                    <input type="number" step="0.1" value={creatinine} onChange={(e) => setCreatinine(e.target.value)} placeholder="1.8" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-ink-muted">uACR (mg/g)</span>
                    <input type="number" value={uacr} onChange={(e) => setUacr(e.target.value)} placeholder="120" className="w-full rounded-lg border border-line bg-surface px-2.5 py-2 font-mono text-ink focus:border-teal focus:outline-none" />
                  </label>
                </div>
              )}
            </div>

            <label className="block space-y-1">
              <span className="font-medium text-ink-muted">Symptom Presentation</span>
              <textarea
                rows={2}
                value={symptom}
                onChange={(e) => setSymptom(e.target.value)}
                placeholder="Describe presenting symptoms and pertinent red-flag exam findings..."
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-teal focus:outline-none"
              />
            </label>

            <label className="block space-y-1">
              <span className="font-medium text-ink-muted">Clinical Disposition & GDMT Action</span>
              <textarea
                rows={2}
                value={disposition}
                onChange={(e) => setDisposition(e.target.value)}
                placeholder="Document planned pharmacotherapy titration, referral, or emergency stabilization..."
                className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink focus:border-teal focus:outline-none"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-line px-4 py-2 text-xs font-medium text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-navy px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 dark:bg-teal dark:text-slate-950"
            >
              {editingCase ? 'Save Changes' : 'Add Case & Update Dashboard'}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
