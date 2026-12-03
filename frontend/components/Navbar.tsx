import React from 'react';
import {
  Shield,
  UserCheck,
  Stethoscope,
  Wifi,
  WifiOff,
  Scan,
  Activity,
  Pill,
  Baby,
  QrCode
} from 'lucide-react';
import { PersonaType, VernacularLang } from '../types';

interface NavbarProps {
  currentPersona: PersonaType;
  setPersona: (p: PersonaType) => void;
  lang: VernacularLang;
  setLang: (l: VernacularLang) => void;
  toggleWaterInspection: () => void;
  toggleFaceScan: () => void;
  toggleNcdReporting: () => void;
  toggleMedicineStock: () => void;
  toggleImmunization: () => void;
  toggleAbhaScanner: () => void;
  toggleAcousticCough: () => void;
  queueCount: number;
  isOnline: boolean;
  pendingSyncCount: number;
  lowStockCount?: number;
  overdueVaccineCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPersona,
  setPersona,
  lang,
  setLang,
  toggleWaterInspection,
  toggleFaceScan,
  toggleNcdReporting,
  toggleMedicineStock,
  toggleImmunization,
  toggleAbhaScanner,
  toggleAcousticCough,
  queueCount,
  isOnline,
  pendingSyncCount,
  lowStockCount = 0,
  overdueVaccineCount = 0
}) => {
  return (
    <header className="bg-slate-950 text-white px-4 md:px-6 py-3 shadow-md flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 sticky top-0 z-40">
      {/* Brand Label */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-600 to-emerald-400 flex items-center justify-center font-extrabold text-slate-950 text-lg shadow-inner shadow-teal-300">
          CH
        </div>
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-bold text-base tracking-tight flex items-center gap-1.5">
              CivicHealth AI
            </h1>

            {/* Offline / Online Network Indicator */}
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${
                isOnline
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-600/50'
                  : 'bg-amber-950 text-amber-300 border-amber-600 animate-pulse'
              }`}
              title={isOnline ? 'Online with Health Surveillance Gateway' : 'Offline Mode (Local Storage Synced)'}
            >
              {isOnline ? <Wifi className="w-3 h-3 text-emerald-400" /> : <WifiOff className="w-3 h-3 text-amber-400" />}
              <span>{isOnline ? 'Live' : 'Offline'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Dual Persona Switcher */}
      <div className="flex items-center bg-slate-900 p-1 rounded-lg border border-slate-700 shadow-inner">
        <button
          onClick={() => setPersona('citizen')}
          className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition flex items-center gap-1.5 ${
            currentPersona === 'citizen'
              ? 'bg-teal-600 text-white shadow'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Citizen Portal</span>
        </button>
        <button
          onClick={() => setPersona('frontline')}
          className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-medium transition flex items-center gap-2 ${
            currentPersona === 'frontline'
              ? 'bg-indigo-600 text-white shadow'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <Stethoscope className="w-4 h-4" />
          <span>Frontline Console</span>
          {queueCount > 0 && (
            <span className="bg-amber-400 text-slate-950 text-xs font-bold px-1.5 py-0.2 rounded-full">
              {queueCount}
            </span>
          )}
        </button>
      </div>

      {/* Action Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* ABHA Card QR Scanner Button */}
        <button
          onClick={toggleAbhaScanner}
          className="text-xs bg-sky-950 hover:bg-sky-900 text-sky-200 border border-sky-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition font-semibold"
          title="Scan ABHA Card QR, Verify PM-JAY & Auto-Fill Registry"
        >
          <QrCode className="w-3.5 h-3.5 text-sky-400" />
          <span>ABHA Scan</span>
        </button>

        {/* Acoustic Cough Screening Button */}
        <button
          onClick={toggleAcousticCough}
          className="text-xs bg-rose-950 hover:bg-rose-900 text-rose-200 border border-rose-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition font-semibold"
          title="Record & Analyze Cough Audio for TB / Respiratory Screening"
        >
          <Activity className="w-3.5 h-3.5 text-rose-400" />
          <span>Cough Scan</span>
        </button>

        {/* Maternal & Child Immunization Button */}
        <button
          onClick={toggleImmunization}
          className="text-xs bg-purple-950 hover:bg-purple-900 text-purple-200 border border-purple-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition font-semibold"
          title="Open Maternal Td & Infant Immunization Register with Overdue Alerts"
        >
          <Baby className="w-3.5 h-3.5 text-purple-400" />
          <span>Vaccines</span>
          {overdueVaccineCount > 0 && (
            <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold animate-pulse">
              {overdueVaccineCount}
            </span>
          )}
        </button>

        {/* Offline Medicine Stock Tracker Button */}
        <button
          onClick={toggleMedicineStock}
          className="text-xs bg-amber-950 hover:bg-amber-900 text-amber-200 border border-amber-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition font-semibold"
          title="Open Offline Medicine Stock Tracker & Refill Dispatch"
        >
          <Pill className="w-3.5 h-3.5 text-amber-400" />
          <span>Med Stock</span>
          {lowStockCount > 0 && (
            <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-bold">
              {lowStockCount}
            </span>
          )}
        </button>

        {/* Face Health Scan Button */}
        <button
          onClick={toggleFaceScan}
          className="text-xs bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/40 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition font-semibold"
          title="Open Camera Face Scan for Facial Diseases & Eyelid Anemia"
        >
          <Scan className="w-3.5 h-3.5 text-teal-400" />
          <span>Face Scan</span>
        </button>

        {/* NCD & Prescription Reporting Button */}
        <button
          onClick={toggleNcdReporting}
          className="text-xs bg-rose-950 hover:bg-rose-900 text-rose-200 border border-rose-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition font-semibold"
          title="Open Blood Pressure, Blood Sugar, Diabetes & Prescription Reporting"
        >
          <Activity className="w-3.5 h-3.5 text-rose-400" />
          <span>NCD &amp; Rx</span>
        </button>

        {/* Vernacular Language Selector */}
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value as VernacularLang)}
          aria-label="Select Vernacular Language"
          className="text-xs bg-slate-900 border border-slate-700 text-slate-200 px-2.5 py-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
        >
          <option value="en-IN">English (India)</option>
          <option value="hi-IN">हिन्दी (Hindi)</option>
          <option value="gu-IN">ગુજરાતી (Gujarati)</option>
          <option value="mr-IN">मराठी (Marathi)</option>
          <option value="ta-IN">தமிழ் (Tamil)</option>
          <option value="bn-IN">বাংলা (Bengali)</option>
        </select>
      </div>
    </header>
  );
};
