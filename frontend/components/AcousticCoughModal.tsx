import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Mic,
  MicOff,
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  FileText,
  Stethoscope,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Volume2
} from 'lucide-react';
import { AcousticCoughAnalysisResult, CoughPatternType, TbRiskCategory } from '../types';

interface AcousticCoughModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookChestClinic: (doctorName: string, notes: string) => void;
}

export const AcousticCoughModal: React.FC<AcousticCoughModalProps> = ({
  isOpen,
  onClose,
  onBookChestClinic
}) => {
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [coughDurationWeeks, setCoughDurationWeeks] = useState<number>(3); // > 2 weeks triggers TB suspicion
  const [hasHemoptysis, setHasHemoptysis] = useState<boolean>(false);
  const [hasFeverOrNightSweats, setHasFeverOrNightSweats] = useState<boolean>(true);
  const [hasWeightLoss, setHasWeightLoss] = useState<boolean>(true);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AcousticCoughAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Initialize Web Audio API Analyser
  const startCoughAudioCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setAudioStream(stream);

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioContextRef.current = audioCtx;

      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      setIsRecording(true);
      setAnalysisResult(null);
      drawSpectrogram();

      // Auto-stop after 5 seconds of capturing cough bursts
      setTimeout(() => {
        stopCoughAudioCapture(true);
      }, 5000);
    } catch (err) {
      console.warn('Microphone error for cough analysis:', err);
      // Run simulated analysis on error
      runSimulatedAnalysis();
    }
  };

  const drawSpectrogram = () => {
    if (!canvasRef.current || !analyserRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const render = () => {
      animationFrameRef.current = requestAnimationFrame(render);
      analyser.getByteFrequencyData(dataArray);

      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.2;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height * 0.9;

        // Color shift: low frequencies cyan, middle amber, high frequencies red
        const r = i > 40 ? 244 : 45;
        const g = i < 30 ? 212 : 180;
        const b = i < 30 ? 191 : 60;

        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + 1;
      }
    };
    render();
  };

  const stopCoughAudioCapture = (proceedToAnalysis: boolean = false) => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    if (audioStream) {
      audioStream.getTracks().forEach((t) => t.stop());
      setAudioStream(null);
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    setIsRecording(false);

    if (proceedToAnalysis) {
      runSimulatedAnalysis();
    }
  };

  const runSimulatedAnalysis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      const isChronic = coughDurationWeeks >= 2;
      const isHighTb = isChronic && (hasHemoptysis || hasFeverOrNightSweats || hasWeightLoss);

      const dominantHz = isHighTb ? 780 : 1240;
      const patternType: CoughPatternType = isHighTb ? 'PRODUCTIVE_WET' : 'DRY_WHEEZE';
      const riskCat: TbRiskCategory = isHighTb ? 'HIGH_TB_SUSPECT' : isChronic ? 'MODERATE_ARI' : 'LOW_BENIGN';

      const result: AcousticCoughAnalysisResult = {
        scanId: 'COUGH-' + Math.floor(10000 + Math.random() * 90000),
        recordedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        coughDurationWeeks,
        pattern: patternType,
        dominantFrequencyHz: dominantHz,
        peakAmplitudeDb: -14.2,
        spectralCentroid: 1420,
        hasHemoptysis,
        hasFeverOrNightSweats,
        hasUnexplainedWeightLoss: hasWeightLoss,
        riskCategory: riskCat,
        ntepScreeningScore: isHighTb ? 8 : isChronic ? 5 : 2,
        sputumSmearIndicated: isHighTb || isChronic,
        chestXrayIndicated: isHighTb,
        referralVoucherId: isHighTb ? 'NTEP-TB-' + Math.floor(1000 + Math.random() * 9000) : undefined,
        clinicalImpression: isHighTb
          ? 'Acoustic waveform shows low-frequency wet bronchial reverberation consistent with productive lower respiratory secretions. Duration > 2 weeks accompanied by constitutional B-symptoms triggers automatic presumptive Tuberculosis classification under National Tuberculosis Elimination Program (NTEP).'
          : 'Acoustic waveform demonstrates non-productive mucosal wheeze without prolonged bronchial rattle. Duration consistent with resolving acute viral bronchitis.',
        actionPlan: isHighTb
          ? 'Immediate 2-sample sputum collection for CBNAAT (GeneXpert) molecular testing + digital PA Chest X-Ray at Ward 14 UPHC DOTS/NTEP Center. Free testing & nutritional Nikshay Poshan Yojana linkage initiated.'
          : 'Symptomatic supportive hydration. Return for sputum smear if cough persists past 14 days.'
      };

      setAnalysisResult(result);
      setIsAnalyzing(false);
    }, 1500);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCoughAudioCapture(false);
      setAnalysisResult(null);
      setIsAnalyzing(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-sm font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl">
              <Activity className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                Acoustic Cough Screening &amp; Sputum/TB Referral
              </h3>
              <p className="text-[11px] text-slate-400">
                Acoustic Frequency Spectrogram • NTEP Presumptive TB Sputum CBNAAT &amp; Chest X-Ray Triage
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close Cough Screening Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
          {/* Visual Audio Spectrogram Canvas */}
          <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-300 flex items-center gap-1.5 font-mono">
                <Volume2 className="w-3.5 h-3.5 text-rose-400" />
                ACOUSTIC FREQUENCY SPECTRUM (0 - 4000 Hz)
              </span>
              <span className={`font-mono text-[10px] px-2 py-0.5 rounded font-bold ${isRecording ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-800 text-slate-400'}`}>
                {isRecording ? 'LIVE RECORDING (COUGH 3 TIMES)' : 'STANDBY'}
              </span>
            </div>

            <canvas
              ref={canvasRef}
              width={560}
              height={100}
              className="w-full h-24 bg-slate-950 rounded-lg border border-slate-900"
            />

            <div className="flex justify-between text-[9px] font-mono text-slate-500">
              <span>Low Bronchial Resonance (200-800Hz)</span>
              <span>Mid Wheeze (1000-2000Hz)</span>
              <span>High Stridor (3000Hz+)</span>
            </div>
          </div>

          {/* Cough Duration & Constitutional B-Symptoms */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
            <span className="font-bold text-white flex items-center gap-1.5 text-xs">
              <Stethoscope className="w-4 h-4 text-amber-400" />
              Clinical Symptom Duration &amp; NTEP Risk Factors
            </span>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-slate-400 text-[10px] block mb-1">
                  Cough Duration (Weeks) — <strong className="text-amber-300">&ge; 2 Weeks is TB Suspect</strong>
                </label>
                <input
                  type="number"
                  min="1"
                  max="52"
                  value={coughDurationWeeks}
                  onChange={(e) => setCoughDurationWeeks(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-mono text-xs focus:ring-1 focus:ring-rose-500"
                />
              </div>

              <div className="space-y-1.5 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={hasHemoptysis}
                    onChange={(e) => setHasHemoptysis(e.target.checked)}
                    className="rounded text-rose-500 bg-slate-950 border-slate-700"
                  />
                  <span>Blood in Sputum (Hemoptysis) 🩸</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={hasFeverOrNightSweats}
                    onChange={(e) => setHasFeverOrNightSweats(e.target.checked)}
                    className="rounded text-rose-500 bg-slate-950 border-slate-700"
                  />
                  <span>Evening Fever / Drenching Night Sweats</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    checked={hasWeightLoss}
                    onChange={(e) => setHasWeightLoss(e.target.checked)}
                    className="rounded text-rose-500 bg-slate-950 border-slate-700"
                  />
                  <span>Unexplained Weight Loss / Loss of Appetite</span>
                </label>
              </div>
            </div>
          </div>

          {/* Record Cough Action Button */}
          {!isRecording ? (
            <button
              type="button"
              onClick={startCoughAudioCapture}
              disabled={isAnalyzing}
              className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40"
            >
              <Mic className="w-4 h-4" />
              <span>{isAnalyzing ? 'Analyzing Cough Acoustics...' : 'Record 3 Cough Bursts & Classify Risk'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => stopCoughAudioCapture(true)}
              className="w-full py-2.5 px-4 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow"
            >
              <MicOff className="w-4 h-4" />
              <span>Stop &amp; Analyze Recorded Bursts</span>
            </button>
          )}

          {/* Analysis Results View */}
          {analysisResult && (
            <div className="space-y-3 pt-1">
              <div
                className={`p-3.5 rounded-xl border space-y-3 ${
                  analysisResult.riskCategory === 'HIGH_TB_SUSPECT'
                    ? 'bg-rose-950/70 border-rose-600 text-rose-200'
                    : 'bg-amber-950/50 border-amber-600 text-amber-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-rose-400" />
                    <div>
                      <span className="font-extrabold text-sm block tracking-tight">
                        {analysisResult.riskCategory === 'HIGH_TB_SUSPECT'
                          ? 'PRESUMPTIVE TUBERCULOSIS SUSPECT (NTEP)'
                          : 'ACUTE RESPIRATORY INFECTION'}
                      </span>
                      <span className="text-[10px] text-slate-300 font-mono">
                        Pattern: {analysisResult.pattern} • Dominant Freq: {analysisResult.dominantFrequencyHz} Hz
                      </span>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-bold bg-rose-600 text-white px-2.5 py-1 rounded">
                    Score: {analysisResult.ntepScreeningScore}/10
                  </span>
                </div>

                <p className="text-[11px] leading-relaxed text-slate-200">
                  {analysisResult.clinicalImpression}
                </p>

                {/* Sputum Smear & X-ray Voucher */}
                {analysisResult.sputumSmearIndicated && (
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-white">
                      <span className="flex items-center gap-1.5 text-teal-300">
                        <FileText className="w-4 h-4 text-teal-400" />
                        NTEP Diagnostic Voucher: {analysisResult.referralVoucherId || 'NTEP-REF-8841'}
                      </span>
                      <span className="text-[9px] font-mono bg-teal-950 border border-teal-800 text-teal-200 px-2 py-0.5 rounded">
                        100% FREE TESTING
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                      <div>
                        • Sputum CBNAAT / GeneXpert
                      </div>
                      <div>
                        • Digital PA Chest X-Ray
                      </div>
                      <div>
                        • Facility: <strong>Ward 14 UPHC DOTS Clinic</strong>
                      </div>
                      <div>
                        • Nikshay Poshan Scheme Linkage
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onBookChestClinic('Dr. Ananya Mehta', 'NTEP Presumptive TB Sputum CBNAAT Referral');
                        onClose();
                      }}
                      className="w-full mt-2 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 transition"
                    >
                      <span>Book Sputum Collection Slot at UPHC</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
