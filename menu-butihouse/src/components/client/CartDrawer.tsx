import React, { useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatters';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, AlertTriangle } from 'lucide-react';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onOpenCheckout,
}) => {
  const {
    cart,
    cartSubtotal,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    isBusinessOpen,
    businessConfig,
  } = useApp();

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden overscroll-none touch-none">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-neutral-950/70 backdrop-blur-xs transition-opacity animate-in fade-in"
        onClick={onClose}
      />

      {/* Responsive Drawer Container - Edge to edge on mobile, elegant panel on tablet and desktop */}
      <div className="fixed inset-y-0 right-0 w-full sm:max-w-md md:max-w-lg flex pointer-events-auto touch-auto">
        <div className="w-full h-full bg-white dark:bg-neutral-900 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-300 border-l border-neutral-200/80 dark:border-neutral-800">
          
          {/* Drawer Header */}
          <div className="p-4 sm:p-5 border-b border-neutral-200/80 dark:border-neutral-800 flex items-center justify-between bg-white dark:bg-neutral-900 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-orange-600 text-white flex items-center justify-center shadow-md shadow-orange-600/25 shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-black text-neutral-900 dark:text-white text-base sm:text-lg leading-tight">Tu Pedido</h2>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
                    {cart.length} {cart.length === 1 ? 'ítem' : 'ítems'}
                  </span>
                </div>
                <span className="text-xs text-neutral-600 dark:text-neutral-300 font-semibold block mt-0.5">
                  Revisa tus productos antes de confirmar
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 px-2.5 py-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                  title="Vaciar carrito"
                >
                  Vaciar
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Cerrar pedido"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 space-y-3.5 bg-neutral-50/60 dark:bg-neutral-950/60 overscroll-contain">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3.5">
                <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-orange-100 to-amber-100 dark:from-orange-950/60 dark:to-neutral-800 text-orange-600 dark:text-orange-400 flex items-center justify-center shadow-inner border border-orange-200/60 dark:border-neutral-700">
                  <ShoppingBag className="w-10 h-10 stroke-[1.5]" />
                </div>
                <div>
                  <h3 className="font-black text-neutral-900 dark:text-white text-lg">
                    Tu pedido está vacío
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 max-w-xs mt-1 leading-relaxed">
                    Explora nuestras deliciosas butifarras soledeñas, picadas criollas y asados a la brasa.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 active:bg-orange-800 px-5 py-2.5 rounded-xl shadow-md shadow-orange-600/20 transition-all cursor-pointer"
                >
                  Ver Menú de Comidas
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 sm:p-4 bg-white dark:bg-neutral-800 rounded-2xl border border-neutral-200 dark:border-neutral-700 shadow-sm flex flex-col gap-3 transition-all hover:border-orange-300 dark:hover:border-neutral-600"
                >
                  <div className="flex items-start gap-3">
                    <img
                      src={item.producto.imagenUrl}
                      alt={item.producto.nombre}
                      className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl object-cover shrink-0 border border-neutral-200 dark:border-neutral-700 shadow-2xs"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-black text-neutral-900 dark:text-white text-sm sm:text-base leading-snug line-clamp-2">
                            {item.producto.nombre}
                          </h4>
                          {item.producto.enPromocion && (
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                                {item.producto.promocionBadge || '🔥 PROMO'}
                              </span>
                              {item.producto.precioPromocional && item.producto.precioVenta > item.producto.precioPromocional && (
                                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">
                                  Ahorras: {formatCurrency((item.producto.precioVenta - item.producto.precioPromocional) * item.cantidad)}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer"
                          title="Eliminar producto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Additionals list in warm high-contrast container */}
                      {item.adicionalesSeleccionados.length > 0 && (
                        <div className="mt-2 space-y-1 bg-amber-50/80 dark:bg-amber-950/40 p-2.5 rounded-xl border border-amber-200/80 dark:border-amber-900/60">
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300 block">
                            Adicionales incluidos:
                          </span>
                          {item.adicionalesSeleccionados.map((adi) => {
                            const qty = adi.cantidad && adi.cantidad > 1 ? ` (x${adi.cantidad})` : '';
                            const totalAdiPrice = (Number(adi.precio) || 0) * (adi.cantidad || 1);
                            return (
                              <div key={adi.id} className="text-xs text-neutral-800 dark:text-neutral-200 flex items-center justify-between gap-1 font-medium">
                                <span className="truncate">➕ {adi.nombre}<strong className="text-orange-700 dark:text-orange-400 font-bold">{qty}</strong></span>
                                <span className="font-bold text-neutral-900 dark:text-white shrink-0 text-xs">
                                  +{formatCurrency(totalAdiPrice)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Observations note */}
                      {item.observaciones && (
                        <div className="mt-2 text-xs text-neutral-800 dark:text-neutral-200 bg-orange-50/60 dark:bg-neutral-900/80 p-2.5 rounded-xl border border-orange-200/60 dark:border-neutral-700">
                          <span className="text-[10px] font-black uppercase text-orange-800 dark:text-orange-400 block mb-0.5">Nota de preparación:</span>
                          <span className="italic font-medium">&quot;{item.observaciones}&quot;</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quantity & Subtotal Controls */}
                  <div className="flex items-center justify-between pt-2.5 border-t border-neutral-100 dark:border-neutral-700">
                    <div className="flex items-center bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl p-0.5 shadow-2xs">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.cantidad - 1)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-black text-xs sm:text-sm text-neutral-900 dark:text-white">
                        {item.cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.id, item.cantidad + 1)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-800 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] sm:text-xs text-neutral-500 dark:text-neutral-400 block font-semibold">Subtotal ítem</span>
                      <span className="text-sm sm:text-base font-black text-neutral-950 dark:text-white">
                        {formatCurrency(item.subtotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Drawer Footer */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 bg-white dark:bg-neutral-900 border-t border-neutral-200/80 dark:border-neutral-800 space-y-3 shadow-lg shrink-0 pb-6 sm:pb-5">
              
              {/* Business Status Check */}
              {!isBusinessOpen && (
                <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Fuera de horario habitual</span>
                    Puedes registrar tu pedido de todas formas y el equipo lo atenderá en cuanto abra cocina.
                  </div>
                </div>
              )}

              {/* Subtotal & Delivery Estimation note */}
              <div className="space-y-1.5 text-xs sm:text-sm">
                <div className="flex justify-between text-neutral-600 dark:text-neutral-400">
                  <span>Subtotal productos:</span>
                  <span className="font-bold text-neutral-900 dark:text-white">
                    {formatCurrency(cartSubtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400">
                  <span>Envío a domicilio base:</span>
                  <span>{formatCurrency(businessConfig?.costoDomicilioBase ?? 5000)} (en checkout)</span>
                </div>
                <div className="flex justify-between text-sm sm:text-base font-bold text-neutral-900 dark:text-white pt-2 border-t border-neutral-100 dark:border-neutral-800">
                  <span>Total estimado:</span>
                  <span className="text-lg sm:text-xl font-black text-orange-600 dark:text-orange-400">
                    {formatCurrency(cartSubtotal)}
                  </span>
                </div>
              </div>

              {/* Proceed to Checkout button */}
              <button
                onClick={() => {
                  onClose();
                  onOpenCheckout();
                }}
                className="w-full min-h-[48px] flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold py-3.5 px-4 rounded-xl shadow-md shadow-orange-600/20 transition-all active:scale-[0.98] text-sm sm:text-base cursor-pointer"
              >
                <span>Continuar para Completar Pedido</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
