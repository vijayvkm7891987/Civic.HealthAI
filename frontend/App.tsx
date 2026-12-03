import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Scale, Trash2 } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { CitizenPortal } from './components/CitizenPortal';
import { FrontlineConsole } from './components/FrontlineConsole';
import { TelemetryDrawer } from './components/TelemetryDrawer';
import { WaterSamplingDrawer } from './components/WaterSamplingDrawer';
import { FaceScanModal } from './components/FaceScanModal';
import { NcdPrescriptionDrawer } from './components/NcdPrescriptionDrawer';
import { HouseholdNcdDrawer } from './components/HouseholdNcdDrawer';
import { MedicineStockDrawer } from './components/MedicineStockDrawer';
import { ImmunizationRegisterDrawer } from './components/ImmunizationRegisterDrawer';
import { ChildMalnutritionDrawer } from './components/ChildMalnutritionDrawer';
import { AbhaScannerModal } from './components/AbhaScannerModal';
import { AcousticCoughModal } from './components/AcousticCoughModal';
import { VectorLarvalDrawer } from './components/VectorLarvalDrawer';
import { SanitationInspectionDrawer } from './components/SanitationInspectionDrawer';
import {
  PersonaType,
  VernacularLang,
  Doctor,
  HospitalFacility,
  AppointmentBooking,
  SlotItem,
  EscalationCase,
  ChatMessage,
  TelemetryLog,
  WardGisData,
  GisIncident,
  WaterInspectionSample,
  NcdVitalRecord,
  PrescriptionReportRecord,
  HouseholdNcdScreeningRecord,
  MedicineStockItem,
  EmergencyRefillRequest,
  ImmunizationBeneficiaryRecord,
  HighRiskPregnancyRecord,
  ChildGrowthRecord,
  AbhaScannedCitizenProfile,
  LarvalInspectionRecord,
  ThermalFoggingRun,
  VectorChemicalStock,
  SanitationWorkOrder
} from './types';
import {
  queryCivicHealthAI,
  maskAbdmPii,
  evaluateClinicalSafety,
  analyzeGisContainmentZone,
  evaluateWaterSampleSafety
} from './services/geminiService';

const LOCAL_STORAGE_KEY_SAMPLES = 'civichealth_water_samples_v3';
const LOCAL_STORAGE_KEY_VITALS = 'civichealth_ncd_vitals_v3';
const LOCAL_STORAGE_KEY_HOUSEHOLD_NCD = 'civichealth_household_cbac_v3';
const LOCAL_STORAGE_KEY_MEDICINE_STOCK = 'civichealth_medicine_stock_v3';
const LOCAL_STORAGE_KEY_REFILL_REQUESTS = 'civichealth_refill_requests_v3';
const LOCAL_STORAGE_KEY_IMMUNIZATION = 'civichealth_immunization_registry_v3';
const LOCAL_STORAGE_KEY_CHILD_GROWTH = 'civichealth_child_growth_v3';
const LOCAL_STORAGE_KEY_HRP = 'civichealth_hrp_surveillance_v3';
const LOCAL_STORAGE_KEY_LARVAL = 'civichealth_larval_inspections_v3';
const LOCAL_STORAGE_KEY_FOGGING = 'civichealth_fogging_runs_v3';
const LOCAL_STORAGE_KEY_CHEMICALS = 'civichealth_vector_chemicals_v3';
const LOCAL_STORAGE_KEY_SANITATION = 'civichealth_sanitation_orders_v3';

