import React, { useState } from 'react';
import {
  X,
  Flame,
  Droplet,
  ShieldAlert,
  Save,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  RefreshCw,
  Download,
  Layers,
  Truck,
  Plus,
  Minus,
  Activity,
  History,
  Send,
  Sliders,
  Wind
} from 'lucide-react';
import {
  LarvalInspectionRecord,
  ThermalFoggingRun,
  VectorChemicalStock,
  WardGisData,
  MosquitoSpecies
} from '../types';

interface VectorLarvalDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wards: WardGisData[];
  inspectionRecords: LarvalInspectionRecord[];
  onSaveInspection: (record: LarvalInspectionRecord) => void;
  foggingRuns: ThermalFoggingRun[];
  onSaveFoggingRun: (run: ThermalFoggingRun) => void;
  chemicalStock: VectorChemicalStock[];
  onUpdateChemicalStock: (id: string, newAmount: number) => void;
  isOnline: boolean;
}

export const VectorLarvalDrawer: React.FC<VectorLarvalDrawerProps> = ({
  isOpen,
  onClose,
  wards,
  inspectionRecords,
  onSaveInspection,
  foggingRuns,
  onSaveFoggingRun,
  chemicalStock,
  onUpdateChemicalStock,
  isOnline
}) => {
  const [activeTab, setActiveTab] = useState<'larval_indices' | 'thermal_fogging' | 'chemical_stocks'>('larval_indices');

  // Larval Inspection Form State
  const [wardId, setWardId] = useState<string>('WARD-14');
  const [housesInspected, setHousesInspected] = useState<number>(50);
  const [housesPositive, setHousesPositive] = useState<number>(6); // House Index
  const [containersInspected, setContainersInspected] = useState<number>(180);
  const [containersPositive, setContainersPositive] = useState<number>(14); // Breteau Index = (14 / 50) * 100 = 28 (Outbreak Threat)
  const [dominantSpecies, setDominantSpecies] = useState<MosquitoSpecies>('AEDES_AEGYPTI');
  const [selectedBreedingSites, setSelectedBreedingSites] = useState<string[]>([
    'Desert water coolers',
    'Discarded vehicle tires',
    'Domestic water storage barrels'
  ]);
  const [abatementMethod, setAbatementMethod] = useState<'TEMEPHOS_GRANULES' | 'BTI_BIOLARVICIDE' | 'PHYSICAL_SOURCE_REDUCTION'>('TEMEPHOS_GRANULES');

  // Thermal Fogging Form State
  const [foggingWardId, setFoggingWardId] = useState<string>('WARD-14');
  const [corridorName, setCorridorName] = useState<string>('North Zone Water Tank to Subhanpura Slum Lanes');
  const [chemicalUsed, setChemicalUsed] = useState<'PYRETHRUM_2_EXTRACT' | 'MALATHION_5_TECHNICAL' | 'DELTAMETHRIN_0_5'>('PYRETHRUM_2_EXTRACT');
  const [quantityLitres, setQuantityLitres] = useState<number>(15);
  const [streetsCount, setStreetsCount] = useState<number>(18);
  const [operatorTeam, setOperatorTeam] = useState<string>('Vector Squad Alpha (Team Leader Joshi)');

  // Mathematical Index Calculations
  // House Index (HI) = (Positive Houses / Inspected Houses) * 100
  const houseIndex = housesInspected > 0 ? Number(((housesPositive / housesInspected) * 100).toFixed(1)) : 0;
  // Breteau Index (BI) = (Positive Containers / Inspected Houses) * 100
  const breteauIndex = housesInspected > 0 ? Number(((containersPositive / housesInspected) * 100).toFixed(1)) : 0;
  // Container Index (CI) = (Positive Containers / Inspected Containers) * 100
  const containerIndex = containersInspected > 0 ? Number(((containersPositive / containersInspected) * 100).toFixed(1)) : 0;

  // National NVBDCP Threshold: BI >= 20 is High Transmission Threat for Dengue
  const isEpidemicThreat = breteauIndex >= 20 || houseIndex >= 10;

  const handleSaveLarvalInspection = (e: React.FormEvent) => {
    e.preventDefault();
    const targetWard = wards.find((w) => w.wardId === wardId) || wards[0];
    const recId = 'VEC-' + Math.floor(10000 + Math.random() * 90000);

    const record: LarvalInspectionRecord = {
      inspectionId: recId,
      inspectorName: 'Field Inspector R. Solanki (OFF-409)',
      wardId,
      wardName: targetWard.name,
      householdsInspected: housesInspected,
      householdsPositive: housesPositive,
      containersInspected,
      containersPositive,
      houseIndexPercent: houseIndex,
      breteauIndex,
      containerIndexPercent: containerIndex,
      dominantSpecies,
      keyBreedingSites: selectedBreedingSites,
      abatementApplied: abatementMethod,
      recordedAt: new Date().toISOString(),
      latitude: 22.3142,
      longitude: 73.1704,
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_OFFLINE_SYNC'
    };

    onSaveInspection(record);
    setActiveTab('larval_indices');
  };

  const handleSaveFogging = (e: React.FormEvent) => {
    e.preventDefault();
    const targetWard = wards.find((w) => w.wardId === foggingWardId) || wards[0];
    const runId = 'FOG-' + Math.floor(1000 + Math.random() * 9000);

    const newRun: ThermalFoggingRun = {
      runId,
      wardId: foggingWardId,
      wardName: targetWard.name,
      operatorTeam,
      chemicalUsed,
      quantityLitres,
      streetsCoveredCount: streetsCount,
      corridorName,
      foggingStartTime: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      foggingEndTime: 'In Progress (Active Spray)',
      routeCoordinates: [
        { x: 190, y: 110 },
        { x: 235, y: 125 },
        { x: 280, y: 140 }
      ],
      status: 'COMPLETED',
      populationProtected: targetWard.population
    };

    onSaveFoggingRun(newRun);

    // Deduct stock automatically
    const stockItem = chemicalStock.find((c) => c.name.toLowerCase().includes(chemicalUsed.toLowerCase().split('_')[0]));
    if (stockItem) {
      onUpdateChemicalStock(stockItem.id, Math.max(0, stockItem.currentStockLitresOrKg - quantityLitres));
    }

    setActiveTab('thermal_fogging');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-xl bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col font-sans">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 rounded-xl">
              <Wind className="w-5 h-5 text-yellow-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                Vector-Borne Disease &amp; Larval Surveillance
              </h3>
              <p className="text-[11px] text-slate-400">
                Breteau &amp; House Indices (Aedes/Anopheles) • Thermal Fogging GIS Runs • Chemical Supplies
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close Vector Drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Indices Stat Banner */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Breteau Index (BI)</span>
            <span className={`font-bold font-mono text-sm ${breteauIndex >= 20 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}>
              {breteauIndex} {breteauIndex >= 20 ? '⚠️ High' : 'Normal'}
            </span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">House Index (HI)</span>
            <span className={`font-bold font-mono text-sm ${houseIndex >= 10 ? 'text-amber-400 font-bold' : 'text-slate-200'}`}>
              {houseIndex}%
            </span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Thermal Fog Runs</span>
            <span className="font-bold text-yellow-300 font-mono text-sm">{foggingRuns.length}</span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('larval_indices')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'larval_indices'
                ? 'bg-yellow-600 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Droplet className="w-3.5 h-3.5" />
            <span>Larval Indices</span>
          </button>
          <button
            onClick={() => setActiveTab('thermal_fogging')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'thermal_fogging'
                ? 'bg-rose-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>Thermal Fogging</span>
          </button>
          <button
            onClick={() => setActiveTab('chemical_stocks')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'chemical_stocks'
                ? 'bg-teal-600 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Pyrethrum Stocks</span>
          </button>
        </div>
      </div>

      {/* Main Drawer Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
        {/* Tab 1: Larval Inspection Form */}
        {activeTab === 'larval_indices' && (
          <form onSubmit={handleSaveLarvalInspection} className="space-y-4">
            {/* Outbreak Threat Callout Banner */}
            <div
              className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                isEpidemicThreat
                  ? 'bg-rose-950/80 border-rose-600 text-rose-200'
                  : 'bg-emerald-950/70 border-emerald-700 text-emerald-200'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm">
                    BRETEAU INDEX: {breteauIndex}
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono uppercase ${isEpidemicThreat ? 'bg-rose-600 text-white animate-pulse' : 'bg-emerald-600 text-white'}`}>
                    {isEpidemicThreat ? 'CRITICAL DENGUE THREAT (BI ≥ 20)' : 'ACCEPTABLE VECTOR LEVEL'}
                  </span>
                </div>
                <p className="text-[11px] opacity-90 mt-0.5">
                  {isEpidemicThreat
                    ? 'Breteau Index exceeds epidemic safety threshold. Mandates immediate outdoor thermal fogging & Abate granules application.'
                    : 'Larval density currently below transmission threshold.'}
                </p>
              </div>
            </div>

            {/* Ward & Household Counts */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                <MapPin className="w-4 h-4 text-yellow-400" />
                Larval Sampling Area &amp; Vector Counts
              </span>

              <div className="grid grid-cols-2 gap-3">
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
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Dominant Species</label>
                  <select
                    value={dominantSpecies}
                    onChange={(e) => setDominantSpecies(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                  >
                    <option value="AEDES_AEGYPTI">Aedes aegypti (Dengue / Chikungunya)</option>
                    <option value="ANOPHELES_STEPHENSI">Anopheles stephensi (Urban Malaria)</option>
                    <option value="CULEX_QUINQUEFASCIATUS">Culex quinquefasciatus (Filariasis)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-1">
                  <label className="text-slate-400 text-[10px] block">Households Inspected</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    value={housesInspected}
                    onChange={(e) => setHousesInspected(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                  <div className="flex items-center justify-between text-[10px] pt-1 text-slate-400">
                    <span>Positive Houses:</span>
                    <input
                      type="number"
                      min="0"
                      max={housesInspected}
                      value={housesPositive}
                      onChange={(e) => setHousesPositive(parseInt(e.target.value) || 0)}
                      className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-xs text-rose-300 font-mono text-right"
                    />
                  </div>
                </div>

                <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 space-y-1">
                  <label className="text-slate-400 text-[10px] block">Containers Inspected</label>
                  <input
                    type="number"
                    min="1"
                    max="2000"
                    value={containersInspected}
                    onChange={(e) => setContainersInspected(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-900 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                  <div className="flex items-center justify-between text-[10px] pt-1 text-slate-400">
                    <span>Positive Containers:</span>
                    <input
                      type="number"
                      min="0"
                      max={containersInspected}
                      value={containersPositive}
                      onChange={(e) => setContainersPositive(parseInt(e.target.value) || 0)}
                      className="w-16 bg-slate-900 border border-slate-700 rounded p-1 text-xs text-rose-300 font-mono text-right"
                    />
                  </div>
                </div>
              </div>

              {/* Chemical Abatement Method */}
              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Larvicide Treatment Applied</label>
                <select
                  value={abatementMethod}
                  onChange={(e) => setAbatementMethod(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                >
                  <option value="TEMEPHOS_GRANULES">Temephos (Abate) 50% EC / 1g per 10L</option>
                  <option value="BTI_BIOLARVICIDE">Bacillus thuringiensis israelensis (Bti) Bio-Larvicide</option>
                  <option value="PHYSICAL_SOURCE_REDUCTION">Physical Source Reduction &amp; Scrubbing</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Log Larval Index &amp; Auto-Flag Hotspot on GIS Map</span>
            </button>
          </form>
        )}

        {/* Tab 2: Thermal Fogging Run Manager */}
        {activeTab === 'thermal_fogging' && (
          <form onSubmit={handleSaveFogging} className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                <Wind className="w-4 h-4 text-rose-400" />
                Thermal Fogging Run Dispatch &amp; Vector Route
              </span>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Target Ward</label>
                  <select
                    value={foggingWardId}
                    onChange={(e) => setFoggingWardId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                  >
                    {wards.map((w) => (
                      <option key={w.wardId} value={w.wardId}>{w.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Insecticide Formulation</label>
                  <select
                    value={chemicalUsed}
                    onChange={(e) => setChemicalUsed(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white"
                  >
                    <option value="PYRETHRUM_2_EXTRACT">Pyrethrum 2% Extract in Diesel</option>
                    <option value="MALATHION_5_TECHNICAL">Malathion 5% Technical Grade</option>
                    <option value="DELTAMETHRIN_0_5">Deltamethrin 0.5% Thermal Fog</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Street Corridor / Lane Route</label>
                <input
                  type="text"
                  value={corridorName}
                  onChange={(e) => setCorridorName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Chemical Quantity (Litres)</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={quantityLitres}
                    onChange={(e) => setQuantityLitres(parseInt(e.target.value) || 5)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Streets / Lanes Fogged</label>
                  <input
                    type="number"
                    min="1"
                    max="80"
                    value={streetsCount}
                    onChange={(e) => setStreetsCount(parseInt(e.target.value) || 5)}
                    className="w-full bg-slate-950 border border-slate-700 rounded p-1.5 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-[11px] text-slate-300">
                <span className="text-yellow-300 font-bold">GIS Live Vector:</span> Upon saving, this fogging route is immediately projected onto the Ward GIS map as an active yellow corridor with diesel mist coverage.
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-2 shadow-lg"
            >
              <Wind className="w-4 h-4" />
              <span>Deploy Thermal Fogging &amp; Project Vector Corridor on GIS</span>
            </button>
          </form>
        )}

        {/* Tab 3: Pyrethrum & Larvicide Stocks */}
        {activeTab === 'chemical_stocks' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-bold uppercase tracking-wider text-[11px]">
                Vector Control Chemical Reserves
              </span>
              <span className="text-[10px] text-slate-400">{chemicalStock.length} Tracked</span>
            </div>

            <div className="space-y-2.5">
              {chemicalStock.map((chem) => {
                const isLow = chem.currentStockLitresOrKg <= chem.minimumThreshold;

                return (
                  <div
                    key={chem.id}
                    className={`rounded-xl border p-3.5 space-y-2 ${
                      isLow ? 'bg-amber-950/50 border-amber-600' : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-bold text-white text-xs">{chem.name}</div>
                        <div className="text-[11px] text-slate-400">{chem.formulation} • {chem.category}</div>
                        <div className="text-[10px] text-slate-500 font-mono">Batch: {chem.batchNumber} (Exp: {chem.expiryDate})</div>
                      </div>

                      <div className="text-right">
                        <span className={`font-mono text-base font-extrabold block ${isLow ? 'text-amber-400' : 'text-emerald-400'}`}>
                          {chem.currentStockLitresOrKg} {chem.packagingUnit}
                        </span>
                        <span className="text-[9px] text-slate-500">Min Buffer: {chem.minimumThreshold}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${isLow ? 'bg-amber-900 text-amber-200' : 'bg-emerald-950 text-emerald-300'}`}>
                        {isLow ? '⚠️ REFILL REQUISITION DUE' : 'AVAILABLE'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateChemicalStock(chem.id, Math.max(0, chem.currentStockLitresOrKg - 5))}
                          className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center transition border border-slate-700"
                          title="Deduct 5L/kg used"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateChemicalStock(chem.id, chem.currentStockLitresOrKg + 10)}
                          className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center transition border border-slate-700"
                          title="Restock 10L/kg"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
