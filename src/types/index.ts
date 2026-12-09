export type PlanType = 'mensualidad' | 'tiquetera' | 'diario';
export type MemberStatus = 'activo' | 'por_vencer' | 'vencido' | 'congelado';
export type UserRole = 'admin' | 'staff'; // admin: full access; staff: reception / trainer
export type PaymentMethod = 'Efectivo' | 'Transferencia / Nequi / Daviplata' | 'Tarjeta';

export interface Member {
  id: string;
  documentId: string; // Cédula / DNI
  name: string;
  email: string;
  phone: string;
  birthDate?: string; // YYYY-MM-DD para alertas de cumpleaños
  avatar?: string;
  gender: 'M' | 'F' | 'Otro';
  planType: PlanType;
  status: MemberStatus;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  totalCredits?: number; // for tiquetera (e.g. 12)
  remainingCredits?: number; // for tiquetera (e.g. 7)
  frozenAt?: string; // Fecha en que se pausó/congeló la membresía
  freezeReason?: string; // Motivo de la pausa
  totalFrozenDays?: number; // Total acumulado de días congelados
  pendingDebt?: number; // Saldo pendiente por pagar (Paga después / Fiado)
  pendingDebtReason?: string; // Concepto o nota del pago pendiente
  pendingDebtDate?: string; // Fecha en que se autorizó el ingreso sin pago
  emergencyContact?: {
    name: string;
    phone: string;
  };
  notes?: string;
  createdAt: string;
  lastCheckIn?: string;
}

export interface GymProfileConfig {
  name: string;
  nit: string; // NIT, RUT o Identificación
  phone: string;
  address: string;
  currencySymbol: string;
  receiptFooterText: string;
  cashInitialBase: number; // Base de dinero con la que abre caja en efectivo
  // Tarifas personalizables por el dueño del gimnasio
  defaultMonthlyPrice?: number;
  defaultBiweeklyPrice?: number;
  defaultQuarterlyPrice?: number;
  defaultAnnualPrice?: number;
  defaultDailyPassPrice?: number;
  defaultCustomClassPrice?: number;
  defaultTiqueteraCredits?: number;
  defaultTiqueteraPrice?: number;
  defaultTiqueteraValidityDays?: number;
  priceDefaultsVersion?: number;
}

export interface CashCloseRecord {
  id: string;
  date: string; // ISO
  cashierName?: string;
  initialBase: number;
  incomeCash: number;
  incomeTransf: number;
  incomeCard: number;
  totalExpenses: number;
  expectedCashInDrawer: number;
  countedCashInDrawer: number;
  difference: number;
  notes?: string;
}

export interface CheckInRollbackData {
  kind: 'tiquetera_entry' | 'mensualidad_entry' | 'daily_pass' | 'custom_class' | 'pay_later' | 'new_member';
  createdNewMember?: boolean;
  previousMember?: Member;
  debtAdded?: number;
  creditsAddedNet?: number;
  totalCreditsAdded?: number;
  transactionId?: string;
}

export interface CheckInRecord {
  id: string;
  memberId: string;
  memberName: string;
  documentId: string;
  planType: PlanType;
  timestamp: string; // ISO
  status: 'permitido' | 'denegado';
  reason?: string;
  remainingDays?: number;
  remainingCredits?: number;
  rollback?: CheckInRollbackData;
}

export interface TransactionRollbackData {
  kind: 'pos_sale' | 'debt_settlement' | 'daily_pass' | 'custom_class' | 'renewal' | 'new_member' | 'custom';
  soldItems?: { productId: string; quantity: number }[];
  debtRestored?: {
    memberId: string;
    amount: number;
    previousReason?: string;
    previousDate?: string;
  };
  linkedCheckInId?: string;
  createdNewMember?: boolean;
  createdMemberId?: string;
  previousMember?: Member;
}

export interface LocalBackupFileInfo {
  fileName: string;
  filePath: string;
  modifiedAt: string;
  sizeBytes: number;
  category: string;
}

export interface Product {
  id: string;
  name: string;
  category: 'Bebidas' | 'Suplementos' | 'Accesorios' | 'Snacks';
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  sku: string;
  image?: string;
  iconName?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Transaction {
  id: string;
  date: string; // ISO
  type: 'ingreso' | 'gasto';
  category: 'Membresía' | 'Tiquetera' | 'Pase Diario' | 'Clase Personalizada' | 'Tienda' | 'Mantenimiento' | 'Servicios' | 'Nómina' | 'Equipos' | 'Otros';
  amount: number;
  paymentMethod: PaymentMethod;
  description: string;
  memberId?: string;
  memberName?: string;
  memberDocumentId?: string;
  planType?: PlanType;
  planStartDate?: string; // YYYY-MM-DD (desde cuándo)
  planEndDate?: string; // YYYY-MM-DD (hasta cuándo vence)
  planCredits?: number; // entradas compradas (tiquetera)
  planDays?: number; // días de vigencia
  itemsSummary?: string; // detalle de productos (tienda)
  registeredBy?: string; // quién registró la compra / gimnasio
  receiptNumber: string;
  rollback?: TransactionRollbackData;
}

export interface AnthropometryRecord {
  id: string;
  memberId: string;
  date: string; // YYYY-MM-DD
  weightKg: number;
  heightCm: number;
  bodyFatPct: number;
  muscleMassKg: number;
  waistCm: number;
  chestCm: number;
  hipsCm: number;
  armCm: number;
  thighCm: number;
  bmi: number;
  bmiCategory: string;
  notes?: string;
}

export interface ExerciseItem {
  name: string;
  muscleGroup: 'Pecho' | 'Espalda' | 'Piernas' | 'Hombros' | 'Brazos' | 'Core' | 'Cardio';
  sets: number;
  reps: string; // "10-12" or "8"
  suggestedWeightKg?: string;
  restSeconds?: number;
  notes?: string;
}

export interface RoutineDay {
  dayName: string;
  exercises: ExerciseItem[];
}

export interface WorkoutRoutine {
  id: string;
  memberId: string;
  memberName?: string;
  name: string;
  goal: 'Hipertrofia' | 'Pérdida de Grasa' | 'Fuerza' | 'Resistencia' | 'Salud y Postura';
  days: RoutineDay[];
  assignedBy: string;
  assignedAt: string;
}

export interface GroupClass {
  id: string;
  name: string;
  category: 'Spinning' | 'CrossFit' | 'Yoga' | 'Funcional' | 'Boxeo' | 'Pilates';
  trainer: string;
  dayOfWeek: number; // 0=Dom, 1=Lun, ..., 6=Sab
  dayName: string;
  startTime: string;
  endTime: string;
  room: string;
  capacity: number;
  color: string;
  enrolledMemberIds: string[];
}

export interface GymEquipment {
  id: string;
  name: string;
  category: 'Cardio' | 'Fuerza' | 'Peso Libre' | 'Accesorios';
  status: 'Operativo' | 'En mantenimiento' | 'Fuera de servicio';
  serialNumber: string;
  lastMaintenanceDate: string;
  nextMaintenanceDate: string;
  notes?: string;
}

export interface AuthConfig {
  enabled: boolean;
  passwordHash: string; // SHA-256
  sessionTimeoutMinutes?: number;
}

