import React from 'react';
import {
  FileText,
  Users,
  DollarSign,
  ScanLine,
  Wrench,
  Download,
  Sparkles,
} from 'lucide-react';
import { Modal } from '../common/Modal';
import { useGym } from '../../context/GymContext';
import {
  exportMembersPdf,
  exportFinancesPdf,
  exportCheckInsPdf,
  exportEquipmentPdf,
  exportCompleteGymReportPdf,
} from '../../utils/pdfExport';

interface ExportPdfModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportPdfModal: React.FC<ExportPdfModalProps> = ({ isOpen, onClose }) => {
  const { members, transactions, checkIns, equipment } = useGym();

  const handleExport = (type: 'members' | 'finances' | 'checkins' | 'equipment' | 'all') => {
    switch (type) {
      case 'members':
        exportMembersPdf(members);
        break;
      case 'finances':
        exportFinancesPdf(transactions);
        break;
      case 'checkins':
        exportCheckInsPdf(checkIns);
        break;
      case 'equipment':
        exportEquipmentPdf(equipment);
        break;
      case 'all':
        exportCompleteGymReportPdf({ members, transactions, checkIns, equipment });
        break;
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Centro de Exportación de Reportes PDF"
      subtitle="Genera documentos profesionales, organizados e imprimibles al instante"
      maxWidth="2xl"
    >
      <div className="space-y-4">
        {/* Full Executive Report Banner */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-teal-500/10 to-transparent border border-emerald-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">Informe Ejecutivo Integral</h4>
              <p className="text-xs text-slate-400">
                Consolidado con KPIs de socios, balance de caja y estado operativo general.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleExport('all')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 text-dark-950 font-bold text-xs shadow-neon-green hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Descargar Todo</span>
          </button>
        </div>

        {/* Individual Report Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Members */}
          <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-white">Socios & Membresías</h5>
                <span className="text-[11px] text-slate-400">{members.length} registros</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Listado completo con nombres, cédulas, tipos de plan, vigencia y estados.
            </p>
            <button
              onClick={() => handleExport('members')}
              className="w-full py-2 px-3 rounded-lg bg-dark-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-blue-400" />
              <span>Exportar PDF Socios</span>
            </button>
          </div>

          {/* Finances */}
          <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-white">Finanzas & Caja</h5>
                <span className="text-[11px] text-slate-400">{transactions.length} movimientos</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Detalle de ingresos por membresías/tienda, gastos operativos y balance.
            </p>
            <button
              onClick={() => handleExport('finances')}
              className="w-full py-2 px-3 rounded-lg bg-dark-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span>Exportar PDF Caja</span>
            </button>
          </div>

          {/* Check-ins */}
          <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
                <ScanLine className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-white">Accesos & Asistencias</h5>
                <span className="text-[11px] text-slate-400">{checkIns.length} entradas</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Registro histórico cronológico de asistencias confirmadas en recepción.
            </p>
            <button
              onClick={() => handleExport('checkins')}
              className="w-full py-2 px-3 rounded-lg bg-dark-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-cyan-400" />
              <span>Exportar PDF Accesos</span>
            </button>
          </div>

          {/* Equipment */}
          <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
                <Wrench className="w-4 h-4" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-white">Máquinas & Equipos</h5>
                <span className="text-[11px] text-slate-400">{equipment.length} equipos</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Inventario de máquinas, estado operativo y calendario de mantenimiento técnico.
            </p>
            <button
              onClick={() => handleExport('equipment')}
              className="w-full py-2 px-3 rounded-lg bg-dark-950 hover:bg-slate-800 border border-slate-800 text-slate-200 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>Exportar PDF Equipos</span>
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
};
