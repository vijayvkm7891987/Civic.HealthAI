export type PersonaType = 'citizen' | 'frontline';

export type VernacularLang = 'en-IN' | 'hi-IN' | 'gu-IN' | 'mr-IN' | 'ta-IN' | 'bn-IN';

export interface Doctor {
  id: string;
  name: string;
  facility: string;
  modes: string[];
  phone: string;
  teleLink: string;
  nextSlot: string;
  fee: string;
  specialty: string;
}

export interface HospitalFacility {
  id: string;
  name: string;
  type: string;
  distance: string;
  eta: string;
  phone: string;
  address: string;
  coords: string;
  mapQuery: string;
  steps: string[];
}

export interface AppointmentBooking {
  bookingId: string;
  mode: string;
  doctor: string;
  facility: string;
  date: string;
  time: string;
  contact: string;
  teleLink?: string;
  status: 'CONFIRMED' | 'CANCELLED';
}

export interface SlotItem {
  time: string;
  status: 'OPEN' | 'BOOKED' | 'LIMITED';
  wait: string;
  doctor: string;
}

export interface EscalationCase {
  caseId: string;
  ward: string;
  urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  summary: string;
  status: 'AWAITING_OFFICER' | 'OFFICER_RESPONDED' | 'AMBULANCE_DISPATCHED';
  timestamp: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  isOfficer?: boolean;
  imagePreview?: string;
  metaBadge?: string;
}

export interface TelemetryLog {
  id: string;
  timestamp: string;
  agent: string;
  toolName: string;
  args: Record<string, any>;
  result: Record<string, any>;
  status: 'OK' | 'GUARDRAIL_TRIGGERED' | 'PII_MASKED';
}

// Environmental Sanitation Inspection & Municipal Work-Orders
export type SanitationHazardType =
  | 'OVERFLOWING_GARBAGE_HEAP'
  | 'OPEN_SEWAGE_BREACH'
  | 'POTABLE_PIPE_CROSS_CONTAMINATION'
  | 'STAGNANT_CESSPOOL'
  | 'INDUSTRIAL_EFFLUENT_LEAK';

export type SanitationUrgency = 'EMERGENCY_24H' | 'HIGH_48H' | 'ROUTINE_7D';

export interface SanitationWorkOrder {
  orderId: string;
  inspectionId: string;
  wardId: string;
  wardName: string;
  locationAddress: string;
  hazardType: SanitationHazardType;
  hazardTitle: string;
  urgency: SanitationUrgency;
  description: string;
  photoUrl?: string;
  estimatedAffectedHouseholds: number;
  waterborneOutbreakRisk: 'EXTREME' | 'HIGH' | 'MODERATE';
  assignedEngineeringCell: string; // e.g. "Municipal Water Works & Drainage Cell", "Solid Waste Mgmt Dept"
  repairStatus: 'WORK_ORDER_DISPATCHED' | 'INSPECTION_PENDING' | 'CONTAINMENT_IN_PROGRESS' | 'RESOLVED_REPAIRED';
  recordedAt: string;
  targetResolutionDate: string;
  latitude: number;
  longitude: number;
  mapCoords: { x: number; y: number };
  syncStatus: SampleSyncStatus;
  inspectorOfficerId: string;
}

// ABHA Card & Ayushman Bharat (PM-JAY) Verification Types
export interface AbhaScannedCitizenProfile {
  abhaNumber: string;
  abhaAddress: string;
  fullName: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  age: number;
  mobile: string;
  state: string;
  district: string;
  address: string;
  pincode: string;
  photoUrl?: string;
  pmjayStatus: 'ACTIVE_COVERED' | 'NOT_ENROLLED' | 'VERIFICATION_PENDING';
  pmjayFamilyCardId?: string;
  annualCoverageAmount: number;
  consentArtifactId: string;
  linkedDate: string;
}

