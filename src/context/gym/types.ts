import {
  Member,
  CheckInRecord,
  Product,
  CartItem,
  Transaction,
  AnthropometryRecord,
  WorkoutRoutine,
  GroupClass,
  GymEquipment,
  UserRole,
  PaymentMethod,
  PlanType,
  AuthConfig,
  GymProfileConfig,
  LocalBackupFileInfo,
} from '../../types';
import { FullGymBackupData } from '../../utils/excel';
import { CloudConfig, CloudSnapshot } from '../../services/cloudSync';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
}

export type ShowToastFn = (
  type: ToastMessage['type'],
  title: string,
  message: string
) => void;

export interface CheckInResult {
  success: boolean;
  member?: Member;
  record: CheckInRecord;
  message: string;
}

export interface AddMemberInitialPayment {
  amount: number;
  paymentMethod: PaymentMethod;
  mode?: 'paid_today' | 'already_paid_notebook' | 'pay_later';
  paidNowAmount?: number;
  pendingNote?: string;
  autoCheckIn?: boolean;
}

export interface RenewMembershipParams {
  memberId: string;
  planType: PlanType;
  durationDays?: number;
  customEndDate?: string;
  creditsToAdd?: number;
  validityDays?: number;
  amount: number;
  paymentMethod: PaymentMethod;
  payLater?: boolean;
  paidNowAmount?: number;
  pendingNote?: string;
}

export interface RegisterDailyPassParams {
  memberId?: string;
  name?: string;
  documentId?: string;
  phone?: string;
  amount: number;
  paymentMethod: PaymentMethod;
  days?: number;
  isCustomClass?: boolean;
}

export interface AllowPayLaterParams {
  memberId?: string;
  name?: string;
  documentId?: string;
  phone?: string;
  planType?: PlanType;
  debtAmount: number;
  note?: string;
  grantDays?: number;
  grantCredits?: number;
  isCustomClass?: boolean;
}

export interface SettleDebtParams {
  memberId: string;
  amountPaid: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

export interface GymContextType {
  // Core domain state
  members: Member[];
  checkIns: CheckInRecord[];
  products: Product[];
  transactions: Transaction[];
  anthropometry: AnthropometryRecord[];
  routines: WorkoutRoutine[];
  classes: GroupClass[];
  equipment: GymEquipment[];
  currentRole: UserRole;
  soundEnabled: boolean;
  toasts: ToastMessage[];

  // Theme & Security
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  authConfig: AuthConfig;
  isAuthenticated: boolean;
  login: (password: string) => Promise<boolean>;
  logout: () => void;
  updateAuthConfig: (enabled: boolean, newPassword?: string) => Promise<void>;

  // Connectivity & Local/Cloud Backup State
  isOnline: boolean;
  isSyncingCloud: boolean;
  cloudSyncStatus: 'synced' | 'local_only' | 'pending' | 'syncing' | 'error';
  lastSyncedAt: string | null;
  lastLocalBackupAt: string | null;
  localBackupDir: string | null;
  localBackups: LocalBackupFileInfo[];
  pendingChangesCount: number;
  cloudSnapshots: CloudSnapshot[];
  cloudConfig: CloudConfig;

  // UI & Preferences
  setCurrentRole: (role: UserRole) => void;
  setSoundEnabled: (enabled: boolean) => void;
  showToast: ShowToastFn;
  removeToast: (id: string) => void;

  // Member, Check-in & Payment Actions
  processCheckIn: (documentOrId: string) => CheckInResult;
  addMember: (
    data: Omit<Member, 'id' | 'createdAt' | 'status'>,
    initialPayment?: AddMemberInitialPayment
  ) => Member;
  updateMember: (id: string, data: Partial<Member>) => void;
  deleteMember: (id: string) => void;
  renewMembership: (params: RenewMembershipParams) => void;
  registerDailyPass: (params: RegisterDailyPassParams) => Member;
  freezeMembership: (memberId: string, reason?: string) => void;
  resumeMembership: (memberId: string) => void;
  allowPayLaterEntry: (params: AllowPayLaterParams) => CheckInResult;
  settleMemberDebt: (params: SettleDebtParams) => void;
  deleteCheckIn: (id: string) => void;
  addAnthropometry: (data: Omit<AnthropometryRecord, 'id' | 'bmi' | 'bmiCategory'>) => void;

  // Store & Finance Actions
  sellProducts: (items: CartItem[], paymentMethod: PaymentMethod, customerName?: string) => void;
  addProduct: (data: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, data: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  addTransaction: (data: Omit<Transaction, 'id' | 'receiptNumber'>) => void;
  deleteTransaction: (id: string) => void;

  // Routines, Classes & Equipment Actions
  saveRoutine: (routine: WorkoutRoutine) => void;
  deleteRoutine: (id: string) => void;
  toggleEnrollClass: (classId: string, memberId: string) => boolean;
  addGroupClass: (data: Omit<GroupClass, 'id' | 'enrolledMemberIds'>) => void;
  deleteGroupClass: (id: string) => void;
  addEquipment: (data: Omit<GymEquipment, 'id'>) => void;
  deleteEquipment: (id: string) => void;
  updateEquipment: (id: string, data: Partial<GymEquipment>) => void;

  // Gym Profile
  gymProfile: GymProfileConfig;
  updateGymProfile: (config: Partial<GymProfileConfig>) => void;

  // Database, Export & Sync Actions
  resetToSeedData: () => void;
  clearDatabaseForProduction: () => void;
  exportToExcel: () => void;
  exportToJson: () => void;
  restoreFromBackup: (backup: FullGymBackupData) => void;
  syncToCloud: (silent?: boolean) => Promise<boolean>;
  updateCloudConfig: (config: CloudConfig) => void;
  createLocalBackupNow: (silent?: boolean) => Promise<boolean>;
  refreshLocalBackups: () => Promise<void>;
  restoreLocalBackupFile: (filePath: string) => Promise<boolean>;
  openLocalBackupFolder: () => Promise<void>;
}
