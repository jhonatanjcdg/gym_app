import React, { useCallback } from 'react';
import { fireConfetti } from '../../utils/confetti';
import {
  Member,
  CheckInRecord,
  Product,
  CartItem,
  Transaction,
  PaymentMethod,
} from '../../types';
import { ShowToastFn } from './types';
import { getTodayLocalStr } from '../../utils/formatters';
import { makeReceiptNumber, makeUniqueId } from '../../utils/idUtils';
import { playCashSound } from '../../utils/audio';

interface UseFinanceAndStoreActionsDeps {
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
  setCheckIns: React.Dispatch<React.SetStateAction<CheckInRecord[]>>;
  showToast: ShowToastFn;
  recordLocalChange: () => void;
}

export function useFinanceAndStoreActions({
  transactions,
  setTransactions,
  setProducts,
  setMembers,
  setCheckIns,
  showToast,
  recordLocalChange,
}: UseFinanceAndStoreActionsDeps) {
  const sellProducts = useCallback(
    (items: CartItem[], paymentMethod: PaymentMethod, customerName?: string) => {
      if (!items.length) return;

      setProducts(prev =>
        prev.map(p => {
          const cartItem = items.find(ci => ci.product.id === p.id);
          return cartItem ? { ...p, stock: Math.max(0, p.stock - cartItem.quantity) } : p;
        })
      );

      const totalAmount = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const summary = items.map(i => `${i.quantity}x ${i.product.name}`).join(', ');

      const trx: Transaction = {
        id: makeUniqueId('TRX'),
        date: new Date().toISOString(),
        type: 'ingreso',
        category: 'Tienda',
        amount: totalAmount,
        paymentMethod,
        description: `Venta tienda: ${summary}${customerName ? ` (${customerName})` : ''}`,
        memberName: customerName?.trim() || 'Cliente de Tienda',
        itemsSummary: summary,
        receiptNumber: makeReceiptNumber('POS'),
        rollback: {
          kind: 'pos_sale',
          soldItems: items.map(i => ({ productId: i.product.id, quantity: i.quantity })),
        },
      };

      setTransactions(prev => [trx, ...prev]);
      recordLocalChange();
      playCashSound();
      fireConfetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
      showToast('success', 'Venta Registrada', `Total cobrado: $${totalAmount.toLocaleString('es-CO')}`);
    },
    [setProducts, setTransactions, recordLocalChange, showToast]
  );

  const addProduct = useCallback(
    (data: Omit<Product, 'id'>) => {
      const newProd: Product = { ...data, id: makeUniqueId('PRD') };
      setProducts(prev => [newProd, ...prev]);
      recordLocalChange();
      showToast('success', 'Producto Creado', `${data.name} agregado al inventario de la tienda.`);
    },
    [setProducts, recordLocalChange, showToast]
  );

  const updateProduct = useCallback(
    (id: string, data: Partial<Product>) => {
      setProducts(prev => prev.map(p => (p.id === id ? { ...p, ...data } : p)));
      recordLocalChange();
      showToast('success', 'Inventario Actualizado', 'Los datos del producto se actualizaron correctamente.');
    },
    [setProducts, recordLocalChange, showToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setProducts(prev => prev.filter(p => p.id !== id));
      recordLocalChange();
      showToast('info', 'Producto Eliminado', 'El producto fue retirado del catálogo de la tienda.');
    },
    [setProducts, recordLocalChange, showToast]
  );

  const addTransaction = useCallback(
    (data: Omit<Transaction, 'id' | 'receiptNumber'>) => {
      if (!data.amount || data.amount <= 0) {
        showToast('error', 'Monto Inválido', 'El monto de la transacción debe ser mayor a $0.');
        return;
      }
      const trx: Transaction = {
        ...data,
        id: makeUniqueId('TRX'),
        receiptNumber: makeReceiptNumber(data.type === 'ingreso' ? 'REC' : 'GAS'),
      };
      setTransactions(prev => [trx, ...prev]);
      recordLocalChange();
      showToast(
        data.type === 'ingreso' ? 'success' : 'info',
        data.type === 'ingreso' ? 'Ingreso Registrado' : 'Gasto Registrado',
        `Monto: $${data.amount.toLocaleString('es-CO')} (${data.category})`
      );
    },
    [setTransactions, recordLocalChange, showToast]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      const target = transactions.find(t => t.id === id);
      if (!target) return;

      let extraMsg = 'El movimiento se eliminó de la caja.';

      if (target.rollback?.kind === 'pos_sale' && target.rollback.soldItems?.length) {
        const soldMap = new Map(target.rollback.soldItems.map(s => [s.productId, s.quantity]));
        setProducts(prev =>
          prev.map(p => {
            const qty = soldMap.get(p.id);
            return qty ? { ...p, stock: p.stock + qty } : p;
          })
        );
        extraMsg = 'Se anuló la venta y se devolvieron los productos al inventario.';
      } else if (target.rollback?.kind === 'debt_settlement' && target.rollback.debtRestored) {
        const { memberId, amount, previousReason, previousDate } = target.rollback.debtRestored;
        setMembers(prev =>
          prev.map(m =>
            m.id === memberId
              ? {
                  ...m,
                  pendingDebt: (m.pendingDebt || 0) + amount,
                  pendingDebtReason: m.pendingDebtReason || previousReason || 'Saldo pendiente restaurado',
                  pendingDebtDate: m.pendingDebtDate || previousDate || getTodayLocalStr(),
                }
              : m
          )
        );
        extraMsg = `Se anuló el cobro y se restauró el saldo pendiente ($${amount.toLocaleString('es-CO')}).`;
      } else if (
        target.rollback?.kind === 'daily_pass' ||
        target.rollback?.kind === 'custom_class' ||
        target.rollback?.kind === 'new_member'
      ) {
        if (target.rollback.linkedCheckInId) {
          setCheckIns(prev => prev.filter(c => c.id !== target.rollback?.linkedCheckInId));
        }
        if (target.rollback.createdNewMember && target.rollback.createdMemberId) {
          const delId = target.rollback.createdMemberId;
          setMembers(prev => prev.filter(m => m.id !== delId));
          extraMsg = 'Se anuló el movimiento en caja, su entrada y se borró el cliente recién registrado.';
        } else if (target.rollback.previousMember) {
          const snap = target.rollback.previousMember;
          setMembers(prev => prev.map(m => (m.id === snap.id ? snap : m)));
          extraMsg = 'Se anuló el movimiento de caja y del historial de asistencias.';
        } else {
          extraMsg = 'Se anuló el movimiento de caja y del historial de asistencias.';
        }
      } else if (target.rollback?.kind === 'renewal' && target.rollback.previousMember) {
        const snap = target.rollback.previousMember;
        setMembers(prev => prev.map(m => (m.id === snap.id ? snap : m)));
        extraMsg = 'Se anuló la renovación en caja y se restauró la vigencia anterior del cliente.';
      }

      setTransactions(prev => prev.filter(t => t.id !== id));
      recordLocalChange();
      showToast('info', 'Movimiento Anulado', extraMsg);
    },
    [transactions, setProducts, setMembers, setCheckIns, setTransactions, recordLocalChange, showToast]
  );

  return {
    sellProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    addTransaction,
    deleteTransaction,
  };
}
