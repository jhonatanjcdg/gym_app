import React, { useState, useRef, useEffect, useMemo } from 'react';
import { FileText, HandCoins, UserCheck } from 'lucide-react';
import { useGym, CheckInResult } from '../../context/GymContext';
import { Member, CheckInRecord } from '../../types';
import {
  CustomDateSelection,
  DateFilterPreset,
  getTodayLocalStr,
  matchesDateFilter,
  matchesSearch,
  toLocalDateKey,
} from '../../utils/formatters';
import { playScannerBeep } from '../../utils/audio';
import { exportCheckInsPdf } from '../../utils/pdfExport';
import { RenewModal } from '../members/RenewModal';
import { SettleDebtModal } from '../members/SettleDebtModal';
import { PendingDebtsBanner } from './PendingDebtsBanner';
import { MemberSearchPanel } from './MemberSearchPanel';
import { AccessConfirmationCard } from './AccessConfirmationCard';
import { CheckInHistoryTable } from './CheckInHistoryTable';
import { PayLaterModal } from './PayLaterModal';
import { AnnulCheckInModal, DoubleEntryConfirmModal } from './CheckInConfirmModals';

export const CheckInTerminal: React.FC = () => {
  const {
    processCheckIn,
    resumeMembership,
    deleteCheckIn,
    showToast,
    checkIns,
    members,
  } = useGym();

  const [docInput, setDocInput] = useState('');
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(members[0]?.id || null);
  const [lastResult, setLastResult] = useState<CheckInResult | null>(null);
  const [confirmedThisSelection, setConfirmedThisSelection] = useState<boolean>(false);
  const [searchErrorMsg, setSearchErrorMsg] = useState<string | null>(null);
  const [renewTargetMember, setRenewTargetMember] = useState<Member | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // History day/date filter
  const [historyDateFilter, setHistoryDateFilter] = useState<DateFilterPreset>('today');
  const [historyDateSelection, setHistoryDateSelection] = useState<CustomDateSelection>(() => ({
    singleDate: getTodayLocalStr(),
    selectedDates: [],
  }));

  // Modals state
  const [isPayLaterOpen, setIsPayLaterOpen] = useState(false);
  const [payLaterTarget, setPayLaterTarget] = useState<Member | undefined>(undefined);
  const [debtMemberToSettle, setDebtMemberToSettle] = useState<Member | null>(null);
  const [checkInToAnnul, setCheckInToAnnul] = useState<CheckInRecord | null>(null);
  const [doubleEntryCandidate, setDoubleEntryCandidate] = useState<Member | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (selectedCandidateId && !members.some(m => m.id === selectedCandidateId)) {
      setSelectedCandidateId(members[0]?.id || null);
      setLastResult(null);
      setConfirmedThisSelection(false);
    }
  }, [members, selectedCandidateId]);

  const handleSelectMemberForPreview = (member: Member) => {
    setSelectedCandidateId(member.id);
    setLastResult(null);
    setSearchErrorMsg(null);
    setConfirmedThisSelection(false);
    setDocInput('');
  };

  // Accent-insensitive search by name or cédula (NEVER saves failed searches to DB)
  const handleSearchOrSelect = () => {
    const rawTarget = docInput.trim();
    if (!rawTarget) {
      setSearchErrorMsg('Escribe el nombre o número de cédula de un cliente para buscarlo.');
      return;
    }

    if (members.length === 0) {
      setSearchErrorMsg(
        'No hay clientes registrados aún. Inscribe primero un cliente en "Clientes y Planes" o usa "+ Nuevo Cliente que Paga Después".'
      );
      showToast('warning', 'Sin Clientes Registrados', 'Aún no hay clientes inscritos en el sistema.');
      return;
    }

    const exactMatch = members.find(
      m =>
        (m.documentId && m.documentId.trim().toLowerCase() === rawTarget.toLowerCase()) ||
        m.id.toLowerCase() === rawTarget.toLowerCase()
    );
    if (exactMatch) {
      handleSelectMemberForPreview(exactMatch);
      return;
    }

    const smartMatch = members.find(
      m => matchesSearch(m.name, rawTarget) || matchesSearch(m.documentId, rawTarget)
    );
    if (smartMatch) {
      handleSelectMemberForPreview(smartMatch);
      return;
    }

    setSearchErrorMsg(
      `No se encontró ningún cliente registrado con "${rawTarget}". Verifica el nombre o inscríbelo primero.`
    );
    showToast('warning', 'Cliente No Encontrado', `No existe ningún cliente registrado con "${rawTarget}".`);
  };

  const executeCheckInConfirmed = (memberToConfirm: Member) => {
    playScannerBeep();
    const result = processCheckIn(memberToConfirm.id);
    setSelectedCandidateId(memberToConfirm.id);
    setLastResult(result);
    setSearchErrorMsg(null);
    if (result.success) {
      setConfirmedThisSelection(true);
    }
    inputRef.current?.focus();
  };

  const handleConfirmAttendance = (memberToConfirm: Member) => {
    const todayKey = getTodayLocalStr();
    const alreadyToday = checkIns.some(
      c =>
        c.memberId === memberToConfirm.id &&
        c.status === 'permitido' &&
        toLocalDateKey(c.timestamp) === todayKey
    );

    if (alreadyToday) {
      setDoubleEntryCandidate(memberToConfirm);
      return;
    }

    executeCheckInConfirmed(memberToConfirm);
  };

  const openPayLaterModal = (target?: Member) => {
    setPayLaterTarget(target);
    setIsPayLaterOpen(true);
  };

  const activeCardMember = selectedCandidateId
    ? members.find(m => m.id === selectedCandidateId)
    : undefined;

  const todayKey = getTodayLocalStr();
  const alreadyEnteredToday = activeCardMember
    ? checkIns.some(
        c =>
          c.memberId === activeCardMember.id &&
          c.status === 'permitido' &&
          toLocalDateKey(c.timestamp) === todayKey
      )
    : false;

  const membersWithDebt = members.filter(m => (m.pendingDebt || 0) > 0);
  const activeCheckInDates = useMemo(() => {
    const set = new Set<string>();
    checkIns.forEach(c => {
      if (c.memberId !== 'UNKNOWN' && c.memberId !== 'INVALID' && c.status === 'permitido') {
        const k = toLocalDateKey(c.timestamp);
        if (k) set.add(k);
      }
    });
    return set;
  }, [checkIns]);

  const validCheckIns = checkIns.filter(
    c =>
      c.memberId !== 'UNKNOWN' &&
      c.memberId !== 'INVALID' &&
      c.status === 'permitido' &&
      matchesDateFilter(c.timestamp, historyDateFilter, historyDateSelection)
  );

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-dark-900 via-dark-850 to-dark-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-neon-green">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                Asistencia y Entradas
              </h2>
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Busca al cliente por nombre (sin importar tildes) o cédula para confirmar su entrada o anotar pago pendiente.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openPayLaterModal(activeCardMember)}
            className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-amber-300 font-bold text-xs transition-all flex items-center gap-1.5"
            title="Dejar pasar a un cliente que entrenará hoy y pagará después"
          >
            <HandCoins className="w-4 h-4 text-amber-400" />
            <span>🤝 Dejar Pasar (Paga Después)</span>
          </button>

          <button
            type="button"
            onClick={() => exportCheckInsPdf(validCheckIns)}
            className="px-3.5 py-2 rounded-xl bg-dark-950 border border-slate-700 hover:border-slate-600 text-slate-300 font-bold text-xs transition-all flex items-center gap-1.5"
            title="Descargar reporte de asistencias en PDF"
          >
            <FileText className="w-4 h-4 text-cyan-400" />
            <span className="hidden sm:inline">Exportar PDF</span>
          </button>
        </div>
      </div>

      {/* Pending Payments Banner */}
      <PendingDebtsBanner
        membersWithDebt={membersWithDebt}
        onSettleDebt={setDebtMemberToSettle}
      />

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <MemberSearchPanel
          inputRef={inputRef}
          docInput={docInput}
          onDocInputChange={val => {
            setDocInput(val);
            if (searchErrorMsg) setSearchErrorMsg(null);
          }}
          searchErrorMsg={searchErrorMsg}
          onClearSearch={() => {
            setDocInput('');
            setSearchErrorMsg(null);
          }}
          onSearchOrSelect={handleSearchOrSelect}
          members={members}
          activeMemberId={activeCardMember?.id}
          onSelectMember={handleSelectMemberForPreview}
          onOpenPayLater={() => openPayLaterModal(undefined)}
        />

        <div className="lg:col-span-7 flex flex-col space-y-6">
          <AccessConfirmationCard
            member={activeCardMember}
            lastResult={lastResult}
            confirmedThisSelection={confirmedThisSelection}
            alreadyEnteredToday={alreadyEnteredToday}
            onConfirmAttendance={handleConfirmAttendance}
            onOpenPayLater={openPayLaterModal}
            onResumeMembership={resumeMembership}
            onRenewMember={setRenewTargetMember}
            onSettleDebt={setDebtMemberToSettle}
          />

          <CheckInHistoryTable
            checkIns={validCheckIns}
            dateFilter={historyDateFilter}
            onDateFilterChange={setHistoryDateFilter}
            dateSelection={historyDateSelection}
            onDateSelectionChange={setHistoryDateSelection}
            activeDates={activeCheckInDates}
            onRequestAnnul={setCheckInToAnnul}
          />
        </div>
      </div>

      {/* Modals */}
      <PayLaterModal
        isOpen={isPayLaterOpen}
        onClose={() => setIsPayLaterOpen(false)}
        initialMember={payLaterTarget}
        onConfirmed={res => {
          if (res.member) setSelectedCandidateId(res.member.id);
          setLastResult(res);
          setSearchErrorMsg(null);
          setConfirmedThisSelection(true);
        }}
      />

      <SettleDebtModal
        isOpen={!!debtMemberToSettle}
        onClose={() => setDebtMemberToSettle(null)}
        member={debtMemberToSettle}
      />

      <DoubleEntryConfirmModal
        candidate={doubleEntryCandidate}
        onClose={() => setDoubleEntryCandidate(null)}
        onConfirm={candidate => {
          setDoubleEntryCandidate(null);
          executeCheckInConfirmed(candidate);
        }}
      />

      <AnnulCheckInModal
        record={checkInToAnnul}
        onClose={() => setCheckInToAnnul(null)}
        onConfirmAnnul={annulled => {
          deleteCheckIn(annulled.id);
          if (lastResult?.record.id === annulled.id || lastResult?.member?.id === annulled.memberId) {
            setLastResult(null);
            setConfirmedThisSelection(false);
          }
          setCheckInToAnnul(null);
        }}
      />

      <RenewModal
        isOpen={!!renewTargetMember}
        onClose={() => setRenewTargetMember(null)}
        member={renewTargetMember}
      />
    </div>
  );
};
