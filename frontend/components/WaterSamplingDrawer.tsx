import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Droplet,
  Wifi,
  WifiOff,
  RefreshCw,
  Save,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Barcode,
  TestTube2,
  FlaskConical,
  Gauge,
  Sparkles,
  Download,
  UploadCloud,
  FileCheck2,
  Sliders,
  History,
  Mic,
  MicOff
} from 'lucide-react';
import {
  WaterInspectionSample,
  WaterSourceType,
  ChlorineTestMethod,
  BacterialSwabType,
  BacterialCultureStatus,
  WardGisData
} from '../types';

interface WaterSamplingDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wards: WardGisData[];
  samples: WaterInspectionSample[];
  onSaveSample: (sample: WaterInspectionSample) => void;
  onReconcileAllOffline: () => void;
  isOnline: boolean;
  onToggleSimulatedOnline: () => void;
  pendingSyncCount: number;
  onEvaluateSampleWithAi: (sample: WaterInspectionSample) => Promise<string>;
}

export const WaterSamplingDrawer: React.FC<WaterSamplingDrawerProps> = ({
  isOpen,
  onClose,
  wards,
  samples,
  onSaveSample,
  onReconcileAllOffline,
  isOnline,
  onToggleSimulatedOnline,
  pendingSyncCount,
  onEvaluateSampleWithAi
}) => {
  const [activeTab, setActiveTab] = useState<'new_inspection' | 'offline_history'>('new_inspection');

  // Form State
  const [wardId, setWardId] = useState<string>('WARD-14');
  const [sourceType, setSourceType] = useState<WaterSourceType>('CONSUMER_TAP');
  const [locationAddress, setLocationAddress] = useState<string>('Near Subhanpura Tank Distribution Line 3');
  const [latitude, setLatitude] = useState<number>(22.3125);
  const [longitude, setLongitude] = useState<number>(73.1718);
  const [photometerChlorine, setPhotometerChlorine] = useState<number>(0.05);
  const [chlorineMethod, setChlorineMethod] = useState<ChlorineTestMethod>('DIGITAL_PHOTOMETER_PALINTEST');
  const [phLevel, setPhLevel] = useState<number>(7.1);
  const [turbidityNtu, setTurbidityNtu] = useState<number>(0.85);
  const [bacterialSwabType, setBacterialSwabType] = useState<BacterialSwabType>('H2S_TEST_VIAL');
  const [bacterialResult, setBacterialResult] = useState<BacterialCultureStatus>('SUSPECTED_POSITIVE_BLACK');
  const [sampleBarcode, setSampleBarcode] = useState<string>('SMP-W14-882');
  const [isGpsLocating, setIsGpsLocating] = useState<boolean>(false);
  const [evaluationFeedback, setEvaluationFeedback] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);

  // Hands-Free Speech Dictation State for Water Inspection
  const [isDictatingWater, setIsDictatingWater] = useState<boolean>(false);
  const [voiceParsedMessage, setVoiceParsedMessage] = useState<string | null>(null);
  const speechRecRef = useRef<any>(null);

  const generateSampleId = () => {
    return 'WTR-' + new Date().getFullYear() + '-' + Math.floor(1000 + Math.random() * 9000);
  };

  const [currentSampleId, setCurrentSampleId] = useState<string>(generateSampleId());

  // Parse voice dictation for water parameters
  const parseWaterSpeech = (spoken: string) => {
    const text = spoken.toLowerCase();
    const parsed: string[] = [];

    // Chlorine: e.g. "chlorine 0.08", "free chlorine 0.15"
    const clMatch = text.match(/(?:chlorine|dpd|cl)\s*(?:is|equals)?\s*(\d+(?:\.\d+)?)/i);
    if (clMatch) {
      const val = parseFloat(clMatch[1]);
      if (val >= 0 && val <= 3.0) {
        setPhotometerChlorine(val);
        parsed.push(`Chlorine ${val} mg/L`);
      }
    }

    // pH level: e.g. "ph 7.2", "ph level 6.8"
    const phMatch = text.match(/(?:ph|ph level)\s*(?:is|equals)?\s*(\d+(?:\.\d+)?)/i);
    if (phMatch) {
      const p = parseFloat(phMatch[1]);
      if (p >= 4.0 && p <= 10.0) {
        setPhLevel(p);
        parsed.push(`pH ${p}`);
      }
    }

    // Turbidity: e.g. "turbidity 1.2", "ntu 0.7"
    const turMatch = text.match(/(?:turbidity|ntu)\s*(?:is|equals)?\s*(\d+(?:\.\d+)?)/i);
    if (turMatch) {
      const t = parseFloat(turMatch[1]);
      if (t >= 0.1 && t <= 20.0) {
        setTurbidityNtu(t);
        parsed.push(`Turbidity ${t} NTU`);
      }
    }

    // Bacterial Culture status: e.g. "H2S positive", "clean", "negative"
    if (text.includes('positive') || text.includes('black') || text.includes('pathogenic')) {
      setBacterialResult('SUSPECTED_POSITIVE_BLACK');
      parsed.push('Bacterial: Suspected Positive');
    } else if (text.includes('negative') || text.includes('clean')) {
      setBacterialResult('NEGATIVE_CLEAN');
      parsed.push('Bacterial: Negative Clean');
    }

    if (parsed.length > 0) {
      setVoiceParsedMessage(`Dictated & Set: ${parsed.join(' • ')}`);
    }
  };

  const toggleWaterVoiceDictation = () => {
    if (isDictatingWater) {
      try { speechRecRef.current?.stop(); } catch (_) {}
      setIsDictatingWater(false);
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Speech recognition is not supported in this browser.');
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-IN';

      rec.onstart = () => {
        setIsDictatingWater(true);
        setVoiceParsedMessage('Dictate hands-free: e.g. "Chlorine 0.04 mg/L, pH 7.2, turbidity 0.9, H2S positive"...');
      };

      rec.onresult = (event: any) => {
        let full = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          full += event.results[i][0].transcript + ' ';
        }
        parseWaterSpeech(full.trim());
      };

      rec.onerror = () => setIsDictatingWater(false);
      rec.onend = () => {
        if (isDictatingWater) {
          try { rec.start(); } catch (_) {}
        }
      };

      rec.start();
      speechRecRef.current = rec;
    } catch (err) {
      console.warn('Speech error:', err);
      setIsDictatingWater(false);
    }
  };

  useEffect(() => {
    return () => {
      try { speechRecRef.current?.stop(); } catch (_) {}
    };
  }, []);

  const handleLatchGps = () => {
    if (!('geolocation' in navigator)) return;
    setIsGpsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(5)));
        setLongitude(Number(pos.coords.longitude.toFixed(5)));
        setIsGpsLocating(false);
      },
      (err) => {
        const w = wards.find((item) => item.wardId === wardId);
        if (w) {
          setLatitude(22.31 + (w.center.y / 10000));
          setLongitude(73.17 + (w.center.x / 10000));
        }
        setIsGpsLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetWard = wards.find((w) => w.wardId === wardId) || wards[0];
    const isDeficit = photometerChlorine < 0.20;

    const newSample: WaterInspectionSample = {
      sampleId: currentSampleId,
      wardId,
      wardName: targetWard.name,
      sourceType,
      locationAddress,
      latitude,
      longitude,
      recordedAt: new Date().toISOString(),
      photometerChlorineMgL: Number(photometerChlorine.toFixed(2)),
      chlorineTestMethod: chlorineMethod,
      phLevel: Number(phLevel),
      turbidityNtu: Number(turbidityNtu),
      bacterialSwabType,
      bacterialResult,
      sampleVialBarcode: sampleBarcode || `BAR-${Math.floor(100000 + Math.random() * 900000)}`,
      inspectorOfficerId: 'OFF-409',
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_OFFLINE_SYNC',
      offlineTimestamp: !isOnline ? new Date().toLocaleTimeString() : undefined,
      reconciledAt: isOnline ? new Date().toLocaleTimeString() : undefined,
      sopFlagTriggered: isDeficit || bacterialResult.includes('POSITIVE')
    };

    onSaveSample(newSample);

    setIsEvaluating(true);
    const feedback = await onEvaluateSampleWithAi(newSample);
    setEvaluationFeedback(feedback);
    setIsEvaluating(false);

    setCurrentSampleId(generateSampleId());
    setSampleBarcode(`SMP-W${wardId.replace('WARD-', '')}-${Math.floor(100 + Math.random() * 900)}`);
  };

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(samples, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `water_sampling_inspection_log_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col font-sans">
      {/* Drawer Top Navigation & Offline Status Ribbon */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-teal-500/20 text-teal-300 border border-teal-500/30 rounded-xl">
              <Droplet className="w-5 h-5 text-teal-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                Field Water Sampling &amp; Photometer Inspection
              </h3>
              <p className="text-[11px] text-slate-400">
                Offline-First Local Storage Engine • Hands-Free Photometer Dictation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close inspection drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Network & Hands-Free Dictation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleWaterVoiceDictation}
              className={`px-3 py-1.5 rounded-md font-bold transition flex items-center gap-1.5 shadow ${
                isDictatingWater
                  ? 'bg-rose-600 hover:bg-rose-500 text-white pulse-active'
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white'
              }`}
            >
              {isDictatingWater ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{isDictatingWater ? 'Listening to Readings...' : 'Voice Dictate Readings'}</span>
            </button>

            {pendingSyncCount > 0 && (
              <span className="bg-rose-950 text-rose-300 border border-rose-700 px-2 py-0.5 rounded font-mono text-[11px] font-bold">
                {pendingSyncCount} Pending Sync
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={onToggleSimulatedOnline}
              className="text-[10px] bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white px-2 py-1 rounded font-medium transition"
            >
              {isOnline ? 'Go Offline' : 'Go Online'}
            </button>
            <button
              onClick={onReconcileAllOffline}
              disabled={pendingSyncCount === 0}
              className="text-[10px] bg-teal-600 hover:bg-teal-500 disabled:opacity-40 text-slate-950 font-bold px-2.5 py-1 rounded flex items-center gap-1 transition"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reconcile</span>
            </button>
          </div>
        </div>

        {voiceParsedMessage && (
          <div className="bg-cyan-950/70 border border-cyan-700/80 px-2.5 py-1.5 rounded-lg text-cyan-200 text-[11px] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">{voiceParsedMessage}</span>
          </div>
        )}

        {/* Tab Controls */}
        <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold pt-1">
          <button
            onClick={() => setActiveTab('new_inspection')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'new_inspection'
                ? 'bg-teal-600 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <TestTube2 className="w-3.5 h-3.5" />
            <span>New Water Inspection</span>
          </button>
          <button
            onClick={() => setActiveTab('offline_history')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'offline_history'
                ? 'bg-indigo-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Inspection Log ({samples.length})</span>
          </button>
        </div>
      </div>

      {/* Main Drawer Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
        {activeTab === 'new_inspection' ? (
          <form onSubmit={handleSave} className="space-y-4">
            {/* Sample ID & Barcode */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 block text-[10px] font-mono">SAMPLE SPECIMEN ID</label>
                <div className="font-mono font-bold text-white text-xs mt-0.5">{currentSampleId}</div>
              </div>
              <div>
                <label className="text-slate-400 block text-[10px] font-mono">VIAL BARCODE</label>
                <input
                  type="text"
                  value={sampleBarcode}
                  onChange={(e) => setSampleBarcode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs font-mono text-teal-300 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
            </div>

            {/* Ward & Water Source Type */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Municipal Ward</label>
                <select
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-100 font-medium focus:ring-1 focus:ring-teal-500"
                >
                  {wards.map((w) => (
                    <option key={w.wardId} value={w.wardId}>
                      {w.name} ({w.chlorineStatus})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Water Source Matrix</label>
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as WaterSourceType)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-slate-100 font-medium focus:ring-1 focus:ring-teal-500"
                >
                  <option value="CONSUMER_TAP">Consumer Domestic Tap</option>
                  <option value="OVERHEAD_RESERVOIR">Overhead Municipal Reservoir</option>
                  <option value="TANKER_DISPENSARY">Emergency Water Tanker</option>
                  <option value="BOREHOLE_WELL">Submersible Borewell</option>
                  <option value="PUBLIC_STANDPOST">Public Standpost / Chowk</option>
                </select>
              </div>
            </div>

            {/* Address & GPS Coordinate Latch */}
            <div className="space-y-1.5">
              <label className="text-slate-300 font-semibold block">Inspection Landmark / Address</label>
              <input
                type="text"
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
                placeholder="Specific street, water pump station or household tenement..."
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-slate-100 focus:ring-1 focus:ring-teal-500"
              />

              <div className="flex items-center justify-between bg-slate-900 p-2 rounded-lg border border-slate-800 text-[11px]">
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
                  className="bg-slate-800 hover:bg-slate-700 text-white font-medium px-2 py-1 rounded text-[10px] flex items-center gap-1 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${isGpsLocating ? 'animate-spin' : ''}`} />
                  <span>{isGpsLocating ? 'Locating...' : 'Latch GPS Now'}</span>
                </button>
              </div>
            </div>

            {/* Photometer Free Chlorine Slider & Safety Gauge */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-200 flex items-center gap-1.5">
                    <Gauge className="w-4 h-4 text-cyan-400" />
                    Digital Photometer Chlorine (DPD-1)
                  </span>
                  <span className="text-[10px] text-slate-400">
                    SOP-WB-04 Target: &ge; 0.20 mg/L free residual chlorine
                  </span>
                </div>
                <div
                  className={`font-mono font-extrabold text-sm px-2.5 py-1 rounded border ${
                    photometerChlorine < 0.20
                      ? 'bg-rose-950 text-rose-300 border-rose-600 animate-pulse'
                      : photometerChlorine <= 0.50
                      ? 'bg-emerald-950 text-emerald-300 border-emerald-600'
                      : 'bg-sky-950 text-sky-300 border-sky-600'
                  }`}
                >
                  {photometerChlorine.toFixed(2)} mg/L
                </div>
              </div>

              {/* Range Slider */}
              <input
                type="range"
                min="0.00"
                max="1.50"
                step="0.01"
                value={photometerChlorine}
                onChange={(e) => setPhotometerChlorine(parseFloat(e.target.value))}
                className="w-full accent-teal-400 bg-slate-950 h-2 rounded cursor-pointer"
              />

              <div className="flex justify-between text-[10px] font-mono text-slate-500">
                <span className="text-rose-400">0.00 (Critical Deficit)</span>
                <span className="text-emerald-400">0.20 (Safe Minimum)</span>
                <span className="text-sky-400">1.00+ (High Dose)</span>
              </div>

              {photometerChlorine < 0.20 && (
                <div className="bg-rose-950/60 border border-rose-700/80 rounded-lg p-2 text-rose-200 text-[11px] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <strong>SOP-WB-04 Trigger:</strong> Residual chlorine deficit detected (&lt;0.20 mg/L). Enforces hyper-chlorination alert.
                  </div>
                </div>
              )}
            </div>

            {/* Chemical & Microbiological Parameters */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1">
                <label className="text-slate-400 text-[10px] font-mono">PH TEST LEVEL</label>
                <input
                  type="number"
                  step="0.1"
                  min="5.0"
                  max="9.5"
                  value={phLevel}
                  onChange={(e) => setPhLevel(parseFloat(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs focus:ring-1 focus:ring-teal-500"
                />
                <span className="text-[10px] text-slate-500">Normal range: 6.5 - 8.5</span>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1">
                <label className="text-slate-400 text-[10px] font-mono">TURBIDITY (NTU)</label>
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="15.0"
                  value={turbidityNtu}
                  onChange={(e) => setTurbidityNtu(parseFloat(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-100 font-mono text-xs focus:ring-1 focus:ring-teal-500"
                />
                <span className="text-[10px] text-slate-500">WHO target: &lt; 1.0 NTU</span>
              </div>
            </div>

            {/* Bacterial Culture Swab Results */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <FlaskConical className="w-4 h-4 text-purple-400" />
                Bacteriological Culture Swab Testing
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block text-[10px] mb-1">Swab / Vial Type</label>
                  <select
                    value={bacterialSwabType}
                    onChange={(e) => setBacterialSwabType(e.target.value as BacterialSwabType)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-slate-200 focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="H2S_TEST_VIAL">H2S Strip Vial (Rapid 24h)</option>
                    <option value="COLIFORM_MEMBRANE_FILTER">Coliform Membrane Filtration</option>
                    <option value="VIBRIO_TCBS_AGAR">Vibrio TCBS Agar Swab</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block text-[10px] mb-1">Culture Status</label>
                  <select
                    value={bacterialResult}
                    onChange={(e) => setBacterialResult(e.target.value as BacterialCultureStatus)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-slate-200 focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="INCUBATING_24H">⏳ Incubating (Awaiting 24h)</option>
                    <option value="NEGATIVE_CLEAN">🟢 Negative / Clean (0 CFU)</option>
                    <option value="SUSPECTED_POSITIVE_BLACK">⚠️ Suspected Positive (Black H2S)</option>
                    <option value="CONFIRMED_PATHOGENIC">🔴 Confirmed Pathogenic (E. Coli / Vibrio)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Submit & Local Save Button */}
            <div className="pt-2">
              <button
                type="submit"
                className="w-full py-2.5 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-teal-900/30"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isOnline
                    ? 'Save & Synchronize Immediately'
                    : 'Save to Offline Storage (Local DB)'}
                </span>
              </button>
            </div>

            {/* AI Real-time Evaluation Card */}
            {evaluationFeedback && (
              <div className="bg-slate-900 border border-teal-500/50 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-teal-300 font-bold text-xs">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-teal-400" />
                    Field Water Evaluation
                  </span>
                  <span className="text-[10px] bg-teal-950 border border-teal-800 px-1.5 py-0.5 rounded font-mono">
                    Grounded SOP-WB-04
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed text-[11px] whitespace-pre-line">
                  {evaluationFeedback}
                </p>
              </div>
            )}
          </form>
        ) : (
          /* Offline Inspection Log & Sync History View */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-200">Local Inspection Database</span>
                <span className="text-[10px] text-slate-400 block">
                  Preserved offline in browser storage until reconciled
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
              {samples.length === 0 ? (
                <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No inspection samples recorded yet. Fill out the inspection form to record tests offline.
                </div>
              ) : (
                samples.map((s) => (
                  <div
                    key={s.sampleId}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white text-xs">{s.sampleId}</span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                              s.syncStatus === 'SYNCED'
                                ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                : 'bg-amber-950 text-amber-300 border border-amber-800 animate-pulse'
                            }`}
                          >
                            {s.syncStatus}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">{s.wardName} • {s.sourceType}</div>
                      </div>

                      <div className="text-right">
                        <span
                          className={`font-mono text-xs font-extrabold ${
                            s.photometerChlorineMgL < 0.20 ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {s.photometerChlorineMgL.toFixed(2)} mg/L Cl
                        </span>
                        <div className="text-[10px] text-slate-500">{s.reconciledAt || s.offlineTimestamp}</div>
                      </div>
                    </div>

                    <div className="bg-slate-950 p-2 rounded-lg border border-slate-800/80 text-[11px] grid grid-cols-2 gap-2 text-slate-300">
                      <div>
                        <span className="text-slate-500 text-[10px] block">Location:</span>
                        <span className="truncate block">{s.locationAddress}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 text-[10px] block">Bacterial Status:</span>
                        <span
                          className={`font-medium ${
                            s.bacterialResult.includes('POSITIVE') || s.bacterialResult.includes('PATHOGENIC')
                              ? 'text-rose-300 font-bold'
                              : 'text-slate-300'
                          }`}
                        >
                          {s.bacterialResult}
                        </span>
                      </div>
                    </div>

                    {s.sopFlagTriggered && (
                      <div className="text-[10px] text-rose-300 bg-rose-950/40 border border-rose-900/60 px-2 py-0.5 rounded flex items-center gap-1 font-semibold">
                        <AlertTriangle className="w-3 h-3 text-rose-400" />
                        <span>SOP-WB-04 Escalation Triggered (&lt;0.20 mg/L or bacterial risk)</span>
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
