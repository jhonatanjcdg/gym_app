import React from 'react';
import {
  CreditCard,
  DollarSign,
  Minus,
  Package,
  Plus,
  Printer,
  ShoppingBag,
  Trash2,
  Wallet,
  Zap,
} from 'lucide-react';
import { CartItem, Member, PaymentMethod } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { NumberInput } from '../common/NumberInput';

interface PosCartPanelProps {
  cart: CartItem[];
  members: Member[];
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  paymentMethod: PaymentMethod;
  onPaymentMethodChange: (method: PaymentMethod) => void;
  cashGiven: number;
  onCashGivenChange: (val: number) => void;
  shouldPrintTicket: boolean;
  onTogglePrintTicket: (val: boolean) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  onCheckout: (e: React.FormEvent) => void;
}

export const PosCartPanel: React.FC<PosCartPanelProps> = ({
  cart,
  members,
  customerName,
  onCustomerNameChange,
  paymentMethod,
  onPaymentMethodChange,
  cashGiven,
  onCashGivenChange,
  shouldPrintTicket,
  onTogglePrintTicket,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onCheckout,
}) => {
  const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const changeDue = Math.max(0, cashGiven - totalAmount);

  return (
    <div className="lg:col-span-5">
      <div className="bg-dark-900 border border-slate-800 rounded-2xl p-5 shadow-2xl flex flex-col justify-between sticky top-20">
        <div>
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">Cuenta de Venta</h3>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="text-[11px] text-slate-400 hover:text-rose-400 flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Vaciar</span>
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
            {cart.length > 0 ? (
              cart.map(item => (
                <div
                  key={item.product.id}
                  className="p-2.5 rounded-xl bg-dark-950 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-white block truncate">{item.product.name}</span>
                    <span className="text-[11px] font-mono text-cyan-400">
                      {formatCurrency(item.product.price)} c/u
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-dark-900 border border-slate-700 rounded-lg">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.product.id, -1)}
                        className="p-1 text-slate-400 hover:text-white"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 font-mono font-bold text-white text-xs">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.product.id, 1)}
                        className="p-1 text-slate-400 hover:text-white"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="font-mono font-bold text-white w-20 text-right">
                      {formatCurrency(item.product.price * item.quantity)}
                    </span>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.product.id)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-500 text-xs flex flex-col items-center gap-2">
                <Package className="w-8 h-8 text-slate-700" />
                <span>Haz clic en &quot;+ Vender&quot; en cualquier producto para armar la cuenta.</span>
              </div>
            )}
          </div>
        </div>

        {cart.length > 0 && (
          <form onSubmit={onCheckout} className="mt-4 pt-4 border-t border-slate-800 space-y-3">
            <div className="p-3 rounded-xl bg-dark-950 border border-cyan-500/30 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase">Total a Pagar:</span>
              <span className="text-xl font-black text-cyan-400 font-mono">
                {formatCurrency(totalAmount)}
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                Cliente / Socio (Opcional - Autocompletado)
              </label>
              <input
                type="text"
                list="pos-members-list"
                placeholder="Escribe o selecciona un socio..."
                value={customerName}
                onChange={e => onCustomerNameChange(e.target.value)}
                className="w-full bg-dark-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <datalist id="pos-members-list">
                {members.map(m => (
                  <option key={m.id} value={m.name}>
                    {m.documentId}
                  </option>
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                Método de Pago
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'Efectivo', label: 'Efectivo', icon: <DollarSign className="w-3.5 h-3.5" /> },
                  {
                    id: 'Transferencia / Nequi / Daviplata',
                    label: 'Nequi / Transf',
                    icon: <Wallet className="w-3.5 h-3.5" />,
                  },
                  { id: 'Tarjeta', label: 'Tarjeta', icon: <CreditCard className="w-3.5 h-3.5" /> },
                ].map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onPaymentMethodChange(m.id as PaymentMethod)}
                    className={`p-2 rounded-xl border text-[11px] font-semibold flex flex-col items-center justify-center transition-all ${
                      paymentMethod === m.id
                        ? 'border-cyan-500 bg-cyan-500/20 text-cyan-300'
                        : 'border-slate-800 bg-dark-950 text-slate-400'
                    }`}
                  >
                    {m.icon}
                    <span className="mt-1 truncate max-w-full">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'Efectivo' && (
              <div className="space-y-2 p-2.5 rounded-xl bg-dark-950 border border-slate-800">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-0.5">Paga con:</label>
                    <NumberInput
                      min={0}
                      fallbackOnBlur={0}
                      value={cashGiven}
                      onValueChange={onCashGivenChange}
                      placeholder="$0"
                      className="w-full bg-dark-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white font-mono"
                    />
                  </div>
                  <div>
                    <span className="block text-[10px] text-slate-400 mb-0.5">Devuelta / Cambio:</span>
                    <span className="font-mono font-bold text-emerald-400 text-xs block py-1">
                      {formatCurrency(changeDue)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {[totalAmount, 10000, 20000, 50000, 100000].map((bill, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onCashGivenChange(bill)}
                      className="px-2 py-0.5 rounded bg-dark-900 border border-slate-700 text-[10px] font-mono text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400"
                    >
                      {idx === 0 ? 'Exacto' : `$${(bill / 1000).toFixed(0)}k`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="flex items-center justify-between p-2.5 rounded-xl bg-dark-950 border border-slate-800 cursor-pointer hover:border-slate-700 transition-colors">
              <div className="flex items-center gap-2">
                <Printer className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-[11px] font-bold text-slate-300">Imprimir Ticket Térmico (80mm)</span>
              </div>
              <input
                type="checkbox"
                checked={shouldPrintTicket}
                onChange={e => onTogglePrintTicket(e.target.checked)}
                className="w-3.5 h-3.5 accent-cyan-500 rounded cursor-pointer"
              />
            </label>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 text-dark-950 font-extrabold text-xs shadow-neon-cyan hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
            >
              <Zap className="w-4 h-4" />
              <span>Cobrar Venta {shouldPrintTicket ? '& Imprimir Recibo' : ''}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
