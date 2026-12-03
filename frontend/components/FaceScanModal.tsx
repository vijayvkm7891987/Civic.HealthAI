import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  RefreshCw,
  Scan,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  User,
  ShieldAlert,
  ArrowRight,
  Stethoscope,
  Info,
  Eye,
  Heart,
  Pill,
  Baby,
  Users,
  FileText,
  Download,
  ShieldCheck,
  Flame,
  FileCheck2
} from 'lucide-react';
import { FaceScanResult, ConjunctivalPallorAnalysis, OralMucosaAnalysisResult } from '../types';
import { analyzeFaceScanImage } from '../services/geminiService';

interface FaceScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookSpecialist: (doctorName: string) => void;
  onDispatchIfaTablets?: (demographic: string, dosage: string) => void;
  onBookBiopsySlot?: (voucherId: string, facility: string) => void;
}

export const FaceScanModal: React.FC<FaceScanModalProps> = ({
  isOpen,
  onClose,
  onBookSpecialist,
  onDispatchIfaTablets,
  onBookBiopsySlot
}) => {
  const [scanMode, setScanMode] = useState<'FACIAL_DISEASES' | 'CONJUNCTIVAL_PALLOR' | 'ORAL_MUCOSA'>('ORAL_MUCOSA');
  const [targetDemographic, setTargetDemographic] = useState<'PREGNANT_MOTHER' | 'ADOLESCENT_GIRL' | 'GENERAL_ADULT'>('PREGNANT_MOTHER');

  // Oral Mucosa Tobacco & Trismus Context
  const [isTobaccoChewer, setIsTobaccoChewer] = useState<boolean>(true);
  const [tobaccoYears, setTobaccoYears] = useState<number>(8);
  const [tobaccoType, setTobaccoType] = useState<string>('Gutkha / Khaini / Betel Quid with Lime');
  const [mouthOpeningMm, setMouthOpeningMm] = useState<number>(26); // < 30 mm indicates trismus / OSMF

  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [capturedSnapshot, setCapturedSnapshot] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [scanResult, setScanResult] = useState<FaceScanResult | null>(null);
  const [ifaDispatchedMessage, setIfaDispatchedMessage] = useState<string | null>(null);
  const [biopsyBookedNotice, setBiopsyBookedNotice] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize camera
  const startCamera = async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Camera access denied or unavailable:', err);
      setCameraError('Camera access unavailable. You can simulate instant inspection or upload an image.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    if (isOpen) {
      startCamera();
      setIfaDispatchedMessage(null);
      setBiopsyBookedNotice(null);
    } else {
      stopCamera();
      setCapturedSnapshot(null);
      setScanResult(null);
      setIsAnalyzing(false);
      setIfaDispatchedMessage(null);
      setBiopsyBookedNotice(null);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  // Capture frame from video stream
  const handleCaptureSnapshot = async () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedSnapshot(dataUrl);
    stopCamera();

    await runAnalysis(dataUrl.split(',')[1]);
  };

  // Upload photo fallback
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const fullDataUrl = event.target?.result as string;
        setCapturedSnapshot(fullDataUrl);
        stopCamera();
        await runAnalysis(fullDataUrl.split(',')[1]);
      };
      reader.readAsDataURL(file);
    }
  };

  const runAnalysis = async (base64Data: string) => {
    setIsAnalyzing(true);
    const result = await analyzeFaceScanImage(
      base64Data,
      'image/jpeg',
      scanMode,
      targetDemographic,
      scanMode === 'ORAL_MUCOSA'
        ? {
            isTobaccoChewer,
            tobaccoYears,
            tobaccoType,
            openingMm: mouthOpeningMm
          }
        : undefined
    );
    setScanResult(result);
    setIsAnalyzing(false);
  };

  const handleRetake = () => {
    setCapturedSnapshot(null);
    setScanResult(null);
    setIfaDispatchedMessage(null);
    setBiopsyBookedNotice(null);
    startCamera();
  };

  const handleIssueIfa = () => {
    if (!scanResult?.conjunctivalAnalysis) return;
    const { targetDemographic: demo, ifaDosageProtocol } = scanResult.conjunctivalAnalysis;
    setIfaDispatchedMessage(`Issued IFA Tablet supply under Anemia Mukt Bharat: ${ifaDosageProtocol.slice(0, 95)}...`);
    if (onDispatchIfaTablets) {
      onDispatchIfaTablets(demo, ifaDosageProtocol);
    }
  };

  const handleBookBiopsy = () => {
    if (!scanResult?.oralMucosaAnalysis) return;
    const voucher = scanResult.oralMucosaAnalysis.biopsyVoucherId || 'BX-SSG-7712';
    const facility = scanResult.oralMucosaAnalysis.referralFacility;
    setBiopsyBookedNotice(`Priority Biopsy Appointment Reserved (${voucher}) at ${facility}. Token dispatched to patient SMS.`);
    if (onBookBiopsySlot) {
      onBookBiopsySlot(voucher, facility);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-sm font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-xl border ${
              scanMode === 'ORAL_MUCOSA'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                : scanMode === 'CONJUNCTIVAL_PALLOR'
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                : 'bg-teal-500/20 text-teal-300 border-teal-500/30'
            }`}>
              {scanMode === 'ORAL_MUCOSA' ? (
                <FileText className="w-5 h-5 text-amber-400" />
              ) : scanMode === 'CONJUNCTIVAL_PALLOR' ? (
                <Eye className="w-5 h-5 text-rose-400" />
              ) : (
                <Scan className="w-5 h-5 text-teal-400" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                {scanMode === 'ORAL_MUCOSA'
                  ? 'Oral Mucosal Precancer Scanner & Biopsy Voucher'
                  : scanMode === 'CONJUNCTIVAL_PALLOR'
                  ? 'Lower Eyelid Conjunctival Pallor & Hemoglobin Scanner'
                  : 'Facial Health & Dermatological Scanner'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {scanMode === 'ORAL_MUCOSA'
                  ? 'Buccal mucosal analysis for Leukoplakia, Erythroplakia & OSMF with priority biopsy vouchers'
                  : scanMode === 'CONJUNCTIVAL_PALLOR'
                  ? 'Optical Anemia triage under Anemia Mukt Bharat • IFA Tablet Dispensation'
                  : 'AI visual triage for skin rashes, facial symmetry, pallor, and clinical referral'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close Face Scan Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scan Mode Toggle Strip (3 Distinct Clinical Modalities) */}
        <div className="px-4 py-2 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-lg border border-slate-800">
            <button
              onClick={() => {
                setScanMode('ORAL_MUCOSA');
                handleRetake();
              }}
              className={`px-3 py-1 rounded font-semibold transition flex items-center gap-1.5 ${
                scanMode === 'ORAL_MUCOSA'
                  ? 'bg-amber-600 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Oral Mucosa &amp; Biopsy</span>
            </button>
            <button
              onClick={() => {
                setScanMode('CONJUNCTIVAL_PALLOR');
                handleRetake();
              }}
              className={`px-3 py-1 rounded font-semibold transition flex items-center gap-1.5 ${
                scanMode === 'CONJUNCTIVAL_PALLOR'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Eyelid Pallor / Hb</span>
            </button>
            <button
              onClick={() => {
                setScanMode('FACIAL_DISEASES');
                handleRetake();
              }}
              className={`px-3 py-1 rounded font-semibold transition flex items-center gap-1.5 ${
                scanMode === 'FACIAL_DISEASES'
                  ? 'bg-teal-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Scan className="w-3.5 h-3.5" />
              <span>Skin &amp; Rashes</span>
            </button>
          </div>

          {scanMode === 'CONJUNCTIVAL_PALLOR' && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 text-[11px]">Demographic:</span>
              <select
                value={targetDemographic}
                onChange={(e) => setTargetDemographic(e.target.value as any)}
                className="bg-slate-900 text-slate-200 border border-slate-700 rounded px-2 py-1 text-xs font-semibold focus:ring-1 focus:ring-rose-500"
              >
                <option value="PREGNANT_MOTHER">🤰 Pregnant Mother (IFA Red)</option>
                <option value="ADOLESCENT_GIRL">👧 Adolescent Girl (10-19y, IFA Blue)</option>
                <option value="GENERAL_ADULT">👤 General Adult Population</option>
              </select>
            </div>
          )}
        </div>

        {/* Tobacco Risk Intake Bar for Oral Mucosa Mode */}
        {scanMode === 'ORAL_MUCOSA' && !capturedSnapshot && (
          <div className="px-4 py-2 bg-amber-950/40 border-b border-amber-800/80 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] items-center">
            <label className="flex items-center gap-2 cursor-pointer text-amber-200 font-semibold">
              <input
                type="checkbox"
                checked={isTobaccoChewer}
                onChange={(e) => setIsTobaccoChewer(e.target.checked)}
                className="rounded text-amber-500 bg-slate-950 border-slate-700"
              />
              <span>Tobacco / Gutkha / Khaini Chewer</span>
            </label>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Duration:</span>
              <input
                type="number"
                min="1"
                max="50"
                value={tobaccoYears}
                onChange={(e) => setTobaccoYears(parseInt(e.target.value) || 1)}
                className="w-14 bg-slate-950 border border-slate-700 rounded p-1 text-white font-mono text-center"
              />
              <span className="text-slate-400">years</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-slate-400">Mouth Opening:</span>
              <input
                type="number"
                min="15"
                max="55"
                value={mouthOpeningMm}
                onChange={(e) => setMouthOpeningMm(parseInt(e.target.value) || 20)}
                className={`w-14 bg-slate-950 border rounded p-1 font-mono text-center font-bold ${
                  mouthOpeningMm < 30 ? 'text-rose-400 border-rose-500' : 'text-white border-slate-700'
                }`}
              />
              <span className="text-slate-400">mm (&lt;30 = OSMF)</span>
            </div>
          </div>
        )}

        {/* Content Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
          {/* Viewfinder / Captured Photo Display */}
          <div className="relative bg-slate-950 rounded-xl overflow-hidden border border-slate-800 aspect-video flex items-center justify-center">
            {capturedSnapshot ? (
              <img
                src={capturedSnapshot}
                alt="Captured Specimen"
                className="w-full h-full object-cover"
              />
            ) : isCameraActive ? (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  muted
                  className="w-full h-full object-cover"
                />

                {/* Targeting Overlay depending on Scan Mode */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  {scanMode === 'ORAL_MUCOSA' ? (
                    <div className="w-64 h-44 border-2 border-dashed border-amber-400/90 rounded-2xl relative flex items-center justify-center bg-amber-950/15 backdrop-blur-[1px]">
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent animate-scan-line" />
                      <div className="text-center px-2">
                        <span className="text-[10px] text-amber-300 bg-slate-950/80 px-2 py-0.5 rounded font-mono uppercase tracking-wider block font-bold">
                          Open Mouth &amp; Illuminate Inner Cheek
                        </span>
                        <span className="text-[9px] text-amber-200/90 block mt-1">
                          Focus camera on inner buccal mucosa, tongue borders, or gums
                        </span>
                      </div>
                    </div>
                  ) : scanMode === 'CONJUNCTIVAL_PALLOR' ? (
                    <div className="w-64 h-36 border-2 border-dashed border-rose-400/80 rounded-2xl relative flex items-center justify-center bg-rose-950/10 backdrop-blur-[1px]">
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-rose-400 to-transparent animate-scan-line" />
                      <div className="text-center px-2">
                        <span className="text-[10px] text-rose-300 bg-slate-950/80 px-2 py-0.5 rounded font-mono uppercase tracking-wider block">
                          Gently Pull Down Lower Eyelid
                        </span>
                        <span className="text-[9px] text-rose-200/80 block mt-1">
                          Focus on pink/red inner palpebral conjunctiva
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-48 h-64 border-2 border-dashed border-teal-400/70 rounded-[50%] relative flex items-center justify-center">
                      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-teal-400 to-transparent animate-scan-line" />
                      <span className="text-[10px] text-teal-300 bg-slate-950/70 px-2 py-0.5 rounded font-mono uppercase tracking-wider absolute bottom-3">
                        Align Face in Oval
                      </span>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center p-6 space-y-2 text-slate-400 text-xs">
                <User className="w-12 h-12 text-slate-600 mx-auto" />
                <p>{cameraError || 'Camera inactive.'}</p>
              </div>
            )}

            {/* Analyzing Spinner Badge */}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-white">
                <RefreshCw className="w-8 h-8 text-amber-400 animate-spin" />
                <div className="text-center">
                  <div className="font-bold text-xs">
                    {scanMode === 'ORAL_MUCOSA'
                      ? 'Analyzing Buccal Mucosa for Leukoplakia & Submucous Fibrosis...'
                      : scanMode === 'CONJUNCTIVAL_PALLOR'
                      ? 'Calibrating Conjunctival Erythema & Estimating Hemoglobin...'
                      : 'Analyzing Facial Markers & Dermatological Signs...'}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Grounded with National Cancer Control &amp; ABDM Clinical Guardrails
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Bar (Capture / Retake / Upload) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />

            {!capturedSnapshot ? (
              <div className="flex items-center gap-2 w-full justify-between">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-700 transition"
                >
                  Upload Snapshot Instead
                </button>
                <button
                  type="button"
                  onClick={handleCaptureSnapshot}
                  disabled={!isCameraActive}
                  className={`text-xs font-bold px-5 py-2 rounded-lg transition flex items-center gap-2 shadow-lg ${
                    scanMode === 'ORAL_MUCOSA'
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-950/40'
                      : scanMode === 'CONJUNCTIVAL_PALLOR'
                      ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/40'
                      : 'bg-teal-500 hover:bg-teal-400 text-slate-950 shadow-teal-900/30'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>
                    {scanMode === 'ORAL_MUCOSA'
                      ? 'Scan Mucosa & Check Precancer'
                      : scanMode === 'CONJUNCTIVAL_PALLOR'
                      ? 'Scan Eyelid & Estimate Hb'
                      : 'Capture & Analyze'}
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 w-full justify-between">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="text-xs text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3.5 py-2 rounded-lg border border-slate-700 transition flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retake Scan</span>
                </button>
                <span className="text-[11px] font-mono text-amber-300">
                  Scan ID: {scanResult?.scanId || 'PROCESSING'}
                </span>
              </div>
            )}
          </div>

          {/* Clinical Scan Findings */}
          {scanResult && (
            <div className="space-y-3 pt-2 text-xs">
              {/* ORAL MUCOSA ANALYSIS & PRIORITY BIOPSY VOUCHER CARD */}
              {scanResult.oralMucosaAnalysis && (
                <div className="bg-slate-950 border border-amber-500/70 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-amber-300 flex items-center gap-2">
                      <FileCheck2 className="w-4 h-4 text-amber-400" />
                      Oral Precancer &amp; Mucosal Triage Screen
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                        scanResult.oralMucosaAnalysis.riskGrade === 'HIGH_PREMALIGNANT_SUSPICION'
                          ? 'bg-rose-600 text-white animate-pulse'
                          : scanResult.oralMucosaAnalysis.riskGrade === 'MODERATE_DYSPLASIA_RISK'
                          ? 'bg-amber-600 text-slate-950 font-bold'
                          : 'bg-emerald-900 text-emerald-200'
                      }`}
                    >
                      {scanResult.oralMucosaAnalysis.riskGrade.replace(/_/g, ' ')}
                    </span>
                  </div>

                  {/* Lesion Category & Trismus Breakdown */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-mono">OBSERVED LESION CATEGORY</span>
                      <strong className="text-sm text-amber-300 block mt-0.5">
                        {scanResult.oralMucosaAnalysis.lesionCategory.replace(/_/g, ' ')}
                      </strong>
                      <span className="text-[9px] text-slate-400 block mt-0.5">
                        {scanResult.oralMucosaAnalysis.isTobaccoChewer ? `Chewer History: ${scanResult.oralMucosaAnalysis.tobaccoYears}y` : 'Non-tobacco user'}
                      </span>
                    </div>

                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-mono">INTERINCISAL OPENING</span>
                      <strong className={`text-sm font-mono block mt-0.5 ${scanResult.oralMucosaAnalysis.interincisalOpeningMm < 30 ? 'text-rose-400' : 'text-emerald-400'}`}>
                        {scanResult.oralMucosaAnalysis.interincisalOpeningMm} mm
                        {scanResult.oralMucosaAnalysis.interincisalOpeningMm < 30 ? ' (Trismus / OSMF Stage II)' : ' (Normal Opening)'}
                      </strong>
                      <span className="text-[9px] text-slate-400 block mt-0.5">
                        Normal: &gt;35 mm
                      </span>
                    </div>
                  </div>

                  {/* Mucosal Characteristics Checklist */}
                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800 space-y-1">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Pathological Mucosal Features:
                    </span>
                    <ul className="list-disc pl-4 text-[11px] text-slate-300 space-y-0.5">
                      {scanResult.oralMucosaAnalysis.mucosalCharacteristics.map((char, i) => (
                        <li key={i}>{char}</li>
                      ))}
                    </ul>
                  </div>

                  {/* AUTOMATED PRIORITY BIOPSY REFERRAL VOUCHER */}
                  {scanResult.oralMucosaAnalysis.biopsyIndicated && (
                    <div className="bg-gradient-to-r from-rose-950/80 to-amber-950/60 border border-rose-600 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                          <span>Priority Oral Biopsy Referral Voucher</span>
                        </div>
                        <span className="font-mono text-[10px] bg-rose-600 text-white px-2 py-0.5 rounded font-bold">
                          {scanResult.oralMucosaAnalysis.biopsyVoucherId}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Under National Cancer Control guidelines, non-scrapable leukoplakia or submucous fibrosis with chronic tobacco consumption warrants mandatory punch biopsy and histopathology to rule out carcinoma in situ.
                      </p>

                      <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-[10px] text-slate-400 space-y-1">
                        <div className="flex justify-between">
                          <span>Designated Onco-Pathology Center:</span>
                          <strong className="text-white">{scanResult.oralMucosaAnalysis.referralFacility}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Counseling:</span>
                          <span className="text-amber-300">{scanResult.oralMucosaAnalysis.cessationCounseling}</span>
                        </div>
                      </div>

                      <div className="pt-1 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={handleBookBiopsy}
                          className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5 shadow"
                        >
                          <FileCheck2 className="w-3.5 h-3.5" />
                          <span>Issue Priority Biopsy Token &amp; Book OPD</span>
                        </button>
                        {biopsyBookedNotice && (
                          <span className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            Voucher Issued!
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* CONJUNCTIVAL PALLOR ANALYSIS CARD */}
              {scanResult.conjunctivalAnalysis && (
                <div className="bg-slate-950 border border-rose-500/60 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-rose-300 flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-400" />
                      Anemia Severity &amp; Hemoglobin Estimation
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                        scanResult.conjunctivalAnalysis.anemiaGrade === 'SEVERE_ANEMIA'
                          ? 'bg-rose-600 text-white animate-pulse'
                          : scanResult.conjunctivalAnalysis.anemiaGrade === 'MODERATE_ANEMIA'
                          ? 'bg-amber-600 text-white'
                          : 'bg-emerald-900 text-emerald-200'
                      }`}
                    >
                      {scanResult.conjunctivalAnalysis.anemiaGrade.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-mono">ESTIMATED HEMOGLOBIN</span>
                      <span className="text-xl font-mono font-extrabold text-white">
                        {scanResult.conjunctivalAnalysis.estimatedHbRange}
                      </span>
                    </div>

                    <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      <span className="text-[10px] text-slate-400 block font-mono">VULNERABLE GROUP</span>
                      <span className="text-xs font-bold text-rose-300 flex items-center gap-1 mt-1">
                        {scanResult.conjunctivalAnalysis.targetDemographic.replace(/_/g, ' ')}
                      </span>
                    </div>
                  </div>

                  {scanResult.conjunctivalAnalysis.ifaTabletsIndicated && (
                    <div className="bg-rose-950/70 border border-rose-700 rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                          <Pill className="w-4 h-4 text-rose-400" />
                          Iron-Folic Acid (IFA) Distribution Indicated
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {scanResult.conjunctivalAnalysis.ifaDosageProtocol}
                      </p>
                      <button
                        type="button"
                        onClick={handleIssueIfa}
                        className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition flex items-center gap-1.5"
                      >
                        <Pill className="w-3.5 h-3.5" />
                        <span>Issue IFA Packets</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* General Impression Card */}
              <div className="bg-slate-950 border border-teal-500/40 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between text-teal-300 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-teal-400" />
                    Overall Clinical Impression
                  </span>
                  <span className="text-[10px] bg-teal-950 border border-teal-800 px-2 py-0.5 rounded text-teal-200 font-mono">
                    {scanResult.timestamp}
                  </span>
                </div>
                <p className="text-slate-200 leading-relaxed text-[11px]">
                  {scanResult.overallImpression}
                </p>
              </div>

              {/* Specialist Referral */}
              <div className="bg-indigo-950/60 border border-indigo-700/60 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-200 flex items-center gap-1.5">
                    <Stethoscope className="w-4 h-4 text-indigo-400" />
                    Recommended Consultation &amp; Referral
                  </span>
                  <button
                    onClick={() => {
                      onBookSpecialist('Dr. Ananya Mehta');
                      onClose();
                    }}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-3 py-1 rounded text-[11px] transition flex items-center gap-1"
                  >
                    <span>Book OPD Slot</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
                <div className="text-[11px] text-indigo-300">
                  {scanResult.recommendedSpecialist}
                </div>
              </div>

              <div className="text-[10px] text-slate-500 italic p-1 border-t border-slate-800">
                {scanResult.safetyDisclaimer}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