// Acoustic Cough & Respiratory Screening Types (TB / ARI)
export type CoughPatternType = 'DRY_WHEEZE' | 'PRODUCTIVE_WET' | 'PAROXYSMAL_WHOOP' | 'STRIDOR_BARK' | 'NORMAL_CLEAR';
export type TbRiskCategory = 'HIGH_TB_SUSPECT' | 'MODERATE_ARI' | 'LOW_BENIGN';

export interface AcousticCoughAnalysisResult {
  scanId: string;
  recordedAt: string;
  coughDurationWeeks: number;
  pattern: CoughPatternType;
  dominantFrequencyHz: number;
  peakAmplitudeDb: number;
  spectralCentroid: number;
  hasHemoptysis: boolean;
  hasFeverOrNightSweats: boolean;
  hasUnexplainedWeightLoss: boolean;
  riskCategory: TbRiskCategory;
  ntepScreeningScore: number;
  sputumSmearIndicated: boolean;
  chestXrayIndicated: boolean;
  referralVoucherId?: string;
  clinicalImpression: string;
  actionPlan: string;
}

// Vector-Borne Disease, Larval Inspection & Thermal Fogging Types
export type MosquitoSpecies = 'AEDES_AEGYPTI' | 'ANOPHELES_STEPHENSI' | 'CULEX_QUINQUEFASCIATUS';
export type LarvalStage = 'I_II_INSTARS' | 'III_IV_LATE_INSTARS' | 'PUPAE';

export interface LarvalInspectionRecord {
  inspectionId: string;
  inspectorName: string;
  wardId: string;
  wardName: string;
  householdsInspected: number;
  householdsPositive: number;
  containersInspected: number;
  containersPositive: number;
  houseIndexPercent: number;
  breteauIndex: number;
  containerIndexPercent: number;
  dominantSpecies: MosquitoSpecies;
  keyBreedingSites: string[];
  abatementApplied: 'TEMEPHOS_GRANULES' | 'BTI_BIOLARVICIDE' | 'PHYSICAL_SOURCE_REDUCTION';
  recordedAt: string;
  latitude: number;
  longitude: number;
  syncStatus: SampleSyncStatus;
}

export interface ThermalFoggingRun {
  runId: string;
  wardId: string;
  wardName: string;
  operatorTeam: string;
  chemicalUsed: 'PYRETHRUM_2_EXTRACT' | 'MALATHION_5_TECHNICAL' | 'DELTAMETHRIN_0_5';
  quantityLitres: number;
  streetsCoveredCount: number;
  corridorName: string;
  foggingStartTime: string;
  foggingEndTime: string;
  routeCoordinates: { x: number; y: number }[];
  status: 'COMPLETED' | 'IN_PROGRESS' | 'SCHEDULED';
  populationProtected: number;
}

export interface VectorChemicalStock {
  id: string;
  name: string;
  formulation: string;
  category: 'ADULTICIDE_FOGGING' | 'LARVICIDE_GRANULES' | 'INDOOR_RESIDUAL_SPRAY';
  currentStockLitresOrKg: number;
  minimumThreshold: number;
  packagingUnit: string;
  batchNumber: string;
  expiryDate: string;
}

// High-Risk Pregnancy (HRP) Surveillance Types
export type MaternalDangerSign =
  | 'GESTATIONAL_HYPERTENSION'
  | 'SEVERE_ANEMIA_UNDER_8'
  | 'PREVIOUS_CESAREAN_SECTION'
  | 'ANTEPARTUM_HEMORRHAGE'
  | 'GESTATIONAL_DIABETES'
  | 'TWIN_MULTIPLE_GESTATION'
  | 'MALPRESENTATION_BREECH'
  | 'CONVULSIONS_ECLAMPSIA';

