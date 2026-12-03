import React, { useState } from 'react';
import {
  Stethoscope,
  AlertOctagon,
  FileText,
  CheckCircle2,
  Send,
  Droplet,
  MapPin,
  ClipboardList,
  ShieldCheck,
  UserCheck,
  Flame,
  Layers,
  Map as MapIcon,
  Activity,
  TestTube2,
  ClipboardCheck,
  Heart,
  Users,
  Pill,
  AlertTriangle,
  PackageCheck,
  Baby,
  BellRing,
  Wind,
  QrCode,
  Trash2,
  Wrench
} from 'lucide-react';
import {
  EscalationCase,
  ChatMessage,
  WardGisData,
  GisIncident,
  WaterInspectionSample,
  HouseholdNcdScreeningRecord,
  MedicineStockItem,
  ImmunizationBeneficiaryRecord,
  HighRiskPregnancyRecord,
  LarvalInspectionRecord,
  ThermalFoggingRun,
  SanitationWorkOrder
} from '../types';
import { GisClusterHeatmap } from './GisClusterHeatmap';

interface FrontlineConsoleProps {
  queue: EscalationCase[];
  messages: ChatMessage[];
  wards: WardGisData[];
  incidents: GisIncident[];
  onTakeOverCase: (caseId: string, replyText: string) => void;
  onSendMessage: (text: string) => void;
  onTriggerQuickSOP: () => void;
  onTriggerQuickIncident: () => void;
  onToggleContainmentZone: (wardId: string) => void;
  onDeployRapidResponse: (wardId: string) => void;
  onRequestAiContainmentAssessment: (wardId: string) => void;
  isAiAnalyzing: boolean;
  aiAssessmentResult: { wardId: string; text: string } | null;
  onOpenWaterSampling: () => void;
  onOpenHouseholdNcd: () => void;
  onOpenMedicineStock: () => void;
  onOpenImmunization: () => void;
  onOpenVectorLarval?: () => void;
  onOpenAbhaScanner?: () => void;
  onOpenAcousticCough?: () => void;
  onOpenSanitation?: () => void;
  pendingSyncCount: number;
  isOnline: boolean;
  recentSamples: WaterInspectionSample[];
  householdScreenings: HouseholdNcdScreeningRecord[];
  medicineStock: MedicineStockItem[];
  lowStockCount: number;
  immunizationRecords: ImmunizationBeneficiaryRecord[];
  overdueVaccineCount: number;
  hrpRecords?: HighRiskPregnancyRecord[];
  onTriggerLaborTransfer?: (hrpRecord: HighRiskPregnancyRecord) => void;
  larvalRecords?: LarvalInspectionRecord[];
  foggingRuns?: ThermalFoggingRun[];
  sanitationOrders?: SanitationWorkOrder[];
}

