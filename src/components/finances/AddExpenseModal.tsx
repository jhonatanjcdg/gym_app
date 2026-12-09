import React, { useState } from 'react';
import { PaymentMethod, Transaction } from '../../types';
import { Modal } from '../common/Modal';
import { NumberInput } from '../common/NumberInput';

interface AddExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveExpense: (data: Omit<Transaction, 'id' | 'receiptNumber'>) => void;
}

export const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  isOpen,
  onClose,
  onSaveExpense,
}) => {
  const [amount, setAmount] = useState<number>(50000);
  const [category, setCategory] = useState<Transaction['category']>('Mantenimiento');
  const [method, setMethod] = useState<PaymentMethod>('Transferencia / Nequi / Daviplata');
  const [description, setDescription] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;

    onSaveExpense({
      date: new Date().toISOString(),
      type: 'gasto',
      category,
      amount,
      paymentMethod: method,
      description: description.trim(),
    });

    setDescription('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Registrar Gasto Operativo"
      subtitle="Mantenimiento de máquinas, servicios públicos, nómina o inventario"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">
            Concepto / Descripción *
          </label>
          <input
            type="text"
            required
            placeholder="Ej. Lubricación y calibración técnica caminadoras"
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Monto (COP) *</label>
            <NumberInput
              min={0}
              fallbackOnBlur={0}
              value={amount}
              onValueChange={setAmount}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Categoría</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value as Transaction['category'])}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            >
              <option value="Mantenimiento">Mantenimiento</option>
              <option value="Servicios">Servicios Públicos</option>
              <option value="Nómina">Nómina Entrenadores</option>
              <option value="Equipos">Compra de Equipos</option>
              <option value="Otros">Otros Gastos</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Medio de Pago</label>
          <select
            value={method}
            onChange={e => setMethod(e.target.value as PaymentMethod)}
            className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
          >
            <option value="Transferencia / Nequi / Daviplata">Transferencia / Nequi / Daviplata</option>
            <option value="Efectivo">Efectivo de Caja</option>
            <option value="Tarjeta">Tarjeta Débito/Crédito</option>
          </select>
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white font-bold text-xs"
          >
            Guardar Gasto
          </button>
        </div>
      </form>
    </Modal>
  );
};
