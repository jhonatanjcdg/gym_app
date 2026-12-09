import React, { useState, useEffect } from 'react';
import { Product } from '../../types';
import { Modal } from '../common/Modal';
import { NumberInput } from '../common/NumberInput';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct: Product | null;
  onSave: (data: Omit<Product, 'id'>, existingId?: string) => void;
  onValidationError: (title: string, msg: string) => void;
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  editingProduct,
  onSave,
  onValidationError,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Product['category']>('Bebidas');
  const [price, setPrice] = useState<number>(5000);
  const [stock, setStock] = useState<number>(24);
  const [minStock, setMinStock] = useState<number>(5);
  const [sku, setSku] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingProduct) {
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setPrice(editingProduct.price);
      setStock(editingProduct.stock);
      setMinStock(editingProduct.minStock);
      setSku(editingProduct.sku);
    } else {
      setName('');
      setCategory('Bebidas');
      setPrice(5000);
      setStock(24);
      setMinStock(5);
      setSku(`SKU-${Math.floor(100 + Math.random() * 900)}`);
    }
  }, [isOpen, editingProduct]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      onValidationError('Nombre Inválido', 'Ingresa un nombre válido para el producto.');
      return;
    }
    if (price <= 0 || isNaN(price)) {
      onValidationError('Precio Inválido', 'El precio de venta debe ser mayor a $0.');
      return;
    }
    if (stock < 0 || isNaN(stock)) {
      onValidationError('Stock Inválido', 'La cantidad en inventario no puede ser negativa.');
      return;
    }

    onSave(
      {
        name: name.trim(),
        category,
        price,
        cost: editingProduct ? editingProduct.cost : Math.round(price * 0.6),
        stock,
        minStock,
        sku: sku.trim() || editingProduct?.sku || `PRD-${Date.now().toString().slice(-4)}`,
      },
      editingProduct?.id
    );
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingProduct ? `Editar Producto: ${editingProduct.name}` : '+ Nuevo Producto de Tienda'}
      subtitle="Gestión de catálogo, precios de venta y niveles de inventario"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Nombre del Producto *</label>
          <input
            type="text"
            required
            placeholder="Ej. Agua Cristal 600ml / Proteína Whey"
            value={name}
            onChange={e => setName(e.target.value)}
            className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Categoría</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value as Product['category'])}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="Bebidas">Bebidas & Hidratación</option>
              <option value="Suplementos">Suplementos</option>
              <option value="Snacks">Snacks & Barras</option>
              <option value="Accesorios">Accesorios</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Código de Producto</label>
            <input
              type="text"
              value={sku}
              onChange={e => setSku(e.target.value)}
              placeholder="SKU-101"
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Precio Venta (COP) *</label>
            <NumberInput
              min={0}
              fallbackOnBlur={0}
              value={price}
              onValueChange={setPrice}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-cyan-400 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Stock Actual *</label>
            <NumberInput
              min={0}
              fallbackOnBlur={0}
              value={stock}
              onValueChange={setStock}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Alerta Mínimo</label>
            <NumberInput
              min={0}
              fallbackOnBlur={0}
              value={minStock}
              onValueChange={setMinStock}
              className="w-full bg-dark-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 font-mono"
            />
          </div>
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
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 text-dark-950 font-extrabold text-xs shadow-neon-cyan"
          >
            {editingProduct ? 'Guardar Cambios' : 'Crear Producto'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
