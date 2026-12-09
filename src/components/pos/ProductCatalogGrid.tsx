import React from 'react';
import { Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { Product } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface ProductCatalogGridProps {
  products: Product[];
  categories: string[];
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onEditProduct: (product: Product) => void;
  onRequestDeleteProduct: (product: Product) => void;
  onQuickRestock: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export const ProductCatalogGrid: React.FC<ProductCatalogGridProps> = ({
  products,
  categories,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  onEditProduct,
  onRequestDeleteProduct,
  onQuickRestock,
  onAddToCart,
}) => (
  <div className="lg:col-span-7 space-y-4">
    {/* Filters & Search */}
    <div className="bg-dark-900 border border-slate-800 rounded-2xl p-4 shadow-xl space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
        <input
          type="text"
          placeholder="Buscar producto por nombre o código..."
          value={searchQuery}
          onChange={e => onSearchChange(e.target.value)}
          className="w-full bg-dark-950 border border-slate-800 focus:border-cyan-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {categories.map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => onSelectCategory(cat)}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
              selectedCategory === cat
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'bg-dark-950 text-slate-400 border border-slate-800 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>
    </div>

    {/* Product Grid */}
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[620px] overflow-y-auto pr-1">
      {products.map(product => {
        const isOutOfStock = product.stock <= 0;
        const isLowStock = product.stock <= product.minStock;

        return (
          <div
            key={product.id}
            className={`bg-dark-900 border rounded-2xl p-4 flex flex-col justify-between transition-all duration-200 ${
              isOutOfStock
                ? 'border-rose-500/30 opacity-80'
                : 'border-slate-800/80 hover:border-cyan-500/50 hover:shadow-[0_0_20px_rgba(6,182,212,0.1)]'
            }`}
          >
            <div className="flex items-start gap-3">
              <div className="w-14 h-14 rounded-xl border border-slate-800 shrink-0 bg-dark-950 flex items-center justify-center text-cyan-400 font-black text-sm">
                {product.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider">
                    {product.category}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditProduct(product)}
                      className="p-1 rounded-lg bg-dark-950 border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700"
                      title="Editar precio, nombre o stock"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteProduct(product)}
                      className="p-1 rounded-lg bg-dark-950 border border-slate-800 text-slate-500 hover:text-rose-400 hover:border-rose-500/30"
                      title="Eliminar producto"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <h4 className="text-xs font-bold text-white mt-0.5 leading-snug line-clamp-2">
                  {product.name}
                </h4>
                <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      isOutOfStock
                        ? 'bg-rose-500/20 text-rose-400'
                        : isLowStock
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-emerald-500/20 text-emerald-400'
                    }`}
                  >
                    {isOutOfStock ? 'Agotado (0)' : `${product.stock} uds`}
                  </span>

                  <button
                    type="button"
                    onClick={() => onQuickRestock(product)}
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-dark-950 border border-slate-700 text-slate-300 hover:border-emerald-500/50 hover:text-emerald-400 transition-colors"
                    title="Sumar +10 unidades al inventario rápidamente"
                  >
                    +10 Stock
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between">
              <span className="text-sm font-black text-white font-mono">
                {formatCurrency(product.price)}
              </span>

              <button
                type="button"
                disabled={isOutOfStock}
                onClick={() => onAddToCart(product)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 ${
                  isOutOfStock
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500 hover:text-dark-950'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Vender</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
