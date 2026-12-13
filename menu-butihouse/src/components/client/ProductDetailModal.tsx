import React, { useState, useEffect } from 'react';
import { Producto, Adicional } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatters';
import { getCategoryColorConfig } from '../../utils/categoryColors';
import { X, Plus, Minus, Check, AlertCircle, ShoppingBag } from 'lucide-react';

interface ProductDetailModalProps {
  producto: Producto | null;
  onClose: () => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  producto,
  onClose,
}) => {
  const { additionals, products, categories, addToCart, isBusinessOpen } = useApp();

  const [cantidad, setCantidad] = useState<number>(1);
  const [additionalQuantities, setAdditionalQuantities] = useState<Record<string, number>>({});
  const [observaciones, setObservaciones] = useState<string>('');

  useEffect(() => {
    if (!producto) return;
    setAdditionalQuantities({});
    setCantidad(1);
    setObservaciones('');

    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';
    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
    };
  }, [producto]);

  if (!producto) return null;

  // Filtrar adicionales disponibles para este producto y garantizar precios sincronizados con catálogo
  const availableAdditionals = additionals
    .filter((adi) => {
      if (!adi.activo) return false;
      if (!producto.adicionalesPermitidos || producto.adicionalesPermitidos.length === 0) {
        return true; // Si no especifica restricción, todos aplican
      }
      return producto.adicionalesPermitidos.includes(adi.id);
    })
    .map((adi) => {
      if (adi.productoId) {
        const linkedProd = products.find((p) => p.id === adi.productoId);
        if (linkedProd && linkedProd.precioVenta > 0) {
          return { ...adi, precio: linkedProd.precioVenta };
        }
      }
      return adi;
    });

  const handleIncrementAdditional = (adi: Adicional) => {
    if (!isBusinessOpen) return;
    setAdditionalQuantities((prev) => ({
      ...prev,
      [adi.id]: (prev[adi.id] || 0) + 1,
    }));
  };

  const handleDecrementAdditional = (adi: Adicional) => {
    if (!isBusinessOpen) return;
    setAdditionalQuantities((prev) => {
      const current = prev[adi.id] || 0;
      if (current <= 1) {
        const copy = { ...prev };
        delete copy[adi.id];
        return copy;
      }
      return {
        ...prev,
        [adi.id]: current - 1,
      };
    });
  };

  // Construir lista de adicionales seleccionados con sus cantidades
  const selectedAdditionalsList: (Adicional & { cantidad: number })[] = availableAdditionals
    .filter((adi) => (additionalQuantities[adi.id] || 0) > 0)
    .map((adi) => ({
      ...adi,
      cantidad: additionalQuantities[adi.id] || 1,
    }));

  const effectiveBasePrice = producto.enPromocion && producto.precioPromocional && producto.precioPromocional > 0
    ? producto.precioPromocional
    : producto.precioVenta;

  const additionalsSubtotal = selectedAdditionalsList.reduce(
    (sum, a) => sum + (Number(a.precio) || 0) * a.cantidad,
    0
  );
  const unitPrice = effectiveBasePrice + additionalsSubtotal;
  const totalPrice = unitPrice * cantidad;
  const totalSavings = producto.enPromocion && producto.precioPromocional
    ? Math.max(0, producto.precioVenta - producto.precioPromocional) * cantidad
    : 0;

  const handleAddToCart = () => {
    if (!isBusinessOpen) return;
    addToCart(producto, cantidad, selectedAdditionalsList, observaciones);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3.5 sm:p-6 bg-neutral-950/75 backdrop-blur-xs overscroll-none touch-none app-modal-overlay animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* Centered Modal Card - Perfectly Proportioned in the Middle of Screen */}
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative m-auto w-full max-w-[480px] sm:max-w-[500px] bg-white dark:bg-neutral-900 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[86vh] max-h-[86dvh] flex flex-col animate-in zoom-in-95 duration-200 border border-neutral-100 dark:border-neutral-800 touch-auto transition-colors"
      >
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 z-30 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-neutral-950/60 hover:bg-neutral-950/80 text-white flex items-center justify-center backdrop-blur-md shadow-md transition-all cursor-pointer"
          title="Cerrar"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Product Image Header - Generous height so the dish is fully visible and appetizing */}
        <div className="relative h-56 sm:h-64 md:h-72 w-full bg-neutral-900 overflow-hidden shrink-0">
          <img
            src={producto.imagenUrl}
            alt={producto.nombre}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/images/logobutihouse.jpeg';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          
          <div className="absolute bottom-3 left-3.5 right-3.5 sm:bottom-4 sm:left-4 sm:right-4 text-white">
            <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
              {(() => {
                const matchedCat = categories.find((c) => c.id === producto.categoriaId);
                const colorCfg = getCategoryColorConfig(producto.categoriaId, matchedCat?.color);
                const label = matchedCat?.nombre || (producto.categoriaId === 'platos-principales' ? 'Butifarras' : producto.categoriaId);
                return (
                  <span className={`inline-block px-2.5 py-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-wider rounded-md shadow-xs backdrop-blur-md ${colorCfg.badge}`}>
                    {label}
                  </span>
                );
              })()}
              {producto.enPromocion && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-gradient-to-r from-rose-600 to-orange-500 text-[10px] sm:text-xs font-black uppercase tracking-wider rounded-md shadow-md animate-pulse">
                  {producto.promocionBadge || '🔥 OFERTA'}
                </span>
              )}
            </div>
            
            <h2 className="text-lg sm:text-xl font-black leading-tight line-clamp-2">
              {producto.nombre}
            </h2>
            
            <div className="mt-1 flex items-baseline gap-2 flex-wrap">
              {producto.enPromocion && producto.precioPromocional ? (
                <>
                  <span className="text-xl sm:text-2xl font-black text-rose-400">
                    {formatCurrency(producto.precioPromocional)}
                  </span>
                  <span className="text-xs sm:text-sm text-neutral-300 line-through font-semibold">
                    {formatCurrency(producto.precioVenta)}
                  </span>
                  <span className="text-[10px] sm:text-xs font-black bg-rose-500 text-white px-2 py-0.5 rounded-full">
                    Ahorras {formatCurrency(producto.precioVenta - producto.precioPromocional)}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-lg sm:text-xl font-black text-orange-400">
                    {formatCurrency(producto.precioVenta)}
                  </span>
                  <span className="text-[11px] text-neutral-300 font-medium">precio base</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Middle Body (Description, Additionals, Notes) */}
        <div className="overflow-y-auto flex-1 min-h-0 p-4 sm:p-5 space-y-4 overscroll-contain">
          
          {/* Description */}
          {producto.descripcion && (
            <div>
              <p className="text-neutral-600 dark:text-neutral-300 text-xs sm:text-sm leading-relaxed">
                {producto.descripcion}
              </p>
            </div>
          )}

          {/* Additionals Section */}
          {availableAdditionals.length > 0 && (
            <div className="border-t border-neutral-100 dark:border-neutral-800 pt-3.5">
              <div className="flex items-center justify-between mb-2.5">
                <div>
                  <h3 className="font-bold text-neutral-900 dark:text-white text-xs sm:text-sm">
                    ¿Deseas agregar adicionales?
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {isBusinessOpen 
                      ? 'Puedes elegir la cantidad deseada de cada uno (+1, +2, +3...)'
                      : 'Opciones no disponibles mientras el negocio esté cerrado'}
                  </p>
                </div>
                {isBusinessOpen ? (
                  <span className="text-[10px] sm:text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-full font-medium shrink-0 border border-amber-200/60 dark:border-amber-900/60">
                    Opcional
                  </span>
                ) : (
                  <span className="text-[10px] sm:text-xs text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60 px-2 py-0.5 rounded-full font-medium shrink-0 border border-rose-200/60 dark:border-rose-900/60">
                    Deshabilitado
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {availableAdditionals.map((adi) => {
                  const qty = additionalQuantities[adi.id] || 0;
                  const isSelected = qty > 0;

                  return (
                    <div
                      key={adi.id}
                      className={`w-full flex items-center justify-between p-2.5 sm:p-3 rounded-2xl border transition-all ${
                        !isBusinessOpen
                          ? 'opacity-60 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 text-neutral-500 cursor-not-allowed'
                          : isSelected
                          ? 'border-orange-500 dark:border-orange-500/80 bg-orange-50/50 dark:bg-orange-950/30 text-neutral-900 dark:text-white shadow-2xs'
                          : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 text-neutral-700 dark:text-neutral-200 bg-white dark:bg-neutral-800'
                      }`}
                    >
                      {/* Optional Thumbnail Image */}
                      {adi.imagenUrl && (
                        <img
                          src={adi.imagenUrl}
                          alt={adi.nombre}
                          className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl object-cover shrink-0 mr-2.5 border border-neutral-200 dark:border-neutral-700/80 shadow-2xs"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      )}

                      {/* Name & Price */}
                      <div className="flex-1 pr-2 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-bold truncate">
                            {adi.nombre}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-bold bg-orange-600 text-white px-1.5 py-0.2 rounded-full">
                              x{qty}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs font-semibold text-orange-600 dark:text-orange-400">
                            +{formatCurrency(adi.precio)} <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-normal">c/u</span>
                          </span>
                          {qty > 1 && (
                            <span className="text-[11px] font-bold text-neutral-600 dark:text-neutral-400">
                              (Total: +{formatCurrency(adi.precio * qty)})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Quantity Stepper for this Additional */}
                      <div className="shrink-0 flex items-center">
                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => handleIncrementAdditional(adi)}
                            disabled={!isBusinessOpen}
                            className={`flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl transition-all shadow-2xs ${
                              !isBusinessOpen
                                ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 border border-neutral-200 dark:border-neutral-700 cursor-not-allowed'
                                : 'text-orange-700 dark:text-orange-300 hover:text-white dark:hover:text-white bg-orange-50 dark:bg-orange-950/50 hover:bg-orange-600 dark:hover:bg-orange-600 active:scale-95 border border-orange-200 dark:border-orange-800/80 hover:border-orange-600 cursor-pointer'
                            }`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Agregar</span>
                          </button>
                        ) : (
                          <div className="flex items-center bg-white dark:bg-neutral-800 border border-orange-300 dark:border-orange-600/60 rounded-xl p-0.5 shadow-xs">
                            <button
                              type="button"
                              onClick={() => handleDecrementAdditional(adi)}
                              disabled={!isBusinessOpen}
                              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-orange-100/70 dark:hover:bg-orange-950/60 hover:text-orange-700 dark:hover:text-orange-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              title="Reducir"
                              aria-label="Reducir adicional"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 sm:w-8 text-center font-black text-orange-600 dark:text-orange-400 text-xs sm:text-sm">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleIncrementAdditional(adi)}
                              disabled={!isBusinessOpen}
                              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-orange-100/70 dark:hover:bg-orange-950/60 hover:text-orange-700 dark:hover:text-orange-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              title="Aumentar"
                              aria-label="Aumentar adicional"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Observations field */}
          <div className="border-t border-neutral-100 dark:border-neutral-800 pt-3.5">
            <label
              htmlFor="product-observations"
              className="block text-xs sm:text-sm font-semibold text-neutral-900 dark:text-white mb-1.5"
            >
              Observaciones especiales
            </label>
            <textarea
              id="product-observations"
              rows={2}
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
              disabled={!isBusinessOpen}
              placeholder={isBusinessOpen ? "Ejemplo: Sin cebolla, limón extra, la butifarra bien doradita a la brasa..." : "No disponible mientras el negocio esté cerrado."}
              className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 disabled:bg-neutral-100 dark:disabled:bg-neutral-800/50 disabled:text-neutral-400 dark:disabled:text-neutral-500 disabled:cursor-not-allowed focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 resize-none transition-all placeholder:text-neutral-400 dark:placeholder:text-neutral-500"
            />
          </div>

          {/* Business Closed Warning */}
          {!isBusinessOpen && (
            <div className="flex items-center gap-2.5 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl text-rose-800 dark:text-rose-300 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <p>
                El negocio se encuentra <strong>cerrado</strong> en este momento. Puedes ver la información del plato, pero la selección de adicionales y pedidos está desactivada.
              </p>
            </div>
          )}

        </div>

        {/* Pinned Bottom Actions Bar */}
        <div className="shrink-0 p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border-t border-neutral-200/90 dark:border-neutral-800 shadow-lg flex items-center justify-between gap-3 transition-colors">
          {/* Quantity Selector */}
          <div className="flex items-center bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl p-1 shadow-2xs shrink-0">
            <button
              type="button"
              onClick={() => setCantidad(Math.max(1, cantidad - 1))}
              disabled={!isBusinessOpen || cantidad <= 1}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              aria-label="Disminuir"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center font-bold text-neutral-900 dark:text-white text-sm">
              {cantidad}
            </span>
            <button
              type="button"
              onClick={() => setCantidad(cantidad + 1)}
              disabled={!isBusinessOpen}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              aria-label="Aumentar"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Add to Cart Button */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!isBusinessOpen}
            className={`flex-1 min-h-[46px] flex items-center justify-between gap-2 font-bold px-4 py-2.5 rounded-xl shadow-md transition-all text-xs sm:text-sm ${
              !isBusinessOpen
                ? 'bg-neutral-200 dark:bg-neutral-800 text-neutral-400 dark:text-neutral-500 cursor-not-allowed shadow-none'
                : 'bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white shadow-orange-600/20 active:scale-[0.98] cursor-pointer'
            }`}
          >
            <span className="truncate flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span>{isBusinessOpen ? 'Agregar al pedido' : 'Negocio Cerrado'}</span>
            </span>
            <span className={`font-black shrink-0 ${!isBusinessOpen ? 'text-neutral-400 dark:text-neutral-500' : 'text-white/95'}`}>
              {formatCurrency(totalPrice)}
            </span>
          </button>
        </div>

      </div>
    </div>
  );
};
