import React, { useCallback } from 'react';
import { WorkoutRoutine, GroupClass, GymEquipment } from '../../types';
import { ShowToastFn } from './types';
import { makeUniqueId } from '../../utils/idUtils';

interface UseOperationsActionsDeps {
  setRoutines: React.Dispatch<React.SetStateAction<WorkoutRoutine[]>>;
  setClasses: React.Dispatch<React.SetStateAction<GroupClass[]>>;
  setEquipment: React.Dispatch<React.SetStateAction<GymEquipment[]>>;
  showToast: ShowToastFn;
  recordLocalChange: () => void;
}

export function useOperationsActions({
  setRoutines,
  setClasses,
  setEquipment,
  showToast,
  recordLocalChange,
}: UseOperationsActionsDeps) {
  const saveRoutine = useCallback(
    (routine: WorkoutRoutine) => {
      setRoutines(prev => {
        const exists = prev.some(r => r.id === routine.id);
        return exists ? prev.map(r => (r.id === routine.id ? routine : r)) : [routine, ...prev];
      });
      recordLocalChange();
      showToast('success', 'Rutina Guardada', 'Plan de entrenamiento asignado exitosamente.');
    },
    [setRoutines, recordLocalChange, showToast]
  );

  const deleteRoutine = useCallback(
    (id: string) => {
      setRoutines(prev => prev.filter(r => r.id !== id));
      recordLocalChange();
      showToast('info', 'Rutina Eliminada', 'El plan de entrenamiento ha sido eliminado.');
    },
    [setRoutines, recordLocalChange, showToast]
  );

  const addGroupClass = useCallback(
    (data: Omit<GroupClass, 'id' | 'enrolledMemberIds'>) => {
      const newCls: GroupClass = {
        ...data,
        id: makeUniqueId('CLS'),
        enrolledMemberIds: [],
      };
      setClasses(prev => [...prev, newCls]);
      recordLocalChange();
      showToast('success', 'Clase Programada', `${data.name} añadida a la agenda del día ${data.dayName}.`);
    },
    [setClasses, recordLocalChange, showToast]
  );

  const deleteGroupClass = useCallback(
    (id: string) => {
      setClasses(prev => prev.filter(c => c.id !== id));
      recordLocalChange();
      showToast('info', 'Clase Eliminada', 'Se ha retirado la clase de la agenda semanal.');
    },
    [setClasses, recordLocalChange, showToast]
  );

  const toggleEnrollClass = useCallback(
    (classId: string, memberId: string): boolean => {
      let enrolledNow = false;
      let capacityReached = false;

      setClasses(prev =>
        prev.map(cls => {
          if (cls.id !== classId) return cls;
          const isEnrolled = cls.enrolledMemberIds.includes(memberId);
          if (isEnrolled) {
            enrolledNow = false;
            return {
              ...cls,
              enrolledMemberIds: cls.enrolledMemberIds.filter(id => id !== memberId),
            };
          }
          if (cls.enrolledMemberIds.length >= cls.capacity) {
            capacityReached = true;
            return cls;
          }
          enrolledNow = true;
          return {
            ...cls,
            enrolledMemberIds: [...cls.enrolledMemberIds, memberId],
          };
        })
      );

      if (capacityReached) {
        showToast('error', 'Cupo Lleno', 'Esta clase ha alcanzado su capacidad máxima permitida.');
        return false;
      }

      recordLocalChange();
      if (enrolledNow) {
        showToast('success', 'Cupo Reservado', 'El socio ha sido inscrito a la clase grupal.');
      } else {
        showToast('info', 'Inscripción Cancelada', 'Se ha liberado el cupo en la clase.');
      }
      return enrolledNow;
    },
    [setClasses, recordLocalChange, showToast]
  );

  const addEquipment = useCallback(
    (data: Omit<GymEquipment, 'id'>) => {
      const newEq: GymEquipment = { ...data, id: makeUniqueId('EQ') };
      setEquipment(prev => [newEq, ...prev]);
      recordLocalChange();
      showToast('success', 'Equipo Registrado', `${data.name} añadido al inventario.`);
    },
    [setEquipment, recordLocalChange, showToast]
  );

  const deleteEquipment = useCallback(
    (id: string) => {
      setEquipment(prev => prev.filter(eq => eq.id !== id));
      recordLocalChange();
      showToast('info', 'Equipo Eliminado', 'Se ha retirado el equipo del inventario.');
    },
    [setEquipment, recordLocalChange, showToast]
  );

  const updateEquipment = useCallback(
    (id: string, data: Partial<GymEquipment>) => {
      setEquipment(prev => prev.map(eq => (eq.id === id ? { ...eq, ...data } : eq)));
      recordLocalChange();
      showToast('info', 'Equipo Actualizado', 'El estado del equipo ha sido actualizado.');
    },
    [setEquipment, recordLocalChange, showToast]
  );

  return {
    saveRoutine,
    deleteRoutine,
    addGroupClass,
    deleteGroupClass,
    toggleEnrollClass,
    addEquipment,
    deleteEquipment,
    updateEquipment,
  };
}
