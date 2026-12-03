import React, { useState, useRef } from 'react';
import {
  X,
  FileText,
  Activity,
  Heart,
  Droplet,
  Camera,
  Upload,
  Plus,
  TrendingUp,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Pill,
  Sparkles,
  Download,
  AlertTriangle
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  CartesianGrid
} from 'recharts';
import {
  NcdVitalRecord,
  PrescriptionReportRecord
} from '../types';
import { analyzePrescriptionDocument } from '../services/geminiService';

interface NcdPrescriptionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  vitalsHistory: NcdVitalRecord[];
  onAddVitalRecord: (record: NcdVitalRecord) => void;
  savedPrescriptions: PrescriptionReportRecord[];
  onSavePrescription: (report: PrescriptionReportRecord) => void;
}

export const NcdPrescriptionDrawer: React.FC<NcdPrescriptionDrawerProps> = ({
  isOpen,
  onClose,
  vitalsHistory,
  onAddVitalRecord,
  savedPrescriptions,
  onSavePrescription
}) => {
  const [activeTab, setActiveTab] = useState<'vitals_trends' | 'prescription_ocr' | 'log_new_reading'>('vitals_trends');

  // New Vitals Form State
  const [systolicBp, setSystolicBp] = useState<number>(128);
  const [diastolicBp, setDiastolicBp] = useState<number>(82);
  const [fastingGlucose, setFastingGlucose] = useState<number>(114);
  const [postPrandialGlucose, setPostPrandialGlucose] = useState<number>(148);
  const [hba1c, setHba1c] = useState<number>(6.8);
  const [pulse, setPulse] = useState<number>(76);
  const [vitalNotes, setVitalNotes] = useState<string>('Morning reading before breakfast and Metformin dose');

  // Prescription Upload & OCR State
  const [isProcessingRx, setIsProcessingRx] = useState<boolean>(false);
  const [previewRxImage, setPreviewRxImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Compute BP classification
  const getBpClassification = (sys: number, dia: number): NcdVitalRecord['bpCategory'] => {
    if (sys >= 180 || dia >= 120) return 'CRISIS';
    if (sys >= 140 || dia >= 90) return 'STAGE_2_HTN';
    if (sys >= 130 || dia >= 80) return 'STAGE_1_HTN';
    if (sys >= 120 && dia < 80) return 'ELEVATED';
    return 'NORMAL';
  };

  // Compute Glucose classification
  const getGlucoseClassification = (fasting: number, hba1cVal?: number): NcdVitalRecord['glucoseCategory'] => {
    if (fasting >= 126 || (hba1cVal && hba1cVal >= 6.5)) return 'DIABETIC_HIGH';
    if (fasting >= 100 || (hba1cVal && hba1cVal >= 5.7)) return 'PRE_DIABETES';
    return 'NORMAL';
  };

  const handleVitalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const newRecord: NcdVitalRecord = {
      id: 'VIT-' + Math.floor(1000 + Math.random() * 9000),
      recordedAt: now.toISOString(),
      dateLabel: now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      systolicBp,
      diastolicBp,
      fastingGlucoseMgDl: fastingGlucose,
      postPrandialGlucoseMgDl: postPrandialGlucose,
      hba1cPercent: hba1c,
      pulseBpm: pulse,
      bpCategory: getBpClassification(systolicBp, diastolicBp),
      glucoseCategory: getGlucoseClassification(fastingGlucose, hba1c),
      notes: vitalNotes
    };

    onAddVitalRecord(newRecord);
    setActiveTab('vitals_trends');
  };

  const handleRxUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const fullDataUrl = event.target?.result as string;
        setPreviewRxImage(fullDataUrl);
        setIsProcessingRx(true);
        const report = await analyzePrescriptionDocument(fullDataUrl.split(',')[1], file.type || 'image/jpeg');
        onSavePrescription(report);
        setIsProcessingRx(false);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!isOpen) return null;

  // Chart dataset mapped
  const chartData = vitalsHistory.map((item) => ({
    name: item.dateLabel,
    Systolic: item.systolicBp,
    Diastolic: item.diastolicBp,
    Glucose: item.fastingGlucoseMgDl
  }));

  const latestVital = vitalsHistory[vitalsHistory.length - 1];

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col font-sans">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl">
              <Activity className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                NCD Vitals &amp; Prescription Reporting
              </h3>
              <p className="text-[11px] text-slate-400">
                Blood Pressure, Blood Sugar, Diabetes &amp; Chronic Medication Adherence
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close NCD drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('vitals_trends')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'vitals_trends'
                ? 'bg-rose-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Vitals Trends</span>
          </button>
          <button
            onClick={() => setActiveTab('prescription_ocr')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'prescription_ocr'
                ? 'bg-teal-600 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Rx Digitizer ({savedPrescriptions.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('log_new_reading')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'log_new_reading'
                ? 'bg-indigo-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Reading</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
        {activeTab === 'vitals_trends' && (
          <div className="space-y-4">
            {/* Quick Summary Cards (Blood Pressure & Blood Sugar) */}
            {latestVital && (
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-slate-400 text-[10px]">
                    <span className="flex items-center gap-1 font-semibold text-rose-300">
                      <Heart className="w-3.5 h-3.5 text-rose-400" /> Blood Pressure
                    </span>
                    <span>{latestVital.dateLabel}</span>
                  </div>
                  <div className="text-xl font-mono font-bold text-white">
                    {latestVital.systolicBp}/{latestVital.diastolicBp}{' '}
                    <span className="text-xs text-slate-400 font-sans font-normal">mmHg</span>
                  </div>
                  <span
                    className={`inline-block text-[9px] font-bold px-1.5 py-0.2 rounded ${
                      latestVital.bpCategory === 'NORMAL'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : latestVital.bpCategory === 'STAGE_1_HTN'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : 'bg-rose-950 text-rose-300 border border-rose-800'
                    }`}
                  >
                    {latestVital.bpCategory.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="flex items-center justify-between text-slate-400 text-[10px]">
                    <span className="flex items-center gap-1 font-semibold text-teal-300">
                      <Droplet className="w-3.5 h-3.5 text-teal-400" /> Fasting Blood Sugar
                    </span>
                    <span>{latestVital.hba1cPercent}% HbA1c</span>
                  </div>
                  <div className="text-xl font-mono font-bold text-white">
                    {latestVital.fastingGlucoseMgDl}{' '}
                    <span className="text-xs text-slate-400 font-sans font-normal">mg/dL</span>
                  </div>
                  <span
                    className={`inline-block text-[9px] font-bold px-1.5 py-0.2 rounded ${
                      latestVital.glucoseCategory === 'NORMAL'
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : latestVital.glucoseCategory === 'PRE_DIABETES'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : 'bg-rose-950 text-rose-300 border border-rose-800'
                    }`}
                  >
                    {latestVital.glucoseCategory.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>
            )}

            {/* Recharts Trend Line for Blood Pressure & Fasting Sugar */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-rose-400" />
                  Chronological Vitals Trend Tracker
                </span>
                <span className="text-[10px] text-slate-400 font-mono">Target: BP &lt;130/80</span>
              </div>

              <div className="h-48 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                    <YAxis stroke="#64748b" fontSize={10} domain={[60, 180]} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', fontSize: '11px' }}
                    />
                    <ReferenceLine y={130} stroke="#f43f5e" strokeDasharray="3 3" label={{ value: 'BP Target', fill: '#f43f5e', fontSize: 9 }} />
                    <Line type="monotone" dataKey="Systolic" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Diastolic" stroke="#38bdf8" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="Glucose" stroke="#2dd4bf" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="flex justify-center gap-4 text-[10px] text-slate-400 pt-1 font-mono">
                <span className="flex items-center gap-1 text-rose-400">● Systolic BP</span>
                <span className="flex items-center gap-1 text-sky-400">● Diastolic BP</span>
                <span className="flex items-center gap-1 text-teal-400">● Fasting Sugar (mg/dL)</span>
              </div>
            </div>

            {/* Recent Vitals Log List */}
            <div className="space-y-2">
              <span className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">
                Historical Readings Log
              </span>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {vitalsHistory.slice().reverse().map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-slate-900 border border-slate-800 rounded-lg p-2.5 flex items-center justify-between text-[11px]"
                  >
                    <div>
                      <div className="font-bold text-white flex items-center gap-1.5">
                        <span>{rec.systolicBp}/{rec.diastolicBp} mmHg</span>
                        <span className="text-slate-500">•</span>
                        <span className="text-teal-300">{rec.fastingGlucoseMgDl} mg/dL Sugar</span>
                        {rec.hba1cPercent && (
                          <span className="text-slate-400 font-mono text-[10px]">({rec.hba1cPercent}% A1c)</span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">{rec.notes || 'Routine check'}</div>
                    </div>
                    <div className="text-right text-[10px] text-slate-500 font-mono">
                      {rec.dateLabel}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Prescription OCR & NCD Report Tab */}
        {activeTab === 'prescription_ocr' && (
          <div className="space-y-4">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleRxUpload}
            />

            {/* Upload Button Box */}
            <div className="bg-slate-900 border border-dashed border-slate-800 hover:border-teal-500/50 rounded-xl p-4 text-center space-y-2 transition">
              <Camera className="w-8 h-8 text-teal-400 mx-auto" />
              <div>
                <div className="font-bold text-white text-xs">Scan Prescription Document</div>
                <div className="text-[11px] text-slate-400">
                  Digitizes doctor orders, diabetes/hypertension dosages, and adherence warnings
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessingRx}
                className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition inline-flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isProcessingRx ? 'Digitizing Rx with AI...' : 'Upload Prescription Image'}</span>
              </button>
            </div>

            {/* Stored Prescriptions */}
            <div className="space-y-3">
              <span className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">
                Active Chronic Disease Prescriptions
              </span>

              {savedPrescriptions.map((rx) => (
                <div key={rx.reportId} className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-white text-xs">{rx.facility}</div>
                      <div className="text-[11px] text-slate-400">Prescribed by {rx.prescribingDoctor}</div>
                    </div>
                    <span className="font-mono text-[10px] text-teal-300 bg-teal-950 border border-teal-800 px-2 py-0.5 rounded">
                      {rx.reportId}
                    </span>
                  </div>

                  {/* Diagnosed Conditions Tags */}
                  <div className="flex flex-wrap gap-1">
                    {rx.diagnosedNcd.map((cond, i) => (
                      <span key={i} className="bg-rose-950 text-rose-300 border border-rose-800 px-2 py-0.5 rounded text-[10px] font-bold">
                        {cond}
                      </span>
                    ))}
                  </div>

                  {/* Medications Matrix */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">
                      Scheduled Medications:
                    </span>
                    {rx.medications.map((med, idx) => (
                      <div key={idx} className="bg-slate-950 p-2 rounded-lg border border-slate-800/80 space-y-0.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-white flex items-center gap-1">
                            <Pill className="w-3 h-3 text-teal-400" /> {med.drugName} ({med.dosage})
                          </span>
                          <span className="text-teal-300 font-mono">{med.frequency}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">{med.timing} • Target: {med.conditionTarget}</div>
                        {med.cautionAlert && (
                          <div className="text-[10px] text-amber-300 flex items-center gap-1 font-medium">
                            <AlertCircle className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                            <span>{med.cautionAlert}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Lifestyle & Adherence */}
                  <div className="bg-slate-950/70 p-2 rounded-lg border border-slate-800 text-[11px] text-slate-300 space-y-1">
                    <div className="font-semibold text-teal-300">Adherence Directive:</div>
                    <p className="text-[10px] text-slate-400 leading-snug">{rx.adherenceInstructions}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Log New Reading Tab */}
        {activeTab === 'log_new_reading' && (
          <form onSubmit={handleVitalSubmit} className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-rose-400" />
                Blood Pressure (Sphygmomanometer / Digital Monitor)
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] font-mono block mb-1">SYSTOLIC (mmHg)</label>
                  <input
                    type="number"
                    min="70"
                    max="240"
                    value={systolicBp}
                    onChange={(e) => setSystolicBp(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-mono text-white text-xs focus:ring-1 focus:ring-rose-500"
                  />
                  <span className="text-[10px] text-slate-500">Normal: &lt; 120</span>
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] font-mono block mb-1">DIASTOLIC (mmHg)</label>
                  <input
                    type="number"
                    min="40"
                    max="140"
                    value={diastolicBp}
                    onChange={(e) => setDiastolicBp(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-mono text-white text-xs focus:ring-1 focus:ring-rose-500"
                  />
                  <span className="text-[10px] text-slate-500">Normal: &lt; 80</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Droplet className="w-4 h-4 text-teal-400" />
                Blood Glucose &amp; Diabetes Panel
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] font-mono block mb-1">FASTING GLUCOSE (mg/dL)</label>
                  <input
                    type="number"
                    min="50"
                    max="450"
                    value={fastingGlucose}
                    onChange={(e) => setFastingGlucose(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-mono text-white text-xs focus:ring-1 focus:ring-teal-500"
                  />
                  <span className="text-[10px] text-slate-500">Normal: 70 - 99 mg/dL</span>
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] font-mono block mb-1">POST-PRANDIAL (mg/dL)</label>
                  <input
                    type="number"
                    min="60"
                    max="500"
                    value={postPrandialGlucose}
                    onChange={(e) => setPostPrandialGlucose(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-mono text-white text-xs focus:ring-1 focus:ring-teal-500"
                  />
                  <span className="text-[10px] text-slate-500">Normal: &lt; 140 mg/dL</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-slate-400 text-[10px] font-mono block mb-1">HBA1C (%)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="4.0"
                    max="16.0"
                    value={hba1c}
                    onChange={(e) => setHba1c(parseFloat(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-mono text-white text-xs focus:ring-1 focus:ring-teal-500"
                  />
                  <span className="text-[10px] text-slate-500">Target for T2D: &lt; 7.0%</span>
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] font-mono block mb-1">PULSE RATE (BPM)</label>
                  <input
                    type="number"
                    min="45"
                    max="180"
                    value={pulse}
                    onChange={(e) => setPulse(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-mono text-white text-xs focus:ring-1 focus:ring-teal-500"
                  />
                  <span className="text-[10px] text-slate-500">Resting normal: 60 - 100</span>
                </div>
              </div>
            </div>

            <div>
              <label className="text-slate-300 font-semibold block mb-1">Reading Context / Notes</label>
              <input
                type="text"
                value={vitalNotes}
                onChange={(e) => setVitalNotes(e.target.value)}
                placeholder="E.g. Fasting before medication, slight headache, or evening post-walk"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 text-xs focus:ring-1 focus:ring-rose-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Record Vitals into NCD Profile</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