export interface HighRiskPregnancyRecord {
  hrpId: string;
  motherName: string;
  spouseName: string;
  age: number;
  rchId: string;
  wardId: string;
  wardName: string;
  address: string;
  contactPhone: string;
  gravida: number;
  para: number;
  gestationalWeeks: number;
  expectedDeliveryDate: string;
  bloodPressure: string;
  hemoglobinGPerDl: number;
  dangerSigns: MaternalDangerSign[];
  riskSeverity: 'CRITICAL_TRANSFER_NEEDED' | 'HIGH_MONITORING' | 'MODERATE';
  transferFacilityName: string;
  transferDistanceKm: number;
  ambulanceEtaMinutes: number;
  is108TransferDispatched: boolean;
  corridorStatus: 'STANDBY' | 'LABOR_TRANSFER_CORRIDOR_ACTIVE';
  latitude: number;
  longitude: number;
  recordedAt: string;
}

// Child Malnutrition & Growth Monitoring Types
export type MuacCategory = 'SAM_RED' | 'MAM_YELLOW' | 'NORMAL_GREEN';
export type WfaZScoreGrade = 'SEVERE_UNDERWEIGHT' | 'MODERATE_UNDERWEIGHT' | 'NORMAL' | 'OVERWEIGHT';

export interface ChildGrowthRecord {
  growthId: string;
  childName: string;
  guardianName: string;
  gender: 'Male' | 'Female';
  dateOfBirth: string;
  ageInMonths: number;
  wardId: string;
  wardName: string;
  address: string;
  contactPhone: string;
  weightKg: number;
  heightCm: number;
  muacMm: number;
  muacCategory: MuacCategory;
  wfaZScore: number;
  wfaGrade: WfaZScoreGrade;
  hasBilateralPittingEdema: boolean;
  appetiteTestPassed: boolean;
  isSamFlagged: boolean;
  referralStatus: 'REFERRED_TO_NRC' | 'HOME_NUTRITION_THERAPY' | 'COMMUNITY_FOLLOW_UP';
  rutfAdministeredPacks?: number;
  ashaWorkerId: string;
  recordedAt: string;
  latitude: number;
  longitude: number;
  syncStatus: SampleSyncStatus;
}

// GIS Cluster & Outbreak Heatmap Types
export type IncidentCategory =
  | 'acute_diarrhea'
  | 'febrile_spike'
  | 'suspected_cholera'
  | 'typhoid_cluster'
  | 'ncd_high_risk_cluster'
  | 'severe_anemia_cluster'
  | 'high_risk_pregnancy'
  | 'child_sam_malnutrition'
  | 'vector_larval_hotspot'
  | 'oral_precancer_cluster'
  | 'sanitation_breach_hotspot';

export interface GisIncident {
  id: string;
  wardId: string;
  type: IncidentCategory;
  categoryLabel: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
  severity: 'CRITICAL' | 'HIGH' | 'MODERATE';
  reportedAt: string;
  casesReported: number;
  chlorineResidualMgL?: number;
  sourceSampleId?: string;
  address: string;
  cbacScore?: number;
  bloodPressure?: string;
  capillaryGlucoseMgDl?: number;
  hemoglobinGPerDl?: string;
  ifaFlagged?: boolean;
  hrpDangerSigns?: string[];
  hrpMotherName?: string;
  transferHospital?: string;
  muacMm?: number;
  wfaZScore?: number;
  childName?: string;
  breteauIndex?: number;
  houseIndexPercent?: number;
  oralLesionType?: string;
  biopsyVoucherId?: string;
  // Sanitation work-order metadata
  workOrderId?: string;
  sanitationHazard?: string;
  repairStatus?: string;
}

export interface WardGisData {
  wardId: string;
  name: string;
  zone: string;
  path: string;
  center: { x: number; y: number };
  population: number;
  averageChlorineMgL: number;
  chlorineStatus: 'DEFICIT' | 'OPTIMAL' | 'BORDERLINE';
  riskScore: number;
  isContainmentZone: boolean;
  containmentTaggedAt?: string;
  containmentOrders?: string;
  rapidResponseTeamDispatched?: boolean;
  ncdHighRiskCount?: number;
  maternalAnemiaCount?: number;
  hrpCount?: number;
  samChildCount?: number;
  breteauIndexMax?: number;
  oralPrecancerCount?: number;
  sanitationBreachesCount?: number;
}

export type GisDateRange = 'today' | '24h' | '7d' | '30d';

