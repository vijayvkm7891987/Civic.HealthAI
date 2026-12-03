import React, { useState } from 'react';
import {
  X,
  Baby,
  Heart,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Send,
  MessageSquare,
  Sparkles,
  Download,
  Plus,
  RefreshCw,
  Phone,
  Home,
  ShieldCheck,
  Search,
  Filter,
  Check,
  Mic,
  Copy
} from 'lucide-react';
import {
  ImmunizationBeneficiaryRecord,
  VaccineDoseItem,
  WardGisData,
  SmsReminderLog
} from '../types';
import { generateImmunizationSmsReminder } from '../services/geminiService';

interface ImmunizationRegisterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  wards: WardGisData[];
  records: ImmunizationBeneficiaryRecord[];
  onUpdateRecord: (updatedRecord: ImmunizationBeneficiaryRecord) => void;
  onAddRecord: (newRecord: ImmunizationBeneficiaryRecord) => void;
  isOnline: boolean;
  lang: string;
}

export const ImmunizationRegisterDrawer: React.FC<ImmunizationRegisterDrawerProps> = ({
  isOpen,
  onClose,
  wards,
  records,
  onUpdateRecord,
  onAddRecord,
  isOnline,
  lang
}) => {
  const [activeTab, setActiveTab] = useState<'roster' | 'add_beneficiary' | 'sms_generator'>('roster');
  const [filterType, setFilterType] = useState<'ALL' | 'OVERDUE_ONLY' | 'INFANTS' | 'MOTHERS'>('OVERDUE_ONLY');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(records[0]?.id || null);

  // Automated SMS Generation State
  const [smsBeneficiaryId, setSmsBeneficiaryId] = useState<string>(records[0]?.id || '');
  const [generatedSmsText, setGeneratedSmsText] = useState<string>('');
  const [isGeneratingSms, setIsGeneratingSms] = useState<boolean>(false);
  const [smsDeliveryStatus, setSmsDeliveryStatus] = useState<string | null>(null);
  const [copiedNotification, setCopiedNotification] = useState<boolean>(false);

  // New Beneficiary Form State
  const [newRecipientType, setNewRecipientType] = useState<'PREGNANT_MOTHER' | 'INFANT_CHILD'>('INFANT_CHILD');
  const [newName, setNewName] = useState<string>('');
  const [newGuardian, setNewGuardian] = useState<string>('');
  const [newDobOrLmp, setNewDobOrLmp] = useState<string>('2026-08-15');
  const [newPhone, setNewPhone] = useState<string>('+91-98795-12345');
  const [newWardId, setNewWardId] = useState<string>('WARD-14');
  const [newAddress, setNewAddress] = useState<string>('House 44, North Colony, Ward 14');
  const [newGender, setNewGender] = useState<'Female' | 'Male' | 'Infant'>('Infant');

  if (!isOpen) return null;

  const totalOverdueCount = records.reduce((acc, r) => acc + r.overdueCount, 0);
  const totalMissedDropsCount = records.reduce((acc, r) => acc + r.missedDropsCount, 0);

  // Filtered beneficiaries
  const filteredRecords = records.filter((r) => {
    if (filterType === 'OVERDUE_ONLY' && r.overdueCount === 0) return false;
    if (filterType === 'INFANTS' && r.recipientType !== 'INFANT_CHILD') return false;
    if (filterType === 'MOTHERS' && r.recipientType !== 'PREGNANT_MOTHER') return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = r.beneficiaryName.toLowerCase().includes(q);
      const matchGuardian = r.guardianOrSpouseName.toLowerCase().includes(q);
      const matchPhone = r.contactPhone.toLowerCase().includes(q);
      const matchRch = r.rchIdMasked.toLowerCase().includes(q);
      return matchName || matchGuardian || matchPhone || matchRch;
    }
    return true;
  });

  const selectedRecord = records.find((r) => r.id === selectedRecordId) || records[0];

  // Mark dose as administered
  const handleAdministerDose = (recordId: string, doseId: string) => {
    const record = records.find((r) => r.id === recordId);
    if (!record) return;

    const todayStr = new Date().toISOString().slice(0, 10);
    const updatedDoses = record.doses.map((d) => {
      if (d.id === doseId) {
        return {
          ...d,
          status: 'GIVEN' as const,
          administeredDate: todayStr,
          ashaAdministeredBy: 'ASHA-W14-08 (Patel B.)',
          batchNumber: 'VAC-26J04'
        };
      }
      return d;
    });

    const overdueCount = updatedDoses.filter((d) => d.status === 'OVERDUE').length;
    const missedDropsCount = updatedDoses.filter((d) => d.status === 'MISSED_DROP').length;

    const updatedRecord: ImmunizationBeneficiaryRecord = {
      ...record,
      doses: updatedDoses,
      overdueCount,
      missedDropsCount,
      lastVisitDate: todayStr,
      highRiskOverdue: overdueCount > 0
    };

    onUpdateRecord(updatedRecord);
  };

  // Generate automated vernacular SMS for ASHA home visit
  const handleGenerateSms = async (targetRecord?: ImmunizationBeneficiaryRecord) => {
    const rec = targetRecord || records.find((r) => r.id === smsBeneficiaryId) || records[0];
    if (!rec) return;

    setIsGeneratingSms(true);
    setSmsDeliveryStatus(null);
    setCopiedNotification(false);

    const overdue = rec.doses.filter((d) => d.status === 'OVERDUE' || d.status === 'MISSED_DROP');
    const sms = await generateImmunizationSmsReminder(rec, overdue, lang);

    setGeneratedSmsText(sms);
    setSmsBeneficiaryId(rec.id);
    setIsGeneratingSms(false);
  };

  // Send simulated SMS and log to beneficiary file
  const handleDispatchSms = () => {
    const rec = records.find((r) => r.id === smsBeneficiaryId);
    if (!rec || !generatedSmsText) return;

    const newLog: SmsReminderLog = {
      id: 'SMS-' + Math.floor(1000 + Math.random() * 9000),
      sentAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      recipientPhone: rec.contactPhone,
      messageText: generatedSmsText,
      vaccineTarget: rec.doses.filter((d) => d.status === 'OVERDUE').map((d) => d.doseCode).join(', '),
      deliveryStatus: isOnline ? 'SENT_GATEWAY' : 'QUEUED_LOCAL'
    };

    const updated = {
      ...rec,
      smsReminders: [newLog, ...(rec.smsReminders || [])]
    };

    onUpdateRecord(updated);
    setSmsDeliveryStatus(isOnline ? 'SMS dispatched via National Health Gateway to recipient' : 'SMS queued locally in offline outbox; will auto-send when connected');
  };

  const handleCopySms = () => {
    if (!generatedSmsText) return;
    navigator.clipboard.writeText(generatedSmsText);
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  // Generate full UIP vaccine schedule for new beneficiary
  const handleCreateBeneficiary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const targetWard = wards.find((w) => w.wardId === newWardId) || wards[0];
    const recId = 'BEN-' + Math.floor(10000 + Math.random() * 90000);
    const rchId = 'RCH-GJ-' + Math.floor(100000 + Math.random() * 900000);

    let defaultDoses: VaccineDoseItem[] = [];

    if (newRecipientType === 'PREGNANT_MOTHER') {
      defaultDoses = [
        {
          id: 'TD-1',
          vaccineName: 'Tetanus & Adult Diphtheria (Td-1)',
          doseCode: 'Td-1',
          targetStageOrAge: 'Early Pregnancy (0-16 Weeks)',
          dueDate: '2026-10-15',
          status: 'GIVEN',
          administeredDate: '2026-10-14',
          batchNumber: 'TD-26D19'
        },
        {
          id: 'TD-2',
          vaccineName: 'Tetanus & Adult Diphtheria (Td-2)',
          doseCode: 'Td-2',
          targetStageOrAge: '4 Weeks after Td-1',
          dueDate: '2026-11-15',
          status: 'OVERDUE',
          notes: 'Missed scheduled clinic visit'
        },
        {
          id: 'TD-BOOST',
          vaccineName: 'Td Booster (if previous pregnancy within 3y)',
          doseCode: 'Td-Booster',
          targetStageOrAge: 'Alternative to Td 1 & 2',
          dueDate: '2026-12-10',
          status: 'SCHEDULED'
        }
      ];
    } else {
      // Infant UIP Schedule with Oral Drops highlighted
      defaultDoses = [
        {
          id: 'BCG-BIRTH',
          vaccineName: 'BCG (Bacillus Calmette–Guérin)',
          doseCode: 'BCG',
          targetStageOrAge: 'At Birth / within 1 yr',
          dueDate: newDobOrLmp,
          status: 'GIVEN',
          administeredDate: newDobOrLmp
        },
        {
          id: 'OPV-0',
          vaccineName: 'Oral Polio Vaccine Birth Dose',
          doseCode: 'OPV-0',
          targetStageOrAge: 'At Birth (within 15 days)',
          isOralDrop: true,
          dueDate: newDobOrLmp,
          status: 'GIVEN',
          administeredDate: newDobOrLmp
        },
        {
          id: 'HEP-B-BIRTH',
          vaccineName: 'Hepatitis B Birth Dose',
          doseCode: 'Hep-B',
          targetStageOrAge: 'At Birth (within 24 hrs)',
          dueDate: newDobOrLmp,
          status: 'GIVEN',
          administeredDate: newDobOrLmp
        },
        {
          id: 'OPV-1',
          vaccineName: 'Oral Polio Vaccine 1st Drop',
          doseCode: 'OPV-1',
          targetStageOrAge: '6 Weeks',
          isOralDrop: true,
          dueDate: '2026-09-25',
          status: 'MISSED_DROP',
          notes: 'Mother missed Wednesday session'
        },
        {
          id: 'PENTA-1',
          vaccineName: 'Pentavalent 1 (DPT + HepB + Hib)',
          doseCode: 'Penta-1',
          targetStageOrAge: '6 Weeks',
          dueDate: '2026-09-25',
          status: 'OVERDUE'
        },
        {
          id: 'ROTA-1',
          vaccineName: 'Rotavirus Vaccine 1st Drop',
          doseCode: 'Rota-1',
          targetStageOrAge: '6 Weeks',
          isOralDrop: true,
          dueDate: '2026-09-25',
          status: 'MISSED_DROP'
        },
        {
          id: 'PENTA-2',
          vaccineName: 'Pentavalent 2 (DPT + HepB + Hib)',
          doseCode: 'Penta-2',
          targetStageOrAge: '10 Weeks',
          dueDate: '2026-10-25',
          status: 'SCHEDULED'
        },
        {
          id: 'MR-1',
          vaccineName: 'Measles & Rubella 1st Dose',
          doseCode: 'MR-1',
          targetStageOrAge: '9 - 12 Months',
          dueDate: '2027-05-15',
          status: 'SCHEDULED'
        }
      ];
    }

    const overdueCount = defaultDoses.filter((d) => d.status === 'OVERDUE').length;
    const missedDropsCount = defaultDoses.filter((d) => d.status === 'MISSED_DROP').length;

    const newRecord: ImmunizationBeneficiaryRecord = {
      id: recId,
      rchIdMasked: rchId,
      recipientType: newRecipientType,
      beneficiaryName: newName,
      guardianOrSpouseName: newGuardian,
      dateOfBirthOrLmp: newDobOrLmp,
      ageDisplay: newRecipientType === 'PREGNANT_MOTHER' ? '28 Weeks Gestation' : '3.5 Months',
      gender: newGender,
      contactPhone: newPhone,
      wardId: newWardId,
      wardName: targetWard.name,
      houseAddress: newAddress,
      latitude: 22.312,
      longitude: 73.172,
      doses: defaultDoses,
      overdueCount,
      missedDropsCount,
      nextScheduledVisit: 'Tomorrow at 10:30 AM (ASHA Visit)',
      highRiskOverdue: overdueCount > 0 || missedDropsCount > 0,
      syncStatus: isOnline ? 'SYNCED' : 'PENDING_OFFLINE_SYNC',
      smsReminders: []
    };

    onAddRecord(newRecord);
    setSelectedRecordId(recId);
    setActiveTab('roster');
    setNewName('');
    setNewGuardian('');
  };

  const handleExportJson = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(records, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `immunization_register_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full max-w-2xl bg-slate-950 text-slate-100 shadow-2xl border-l border-slate-800 z-50 flex flex-col font-sans">
      {/* Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded-xl">
              <Baby className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                Maternal &amp; Child Immunization Register
              </h3>
              <p className="text-[11px] text-slate-400">
                Universal Immunization Programme (UIP) • Td Injections, Polio Missed Drops &amp; Automated SMS
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition"
            aria-label="Close Immunization Register"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Overdue Summary Stat Banner */}
        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px]">
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Total Registered</span>
            <span className="font-bold text-white font-mono text-sm">{records.length}</span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Overdue Injections</span>
            <span className={`font-bold font-mono text-sm ${totalOverdueCount > 0 ? 'text-rose-400 animate-pulse' : 'text-emerald-400'}`}>
              {totalOverdueCount} doses
            </span>
          </div>
          <div className="bg-slate-950 p-2 rounded-lg border border-slate-800 text-center">
            <span className="text-slate-400 block text-[10px]">Missed Oral Drops</span>
            <span className={`font-bold font-mono text-sm ${totalMissedDropsCount > 0 ? 'text-amber-400 font-bold' : 'text-emerald-400'}`}>
              {totalMissedDropsCount} OPV/Rota
            </span>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs font-semibold">
          <button
            onClick={() => setActiveTab('roster')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'roster'
                ? 'bg-purple-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Baby className="w-3.5 h-3.5" />
            <span>Beneficiary Roster</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('sms_generator');
              if (selectedRecord) handleGenerateSms(selectedRecord);
            }}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'sms_generator'
                ? 'bg-rose-600 text-white font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>SMS Reminders</span>
          </button>
          <button
            onClick={() => setActiveTab('add_beneficiary')}
            className={`py-1.5 rounded-md transition flex items-center justify-center gap-1.5 ${
              activeTab === 'add_beneficiary'
                ? 'bg-teal-600 text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Child/Mother</span>
          </button>
        </div>
      </div>

      {/* Main Drawer Body */}
      <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs">
        {/* Tab 1: Beneficiary Roster & Dose Manager */}
        {activeTab === 'roster' && (
          <div className="space-y-4">
            {/* Search & Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by mother/child name, RCH ID, or phone..."
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>

              <div className="flex items-center gap-1">
                {(['ALL', 'OVERDUE_ONLY', 'INFANTS', 'MOTHERS'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setFilterType(mode)}
                    className={`px-2 py-1 rounded text-[10px] font-bold transition ${
                      filterType === mode
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {mode === 'ALL'
                      ? 'All'
                      : mode === 'OVERDUE_ONLY'
                      ? '⚠️ Overdue'
                      : mode === 'INFANTS'
                      ? '👶 Infants'
                      : '🤰 Mothers'}
                  </button>
                ))}

                <button
                  onClick={handleExportJson}
                  className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded text-slate-300 ml-1"
                  title="Export Immunization Registry JSON"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Beneficiaries List */}
            <div className="space-y-3">
              {filteredRecords.length === 0 ? (
                <div className="p-8 text-center text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No beneficiaries match the current filter criteria.
                </div>
              ) : (
                filteredRecords.map((beneficiary) => {
                  const isSelected = beneficiary.id === selectedRecordId;
                  const isMother = beneficiary.recipientType === 'PREGNANT_MOTHER';
                  const overdueDoses = beneficiary.doses.filter(
                    (d) => d.status === 'OVERDUE' || d.status === 'MISSED_DROP'
                  );

                  return (
                    <div
                      key={beneficiary.id}
                      className={`rounded-xl border transition p-3.5 space-y-3 ${
                        isSelected
                          ? 'bg-slate-900 border-purple-500/80 shadow-md'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {/* Beneficiary Header */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-white">
                              {beneficiary.beneficiaryName}
                            </span>
                            <span className="text-[10px] px-2 py-0.2 rounded font-mono font-bold bg-slate-950 text-purple-300 border border-slate-800">
                              {isMother ? '🤰 Pregnant Mother' : '👶 Infant Child'} • {beneficiary.ageDisplay}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {beneficiary.rchIdMasked}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-400">
                            Guardian/Husband: <strong className="text-slate-300">{beneficiary.guardianOrSpouseName}</strong> • Ward: {beneficiary.wardName}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Address: {beneficiary.houseAddress} • Phone: {beneficiary.contactPhone}
                          </div>
                        </div>

                        {/* Status Badges */}
                        <div className="text-right shrink-0 space-y-1">
                          {overdueDoses.length > 0 ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-700 animate-pulse">
                              <AlertTriangle className="w-3 h-3 text-rose-400" />
                              {overdueDoses.length} OVERDUE / MISSED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              UP TO DATE
                            </span>
                          )}
                          <div className="text-[9px] text-slate-400 font-mono">
                            ASHA Visit: {beneficiary.nextScheduledVisit}
                          </div>
                        </div>
                      </div>

                      {/* Vaccine Dose Progress Tracker */}
                      <div className="space-y-1.5 pt-1 border-t border-slate-800">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                          Vaccination Protocol Doses (Click to Administer):
                        </span>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {beneficiary.doses.map((dose) => {
                            const isGiven = dose.status === 'GIVEN';
                            const isOverdue = dose.status === 'OVERDUE';
                            const isMissedDrop = dose.status === 'MISSED_DROP';

                            return (
                              <div
                                key={dose.id}
                                className={`p-2 rounded-lg border text-[11px] flex items-center justify-between gap-2 transition ${
                                  isGiven
                                    ? 'bg-slate-950/70 border-slate-800 text-slate-400'
                                    : isMissedDrop
                                    ? 'bg-amber-950/40 border-amber-600/80 text-amber-200'
                                    : isOverdue
                                    ? 'bg-rose-950/50 border-rose-600 text-rose-200'
                                    : 'bg-slate-950 border-slate-800 text-slate-300'
                                }`}
                              >
                                <div className="space-y-0.5 truncate">
                                  <div className="font-bold flex items-center gap-1 truncate text-white">
                                    {dose.isOralDrop && <span title="Oral Drops (Polio/Rota)">💧</span>}
                                    <span className="truncate">{dose.doseCode}: {dose.vaccineName}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-400">
                                    {dose.targetStageOrAge} • Due: {dose.dueDate}
                                  </div>
                                  {isGiven && (
                                    <div className="text-[9px] text-emerald-400 font-mono">
                                      Administered: {dose.administeredDate}
                                    </div>
                                  )}
                                  {dose.notes && (
                                    <div className="text-[9px] text-amber-300 italic">
                                      {dose.notes}
                                    </div>
                                  )}
                                </div>

                                {/* Action / Badge */}
                                <div className="shrink-0">
                                  {isGiven ? (
                                    <span className="inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                                      <Check className="w-2.5 h-2.5" /> GIVEN
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleAdministerDose(beneficiary.id, dose.id)}
                                      className={`text-[10px] font-bold px-2 py-1 rounded transition flex items-center gap-1 ${
                                        isMissedDrop || isOverdue
                                          ? 'bg-rose-600 hover:bg-rose-500 text-white shadow'
                                          : 'bg-purple-600 hover:bg-purple-500 text-white'
                                      }`}
                                    >
                                      <span>Administer</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Footer Actions (Generate SMS, Quick Reminder) */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80 text-[11px]">
                        <div className="text-slate-400 text-[10px]">
                          {beneficiary.smsReminders?.length > 0 ? (
                            <span className="text-teal-300 font-medium">
                              Last SMS: {beneficiary.smsReminders[0].sentAt} ({beneficiary.smsReminders[0].deliveryStatus})
                            </span>
                          ) : (
                            <span>No reminder sent yet</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedRecordId(beneficiary.id);
                              setActiveTab('sms_generator');
                              handleGenerateSms(beneficiary);
                            }}
                            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-2.5 py-1 rounded text-[11px] transition flex items-center gap-1 shadow-sm"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>Auto SMS Reminder</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Automated Vernacular SMS Generator */}
        {activeTab === 'sms_generator' && (
          <div className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white flex items-center gap-2 text-xs">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  Automated Vernacular SMS Reminder for ASHA Home Visit
                </span>
                <span className="text-[10px] font-mono text-purple-300 bg-purple-950 border border-purple-800 px-2 py-0.5 rounded">
                  Lang: {lang}
                </span>
              </div>

              {/* Target Beneficiary Selector */}
              <div>
                <label className="text-slate-400 text-[10px] block mb-1">Select Beneficiary with Overdue Doses</label>
                <select
                  value={smsBeneficiaryId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSmsBeneficiaryId(id);
                    const b = records.find((r) => r.id === id);
                    if (b) handleGenerateSms(b);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-xs text-white focus:ring-1 focus:ring-purple-500"
                >
                  {records.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.beneficiaryName} ({r.guardianOrSpouseName}) — {r.overdueCount} Overdue, {r.missedDropsCount} Missed Drops
                    </option>
                  ))}
                </select>
              </div>

              {/* Generated Text Box */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-slate-400 text-[10px]">Preview SMS Payload (National UIP Format)</label>
                  <button
                    type="button"
                    onClick={() => handleGenerateSms()}
                    disabled={isGeneratingSms}
                    className="text-[10px] text-teal-300 hover:underline flex items-center gap-1"
                  >
                    <RefreshCw className={`w-2.5 h-2.5 ${isGeneratingSms ? 'animate-spin' : ''}`} />
                    <span>Regenerate with AI</span>
                  </button>
                </div>

                <textarea
                  value={generatedSmsText}
                  onChange={(e) => setGeneratedSmsText(e.target.value)}
                  rows={4}
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:ring-1 focus:ring-purple-500 font-mono leading-relaxed"
                />

                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span>Characters: {generatedSmsText.length} / 160 (1 SMS Credit)</span>
                  <span>Recipient: {records.find((r) => r.id === smsBeneficiaryId)?.contactPhone}</span>
                </div>
              </div>

              {/* Dispatch Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleDispatchSms}
                  disabled={!generatedSmsText.trim()}
                  className="flex-1 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-purple-950/40"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {isOnline ? 'Dispatch SMS via Health Gateway' : 'Queue SMS Locally (Offline Outbox)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleCopySms}
                  className="py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedNotification ? 'Copied!' : 'Copy Text'}</span>
                </button>
              </div>

              {smsDeliveryStatus && (
                <div className="bg-emerald-950/70 border border-emerald-800 p-2.5 rounded-lg text-emerald-200 text-[11px] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{smsDeliveryStatus}</span>
                </div>
              )}
            </div>

            {/* Sent Reminders Audit Log for Selected Beneficiary */}
            <div className="space-y-2">
              <span className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">
                Sent SMS Reminder History
              </span>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {records.find((r) => r.id === smsBeneficiaryId)?.smsReminders?.length === 0 ? (
                  <div className="p-4 text-center text-slate-500 border border-dashed border-slate-800 rounded-lg text-[11px]">
                    No SMS messages sent to this recipient yet.
                  </div>
                ) : (
                  records
                    .find((r) => r.id === smsBeneficiaryId)
                    ?.smsReminders?.map((log) => (
                      <div key={log.id} className="bg-slate-900 border border-slate-800 p-2.5 rounded-lg space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>{log.id} • {log.sentAt}</span>
                          <span className="text-teal-300 font-bold">{log.deliveryStatus}</span>
                        </div>
                        <p className="text-slate-200 text-[11px]">{log.messageText}</p>
                      </div>
                    ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Register New Beneficiary (Mother or Child) */}
        {activeTab === 'add_beneficiary' && (
          <form onSubmit={handleCreateBeneficiary} className="space-y-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-3">
              <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                <Plus className="w-4 h-4 text-teal-400" />
                Enroll New Beneficiary into UIP Registry
              </span>

              {/* Beneficiary Type */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNewRecipientType('INFANT_CHILD')}
                  className={`p-2.5 rounded-lg border font-bold text-xs flex items-center justify-center gap-2 transition ${
                    newRecipientType === 'INFANT_CHILD'
                      ? 'bg-purple-600 text-white border-purple-500'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Baby className="w-4 h-4" />
                  <span>Infant Child</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNewRecipientType('PREGNANT_MOTHER')}
                  className={`p-2.5 rounded-lg border font-bold text-xs flex items-center justify-center gap-2 transition ${
                    newRecipientType === 'PREGNANT_MOTHER'
                      ? 'bg-rose-600 text-white border-rose-500'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <Heart className="w-4 h-4" />
                  <span>Pregnant Mother (Td)</span>
                </button>
              </div>

              {/* Personal Info */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">
                    {newRecipientType === 'PREGNANT_MOTHER' ? 'Mother Name' : 'Child Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={newRecipientType === 'PREGNANT_MOTHER' ? 'e.g., Geeta Sharma' : 'e.g., Aarav Patel'}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">
                    {newRecipientType === 'PREGNANT_MOTHER' ? 'Husband / Guardian Name' : 'Parent / Guardian Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={newGuardian}
                    onChange={(e) => setNewGuardian(e.target.value)}
                    placeholder="e.g., Ramesh Patel"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">
                    {newRecipientType === 'PREGNANT_MOTHER' ? 'LMP Date (Last Menstrual Period)' : 'Date of Birth (DOB)'}
                  </label>
                  <input
                    type="date"
                    required
                    value={newDobOrLmp}
                    onChange={(e) => setNewDobOrLmp(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs font-mono focus:ring-1 focus:ring-purple-500"
                  />
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Contact Phone Number</label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs font-mono focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Ward</label>
                  <select
                    value={newWardId}
                    onChange={(e) => setNewWardId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs focus:ring-1 focus:ring-purple-500"
                  >
                    {wards.map((w) => (
                      <option key={w.wardId} value={w.wardId}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 text-[10px] block mb-1">Household Address</label>
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2 text-white text-xs focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-2 shadow-lg shadow-teal-950/40"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Enroll &amp; Auto-Generate Complete Vaccine Protocol Schedule</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
