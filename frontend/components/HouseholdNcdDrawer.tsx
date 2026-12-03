import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ClipboardCheck,
  User,
  Heart,
  Droplet,
  MapPin,
  Save,
  AlertTriangle,
  CheckCircle2,
  Activity,
  History,
  Download,
  Flame,
  RefreshCw,
  Phone,
  Home,
  ShieldCheck,
  Mic,
  MicOff,
  Volume2,
  Pill,
  Sparkles
} from 'lucide-react';
import {
  HouseholdNcdScreeningRecord,
  WardGisData,
  CbacAssessmentScores,
  CbacWarningSigns
} from '../types';

interface HouseholdNcdDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wards: WardGisData[];
  screenings: HouseholdNcdScreeningRecord[];
  onSaveScreening: (record: HouseholdNcdScreeningRecord) => void;
  isOnline: boolean;
}

export const HouseholdNcdDrawer: React.FC<HouseholdNcdDrawerProps> = ({
  isOpen,
  onClose,
  wards,
  screenings,
  onSaveScreening,
  isOnline
}) => {
  const [activeTab, setActiveTab] = useState<'new_screening' | 'registry'>('new_screening');

  // Form State
  const [wardId, setWardId] = useState<string>('WARD-14');
  const [householdNo, setHouseholdNo] = useState<string>('HH-14/204');
  const [householdHead, setHouseholdHead] = useState<string>('Rameshwar Patel');
  const [memberName, setMemberName] = useState<string>('Bhartiben Patel');
  const [memberAge, setMemberAge] = useState<number>(54);
  const [memberGender, setMemberGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [address, setAddress] = useState<string>('Tenement 12, Behind Subhanpura Tank, Ward 14');
  const [contactNo, setContactNo] = useState<string>('+91-98795-XXXXX');
  const [latitude, setLatitude] = useState<number>(22.3135);
  const [longitude, setLongitude] = useState<number>(73.1712);
  const [isGpsLocating, setIsGpsLocating] = useState<boolean>(false);

  // CBAC Form Inputs
  const [smokeTobacco, setSmokeTobacco] = useState<boolean>(false);
  const [drinksAlcohol, setDrinksAlcohol] = useState<boolean>(false);
  const [waistMeasurementCm, setWaistMeasurementCm] = useState<number>(86);
  const [physicalActivityUnder150, setPhysicalActivityUnder150] = useState<boolean>(true);
  const [familyNcdHistory, setFamilyNcdHistory] = useState<boolean>(true);

  // Vitals & Glucometer Inputs
  const [capillaryGlucose, setCapillaryGlucose] = useState<number>(168);
  const [systolicBp, setSystolicBp] = useState<number>(146);
  const [diastolicBp, setDiastolicBp] = useState<number>(92);

  // Warning Signs
  const [warningSigns, setWarningSigns] = useState<CbacWarningSigns>({
    recurrentShortnessOfBreath: true,
    coughingBloodOrLongCough: false,
    persistentMouthUlcer: false,
    palpableLumpOrBleeding: false,
    historyOfStrokeOrTia: false
  });

  // Continuous Hands-Free Voice Dictation State
  const [isDictating, setIsDictating] = useState<boolean>(false);
  const [dictationTranscript, setDictationTranscript] = useState<string>('');
  const [voiceParsedNotice, setVoiceParsedNotice] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // Parse spoken vitals and numbers into form fields
  const parseVitalsFromSpeech = (spoken: string) => {
    const text = spoken.toLowerCase();
    let noticed: string[] = [];

    // Blood Pressure pattern: e.g. "BP 140 by 90", "BP 130 80", "blood pressure 150 95"
    const bpMatch = text.match(/(?:bp|pressure|blood pressure|raktdab)\s*(?:is|equals)?\s*(\d{2,3})\s*(?:by|over|\/|\s)\s*(\d{2,3})/i);
    if (bpMatch) {
      const s = parseInt(bpMatch[1]);
      const d = parseInt(bpMatch[2]);
      if (s > 60 && s < 260) setSystolicBp(s);
      if (d > 30 && d < 160) setDiastolicBp(d);
      noticed.push(`BP ${s}/${d} mmHg`);
    }

    // Capillary Sugar / Glucose: e.g. "sugar 175", "glucose 160", "shukra 180"
    const sugarMatch = text.match(/(?:sugar|glucose|blood sugar|shukra|sakkar)\s*(?:is|equals)?\s*(\d{2,3})/i);
    if (sugarMatch) {
      const g = parseInt(sugarMatch[1]);
      if (g > 40 && g < 600) {
        setCapillaryGlucose(g);
        noticed.push(`Capillary Sugar ${g} mg/dL`);
      }
    }

    // Age pattern: e.g. "age 58", "umar 45"
    const ageMatch = text.match(/(?:age|umar|varsh)\s*(?:is|equals)?\s*(\d{2})/i);
    if (ageMatch) {
      const a = parseInt(ageMatch[1]);
      if (a >= 30 && a <= 110) {
        setMemberAge(a);
        noticed.push(`Age ${a}y`);
      }
    }

    // Waist pattern: e.g. "waist 92", "kamar 88"
    const waistMatch = text.match(/(?:waist|kamar|circumference)\s*(?:is|equals)?\s*(\d{2,3})/i);
    if (waistMatch) {
      const w = parseInt(waistMatch[1]);
      if (w >= 50 && w <= 140) {
        setWaistMeasurementCm(w);
        noticed.push(`Waist ${w}cm`);
      }
    }

    // Tobacco keywords
    if (text.includes('tobacco yes') || text.includes('smoker') || text.includes('gutkha') || text.includes('beedi')) {
      setSmokeTobacco(true);
      noticed.push('Tobacco: Yes');
    }

    // Alcohol keywords
    if (text.includes('alcohol yes') || text.includes('drinks alcohol')) {
      setDrinksAlcohol(true);
      noticed.push('Alcohol: Yes');
    }

    // Gender
    if (text.includes('female') || text.includes('mahila') || text.includes('aurat')) {
      setMemberGender('Female');
    } else if (text.includes('male') || text.includes('purush') || text.includes('aadmi')) {
      setMemberGender('Male');
    }

    if (noticed.length > 0) {
      setVoiceParsedNotice(`Dictated & Auto-filled: ${noticed.join(' • ')}`);
    }
  };

  const toggleVoiceDictation = () => {
    if (isDictating) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsDictating(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Speech recognition is not supported in this browser. Please use Chrome/Edge.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-IN';

      rec.onstart = () => {
        setIsDictating(true);
        setVoiceParsedNotice('Dictate hands-free: e.g. "BP 150 by 95, sugar 174, age 56, waist 88"...');
      };

      rec.onresult = (event: any) => {
        let interim = '';
        let final = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const trans = event.results[i][0].transcript;
          if (event.results[i].isFinal) final += trans + ' ';
          else interim += trans;
        }
        const full = (final + interim).trim();
        setDictationTranscript(full);
        parseVitalsFromSpeech(full);
      };

      rec.onerror = () => setIsDictating(false);
      rec.onend = () => {
        if (isDictating) {
          try { rec.start(); } catch (_) {}
        }
      };

      rec.start();
      recognitionRef.current = rec;
    } catch (err) {
      console.warn('Voice dictation error:', err);
      setIsDictating(false);
    }
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (_) {}
      }
    };
  }, []);

  // Dynamic CBAC Score Calculation (NPCDCS India Standard)
  const calculateCbacScores = (): CbacAssessmentScores => {
    let ageScore = 0;
    if (memberAge >= 50) ageScore = 2;
    else if (memberAge >= 40) ageScore = 1;

    const smokeTobaccoScore = smokeTobacco ? 2 : 0;
    const alcoholScore = drinksAlcohol ? 1 : 0;

    let waistCircumferenceScore = 0;
    if (memberGender === 'Male' && waistMeasurementCm > 90) waistCircumferenceScore = 2;
    else if (memberGender === 'Female' && waistMeasurementCm > 80) waistCircumferenceScore = 2;
    else if (memberGender === 'Other' && waistMeasurementCm > 85) waistCircumferenceScore = 2;

    const physicalActivityScore = physicalActivityUnder150 ? 1 : 0;
    const familyHistoryScore = familyNcdHistory ? 2 : 0;

    const totalCbacScore =
      ageScore +
      smokeTobaccoScore +
      alcoholScore +
      waistCircumferenceScore +
      physicalActivityScore +
      familyHistoryScore;

    return {
      ageScore,
      smokeTobaccoScore,
      alcoholScore,
      waistCircumferenceScore,
      physicalActivityScore,
      familyHistoryScore,
      totalCbacScore
    };
  };

  const cbacScores = calculateCbacScores();
  const isHighCbac = cbacScores.totalCbacScore >= 4;
  const isHighGlucose = capillaryGlucose >= 140;
  const isHighBp = systolicBp >= 140 || diastolicBp >= 90;
  const hasWarningSign = Object.values(warningSigns).some(Boolean);
  const isOverallHighRisk = isHighCbac || isHighGlucose || isHighBp || hasWarningSign;

  // Latch Device GPS
  const handleLatchGps = () => {
    if (!('geolocation' in navigator)) return;
    setIsGpsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(5)));
        setLongitude(Number(pos.coords.longitude.toFixed(5)));
        setIsGpsLocating(false);
      },
      () => {
        const w = wards.find((item) => item.wardId === wardId);
        if (w) {
          setLatitude(22.31 + (w.center.y / 10000));
          setLongitude(73.17 + (w.center.x / 10000));
        }
        setIsGpsLocating(false);
      },
      { timeout: 6000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetWard = wards.find((w) => w.wardId === wardId) || wards[0];
    const newRecord: HouseholdNcdScreeningRecord = {
      screeningId: 'CBAC-' + Math.floor(10000 + Math.random() * 90000),
      ashaWorkerId: 'ASHA-W14-08',
      wardId,
      wardName: targetWard.name,
      householdHeadName: householdHead,
      householdNo,
      memberFullName: memberName,
      memberAge,
      memberGender,
      abhaIdMasked: 'XXXX-XXXX-9841',
      contactNumberMasked: contactNo,
      address,
      latitude,
      longitude,
      recordedAt: new Date().toISOString(),
      scores: cbacScores,
      warningSigns,
      randomCapillaryGlucoseMgDl: capillaryGlucose,
      systolicBp,
      diastolicBp,
      isHighRiskFlagged: isOverallHighRisk,
      referralStatus: isOverallHighRisk ? 'REFERRED_TO_UPHC' : 'LIFESTYLE_COUNSELING',
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_OFFLINE_SYNC',
      reconciledAt: isOnline ? new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : undefined
    };

    onSaveScreening(newRecord);
    setActiveTab('registry');
  };

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(screenings, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `household_cbac_ncd_screenings_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col font-sans">
      {/* Drawer Top Header with Dictation Button */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-xl">
              <ClipboardCheck className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                Door-to-Door Household NCD Screening (CBAC)
              </h3>
              <p className="text-[11px] text-slate-400">
                ASHA / ANM NPCDCS Checklist • Hands-Free Voice Dictation &amp; GIS Flagging
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close CBAC drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Hands-Free Voice Dictation Strip */}
        <div className="flex items-center justify-between bg-slate-950 p-2 rounded-lg border border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleVoiceDictation}
              className={`px-3 py-1.5 rounded-md font-bold transition flex items-center gap-1.5 shadow ${
                isDictating
                  ? 'bg-rose-600 hover:bg-rose-500 text-white pulse-active'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              {isDictating ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{isDictating ? 'Dictation: Listening...' : 'Hands-Free Voice Dictation'}</span>
            </button>
            <span className="text-[10px] text-slate-400 hidden sm:inline">
              Dictate BP, glucose, age &amp; waist
            </span>
          </div>

          <span className="text-[10px] font-mono text-teal-300">
            {isOnline ? 'Synced' : 'Offline'}
          </span>
        </div>

        {voiceParsedNotice && (
          <div className="bg-teal-950/70 border border-teal-700/80 px-2.5 py-1.5 rounded-lg text-teal-200 text-[11px] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span className="truncate">{voiceParsedNotice}</span>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('new_screening')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'new_screening'
                ? 'bg-indigo-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>New CBAC Assessment</span>
          </button>
          <button
            onClick={() => setActiveTab('registry')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'registry'
                ? 'bg-rose-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Screened Household Registry ({screenings.length})</span>
          </button>
        </div>
      </div>

      {/* Main Drawer Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
        {activeTab === 'new_screening' ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Live CBAC Score & Automated Risk Banner */}
            <div
              className={`rounded-xl p-3.5 border transition flex items-center justify-between gap-3 ${
                isOverallHighRisk
                  ? 'bg-rose-950/80 border-rose-600 text-rose-200'
                  : 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm tracking-tight">
                    CBAC RISK SCORE: {cbacScores.totalCbacScore} / 10
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono uppercase ${
                      isOverallHighRisk
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-emerald-600 text-white'
                    }`}
                  >
                    {isOverallHighRisk ? 'HIGH RISK (AUTO-REFER)' : 'LOW RISK'}
                  </span>
                </div>
                <p className="text-[11px] opacity-90 mt-0.5">
                  {isOverallHighRisk
                    ? 'Score ≥ 4, high BP, or blood sugar spike. Will auto-flag household on the Ward GIS Map.'
                    : 'Score < 4. Advise lifestyle counseling and annual repeat assessment.'}
                </p>
              </div>

              <div className="text-right shrink-0">
                <span className="font-mono text-xs font-bold block">
                  BP: {systolicBp}/{diastolicBp}
                </span>
                <span className="font-mono text-xs block text-teal-300">
                  Sugar: {capillaryGlucose} mg/dL
                </span>
              </div>
            </div>

            {/* Household & Individual Demographics */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Home className="w-4 h-4 text-indigo-400" />
                Household &amp; Citizen Identification
              </span>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Ward</label>
                  <select
                    value={wardId}
                    onChange={(e) => setWardId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-slate-200"
                  >
                    {wards.map((w) => (
                      <option key={w.wardId} value={w.wardId}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Household No</label>
                  <input
                    type="text"
                    value={householdNo}
                    onChange={(e) => setHouseholdNo(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="text-slate-400 text-[10px] block mb-1">Member Full Name</label>
                  <input
                    type="text"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Age (Years)</label>
                  <input
                    type="number"
                    min="30"
                    max="110"
                    value={memberAge}
                    onChange={(e) => setMemberAge(parseInt(e.target.value) || 30)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Gender</label>
                  <select
                    value={memberGender}
                    onChange={(e) => setMemberGender(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-slate-200"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Household Head</label>
                  <input
                    type="text"
                    value={householdHead}
                    onChange={(e) => setHouseholdHead(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Door Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                />
              </div>

              {/* GPS Latch */}
              <div className="flex items-center justify-between bg-slate-950 p-2 rounded-lg border border-slate-800 text-[11px]">
                <div className="flex items-center gap-1.5 font-mono text-teal-300">
                  <MapPin className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  <span>
                    Lat: {latitude.toFixed(4)}°, Lng: {longitude.toFixed(4)}°
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLatchGps}
                  disabled={isGpsLocating}
                  className="bg-slate-800 hover:bg-slate-700 text-white px-2 py-1 rounded text-[10px] flex items-center gap-1 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${isGpsLocating ? 'animate-spin' : ''}`} />
                  <span>{isGpsLocating ? 'Locating...' : 'Latch Door GPS'}</span>
                </button>
              </div>
            </div>

            {/* Part 1: CBAC Risk Assessment Factors */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                Part 1: NPCDCS CBAC Questionnaire (Total: {cbacScores.totalCbacScore} pts)
              </span>

              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <div>
                    <span className="font-semibold text-white block">Tobacco Use (Smoked or Smokeless)</span>
                    <span className="text-[10px] text-slate-400">Beedi, cigarettes, gutkha, khaini (+2 pts)</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={smokeTobacco}
                      onChange={(e) => setSmokeTobacco(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <div>
                    <span className="font-semibold text-white block">Alcohol Consumption</span>
                    <span className="text-[10px] text-slate-400">Regular alcohol intake (+1 pt)</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={drinksAlcohol}
                      onChange={(e) => setDrinksAlcohol(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
                  </label>
                </div>

                <div className="p-2 rounded bg-slate-950 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-white block">Waist Circumference</span>
                      <span className="text-[10px] text-slate-400">
                        Threshold: &gt;80cm (Female) / &gt;90cm (Male) (+2 pts)
                      </span>
                    </div>
                    <span className="font-mono font-bold text-white text-xs">{waistMeasurementCm} cm</span>
                  </div>
                  <input
                    type="range"
                    min="55"
                    max="140"
                    value={waistMeasurementCm}
                    onChange={(e) => setWaistMeasurementCm(parseInt(e.target.value) || 70)}
                    className="w-full accent-indigo-500 bg-slate-800 h-2 rounded cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <div>
                    <span className="font-semibold text-white block">Physical Inactivity</span>
                    <span className="text-[10px] text-slate-400">Less than 150 mins exercise per week (+1 pt)</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={physicalActivityUnder150}
                      onChange={(e) => setPhysicalActivityUnder150(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                  <div>
                    <span className="font-semibold text-white block">Family History of Hypertension / Diabetes</span>
                    <span className="text-[10px] text-slate-400">Parents or siblings diagnosed (+2 pts)</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={familyNcdHistory}
                      onChange={(e) => setFamilyNcdHistory(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-rose-600"></div>
                  </label>
                </div>
              </div>
            </div>

            {/* Part 2: Glucometer Capillary Blood Sugar & Blood Pressure */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <Droplet className="w-4 h-4 text-teal-400" />
                Part 2: Field Random Capillary Glucose &amp; Vitals
              </span>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Capillary Sugar</label>
                  <input
                    type="number"
                    min="50"
                    max="500"
                    value={capillaryGlucose}
                    onChange={(e) => setCapillaryGlucose(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                  <span className="text-[9px] text-slate-500">mg/dL (Glucometer)</span>
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Systolic BP</label>
                  <input
                    type="number"
                    min="70"
                    max="240"
                    value={systolicBp}
                    onChange={(e) => setSystolicBp(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                  <span className="text-[9px] text-slate-500">mmHg</span>
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Diastolic BP</label>
                  <input
                    type="number"
                    min="40"
                    max="140"
                    value={diastolicBp}
                    onChange={(e) => setDiastolicBp(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                  <span className="text-[9px] text-slate-500">mmHg</span>
                </div>
              </div>

              {/* Warning signs checklist */}
              <div className="pt-1 space-y-1.5">
                <span className="text-[10px] font-semibold text-slate-400 uppercase block">
                  Early Cancer &amp; Chronic Warning Signs:
                </span>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={warningSigns.recurrentShortnessOfBreath}
                    onChange={(e) =>
                      setWarningSigns((prev) => ({ ...prev, recurrentShortnessOfBreath: e.target.checked }))
                    }
                    className="rounded text-rose-500 bg-slate-950 border-slate-700"
                  />
                  <span>Recurrent shortness of breath or chronic chest discomfort</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={warningSigns.coughingBloodOrLongCough}
                    onChange={(e) =>
                      setWarningSigns((prev) => ({ ...prev, coughingBloodOrLongCough: e.target.checked }))
                    }
                    className="rounded text-rose-500 bg-slate-950 border-slate-700"
                  />
                  <span>Chronic cough &gt; 2 weeks or coughing blood</span>
                </label>
              </div>
            </div>

            {/* Save & Flag to GIS Button */}
            <div className="pt-2">
              <button
                type="submit"
                className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg ${
                  isOverallHighRisk
                    ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/40'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-950/40'
                }`}
              >
                <Save className="w-4 h-4" />
                <span>
                  {isOverallHighRisk
                    ? 'Save Assessment & Auto-Flag on Ward GIS Map'
                    : 'Save Normal Household Record'}
                </span>
              </button>
            </div>
          </form>
        ) : (
          /* Screened Household Registry Log */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-200">Door-to-Door Screening Registry</span>
                <span className="text-[10px] text-slate-400 block">
                  Logged by ASHA workers; high risk records mapped onto municipal GIS clusters
                </span>
              </div>
              <button
                onClick={handleExportJson}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] px-2.5 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>

            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {screenings.length === 0 ? (
                <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No household screenings logged yet. Fill out the CBAC form during field visits.
                </div>
              ) : (
                screenings.map((rec) => (
                  <div
                    key={rec.screeningId}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white text-xs">{rec.memberFullName}</span>
                          <span className="text-slate-400 text-[11px]">
                            ({rec.memberAge}y, {rec.memberGender})
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                              rec.isHighRiskFlagged
                                ? 'bg-rose-950 text-rose-300 border border-rose-700'
                                : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
                            }`}
                          >
                            CBAC: {rec.scores.totalCbacScore}/10
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {rec.wardName} • {rec.householdNo} (Head: {rec.householdHeadName})
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-mono text-xs font-bold text-white block">
                          {rec.systolicBp}/{rec.diastolicBp} mmHg
                        </span>
                        <span className="font-mono text-[11px] text-teal-300">
                          {rec.randomCapillaryGlucoseMgDl} mg/dL
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-950 p-2 rounded-lg border border-slate-800/80 text-[11px] flex items-center justify-between text-slate-300">
                      <span className="truncate">{rec.address}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          rec.referralStatus === 'REFERRED_TO_UPHC'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {rec.referralStatus.replace(/_/g, ' ')}
                      </span>
                    </div>

                    {rec.isHighRiskFlagged && (
                      <div className="text-[10px] text-rose-300 bg-rose-950/40 border border-rose-900/60 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
                        <Flame className="w-3 h-3 text-rose-400" />
                        <span>Mapped on Ward GIS Cluster Layer (Active High Risk Flag)</span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