export interface GisFilterState {
  dateRange: GisDateRange;
  selectedCategory: 'all' | IncidentCategory;
  showChlorineOverlay: boolean;
  showHeatmapGradients: boolean;
  showIncidentPins: boolean;
  minChlorineDeficitOnly: boolean;
  showNcdRiskLayer: boolean;
  showHrpSurveillanceLayer: boolean;
  showMalnutritionLayer: boolean;
  showVectorFoggingLayer: boolean;
  showSanitationWorkOrdersLayer: boolean;
}

// Offline-First Water Inspection Types
export type WaterSourceType =
  | 'CONSUMER_TAP'
  | 'OVERHEAD_RESERVOIR'
  | 'TANKER_DISPENSARY'
  | 'BOREHOLE_WELL'
  | 'PUBLIC_STANDPOST';

export type ChlorineTestMethod =
  | 'DPD_1_FREE_CHLORINE'
  | 'DPD_4_TOTAL_CHLORINE'
  | 'DIGITAL_PHOTOMETER_PALINTEST'
  | 'HACH_POCKET_COLORIMETER';

export type BacterialSwabType =
  | 'H2S_TEST_VIAL'
  | 'COLIFORM_MEMBRANE_FILTER'
  | 'VIBRIO_TCBS_AGAR'
  | 'STANDARD_MACCONKEY_BROTH';

export type BacterialCultureStatus =
  | 'INCUBATING_24H'
  | 'NEGATIVE_CLEAN'
  | 'SUSPECTED_POSITIVE_BLACK'
  | 'CONFIRMED_PATHOGENIC';

export type SampleSyncStatus =
  | 'SYNCED'
  | 'PENDING_OFFLINE_SYNC'
  | 'RECONCILING';

export interface WaterInspectionSample {
  sampleId: string;
  wardId: string;
  wardName: string;
  sourceType: WaterSourceType;
  locationAddress: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
  photometerChlorineMgL: number;
  chlorineTestMethod: ChlorineTestMethod;
  phLevel: number;
  turbidityNtu: number;
  bacterialSwabType: BacterialSwabType;
  bacterialResult: BacterialCultureStatus;
  sampleVialBarcode: string;
  inspectorOfficerId: string;
  syncStatus: SampleSyncStatus;
  offlineTimestamp?: string;
  reconciledAt?: string;
  sopFlagTriggered?: boolean;
  reconciliationNotes?: string;
}

// Face Scan & Conjunctival Pallor / Anemia Types
export type AnemiaSeverityGrade = 'NORMAL' | 'MILD_ANEMIA' | 'MODERATE_ANEMIA' | 'SEVERE_ANEMIA';

export interface ConjunctivalPallorAnalysis {
  anemiaGrade: AnemiaSeverityGrade;
  estimatedHbRange: string;
  pallorObserved: 'NONE' | 'PALE_CONJUNCTIVA' | 'MARKED_PEARLY_WHITE';
  erythemaIndexScore: number;
  targetDemographic: 'PREGNANT_MOTHER' | 'ADOLESCENT_GIRL' | 'GENERAL_ADULT';
  ifaTabletsIndicated: boolean;
  ifaDosageProtocol: string;
  referralRequired: boolean;
  clinicalAdvisory: string;
}

// Oral Mucosal Precancer Screening Types
export type OralLesionCategory =
  | 'LEUKOPLAKIA_WHITE_PLAQUE'
  | 'ERYTHROPLAKIA_RED_VELVETY'
  | 'ORAL_SUBMUCOUS_FIBROSIS_OSMF'
  | 'LICHEN_PLANUS_STRIAE'
  | 'APHTHOUS_ULCER_BENIGN'
  | 'NORMAL_HEALTHY_MUCOSA';

export type OralMalignancyRiskGrade =
  | 'HIGH_PREMALIGNANT_SUSPICION'
  | 'MODERATE_DYSPLASIA_RISK'
  | 'LOW_BENIGN_KERATOSIS'
  | 'CLEAR_NORMAL';

