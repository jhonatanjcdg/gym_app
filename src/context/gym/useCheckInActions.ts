import React, { useCallback } from 'react';
import { fireConfetti } from '../../utils/confetti';
import {
  Member,
  CheckInRecord,
  Transaction,
  PlanType,
  GymProfileConfig,
} from '../../types';
import {
  AllowPayLaterParams,
  CheckInResult,
  RegisterDailyPassParams,
  ShowToastFn,
} from './types';
import {
  calculateMemberStatus,
  getDaysRemaining,
  addDaysToDateStr,
  getTodayLocalStr,
  toLocalDateKey,
  matchesSearch,
} from '../../utils/formatters';
import { makeReceiptNumber, makeUniqueId } from '../../utils/idUtils';
import {
  playAccessGrantedSound,
  playAccessDeniedSound,
  playCashSound,
} from '../../utils/audio';

interface UseCheckInActionsDeps {
  members: Member[];
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  checkIns: CheckInRecord[];
  setCheckIns: React.Dispatch<React.SetStateAction<CheckInRecord[]>>;
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  gymProfile: GymProfileConfig;
  showToast: ShowToastFn;
  recordLocalChange: () => void;
}

export function useCheckInActions({
  members,
  setMembers,
  checkIns,
  setCheckIns,
  setTransactions,
  gymProfile,
  showToast,
  recordLocalChange,
}: UseCheckInActionsDeps) {
  const processCheckIn = useCallback(
    (documentOrId: string): CheckInResult => {
      const trimmed = documentOrId.trim();
      const nowIso = new Date().toISOString();
      const todayLocalKey = getTodayLocalStr();

      // Error 1: Campo vacío
      if (!trimmed) {
        const rec: CheckInRecord = {
          id: `CHK-${Date.now()}`,
          memberId: 'UNKNOWN',
          memberName: 'Entrada Vacía',
          documentId: 'SIN-DATO',
          planType: 'mensualidad',
          timestamp: nowIso,
          status: 'denegado',
          reason: 'Error de validación: No se ingresó ningún nombre ni número de cédula.',
        };
        playAccessDeniedSound();
        showToast('error', 'Campo Vacío', 'Por favor escribe el nombre o número de cédula del socio.');
        return { success: false, record: rec, message: 'Error: Debe escribir un nombre o número de cédula.' };
      }

      // Error 2: Documento numérico demasiado corto (< 4 dígitos)
      if (/^\d+$/.test(trimmed) && trimmed.length < 4) {
        const rec: CheckInRecord = {
          id: `CHK-${Date.now()}`,
          memberId: 'INVALID',
          memberName: 'Documento Inválido',
          documentId: trimmed,
          planType: 'mensualidad',
          timestamp: nowIso,
          status: 'denegado',
          reason: `Error de formato: El número "${trimmed}" es demasiado corto para ser una cédula válida (mínimo 4 dígitos).`,
        };
        playAccessDeniedSound();
        showToast('error', 'Documento Inválido', `El número "${trimmed}" está incompleto.`);
        return { success: false, record: rec, message: 'Error: Número de cédula incompleto o inválido.' };
      }

      const member = members.find(
        m =>
          m.id.toLowerCase() === trimmed.toLowerCase() ||
          (m.documentId && m.documentId.trim().toLowerCase() === trimmed.toLowerCase()) ||
          matchesSearch(m.name, trimmed)
      );

      // Error 3: Socio no encontrado (NO registrar en el historial ni en BD)
      if (!member) {
        playAccessDeniedSound();
        const rec: CheckInRecord = {
          id: `CHK-${Date.now()}`,
          memberId: 'UNKNOWN',
          memberName: 'Persona No Registrada',
          documentId: trimmed,
          planType: 'mensualidad',
          timestamp: nowIso,
          status: 'denegado',
          reason: `No se encontró ningún socio registrado con "${trimmed}".`,
        };
        showToast('error', 'Socio No Encontrado', `No existe ningún socio con el dato "${trimmed}".`);
        return {
          success: false,
          record: rec,
          message: `"${trimmed}" no está registrado en la base de datos.`,
        };
      }

      const alreadyCheckedInToday = checkIns.find(
        c =>
          c.memberId === member.id &&
          c.status === 'permitido' &&
          toLocalDateKey(c.timestamp) === todayLocalKey
      );

      const debtNotice =
        member.pendingDebt && member.pendingDebt > 0
          ? ` ⚠️ DEUDA PENDIENTE: Debe $${member.pendingDebt.toLocaleString('es-CO')} (${member.pendingDebtReason || 'Pago pendiente'}).`
          : '';

      if (member.pendingDebt && member.pendingDebt > 0) {
        showToast(
          'warning',
          '💰 Socio con Pago Pendiente',
          `${member.name} tiene un saldo pendiente de $${member.pendingDebt.toLocaleString('es-CO')}.`
        );
      }

      const daysRemaining = getDaysRemaining(member.endDate);

      const checkBirthdayCelebration = () => {
        if (member.birthDate) {
          const today = new Date();
          const mm = String(today.getMonth() + 1).padStart(2, '0');
          const dd = String(today.getDate()).padStart(2, '0');
          if (member.birthDate.endsWith(`-${mm}-${dd}`)) {
            fireConfetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
            showToast(
              'info',
              '🎂 ¡Feliz Cumpleaños!',
              `¡Hoy es el cumpleaños de ${member.name}! 🎉 Felicítalo de parte del gimnasio.`
            );
          }
        }
      };

      // Case 0: Membresía Congelada (no guardar en historial)
      if (member.status === 'congelado') {
        playAccessDeniedSound();
        const rec: CheckInRecord = {
          id: `CHK-${Date.now()}`,
          memberId: member.id,
          memberName: member.name,
          documentId: member.documentId,
          planType: member.planType,
          timestamp: nowIso,
          status: 'denegado',
          reason: `Error: Membresía CONGELADA (${member.freezeReason || 'Pausa temporal'}). Debe reanudarla para entrenar.`,
          remainingDays: daysRemaining,
        };
        showToast('warning', 'Membresía Congelada', `${member.name} tiene el plan congelado/pausado.`);
        return {
          success: false,
          member,
          record: rec,
          message: `Membresía pausada (${member.freezeReason || 'Pausa'}). Reanúdala o déjalo pasar por hoy.`,
        };
      }

      // Case 1: Pase Diario / Clase Personalizada
      if (member.planType === 'diario') {
        if (daysRemaining < 0) {
          playAccessDeniedSound();
          const rec: CheckInRecord = {
            id: `CHK-${Date.now()}`,
            memberId: member.id,
            memberName: member.name,
            documentId: member.documentId,
            planType: 'diario',
            timestamp: nowIso,
            status: 'denegado',
            reason: `Error: Pase diario vencido (fue válido el ${member.endDate}).${debtNotice}`,
            remainingDays: daysRemaining,
          };
          showToast('error', 'Pase Diario Vencido', `${member.name} tiene un pase diario de una fecha anterior.`);
          return {
            success: false,
            member,
            record: rec,
            message: 'Pase diario expirado. Puede pagar hoy o pasar con pago pendiente.',
          };
        }

        playAccessGrantedSound();
        checkBirthdayCelebration();
        const doubleNote = alreadyCheckedInToday ? ' (Reingreso del mismo día)' : '';
        const rec: CheckInRecord = {
          id: makeUniqueId('CHK'),
          memberId: member.id,
          memberName: member.name,
          documentId: member.documentId || 'Sin cédula',
          planType: 'diario',
          timestamp: nowIso,
          status: 'permitido',
          reason: `${daysRemaining > 0 ? `Pase vigente (${daysRemaining}d restantes)` : 'Pase diario válido por hoy'}${doubleNote}.${debtNotice}`,
          remainingDays: daysRemaining,
          rollback: {
            kind: 'mensualidad_entry',
            previousMember: { ...member },
          },
        };
        setCheckIns(prev => [rec, ...prev]);
        setMembers(prev => prev.map(m => (m.id === member.id ? { ...m, lastCheckIn: nowIso } : m)));
        recordLocalChange();
        showToast('success', 'Entrada Registrada', `¡Bienvenido ${member.name}! Pase diario activo.${doubleNote}`);
        return { success: true, member, record: rec, message: `¡Entrada autorizada! Pase diario activo hoy.${debtNotice}` };
      }

      // Case 2: Tiquetera
      if (member.planType === 'tiquetera') {
        const credits = member.remainingCredits ?? 0;
        if (credits <= 0) {
          playAccessDeniedSound();
          const rec: CheckInRecord = {
            id: `CHK-${Date.now()}`,
            memberId: member.id,
            memberName: member.name,
            documentId: member.documentId,
            planType: 'tiquetera',
            timestamp: nowIso,
            status: 'denegado',
            reason: `Error: Tiquetera agotada (0 entradas disponibles). Puede recargar o pasar con pago pendiente.${debtNotice}`,
            remainingCredits: 0,
          };
          showToast('error', 'Tiquetera Agotada', `${member.name} no tiene entradas disponibles.`);
          return {
            success: false,
            member,
            record: rec,
            message: 'Sin entradas restantes. Puede renovar o autorizar ingreso (Paga después).',
          };
        }

        if (daysRemaining < 0) {
          playAccessDeniedSound();
          const rec: CheckInRecord = {
            id: `CHK-${Date.now()}`,
            memberId: member.id,
            memberName: member.name,
            documentId: member.documentId,
            planType: 'tiquetera',
            timestamp: nowIso,
            status: 'denegado',
            reason: `Error: Tiquetera vencida por fecha límite (${member.endDate}).${debtNotice}`,
            remainingCredits: credits,
            remainingDays: daysRemaining,
          };
          showToast('error', 'Tiquetera Vencida', 'La vigencia de la tiquetera expiró.');
          return {
            success: false,
            member,
            record: rec,
            message: 'La fecha límite de la tiquetera ha expirado.',
          };
        }

        if (alreadyCheckedInToday) {
          showToast(
            'warning',
            '⚠️ Doble Ingreso Hoy',
            `${member.name} ya había ingresado hoy. Se descontó 1 entrada adicional.`
          );
        }

        const newCredits = credits - 1;
        const calculated = calculateMemberStatus({
          planType: 'tiquetera',
          endDate: member.endDate,
          remainingCredits: newCredits,
        });

        playAccessGrantedSound();
        checkBirthdayCelebration();
        const rec: CheckInRecord = {
          id: makeUniqueId('CHK'),
          memberId: member.id,
          memberName: member.name,
          documentId: member.documentId || 'Sin cédula',
          planType: 'tiquetera',
          timestamp: nowIso,
          status: 'permitido',
          reason: `Entrada registrada. Se descontó 1 entrada (${newCredits} restante${newCredits === 1 ? '' : 's'}).${alreadyCheckedInToday ? ' [2do ingreso hoy]' : ''}${debtNotice}`,
          remainingCredits: newCredits,
          rollback: {
            kind: 'tiquetera_entry',
            previousMember: { ...member },
          },
        };
        setCheckIns(prev => [rec, ...prev]);
        setMembers(prev =>
          prev.map(m =>
            m.id === member.id
              ? { ...m, remainingCredits: newCredits, status: calculated.status, lastCheckIn: nowIso }
              : m
          )
        );
        recordLocalChange();
        showToast(
          newCredits <= 2 ? 'warning' : 'success',
          'Entrada Registrada',
          `¡Bienvenido ${member.name}! Quedan ${newCredits} entradas.`
        );
        return {
          success: true,
          member: { ...member, remainingCredits: newCredits, status: calculated.status },
          record: rec,
          message: `¡Entrada autorizada! Saldo restante: ${newCredits} entrada(s).${debtNotice}`,
        };
      }

      // Case 3: Mensualidad
      if (daysRemaining < 0) {
        playAccessDeniedSound();
        const rec: CheckInRecord = {
          id: `CHK-${Date.now()}`,
          memberId: member.id,
          memberName: member.name,
          documentId: member.documentId,
          planType: 'mensualidad',
          timestamp: nowIso,
          status: 'denegado',
          reason: `Error: Mensualidad vencida hace ${Math.abs(daysRemaining)} días (Corte: ${member.endDate}). Puede renovar o pasar y pagar después.${debtNotice}`,
          remainingDays: daysRemaining,
        };
        showToast(
          'error',
          'Membresía Vencida',
          `${member.name} tiene la mensualidad vencida. Puedes renovarle o dejarlo pasar (paga después).`
        );
        return {
          success: false,
          member,
          record: rec,
          message: `Mensualidad vencida hace ${Math.abs(daysRemaining)} día(s).`,
        };
      }

      playAccessGrantedSound();
      checkBirthdayCelebration();
      const isCloseToExpiration = daysRemaining <= 3;
      const doubleEntryNotice = alreadyCheckedInToday ? ' ⚠️ (Ya había registrado entrada hoy)' : '';
      const rec: CheckInRecord = {
        id: makeUniqueId('CHK'),
        memberId: member.id,
        memberName: member.name,
        documentId: member.documentId || 'Sin cédula',
        planType: 'mensualidad',
        timestamp: nowIso,
        status: 'permitido',
        reason: isCloseToExpiration
          ? `Entrada autorizada - ¡Atención! Vence en ${daysRemaining} día(s).${doubleEntryNotice}${debtNotice}`
          : `Entrada autorizada - ${daysRemaining} días vigentes.${doubleEntryNotice}${debtNotice}`,
        remainingDays: daysRemaining,
        rollback: {
          kind: 'mensualidad_entry',
          previousMember: { ...member },
        },
      };

      setCheckIns(prev => [rec, ...prev]);
      setMembers(prev => prev.map(m => (m.id === member.id ? { ...m, lastCheckIn: nowIso } : m)));
      recordLocalChange();

      if (alreadyCheckedInToday) {
        showToast('info', 'Reingreso Registrado', `${member.name} ya había ingresado hoy anteriormente.`);
      } else if (isCloseToExpiration) {
        showToast(
          'warning',
          'Membresía por vencer',
          `¡Bienvenido ${member.name}! Tu plan vence en ${daysRemaining} días.`
        );
      } else {
        showToast('success', 'Entrada Registrada', `¡Bienvenido ${member.name}! Disfruta tu entrenamiento.`);
      }

      return {
        success: true,
        member,
        record: rec,
        message: isCloseToExpiration
          ? `¡Entrada autorizada! Alerta: El plan vence en ${daysRemaining} día(s).${debtNotice}`
          : `¡Entrada autorizada! Días vigentes: ${daysRemaining}.${debtNotice}`,
      };
    },
    [members, checkIns, setCheckIns, setMembers, recordLocalChange, showToast]
  );

  const allowPayLaterEntry = useCallback(
    ({
      memberId,
      name,
      documentId,
      phone,
      planType,
      debtAmount,
      note,
      grantDays = 1,
      grantCredits,
      isCustomClass = false,
    }: AllowPayLaterParams): CheckInResult => {
      const nowIso = new Date().toISOString();
      const todayStr = getTodayLocalStr();
      const cleanDoc = (documentId || '').trim();

      let targetMember = memberId
        ? members.find(m => m.id === memberId)
        : cleanDoc
        ? members.find(m => m.documentId && m.documentId.trim().toLowerCase() === cleanDoc.toLowerCase())
        : undefined;

      const effectivePlan: PlanType =
        planType ||
        (grantCredits && grantCredits > 0 ? 'tiquetera' : grantDays > 1 ? 'mensualidad' : 'diario');

      const grantedEndDate =
        effectivePlan === 'tiquetera'
          ? addDaysToDateStr(grantDays > 1 ? grantDays : gymProfile.defaultTiqueteraValidityDays || 60)
          : isCustomClass
          ? grantDays > 1
            ? addDaysToDateStr(grantDays - 1, todayStr)
            : todayStr
          : effectivePlan === 'mensualidad'
          ? addDaysToDateStr(Math.max(1, grantDays))
          : todayStr;

      const debtReasonText =
        note?.trim() ||
        (isCustomClass
          ? `Clase Personalizada (${grantDays} ${grantDays === 1 ? 'día' : 'días'}) pendiente de pago`
          : effectivePlan === 'tiquetera'
          ? `Tiquetera (${grantCredits || gymProfile.defaultTiqueteraCredits || 12} entradas) pendiente de pago`
          : effectivePlan === 'mensualidad'
          ? `Plan de ${grantDays} días pendiente de pago (Paga después)`
          : 'Entrada del día pendiente de pago (Paga después)');

      const previousMemberSnapshot: Member | undefined = targetMember ? { ...targetMember } : undefined;
      const createdNewMember = !targetMember;
      let creditsAddedNet = 0;
      let totalCreditsAdded = 0;

      if (targetMember) {
        const newDebt = (targetMember.pendingDebt || 0) + debtAmount;
        const shouldExtendEnd = getDaysRemaining(grantedEndDate) > getDaysRemaining(targetMember.endDate);
        const updatedEndDate = shouldExtendEnd ? grantedEndDate : targetMember.endDate;
        const updatedPlanType: PlanType =
          effectivePlan === 'tiquetera'
            ? 'tiquetera'
            : effectivePlan === 'mensualidad'
            ? 'mensualidad'
            : targetMember.planType;
        const creditsToGrant =
          effectivePlan === 'tiquetera'
            ? grantCredits || gymProfile.defaultTiqueteraCredits || 12
            : 0;
        const updatedTotalCredits =
          updatedPlanType === 'tiquetera'
            ? (targetMember.totalCredits || 0) + creditsToGrant
            : targetMember.totalCredits;
        const updatedRemainingCredits =
          updatedPlanType === 'tiquetera'
            ? creditsToGrant > 0
              ? Math.max(0, (targetMember.remainingCredits || 0) + creditsToGrant - 1)
              : Math.max(0, targetMember.remainingCredits || 0)
            : targetMember.remainingCredits;

        if (creditsToGrant > 0) {
          totalCreditsAdded = creditsToGrant;
          creditsAddedNet = (updatedRemainingCredits ?? 0) - (targetMember.remainingCredits ?? 0);
        }

        const updatedMember: Member = {
          ...targetMember,
          planType: updatedPlanType,
          endDate: updatedEndDate,
          totalCredits: updatedTotalCredits,
          remainingCredits: updatedRemainingCredits,
          status: 'activo',
          frozenAt: undefined,
          freezeReason: undefined,
          pendingDebt: newDebt,
          pendingDebtReason: debtReasonText,
          pendingDebtDate: todayStr,
          lastCheckIn: nowIso,
        };

        setMembers(prev => prev.map(m => (m.id === updatedMember.id ? updatedMember : m)));
        targetMember = updatedMember;
      } else {
        const newId = makeUniqueId('MEM');
        const creditsTotal =
          effectivePlan === 'tiquetera'
            ? grantCredits || gymProfile.defaultTiqueteraCredits || 12
            : undefined;
        const created: Member = {
          id: newId,
          name: name?.trim() || 'Visitante (Pago Pendiente)',
          documentId: cleanDoc,
          phone: phone?.trim() || '',
          email: '',
          gender: 'Otro',
          planType: effectivePlan,
          status: 'activo',
          startDate: todayStr,
          endDate: grantedEndDate,
          totalCredits: creditsTotal,
          remainingCredits: creditsTotal !== undefined ? Math.max(0, creditsTotal - 1) : undefined,
          createdAt: todayStr,
          pendingDebt: debtAmount,
          pendingDebtReason: debtReasonText,
          pendingDebtDate: todayStr,
          lastCheckIn: nowIso,
        };
        setMembers(prev => [created, ...prev]);
        targetMember = created;
      }

      playAccessGrantedSound();
      const rec: CheckInRecord = {
        id: makeUniqueId('CHK'),
        memberId: targetMember.id,
        memberName: targetMember.name,
        documentId: targetMember.documentId || 'Sin cédula',
        planType: targetMember.planType,
        timestamp: nowIso,
        status: 'permitido',
        reason: `🤝 INGRESO AUTORIZADO (PAGA DESPUÉS): Saldo pendiente $${(targetMember.pendingDebt || debtAmount).toLocaleString('es-CO')} - ${debtReasonText}`,
        remainingDays: getDaysRemaining(targetMember.endDate),
        remainingCredits: targetMember.remainingCredits,
        rollback: {
          kind: 'pay_later',
          createdNewMember,
          previousMember: previousMemberSnapshot,
          debtAdded: debtAmount,
          creditsAddedNet,
          totalCreditsAdded,
        },
      };

      setCheckIns(prev => [rec, ...prev]);
      recordLocalChange();
      showToast(
        'warning',
        '🤝 Ingreso Autorizado (Paga Después)',
        `Se dejó pasar a ${targetMember.name}. Saldo pendiente: $${(targetMember.pendingDebt || debtAmount).toLocaleString('es-CO')}.`
      );

      return {
        success: true,
        member: targetMember,
        record: rec,
        message: `Ingreso autorizado con pago pendiente ($${(targetMember.pendingDebt || debtAmount).toLocaleString('es-CO')}).`,
      };
    },
    [members, gymProfile, setMembers, setCheckIns, recordLocalChange, showToast]
  );

  const registerDailyPass = useCallback(
    (params: RegisterDailyPassParams): Member => {
      const today = getTodayLocalStr();
      const nowIso = new Date().toISOString();
      const safeDays = Math.max(1, params.days || 1);
      const isCustomClass = Boolean(params.isCustomClass);
      const targetEndDate = safeDays > 1 ? addDaysToDateStr(safeDays - 1, today) : today;
      const cleanDoc = (params.documentId || '').trim();
      const existing = params.memberId
        ? members.find(m => m.id === params.memberId)
        : cleanDoc.length > 0
        ? members.find(m => m.documentId && m.documentId.trim().toLowerCase() === cleanDoc.toLowerCase())
        : undefined;

      const checkinId = makeUniqueId('CHK');
      const trxId = params.amount > 0 ? makeUniqueId('TRX') : undefined;
      const serviceLabel = isCustomClass
        ? `Clase Personalizada (${safeDays} ${safeDays === 1 ? 'día' : 'días'})`
        : safeDays > 1
        ? `Pase por Días (${safeDays} días)`
        : 'Pase por Día';
      const trxCategory: Transaction['category'] = isCustomClass ? 'Clase Personalizada' : 'Pase Diario';
      const receiptPrefix = isCustomClass ? 'CLS' : 'DIA';
      const rollbackKind = isCustomClass ? 'custom_class' : 'daily_pass';

      let targetMember: Member;
      const previousMemberSnapshot = existing ? { ...existing } : undefined;
      const createdNewMember = !existing;

      if (existing) {
        const shouldUpdateEnd = getDaysRemaining(targetEndDate) > getDaysRemaining(existing.endDate);
        targetMember = {
          ...existing,
          startDate: shouldUpdateEnd ? today : existing.startDate,
          endDate: shouldUpdateEnd ? targetEndDate : existing.endDate,
          status: 'activo',
          lastCheckIn: nowIso,
        };
        setMembers(prev => prev.map(m => (m.id === existing.id ? targetMember : m)));

        if (trxId && params.amount > 0) {
          const trx: Transaction = {
            id: trxId,
            date: nowIso,
            type: 'ingreso',
            category: trxCategory,
            amount: params.amount,
            paymentMethod: params.paymentMethod,
            description: `${serviceLabel} - ${targetMember.name}`,
            memberId: targetMember.id,
            memberName: targetMember.name,
            memberDocumentId: targetMember.documentId || undefined,
            planType: targetMember.planType,
            planStartDate: today,
            planEndDate: targetEndDate,
            planDays: safeDays,
            registeredBy: gymProfile.name || 'Administración',
            receiptNumber: makeReceiptNumber(receiptPrefix),
            rollback: {
              kind: rollbackKind,
              linkedCheckInId: checkinId,
              createdNewMember: false,
              previousMember: previousMemberSnapshot,
            },
          };
          setTransactions(prev => [trx, ...prev]);
          playCashSound();
        }
        showToast(
          'success',
          `${serviceLabel} Registrado`,
          `${targetMember.name} confirmado${params.amount > 0 ? ` ($${params.amount.toLocaleString('es-CO')} sumado a caja)` : ''}.`
        );
      } else {
        const newId = makeUniqueId('MEM');
        targetMember = {
          id: newId,
          name: (params.name || 'Visitante').trim(),
          documentId: cleanDoc,
          phone: (params.phone || '').trim(),
          email: '',
          gender: 'Otro',
          planType: safeDays > 1 ? 'mensualidad' : 'diario',
          status: 'activo',
          startDate: today,
          endDate: targetEndDate,
          notes: isCustomClass
            ? `Registro de Clase Personalizada (${safeDays} ${safeDays === 1 ? 'día' : 'días'}).`
            : 'Registro rápido de Pase por Día.',
          createdAt: today,
          lastCheckIn: nowIso,
        };
        setMembers(prev => [targetMember, ...prev]);

        if (trxId && params.amount > 0) {
          const trx: Transaction = {
            id: trxId,
            date: nowIso,
            type: 'ingreso',
            category: trxCategory,
            amount: params.amount,
            paymentMethod: params.paymentMethod,
            description: `${serviceLabel} - ${targetMember.name}`,
            memberId: targetMember.id,
            memberName: targetMember.name,
            memberDocumentId: targetMember.documentId || undefined,
            planType: targetMember.planType,
            planStartDate: today,
            planEndDate: targetEndDate,
            planDays: safeDays,
            registeredBy: gymProfile.name || 'Administración',
            receiptNumber: makeReceiptNumber(receiptPrefix),
            rollback: {
              kind: rollbackKind,
              linkedCheckInId: checkinId,
              createdNewMember: true,
              createdMemberId: targetMember.id,
            },
          };
          setTransactions(prev => [trx, ...prev]);
          playCashSound();
        }
        showToast(
          'success',
          `${serviceLabel} Registrado`,
          `¡Bienvenido ${targetMember.name}! Entrada confirmada automáticamente.`
        );
      }

      const checkinRec: CheckInRecord = {
        id: checkinId,
        memberId: targetMember.id,
        memberName: targetMember.name,
        documentId: targetMember.documentId || 'Sin cédula',
        planType: targetMember.planType,
        timestamp: nowIso,
        status: 'permitido',
        reason: `${serviceLabel} cobrado (${params.paymentMethod}) y entrada confirmada.`,
        remainingDays: getDaysRemaining(targetMember.endDate),
        rollback: {
          kind: rollbackKind,
          createdNewMember,
          previousMember: previousMemberSnapshot,
          transactionId: trxId,
        },
      };
      setCheckIns(prev => [checkinRec, ...prev]);
      playAccessGrantedSound();
      recordLocalChange();

      return targetMember;
    },
    [members, setMembers, setTransactions, setCheckIns, recordLocalChange, showToast]
  );

  const deleteCheckIn = useCallback(
    (id: string) => {
      const target = checkIns.find(c => c.id === id);
      if (!target) return;

      let rollbackSummary = 'Se eliminó la entrada del historial.';
      const rb = target.rollback;

      if (rb?.kind === 'pay_later') {
        if (rb.createdNewMember) {
          setMembers(prev => prev.filter(m => m.id !== target.memberId));
          rollbackSummary = `Se anuló la entrada Paga Después y se eliminó el registro temporal de ${target.memberName}.`;
        } else {
          setMembers(prev =>
            prev.map(m => {
              if (m.id !== target.memberId) return m;
              const debtToSubtract = rb.debtAdded || 0;
              const remainingDebt = Math.max(0, (m.pendingDebt || 0) - debtToSubtract);
              const nextRemainingCredits =
                rb.creditsAddedNet !== undefined && rb.creditsAddedNet !== 0
                  ? Math.max(0, (m.remainingCredits ?? 0) - rb.creditsAddedNet)
                  : rb.previousMember?.remainingCredits ?? m.remainingCredits;
              const nextTotalCredits =
                rb.totalCreditsAdded !== undefined && rb.totalCreditsAdded > 0
                  ? Math.max(0, (m.totalCredits ?? 0) - rb.totalCreditsAdded)
                  : rb.previousMember?.totalCredits ?? m.totalCredits;
              const restoredEndDate = rb.previousMember ? rb.previousMember.endDate : m.endDate;
              const restoredPlan = rb.previousMember ? rb.previousMember.planType : m.planType;
              const restoredLastCheckIn =
                m.lastCheckIn === target.timestamp ? rb.previousMember?.lastCheckIn : m.lastCheckIn;
              const updated: Member = {
                ...m,
                planType: restoredPlan,
                endDate: restoredEndDate,
                totalCredits: nextTotalCredits,
                remainingCredits: nextRemainingCredits,
                pendingDebt: remainingDebt > 0 ? remainingDebt : undefined,
                pendingDebtReason:
                  remainingDebt > 0 ? rb.previousMember?.pendingDebtReason || m.pendingDebtReason : undefined,
                pendingDebtDate:
                  remainingDebt > 0 ? rb.previousMember?.pendingDebtDate || m.pendingDebtDate : undefined,
                lastCheckIn: restoredLastCheckIn,
              };
              const calc = calculateMemberStatus(updated);
              return { ...updated, status: calc.status };
            })
          );
          rollbackSummary = `Se anuló el ingreso Paga Después de ${target.memberName} y se revirtió su saldo pendiente y plan anterior.`;
        }
      } else if (
        rb?.kind === 'daily_pass' ||
        rb?.kind === 'custom_class' ||
        rb?.kind === 'new_member'
      ) {
        if (rb.createdNewMember) {
          setMembers(prev => prev.filter(m => m.id !== target.memberId));
        } else if (rb.previousMember) {
          const snap = rb.previousMember;
          setMembers(prev => prev.map(m => (m.id === snap.id ? snap : m)));
        }
        if (rb.transactionId) {
          setTransactions(prev => prev.filter(t => t.id !== rb.transactionId));
        }
        rollbackSummary = rb.createdNewMember
          ? `Se anuló el registro, se borró al cliente recién creado (${target.memberName})${rb.transactionId ? ' y se revirtió el cobro en caja' : ''}.`
          : `Se anuló el registro de ${target.memberName}${rb.transactionId ? ' y se descontó el cobro de caja' : ''}.`;
      } else if (rb?.kind === 'tiquetera_entry') {
        setMembers(prev =>
          prev.map(m => {
            if (m.id !== target.memberId) return m;
            const restored = (m.remainingCredits ?? 0) + 1;
            const updated: Member = {
              ...m,
              remainingCredits: restored,
              lastCheckIn: m.lastCheckIn === target.timestamp ? rb.previousMember?.lastCheckIn : m.lastCheckIn,
            };
            const calc = calculateMemberStatus(updated);
            return { ...updated, status: calc.status };
          })
        );
        rollbackSummary = `Se anuló la entrada y se devolvió +1 entrada a la tiquetera de ${target.memberName}.`;
      } else if (rb?.kind === 'mensualidad_entry') {
        setMembers(prev =>
          prev.map(m =>
            m.id === target.memberId && m.lastCheckIn === target.timestamp
              ? { ...m, lastCheckIn: rb.previousMember?.lastCheckIn }
              : m
          )
        );
        rollbackSummary = `Se anuló la asistencia de ${target.memberName} del historial.`;
      } else if (target.status === 'permitido') {
        // Legacy fallback for entries recorded prior to rollback metadata
        const isLegacyPayLater = Boolean(target.reason && target.reason.toUpperCase().includes('PAGA DESPUÉS'));
        if (isLegacyPayLater) {
          const matchAmount = target.reason?.match(/\$([\d.,]+)/);
          const parsedDebt = matchAmount ? Number(matchAmount[1].replace(/[^\d]/g, '')) : 0;
          setMembers(prev =>
            prev.map(m => {
              if (m.id !== target.memberId) return m;
              const nextDebt = parsedDebt > 0 ? Math.max(0, (m.pendingDebt || 0) - parsedDebt) : 0;
              return {
                ...m,
                pendingDebt: nextDebt > 0 ? nextDebt : undefined,
                pendingDebtReason: nextDebt > 0 ? m.pendingDebtReason : undefined,
                pendingDebtDate: nextDebt > 0 ? m.pendingDebtDate : undefined,
              };
            })
          );
          rollbackSummary = `Se anuló el registro Paga Después de ${target.memberName} y se ajustó su saldo pendiente.`;
        } else if (target.planType === 'tiquetera') {
          setMembers(prev =>
            prev.map(m => {
              if (m.id !== target.memberId) return m;
              const restored = (m.remainingCredits ?? 0) + 1;
              const calc = calculateMemberStatus({ ...m, remainingCredits: restored });
              return { ...m, remainingCredits: restored, status: calc.status };
            })
          );
          rollbackSummary = `Se anuló la entrada y se devolvió +1 entrada a la tiquetera de ${target.memberName}.`;
        }
      }

      setCheckIns(prev => prev.filter(c => c.id !== id));
      recordLocalChange();
      showToast('success', 'Registro Anulado y Revertido', rollbackSummary);
    },
    [checkIns, setMembers, setTransactions, setCheckIns, recordLocalChange, showToast]
  );

  return {
    processCheckIn,
    allowPayLaterEntry,
    registerDailyPass,
    deleteCheckIn,
  };
}
