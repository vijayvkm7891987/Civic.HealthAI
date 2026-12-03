import React, { useState, useMemo } from 'react';
import {
  MapPin,
  Layers,
  AlertTriangle,
  Flame,
  Droplet,
  ShieldAlert,
  Calendar,
  Filter,
  CheckCircle,
  Activity,
  Maximize2,
  Minimize2,
  RefreshCw,
  Sparkles,
  Info,
  Radio,
  Heart,
  Baby,
  Ambulance,
  Navigation,
  Scale,
  Trash2,
  Wrench
} from 'lucide-react';
import {
  WardGisData,
  GisIncident,
  GisFilterState,
  GisDateRange,
  IncidentCategory,
  HighRiskPregnancyRecord,
  SanitationWorkOrder
} from '../types';

interface GisClusterHeatmapProps {
  wards: WardGisData[];
  incidents: GisIncident[];
  onToggleContainmentZone: (wardId: string) => void;
  onDeployRapidResponse: (wardId: string) => void;
  onRequestAiContainmentAssessment: (wardId: string) => void;
  isAiAnalyzing: boolean;
  aiAssessmentResult: { wardId: string; text: string } | null;
  hrpRecords?: HighRiskPregnancyRecord[];
  onTriggerLaborTransfer?: (hrpRecord: HighRiskPregnancyRecord) => void;
  sanitationOrders?: SanitationWorkOrder[];
}

