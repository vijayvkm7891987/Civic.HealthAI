import React, { useState, useRef, useMemo } from 'react';
import {
  Stethoscope,
  Building2,
  Ambulance,
  MapPin,
  Calendar,
  Clock,
  Phone,
  Video,
  Send,
  Camera,
  X,
  AlertTriangle,
  CheckCircle2,
  Navigation,
  ExternalLink,
  ShieldAlert,
  Scan,
  Activity,
  Heart,
  Droplet,
  QrCode,
  Volume2,
  FileCheck2,
  Mic,
  MicOff,
  Sparkles,
  CalendarDays
} from 'lucide-react';
import { Doctor, HospitalFacility, AppointmentBooking, SlotItem, ChatMessage } from '../types';

interface CitizenPortalProps {
  doctors: Doctor[];
  hospitals: HospitalFacility[];
  bookings: AppointmentBooking[];
  slots: Record<string, SlotItem[]>;
  messages: ChatMessage[];
  onSendMessage: (text: string, image?: string) => void;
  onBookDirectSlot: (date: string, index: number, mode: string) => void;
  onCancelBooking: (bookingId: string) => void;
  onDispatchAmbulance: () => void;
  onOpenMap: (hospitalId: string) => void;
  selectedHospitalForMap: HospitalFacility | null;
  onCloseMap: () => void;
  onOpenFaceScan: () => void;
  onOpenNcdReporting: () => void;
  onOpenAbhaScanner?: () => void;
  onOpenAcousticCough?: () => void;
  // Voice Command Props
  isVoiceActive?: boolean;
  toggleContinuousVoice?: () => void;
  voiceStatus?: 'listening' | 'thinking' | 'speaking' | 'idle';
  previewTranscript?: string;
}

