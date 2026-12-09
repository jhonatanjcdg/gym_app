import { useMemo } from 'react';
import {
  Member,
  CheckInRecord,
  Product,
  Transaction,
  AnthropometryRecord,
  WorkoutRoutine,
  GroupClass,
  GymEquipment,
} from '../../types';
import { STORAGE_KEYS } from '../../config/storageKeys';
import {
  SEED_MEMBERS,
  SEED_CHECKINS,
  SEED_PRODUCTS,
  SEED_TRANSACTIONS,
  SEED_ANTHROPOMETRY,
  SEED_ROUTINES,
  SEED_CLASSES,
  SEED_EQUIPMENT,
} from '../../data/seedData';
import { usePersistedState } from '../../hooks/usePersistedState';
import { calculateMemberStatus } from '../../utils/formatters';

const sanitizeCheckIns = (records: CheckInRecord[]): CheckInRecord[] =>
  records.filter(
    c => c.memberId !== 'UNKNOWN' && c.memberId !== 'INVALID' && c.status === 'permitido'
  );

/**
 * Persisted core domain tables for Titan Pulse Gym.
 * Member statuses are always derived dynamically so expired dates never drift out of sync.
 */
export function useGymDataState() {
  const [rawMembers, setMembers] = usePersistedState<Member[]>(
    STORAGE_KEYS.members,
    SEED_MEMBERS
  );

  const members = useMemo<Member[]>(
    () =>
      rawMembers.map(m => {
        const calc = calculateMemberStatus(m);
        return m.status === calc.status ? m : { ...m, status: calc.status };
      }),
    [rawMembers]
  );

  const [checkIns, setCheckIns] = usePersistedState<CheckInRecord[]>(
    STORAGE_KEYS.checkins,
    SEED_CHECKINS,
    sanitizeCheckIns
  );

  const [products, setProducts] = usePersistedState<Product[]>(
    STORAGE_KEYS.products,
    SEED_PRODUCTS
  );

  const [transactions, setTransactions] = usePersistedState<Transaction[]>(
    STORAGE_KEYS.transactions,
    SEED_TRANSACTIONS
  );

  const [anthropometry, setAnthropometry] = usePersistedState<AnthropometryRecord[]>(
    STORAGE_KEYS.anthropometry,
    SEED_ANTHROPOMETRY
  );

  const [routines, setRoutines] = usePersistedState<WorkoutRoutine[]>(
    STORAGE_KEYS.routines,
    SEED_ROUTINES
  );

  const [classes, setClasses] = usePersistedState<GroupClass[]>(
    STORAGE_KEYS.classes,
    SEED_CLASSES
  );

  const [equipment, setEquipment] = usePersistedState<GymEquipment[]>(
    STORAGE_KEYS.equipment,
    SEED_EQUIPMENT
  );

  return {
    members,
    setMembers,
    checkIns,
    setCheckIns,
    products,
    setProducts,
    transactions,
    setTransactions,
    anthropometry,
    setAnthropometry,
    routines,
    setRoutines,
    classes,
    setClasses,
    equipment,
    setEquipment,
  };
}
