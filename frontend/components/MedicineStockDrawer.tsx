import React, { useState } from 'react';
import {
  X,
  Pill,
  AlertTriangle,
  Plus,
  Minus,
  RefreshCw,
  Truck,
  CheckCircle2,
  Clock,
  History,
  Download,
  ShieldAlert,
  Send,
  Droplet,
  Heart,
  PackageCheck,
  Calendar,
  Layers,
  Baby
} from 'lucide-react';
import { MedicineStockItem, EmergencyRefillRequest } from '../types';

interface MedicineStockDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  medicineStock: MedicineStockItem[];
  onUpdateStock: (medicineId: string, newStockLevel: number) => void;
  refillRequests: EmergencyRefillRequest[];
  onCreateRefillRequest: (request: EmergencyRefillRequest) => void;
  isOnline: boolean;
}

export const MedicineStockDrawer: React.FC<MedicineStockDrawerProps> = ({
  isOpen,
  onClose,
  medicineStock,
  onUpdateStock,
  refillRequests,
  onCreateRefillRequest,
  isOnline
}) => {
  const [activeTab, setActiveTab] = useState<'inventory_list' | 'refill_requisition' | 'dispatch_history'>('inventory_list');

  // Refill Form State
  const [selectedMedId, setSelectedMedId] = useState<string>('MED-IFA-RED');
  const [refillUnits, setRefillUnits] = useState<number>(30);
  const [urgency, setUrgency] = useState<'EMERGENCY' | 'HIGH' | 'ROUTINE'>('EMERGENCY');
  const [reason, setReason] = useState<string>('Maternal and adolescent conjunctival pallor screening identified moderate anemia cases requiring IFA replenishment.');

  if (!isOpen) return null;

  const selectedMed = medicineStock.find((m) => m.id === selectedMedId) || medicineStock[0];
  const lowStockItems = medicineStock.filter((m) => m.currentStock <= m.minimumThreshold);
  const totalUnitsTracked = medicineStock.reduce((acc, m) => acc + m.currentStock, 0);

  const handleRefillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const reqId = 'REQ-MED-' + Math.floor(1000 + Math.random() * 9000);
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newRequest: EmergencyRefillRequest = {
      requestId: reqId,
      wardId: 'WARD-14',
      wardName: 'Ward 14 (Subhanpura North)',
      requestedByOfficer: 'ASHA-W14-08 (Patel B.)',
      medicineId: selectedMed.id,
      medicineName: selectedMed.name,
      strength: selectedMed.strength,
      requestedUnits: refillUnits,
      packagingUnit: selectedMed.packagingUnit,
      urgency,
      reason,
      currentRemainingStock: selectedMed.currentStock,
      status: isOnline ? 'IN_TRANSIT' : 'PENDING_DISPATCH',
      requestedAt: nowTime,
      dispatchedAt: isOnline ? nowTime : undefined,
      etaMinutes: urgency === 'EMERGENCY' ? 20 : 60
    };

    onCreateRefillRequest(newRequest);
    setActiveTab('dispatch_history');
  };

  const handleExportJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(
        JSON.stringify(
          {
            inventoryTimestamp: new Date().toISOString(),
            stock: medicineStock,
            refillRequests: refillRequests
          },
          null,
          2
        )
      );
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `medicine_stock_audit_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col font-sans">
      {/* Drawer Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-xl">
              <Pill className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                Offline Medicine Stock &amp; Refill Dispatch
              </h3>
              <p className="text-[11px] text-slate-400">
                IFA Tablets (Anemia Mukt Bharat) • Metformin • Telmisartan • ORS Sachets • Halazone
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close medicine stock drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Summary Pill Bar */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Total Packs in Kit</span>
            <span className="font-bold text-white font-mono text-sm">{totalUnitsTracked}</span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Low Stock Alerts</span>
            <span
              className={`font-bold font-mono text-sm ${
                lowStockItems.length > 0 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'
              }`}
            >
              {lowStockItems.length}
            </span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Active Requisitions</span>
            <span className="font-bold text-amber-300 font-mono text-sm">{refillRequests.length}</span>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('inventory_list')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'inventory_list'
                ? 'bg-amber-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Field Supplies</span>
          </button>
          <button
            onClick={() => setActiveTab('refill_requisition')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'refill_requisition'
                ? 'bg-rose-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Request Refill</span>
          </button>
          <button
            onClick={() => setActiveTab('dispatch_history')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'dispatch_history'
                ? 'bg-teal-600 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Refill Orders ({refillRequests.length})</span>
          </button>
        </div>
      </div>

      {/* Main Drawer Content */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
        {/* Tab 1: Inventory List */}
        {activeTab === 'inventory_list' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold uppercase tracking-wider text-[11px]">
                Tracked Field Medicines &amp; IFA Supplies
              </span>
              <button
                onClick={handleExportJson}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] px-2.5 py-1 rounded border border-slate-700 flex items-center gap-1 transition"
              >
                <Download className="w-3 h-3" />
                <span>Export Audit</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {medicineStock.map((med) => {
                const isLow = med.currentStock <= med.minimumThreshold;
                const isCritical = med.currentStock <= Math.floor(med.minimumThreshold / 2);
                const isIfa = med.category === 'MATERNAL_ANEMIA_IFA';

                return (
                  <div
                    key={med.id}
                    className={`rounded-xl border p-3.5 space-y-2 transition ${
                      isCritical
                        ? 'bg-rose-950/60 border-rose-600/80 shadow-sm'
                        : isLow
                        ? 'bg-amber-950/40 border-amber-600/70 shadow-sm'
                        : isIfa
                        ? 'bg-indigo-950/30 border-indigo-700/60'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-xs">{med.name}</span>
                          <span className="font-mono text-[10px] text-teal-300 bg-slate-950 border border-slate-800 px-1.5 py-0.2 rounded">
                            {med.strength}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {med.packagingUnit} • Batch: <span className="font-mono text-slate-300">{med.batchNumber}</span> (Exp: {med.expiryDate})
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`font-mono text-base font-extrabold block ${
                            isCritical ? 'text-rose-400' : isLow ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {med.currentStock}
                        </span>
                        <span className="text-[9px] text-slate-500 font-mono">
                          Min Buffer: {med.minimumThreshold}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        {isLow ? (
                          <span className="text-[10px] text-rose-300 font-bold flex items-center gap-1 bg-rose-950 border border-rose-800 px-2 py-0.5 rounded">
                            <AlertTriangle className="w-3 h-3 text-rose-400" />
                            {isCritical ? 'CRITICAL STOCKOUT RISK' : 'LOW STOCK BUFFER'}
                          </span>
                        ) : (
                          <span className="text-[10px] text-emerald-300 font-bold flex items-center gap-1 bg-emerald-950 border border-emerald-800 px-2 py-0.5 rounded">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            ADEQUATE SUPPLY
                          </span>
                        )}
                        <span className="text-[10px] text-slate-500 hidden sm:inline">
                          Burn: ~{med.dailyConsumptionRate}/day
                        </span>
                      </div>

                      {/* Stock Adjustment Stepper */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateStock(med.id, med.currentStock - 1)}
                          className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center transition border border-slate-700"
                          title="Log 1 pack dispensed/consumed"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateStock(med.id, med.currentStock + 1)}
                          className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center transition border border-slate-700"
                          title="Add 1 pack received"
                        >
                          <Plus className="w-3 h-3" />
                        </button>

                        {isLow && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedMedId(med.id);
                              setRefillUnits(med.minimumThreshold * 2);
                              setActiveTab('refill_requisition');
                            }}
                            className="ml-1 text-[10px] bg-rose-600 hover:bg-rose-500 text-white font-bold px-2 py-1 rounded transition flex items-center gap-1"
                          >
                            <Truck className="w-3 h-3" />
                            <span>Refill</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Refill Requisition Form */}
        {activeTab === 'refill_requisition' && (
          <form onSubmit={handleRefillSubmit} className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-rose-400" />
                Emergency Refill Requisition
              </span>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Select Medicine or IFA Supply</label>
                <select
                  value={selectedMedId}
                  onChange={(e) => setSelectedMedId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-medium focus:ring-1 focus:ring-rose-500"
                >
                  {medicineStock.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.strength}) — In Hand: {m.currentStock} {m.packagingUnit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Requested Quantity</label>
                  <input
                    type="number"
                    min="5"
                    max="500"
                    value={refillUnits}
                    onChange={(e) => setRefillUnits(parseInt(e.target.value) || 10)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 font-mono text-white text-xs focus:ring-1 focus:ring-rose-500"
                  />
                  <span className="text-[10px] text-slate-500">Units: {selectedMed.packagingUnit}</span>
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Dispatch Urgency</label>
                  <select
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white font-semibold focus:ring-1 focus:ring-rose-500"
                  >
                    <option value="EMERGENCY">🚨 EMERGENCY (2h SLA)</option>
                    <option value="HIGH">⚡ HIGH PRIORITY (Same Day)</option>
                    <option value="ROUTINE">📦 ROUTINE REPLENISHMENT</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Field Reason / Justification</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs focus:ring-1 focus:ring-rose-500"
                  placeholder="E.g. Maternal anemia cluster flagged or heavy chronic clinic demand..."
                />
              </div>

              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-[11px] space-y-1 text-slate-300">
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>DISPATCH HUB:</span>
                  <span className="text-teal-300">Ward 14 Urban Health Center Pharmacy</span>
                </div>
                <div className="flex justify-between font-mono text-[10px] text-slate-400">
                  <span>ASHA OFFICER:</span>
                  <span className="text-slate-200">ASHA-W14-08 (Patel B.)</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-rose-950/40"
            >
              <Send className="w-4 h-4" />
              <span>Dispatch Emergency Refill Requisition</span>
            </button>
          </form>
        )}

        {/* Tab 3: Dispatch History */}
        {activeTab === 'dispatch_history' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold uppercase tracking-wider text-[11px]">
                Refill Dispatches &amp; Logistics Tracking
              </span>
              <span className="text-[10px] text-slate-500">{refillRequests.length} Tracked</span>
            </div>

            <div className="space-y-2.5">
              {refillRequests.length === 0 ? (
                <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No active refill requisitions. Low stock warnings will recommend orders here.
                </div>
              ) : (
                refillRequests.map((req) => (
                  <div
                    key={req.requestId}
                    className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white text-xs">{req.requestId}</span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded font-mono ${
                              req.urgency === 'EMERGENCY'
                                ? 'bg-rose-950 text-rose-300 border border-rose-700'
                                : 'bg-amber-950 text-amber-300 border border-amber-700'
                            }`}
                          >
                            {req.urgency}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 font-semibold mt-0.5">
                          {req.requestedUnits} × {req.medicineName} ({req.strength})
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            req.status === 'IN_TRANSIT'
                              ? 'bg-sky-950 text-sky-300 border border-sky-800 animate-pulse'
                              : req.status === 'DELIVERED'
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : 'bg-slate-800 text-slate-300'
                          }`}
                        >
                          {req.status.replace(/_/g, ' ')}
                        </span>
                        {req.etaMinutes && (
                          <span className="text-[10px] text-slate-400 block font-mono mt-0.5">
                            ETA: ~{req.etaMinutes} mins
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-snug">{req.reason}</p>

                    <div className="bg-slate-950 p-2 rounded-lg border border-slate-800/80 text-[10px] flex items-center justify-between text-slate-400 font-mono">
                      <span>Requested: {req.requestedAt}</span>
                      <span>Remaining in kit: {req.currentRemainingStock} units</span>
                    </div>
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