export interface OralMucosaAnalysisResult {
  scanId: string;
  timestamp: string;
  lesionCategory: OralLesionCategory;
  riskGrade: OralMalignancyRiskGrade;
  isTobaccoChewer: boolean;
  tobaccoYears: number;
  tobaccoTypeUsed: string;
  interincisalOpeningMm: number;
  trismusGrade: 'NONE' | 'MILD_TRISMUS' | 'SEVERE_TRISMUS_UNDER_25MM';
  mucosalCharacteristics: string[];
  biopsyIndicated: boolean;
  biopsyVoucherId?: string;
  referralFacility: string;
  clinicalImpression: string;
  cessationCounseling: string;
  urgentSpecialistReferral: boolean;
}

export interface FaceScanObservation {
  feature: string;
  finding: string;
  clinicalSignificance: string;
  flagLevel: 'NORMAL' | 'MONITOR' | 'ATTENTION';
}

export interface FaceScanResult {
  scanId: string;
  timestamp: string;
  imageSnapshot: string;
  scanMode: 'FACIAL_DISEASES' | 'CONJUNCTIVAL_PALLOR' | 'ORAL_MUCOSA';
  overallImpression: string;
  observations: FaceScanObservation[];
  possibleConditions: string[];
  recommendedSpecialist: string;
  questionsForDoctor: string[];
  safetyDisclaimer: string;
  conjunctivalAnalysis?: ConjunctivalPallorAnalysis;
  oralMucosaAnalysis?: OralMucosaAnalysisResult;
}

// NCD (Non-Communicable Diseases) & Prescription Reporting Types
export interface NcdVitalRecord {
  id: string;
  recordedAt: string;
  dateLabel: string;
  systolicBp: number;
  diastolicBp: number;
  fastingGlucoseMgDl?: number;
  postPrandialGlucoseMgDl?: number;
  hba1cPercent?: number;
  pulseBpm: number;
  bpCategory: 'NORMAL' | 'ELEVATED' | 'STAGE_1_HTN' | 'STAGE_2_HTN' | 'CRISIS';
  glucoseCategory: 'NORMAL' | 'PRE_DIABETES' | 'DIABETIC_HIGH';
  notes?: string;
}

export interface PrescribedMedicationItem {
  drugName: string;
  dosage: string;
  frequency: string;
  timing: string;
  conditionTarget: 'Hypertension' | 'Type 2 Diabetes' | 'Cardiovascular' | 'Dyslipidemia' | 'Maternal Anemia' | 'Other';
  cautionAlert?: string;
}

export interface PrescriptionReportRecord {
  reportId: string;
  prescribingDoctor: string;
  facility: string;
  date: string;
  diagnosedNcd: string[];
  medications: PrescribedMedicationItem[];
  adherenceInstructions: string;
  lifestyleDirectives: string[];
  nextFollowUpDate: string;
  rawAnalysisText?: string;
}

// Door-to-Door Household CBAC NCD Screening Types (NPCDCS Standard)
export interface CbacAssessmentScores {
  ageScore: number;
  smokeTobaccoScore: number;
  alcoholScore: number;
  waistCircumferenceScore: number;
  physicalActivityScore: number;
  familyHistoryScore: number;
  totalCbacScore: number;
}

export interface CbacWarningSigns {
  recurrentShortnessOfBreath: boolean;
  coughingBloodOrLongCough: boolean;
  persistentMouthUlcer: boolean;
  palpableLumpOrBleeding: boolean;
  historyOfStrokeOrTia: boolean;
}