export const GisClusterHeatmap: React.FC<GisClusterHeatmapProps> = ({
  wards,
  incidents,
  onToggleContainmentZone,
  onDeployRapidResponse,
  onRequestAiContainmentAssessment,
  isAiAnalyzing,
  aiAssessmentResult,
  hrpRecords = [],
  onTriggerLaborTransfer,
  sanitationOrders = []
}) => {
  const [selectedWardId, setSelectedWardId] = useState<string>('WARD-14');
  const [selectedIncidentId, setSelectedIncidentId] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeTransferHrpId, setActiveTransferHrpId] = useState<string | null>(null);

  const [filters, setFilters] = useState<GisFilterState>({
    dateRange: '24h',
    selectedCategory: 'all',
    showChlorineOverlay: true,
    showHeatmapGradients: true,
    showIncidentPins: true,
    minChlorineDeficitOnly: false,
    showNcdRiskLayer: true,
    showHrpSurveillanceLayer: true,
    showMalnutritionLayer: true,
    showVectorFoggingLayer: true,
    showSanitationWorkOrdersLayer: true
  });

  // Filtered incidents based on date, category, and layer selections
  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      if (filters.selectedCategory !== 'all' && inc.type !== filters.selectedCategory) {
        return false;
      }
      if (!filters.showNcdRiskLayer && inc.type === 'ncd_high_risk_cluster') {
        return false;
      }
      if (!filters.showHrpSurveillanceLayer && inc.type === 'high_risk_pregnancy') {
        return false;
      }
      if (!filters.showMalnutritionLayer && inc.type === 'child_sam_malnutrition') {
        return false;
      }
      if (!filters.showSanitationWorkOrdersLayer && inc.type === 'sanitation_breach_hotspot') {
        return false;
      }
      if (filters.minChlorineDeficitOnly && (inc.chlorineResidualMgL ?? 1.0) >= 0.2) {
        return false;
      }

      const now = new Date().getTime();
      const incTime = new Date(inc.reportedAt).getTime();
      const diffHours = (now - incTime) / (1000 * 60 * 60);

      if (filters.dateRange === 'today' && diffHours > 12) return false;
      if (filters.dateRange === '24h' && diffHours > 24) return false;
      if (filters.dateRange === '7d' && diffHours > 168) return false;
      return true;
    });
  }, [incidents, filters]);

  const selectedWard = wards.find((w) => w.wardId === selectedWardId) || wards[0];
  const wardIncidents = filteredIncidents.filter((i) => i.wardId === selectedWardId);
  const wardHrpRecords = hrpRecords.filter((h) => h.wardId === selectedWardId);
  const wardSanitationOrders = sanitationOrders.filter((s) => s.wardId === selectedWardId);

  // Overall counts
  const totalCasesInView = filteredIncidents.reduce((sum, i) => sum + i.casesReported, 0);
  const hrpCount = filteredIncidents.filter((i) => i.type === 'high_risk_pregnancy').length;
  const samCount = filteredIncidents.filter((i) => i.type === 'child_sam_malnutrition').length;
  const sanitationCount = filteredIncidents.filter((i) => i.type === 'sanitation_breach_hotspot').length;
  const chlorineDeficitCount = filteredIncidents.filter((i) => (i.chlorineResidualMgL ?? 1.0) < 0.2).length;
  const containmentZonesCount = wards.filter((w) => w.isContainmentZone).length;

  return (
    <div
      className={`bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl flex flex-col transition-all ${
        isFullscreen ? 'fixed inset-4 z-50 bg-slate-950 flex flex-col' : 'w-full'
      }`}
    >
      {/* Top GIS Toolbar */}
      <div className="bg-slate-950 px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 bg-rose-600/20 text-rose-400 border border-rose-500/30 rounded-lg">
            <Flame className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm tracking-tight">
                Epidemiological GIS Cluster, Environmental Sanitation &amp; HRP Surveillance
              </h3>
              <span className="text-[10px] font-mono bg-indigo-950 text-indigo-300 border border-indigo-700/60 px-2 py-0.5 rounded font-semibold">
                SOP-WB-04 • Sanitation • HRP
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Sewage breaches, potable pipe contamination work-orders, garbage mounds, HRP danger signs, and vector corridors
            </p>
          </div>
        </div>

        {/* Date Range Selector & Metric Badges */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-slate-900 rounded-lg p-0.5 border border-slate-800 text-xs">
            {(['today', '24h', '7d', '30d'] as GisDateRange[]).map((range) => {
              const label =
                range === 'today'
                  ? 'Live Today'
                  : range === '24h'
                  ? 'Last 24h'
                  : range === '7d'
                  ? '7 Days'
                  : '30 Days';
              return (
                <button
                  key={range}
                  onClick={() => setFilters((prev) => ({ ...prev, dateRange: range }))}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium transition ${
                    filters.dateRange === range
                      ? 'bg-rose-600 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-lg transition"
            title={isFullscreen ? 'Exit Fullscreen' : 'View Fullscreen Map'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Layer Controls & Filter Bar */}
      <div className="bg-slate-950/70 px-4 py-2 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Sanitation Breach & Work-Orders Layer */}
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white transition">
            <input
              type="checkbox"
              checked={filters.showSanitationWorkOrdersLayer}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, showSanitationWorkOrdersLayer: e.target.checked }))
              }
              className="rounded text-rose-500 bg-slate-900 border-slate-700 focus:ring-0 w-3.5 h-3.5"
            />
            <span className="flex items-center gap-1 text-rose-400 font-bold">
              <Trash2 className="w-3.5 h-3.5 text-rose-400" /> Sanitation &amp; Work-Orders
            </span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white transition">
            <input
              type="checkbox"
              checked={filters.showHrpSurveillanceLayer}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, showHrpSurveillanceLayer: e.target.checked }))
              }
              className="rounded text-pink-500 bg-slate-900 border-slate-700 focus:ring-0 w-3.5 h-3.5"
            />
            <span className="flex items-center gap-1 text-pink-300 font-bold">
              <Baby className="w-3.5 h-3.5 text-pink-400" /> HRP &amp; 108 Labor Routes
            </span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white transition">
            <input
              type="checkbox"
              checked={filters.showMalnutritionLayer}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, showMalnutritionLayer: e.target.checked }))
              }
              className="rounded text-amber-500 bg-slate-900 border-slate-700 focus:ring-0 w-3.5 h-3.5"
            />
            <span className="flex items-center gap-1 text-amber-300 font-bold">
              <Scale className="w-3.5 h-3.5 text-amber-400" /> Child SAM
            </span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer hover:text-white transition">
            <input
              type="checkbox"
              checked={filters.showChlorineOverlay}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, showChlorineOverlay: e.target.checked }))
              }
              className="rounded text-cyan-500 bg-slate-900 border-slate-700 focus:ring-0 w-3.5 h-3.5"
            />
            <span className="flex items-center gap-1">
              <Droplet className="w-3.5 h-3.5 text-cyan-400" /> Chlorine Deficit Halos
            </span>
          </label>
        </div>

        {/* Category Dropdown */}
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-[11px]">Category:</span>
          <select
            value={filters.selectedCategory}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                selectedCategory: e.target.value as any
              }))
            }
            className="bg-slate-900 text-slate-200 border border-slate-700 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-rose-500 focus:outline-none"
          >
            <option value="all">All Syndromic, Sanitation &amp; Maternal Cases</option>
            <option value="sanitation_breach_hotspot">Sanitation Breaches &amp; Pipe Contaminations</option>
            <option value="high_risk_pregnancy">High-Risk Pregnancy (HRP Danger Signs)</option>
            <option value="child_sam_malnutrition">Child SAM Malnutrition (MUAC &lt; 115mm)</option>
            <option value="ncd_high_risk_cluster">High-Risk NCD Household Cluster</option>
            <option value="acute_diarrhea">Acute Diarrheal Outbreak</option>
          </select>
        </div>
      </div>

      {/* Main Map View & Inspection Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-[480px]">
        {/* Interactive SVG GIS Map Canvas (8 cols) */}
        <div className="lg:col-span-8 bg-slate-950 relative flex items-center justify-center p-3 select-none overflow-hidden">
          <svg
            viewBox="0 0 680 440"
            className="w-full h-full max-h-[520px] drop-shadow-2xl"
            style={{ filter: 'contrast(1.05)' }}
          >
            <defs>
              <radialGradient id="heat-critical" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ef4444" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#dc2626" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#7f1d1d" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heat-sanitation" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ea580c" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#c2410c" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#7c2d12" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heat-hrp" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f43f5e" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#e11d48" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#881337" stopOpacity="0" />
              </radialGradient>

              <pattern
                id="containment-stripes"
                width="14"
                height="14"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="14" stroke="#f43f5e" strokeWidth="3" opacity="0.6" />
              </pattern>
            </defs>

            {/* City Ward Polygons */}
            {wards.map((w) => {
              const isSelected = w.wardId === selectedWardId;
              const hasContainment = w.isContainmentZone;

              let fillColor = '#1e293b';
              if (w.riskScore > 75) fillColor = '#450a0a';
              else if (w.riskScore > 50) fillColor = '#431407';
              else if (w.chlorineStatus === 'DEFICIT') fillColor = '#292524';

              return (
                <g key={w.wardId} onClick={() => setSelectedWardId(w.wardId)} className="cursor-pointer group">
                  <path
                    d={w.path}
                    fill={fillColor}
                    stroke={
                      hasContainment
                        ? '#f43f5e'
                        : isSelected
                        ? '#38bdf8'
                        : w.chlorineStatus === 'DEFICIT'
                        ? '#ea580c'
                        : '#334155'
                    }
                    strokeWidth={hasContainment ? 3.5 : isSelected ? 2.5 : 1.2}
                    strokeDasharray={hasContainment ? '8 4' : 'none'}
                    className="transition-all duration-200 group-hover:brightness-125"
                  />

                  {hasContainment && (
                    <path
                      d={w.path}
                      fill="url(#containment-stripes)"
                      pointerEvents="none"
                      className="animate-pulse"
                    />
                  )}

                  <text
                    x={w.center.x}
                    y={w.center.y - 10}
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : '#94a3b8'}
                    fontSize="11"
                    fontWeight="bold"
                    className="pointer-events-none drop-shadow"
                  >
                    {w.name}
                  </text>
                  <text
                    x={w.center.x}
                    y={w.center.y + 4}
                    textAnchor="middle"
                    fill={w.sanitationBreachesCount ? '#fb923c' : '#38bdf8'}
                    fontSize="9"
                    fontFamily="monospace"
                    className="pointer-events-none"
                  >
                    Sanitation: {w.sanitationBreachesCount || 0} • Cl: {w.averageChlorineMgL}mg/L
                  </text>
                </g>
              );
            })}

            {/* Active Sanitation Containment Repair Corridors */}
            {filters.showSanitationWorkOrdersLayer &&
              sanitationOrders.map((order, idx) => (
                <g key={`wo-${order.orderId}`} pointerEvents="none">
                  {/* Hazardous Buffer Perimeter (Red dashed circle around breach) */}
                  <circle
                    cx={order.mapCoords.x}
                    cy={order.mapCoords.y}
                    r="32"
                    fill="#ea580c"
                    fillOpacity="0.18"
                    stroke="#ea580c"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                    className="animate-pulse"
                  />
                  <line
                    x1={order.mapCoords.x}
                    y1={order.mapCoords.y}
                    x2={order.mapCoords.x + 18}
                    y2={order.mapCoords.y - 18}
                    stroke="#ea580c"
                    strokeWidth="1.5"
                  />
                  <rect
                    x={order.mapCoords.x + 20}
                    y={order.mapCoords.y - 28}
                    width="110"
                    height="18"
                    rx="3"
                    fill="#0f172a"
                    stroke="#ea580c"
                  />
                  <text
                    x={order.mapCoords.x + 25}
                    y={order.mapCoords.y - 16}
                    fill="#fed7aa"
                    fontSize="8"
                    fontFamily="monospace"
                    fontWeight="bold"
                  >
                    🔧 {order.orderId} (SLA 24h)
                  </text>
                </g>
              ))}

            {/* Automated 108 Labor Transfer Emergency Corridors */}
            {filters.showHrpSurveillanceLayer && (
              <g pointerEvents="none">
                <path
                  d="M 235 120 C 310 150, 420 180, 520 280"
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray="8 5"
                  className="animate-pulse"
                />
                <circle cx="520" cy="280" r="8" fill="#f43f5e" stroke="#ffffff" strokeWidth="2" />
                <text x="535" y="284" fill="#fecdd3" fontSize="9" fontWeight="bold" fontFamily="sans-serif">
                  🏥 SSG Obstetric Triage Bay B
                </text>
              </g>
            )}

            {/* Heatmap Density Gradients */}
            {filters.showHeatmapGradients &&
              filteredIncidents.map((inc) => {
                const isSanitation = inc.type === 'sanitation_breach_hotspot';
                const isHrp = inc.type === 'high_risk_pregnancy';
                const gradId = isSanitation ? 'heat-sanitation' : isHrp ? 'heat-hrp' : 'heat-critical';

                return (
                  <circle
                    key={`heat-${inc.id}`}
                    cx={inc.x}
                    cy={inc.y}
                    r={45}
                    fill={`url(#${gradId})`}
                    pointerEvents="none"
                  />
                );
              })}

            {/* Incident, Sanitation & Clinical Pins */}
            {filters.showIncidentPins &&
              filteredIncidents.map((inc) => {
                const isSelected = inc.id === selectedIncidentId;
                const isSanitation = inc.type === 'sanitation_breach_hotspot';
                const isHrp = inc.type === 'high_risk_pregnancy';
                const isSam = inc.type === 'child_sam_malnutrition';

                const pinColor = isSanitation
                  ? '#ea580c'
                  : isHrp
                  ? '#f43f5e'
                  : isSam
                  ? '#f59e0b'
                  : inc.severity === 'CRITICAL'
                  ? '#ef4444'
                  : '#10b981';

                return (
                  <g
                    key={`pin-${inc.id}`}
                    transform={`translate(${inc.x}, ${inc.y})`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIncidentId(inc.id);
                      setSelectedWardId(inc.wardId);
                    }}
                    className="cursor-pointer group"
                  >
                    <circle
                      r={isSelected ? 11 : 8}
                      fill={pinColor}
                      stroke="#ffffff"
                      strokeWidth="1.5"
                      className="group-hover:scale-125 transition-transform drop-shadow"
                    />
                    <text
                      y={3}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="8"
                      fontWeight="bold"
                      className="pointer-events-none"
                    >
                      {isSanitation ? '🚯' : isHrp ? '🤰' : isSam ? '👶' : inc.casesReported}
                    </text>
                  </g>
                );
              })}

            {/* Legend */}
            <g transform="translate(20, 25)" pointerEvents="none">
              <rect x="0" y="0" width="175" height="114" rx="6" fill="#020617" fillOpacity="0.88" stroke="#1e293b" />
              <text x="10" y="15" fill="#e2e8f0" fontSize="9" fontWeight="bold">
                MUNICIPAL GIS SURVEILLANCE
              </text>
              <circle cx="16" cy="28" r="4.5" fill="#ea580c" />
              <text x="26" y="31" fill="#fed7aa" fontSize="8" fontWeight="bold">
                Sanitation Breach / Work-Order
              </text>
              <circle cx="16" cy="42" r="4.5" fill="#f43f5e" />
              <text x="26" y="45" fill="#fecdd3" fontSize="8" fontWeight="bold">
                High-Risk Pregnancy (HRP)
              </text>
              <line x1="12" y1="56" x2="22" y2="56" stroke="#f43f5e" strokeWidth="2.5" strokeDasharray="3 2" />
              <text x="26" y="59" fill="#f43f5e" fontSize="8">
                108 Labor Transfer Route
              </text>
              <circle cx="16" cy="72" r="4.5" fill="#f59e0b" />
              <text x="26" y="75" fill="#fde68a" fontSize="8" fontWeight="bold">
                Child SAM (MUAC &lt;115mm)
              </text>
              <circle cx="16" cy="86" r="4.5" fill="#ef4444" />
              <text x="26" y="89" fill="#cbd5e1" fontSize="8">
                Waterborne Outbreak Cluster
              </text>
              <circle cx="16" cy="100" r="4.5" fill="#06b6d4" />
              <text x="26" y="103" fill="#67e8f9" fontSize="8">
                Chlorine Deficit Halo
              </text>
            </g>
          </svg>

          {/* Floating Metric HUD */}
          <div className="absolute bottom-3 left-4 right-4 bg-slate-900/90 backdrop-blur border border-slate-800 rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-white">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-slate-400">Sanitation Orders:</span>
                <span className="font-bold text-orange-300 font-mono">{sanitationCount} plotted</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Baby className="w-3.5 h-3.5 text-rose-400" />
                <span className="text-slate-400">HRP Mothers:</span>
                <span className="font-bold text-rose-300 font-mono">{hrpCount}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-slate-400">Child SAM:</span>
                <span className="font-bold text-amber-300 font-mono">{samCount}</span>
              </div>
            </div>

            <div className="text-[11px] text-slate-400">
              Selected Ward: <strong className="text-white">{selectedWard.name}</strong>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Sanitation Work-Orders & HRP Corridors */}
        <div className="lg:col-span-4 bg-slate-950 border-t lg:border-t-0 lg:border-l border-slate-800 p-4 space-y-4 text-xs overflow-y-auto">
          {/* Active Municipal Sanitation Work-Orders Card */}
          <div className="border border-orange-500/60 bg-orange-950/40 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-orange-400" />
                <h4 className="font-bold text-sm text-white">
                  Sanitation Containment Orders
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-600 text-white font-mono">
                {wardSanitationOrders.length} Active
              </span>
            </div>

            {wardSanitationOrders.length === 0 ? (
              <div className="text-slate-400 text-[11px] p-2 bg-slate-900 rounded border border-slate-800">
                No active sewage or garbage containment orders in this ward.
              </div>
            ) : (
              wardSanitationOrders.map((wo) => (
                <div
                  key={wo.orderId}
                  className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-1.5 text-[11px]"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-white text-xs">{wo.hazardTitle}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{wo.orderId} • {wo.locationAddress}</div>
                    </div>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-orange-950 text-orange-300 border border-orange-700">
                      {wo.urgency.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-slate-300 text-[10px] leading-snug">{wo.description}</p>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                    <span>SLA: {wo.targetResolutionDate}</span>
                    <strong className="text-teal-300">{wo.assignedEngineeringCell.split(' ')[0]} Cell</strong>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* High-Risk Pregnancy Section */}
          <div className="border border-rose-500/60 bg-rose-950/40 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Baby className="w-4 h-4 text-rose-400" />
                <h4 className="font-bold text-sm text-white">
                  High-Risk Pregnancy (HRP)
                </h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-600 text-white font-mono">
                {wardHrpRecords.length} Active
              </span>
            </div>

            {wardHrpRecords.map((hrp) => (
              <div
                key={hrp.hrpId}
                className="bg-slate-900 border border-slate-800 rounded-lg p-3 space-y-2 text-[11px]"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-white text-xs">{hrp.motherName} ({hrp.age}y)</div>
                    <div className="text-[10px] text-slate-400">
                      {hrp.gestationalWeeks} Weeks • EDD: {hrp.expectedDeliveryDate}
                    </div>
                  </div>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-700">
                    BP: {hrp.bloodPressure}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (onTriggerLaborTransfer) onTriggerLaborTransfer(hrp);
                    setActiveTransferHrpId(hrp.hrpId);
                  }}
                  className="w-full py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow"
                >
                  <Ambulance className="w-3.5 h-3.5" />
                  <span>
                    {activeTransferHrpId === hrp.hrpId
                      ? '108 Labor Transfer Active 🚑'
                      : 'Dispatch 108 Emergency Labor Corridor'}
                  </span>
                </button>
              </div>
            ))}
          </div>

          {/* Ward Summary Deep Dive */}
          <div className="border border-slate-800 bg-slate-900/90 rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono text-slate-400">{selectedWard.wardId}</span>
                <h4 className="font-bold text-sm text-white">{selectedWard.name}</h4>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded uppercase bg-rose-950 text-rose-300 border border-rose-700">
                Risk: {selectedWard.riskScore}/100
              </span>
            </div>

            <button
              onClick={() => onToggleContainmentZone(selectedWard.wardId)}
              className={`w-full py-2 px-3 rounded-lg font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm ${
                selectedWard.isContainmentZone
                  ? 'bg-slate-800 hover:bg-slate-700 text-rose-300 border border-rose-800'
                  : 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-900/50'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>
                {selectedWard.isContainmentZone ? 'Revoke Containment' : 'Declare Rapid Containment'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
