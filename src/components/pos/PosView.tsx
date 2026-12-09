import React, { useState } from 'react';
import { AlertCircle, PackagePlus, ShoppingBag, Trash2 } from 'lucide-react';
import { useGym } from '../../context/GymContext';
import { CartItem, PaymentMethod, Product } from '../../types';
import { formatCurrency, matchesSearch } from '../../utils/formatters';
import { makeReceiptNumber } from '../../utils/idUtils';
import { printPosSaleTicket } from '../../utils/thermalReceipt';
import { Modal } from '../common/Modal';
import { ProductCatalogGrid } from './ProductCatalogGrid';
import { PosCartPanel } from './PosCartPanel';
import { ProductFormModal } from './ProductFormModal';

const PRODUCT_CATEGORIES = ['Todos', 'Suplementos', 'Bebidas', 'Snacks', 'Accesorios'];

export const PosView: React.FC = () => {
  const {
    products,
    sellProducts,
    addProduct,
    updateProduct,
    deleteProduct,
    members,
    gymProfile,
    showToast,
  } = useGym();

  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Transferencia / Nequi / Daviplata');
  const [customerName, setCustomerName] = useState<string>('');
  const [cashGiven, setCashGiven] = useState<number>(0);
  const [shouldPrintTicket, setShouldPrintTicket] = useState<boolean>(true);

  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'Todos' || product.category === selectedCategory;
    const isMatched =
      !searchQuery.trim() ||
      matchesSearch(product.name, searchQuery) ||
      matchesSearch(product.sku, searchQuery);
    return matchesCategory && isMatched;
  });

  const addToCart = (product: Product) => {
    if (product.stock <= 0) return;
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map(item =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart(prev =>
      prev
        .map(item => {
          if (item.product.id !== productId) return item;
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > item.product.stock) return item;
          return { ...item, quantity: newQty };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setCashGiven(0);
    setCustomerName('');
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.length) return;

    if (paymentMethod === 'Efectivo' && cashGiven > 0 && cashGiven < totalAmount) {
      showToast(
        'error',
        'Efectivo Insuficiente',
        `El monto recibido (${formatCurrency(cashGiven)}) es menor al total a cobrar (${formatCurrency(totalAmount)}).`
      );
      return;
    }

    const currentItems = [...cart];
    const currentCustomer = customerName.trim() || undefined;
    sellProducts(cart, paymentMethod, currentCustomer);

    if (shouldPrintTicket) {
      printPosSaleTicket({
        items: currentItems,
        total: totalAmount,
        paymentMethod,
        receiptNumber: makeReceiptNumber('POS'),
        customerName: currentCustomer,
        gymConfig: gymProfile,
      });
    }

    clearCart();
  };

  const lowStockProducts = products.filter(p => p.stock <= p.minStock);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-dark-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-neon-cyan">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-white tracking-tight">Tienda y Ventas</h2>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {products.length} productos
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Venta rápida e inventario fácil: crea productos, ajusta precios o suma stock en un clic.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lowStockProducts.length > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{lowStockProducts.length} con stock bajo</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setIsProductModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-400 text-dark-950 font-extrabold text-xs shadow-neon-cyan hover:brightness-110 active:scale-95 transition-all flex items-center gap-2"
          >
            <PackagePlus className="w-4 h-4" />
            <span>+ Nuevo Producto</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <ProductCatalogGrid
          products={filteredProducts}
          categories={PRODUCT_CATEGORIES}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onEditProduct={prod => {
            setEditingProduct(prod);
            setIsProductModalOpen(true);
          }}
          onRequestDeleteProduct={setProductToDelete}
          onQuickRestock={prod => updateProduct(prod.id, { stock: prod.stock + 10 })}
          onAddToCart={addToCart}
        />

        <PosCartPanel
          cart={cart}
          members={members}
          customerName={customerName}
          onCustomerNameChange={setCustomerName}
          paymentMethod={paymentMethod}
          onPaymentMethodChange={setPaymentMethod}
          cashGiven={cashGiven}
          onCashGivenChange={setCashGiven}
          shouldPrintTicket={shouldPrintTicket}
          onTogglePrintTicket={setShouldPrintTicket}
          onUpdateQuantity={updateQuantity}
          onRemoveItem={removeFromCart}
          onClearCart={clearCart}
          onCheckout={handleCheckout}
        />
      </div>

      {/* Add / Edit Product Modal */}
      <ProductFormModal
        isOpen={isProductModalOpen}
        onClose={() => setIsProductModalOpen(false)}
        editingProduct={editingProduct}
        onValidationError={(title, msg) => showToast('error', title, msg)}
        onSave={(data, existingId) => {
          if (existingId) {
            updateProduct(existingId, data);
          } else {
            addProduct(data);
          }
        }}
      />

      {/* Delete Product Confirmation Modal (safe in Electron without window.confirm) */}
      {productToDelete && (
        <Modal
          isOpen={!!productToDelete}
          onClose={() => setProductToDelete(null)}
          title="Eliminar Producto del Inventario"
          subtitle={productToDelete.name}
          maxWidth="sm"
        >
          <div className="space-y-4">
            <p className="text-xs text-slate-300">
              ¿Seguro que deseas eliminar <strong>{productToDelete.name}</strong> del catálogo de la tienda?
            </p>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs text-slate-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  removeFromCart(productToDelete.id);
                  deleteProduct(productToDelete.id);
                  setProductToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sí, Eliminar</span>
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
