import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  QrCode,
  Camera,
  CheckCircle2,
  ShieldCheck,
  RefreshCw,
  Upload,
  UserCheck,
  CreditCard,
  FileText,
  Sparkles,
  ArrowRight,
  ExternalLink,
  ShieldAlert,
  Building,
  Check
} from 'lucide-react';
import { AbhaScannedCitizenProfile } from '../types';

interface AbhaScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAutoFillCitizenProfile: (profile: AbhaScannedCitizenProfile) => void;
}

export const AbhaScannerModal: React.FC<AbhaScannerModalProps> = ({
  isOpen,
  onClose,
  onAutoFillCitizenProfile
}) => {
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scannedProfile, setScannedProfile] = useState<AbhaScannedCitizenProfile | null>(null);
  const [consentGranted, setConsentGranted] = useState<boolean>(true);
  const [autoFillSuccess, setAutoFillSuccess] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mockPrebuiltProfiles: AbhaScannedCitizenProfile[] = [
    {
      abhaNumber: '14-4109-8821-3341',
      abhaAddress: 'rameshwar.patel@abdm',
      fullName: 'Rameshwar B. Patel',
      gender: 'Male',
      dob: '1970-04-12',
      age: 56,
      mobile: '+91-98240-55123',
      state: 'Gujarat',
      district: 'Vadodara',
      address: 'House 14, Sector 3, Near Subhanpura North Tank, Ward 14',
      pincode: '390023',
      pmjayStatus: 'ACTIVE_COVERED',
      pmjayFamilyCardId: 'PMJAY-GJ-7781029',
      annualCoverageAmount: 500000,
      consentArtifactId: 'ABDM-CONSENT-' + Math.floor(10000 + Math.random() * 90000),
      linkedDate: new Date().toLocaleDateString('en-IN')
    },
    {
      abhaNumber: '91-7201-9944-1209',
      abhaAddress: 'kavita.solanki@abdm',
      fullName: 'Kavita Rajesh Solanki',
      gender: 'Female',
      dob: '1997-09-18',
      age: 29,
      mobile: '+91-97250-88412',
      state: 'Gujarat',
      district: 'Vadodara',
      address: 'Tenement 4, Lane 2, Subhanpura West, Ward 14',
      pincode: '390023',
      pmjayStatus: 'ACTIVE_COVERED',
      pmjayFamilyCardId: 'PMJAY-GJ-9941031',
      annualCoverageAmount: 500000,
      consentArtifactId: 'ABDM-CONSENT-' + Math.floor(10000 + Math.random() * 90000),
      linkedDate: new Date().toLocaleDateString('en-IN')
    }
  ];

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.warn('Camera error for ABHA QR:', err);
      setCameraError('Camera unavailable. You can simulate instant QR scanning or upload an ABHA card snapshot.');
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
      setScannedProfile(null);
      setAutoFillSuccess(null);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const simulateQrScan = (index: number = 0) => {
    setIsScanning(true);
    setTimeout(() => {
      const profile = mockPrebuiltProfiles[index % mockPrebuiltProfiles.length];
      setScannedProfile(profile);
      setIsScanning(false);
      stopCamera();
    }, 1200);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIsScanning(true);
      setTimeout(() => {
        simulateQrScan(1);
      }, 1000);
    }
  };

  const handleApplyAutoFill = () => {
    if (!scannedProfile) return;
    onAutoFillCitizenProfile(scannedProfile);
    setAutoFillSuccess(`Successfully auto-populated demographic record & verified Ayushman Bharat for ${scannedProfile.fullName}!`);
    setTimeout(() => {
      onClose();
    }, 1800);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-sm font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-sky-500/20 text-sky-300 border border-sky-500/30 rounded-xl">
              <QrCode className="w-5 h-5 text-sky-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                ABHA Card QR Scanner &amp; PM-JAY Verification
              </h3>
              <p className="text-[11px] text-slate-400">
                Ayushman Bharat Digital Mission (ABDM) • Instant Demographic Auto-Fill &amp; Consent Log
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close ABHA Scanner Modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
          {!scannedProfile ? (
            <div className="space-y-3">
              {/* Camera Scanner Viewfinder */}
              <div className="relative bg-slate-950 rounded-xl overflow-hidden border border-slate-800 aspect-video flex items-center justify-center">
                {isCameraActive ? (
                  <>
                    <video
                      ref={videoRef}
                      playsInline
                      autoPlay
                      muted
                      className="w-full h-full object-cover"
                    />
                    {/* Laser Target Box */}
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <div className="w-52 h-52 border-2 border-dashed border-sky-400/90 rounded-2xl relative flex items-center justify-center bg-sky-950/20 backdrop-blur-[1px]">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent animate-scan-line" />
                        <span className="text-[10px] text-sky-200 bg-slate-950/80 px-2 py-0.5 rounded font-mono uppercase tracking-wider absolute bottom-2">
                          Align ABHA QR Code Here
                        </span>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center p-6 space-y-2 text-slate-400">
                    <QrCode className="w-12 h-12 text-slate-600 mx-auto" />
                    <p>{cameraError || 'Camera inactive.'}</p>
                  </div>
                )}

                {isScanning && (
                  <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col items-center justify-center gap-3 text-white">
                    <RefreshCw className="w-8 h-8 text-sky-400 animate-spin" />
                    <div className="text-center">
                      <div className="font-bold text-xs">Extracting ABHA Demographic Payload...</div>
                      <div className="text-[11px] text-sky-300">
                        Verifying active PM-JAY Ayushman insurance coverage
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons: Simulate Scan / Upload Image */}
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Card Image</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => simulateQrScan(0)}
                    disabled={isScanning}
                    className="bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-lg text-xs transition flex items-center gap-1.5 shadow"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Scan Sample ABHA 1 (Patel)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => simulateQrScan(1)}
                    disabled={isScanning}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold px-4 py-2 rounded-lg text-xs transition flex items-center gap-1.5 shadow"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Scan Sample ABHA 2 (Solanki)</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Scanned & Verified Profile Card */
            <div className="space-y-4">
              <div className="bg-slate-950 border border-sky-500/70 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-sky-600 to-indigo-500 text-white flex items-center justify-center font-bold text-sm">
                      {scannedProfile.fullName.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-white flex items-center gap-2">
                        {scannedProfile.fullName}
                      </h4>
                      <div className="text-[11px] text-sky-300 font-mono">
                        {scannedProfile.abhaAddress}
                      </div>
                    </div>
                  </div>

                  <span className="bg-emerald-950 text-emerald-300 border border-emerald-700 px-2.5 py-0.5 rounded text-[10px] font-bold font-mono flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    ABDM VERIFIED
                  </span>
                </div>

                {/* Identity & Demographics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-slate-900 p-3 rounded-lg border border-slate-800 text-[11px]">
                  <div>
                    <span className="text-slate-400 text-[10px] block">ABHA NUMBER</span>
                    <strong className="text-white font-mono">{scannedProfile.abhaNumber}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">DOB / AGE</span>
                    <strong className="text-white font-mono">{scannedProfile.dob} ({scannedProfile.age}y, {scannedProfile.gender})</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">MOBILE</span>
                    <strong className="text-white font-mono">{scannedProfile.mobile}</strong>
                  </div>
                  <div className="col-span-2 sm:col-span-3">
                    <span className="text-slate-400 text-[10px] block">REGISTERED ADDRESS</span>
                    <strong className="text-slate-200">{scannedProfile.address} ({scannedProfile.pincode})</strong>
                  </div>
                </div>

                {/* Ayushman Bharat (PM-JAY) Live Insurance Badge */}
                <div className="bg-gradient-to-r from-emerald-950/80 to-slate-900 border border-emerald-700/80 rounded-lg p-3 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <CreditCard className="w-4 h-4 text-emerald-400" />
                      Ayushman Bharat PM-JAY Coverage Verified
                    </div>
                    <div className="text-[10px] text-slate-300">
                      Card ID: <span className="font-mono text-white">{scannedProfile.pmjayFamilyCardId}</span> • Annual Assurance Limit: ₹5,00,000 / Family
                    </div>
                  </div>
                  <span className="bg-emerald-600 text-white font-bold text-[10px] px-2 py-1 rounded">
                    ELIGIBLE (BIS ACTIVE)
                  </span>
                </div>

                {/* Digital Consent Checkbox */}
                <label className="flex items-center gap-2 cursor-pointer bg-slate-900/60 p-2 rounded border border-slate-800 text-[11px] text-slate-300">
                  <input
                    type="checkbox"
                    checked={consentGranted}
                    onChange={(e) => setConsentGranted(e.target.checked)}
                    className="rounded text-sky-500 bg-slate-950 border-slate-700"
                  />
                  <span>
                    Explicit Citizen Digital Consent logged under artifact <strong>{scannedProfile.consentArtifactId}</strong> (HIP/HIU auto-linking).
                  </span>
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setScannedProfile(null);
                    startCamera();
                  }}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Scan Another Card</span>
                </button>

                <button
                  type="button"
                  onClick={handleApplyAutoFill}
                  disabled={!consentGranted}
                  className="flex-1 py-2.5 px-4 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-sky-950/40"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Auto-Fill Demographics into Field Registry</span>
                </button>
              </div>

              {autoFillSuccess && (
                <div className="bg-emerald-950/80 border border-emerald-700 p-2.5 rounded-lg text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{autoFillSuccess}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
