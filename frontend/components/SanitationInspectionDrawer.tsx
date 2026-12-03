import React, { useState, useRef } from 'react';
import {
  X,
  Trash2,
  AlertTriangle,
  Camera,
  MapPin,
  CheckCircle2,
  RefreshCw,
  Clock,
  Layers,
  Wrench,
  Download,
  Upload,
  Send,
  Droplet,
  Building,
  ShieldAlert,
  Sliders,
  Check
} from 'lucide-react';
import {
  SanitationWorkOrder,
  SanitationHazardType,
  SanitationUrgency,
  WardGisData
} from '../types';

interface SanitationInspectionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wards: WardGisData[];
  workOrders: SanitationWorkOrder[];
  onSaveWorkOrder: (order: SanitationWorkOrder) => void;
  isOnline: boolean;
}

export const SanitationInspectionDrawer: React.FC<SanitationInspectionDrawerProps> = ({
  isOpen,
  onClose,
  wards,
  workOrders,
  onSaveWorkOrder,
  isOnline
}) => {
  const [activeTab, setActiveTab] = useState<'new_inspection' | 'work_orders'>('new_inspection');

  // Form State
  const [wardId, setWardId] = useState<string>('WARD-14');
  const [hazardType, setHazardType] = useState<SanitationHazardType>('POTABLE_PIPE_CROSS_CONTAMINATION');
  const [hazardTitle, setHazardTitle] = useState<string>('Sewage Ingress into Municipal Drinking Water Supply Line');
  const [locationAddress, setLocationAddress] = useState<string>('Junction of Lane 4 & Main Distribution Line, Subhanpura West');
  const [urgency, setUrgency] = useState<SanitationUrgency>('EMERGENCY_24H');
  const [description, setBrokenPipeDesc] = useState<string>('Cracked 110mm PVC potable line running parallel to overflowing open sewage culvert. Strong fecal odor in tap water samples. High risk of immediate Vibrio/Giardia outbreak.');
  const [affectedHouseholds, setAffectedHouseholds] = useState<number>(45);
  const [assignedCell, setAssignedCell] = useState<string>('Municipal Water Works & Drainage Cell (Rapid Repair Squad)');

  // Geotagged Photo State
  const [stagedPhotoUrl, setStagedPhotoUrl] = useState<string | null>(null);
  const [latitude, setLatitude] = useState<number>(22.3148);
  const [longitude, setLongitude] = useState<number>(73.1708);
  const [isGpsLocating, setIsGpsLocating] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setStagedPhotoUrl(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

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
      { timeout: 7000 }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetWard = wards.find((w) => w.wardId === wardId) || wards[0];
    const orderId = 'WO-SAN-' + Math.floor(10000 + Math.random() * 90000);
    const inspectionId = 'INSP-ENV-' + Math.floor(1000 + Math.random() * 9000);

    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + (urgency === 'EMERGENCY_24H' ? 1 : urgency === 'HIGH_48H' ? 2 : 7));

    const newOrder: SanitationWorkOrder = {
      orderId,
      inspectionId,
      wardId,
      wardName: targetWard.name,
      locationAddress,
      hazardType,
      hazardTitle,
      urgency,
      description,
      photoUrl: stagedPhotoUrl || undefined,
      estimatedAffectedHouseholds: affectedHouseholds,
      waterborneOutbreakRisk: hazardType === 'POTABLE_PIPE_CROSS_CONTAMINATION' ? 'EXTREME' : hazardType === 'OPEN_SEWAGE_BREACH' ? 'HIGH' : 'MODERATE',
      assignedEngineeringCell: assignedCell,
      repairStatus: 'WORK_ORDER_DISPATCHED',
      recordedAt: new Date().toISOString(),
      targetResolutionDate: targetDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      latitude,
      longitude,
      mapCoords: {
        x: targetWard.center.x + (Math.random() * 30 - 15),
        y: targetWard.center.y + (Math.random() * 30 - 15)
      },
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_OFFLINE_SYNC',
      inspectorOfficerId: 'FIELD-INSP-409 (Solanki R.)'
    };

    onSaveWorkOrder(newOrder);
    setStagedPhotoUrl(null);
    setActiveTab('work_orders');
  };

  const handleExportJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(workOrders, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `sanitation_containment_work_orders_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  if (!isOpen) return null;

  const emergencyCount = workOrders.filter((w) => w.urgency === 'EMERGENCY_24H' && w.repairStatus !== 'RESOLVED_REPAIRED').length;
  const activeOrdersCount = workOrders.filter((w) => w.repairStatus !== 'RESOLVED_REPAIRED').length;

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col font-sans">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl">
              <Trash2 className="w-5 h-5 text-rose-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                Environmental Sanitation &amp; Work-Orders
              </h3>
              <p className="text-[11px] text-slate-400">
                Geotagged Garbage Dumps, Sewage Breaches &amp; Pipe Contamination Repair Orders
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close Sanitation Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Summary Pill Bar */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Total Logged</span>
            <span className="font-bold text-white font-mono text-sm">{workOrders.length}</span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">24h Emergency Repair</span>
            <span
              className={`font-bold font-mono text-sm ${
                emergencyCount > 0 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'
              }`}
            >
              {emergencyCount} CRITICAL
            </span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Active Work-Orders</span>
            <span className="font-bold text-amber-300 font-mono text-sm">{activeOrdersCount}</span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('new_inspection')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'new_inspection'
                ? 'bg-rose-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>New Geotagged Hazard</span>
          </button>
          <button
            onClick={() => setActiveTab('work_orders')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'work_orders'
                ? 'bg-indigo-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>Municipal Work-Orders ({workOrders.length})</span>
          </button>
        </div>
      </div>

      {/* Main Drawer Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
        {/* Tab 1: New Sanitation Hazard Inspection */}
        {activeTab === 'new_inspection' && (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Geotagged Camera Photo Upload Box */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                  <Camera className="w-4 h-4 text-teal-400" />
                  Geotagged Hazard Photo &amp; Location Verification
                </span>
                <span className="text-[10px] font-mono text-teal-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                  {latitude.toFixed(4)}°N, {longitude.toFixed(4)}°E
                </span>
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handlePhotoCapture}
              />

              {stagedPhotoUrl ? (
                <div className="relative rounded-lg overflow-hidden border border-slate-700 aspect-video bg-black">
                  <img
                    src={stagedPhotoUrl}
                    alt="Sanitation Hazard"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setStagedPhotoUrl(null)}
                    className="absolute top-2 right-2 bg-slate-950/80 hover:bg-rose-600 text-white p-1 rounded-lg text-xs"
                  >
                    Retake ✕
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-800 hover:border-teal-500/70 rounded-xl p-6 text-center space-y-2 cursor-pointer bg-slate-950 transition"
                >
                  <Camera className="w-8 h-8 text-slate-500 mx-auto" />
                  <div className="text-white font-bold text-xs">Take Field Photo or Upload Breach Snapshot</div>
                  <div className="text-[10px] text-slate-400">
                    Capture leaking drainage pipes, open culvert breaches, or uncollected garbage mounds
                  </div>
                </div>
              )}

              {/* Latch GPS Coordinates */}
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
                  <span>{isGpsLocating ? 'Locating...' : 'Refresh Field GPS'}</span>
                </button>
              </div>
            </div>

            {/* Hazard Specification & Classification */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Sanitation Hazard Classification
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Ward Location</label>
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

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Hazard Category</label>
                  <select
                    value={hazardType}
                    onChange={(e) => {
                      const val = e.target.value as SanitationHazardType;
                      setHazardType(val);
                      if (val === 'POTABLE_PIPE_CROSS_CONTAMINATION') {
                        setHazardTitle('Potable Water & Sewage Cross-Contamination Pipe Fracture');
                        setUrgency('EMERGENCY_24H');
                      } else if (val === 'OPEN_SEWAGE_BREACH') {
                        setHazardTitle('Open Sewage Culvert Overflow & Overflow into Residential Lane');
                        setUrgency('HIGH_48H');
                      } else {
                        setHazardTitle('Uncollected Solid Waste Heap & Garbage Mound with Fly Breeding');
                        setUrgency('ROUTINE_7D');
                      }
                    }}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-semibold"
                  >
                    <option value="POTABLE_PIPE_CROSS_CONTAMINATION">🚨 Drinking Pipe &amp; Sewage Cross-Contamination</option>
                    <option value="OPEN_SEWAGE_BREACH">⚠️ Open Sewage Breach / Drain Overflow</option>
                    <option value="OVERFLOWING_GARBAGE_HEAP">🗑️ Overflowing Uncollected Garbage Mound</option>
                    <option value="STAGNANT_CESSPOOL">🦟 Stagnant Contaminated Water Cesspool</option>
                    <option value="INDUSTRIAL_EFFLUENT_LEAK">🏭 Illegal Industrial Effluent Runoff</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Hazard Title / Summary</label>
                <input
                  type="text"
                  required
                  value={hazardTitle}
                  onChange={(e) => setHazardTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Street Landmark / Address</label>
                <input
                  type="text"
                  required
                  value={locationAddress}
                  onChange={(e) => setLocationAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Repair Urgency SLA</label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-bold"
                  >
                    <option value="EMERGENCY_24H">🚨 24-HOUR EMERGENCY (Outbreak Threat)</option>
                    <option value="HIGH_48H">⚡ 48-Hour Priority Containment</option>
                    <option value="ROUTINE_7D">📦 7-Day Municipal Routine Resolution</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Estimated Affected Households</label>
                  <input
                    type="number"
                    min="1"
                    max="5000"
                    value={affectedHouseholds}
                    onChange={(e) => setAffectedHouseholds(parseInt(e.target.value) || 10)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Detailed Technical Inspection Notes</label>
                <textarea
                  value={description}
                  onChange={(e) => setBrokenPipeDesc(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs leading-relaxed"
                  placeholder="Detail pipe diameter, proximity to drinking borewells, fecal smell, visible effluent..."
                />
              </div>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Routing Municipal Engineering Cell</label>
                <select
                  value={assignedCell}
                  onChange={(e) => setAssignedCell(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                >
                  <option value="Municipal Water Works & Drainage Cell (Rapid Repair Squad)">Municipal Water Works &amp; Drainage Cell (Rapid Repair Squad)</option>
                  <option value="Solid Waste Management & Sanitation Department">Solid Waste Management &amp; Sanitation Department</option>
                  <option value="Public Health Environmental Hygiene Cell">Public Health Environmental Hygiene Cell</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40"
            >
              <Wrench className="w-4 h-4" />
              <span>Generate Municipal Work-Order &amp; Plot on Ward GIS Map</span>
            </button>
          </form>
        )}

        {/* Tab 2: Municipal Work-Orders List */}
        {activeTab === 'work_orders' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold uppercase tracking-wider text-[11px]">
                Active Municipal Containment Work-Orders ({workOrders.length})
              </span>
              <button
                onClick={handleExportJson}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] px-2.5 py-1 rounded border border-slate-700 flex items-center gap-1 transition"
              >
                <Download className="w-3 h-3" />
                <span>Export Audit JSON</span>
              </button>
            </div>

            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {workOrders.length === 0 ? (
                <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No active sanitation work-orders recorded. Log a geotagged hazard.
                </div>
              ) : (
                workOrders.map((wo) => {
                  const isEmergency = wo.urgency === 'EMERGENCY_24H';

                  return (
                    <div
                      key={wo.orderId}
                      className={`rounded-xl border p-3.5 space-y-2.5 ${
                        isEmergency
                          ? 'bg-rose-950/60 border-rose-600 shadow-sm'
                          : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white text-xs">{wo.orderId}</span>
                            <span
                              className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                                isEmergency
                                  ? 'bg-rose-600 text-white animate-pulse'
                                  : 'bg-amber-950 text-amber-300 border border-amber-800'
                              }`}
                            >
                              {wo.urgency.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <div className="font-bold text-white text-xs mt-0.5">{wo.hazardTitle}</div>
                          <div className="text-[10px] text-slate-400">{wo.locationAddress} • {wo.wardName}</div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-teal-300">
                            {wo.repairStatus.replace(/_/g, ' ')}
                          </span>
                          <span className="text-[9px] text-slate-400 block mt-1 font-mono">
                            Target SLA: {wo.targetResolutionDate}
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-300 leading-snug">{wo.description}</p>

                      <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800/80 text-[10px] flex items-center justify-between text-slate-400 font-mono">
                        <span>Assigned: {wo.assignedEngineeringCell}</span>
                        <span>Population: ~{wo.estimatedAffectedHouseholds} homes</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