export const FrontlineConsole: React.FC<FrontlineConsoleProps> = ({
  queue,
  messages,
  wards,
  incidents,
  onTakeOverCase,
  onSendMessage,
  onTriggerQuickSOP,
  onTriggerQuickIncident,
  onToggleContainmentZone,
  onDeployRapidResponse,
  onRequestAiContainmentAssessment,
  isAiAnalyzing,
  aiAssessmentResult,
  onOpenWaterSampling,
  onOpenHouseholdNcd,
  onOpenMedicineStock,
  onOpenImmunization,
  onOpenVectorLarval,
  onOpenAbhaScanner,
  onOpenAcousticCough,
  onOpenSanitation,
  pendingSyncCount,
  isOnline,
  recentSamples,
  householdScreenings,
  medicineStock,
  lowStockCount,
  immunizationRecords,
  overdueVaccineCount,
  hrpRecords = [],
  onTriggerLaborTransfer,
  larvalRecords = [],
  foggingRuns = [],
  sanitationOrders = []
}) => {
  const [activeTab, setActiveTab] = useState<'gis_heatmap' | 'queue_and_sop'>('gis_heatmap');
  const [inputText, setInputText] = useState('');
  const [activeReplyCaseId, setActiveReplyCaseId] = useState<string | null>(null);
  const [officerReply, setOfficerReply] = useState('');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendMessage(inputText.trim());
    setInputText('');
  };

  const handleTakeoverSubmit = (caseId: string) => {
    const textToSend =
      officerReply.trim() ||
      `Officer OFF-409 response: Medical response team and ORS supplies dispatched to Ward 14. Rapid clinic desk direct: +91-265-2421234.`;
    onTakeOverCase(caseId, textToSend);
    setActiveReplyCaseId(null);
    setOfficerReply('');
  };

  const activeContainmentCount = wards.filter((w) => w.isContainmentZone).length;
  const highRiskNcdCount = householdScreenings.filter((h) => h.isHighRiskFlagged).length;
  const criticalSanitationCount = sanitationOrders.filter((s) => s.urgency === 'EMERGENCY_24H').length;

  return (
    <div className="space-y-4">
      {/* View Switcher: GIS Cluster Heatmap vs Protocol & Escalation Queue + Quick Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveTab('gis_heatmap')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'gis_heatmap'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>GIS Cluster Heatmap &amp; Rapid Containment</span>
            {activeContainmentCount > 0 && (
              <span className="bg-white text-rose-700 text-[10px] px-1.5 py-0.2 rounded-full font-extrabold">
                {activeContainmentCount} ZONE
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('queue_and_sop')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'queue_and_sop'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            <span>Live Escalation Queue &amp; Copilot</span>
            {queue.length > 0 && (
              <span className="bg-amber-400 text-slate-950 text-[10px] px-1.5 py-0.2 rounded-full font-extrabold">
                {queue.length}
              </span>
            )}
          </button>

          {/* Environmental Sanitation & Work-Orders Trigger */}
          <button
            onClick={onOpenSanitation}
            className="px-3.5 py-2 rounded-lg text-xs font-bold bg-orange-50 hover:bg-orange-100 text-orange-950 border border-orange-300 transition flex items-center gap-1.5 shadow-sm"
          >
            <Trash2 className="w-4 h-4 text-orange-600" />
            <span>Sanitation Work-Orders</span>
            {criticalSanitationCount > 0 && (
              <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold animate-pulse">
                {criticalSanitationCount} 24h SLA
              </span>
            )}
          </button>

          {/* Vector & Larval Inspection Trigger */}
          <button
            onClick={onOpenVectorLarval}
            className="px-3 py-2 rounded-lg text-xs font-bold bg-yellow-50 hover:bg-yellow-100 text-yellow-950 border border-yellow-300 transition flex items-center gap-1.5 shadow-sm"
          >
            <Wind className="w-4 h-4 text-yellow-600" />
            <span>Vector &amp; Fogging</span>
          </button>

          {/* Maternal & Child Immunization Trigger */}
          <button
            onClick={onOpenImmunization}
            className="px-3 py-2 rounded-lg text-xs font-bold bg-purple-50 hover:bg-purple-100 text-purple-950 border border-purple-300 transition flex items-center gap-1.5 shadow-sm"
          >
            <Baby className="w-4 h-4 text-purple-600" />
            <span>Vaccines</span>
            {overdueVaccineCount > 0 && (
              <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold">
                {overdueVaccineCount}
              </span>
            )}
          </button>

          {/* Medicine Stock & Refill Dispatch Trigger */}
          <button
            onClick={onOpenMedicineStock}
            className="px-3 py-2 rounded-lg text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition flex items-center gap-1.5 shadow-sm"
          >
            <Pill className="w-4 h-4 text-amber-600" />
            <span>Med Stock</span>
            {lowStockCount > 0 && (
              <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold">
                {lowStockCount}
              </span>
            )}
          </button>

          {/* Door-to-Door Household CBAC NCD Screening Button */}
          <button
            onClick={onOpenHouseholdNcd}
            className="px-3 py-2 rounded-lg text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-300 transition flex items-center gap-1.5 shadow-sm"
          >
            <ClipboardCheck className="w-4 h-4 text-indigo-700" />
            <span>Household NCD</span>
            {highRiskNcdCount > 0 && (
              <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold">
                {highRiskNcdCount}
              </span>
            )}
          </button>

          {/* Offline Water Sampling Button */}
          <button
            onClick={onOpenWaterSampling}
            className="px-3 py-2 rounded-lg text-xs font-bold bg-cyan-50 hover:bg-cyan-100 text-cyan-900 border border-cyan-300 transition flex items-center gap-1.5 shadow-sm"
          >
            <TestTube2 className="w-4 h-4 text-cyan-700" />
            <span>Water Tests</span>
            {pendingSyncCount > 0 && (
              <span className="bg-rose-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold">
                {pendingSyncCount}
              </span>
            )}
          </button>
        </div>

        <div className="text-[11px] text-slate-500 hidden sm:flex items-center gap-2 font-medium">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Surveillance Engine Active</span>
        </div>
      </div>

      {/* Main View Display */}
      {activeTab === 'gis_heatmap' ? (
        <GisClusterHeatmap
          wards={wards}
          incidents={incidents}
          onToggleContainmentZone={onToggleContainmentZone}
          onDeployRapidResponse={onDeployRapidResponse}
          onRequestAiContainmentAssessment={onRequestAiContainmentAssessment}
          isAiAnalyzing={isAiAnalyzing}
          aiAssessmentResult={aiAssessmentResult}
          hrpRecords={hrpRecords}
          onTriggerLaborTransfer={onTriggerLaborTransfer}
          sanitationOrders={sanitationOrders}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Urgent Escalation Queue & Field Tools (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            {/* Escalation Queue */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <AlertOctagon className="w-4 h-4 text-rose-600" />
                  Live Escalation &amp; Outbreak Queue
                </h2>
                <span className="text-[11px] font-semibold bg-rose-50 text-rose-700 px-2 py-0.5 rounded border border-rose-200">
                  {queue.length} Active
                </span>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {queue.length === 0 ? (
                  <div className="text-xs text-slate-500 border border-dashed border-slate-300 rounded-lg p-5 text-center">
                    No active escalations. Citizen reports meeting SOP-WB-04 thresholds will appear here automatically.
                  </div>
                ) : (
                  queue.map((item) => (
                    <div key={item.caseId} className="border border-rose-200 bg-rose-50/60 rounded-lg p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-rose-900">
                          {item.caseId} • {item.ward}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-2 py-0.5 rounded text-white ${
                            item.urgency === 'CRITICAL' ? 'bg-rose-600' : 'bg-amber-600'
                          }`}
                        >
                          {item.urgency}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-snug">{item.summary}</p>
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-rose-200/80">
                        <span className="text-slate-500 font-medium">Status: {item.status}</span>
                        {item.status === 'OFFICER_RESPONDED' ? (
                          <span className="text-emerald-700 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Officer Handled
                          </span>
                        ) : (
                          <button
                            onClick={() => setActiveReplyCaseId(item.caseId)}
                            className="bg-slate-900 hover:bg-slate-800 text-white font-medium px-2.5 py-1 rounded">
                            Take Over &amp; Reply
                          </button>
                        )}
                      </div>

                      {activeReplyCaseId === item.caseId && (
                        <div className="mt-2 p-2 bg-white rounded border border-slate-300 space-y-2">
                          <textarea
                            value={officerReply}
                            onChange={(e) => setOfficerReply(e.target.value)}
                            placeholder="Type direct clinical dispatch message to send directly to Citizen portal..."
                            className="w-full text-xs border border-slate-300 rounded p-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            rows={2}
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveReplyCaseId(null)}
                              className="px-2 py-1 text-slate-500 hover:text-slate-800">
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTakeoverSubmit(item.caseId)}
                              className="px-3 py-1 bg-indigo-600 text-white font-semibold rounded hover:bg-indigo-700">
                              Dispatch Reply
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Frontline Protocol & Field Tools */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <ClipboardList className="w-4 h-4 text-indigo-600" />
                Frontline Protocol &amp; Field Tools
              </h2>
              <div className="space-y-2 text-xs">
                {/* Environmental Sanitation & Work-Orders Button */}
                <button
                  onClick={onOpenSanitation}
                  className="w-full text-left p-3 rounded-lg border border-orange-200 bg-orange-50/70 hover:bg-orange-100/70 transition flex items-start gap-3"
                >
                  <Trash2 className="w-5 h-5 text-orange-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-orange-950 flex items-center gap-2">
                      <span>Environmental Sanitation &amp; Work-Orders</span>
                      {criticalSanitationCount > 0 && (
                        <span className="bg-rose-600 text-white text-[10px] px-1.5 rounded font-mono font-bold animate-pulse">
                          {criticalSanitationCount} 24h SLA
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-orange-800">
                      Geotag photos of garbage mounds, sewage overflows &amp; drinking pipe cross-contaminations for repair orders
                    </div>
                  </div>
                </button>

                {/* Vector Control & Fogging Button */}
                <button
                  onClick={onOpenVectorLarval}
                  className="w-full text-left p-3 rounded-lg border border-yellow-200 bg-yellow-50/70 hover:bg-yellow-100/70 transition flex items-start gap-3"
                >
                  <Wind className="w-5 h-5 text-yellow-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-yellow-950 flex items-center gap-2">
                      <span>Vector Larval Indices &amp; Thermal Fogging</span>
                    </div>
                    <div className="text-[11px] text-yellow-800">
                      Compute Breteau &amp; House indices, deploy thermal fogging corridors on GIS, and manage pyrethrum reserves
                    </div>
                  </div>
                </button>

                {/* Maternal & Child Immunization Register Button */}
                <button
                  onClick={onOpenImmunization}
                  className="w-full text-left p-3 rounded-lg border border-purple-200 bg-purple-50/70 hover:bg-purple-100/70 transition flex items-start gap-3"
                >
                  <Baby className="w-5 h-5 text-purple-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-purple-950 flex items-center gap-2">
                      <span>Maternal &amp; Child Immunization Register</span>
                      {overdueVaccineCount > 0 && (
                        <span className="bg-rose-600 text-white text-[10px] px-1.5 rounded font-mono font-bold">
                          {overdueVaccineCount} overdue
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-purple-800">
                      Track Td-1/2, BCG, OPV drops, Pentavalent &amp; MR; auto-generate vernacular SMS reminders for ASHA home visits
                    </div>
                  </div>
                </button>

                {/* Medicine Stock Tracker Card */}
                <button
                  onClick={onOpenMedicineStock}
                  className="w-full text-left p-3 rounded-lg border border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 transition flex items-start gap-3"
                >
                  <Pill className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-amber-950 flex items-center gap-2">
                      <span>Field Medicine Stock &amp; Emergency Refills</span>
                      {lowStockCount > 0 && (
                        <span className="bg-rose-600 text-white text-[10px] px-1.5 rounded font-mono font-bold">
                          {lowStockCount} low stock alerts
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-amber-700">
                      Track blister packs of Metformin, Telmisartan, ORS &amp; halazone with 1-click refill dispatch
                    </div>
                  </div>
                </button>

                {/* Household NCD Screening Card */}
                <button
                  onClick={onOpenHouseholdNcd}
                  className="w-full text-left p-3 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100/70 transition flex items-start gap-3"
                >
                  <ClipboardCheck className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-indigo-950 flex items-center gap-2">
                      <span>Door-to-Door Household NCD Screening (CBAC)</span>
                      {highRiskNcdCount > 0 && (
                        <span className="bg-rose-600 text-white text-[10px] px-1.5 rounded font-mono">
                          {highRiskNcdCount} high risk
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-indigo-700">
                      ASHA NPCDCS risk scoring, random capillary glucose, and auto-flagging on ward map
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Frontline Officer Copilot Chat (7 cols) */}
          <div className="lg:col-span-7 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-[560px]">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-900 text-white rounded-t-xl">
              <div>
                <h2 className="font-bold text-sm">Frontline Officer Multimodal Copilot</h2>
                <p className="text-xs text-slate-400">
                  Continuous Vernacular Voice Field Logging, SOP-WB-04 Grounding &amp; Dispatch
                </p>
              </div>
              <span className="text-xs bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 px-2.5 py-1 rounded-full font-mono">
                Officer ID: OFF-409
              </span>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/50">
              {messages.map((m) => {
                const isUser = m.role === 'user';
                return (
                  <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start gap-2.5 max-w-2xl'}`}>
                    {!isUser && (
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                        FC
                      </div>
                    )}
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-xs shadow-sm leading-relaxed ${
                        isUser
                          ? 'bg-slate-800 text-white rounded-tr-none max-w-lg'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-tl-none'
                      }`}>
                      <p className="whitespace-pre-line">{m.text}</p>
                      <div className="text-[9px] text-slate-400 mt-1 text-right">{m.timestamp}</div>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleFormSubmit} className="p-3.5 border-t border-slate-200 bg-white rounded-b-xl flex items-center gap-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Log sewage breach, dispatch fogging, check overdue vaccines, or file incident..."
                className="flex-1 border border-slate-300 rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-5 py-2 rounded-lg text-xs transition shrink-0 flex items-center gap-1.5">
                <Send className="w-3.5 h-3.5" />
                <span>Execute</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