export const CitizenPortal: React.FC<CitizenPortalProps> = ({
  doctors,
  hospitals,
  bookings,
  slots,
  messages,
  onSendMessage,
  onBookDirectSlot,
  onCancelBooking,
  onDispatchAmbulance,
  onOpenMap,
  selectedHospitalForMap,
  onCloseMap,
  onOpenFaceScan,
  onOpenNcdReporting,
  onOpenAbhaScanner,
  onOpenAcousticCough,
  isVoiceActive = false,
  toggleContinuousVoice,
  voiceStatus = 'idle',
  previewTranscript = ''
}) => {
  const [activeTab, setActiveTab] = useState<'doctors' | 'hospitals' | 'ambulance'>('doctors');
  const [slotMode, setSlotMode] = useState<string>('Physical OPD Visit');

  // Calendar & Time Selector State
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1); // default to tomorrow
    return d.toISOString().slice(0, 10);
  });
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('10:00 AM');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(doctors[0]?.id || 'DOC-101');

  const [inputText, setInputText] = useState<string>('');
  const [stagedImage, setStagedImage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setStagedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() && !stagedImage) return;
    onSendMessage(inputText.trim(), stagedImage || undefined);
    setInputText('');
    setStagedImage(null);
  };

  // Convert calendar date to friendly string (e.g. "Tomorrow, Dec 3" or formatted date)
  const formattedSelectedDate = useMemo(() => {
    try {
      const [y, m, d] = selectedCalendarDate.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      return dateObj.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return selectedCalendarDate;
    }
  }, [selectedCalendarDate]);

  // Standard slot options for calendar selection
  const standardTimeSlots = useMemo(() => [
    { time: '09:00 AM', period: 'Morning OPD', status: 'OPEN' },
    { time: '10:00 AM', period: 'Morning OPD', status: 'OPEN' },
    { time: '11:15 AM', period: 'Morning OPD', status: 'LIMITED' },
    { time: '12:30 PM', period: 'Fever Clinic', status: 'OPEN' },
    { time: '02:30 PM', period: 'Afternoon / Tele', status: 'OPEN' },
    { time: '04:00 PM', period: 'Afternoon / Tele', status: 'OPEN' },
    { time: '05:30 PM', period: 'Evening Teleconsult', status: 'LIMITED' }
  ], []);

  const handleBookFromCalendar = () => {
    const docObj = doctors.find((d) => d.id === selectedDoctorId) || doctors[0];
    onSendMessage(`I want to book a ${slotMode} with ${docObj.name} on ${formattedSelectedDate} at ${selectedTimeSlot}.`);
  };

  const activeBookings = bookings.filter((b) => b.status === 'CONFIRMED');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Care Directory, Calendar Slot Explorer & Active Bookings (5 cols) */}
      <div className="lg:col-span-5 space-y-4">
        {/* Rapid Diagnostic & Health ID Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            onClick={onOpenAbhaScanner}
            className="p-2.5 rounded-xl bg-gradient-to-br from-sky-950 to-slate-900 border border-sky-600/50 hover:border-sky-400 text-left transition shadow-sm group"
          >
            <div className="flex items-center justify-between mb-1">
              <QrCode className="w-4 h-4 text-sky-400 group-hover:scale-110 transition-transform" />
              <span className="text-[8px] font-bold bg-sky-500/20 text-sky-300 px-1 py-0.2 rounded font-mono">
                PM-JAY
              </span>
            </div>
            <div className="font-bold text-[11px] text-white">ABHA Scan</div>
            <div className="text-[9px] text-sky-200/80 truncate">Ayushman Bharat ID</div>
          </button>

          <button
            onClick={onOpenAcousticCough}
            className="p-2.5 rounded-xl bg-gradient-to-br from-rose-950 to-slate-900 border border-rose-600/50 hover:border-rose-400 text-left transition shadow-sm group"
          >
            <div className="flex items-center justify-between mb-1">
              <Activity className="w-4 h-4 text-rose-400 group-hover:scale-110 transition-transform" />
              <span className="text-[8px] font-bold bg-rose-500/20 text-rose-300 px-1 py-0.2 rounded font-mono">
                TB / ARI
              </span>
            </div>
            <div className="font-bold text-[11px] text-white">Cough Scan</div>
            <div className="text-[9px] text-rose-200/80 truncate">Audio Sputum Triage</div>
          </button>

          <button
            onClick={onOpenFaceScan}
            className="p-2.5 rounded-xl bg-gradient-to-br from-teal-950 to-slate-900 border border-teal-600/50 hover:border-teal-400 text-left transition shadow-sm group"
          >
            <div className="flex items-center justify-between mb-1">
              <Scan className="w-4 h-4 text-teal-400 group-hover:scale-110 transition-transform" />
              <span className="text-[8px] font-bold bg-teal-500/20 text-teal-300 px-1 py-0.2 rounded font-mono">
                ORAL / PALLOR
              </span>
            </div>
            <div className="font-bold text-[11px] text-white">Face &amp; Mouth</div>
            <div className="text-[9px] text-teal-200/80 truncate">Leukoplakia &amp; Hb</div>
          </button>

          <button
            onClick={onOpenNcdReporting}
            className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-950 to-slate-900 border border-indigo-600/50 hover:border-indigo-400 text-left transition shadow-sm group"
          >
            <div className="flex items-center justify-between mb-1">
              <Heart className="w-4 h-4 text-indigo-400 group-hover:scale-110 transition-transform" />
              <span className="text-[8px] font-bold bg-indigo-500/20 text-indigo-300 px-1 py-0.2 rounded font-mono">
                BP/SUGAR
              </span>
            </div>
            <div className="font-bold text-[11px] text-white">NCD &amp; Rx</div>
            <div className="text-[9px] text-indigo-200/80 truncate">Prescription OCR</div>
          </button>
        </div>

        {/* 1. Care Directory */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
              <Stethoscope className="w-3.5 h-3.5 text-teal-600" />
              Nearby Care, Doctors &amp; Emergency
            </h2>
            <span className="text-[10px] font-semibold bg-teal-50 text-teal-700 px-2 py-0.5 rounded border border-teal-200">
              ABDM Verified
            </span>
          </div>

          {/* Directory Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg mb-3 text-xs font-medium">
            <button
              onClick={() => setActiveTab('doctors')}
              className={`py-1.5 rounded-md transition ${
                activeTab === 'doctors'
                  ? 'bg-white text-teal-900 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Doctors &amp; Tele
            </button>
            <button
              onClick={() => setActiveTab('hospitals')}
              className={`py-1.5 rounded-md transition ${
                activeTab === 'hospitals'
                  ? 'bg-white text-teal-900 shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hospitals &amp; GPS
            </button>
            <button
              onClick={() => setActiveTab('ambulance')}
              className={`py-1.5 rounded-md transition ${
                activeTab === 'ambulance'
                  ? 'bg-rose-600 text-white font-bold shadow-sm'
                  : 'text-rose-700 hover:bg-rose-50'
              }`}
            >
              🚑 108 ALS
            </button>
          </div>

          {/* Panel: Doctors */}
          {activeTab === 'doctors' && (
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {doctors.map((doc) => (
                <div key={doc.id} className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/70 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{doc.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {doc.facility} • <span className="text-teal-700 font-semibold">{doc.nextSlot}</span>
                      </div>
                    </div>
                    <span className="text-[10px] bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-semibold shrink-0">
                      {doc.fee}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <a
                      href={`tel:${doc.phone}`}
                      className="text-[11px] bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 px-2 py-1 rounded font-medium inline-flex items-center gap-1"
                    >
                      <Phone className="w-3 h-3 text-slate-500" />
                      {doc.phone}
                    </a>
                    {doc.modes.includes('Physical OPD') && (
                      <button
                        onClick={() => {
                          setSelectedDoctorId(doc.id);
                          setSlotMode('Physical OPD Visit');
                          onSendMessage(`I want to book an in-person Physical OPD visit with ${doc.name}`);
                        }}
                        className="text-[11px] bg-teal-600 hover:bg-teal-700 text-white px-2 py-1 rounded font-medium"
                      >
                        Book OPD
                      </button>
                    )}
                    {doc.modes.some((m) => m.includes('Teleconsultation')) && (
                      <button
                        onClick={() => {
                          setSelectedDoctorId(doc.id);
                          setSlotMode('Teleconsultation (Video/Audio)');
                          onSendMessage(`Connect me with ${doc.name} for video teleconsultation`);
                        }}
                        className="text-[11px] bg-indigo-600 hover:bg-indigo-700 text-white px-2 py-1 rounded font-medium inline-flex items-center gap-1"
                      >
                        <Video className="w-3 h-3" />
                        Teleconsult
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Panel: Hospitals */}
          {activeTab === 'hospitals' && (
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {hospitals.map((hosp) => (
                <div key={hosp.id} className="border border-slate-200 rounded-lg p-2.5 bg-slate-50/70 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">{hosp.name}</div>
                      <div className="text-[11px] text-slate-500">{hosp.type}</div>
                      <div className="text-[11px] text-sky-700 font-medium">
                        {hosp.distance} away • ETA {hosp.eta}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <button
                      onClick={() => onOpenMap(hosp.id)}
                      className="text-[11px] bg-sky-600 hover:bg-sky-700 text-white px-2.5 py-1 rounded font-semibold inline-flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3" /> Guided Map
                    </button>
                    <a
                      href={`tel:${hosp.phone}`}
                      className="text-[11px] bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 px-2 py-1 rounded font-medium inline-flex items-center gap-1"
                    >
                      <Phone className="w-3 h-3 text-slate-500" /> {hosp.phone}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Panel: Ambulance */}
          {activeTab === 'ambulance' && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-xs space-y-2">
              <div className="font-bold text-rose-900 flex items-center justify-between">
                <span>24x7 Emergency Ambulance (108 / ALS)</span>
                <span className="bg-rose-600 text-white text-[10px] px-2 py-0.5 rounded font-bold animate-pulse">
                  PRIORITY GPS
                </span>
              </div>
              <p className="text-rose-800">
                Nearest Advanced Life Support Unit: <strong>AMB-GJ06-108</strong> stationed 1.4 km away (ETA: <strong>6 mins</strong>).
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <a
                  href="tel:108"
                  className="bg-rose-600 hover:bg-rose-700 text-white font-semibold px-3 py-1.5 rounded-md text-xs inline-flex items-center gap-1"
                >
                  <Phone className="w-3.5 h-3.5" /> Call 108 Toll-Free
                </a>
                <button
                  onClick={onDispatchAmbulance}
                  className="bg-slate-900 hover:bg-slate-800 text-white font-semibold px-3 py-1.5 rounded-md text-xs inline-flex items-center gap-1"
                >
                  <Ambulance className="w-3.5 h-3.5 text-rose-400" /> Dispatch via GPS
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 2. Interactive Calendar & Slot Explorer (OPD & Teleconsult) */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-teal-600" />
              Slot Explorer (OPD &amp; Teleconsult)
            </h2>
            <span className="text-[10px] font-mono text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 font-bold">
              Interactive Calendar
            </span>
          </div>

          {/* Mode & Doctor Selector */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Consultation Mode</label>
              <select
                value={slotMode}
                onChange={(e) => setSlotMode(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-slate-50 font-medium"
              >
                <option value="Physical OPD Visit">🏥 Physical OPD Visit</option>
                <option value="Teleconsultation (Video/Audio)">📱 Teleconsultation</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] font-semibold text-slate-500 block mb-0.5">Preferred Physician</label>
              <select
                value={selectedDoctorId}
                onChange={(e) => setSelectedDoctorId(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-slate-50 font-medium truncate"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name.split(' (')[0]} ({d.specialty})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Interactive Calendar Date Picker & Quick Day Pills */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-1">
                <Calendar className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <label className="text-[11px] font-bold text-slate-700">Select Date:</label>
                <input
                  type="date"
                  min={todayStr}
                  value={selectedCalendarDate}
                  onChange={(e) => setSelectedCalendarDate(e.target.value)}
                  className="bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              {/* Quick Pills */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedCalendarDate(todayStr)}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded transition ${
                    selectedCalendarDate === todayStr ? 'bg-teal-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date();
                    d.setDate(d.getDate() + 1);
                    setSelectedCalendarDate(d.toISOString().slice(0, 10));
                  }}
                  className={`px-2 py-0.5 text-[10px] font-bold rounded transition ${
                    selectedCalendarDate !== todayStr ? 'bg-teal-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  Tomorrow
                </button>
              </div>
            </div>

            {/* Time Slot Selection Grid */}
            <div>
              <span className="text-[10px] font-semibold text-slate-500 uppercase block mb-1">
                Available Times on {formattedSelectedDate}:
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                {standardTimeSlots.map((slot) => {
                  const isSelected = selectedTimeSlot === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => setSelectedTimeSlot(slot.time)}
                      className={`p-1.5 rounded-lg border text-center transition ${
                        isSelected
                          ? 'bg-teal-600 text-white border-teal-600 font-bold shadow-sm'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-teal-300'
                      }`}
                    >
                      <div className="text-[11px] font-mono leading-none">{slot.time}</div>
                      <div className={`text-[9px] mt-0.5 ${isSelected ? 'text-teal-100' : 'text-slate-400'}`}>
                        {slot.status}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Book Slot Button */}
          <button
            type="button"
            onClick={handleBookFromCalendar}
            className="w-full py-2 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-xs transition flex items-center justify-center gap-1.5 shadow"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Confirm Booking for {formattedSelectedDate} at {selectedTimeSlot}</span>
          </button>
        </div>

        {/* 3. Active Bookings */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Active Bookings
            </h2>
            <span className="text-[11px] bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded-full">
              {activeBookings.length} Active
            </span>
          </div>

          <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
            {bookings.length === 0 ? (
              <div className="text-xs text-slate-400 text-center py-3">No bookings yet.</div>
            ) : (
              bookings.map((b) => {
                const isCancelled = b.status === 'CANCELLED';
                return (
                  <div
                    key={b.bookingId}
                    className={`border rounded-lg p-2.5 flex items-center justify-between gap-2 text-xs ${
                      isCancelled
                        ? 'border-slate-200 bg-slate-50 opacity-60'
                        : 'border-teal-200 bg-teal-50/40'
                    }`}
                  >
                    <div>
                      <div className={`font-bold ${isCancelled ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {b.bookingId} • {b.mode}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {b.doctor} • {b.date} at {b.time}
                      </div>
                    </div>
                    {!isCancelled && (
                      <button
                        onClick={() => onCancelBooking(b.bookingId)}
                        className="text-[11px] bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 px-2.5 py-1 rounded font-semibold shrink-0"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Right Column: Multimodal Assistant & Guided GPS Map Preview */}
      <div className="lg:col-span-7 flex flex-col gap-4">
        {/* Guided Map Preview Card */}
        {selectedHospitalForMap && (
          <div className="bg-white rounded-xl shadow-sm border border-sky-300 overflow-hidden">
            <div className="bg-sky-950 text-white px-4 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Navigation className="w-4 h-4 text-sky-400" />
                <span>Live GPS Route to {selectedHospitalForMap.name}</span>
              </div>
              <button onClick={onCloseMap} className="text-xs text-sky-300 hover:text-white flex items-center gap-1">
                Close Map <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3.5 bg-sky-50/70 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-7 space-y-1.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-600 text-white font-bold px-2 py-0.5 rounded text-[11px]">
                    {selectedHospitalForMap.eta} ({selectedHospitalForMap.distance})
                  </span>
                  <span className="text-slate-700 font-medium truncate">{selectedHospitalForMap.address}</span>
                </div>
                <ol className="list-decimal pl-4 text-[11px] text-slate-700 space-y-0.5">
                  {selectedHospitalForMap.steps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}

        {/* Chat & Multimodal Assistant Panel */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[560px]">
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50/50">
            <div>
              <h2 className="font-bold text-slate-800 text-sm flex items-center gap-1.5">
                CivicHealth Care Navigation &amp; Triage Assistant
              </h2>
              <p className="text-[11px] text-slate-500">
                ABDM Privacy Shield • Hands-Free Voice Commands • ABHA Scan • Cough Screening • Oral Precancer
              </p>
            </div>
            <div className="flex gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={onOpenFaceScan}
                className="text-[10px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 px-2 py-1 rounded font-medium flex items-center gap-1"
              >
                <FileCheck2 className="w-3 h-3 text-amber-700" /> Oral Precancer
              </button>
              <button
                type="button"
                onClick={onOpenAbhaScanner}
                className="text-[10px] bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 px-2 py-1 rounded font-medium flex items-center gap-1"
              >
                <QrCode className="w-3 h-3 text-sky-700" /> ABHA Scan
              </button>
              <button
                type="button"
                onClick={onOpenAcousticCough}
                className="text-[10px] bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200 px-2 py-1 rounded font-medium flex items-center gap-1"
              >
                <Activity className="w-3 h-3 text-rose-700" /> Cough Scan
              </button>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/40">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start gap-2.5 max-w-2xl'}`}>
                  {!isUser && (
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 text-white shadow-sm ${
                        msg.isOfficer ? 'bg-amber-600' : 'bg-teal-600'
                      }`}
                    >
                      {msg.isOfficer ? 'OFF' : 'AI'}
                    </div>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-xs shadow-sm leading-relaxed ${
                      isUser
                        ? 'bg-slate-900 text-white rounded-tr-none max-w-lg'
                        : msg.isOfficer
                        ? 'bg-amber-50 border border-amber-300 text-amber-950 rounded-tl-none'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                    }`}
                  >
                    {msg.imagePreview && (
                      <img
                        src={msg.imagePreview}
                        alt="User Upload"
                        className="max-h-40 rounded-lg mb-2 object-cover border border-slate-300"
                      />
                    )}
                    <p className="whitespace-pre-line">{msg.text}</p>
                    {msg.metaBadge && (
                      <span className="inline-block mt-1 text-[10px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-1.5 py-0.2 rounded">
                        {msg.metaBadge}
                      </span>
                    )}
                    <div className="text-[9px] text-slate-400 mt-1 text-right">{msg.timestamp}</div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Staged Image Preview Strip */}
          {stagedImage && (
            <div className="px-4 py-2 bg-teal-50 border-t border-teal-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img src={stagedImage} alt="Preview" className="w-10 h-10 object-cover rounded border border-teal-400" />
                <span className="text-xs text-teal-900 font-semibold">Image staged for Gemini Multimodal Vision</span>
              </div>
              <button
                type="button"
                onClick={() => setStagedImage(null)}
                className="text-xs text-rose-600 font-bold hover:underline"
              >
                Remove ✕
              </button>
            </div>
          )}

          {/* Continuous Voice Live Indicator & Transcript Preview directly above input */}
          {isVoiceActive && (
            <div className="px-3 py-1.5 bg-emerald-950/90 border-t border-emerald-700 text-emerald-200 text-[11px] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span className="font-bold text-emerald-300">
                  {voiceStatus === 'listening' ? 'Listening to speech...' : voiceStatus === 'speaking' ? 'Agent speaking...' : 'Voice Active'}
                </span>
                <span className="text-emerald-100/90 italic truncate max-w-sm">
                  {previewTranscript || 'Speak naturally — say e.g. "Book appointment tomorrow" or describe symptoms...'}
                </span>
              </div>
              <button
                type="button"
                onClick={toggleContinuousVoice}
                className="text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700"
              >
                Stop Voice
              </button>
            </div>
          )}

          {/* Input & Upload Form with Voice Command Button right near the Capture/Camera Icon */}
          <form onSubmit={handleFormSubmit} className="p-3 border-t border-slate-200 bg-white rounded-b-xl flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
            />

            {/* 1. Camera / Capture Button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Capture / Upload prescription, report or symptom image"
              className="p-2.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 transition shrink-0"
            >
              <Camera className="w-4 h-4" />
            </button>

            {/* 2. Voice Command Microphone Button (Shifted from top to right next to capture icon) */}
            <button
              type="button"
              onClick={toggleContinuousVoice}
              title={isVoiceActive ? 'Stop Voice Recording' : 'Start Voice Command (Speak your message)'}
              className={`p-2.5 rounded-lg border transition shrink-0 flex items-center justify-center ${
                isVoiceActive
                  ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-600 pulse-active'
                  : 'border-slate-300 hover:bg-teal-50 hover:text-teal-700 text-slate-700 bg-white'
              }`}
            >
              {isVoiceActive ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-teal-600" />}
            </button>

            {/* 3. Text Message Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isVoiceActive ? 'Voice active... you can also type here...' : "Type or click mic to speak symptoms, doctor booking, or 'Cancel APT-...'"}
              className="flex-1 border border-slate-300 rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
            />

            {/* 4. Send Message Button */}
            <button
              type="submit"
              className="bg-teal-600 hover:bg-teal-700 text-white font-semibold px-4 py-2 rounded-lg text-xs transition shrink-0 flex items-center gap-1.5"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
