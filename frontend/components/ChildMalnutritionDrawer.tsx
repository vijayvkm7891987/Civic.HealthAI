import React, { useState } from 'react';
import {
  X,
  Scale,
  Baby,
  AlertTriangle,
  CheckCircle2,
  Heart,
  Plus,
  History,
  Download,
  Flame,
  RefreshCw,
  Phone,
  Home,
  ShieldCheck,
  Search,
  Sparkles,
  ArrowRight,
  Package
} from 'lucide-react';
import {
  ChildGrowthRecord,
  WardGisData,
  MuacCategory,
  WfaZScoreGrade
} from '../types';

interface ChildMalnutritionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wards: WardGisData[];
  records: ChildGrowthRecord[];
  onSaveRecord: (record: ChildGrowthRecord) => void;
  isOnline: boolean;
}

export const ChildMalnutritionDrawer: React.FC<ChildMalnutritionDrawerProps> = ({
  isOpen,
  onClose,
  wards,
  records,
  onSaveRecord,
  isOnline
}) => {
  const [activeTab, setActiveTab] = useState<'screening' | 'registry' | 'nrc_referrals'>('screening');

  // Form State
  const [childName, setChildName] = useState<string>('Pooja Vasava');
  const [guardianName, setGuardianName] = useState<string>('Kailashben Vasava');
  const [gender, setGender] = useState<'Male' | 'Female'>('Female');
  const [dateOfBirth, setDateOfBirth] = useState<string>('2025-11-10');
  const [ageMonths, setAgeMonths] = useState<number>(13);
  const [wardId, setWardId] = useState<string>('WARD-14');
  const [address, setAddress] = useState<string>('Slum Tenement 18, Subhanpura West, Ward 14');
  const [contactPhone, setContactPhone] = useState<string>('+91-98795-44210');

  // Anthropometric Measurements
  const [weightKg, setWeightKg] = useState<number>(6.4);
  const [heightCm, setHeightCm] = useState<number>(72.5);
  const [muacMm, setMuacMm] = useState<number>(112); // < 115 mm is SAM
  const [pittingEdema, setPittingEdema] = useState<boolean>(false);
  const [appetiteTestPassed, setAppetiteTestPassed] = useState<boolean>(true);
  const [rutfPacks, setRutfPacks] = useState<number>(8);

  // Dynamic MUAC Classification:
  // Red (< 115 mm) = SAM (Severe Acute Malnutrition)
  // Yellow (115 - 124 mm) = MAM (Moderate Acute Malnutrition)
  // Green (>= 125 mm) = Normal
  const getMuacCategory = (mm: number): MuacCategory => {
    if (mm < 115) return 'SAM_RED';
    if (mm <= 124) return 'MAM_YELLOW';
    return 'NORMAL_GREEN';
  };

  // Simplified WHO Weight-for-Age Z-Score estimation
  const calculateWfaZScore = (wt: number, ageMo: number, sex: string): { zScore: number; grade: WfaZScoreGrade } => {
    // Median reference roughly ~9.0kg for 12m, SD ~1.0kg
    const expectedMedian = sex === 'Male' ? 3.3 + (ageMo * 0.5) : 3.2 + (ageMo * 0.46);
    const sd = 0.9 + (ageMo * 0.04);
    const z = Number(((wt - expectedMedian) / sd).toFixed(1));

    let grade: WfaZScoreGrade = 'NORMAL';
    if (z < -3.0) grade = 'SEVERE_UNDERWEIGHT';
    else if (z < -2.0) grade = 'MODERATE_UNDERWEIGHT';
    else if (z > 2.0) grade = 'OVERWEIGHT';

    return { zScore: z, grade };
  };

  const currentMuacCategory = getMuacCategory(muacMm);
  const { zScore: currentZScore, grade: currentWfaGrade } = calculateWfaZScore(weightKg, ageMonths, gender);
  const isSamDetected = currentMuacCategory === 'SAM_RED' || pittingEdema || currentZScore < -3.0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetWard = wards.find((w) => w.wardId === wardId) || wards[0];
    const growthId = 'GROW-' + Math.floor(10000 + Math.random() * 90000);

    const newRecord: ChildGrowthRecord = {
      growthId,
      childName,
      guardianName,
      gender,
      dateOfBirth,
      ageInMonths: ageMonths,
      wardId,
      wardName: targetWard.name,
      address,
      contactPhone,
      weightKg: Number(weightKg.toFixed(2)),
      heightCm: Number(heightCm.toFixed(1)),
      muacMm: Number(muacMm),
      muacCategory: currentMuacCategory,
      wfaZScore: currentZScore,
      wfaGrade: currentWfaGrade,
      hasBilateralPittingEdema: pittingEdema,
      appetiteTestPassed,
      isSamFlagged: isSamDetected,
      referralStatus: isSamDetected ? 'REFERRED_TO_NRC' : currentMuacCategory === 'MAM_YELLOW' ? 'HOME_NUTRITION_THERAPY' : 'COMMUNITY_FOLLOW_UP',
      rutfAdministeredPacks: rutfPacks,
      ashaWorkerId: 'ASHA-W14-08 (Patel B.)',
      recordedAt: new Date().toISOString(),
      latitude: 22.3128,
      longitude: 73.1714,
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_OFFLINE_SYNC'
    };

    onSaveRecord(newRecord);
    setActiveTab('registry');
  };

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(records, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `child_growth_malnutrition_log_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  const samCount = records.filter((r) => r.isSamFlagged).length;
  const mamCount = records.filter((r) => r.muacCategory === 'MAM_YELLOW' && !r.isSamFlagged).length;

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col font-sans">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-xl">
              <Scale className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                Child Malnutrition &amp; Growth Monitoring
              </h3>
              <p className="text-[11px] text-slate-400">
                MUAC Tape Grading • WHO Z-Scores • Emergency NRC Referrals &amp; RUTF Dispensation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close Child Malnutrition Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Statistical Summary Pills */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Total Monitored</span>
            <span className="font-bold text-white font-mono text-sm">{records.length}</span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">SAM Children (&lt;115mm)</span>
            <span className={`font-bold font-mono text-sm ${samCount > 0 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}>
              {samCount} RED
            </span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">MAM Children (115-124mm)</span>
            <span className="font-bold text-amber-300 font-mono text-sm">{mamCount} YELLOW</span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('screening')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'screening'
                ? 'bg-amber-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Baby className="w-3.5 h-3.5" />
            <span>Growth Assessment</span>
          </button>
          <button
            onClick={() => setActiveTab('registry')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'registry'
                ? 'bg-purple-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Child Registry ({records.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('nrc_referrals')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'nrc_referrals'
                ? 'bg-rose-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>NRC Referrals ({samCount})</span>
          </button>
        </div>
      </div>

      {/* Main Drawer Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
        {/* Tab 1: Growth Assessment Form */}
        {activeTab === 'screening' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Live MUAC Indicator Banner */}
            <div
              className={`p-3.5 rounded-xl border transition flex items-center justify-between gap-3 ${
                isSamDetected
                  ? 'bg-rose-950/80 border-rose-600 text-rose-200'
                  : currentMuacCategory === 'MAM_YELLOW'
                  ? 'bg-amber-950/70 border-amber-600 text-amber-200'
                  : 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm tracking-tight">
                    MUAC: {muacMm} mm
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono uppercase ${
                      isSamDetected
                        ? 'bg-rose-600 text-white animate-pulse'
                        : currentMuacCategory === 'MAM_YELLOW'
                        ? 'bg-amber-600 text-white'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isSamDetected ? '🔴 SAM (EMERGENCY NRC)' : currentMuacCategory === 'MAM_YELLOW' ? '🟡 MAM (RUTF PASTE)' : '🟢 NORMAL'}
                  </span>
                </div>
                <p className="text-[11px] opacity-90 mt-0.5">
                  {isSamDetected
                    ? 'Severe Acute Malnutrition detected. Auto-flags child on Ward GIS Map & dispatches NRC admission voucher.'
                    : currentMuacCategory === 'MAM_YELLOW'
                    ? 'Moderate Acute Malnutrition. Distribute supplementary RUTF sachets and schedule 14-day re-assessment.'
                    : 'Child growth indicators within normal age standards.'}
                </p>
              </div>

              <div className="text-right shrink-0">
                <span className="font-mono text-xs font-bold block text-white">
                  Z-Score: {currentZScore} SD
                </span>
                <span className="text-[10px] text-slate-300">
                  {currentWfaGrade.replace(/_/g, ' ')}
                </span>
              </div>
            </div>

            {/* Child Demographics */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                <Baby className="w-4 h-4 text-amber-400" />
                Child &amp; Mother Details
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Child Full Name</label>
                  <input
                    type="text"
                    required
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Mother / Guardian Name</label>
                  <input
                    type="text"
                    required
                    value={guardianName}
                    onChange={(e) => setGuardianName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs focus:ring-1 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Age (Months)</label>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={ageMonths}
                    onChange={(e) => setAgeMonths(parseInt(e.target.value) || 12)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Ward</label>
                  <select
                    value={wardId}
                    onChange={(e) => setWardId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                  >
                    {wards.map((w) => (
                      <option key={w.wardId} value={w.wardId}>{w.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Slum / Household Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs focus:ring-1 focus:ring-amber-500"
                />
              </div>
            </div>

            {/* Anthropometric Measurements & MUAC Tape */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                <Scale className="w-4 h-4 text-teal-400" />
                Anthropometric Field Measurements
              </span>

              {/* MUAC Tape Slider */}
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-white block">
                      Mid-Upper Arm Circumference (MUAC)
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Standard Shakir strip: &lt;115mm (Red SAM), 115-124mm (Yellow MAM), &ge;125mm (Green)
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-sm text-amber-300">
                    {muacMm} mm
                  </span>
                </div>

                <input
                  type="range"
                  min="85"
                  max="160"
                  value={muacMm}
                  onChange={(e) => setMuacMm(parseInt(e.target.value) || 115)}
                  className="w-full accent-amber-500 bg-slate-800 h-2.5 rounded cursor-pointer"
                />

                <div className="flex justify-between text-[9px] font-mono">
                  <span className="text-rose-400 font-bold">&lt; 115 mm (SAM RED)</span>
                  <span className="text-amber-400 font-bold">115-124 mm (MAM YELLOW)</span>
                  <span className="text-emerald-400 font-bold">&ge; 125 mm (NORMAL GREEN)</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Weight (Salter Scale / kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="2"
                    max="25"
                    value={weightKg}
                    onChange={(e) => setWeightKg(parseFloat(e.target.value) || 5)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Height / Length (Infantometer / cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="40"
                    max="120"
                    value={heightCm}
                    onChange={(e) => setHeightCm(parseFloat(e.target.value) || 60)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>

              {/* Pitting Edema & Appetite Test */}
              <div className="space-y-2 pt-1 border-t border-slate-800">
                <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <div>
                    <span className="font-semibold text-white block">Bilateral Pitting Edema (Feet / Ankles)</span>
                    <span className="text-[10px] text-slate-400">Thumb impression remains for &gt;3 secs (Automatic SAM Indicator)</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pittingEdema}
                      onChange={(e) => setPittingEdema(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <div>
                    <span className="font-semibold text-white block">RUTF Appetite Test Passed</span>
                    <span className="text-[10px] text-slate-400">Child eagerly consumes 30g therapeutic paste packet</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appetiteTestPassed}
                      onChange={(e) => setAppetiteTestPassed(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>
              </div>
            </div>

            {/* Save & Emergency NRC Dispatch Button */}
            <button
              type="submit"
              className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg ${
                isSamDetected
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/40'
                  : 'bg-amber-600 hover:bg-amber-500 text-white shadow-amber-950/40'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isSamDetected
                  ? 'Auto-Flag SAM on Ward GIS & Generate NRC Referral'
                  : 'Save Normal / MAM Nutrition Growth Record'}
              </span>
            </button>
          </form>
        )}

        {/* Tab 2: Child Registry */}
        {activeTab === 'registry' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold uppercase tracking-wider text-[11px]">
                Monitored Under-5 Children ({records.length})
              </span>
              <button
                onClick={handleExportJson}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] px-2.5 py-1 rounded border border-slate-700 flex items-center gap-1 transition"
              >
                <Download className="w-3 h-3" />
                <span>Export JSON</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {records.length === 0 ? (
                <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No child growth records registered yet. Fill out the screening form.
                </div>
              ) : (
                records.map((rec) => (
                  <div
                    key={rec.growthId}
                    className={`rounded-xl border p-3.5 space-y-2 transition ${
                      rec.isSamFlagged
                        ? 'bg-rose-950/50 border-rose-600 shadow-sm'
                        : rec.muacCategory === 'MAM_YELLOW'
                        ? 'bg-amber-950/40 border-amber-600'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs">{rec.childName}</span>
                          <span className="text-[10px] text-slate-400">
                            ({rec.ageInMonths}m, {rec.gender})
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                              rec.isSamFlagged
                                ? 'bg-rose-600 text-white'
                                : rec.muacCategory === 'MAM_YELLOW'
                                ? 'bg-amber-600 text-white'
                                : 'bg-emerald-600 text-white'
                            }`}
                          >
                            MUAC: {rec.muacMm} mm
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Mother: {rec.guardianName} • Ward: {rec.wardName}
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-mono text-xs font-bold text-white block">
                          {rec.weightKg} kg / {rec.heightCm} cm
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          Z: {rec.wfaZScore} SD
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-950 p-2 rounded-lg border border-slate-800/80 text-[11px] flex items-center justify-between text-slate-300">
                      <span className="truncate">{rec.address}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          rec.referralStatus === 'REFERRED_TO_NRC'
                            ? 'bg-rose-950 text-rose-300 border border-rose-700'
                            : 'bg-amber-950 text-amber-300 border border-amber-800'
                        }`}
                      >
                        {rec.referralStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Emergency Nutrition Rehabilitation Center (NRC) Referrals */}
        {activeTab === 'nrc_referrals' && (
          <div className="space-y-3">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white flex items-center gap-2 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  Nutrition Rehabilitation Center (NRC) Referral Directory
                </span>
                <span className="text-[10px] font-mono text-rose-300 bg-rose-950 border border-rose-800 px-2 py-0.5 rounded font-bold">
                  24x7 Inpatient Stabilization
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Children diagnosed with Severe Acute Malnutrition (MUAC &lt; 115mm, severe wasting, or edema) qualify for immediate, free 14-day therapeutic feeding at the district NRC (SSG Hospital Pediatric Block).
              </p>
            </div>

            <div className="space-y-2">
              {records.filter((r) => r.isSamFlagged).map((sam) => (
                <div key={sam.growthId} className="bg-slate-900 border border-rose-600/80 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-white text-xs">{sam.childName} (Age: {sam.ageInMonths} months)</div>
                      <div className="text-[10px] text-rose-300">
                        Critical Wasting: MUAC {sam.muacMm} mm | Z-Score: {sam.wfaZScore} SD
                      </div>
                      <div className="text-[10px] text-slate-400">Mother: {sam.guardianName} ({sam.contactPhone})</div>
                    </div>
                    <span className="bg-rose-600 text-white font-mono text-[9px] font-bold px-2 py-0.5 rounded">
                      NRC ADMISSION DUE
                    </span>
                  </div>

                  <div className="bg-slate-950 p-2 rounded text-[11px] text-slate-300 flex items-center justify-between">
                    <span>Stabilization Hub: <strong>SSG Hospital District NRC Bay 3</strong></span>
                    <a
                      href={`tel:${sam.contactPhone}`}
                      className="text-[10px] bg-slate-800 hover:bg-slate-700 text-white px-2 py-1 rounded border border-slate-700"
                    >
                      📞 Call Mother
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
