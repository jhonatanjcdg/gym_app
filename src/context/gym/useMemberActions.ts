import React, { useCallback } from 'react';
import { fireConfetti } from '../../utils/confetti';
import {
  Member,
  MemberStatus,
  CheckInRecord,
  Transaction,
  AnthropometryRecord,
  GymProfileConfig,
} from '../../types';
import {
  AddMemberInitialPayment,
  RenewMembershipParams,
  SettleDebtParams,
  ShowToastFn,
} from './types';
import {
  calculateBMI,
  calculateMemberStatus,
  getDaysRemaining,
  addDaysToDateStr,
  getTodayLocalStr,
  normalizeText,
} from '../../utils/formatters';
import { makeReceiptNumber, makeUniqueId } from '../../utils/idUtils';
import { playAccessGrantedSound, playCashSound } from '../../utils/audio';

interface UseMemberActionsDeps {
  members: Member[];
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  setCheckIns: React.Dispatch<React.SetStateAction<CheckInRecord[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setAnthropometry: React.Dispatch<React.SetStateAction<AnthropometryRecord[]>>;
  gymProfile: GymProfileConfig;
  showToast: ShowToastFn;
  recordLocalChange: () => void;
}

export function useMemberActions({
  members,
  setMembers,
  setCheckIns,
  setTransactions,
  setAnthropometry,
  gymProfile,
  showToast,
  recordLocalChange,
}: UseMemberActionsDeps) {
  const freezeMembership = useCallback(
    (memberId: string, reason: string = 'Incapacidad médica / Pausa') => {
      const target = members.find(m => m.id === memberId);
      if (!target) return;
      if (target.status === 'vencido' || getDaysRemaining(target.endDate) < 0) {
        showToast('error', 'No se puede congelar', 'No es posible congelar una membresía que ya está vencida.');
        return;
      }
      if (target.planType === 'diario') {
        showToast('error', 'Acción no permitida', 'Los pases diarios no se pueden congelar.');
        return;
      }
      setMembers(prev =>
        prev.map(m =>
          m.id === memberId
            ? {
                ...m,
                status: 'congelado' as MemberStatus,
                frozenAt: new Date().toISOString(),
                freezeReason: reason,
              }
            : m
        )
      );
      recordLocalChange();
      showToast('info', 'Membresía Congelada', 'El plan ha sido pausado. El acceso está suspendido temporalmente.');
    },
    [members, setMembers, recordLocalChange, showToast]
  );

  const resumeMembership = useCallback(
    (memberId: string) => {
      setMembers(prev =>
        prev.map(m => {
          if (m.id === memberId && m.status === 'congelado') {
            const frozenDate = m.frozenAt ? new Date(m.frozenAt) : new Date();
            const now = new Date();
            const elapsedDays = Math.max(
              1,
              Math.round((now.getTime() - frozenDate.getTime()) / (1000 * 60 * 60 * 24))
            );
            const newEndDate = addDaysToDateStr(elapsedDays, m.endDate);

            return {
              ...m,
              status: 'activo' as MemberStatus,
              endDate: newEndDate,
              frozenAt: undefined,
              freezeReason: undefined,
              totalFrozenDays: (m.totalFrozenDays || 0) + elapsedDays,
            };
          }
          return m;
        })
      );
      recordLocalChange();
      showToast('success', 'Membresía Reanudada', 'La vigencia del socio ha sido extendida automáticamente.');
    },
    [setMembers, recordLocalChange, showToast]
  );

  const settleMemberDebt = useCallback(
    ({ memberId, amountPaid, paymentMethod, note }: SettleDebtParams) => {
      const member = members.find(m => m.id === memberId);
      if (!member) return;

      const currentDebt = member.pendingDebt || 0;
      const remainingDebt = Math.max(0, currentDebt - amountPaid);

      setMembers(prev =>
        prev.map(m =>
          m.id === memberId
            ? {
                ...m,
                pendingDebt: remainingDebt > 0 ? remainingDebt : undefined,
                pendingDebtReason:
                  remainingDebt > 0 ? note?.trim() || m.pendingDebtReason : undefined,
                pendingDebtDate: remainingDebt > 0 ? m.pendingDebtDate : undefined,
              }
            : m
        )
      );

      if (amountPaid > 0) {
        const isCustomClassDebt = Boolean(
          member.pendingDebtReason?.toLowerCase().includes('clase personalizada')
        );
        const trxCategory: Transaction['category'] = isCustomClassDebt
          ? 'Clase Personalizada'
          : member.planType === 'mensualidad'
          ? 'Membresía'
          : member.planType === 'tiquetera'
          ? 'Tiquetera'
          : 'Pase Diario';

        const noteSuffix = note?.trim() ? ` [${note.trim()}]` : '';
        const trx: Transaction = {
          id: makeUniqueId('TRX'),
          date: new Date().toISOString(),
          type: 'ingreso',
          category: trxCategory,
          amount: amountPaid,
          paymentMethod,
          description:
            remainingDebt === 0
              ? `Pago total saldo pendiente (${member.pendingDebtReason || 'Paga después'})${noteSuffix} - ${member.name}`
              : `Abono parcial saldo pendiente (Resta $${remainingDebt.toLocaleString('es-CO')})${noteSuffix} - ${member.name}`,
          memberId: member.id,
          memberName: member.name,
          memberDocumentId: member.documentId || undefined,
          planType: member.planType,
          planStartDate: member.startDate,
          planEndDate: member.endDate,
          planCredits: member.totalCredits,
          registeredBy: gymProfile.name || 'Administración',
          receiptNumber: makeReceiptNumber('ABO'),
          rollback: {
            kind: 'debt_settlement',
            debtRestored: {
              memberId: member.id,
              amount: amountPaid,
              previousReason: member.pendingDebtReason,
              previousDate: member.pendingDebtDate,
            },
          },
        };
        setTransactions(prev => [trx, ...prev]);
        playCashSound();
      }

      recordLocalChange();
      showToast(
        'success',
        remainingDebt === 0 ? '💰 Deuda Saldada en Caja' : '💰 Abono Registrado en Caja',
        remainingDebt === 0
          ? `${member.name} pagó $${amountPaid.toLocaleString('es-CO')} y quedó a paz y salvo.`
          : `Abono de $${amountPaid.toLocaleString('es-CO')} registrado. Saldo restante: $${remainingDebt.toLocaleString('es-CO')}.`
      );
    },
    [members, setMembers, setTransactions, recordLocalChange, showToast]
  );

  const addMember = useCallback(
    (
      data: Omit<Member, 'id' | 'createdAt' | 'status'>,
      initialPayment?: AddMemberInitialPayment
    ): Member => {
      const cleanName = (data.name || '').trim();
      const normalizedNewName = normalizeText(cleanName).replace(/\s+/g, ' ');
      if (normalizedNewName.length > 0) {
        const existingByName = members.find(
          m => normalizeText(m.name).replace(/\s+/g, ' ') === normalizedNewName
        );
        if (existingByName) {
          showToast(
            'error',
            'Nombre Ya Registrado',
            `Ya existe un cliente registrado con el nombre "${existingByName.name}".`
          );
          return existingByName;
        }
      }

      const cleanDoc = (data.documentId || '').trim();
      if (cleanDoc.length > 0) {
        const existing = members.find(
          m => m.documentId && m.documentId.trim().toLowerCase() === cleanDoc.toLowerCase()
        );
        if (existing) {
          showToast(
            'error',
            'Cédula Ya Registrada',
            `Ya existe un cliente con el documento ${cleanDoc} (${existing.name}).`
          );
          return existing;
        }
      }

      const mode = initialPayment?.mode || 'paid_today';
      const shouldAutoCheckIn =
        initialPayment?.autoCheckIn !== undefined
          ? initialPayment.autoCheckIn
          : mode !== 'already_paid_notebook';

      const totalAmount = initialPayment?.amount || 0;
      const paidToday =
        mode === 'paid_today'
          ? totalAmount
          : mode === 'pay_later'
          ? Math.max(0, initialPayment?.paidNowAmount || 0)
          : 0;
      const debtToRecord =
        mode === 'pay_later' ? Math.max(0, totalAmount - paidToday) : data.pendingDebt || 0;

      const nowIso = new Date().toISOString();
      const todayStr = getTodayLocalStr();
      const id = makeUniqueId('MEM');
      const trxId = paidToday > 0 && initialPayment ? makeUniqueId('TRX') : undefined;
      const checkinId = shouldAutoCheckIn ? makeUniqueId('CHK') : undefined;

      // If auto check-in is active for a new Tiquetera, discount 1 entry for today's confirmed attendance
      const adjustedRemainingCredits =
        data.planType === 'tiquetera'
          ? shouldAutoCheckIn && (data.remainingCredits ?? 0) > 0
            ? Math.max(0, (data.remainingCredits ?? 0) - 1)
            : data.remainingCredits
          : data.remainingCredits;

      const calculated = calculateMemberStatus({
        ...data,
        remainingCredits: adjustedRemainingCredits,
      });

      const newMember: Member = {
        ...data,
        name: data.name.trim(),
        documentId: cleanDoc,
        id,
        status: calculated.status,
        remainingCredits: adjustedRemainingCredits,
        createdAt: todayStr,
        lastCheckIn: shouldAutoCheckIn ? nowIso : data.lastCheckIn,
        pendingDebt: debtToRecord > 0 ? debtToRecord : undefined,
        pendingDebtReason:
          debtToRecord > 0
            ? initialPayment?.pendingNote?.trim() ||
              `Plan ${data.planType} pendiente de pago${paidToday > 0 ? ` (Abonó $${paidToday.toLocaleString('es-CO')})` : ''}`
            : undefined,
        pendingDebtDate: debtToRecord > 0 ? todayStr : undefined,
      };

      setMembers(prev => [newMember, ...prev]);

      if (trxId && paidToday > 0 && initialPayment) {
        const trxCategory: Transaction['category'] =
          data.planType === 'mensualidad'
            ? 'Membresía'
            : data.planType === 'tiquetera'
            ? 'Tiquetera'
            : 'Pase Diario';

        const trx: Transaction = {
          id: trxId,
          date: nowIso,
          type: 'ingreso',
          category: trxCategory,
          amount: paidToday,
          paymentMethod: initialPayment.paymentMethod,
          description:
            mode === 'pay_later'
              ? `Abono inicial ${trxCategory} - ${newMember.name}`
              : `Pago inicial ${trxCategory} - ${newMember.name}`,
          memberId: newMember.id,
          memberName: newMember.name,
          memberDocumentId: newMember.documentId || undefined,
          planType: newMember.planType,
          planStartDate: newMember.startDate,
          planEndDate: newMember.endDate,
          planCredits: newMember.totalCredits,
          registeredBy: gymProfile.name || 'Administración',
          receiptNumber: makeReceiptNumber('REC'),
          rollback: {
            kind: 'new_member',
            createdNewMember: true,
            createdMemberId: newMember.id,
            linkedCheckInId: checkinId,
          },
        };
        setTransactions(prev => [trx, ...prev]);
        playCashSound();
        fireConfetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      }

      if (checkinId && shouldAutoCheckIn) {
        const checkInReason =
          mode === 'pay_later'
            ? `Registro nuevo (Paga Después — Saldo pendiente $${debtToRecord.toLocaleString('es-CO')}) y entrada confirmada.`
            : data.planType === 'tiquetera'
            ? `Registro nuevo de Tiquetera y entrada confirmada (${adjustedRemainingCredits ?? 0} restante${adjustedRemainingCredits === 1 ? '' : 's'}).`
            : `Registro nuevo (${data.planType === 'diario' ? 'Pase por Día' : 'Mensualidad'}) y entrada confirmada automáticamente.`;

        const checkinRec: CheckInRecord = {
          id: checkinId,
          memberId: newMember.id,
          memberName: newMember.name,
          documentId: newMember.documentId || 'Sin cédula',
          planType: newMember.planType,
          timestamp: nowIso,
          status: 'permitido',
          reason: checkInReason,
          remainingDays: getDaysRemaining(newMember.endDate),
          remainingCredits: newMember.remainingCredits,
          rollback: {
            kind: 'new_member',
            createdNewMember: true,
            transactionId: trxId,
          },
        };
        setCheckIns(prev => [checkinRec, ...prev]);
        playAccessGrantedSound();
      }

      if (mode === 'already_paid_notebook') {
        showToast(
          'success',
          'Cliente Pasado del Cuaderno 📓',
          `${newMember.name} registrado${shouldAutoCheckIn ? ' y entrada confirmada hoy' : ' sin afectar la caja de hoy'}.`
        );
      } else if (debtToRecord > 0) {
        showToast(
          'warning',
          'Cliente Registrado (Paga Después)',
          `${newMember.name} activado y confirmado en entradas. Saldo pendiente: $${debtToRecord.toLocaleString('es-CO')}.`
        );
      } else {
        showToast(
          'success',
          'Cliente Registrado y Entrada Confirmada',
          `${newMember.name} fue creado y registrado automáticamente en el historial de entradas.`
        );
      }

      recordLocalChange();
      return newMember;
    },
    [members, setMembers, setTransactions, setCheckIns, showToast, recordLocalChange]
  );

  const updateMember = useCallback(
    (id: string, data: Partial<Member>) => {
      if (data.name && data.name.trim().length > 0) {
        const normalizedName = normalizeText(data.name).replace(/\s+/g, ' ');
        const duplicateByName = members.find(
          m => m.id !== id && normalizeText(m.name).replace(/\s+/g, ' ') === normalizedName
        );
        if (duplicateByName) {
          showToast(
            'error',
            'Nombre Duplicado',
            `Ya existe otro cliente registrado con el nombre "${duplicateByName.name}".`
          );
          return;
        }
      }
      if (data.documentId && data.documentId.trim().length > 0) {
        const cleanDoc = data.documentId.trim().toLowerCase();
        const duplicate = members.find(
          m => m.id !== id && m.documentId && m.documentId.trim().toLowerCase() === cleanDoc
        );
        if (duplicate) {
          showToast(
            'error',
            'Cédula Duplicada',
            `El documento ${data.documentId} ya pertenece a ${duplicate.name}.`
          );
          return;
        }
      }
      setMembers(prev =>
        prev.map(m => {
          if (m.id === id) {
            const updated = { ...m, ...data };
            const calculated = calculateMemberStatus(updated);
            return { ...updated, status: calculated.status };
          }
          return m;
        })
      );
      recordLocalChange();
      showToast('info', 'Cliente Actualizado', 'Los datos del cliente han sido modificados.');
    },
    [members, setMembers, recordLocalChange, showToast]
  );

  const deleteMember = useCallback(
    (id: string) => {
      setMembers(prev => prev.filter(m => m.id !== id));
      recordLocalChange();
      showToast('warning', 'Socio Eliminado', 'El registro del socio fue removido.');
    },
    [setMembers, recordLocalChange, showToast]
  );

  const renewMembership = useCallback(
    (params: RenewMembershipParams) => {
      const member = members.find(m => m.id === params.memberId);
      if (!member) return;

      const todayStr = getTodayLocalStr();
      let newEndDate = member.endDate;
      let newCredits = member.remainingCredits || 0;

      if (params.customEndDate) {
        newEndDate = params.customEndDate;
      } else if (params.planType === 'mensualidad') {
        const days = params.durationDays || 30;
        const baseStr = getDaysRemaining(member.endDate) > 0 ? member.endDate : todayStr;
        newEndDate = addDaysToDateStr(days, baseStr);
      } else if (params.planType === 'tiquetera') {
        const validity = params.validityDays || gymProfile.defaultTiqueteraValidityDays || 60;
        newEndDate = addDaysToDateStr(validity);
      } else {
        newEndDate = todayStr;
      }

      if (params.planType === 'tiquetera') {
        const added = params.creditsToAdd || gymProfile.defaultTiqueteraCredits || 12;
        newCredits =
          (member.remainingCredits && member.remainingCredits > 0 ? member.remainingCredits : 0) +
          added;
      }

      const paidToday = params.payLater
        ? Math.max(0, params.paidNowAmount || 0)
        : params.amount;
      const addedDebt = params.payLater ? Math.max(0, params.amount - paidToday) : 0;
      const totalPendingDebt = (member.pendingDebt || 0) + addedDebt;

      const calculated = calculateMemberStatus({
        planType: params.planType,
        endDate: newEndDate,
        remainingCredits: newCredits,
      });

      setMembers(prev =>
        prev.map(m =>
          m.id === member.id
            ? {
                ...m,
                planType: params.planType,
                startDate: todayStr,
                endDate: newEndDate,
                remainingCredits: params.planType === 'tiquetera' ? newCredits : undefined,
                totalCredits:
                  params.planType === 'tiquetera'
                    ? (m.totalCredits || 0) +
                      (params.creditsToAdd || gymProfile.defaultTiqueteraCredits || 12)
                    : undefined,
                status: calculated.status,
                frozenAt: undefined,
                freezeReason: undefined,
                pendingDebt: totalPendingDebt > 0 ? totalPendingDebt : undefined,
                pendingDebtReason:
                  addedDebt > 0
                    ? params.pendingNote?.trim() || `Renovación ${params.planType} pendiente de pago`
                    : m.pendingDebtReason,
                pendingDebtDate: addedDebt > 0 ? todayStr : m.pendingDebtDate,
              }
            : m
        )
      );

      const category: Transaction['category'] =
        params.planType === 'mensualidad'
          ? 'Membresía'
          : params.planType === 'tiquetera'
          ? 'Tiquetera'
          : 'Pase Diario';

      if (paidToday > 0) {
        const trx: Transaction = {
          id: makeUniqueId('TRX'),
          date: new Date().toISOString(),
          type: 'ingreso',
          category,
          amount: paidToday,
          paymentMethod: params.paymentMethod,
          description:
            addedDebt > 0
              ? `Abono renovación ${category} - ${member.name}`
              : `Renovación de ${category} - ${member.name}`,
          memberId: member.id,
          memberName: member.name,
          memberDocumentId: member.documentId || undefined,
          planType: params.planType,
          planStartDate: todayStr,
          planEndDate: newEndDate,
          planCredits:
            params.planType === 'tiquetera'
              ? params.creditsToAdd || gymProfile.defaultTiqueteraCredits || 12
              : undefined,
          planDays: params.durationDays || params.validityDays,
          registeredBy: gymProfile.name || 'Administración',
          receiptNumber: makeReceiptNumber('REC'),
          rollback: {
            kind: 'renewal',
            previousMember: { ...member },
          },
        };
        setTransactions(prev => [trx, ...prev]);
        playCashSound();
      }

      recordLocalChange();
      fireConfetti({ particleCount: 75, spread: 80, origin: { y: 0.6 } });
      if (addedDebt > 0) {
        showToast(
          'warning',
          'Renovación con Pago Pendiente',
          `Plan de ${member.name} renovado hasta ${newEndDate}. Saldo pendiente: $${addedDebt.toLocaleString('es-CO')}.`
        );
      } else {
        showToast(
          'success',
          '¡Renovación Exitosa!',
          `El plan de ${member.name} quedó activo hasta el ${newEndDate}.`
        );
      }
    },
    [members, gymProfile, setMembers, setTransactions, recordLocalChange, showToast]
  );

  const addAnthropometry = useCallback(
    (data: Omit<AnthropometryRecord, 'id' | 'bmi' | 'bmiCategory'>) => {
      const { bmi, category } = calculateBMI(data.weightKg, data.heightCm);
      const newRecord: AnthropometryRecord = {
        ...data,
        id: makeUniqueId('ANT'),
        bmi,
        bmiCategory: category,
      };
      setAnthropometry(prev => [newRecord, ...prev]);
      recordLocalChange();
      showToast('success', 'Ficha Antropométrica Guardada', 'Nuevo registro físico para el socio.');
    },
    [setAnthropometry, recordLocalChange, showToast]
  );

  return {
    freezeMembership,
    resumeMembership,
    settleMemberDebt,
    addMember,
    updateMember,
    deleteMember,
    renewMembership,
    addAnthropometry,
  };
}