export default function App() {
  const [persona, setPersona] = useState<PersonaType>('citizen');
  const [lang, setLang] = useState<VernacularLang>('en-IN');
  const [isVoiceActive, setIsVoiceActive] = useState<boolean>(false);
  const [voiceStatus, setVoiceStatus] = useState<'listening' | 'thinking' | 'speaking' | 'idle'>('idle');
  const [previewTranscript, setPreviewTranscript] = useState<string>('');
  const [readAloud, setReadAloud] = useState<boolean>(true);
  const [isTelemetryOpen, setIsTelemetryOpen] = useState<boolean>(false);
  const [isWaterSamplingOpen, setIsWaterSamplingOpen] = useState<boolean>(false);
  const [isFaceScanOpen, setIsFaceScanOpen] = useState<boolean>(false);
  const [isNcdDrawerOpen, setIsNcdDrawerOpen] = useState<boolean>(false);
  const [isHouseholdNcdOpen, setIsHouseholdNcdOpen] = useState<boolean>(false);
  const [isMedicineStockOpen, setIsMedicineStockOpen] = useState<boolean>(false);
  const [isImmunizationOpen, setIsImmunizationOpen] = useState<boolean>(false);
  const [isChildMalnutritionOpen, setIsChildMalnutritionOpen] = useState<boolean>(false);
  const [isAbhaScannerOpen, setIsAbhaScannerOpen] = useState<boolean>(false);
  const [isAcousticCoughOpen, setIsAcousticCoughOpen] = useState<boolean>(false);
  const [isVectorLarvalOpen, setIsVectorLarvalOpen] = useState<boolean>(false);
  const [isSanitationOpen, setIsSanitationOpen] = useState<boolean>(false);
  const [selectedHospitalForMap, setSelectedHospitalForMap] = useState<HospitalFacility | null>(null);

  // Network Connectivity State
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // AI Assessment in progress
  const [isAiAnalyzing, setIsAiAnalyzing] = useState<boolean>(false);
  const [aiAssessmentResult, setAiAssessmentResult] = useState<{ wardId: string; text: string } | null>(null);

  // Active sync refs to avoid stale closures in Web Speech callbacks
  const personaRef = useRef<PersonaType>(persona);
  personaRef.current = persona;

  const isVoiceActiveRef = useRef<boolean>(isVoiceActive);
  isVoiceActiveRef.current = isVoiceActive;

  const previewTranscriptRef = useRef<string>(previewTranscript);
  previewTranscriptRef.current = previewTranscript;

  // Environmental Sanitation Work-Orders State
  const [sanitationOrders, setSanitationOrders] = useState<SanitationWorkOrder[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_SANITATION);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        orderId: 'WO-SAN-88410',
        inspectionId: 'INSP-ENV-104',
        wardId: 'WARD-14',
        wardName: 'Ward 14 (Subhanpura North)',
        locationAddress: 'Junction of Lane 4 & Main Distribution Line, Subhanpura West',
        hazardType: 'POTABLE_PIPE_CROSS_CONTAMINATION',
        hazardTitle: 'Potable Drinking Pipe & Open Drainage Cross-Contamination',
        urgency: 'EMERGENCY_24H',
        description: 'Cracked 110mm PVC drinking water pipe submerged in overflowing untreated sewage drain. Fecal odor in domestic taps.',
        estimatedAffectedHouseholds: 45,
        waterborneOutbreakRisk: 'EXTREME',
        assignedEngineeringCell: 'Municipal Water Works & Drainage Cell (Rapid Repair Squad)',
        repairStatus: 'WORK_ORDER_DISPATCHED',
        recordedAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
        targetResolutionDate: 'Tomorrow, 06:00 PM',
        latitude: 22.3148,
        longitude: 73.1708,
        mapCoords: { x: 232, y: 122 },
        syncStatus: 'SYNCED',
        inspectorOfficerId: 'FIELD-INSP-409 (Solanki R.)'
      }
    ];
  });

  // Vector Chemical Supplies State
  const [vectorChemicalStock, setVectorChemicalStock] = useState<VectorChemicalStock[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_CHEMICALS);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        id: 'CHEM-PYR-02',
        name: 'Pyrethrum 2% Extract',
        formulation: 'Natural Pyrethrins in kerosene/diesel base',
        category: 'ADULTICIDE_FOGGING',
        currentStockLitresOrKg: 35,
        minimumThreshold: 50,
        packagingUnit: 'Litres',
        batchNumber: 'PYR-26E10',
        expiryDate: '12/2027'
      },
      {
        id: 'CHEM-TEM-50',
        name: 'Temephos (Abate) 50% EC',
        formulation: 'Organophosphate Larvicide granules',
        category: 'LARVICIDE_GRANULES',
        currentStockLitresOrKg: 18,
        minimumThreshold: 20,
        packagingUnit: 'Litres',
        batchNumber: 'TEM-26K04',
        expiryDate: '09/2028'
      }
    ];
  });

  // Larval Inspection Records
  const [larvalRecords, setLarvalRecords] = useState<LarvalInspectionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_LARVAL);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        inspectionId: 'VEC-901',
        inspectorName: 'Field Inspector R. Solanki (OFF-409)',
        wardId: 'WARD-14',
        wardName: 'Ward 14 (Subhanpura North)',
        householdsInspected: 50,
        householdsPositive: 6,
        containersInspected: 180,
        containersPositive: 14,
        houseIndexPercent: 12.0,
        breteauIndex: 28.0,
        containerIndexPercent: 7.7,
        dominantSpecies: 'AEDES_AEGYPTI',
        keyBreedingSites: ['Desert water coolers', 'Discarded vehicle tires'],
        abatementApplied: 'TEMEPHOS_GRANULES',
        recordedAt: new Date(Date.now() - 3600 * 1000 * 6).toISOString(),
        latitude: 22.3142,
        longitude: 73.1704,
        syncStatus: 'SYNCED'
      }
    ];
  });

  // Thermal Fogging Runs
  const [foggingRuns, setFoggingRuns] = useState<ThermalFoggingRun[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_FOGGING);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        runId: 'FOG-101',
        wardId: 'WARD-14',
        wardName: 'Ward 14 (Subhanpura North)',
        operatorTeam: 'Vector Squad Alpha',
        chemicalUsed: 'PYRETHRUM_2_EXTRACT',
        quantityLitres: 15,
        streetsCoveredCount: 18,
        corridorName: 'North Water Tank to Subhanpura Slum Lanes',
        foggingStartTime: '06:30 AM',
        foggingEndTime: '08:15 AM',
        routeCoordinates: [
          { x: 190, y: 110 },
          { x: 235, y: 125 },
          { x: 280, y: 140 }
        ],
        status: 'COMPLETED',
        populationProtected: 12400
      }
    ];
  });

  // High-Risk Pregnancy (HRP) Surveillance Database
  const [hrpRecords, setHrpRecords] = useState<HighRiskPregnancyRecord[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_HRP);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        hrpId: 'HRP-901',
        motherName: 'Kavita Solanki',
        spouseName: 'Rajesh Solanki',
        age: 29,
        rchId: 'RCH-GJ-771204',
        wardId: 'WARD-14',
        wardName: 'Ward 14 (Subhanpura North)',
        address: 'Tenement 4, Lane 2, Near Water Tank',
        contactPhone: '+91-98240-55123',
        gravida: 2,
        para: 1,
        gestationalWeeks: 34,
        expectedDeliveryDate: '2026-12-28',
        bloodPressure: '158/98 mmHg',
        hemoglobinGPerDl: 7.8,
        dangerSigns: ['GESTATIONAL_HYPERTENSION', 'SEVERE_ANEMIA_UNDER_8', 'PREVIOUS_CESAREAN_SECTION'],
        riskSeverity: 'CRITICAL_TRANSFER_NEEDED',
        transferFacilityName: 'SSG Civil Hospital Obstetric Triage Bay B',
        transferDistanceKm: 4.8,
        ambulanceEtaMinutes: 14,
        is108TransferDispatched: false,
        corridorStatus: 'STANDBY',
        latitude: 22.3142,
        longitude: 73.1704,
        recordedAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString()
      }
    ];
  });

  // Child Malnutrition Records
  const [childGrowthRecords, setChildGrowthRecords] = useState<ChildGrowthRecord[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_CHILD_GROWTH);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        growthId: 'GROW-101',
        childName: 'Pooja Vasava',
        guardianName: 'Kailashben Vasava',
        gender: 'Female',
        dateOfBirth: '2025-11-10',
        ageInMonths: 13,
        wardId: 'WARD-14',
        wardName: 'Ward 14 (Subhanpura North)',
        address: 'Slum Tenement 18, Subhanpura West',
        contactPhone: '+91-98795-44210',
        weightKg: 6.4,
        heightCm: 72.5,
        muacMm: 112,
        muacCategory: 'SAM_RED',
        wfaZScore: -3.2,
        wfaGrade: 'SEVERE_UNDERWEIGHT',
        hasBilateralPittingEdema: false,
        appetiteTestPassed: true,
        isSamFlagged: true,
        referralStatus: 'REFERRED_TO_NRC',
        rutfAdministeredPacks: 8,
        ashaWorkerId: 'ASHA-W14-08 (Patel B.)',
        recordedAt: new Date(Date.now() - 3600 * 1000 * 8).toISOString(),
        latitude: 22.3128,
        longitude: 73.1714,
        syncStatus: 'SYNCED'
      }
    ];
  });

  // Maternal & Child Immunization Registry State
  const [immunizationRecords, setImmunizationRecords] = useState<ImmunizationBeneficiaryRecord[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_IMMUNIZATION);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        id: 'BEN-101',
        rchIdMasked: 'RCH-GJ-884102',
        recipientType: 'INFANT_CHILD',
        beneficiaryName: 'Aarav Patel',
        guardianOrSpouseName: 'Ramesh & Geeta Patel',
        dateOfBirthOrLmp: '2026-08-10',
        ageDisplay: '3.5 Months',
        gender: 'Male',
        contactPhone: '+91-98240-XXXXX',
        wardId: 'WARD-14',
        wardName: 'Ward 14 (Subhanpura North)',
        houseAddress: 'Tenement 12, Sector 3, Near Water Tank',
        latitude: 22.3135,
        longitude: 73.1712,
        doses: [
          {
            id: 'BCG-BIRTH',
            vaccineName: 'BCG',
            doseCode: 'BCG',
            targetStageOrAge: 'At Birth',
            dueDate: '2026-08-10',
            status: 'GIVEN',
            administeredDate: '2026-08-10'
          },
          {
            id: 'OPV-1',
            vaccineName: 'Oral Polio Vaccine 1st Drop',
            doseCode: 'OPV-1',
            targetStageOrAge: '6 Weeks',
            isOralDrop: true,
            dueDate: '2026-09-21',
            status: 'MISSED_DROP'
          }
        ],
        overdueCount: 1,
        missedDropsCount: 1,
        lastVisitDate: '2026-08-10',
        nextScheduledVisit: 'Tomorrow at 10:00 AM (ASHA Visit)',
        highRiskOverdue: true,
        syncStatus: 'SYNCED',
        smsReminders: []
      }
    ];
  });

  // Medicine Stock
  const [medicineStock, setMedicineStock] = useState<MedicineStockItem[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_MEDICINE_STOCK);
      if (saved) return JSON.parse(saved);
    } catch (_) {}
    return [
      {
        id: 'MED-IFA-RED',
        drugCode: 'IFA-RED-60MG',
        name: 'Iron & Folic Acid Red Tablets',
        strength: '60mg Iron + 500mcg FA',
        category: 'MATERNAL_ANEMIA_IFA',
        packagingUnit: 'Strip (100 IFA Red Tabs)',
        currentStock: 12,
        minimumThreshold: 25,
        batchNumber: 'IFA-26F02',
        expiryDate: '11/2027',
        dailyConsumptionRate: 3,
        lastRestockedDate: 'Nov 15, 2026'
      },
      {
        id: 'MED-MET-500',
        drugCode: 'MET-500-IP',
        name: 'Metformin Hydrochloride',
        strength: '500 mg',
        category: 'NCD_DIABETES',
        packagingUnit: 'Blister Pack (10 tabs)',
        currentStock: 14,
        minimumThreshold: 25,
        batchNumber: 'MET-26E04',
        expiryDate: '10/2027',
        dailyConsumptionRate: 4,
        lastRestockedDate: 'Nov 20, 2026'
      }
    ];
  });

  const [refillRequests, setRefillRequests] = useState<EmergencyRefillRequest[]>([]);
  const [householdScreenings, setHouseholdScreenings] = useState<HouseholdNcdScreeningRecord[]>([]);
  const [vitalsHistory, setVitalsHistory] = useState<NcdVitalRecord[]>([]);
  const [prescriptions, setPrescriptions] = useState<PrescriptionReportRecord[]>([]);
  const [waterSamples, setWaterSamples] = useState<WaterInspectionSample[]>([]);

  // GIS Wards
  const [wards, setWards] = useState<WardGisData[]>([
    {
      wardId: 'WARD-14',
      name: 'Ward 14 (Subhanpura North)',
      zone: 'North District Zone',
      path: 'M 140 60 L 320 50 L 340 180 L 190 200 L 130 140 Z',
      center: { x: 230, y: 120 },
      population: 48500,
      averageChlorineMgL: 0.05,
      chlorineStatus: 'DEFICIT',
      riskScore: 88,
      isContainmentZone: true,
      containmentTaggedAt: '10:45 AM (SOP-WB-04)',
      containmentOrders: 'Enact 500m perimeter around Subhanpura Tank; deploy chlorine booster tankers.',
      ncdHighRiskCount: 1,
      maternalAnemiaCount: 2,
      hrpCount: 1,
      samChildCount: 1,
      breteauIndexMax: 28.0,
      oralPrecancerCount: 1,
      sanitationBreachesCount: 1
    },
    {
      wardId: 'WARD-07',
      name: 'Ward 7 (Alkapuri West)',
      zone: 'West Central Zone',
      path: 'M 320 50 L 480 70 L 460 210 L 340 180 Z',
      center: { x: 400, y: 130 },
      population: 52000,
      averageChlorineMgL: 0.14,
      chlorineStatus: 'BORDERLINE',
      riskScore: 62,
      isContainmentZone: false,
      hrpCount: 0,
      samChildCount: 0
    },
    {
      wardId: 'WARD-12',
      name: 'Ward 12 (Mandvi Old City)',
      zone: 'East Heritage Zone',
      path: 'M 190 200 L 340 180 L 360 320 L 210 330 Z',
      center: { x: 270, y: 250 },
      population: 64000,
      averageChlorineMgL: 0.08,
      chlorineStatus: 'DEFICIT',
      riskScore: 78,
      isContainmentZone: false,
      hrpCount: 0,
      samChildCount: 0
    },
    {
      wardId: 'WARD-18',
      name: 'Ward 18 (Makarpura South)',
      zone: 'South Industrial Corridor',
      path: 'M 340 180 L 460 210 L 510 340 L 360 320 Z',
      center: { x: 420, y: 260 },
      population: 58000,
      averageChlorineMgL: 0.28,
      chlorineStatus: 'OPTIMAL',
      riskScore: 28,
      isContainmentZone: false,
      hrpCount: 0,
      samChildCount: 0
    },
    {
      wardId: 'WARD-09',
      name: 'Ward 9 (Gotri Green Belt)',
      zone: 'North-West Zone',
      path: 'M 480 70 L 630 90 L 610 240 L 460 210 Z',
      center: { x: 550, y: 150 },
      population: 41000,
      averageChlorineMgL: 0.32,
      chlorineStatus: 'OPTIMAL',
      riskScore: 22,
      isContainmentZone: false,
      hrpCount: 0,
      samChildCount: 0
    }
  ]);

  // GIS Incidents
  const [incidents, setIncidents] = useState<GisIncident[]>([
    {
      id: 'INC-901',
      wardId: 'WARD-14',
      type: 'acute_diarrhea',
      categoryLabel: 'Acute Diarrheal Cluster',
      x: 215,
      y: 110,
      lat: 22.3142,
      lng: 73.1704,
      severity: 'CRITICAL',
      reportedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
      casesReported: 6,
      chlorineResidualMgL: 0.04,
      address: 'Near North Water Booster Tank, Sector 3'
    },
    {
      id: 'SAN-PIN-01',
      wardId: 'WARD-14',
      type: 'sanitation_breach_hotspot',
      categoryLabel: 'Sewage Ingress into Potable Pipe',
      x: 232,
      y: 122,
      lat: 22.3148,
      lng: 73.1708,
      severity: 'CRITICAL',
      reportedAt: new Date(Date.now() - 3600 * 1000 * 5).toISOString(),
      casesReported: 45,
      address: 'Lane 4 & Main Supply Line Junction, Subhanpura West',
      workOrderId: 'WO-SAN-88410',
      sanitationHazard: 'Potable Pipe Cross-Contamination',
      repairStatus: 'WORK_ORDER_DISPATCHED'
    },
    {
      id: 'HRP-PIN-01',
      wardId: 'WARD-14',
      type: 'high_risk_pregnancy',
      categoryLabel: 'HRP: Gestational HTN & Anemia',
      x: 235,
      y: 120,
      lat: 22.3142,
      lng: 73.1704,
      severity: 'CRITICAL',
      reportedAt: new Date(Date.now() - 3600 * 1000 * 4).toISOString(),
      casesReported: 1,
      address: 'Tenement 4, Lane 2 (Kavita Solanki)',
      hrpMotherName: 'Kavita Solanki',
      bloodPressure: '158/98 mmHg',
      hemoglobinGPerDl: '7.8 g/dL',
      hrpDangerSigns: ['Gestational HTN', 'Severe Anemia <8g', 'Prev C-Section'],
      transferHospital: 'SSG Civil Hospital Obstetric Bay'
    }
  ]);

  // Doctors
  const [doctors] = useState<Doctor[]>([
    {
      id: 'DOC-101',
      name: 'Dr. Ananya Mehta (MD, Internal Medicine)',
      facility: 'Ward 14 Urban Health Center',
      modes: ['Physical OPD', 'Teleconsultation'],
      phone: '+91-265-2421101',
      teleLink: 'https://meet.civichealth.gov.in/opd-mehta',
      nextSlot: 'Tomorrow, 09:30 AM',
      fee: 'Free (Govt OPD)',
      specialty: 'Internal Medicine, Chest Clinic & Diabetes'
    },
    {
      id: 'DOC-102',
      name: 'Dr. Rajeshwar Nair (Pediatrics & Fever Clinic)',
      facility: 'Subhanpura Community Polyclinic',
      modes: ['Physical OPD', 'Teleconsultation'],
      phone: '+91-265-2421102',
      teleLink: 'https://meet.civichealth.gov.in/opd-nair',
      nextSlot: 'Tomorrow, 11:00 AM',
      fee: 'Free (Govt OPD)',
      specialty: 'Pediatrics, UIP Immunization & SAM Nutrition'
    },
    {
      id: 'DOC-103',
      name: 'Dr. Kavita Shah (Tele-Triage & Maternal Care)',
      facility: 'Central Telemedicine Hub',
      modes: ['Teleconsultation Only'],
      phone: '+91-265-2421199',
      teleLink: 'https://meet.civichealth.gov.in/tele-shah',
      nextSlot: 'Today, 04:00 PM',
      fee: 'Free (eSanjeevani / ABDM)',
      specialty: 'Tele-Dermatology & High-Risk Obstetric Triage'
    }
  ]);

  // Hospitals
  const [hospitals] = useState<HospitalFacility[]>([
    {
      id: 'HOSP-01',
      name: 'Ward 14 Urban Primary Health Center (UPHC)',
      type: 'Primary Care, UIP Immunization, DOTS TB & NCD Center',
      distance: '2.1 km',
      eta: '8 mins',
      phone: '+91-265-2421234',
      address: 'Subhanpura Main Rd, Near North Water Tank, Ward 14',
      coords: '22.3119° N, 73.1723° E',
      mapQuery: 'Subhanpura+Urban+Health+Center+Vadodara',
      steps: [
        'Head north on Ward 14 Main Avenue for 1.2 km.',
        'Turn right at North Zone Water Tank junction.',
        'Arrive at Ward 14 UPHC Gate 1 (DOTS TB Desk & Pharmacy).'
      ]
    },
    {
      id: 'HOSP-02',
      name: 'SSG Civil & District General Hospital',
      type: '24x7 Trauma, ICU, Obstetric HDU, NRC Stabilization Unit, Head & Neck Oncology',
      distance: '4.8 km',
      eta: '14 mins',
      phone: '+91-265-2424848',
      address: 'Jail Road, Indira Avenue, Vadodara',
      coords: '22.3023° N, 73.1912° E',
      mapQuery: 'SSG+Hospital+Vadodara',
      steps: [
        'Take Ring Road East toward Station Circle (3.1 km).',
        'Follow Emergency/Trauma green signage onto Jail Road.',
        'Enter Emergency Triage Bay B (24x7 Ambulance & Obstetric Transfer).'
      ]
    }
  ]);

  const [bookings, setBookings] = useState<AppointmentBooking[]>([
    {
      bookingId: 'APT-88410',
      mode: 'Physical OPD Visit',
      doctor: 'Dr. Ananya Mehta',
      facility: 'Ward 14 Urban Health Center',
      date: 'Tomorrow, Dec 3',
      time: '09:30 AM',
      contact: '+91-265-2421101',
      status: 'CONFIRMED'
    }
  ]);

  const [slotsDB, setSlotsDB] = useState<Record<string, SlotItem[]>>({
    'Tomorrow, Dec 3': [
      { time: '09:30 AM', status: 'BOOKED', wait: 'Booked (APT-88410)', doctor: 'Dr. Ananya Mehta' },
      { time: '11:00 AM', status: 'OPEN', wait: '~8 min wait', doctor: 'Dr. Rajeshwar Nair' },
      { time: '02:30 PM', status: 'OPEN', wait: 'Video / OPD', doctor: 'Dr. Kavita Shah' },
      { time: '04:30 PM', status: 'LIMITED', wait: '1 slot left', doctor: 'Dr. Ananya Mehta' }
    ]
  });

  const [queue, setQueue] = useState<EscalationCase[]>([]);
  const [telemetryLogs, setTelemetryLogs] = useState<TelemetryLog[]>([]);
  const [citizenMessages, setCitizenMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'model',
      text: 'Namaste! I am your CivicHealth AI Assistant.\n\nYou can use the interactive Calendar under Slot Explorer to select any date & time for your OPD visit, or click the Microphone button next to the camera below to speak your request hands-free.',
      timestamp: 'Just now'
    }
  ]);
  const [frontlineMessages, setFrontlineMessages] = useState<ChatMessage[]>([
    {
      id: 'init-frontline',
      role: 'model',
      text: 'Frontline Copilot online (Officer ID: OFF-409). Interactive calendar appointments, oral mucosal precancer vouchers, and vector larval surveillance are active.',
      timestamp: 'Just now'
    }
  ]);

  // Speech Recognition ref for Continuous Hands-Free Voice
  const recognitionRef = useRef<any>(null);
  const silenceTimerRef = useRef<any>(null);
  const speechBufferRef = useRef<string>('');

  const logEvent = useCallback(
    (agent: string, toolName: string, args: any, result: any, status: 'OK' | 'GUARDRAIL_TRIGGERED' | 'PII_MASKED' = 'OK') => {
      const newLog: TelemetryLog = {
        id: 'log-' + Math.random().toString(36).substr(2, 9),
        timestamp: new Date().toLocaleTimeString(),
        agent,
        toolName,
        args,
        result,
        status
      };
      setTelemetryLogs((prev) => [newLog, ...prev]);
    },
    []
  );

  // Web Speech synthesis helper
  const speakUtterance = useCallback(
    (text: string): Promise<void> => {
      return new Promise((resolve) => {
        if (!readAloud || !('speechSynthesis' in window)) {
          resolve();
          return;
        }
        window.speechSynthesis.cancel();
        setVoiceStatus('speaking');
        const cleanText = text.replace(/[*_#`[\]()]/g, '');
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = lang;
        utterance.onend = () => {
          setVoiceStatus('idle');
          resolve();
        };
        utterance.onerror = () => {
          setVoiceStatus('idle');
          resolve();
        };
        window.speechSynthesis.speak(utterance);
      });
    },
    [lang, readAloud]
  );

  // Forward declarations for voice and chat
  const handleCancelBooking = useCallback(
    (bookingId: string) => {
      let target = bookings.find((b) => b.bookingId.toUpperCase() === bookingId.toUpperCase() && b.status === 'CONFIRMED');
      if (!target) {
        target = bookings.find((b) => b.status === 'CONFIRMED');
      }

      if (!target) {
        const reply = 'You currently have no active confirmed bookings to cancel.';
        setCitizenMessages((prev) => [
          ...prev,
          {
            id: 'msg-c-err-' + Date.now(),
            role: 'model',
            text: reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        speakUtterance(reply);
        return;
      }

      setBookings((prev) =>
        prev.map((b) => (b.bookingId === target?.bookingId ? { ...b, status: 'CANCELLED' } : b))
      );

      const reply = `Appointment Cancelled (${target.bookingId}): Slot released back to public queue.`;
      setCitizenMessages((prev) => [
        ...prev,
        {
          id: 'msg-c-' + Date.now(),
          role: 'model',
          text: reply,
          metaBadge: 'Slot Released to Public Queue',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      speakUtterance(`Appointment ${target.bookingId} cancelled.`);
    },
    [bookings, speakUtterance]
  );

  const handleBookDirectSlot = useCallback(
    (dateKey: string, slotIndex: number, mode: string) => {
      const currentList = slotsDB[dateKey] || [];
      const slot = currentList[slotIndex];
      if (!slot || slot.status === 'BOOKED') return;

      const bookingId = 'APT-' + Math.floor(10000 + Math.random() * 90000);
      const docObj = doctors.find((d) => d.name.includes(slot.doctor.split(' ')[1])) || doctors[0];

      const updatedSlots = { ...slotsDB };
      updatedSlots[dateKey][slotIndex] = {
        ...slot,
        status: 'BOOKED',
        wait: `Booked (${bookingId})`
      };
      setSlotsDB(updatedSlots);

      const newBooking: AppointmentBooking = {
        bookingId,
        mode,
        doctor: slot.doctor,
        facility: docObj.facility,
        date: dateKey,
        time: slot.time,
        contact: docObj.phone,
        teleLink: mode.includes('Teleconsultation') ? docObj.teleLink : undefined,
        status: 'CONFIRMED'
      };
      setBookings((prev) => [newBooking, ...prev]);

      const reply = `Appointment Confirmed (${bookingId})!\n• ${mode} with ${slot.doctor} (${docObj.facility})\n• Date: ${dateKey} at ${slot.time}\n• Direct facility phone: ${docObj.phone}`;
      setCitizenMessages((prev) => [
        ...prev,
        {
          id: 'msg-b-' + Date.now(),
          role: 'model',
          text: reply,
          metaBadge: `Token Ref: ${bookingId}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      speakUtterance(`Appointment ${bookingId} confirmed with ${slot.doctor}.`);
    },
    [doctors, slotsDB, speakUtterance]
  );

  const handleDispatchAmbulance = useCallback(() => {
    const ambId = 'AMB-' + Math.floor(1000 + Math.random() * 9000);
    const newCase: EscalationCase = {
      caseId: ambId,
      ward: 'Ward 14 (Live GPS)',
      urgency: 'CRITICAL',
      summary: 'Citizen dispatched 108 Emergency ALS Ambulance. Real-time GPS corridor to SSG Civil Hospital.',
      status: 'AMBULANCE_DISPATCHED',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setQueue((prev) => [newCase, ...prev]);
    setSelectedHospitalForMap(hospitals[1]);

    const reply = `Emergency 108 ALS Ambulance Dispatched (${ambId})!\n• Unit AMB-GJ06-108 is en route to your GPS location (ETA: 6 minutes).\n• Emergency toll-free: 108\n• Guided corridor to SSG Civil & Trauma Hospital opened.`;
    setCitizenMessages((prev) => [
      ...prev,
      {
        id: 'msg-amb-' + Date.now(),
        role: 'model',
        text: reply,
        metaBadge: '108 ALS En Route',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    speakUtterance('Emergency ambulance dispatched. Estimated arrival is 6 minutes.');
  }, [hospitals, speakUtterance]);

  // Citizen Message Processing Router
  const processCitizenMessage = useCallback(
    async (rawText: string, imageBase64?: string) => {
      const { sanitized: text } = maskAbdmPii(rawText);
      const userMsg: ChatMessage = {
        id: 'msg-' + Date.now(),
        role: 'user',
        text,
        imagePreview: imageBase64,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setCitizenMessages((prev) => [...prev, userMsg]);

      const lower = text.toLowerCase();

      // Clinical boundary safety guardrail check
      const guard = evaluateClinicalSafety(text);
      if (guard.triggered) {
        const aiMsg: ChatMessage = {
          id: 'msg-guard-' + Date.now(),
          role: 'model',
          text: `${guard.htmlWarning}\n\nWould you like me to connect you with Dr. Kavita Shah (+91-265-2421199)?`,
          metaBadge: 'Clinical Boundary Enforced',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setCitizenMessages((prev) => [...prev, aiMsg]);
        await speakUtterance(guard.spoken);
        return;
      }

      // 1. Cancel booking voice command
      if (lower.includes('cancel')) {
        const match = text.match(/APT-\d+/i);
        handleCancelBooking(match ? match[0] : '');
        return;
      }

      // 2. Emergency 108 Ambulance voice command
      if (lower.includes('ambulance') || lower.includes('108') || lower.includes('emergency vehicle') || lower.includes('urgent transport')) {
        handleDispatchAmbulance();
        return;
      }

      // 3. Face Scan / Skin / Oral Mucosa / Anemia Eyelid
      if (
        lower.includes('face scan') ||
        lower.includes('skin scan') ||
        lower.includes('oral') ||
        lower.includes('mouth') ||
        lower.includes('ulcer') ||
        lower.includes('leukoplakia') ||
        lower.includes('eyelid') ||
        lower.includes('anemia') ||
        lower.includes('pallor') ||
        lower.includes('hemoglobin') ||
        lower.includes('rash')
      ) {
        setIsFaceScanOpen(true);
        const reply = "Opening the Face, Oral Mucosa & Eyelid Anemia Scanner. Align your face, lower eyelid, or inner mouth with the guide.";
        setCitizenMessages((prev) => [
          ...prev,
          {
            id: 'msg-cmd-' + Date.now(),
            role: 'model',
            text: reply,
            metaBadge: 'Scanner Activated',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        await speakUtterance(reply);
        return;
      }

      // 4. NCD Vitals / Blood Pressure / Sugar / Diabetes / Prescription
      if (
        lower.includes('bp') ||
        lower.includes('blood pressure') ||
        lower.includes('blood sugar') ||
        lower.includes('sugar') ||
        lower.includes('glucose') ||
        lower.includes('diabetes') ||
        lower.includes('vitals') ||
        lower.includes('prescription')
      ) {
        setIsNcdDrawerOpen(true);
        const reply = "Opening your NCD Vitals & Prescription Reporting tool. You can review Blood Pressure and Blood Sugar trends or scan a prescription.";
        setCitizenMessages((prev) => [
          ...prev,
          {
            id: 'msg-cmd-' + Date.now(),
            role: 'model',
            text: reply,
            metaBadge: 'NCD Tracker Opened',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        await speakUtterance(reply);
        return;
      }

      // 5. Vaccines & Immunization
      if (
        lower.includes('vaccin') ||
        lower.includes('immuniz') ||
        lower.includes('polio') ||
        lower.includes('tetanus') ||
        lower.includes('baby') ||
        lower.includes('mcp')
      ) {
        setIsImmunizationOpen(true);
        const reply = "Opening Maternal & Child Immunization Registry. You can check Td doses, infant schedules, and missed drops.";
        setCitizenMessages((prev) => [
          ...prev,
          {
            id: 'msg-cmd-' + Date.now(),
            role: 'model',
            text: reply,
            metaBadge: 'Vaccine Register Opened',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        await speakUtterance(reply);
        return;
      }

      // 6. ABHA scan / Ayushman
      if (lower.includes('abha') || lower.includes('ayushman') || lower.includes('pmjay') || lower.includes('health card') || lower.includes('qr')) {
        setIsAbhaScannerOpen(true);
        const reply = "Opening ABHA Card QR Scanner to verify Ayushman Bharat coverage and auto-fill your profile.";
        setCitizenMessages((prev) => [
          ...prev,
          {
            id: 'msg-cmd-' + Date.now(),
            role: 'model',
            text: reply,
            metaBadge: 'ABHA Scanner Opened',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        await speakUtterance(reply);
        return;
      }

      // 7. Cough scan / TB screening
      if (lower.includes('cough') || lower.includes('tb') || lower.includes('tuberculosis') || lower.includes('sputum')) {
        setIsAcousticCoughOpen(true);
        const reply = "Opening Acoustic Cough Screening. Record your cough bursts for spectrogram classification and free NTEP sputum testing referral.";
        setCitizenMessages((prev) => [
          ...prev,
          {
            id: 'msg-cmd-' + Date.now(),
            role: 'model',
            text: reply,
            metaBadge: 'Cough Scanner Opened',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        await speakUtterance(reply);
        return;
      }

      // 8. Hospital navigation / Map
      if (lower.includes('hospital') || lower.includes('map') || lower.includes('direction') || lower.includes('route') || lower.includes('where is')) {
        setSelectedHospitalForMap(hospitals[0]);
        const reply = `Guided GPS route opened for ${hospitals[0].name} (${hospitals[0].distance}, ETA ${hospitals[0].eta}). Follow turn-by-turn directions above.`;
        setCitizenMessages((prev) => [
          ...prev,
          {
            id: 'msg-cmd-' + Date.now(),
            role: 'model',
            text: reply,
            metaBadge: 'GPS Route Active',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        await speakUtterance(reply);
        return;
      }

      // 9. Direct doctor booking by voice
      if (lower.includes('book') && (lower.includes('appointment') || lower.includes('opd') || lower.includes('teleconsult') || lower.includes('slot') || lower.includes('doctor'))) {
        const isTele = lower.includes('tele') || lower.includes('video') || lower.includes('online');
        const matchedDoc = doctors.find(d => lower.includes(d.name.toLowerCase().split(' ')[1])) || doctors[0];
        const dateStr = lower.includes('today') ? 'Today' : 'Tomorrow, Dec 3';
        const modeStr = isTele ? 'Teleconsultation (Video/Audio)' : 'Physical OPD Visit';
        handleBookDirectSlot(dateStr, 1, modeStr);
        return;
      }

      // General LLM Response
      setVoiceStatus('thinking');
      const aiResponse = await queryCivicHealthAI(text, 'citizen', lang, imageBase64 ? imageBase64.split(',')[1] : undefined);
      setCitizenMessages((prev) => [
        ...prev,
        {
          id: 'msg-ai-' + Date.now(),
          role: 'model',
          text: aiResponse,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      await speakUtterance(aiResponse);
    },
    [doctors, handleBookDirectSlot, handleCancelBooking, handleDispatchAmbulance, hospitals, lang, speakUtterance]
  );

  const processFrontlineMessage = useCallback(
    async (rawText: string) => {
      const { sanitized: text } = maskAbdmPii(rawText);
      setFrontlineMessages((prev) => [
        ...prev,
        {
          id: 'msg-fl-' + Date.now(),
          role: 'user',
          text,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);

      const lower = text.toLowerCase();
      if (lower.includes('sam') || lower.includes('muac') || lower.includes('malnutrition') || lower.includes('nrc')) {
        setIsChildMalnutritionOpen(true);
        return;
      }
      if (lower.includes('sanitation') || lower.includes('sewage') || lower.includes('garbage') || lower.includes('pipe')) {
        setIsSanitationOpen(true);
        return;
      }
      if (lower.includes('vector') || lower.includes('fogging') || lower.includes('larv') || lower.includes('breteau')) {
        setIsVectorLarvalOpen(true);
        return;
      }
      if (lower.includes('vaccin') || lower.includes('immun') || lower.includes('drop') || lower.includes('polio')) {
        setIsImmunizationOpen(true);
        return;
      }
      if (lower.includes('stock') || lower.includes('medicine')) {
        setIsMedicineStockOpen(true);
        return;
      }
      if (lower.includes('cbac') || lower.includes('household')) {
        setIsHouseholdNcdOpen(true);
        return;
      }

      setVoiceStatus('thinking');
      const aiResponse = await queryCivicHealthAI(text, 'frontline', lang);
      setFrontlineMessages((prev) => [
        ...prev,
        {
          id: 'msg-fl-ai-' + Date.now(),
          role: 'model',
          text: aiResponse,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      await speakUtterance(aiResponse);
    },
    [lang, speakUtterance]
  );

  // References to keep callbacks current in speech listener
  const processCitizenMessageRef = useRef(processCitizenMessage);
  processCitizenMessageRef.current = processCitizenMessage;

  const processFrontlineMessageRef = useRef(processFrontlineMessage);
  processFrontlineMessageRef.current = processFrontlineMessage;

  // Flush speech function using current refs
  const flushContinuousVoice = useCallback(() => {
    clearTimeout(silenceTimerRef.current);
    const currentBuffer = speechBufferRef.current.trim();
    const currentInterim = previewTranscriptRef.current.trim();
    const utterance = (currentBuffer + ' ' + currentInterim).trim();
    speechBufferRef.current = '';
    setPreviewTranscript('');

    if (!utterance) return;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
    }

    if (personaRef.current === 'citizen') {
      processCitizenMessageRef.current(utterance);
    } else {
      processFrontlineMessageRef.current(utterance);
    }
  }, []);

  const flushContinuousVoiceRef = useRef(flushContinuousVoice);
  flushContinuousVoiceRef.current = flushContinuousVoice;

  // Continuous Voice Speech Recognition Listening
  const startSpeechListening = useCallback(() => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert('Speech recognition is not natively supported in this browser. Please use Chrome/Edge.');
      setIsVoiceActive(false);
      return;
    }

    try {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }

      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = lang;

      rec.onstart = () => {
        setVoiceStatus('listening');
      };

      rec.onresult = (event: any) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const trans = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            final += trans + ' ';
          } else {
            interim += trans;
          }
        }

        const currentText = (speechBufferRef.current + ' ' + final + interim).trim();
        setPreviewTranscript(currentText);

        if (final) {
          speechBufferRef.current = (speechBufferRef.current + ' ' + final).trim();
        }

        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          flushContinuousVoiceRef.current();
        }, 1800);
      };

      rec.onerror = (e: any) => {
        if (e.error !== 'no-speech') {
          console.warn('Speech recognition warning:', e.error);
          if (e.error === 'not-allowed') {
            alert('Microphone access was denied. Please allow microphone permissions in your browser.');
            setIsVoiceActive(false);
            setVoiceStatus('idle');
          }
        }
      };

      rec.onend = () => {
        if (isVoiceActiveRef.current) {
          try { rec.start(); } catch (_) {}
        } else {
          setVoiceStatus('idle');
        }
      };

      rec.start();
      recognitionRef.current = rec;
    } catch (err) {
      console.warn('Speech start error:', err);
      setIsVoiceActive(false);
    }
  }, [lang]);

  const toggleContinuousVoice = useCallback(() => {
    if (isVoiceActive) {
      setIsVoiceActive(false);
      setVoiceStatus('idle');
      clearTimeout(silenceTimerRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (_) {}
      }
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } else {
      setIsVoiceActive(true);
      speakUtterance('Listening... speak your symptoms, appointment, or question.');
    }
  }, [isVoiceActive, speakUtterance]);

  useEffect(() => {
    if (isVoiceActive) {
      startSpeechListening();
    }
    return () => {
      clearTimeout(silenceTimerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (_) {}
      }
    };
  }, [isVoiceActive, startSpeechListening]);

  // Officer handoff reply
  const handleOfficerTakeOver = useCallback(
    (caseId: string, replyText: string) => {
      setQueue((prev) =>
        prev.map((c) => (c.caseId === caseId ? { ...c, status: 'OFFICER_RESPONDED' } : c))
      );

      setCitizenMessages((prev) => [
        ...prev,
        {
          id: 'msg-takeover-' + Date.now(),
          role: 'model',
          text: `Officer Dispatch (${caseId}): ${replyText}`,
          isOfficer: true,
          metaBadge: 'Frontline Medical Officer Response',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      speakUtterance(`Officer response delivered for case ${caseId}.`);
    },
    [speakUtterance]
  );

  // 108 Emergency Labor Corridor Transfer Trigger
  const handleTriggerLaborTransfer = useCallback(
    (hrpRecord: HighRiskPregnancyRecord) => {
      const transferId = 'TRF-108-' + Math.floor(1000 + Math.random() * 9000);
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      setHrpRecords((prev) =>
        prev.map((h) =>
          h.hrpId === hrpRecord.hrpId
            ? { ...h, is108TransferDispatched: true, corridorStatus: 'LABOR_TRANSFER_CORRIDOR_ACTIVE' }
            : h
        )
      );

      const newEscalation: EscalationCase = {
        caseId: transferId,
        ward: hrpRecord.wardName,
        urgency: 'CRITICAL',
        summary: `🚨 108 LABOR TRANSFER ACTIVE for ${hrpRecord.motherName} (${hrpRecord.gestationalWeeks}w). Danger: ${hrpRecord.dangerSigns.join(', ')}. Transferring to ${hrpRecord.transferFacilityName}. ETA: ${hrpRecord.ambulanceEtaMinutes} mins.`,
        status: 'AMBULANCE_DISPATCHED',
        timestamp: nowTime
      };
      setQueue((q) => [newEscalation, ...q]);
      speakUtterance(`108 labor transfer corridor dispatched for ${hrpRecord.motherName}.`);
    },
    [speakUtterance]
  );

  // Save Environmental Sanitation Inspection & Generate Work-Order
  const handleSaveSanitationWorkOrder = useCallback(
    (order: SanitationWorkOrder) => {
      setSanitationOrders((prev) => [order, ...prev]);

      const pinId = 'SAN-PIN-' + Math.floor(1000 + Math.random() * 9000);
      const newPin: GisIncident = {
        id: pinId,
        wardId: order.wardId,
        type: 'sanitation_breach_hotspot',
        categoryLabel: `${order.hazardTitle} (${order.urgency.split('_')[0]})`,
        x: order.mapCoords.x,
        y: order.mapCoords.y,
        lat: order.latitude,
        lng: order.longitude,
        severity: order.urgency === 'EMERGENCY_24H' ? 'CRITICAL' : 'HIGH',
        reportedAt: order.recordedAt,
        casesReported: order.estimatedAffectedHouseholds,
        address: order.locationAddress,
        workOrderId: order.orderId,
        sanitationHazard: order.hazardTitle,
        repairStatus: order.repairStatus
      };
      setIncidents((prev) => [newPin, ...prev]);

      setWards((prevWards) =>
        prevWards.map((w) =>
          w.wardId === order.wardId
            ? { ...w, sanitationBreachesCount: (w.sanitationBreachesCount || 0) + 1 }
            : w
        )
      );

      if (order.urgency === 'EMERGENCY_24H') {
        const newCase: EscalationCase = {
          caseId: order.orderId,
          ward: order.wardName,
          urgency: 'CRITICAL',
          summary: `🚨 SANITATION WORK-ORDER DISPATCHED: ${order.hazardTitle} at ${order.locationAddress}. Risk: ${order.waterborneOutbreakRisk}. Assigned to ${order.assignedEngineeringCell}. Target SLA: ${order.targetResolutionDate}.`,
          status: 'AWAITING_OFFICER',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setQueue((q) => [newCase, ...q]);
      }

      speakUtterance(`Municipal work order ${order.orderId} dispatched for ${order.hazardTitle}. Plotted on ward GIS map.`);
    },
    [speakUtterance]
  );

  // Larval Inspection Save
  const handleSaveLarvalInspection = useCallback((record: LarvalInspectionRecord) => {
    setLarvalRecords((prev) => [record, ...prev]);
  }, []);

  const handleSaveFoggingRun = useCallback((run: ThermalFoggingRun) => {
    setFoggingRuns((prev) => [run, ...prev]);
    speakUtterance(`Thermal fogging corridor logged for ${run.corridorName}.`);
  }, [speakUtterance]);

  const handleUpdateChemicalStock = useCallback((id: string, newAmount: number) => {
    setVectorChemicalStock((prev) =>
      prev.map((c) => (c.id === id ? { ...c, currentStockLitresOrKg: newAmount } : c))
    );
  }, []);

  const pendingSyncCount = waterSamples.filter((s) => s.syncStatus === 'PENDING_OFFLINE_SYNC').length;
  const lowStockCount = medicineStock.filter((m) => m.currentStock <= m.minimumThreshold).length;
  const overdueVaccineCount = immunizationRecords.reduce((acc, r) => acc + r.overdueCount + r.missedDropsCount, 0);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      <Navbar
        currentPersona={persona}
        setPersona={setPersona}
        lang={lang}
        setLang={setLang}
        toggleWaterInspection={() => setIsWaterSamplingOpen((prev) => !prev)}
        toggleFaceScan={() => setIsFaceScanOpen(true)}
        toggleNcdReporting={() => setIsNcdDrawerOpen(true)}
        toggleMedicineStock={() => setIsMedicineStockOpen((prev) => !prev)}
        toggleImmunization={() => setIsImmunizationOpen((prev) => !prev)}
        toggleAbhaScanner={() => setIsAbhaScannerOpen(true)}
        toggleAcousticCough={() => setIsAcousticCoughOpen(true)}
        queueCount={queue.filter((q) => q.status === 'AWAITING_OFFICER').length}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        lowStockCount={lowStockCount}
        overdueVaccineCount={overdueVaccineCount}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        {persona === 'citizen' ? (
          <CitizenPortal
            doctors={doctors}
            hospitals={hospitals}
            bookings={bookings}
            slots={slotsDB}
            messages={citizenMessages}
            onSendMessage={processCitizenMessage}
            onBookDirectSlot={handleBookDirectSlot}
            onCancelBooking={handleCancelBooking}
            onDispatchAmbulance={handleDispatchAmbulance}
            onOpenMap={(id) => setSelectedHospitalForMap(hospitals.find((h) => h.id === id) || hospitals[0])}
            selectedHospitalForMap={selectedHospitalForMap}
            onCloseMap={() => setSelectedHospitalForMap(null)}
            onOpenFaceScan={() => setIsFaceScanOpen(true)}
            onOpenNcdReporting={() => setIsNcdDrawerOpen(true)}
            onOpenAbhaScanner={() => setIsAbhaScannerOpen(true)}
            onOpenAcousticCough={() => setIsAcousticCoughOpen(true)}
            isVoiceActive={isVoiceActive}
            toggleContinuousVoice={toggleContinuousVoice}
            voiceStatus={voiceStatus}
            previewTranscript={previewTranscript}
          />
        ) : (
          <FrontlineConsole
            queue={queue}
            messages={frontlineMessages}
            wards={wards}
            incidents={incidents}
            onTakeOverCase={handleOfficerTakeOver}
            onSendMessage={processFrontlineMessage}
            onTriggerQuickSOP={() => processFrontlineMessage('Retrieve SOP-WB-04 protocol for acute waterborne cluster investigation.')}
            onTriggerQuickIncident={() => processFrontlineMessage('File field incident: Ward 14 overhead tank residual chlorine 0.05 mg/L, 2 lab samples collected.')}
            onToggleContainmentZone={(wId) => {
              setWards((prev) => prev.map((w) => w.wardId === wId ? { ...w, isContainmentZone: !w.isContainmentZone } : w));
            }}
            onDeployRapidResponse={(wId) => {
              const targetWard = wards.find((w) => w.wardId === wId) || wards[0];
              speakUtterance(`Rapid response team dispatched to ${targetWard.name}. SLA is 2 hours.`);
            }}
            onRequestAiContainmentAssessment={async (wId) => {
              const targetWard = wards.find((w) => w.wardId === wId) || wards[0];
              const wardIncidents = incidents.filter((i) => i.wardId === wId);
              setIsAiAnalyzing(true);
              const assessmentText = await analyzeGisContainmentZone(targetWard, wardIncidents);
              setAiAssessmentResult({ wardId: wId, text: assessmentText });
              setIsAiAnalyzing(false);
              speakUtterance(`Epidemiological assessment generated for ${targetWard.name}.`);
            }}
            isAiAnalyzing={isAiAnalyzing}
            aiAssessmentResult={aiAssessmentResult}
            onOpenWaterSampling={() => setIsWaterSamplingOpen(true)}
            onOpenHouseholdNcd={() => setIsHouseholdNcdOpen(true)}
            onOpenMedicineStock={() => setIsMedicineStockOpen(true)}
            onOpenImmunization={() => setIsImmunizationOpen(true)}
            onOpenVectorLarval={() => setIsVectorLarvalOpen(true)}
            onOpenSanitation={() => setIsSanitationOpen(true)}
            onOpenAbhaScanner={() => setIsAbhaScannerOpen(true)}
            onOpenAcousticCough={() => setIsAcousticCoughOpen(true)}
            pendingSyncCount={pendingSyncCount}
            isOnline={isOnline}
            recentSamples={waterSamples}
            householdScreenings={householdScreenings}
            medicineStock={medicineStock}
            lowStockCount={lowStockCount}
            immunizationRecords={immunizationRecords}
            overdueVaccineCount={overdueVaccineCount}
            hrpRecords={hrpRecords}
            onTriggerLaborTransfer={handleTriggerLaborTransfer}
            larvalRecords={larvalRecords}
            foggingRuns={foggingRuns}
            sanitationOrders={sanitationOrders}
          />
        )}

        {/* Floating Action Buttons in Frontline Mode */}
        {persona === 'frontline' && (
          <div className="fixed bottom-6 right-6 z-30 flex flex-col gap-2">
            <button
              onClick={() => setIsSanitationOpen(true)}
              className="px-4 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-full shadow-xl flex items-center gap-2 border-2 border-orange-300 transition hover:scale-105"
            >
              <Trash2 className="w-4 h-4" />
              <span>Sanitation Work-Orders</span>
            </button>
            <button
              onClick={() => setIsVectorLarvalOpen(true)}
              className="px-4 py-2 bg-yellow-600 hover:bg-yellow-500 text-slate-950 font-bold text-xs rounded-full shadow-xl flex items-center gap-2 border-2 border-yellow-300 transition hover:scale-105"
            >
              <span>🦟 Vector &amp; Fogging</span>
            </button>
            <button
              onClick={() => setIsChildMalnutritionOpen(true)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-full shadow-2xl flex items-center gap-2 border-2 border-amber-300 transition hover:scale-105"
            >
              <Scale className="w-4 h-4" />
              <span>Child MUAC &amp; SAM</span>
            </button>
          </div>
        )}
      </main>

      {/* Environmental Sanitation Inspection Drawer */}
      <SanitationInspectionDrawer
        isOpen={isSanitationOpen}
        onClose={() => setIsSanitationOpen(false)}
        wards={wards}
        workOrders={sanitationOrders}
        onSaveWorkOrder={handleSaveSanitationWorkOrder}
        isOnline={isOnline}
      />

      {/* ABHA QR Scanner Modal */}
      <AbhaScannerModal
        isOpen={isAbhaScannerOpen}
        onClose={() => setIsAbhaScannerOpen(false)}
        onAutoFillCitizenProfile={(profile) => {
          setFrontlineMessages((prev) => [
            ...prev,
            {
              id: 'msg-abha-' + Date.now(),
              role: 'model',
              text: `🪪 Profile auto-filled for ${profile.fullName} (ABHA: ${profile.abhaNumber}). Ayushman PM-JAY ₹5,00,000 cover verified.`,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            }
          ]);
        }}
      />

      {/* Acoustic Cough Screening Modal */}
      <AcousticCoughModal
        isOpen={isAcousticCoughOpen}
        onClose={() => setIsAcousticCoughOpen(false)}
        onBookChestClinic={(doc, notes) => {
          speakUtterance(`NTEP Sputum Smear diagnostic voucher generated.`);
        }}
      />

      {/* Vector Larval & Thermal Fogging Drawer */}
      <VectorLarvalDrawer
        isOpen={isVectorLarvalOpen}
        onClose={() => setIsVectorLarvalOpen(false)}
        wards={wards}
        inspectionRecords={larvalRecords}
        onSaveInspection={handleSaveLarvalInspection}
        foggingRuns={foggingRuns}
        onSaveFoggingRun={handleSaveFoggingRun}
        chemicalStock={vectorChemicalStock}
        onUpdateChemicalStock={handleUpdateChemicalStock}
        isOnline={isOnline}
      />

      {/* Child Malnutrition Drawer */}
      <ChildMalnutritionDrawer
        isOpen={isChildMalnutritionOpen}
        onClose={() => setIsChildMalnutritionOpen(false)}
        wards={wards}
        records={childGrowthRecords}
        onSaveRecord={(r) => setChildGrowthRecords((prev) => [r, ...prev])}
        isOnline={isOnline}
      />

      {/* Maternal & Child Immunization Register Drawer */}
      <ImmunizationRegisterDrawer
        isOpen={isImmunizationOpen}
        onClose={() => setIsImmunizationOpen(false)}
        wards={wards}
        records={immunizationRecords}
        onUpdateRecord={(updated) => {
          setImmunizationRecords((prev) => prev.map((r) => r.id === updated.id ? updated : r));
        }}
        onAddRecord={(newRec) => {
          setImmunizationRecords((prev) => [newRec, ...prev]);
        }}
        isOnline={isOnline}
        lang={lang}
      />

      {/* Medicine Stock Drawer */}
      <MedicineStockDrawer
        isOpen={isMedicineStockOpen}
        onClose={() => setIsMedicineStockOpen(false)}
        medicineStock={medicineStock}
        onUpdateStock={(id, stock) => {
          setMedicineStock((prev) => prev.map((m) => m.id === id ? { ...m, currentStock: stock } : m));
        }}
        refillRequests={refillRequests}
        onCreateRefillRequest={(req) => setRefillRequests((prev) => [req, ...prev])}
        isOnline={isOnline}
      />

      {/* Household NCD Drawer */}
      <HouseholdNcdDrawer
        isOpen={isHouseholdNcdOpen}
        onClose={() => setIsHouseholdNcdOpen(false)}
        wards={wards}
        screenings={householdScreenings}
        onSaveScreening={(rec) => setHouseholdScreenings((prev) => [rec, ...prev])}
        isOnline={isOnline}
      />

      {/* Face Scan & Oral Mucosa Precancer Modal */}
      <FaceScanModal
        isOpen={isFaceScanOpen}
        onClose={() => setIsFaceScanOpen(false)}
        onBookSpecialist={() => {}}
        onBookBiopsySlot={(voucherId, facility) => {
          speakUtterance(`Priority oral biopsy voucher ${voucherId} generated.`);
        }}
      />

      {/* NCD Vitals Tracker & Prescription Reporting Drawer */}
      <NcdPrescriptionDrawer
        isOpen={isNcdDrawerOpen}
        onClose={() => setIsNcdDrawerOpen(false)}
        vitalsHistory={vitalsHistory}
        onAddVitalRecord={(v) => setVitalsHistory((prev) => [...prev, v])}
        savedPrescriptions={prescriptions}
        onSavePrescription={(p) => setPrescriptions((prev) => [p, ...prev])}
      />

      {/* Offline Water Sampling Drawer */}
      <WaterSamplingDrawer
        isOpen={isWaterSamplingOpen}
        onClose={() => setIsWaterSamplingOpen(false)}
        wards={wards}
        samples={waterSamples}
        onSaveSample={(s) => setWaterSamples((prev) => [s, ...prev])}
        onReconcileAllOffline={() => {}}
        isOnline={isOnline}
        onToggleSimulatedOnline={() => setIsOnline((prev) => !prev)}
        pendingSyncCount={pendingSyncCount}
        onEvaluateSampleWithAi={evaluateWaterSampleSafety}
      />

      <TelemetryDrawer
        isOpen={isTelemetryOpen}
        onClose={() => setIsTelemetryOpen(false)}
        logs={telemetryLogs}
      />
    </div>
  );
}
