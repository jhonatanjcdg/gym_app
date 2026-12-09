import { GymProfileConfig } from '../types';

export const STORAGE_PREFIX = 'titan_pulse_gym_';

export const STORAGE_KEYS = {
  members: `${STORAGE_PREFIX}members`,
  checkins: `${STORAGE_PREFIX}checkins`,
  products: `${STORAGE_PREFIX}products`,
  transactions: `${STORAGE_PREFIX}transactions`,
  anthropometry: `${STORAGE_PREFIX}anthropometry`,
  routines: `${STORAGE_PREFIX}routines`,
  classes: `${STORAGE_PREFIX}classes`,
  equipment: `${STORAGE_PREFIX}equipment`,
  authConfig: `${STORAGE_PREFIX}auth_config`,
  sessionActive: `${STORAGE_PREFIX}session_active`,
  gymProfile: `${STORAGE_PREFIX}gym_profile`,
  lastLocalBackup: `${STORAGE_PREFIX}last_local_backup`,
  productionCleared: `${STORAGE_PREFIX}production_cleared`,
  // Standalone user preference keys (preserved for backwards compatibility)
  theme: 'titan_gym_theme',
  soundEnabled: 'titan_gym_sound_enabled',
  hideDevControls: `${STORAGE_PREFIX}hide_dev_controls`,
} as const;

export const DEFAULT_GYM_PROFILE: GymProfileConfig = {
  name: 'TITAN PULSE GYM',
  nit: '901.458.789-1',
  phone: '+57 300 123 4567',
  address: 'Sede Principal • Calle 50 # 45-20',
  currencySymbol: '$',
  receiptFooterText: '¡Gracias por entrenar con nosotros! No se hace devolución de dinero.',
  cashInitialBase: 100000,
  defaultMonthlyPrice: 110000,
  defaultBiweeklyPrice: 65000,
  defaultQuarterlyPrice: 300000,
  defaultAnnualPrice: 1050000,
  defaultDailyPassPrice: 4000,
  defaultCustomClassPrice: 6000,
  defaultTiqueteraCredits: 12,
  defaultTiqueteraPrice: 120000,
  defaultTiqueteraValidityDays: 60,
  priceDefaultsVersion: 2,
};