export interface HouseholdNcdScreeningRecord {
  screeningId: string;
  ashaWorkerId: string;
  wardId: string;
  wardName: string;
  householdHeadName: string;
  householdNo: string;
  memberFullName: string;
  memberAge: number;
  memberGender: 'Male' | 'Female' | 'Other';
  abhaIdMasked: string;
  contactNumberMasked: string;
  address: string;
  latitude: number;
  longitude: number;
  recordedAt: string;
  scores: CbacAssessmentScores;
  warningSigns: CbacWarningSigns;
  randomCapillaryGlucoseMgDl: number;
  systolicBp: number;
  diastolicBp: number;
  isHighRiskFlagged: boolean;
  referralStatus: 'REFERRED_TO_UPHC' | 'LIFESTYLE_COUNSELING' | 'URGENT_DOCTOR_DISPATCH';
  syncStatus: SampleSyncStatus;
  reconciledAt?: string;
  anemiaRiskFlag?: 'NORMAL' | 'SUSPECTED_ANEMIA' | 'IFA_DISPATCHED';
}

// Offline Medicine Stock Tracker & Refill Dispatch Types
export type MedicineCategory =
  | 'NCD_DIABETES'
  | 'NCD_HYPERTENSION'
  | 'WATERBORNE_ORS'
  | 'WATERBORNE_PURIFICATION'
  | 'MATERNAL_ANEMIA_IFA'
  | 'NUTRITION_RUTF';

export type PackagingUnit =
  | 'Blister Pack (10 tabs)'
  | 'Blister Pack (14 tabs)'
  | 'Strip (100 IFA Red Tabs)'
  | 'Strip (100 IFA Blue Tabs)'
  | 'Sachet (20.5g)'
  | 'Bottle (100 tabs)'
  | 'RUTF Therapeutic Paste (92g)';

export interface MedicineStockItem {
  id: string;
  drugCode: string;
  name: string;
  strength: string;
  category: MedicineCategory;
  packagingUnit: PackagingUnit;
  currentStock: number;
  minimumThreshold: number;
  batchNumber: string;
  expiryDate: string;
  dailyConsumptionRate: number;
  lastRestockedDate: string;
  isRefillRequested?: boolean;
}

export interface EmergencyRefillRequest {
  requestId: string;
  wardId: string;
  wardName: string;
  requestedByOfficer: string;
  medicineId: string;
  medicineName: string;
  strength: string;
  requestedUnits: number;
  packagingUnit: string;
  urgency: 'EMERGENCY' | 'HIGH' | 'ROUTINE';
  reason: string;
  currentRemainingStock: number;
  status: 'PENDING_DISPATCH' | 'APPROVED' | 'IN_TRANSIT' | 'DELIVERED';
  requestedAt: string;
  dispatchedAt?: string;
  etaMinutes?: number;
}

// Maternal & Child Immunization Register Types
export type ImmunizationRecipientType = 'PREGNANT_MOTHER' | 'INFANT_CHILD';
export type VaccineAdministrationStatus = 'GIVEN' | 'OVERDUE' | 'SCHEDULED' | 'MISSED_DROP';

export interface VaccineDoseItem {
  id: string;
  vaccineName: string;
  doseCode: string;
  targetStageOrAge: string;
  isOralDrop?: boolean;
  dueDate: string;
  administeredDate?: string;
  status: VaccineAdministrationStatus;
  batchNumber?: string;
  ashaAdministeredBy?: string;
  notes?: string;
}

export interface SmsReminderLog {
  id: string;
  sentAt: string;
  recipientPhone: string;
  messageText: string;
  vaccineTarget: string;
  deliveryStatus: 'QUEUED_LOCAL' | 'SENT_GATEWAY';
}

export interface ImmunizationBeneficiaryRecord {
  id: string;
  rchIdMasked: string;
  recipientType: ImmunizationRecipientType;
  beneficiaryName: string;
  guardianOrSpouseName: string;
  dateOfBirthOrLmp: string;
  ageDisplay: string;
  gender: 'Female' | 'Male' | 'Infant';
  contactPhone: string;
  wardId: string;
  wardName: string;
  houseAddress: string;
  latitude: number;
  longitude: number;
  doses: VaccineDoseItem[];
  overdueCount: number;
  missedDropsCount: number;
  lastVisitDate?: string;
  nextScheduledVisit: string;
  highRiskOverdue: boolean;
  syncStatus: SampleSyncStatus;
  smsReminders: SmsReminderLog[];
}
