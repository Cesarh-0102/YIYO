import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { CategoriaId, Producto } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { getCategoryColorConfig } from '../../utils/categoryColors';
import { ButiHouseLogo } from '../common/ButiHouseLogo';
import {
  Search,
  AlertTriangle,
  Plus,
  Flame,
  Clock,
  Sparkles,
  Info,
  UtensilsCrossed,
  Layers,
  CheckCircle2,
  MapPin,
  Truck,
  Store,
  ArrowUpDown,
  CupSoda,
  Fish,
  ChefHat,
  Tag,
} from 'lucide-react';

interface ClientCatalogProps {
  onSelectProduct: (producto: Producto) => void;
}

export const ClientCatalog: React.FC<ClientCatalogProps> = ({ onSelectProduct }) => {
  const {
    products,
    categories,
    isBusinessOpen,
    businessStatusMessage,
    businessConfig,
  } = useApp();

  // Categoría activa (inicializa con 'todos' o la primera categoría)
  const [activeCategory, setActiveCategory] = useState<string>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [clientSortCriteria, setClientSortCriteria] = useState<'orden' | 'destacado' | 'precio-asc' | 'precio-desc'>('orden');

  // Filtrado de productos activos
  const activeProducts = products.filter((p) => p.activo);
  const promoProductsCount = activeProducts.filter((p) => p.enPromocion).length;

  const filteredProducts = activeProducts
    .filter((product) => {
      if (searchTerm) {
        return (
          product.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.descripcion.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      if (activeCategory === 'todos') {
        return true;
      }
      if (activeCategory === 'promociones') {
        return Boolean(product.enPromocion);
      }
      // Si la categoría seleccionada es 'platos-principales' o 'butifarras'
      if (activeCategory === 'platos-principales' || activeCategory === 'butifarras') {
        return product.categoriaId === 'platos-principales' || product.categoriaId === 'butifarras';
      }
      return product.categoriaId === activeCategory;
    })
    .sort((a, b) => {
      if (clientSortCriteria === 'orden') {
        return (a.orden ?? 999) - (b.orden ?? 999);
      }
      if (clientSortCriteria === 'destacado') {
        if (a.destacado && !b.destacado) return -1;
        if (!a.destacado && b.destacado) return 1;
        return (a.orden ?? 999) - (b.orden ?? 999);
      }
      if (clientSortCriteria === 'precio-asc') {
        const priceA = a.enPromocion && a.precioPromocional ? a.precioPromocional : a.precioVenta;
        const priceB = b.enPromocion && b.precioPromocional ? b.precioPromocional : b.precioVenta;
        return priceA - priceB;
      }
      if (clientSortCriteria === 'precio-desc') {
        const priceA = a.enPromocion && a.precioPromocional ? a.precioPromocional : a.precioVenta;
        const priceB = b.enPromocion && b.precioPromocional ? b.precioPromocional : b.precioVenta;
        return priceB - priceA;
      }
      return (a.orden ?? 999) - (b.orden ?? 999);
    });

  const selectedCategoryObj = categories.find((c) => c.id === activeCategory);

  // Obtener el objeto y nombre para mostrar de la categoría de un producto
  const getCategoryInfo = (catId: string) => {
    const found = categories.find((c) => c.id === catId);
    if (found) return { label: found.nombre, color: found.color, cat: found };
    if (catId === 'platos-principales') return { label: 'Butifarras', color: 'orange', cat: undefined };
    return { label: catId, color: undefined, cat: undefined };
  };

  // Helper para renderizar iconos según el icono o ID de categoría
  const renderCategoryIcon = (catId: string, iconName?: string, className: string = 'w-4 h-4') => {
    const id = catId.toLowerCase();
    const icon = iconName?.toLowerCase() || '';

    if (icon === 'flame' || id.includes('butifarra') || id.includes('principal')) {
      return <Flame className={className} />;
    }
    if (icon === 'utensils' || id.includes('picada') || id.includes('asado')) {
      return <UtensilsCrossed className={className} />;
    }
    if (icon === 'layers' || id.includes('adicional') || id.includes('bollo')) {
      return <Layers className={className} />;
    }
    if (icon === 'cupsoda' || id.includes('bebida') || id.includes('jugo')) {
      return <CupSoda className={className} />;
    }
    if (icon === 'fish' || id.includes('ceviche') || id.includes('mar')) {
      return <Fish className={className} />;
    }
    if (icon === 'chefhat' || id.includes('combo') || id.includes('especial')) {
      return <ChefHat className={className} />;
    }
    return <Tag className={className} />;
  };

  return (
    <div className="space-y-6 pb-20">
      
      {/* RF-04: Banner de negocio cerrado si aplica */}
      {!isBusinessOpen && (
        <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-4 sm:p-5 flex items-start sm:items-center gap-3.5 shadow-xs animate-in slide-in-from-top duration-300 transition-colors">
          <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-rose-900 dark:text-rose-200 text-sm sm:text-base">
              El negocio se encuentra cerrado en este momento
            </h3>
            <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 mt-0.5">
              {businessStatusMessage || 'Puedes navegar y explorar todo nuestro catálogo, pero la realización de nuevos pedidos está temporalmente bloqueada hasta la apertura.'}
            </p>
          </div>
        </div>
      )}

      {/* Hero Welcome & Cover Banner - Food dish visible with side-aligned branding */}
      <div className="space-y-0">
        {/* Cover Photo Container */}
        <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-900">
          <div className="relative w-full aspect-[21/9] sm:aspect-[24/9] md:aspect-[28/9] min-h-[200px] sm:min-h-[250px] md:min-h-[290px]">
            <img
              src="/images/portada.webp"
              alt="Portada Buti House"
              className="w-full h-full object-cover object-center select-none"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src =
                  '/images/logobutihouse.jpeg';
              }}
            />
            {/* Directional gradient: Dark on the left for text, completely clear on the center & right to showcase the food platter */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent sm:via-black/35 sm:to-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 pointer-events-none" />

            {/* Top Right: Floating Status Pill (Abierto / Cerrado) */}
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-20">
              <div
                className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-black text-xs sm:text-sm shadow-2xl backdrop-blur-md flex items-center gap-2 border transition-all ${
                  isBusinessOpen
                    ? 'bg-neutral-950/85 sm:bg-white/95 text-lime-400 sm:text-emerald-700 border-lime-500/40 sm:border-emerald-500/30'
                    : 'bg-neutral-950/85 sm:bg-white/95 text-rose-400 sm:text-rose-600 border-rose-500/40 sm:border-rose-500/30'
                }`}
              >
                <span
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    isBusinessOpen
                      ? 'bg-lime-500 sm:bg-emerald-500 shadow-sm shadow-lime-500/80 animate-pulse'
                      : 'bg-rose-500 shadow-sm shadow-rose-500/80'
                  }`}
                />
                <span>{isBusinessOpen ? 'Abierto' : 'Cerrado'}</span>
              </div>
            </div>

            {/* Side-aligned Brand Text: Located on the left side where it doesn't cover the main dish */}
            <div className="absolute inset-0 flex flex-col justify-center items-start text-left p-4 sm:p-7 md:p-9 max-w-sm sm:max-w-md md:max-w-lg z-10 pointer-events-none pb-14 sm:pb-8">
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight uppercase drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] leading-none">
                BUTI <span className="text-orange-500">HOUSE</span>
              </h1>

              <p className="text-xs sm:text-sm md:text-base font-semibold text-orange-200/95 tracking-wide mt-1.5 sm:mt-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] leading-snug">
                Asados a la brasa, butifarras tradicionales y picadas especiales.
              </p>
            </div>
          </div>
        </div>

        {/* Center Overlapping Circular Logo & Search Bar */}
        <div className="relative -mt-12 sm:-mt-16 md:-mt-20 z-20 flex flex-col items-center text-center px-4">
          {/* Overlapping Circular Logo Emblem in the center */}
          <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full border-4 border-white dark:border-neutral-900 shadow-2xl bg-white overflow-hidden flex items-center justify-center p-1.5 transition-transform hover:scale-105 duration-300 ring-2 ring-orange-500/30 shrink-0">
            <img
              src="/images/logobutihouse.jpeg"
              alt="Logo Buti House"
              className="w-full h-full object-contain select-none pointer-events-none"
              style={{
                transform: 'scale(1.14)',
                transformOrigin: 'center center',
              }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/icon.svg';
              }}
            />
          </div>

          {/* Search Bar */}
          <div className="mt-3.5 max-w-md mx-auto w-full">
            <div className="relative">
              <Search className="w-4 h-4 sm:w-5 sm:h-5 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar butifarra, picada, costillas, combos..."
                className="w-full pl-10 sm:pl-11 pr-4 py-2.5 sm:py-3 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-white placeholder:text-neutral-400 rounded-2xl shadow-xs text-xs sm:text-sm focus:outline-hidden focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info Strip: Ubicación / Punto de Recogida */}
      <div className="bg-white dark:bg-neutral-900/90 rounded-2xl border border-neutral-200/90 dark:border-neutral-800 p-3 sm:p-3.5 shadow-2xs flex items-center gap-3 text-xs text-neutral-700 dark:text-neutral-300 transition-colors">
        <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 flex items-center justify-center shrink-0">
          <MapPin className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 block">
            Punto de Recogida & Local
          </span>
          <span className="font-bold text-neutral-900 dark:text-neutral-100 truncate block">
            {businessConfig?.direccionNegocio || 'Calle 6 sur #15-34 Barrio san francisco'}
          </span>
        </div>
      </div>

      {/* Category Selector Tabs */}
      {!searchTerm && (
        <div className="sticky top-0 z-30 bg-white/95 dark:bg-neutral-950/90 backdrop-blur-md py-2.5 sm:py-3 -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-neutral-200/80 dark:border-neutral-800 sm:border-none transition-all shadow-xs sm:shadow-none">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setActiveCategory('todos')}
              className={`whitespace-nowrap px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl font-bold text-xs sm:text-sm transition-all duration-200 flex items-center gap-2 shadow-2xs cursor-pointer ${
                activeCategory === 'todos'
                  ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-md shadow-neutral-900/20 dark:shadow-orange-600/30 scale-[1.02]'
                  : 'bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200/80 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white border border-transparent dark:border-neutral-800'
              }`}
            >
              <Flame className="w-4 h-4 text-orange-400 dark:text-orange-200" />
              <span>Todos los Platos ({activeProducts.length})</span>
            </button>

            {promoProductsCount > 0 && (
              <button
                onClick={() => setActiveCategory('promociones')}
                className={`whitespace-nowrap px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl font-black text-xs sm:text-sm transition-all duration-200 flex items-center gap-2 shadow-xs cursor-pointer ${
                  activeCategory === 'promociones'
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30 scale-[1.02]'
                    : 'bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900/60'
                }`}
              >
                <Flame className="w-4 h-4 fill-rose-500 animate-bounce" />
                <span>Ofertas & Promos ({promoProductsCount})</span>
              </button>
            )}

            {categories
              .filter((c) => c.activo)
              .sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999))
              .map((cat) => {
                const isSelected = activeCategory === cat.id;
                const colorCfg = getCategoryColorConfig(cat.id, cat.color);

                // Count products belonging to this category
                const catCount = activeProducts.filter((p) => {
                  if (cat.id === 'platos-principales' || cat.id === 'butifarras') {
                    return p.categoriaId === 'platos-principales' || p.categoriaId === 'butifarras';
                  }
                  return p.categoriaId === cat.id;
                }).length;

                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`whitespace-nowrap px-4 sm:px-5 py-2 sm:py-2.5 rounded-2xl font-bold text-xs sm:text-sm transition-all duration-200 flex items-center gap-2 shadow-2xs cursor-pointer border ${
                      isSelected
                        ? colorCfg.pillSelected
                        : colorCfg.pillUnselected
                    }`}
                  >
                    <span className={isSelected ? 'text-white' : colorCfg.iconColor}>
                      {renderCategoryIcon(cat.id, cat.icono, 'w-4 h-4')}
                    </span>
                    <span>{cat.nombre} ({catCount})</span>
                  </button>
                );
              })}
          </div>

          {/* Active Category Description */}
          {selectedCategoryObj && (
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-2 px-1 hidden sm:block">
              {selectedCategoryObj.descripcion}
            </p>
          )}
        </div>
      )}

      {/* Products Grid Header & Sort */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-neutral-900 dark:text-white">
              {searchTerm ? `Resultados para "${searchTerm}"` : selectedCategoryObj?.nombre || 'Todos los Platos'}
            </h2>
            <span className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'plato disponible' : 'platos disponibles'}
            </span>
          </div>

          {/* User Sort Filter */}
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
              Ordenar:
            </span>
            <select
              value={clientSortCriteria}
              onChange={(e) => setClientSortCriteria(e.target.value as any)}
              className="bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-100 text-xs font-bold rounded-xl px-2.5 py-1.5 shadow-2xs focus:outline-hidden focus:ring-2 focus:ring-orange-500"
            >
              <option value="orden">✨ Orden de la Casa (Recomendados)</option>
              <option value="destacado">🔥 Más Vendidos / Populares</option>
              <option value="precio-asc">💰 Menor a Mayor Precio</option>
              <option value="precio-desc">💰 Mayor a Menor Precio</option>
            </select>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200/80 dark:border-neutral-800 space-y-3">
            <Info className="w-10 h-10 text-neutral-400 mx-auto" />
            <h3 className="font-bold text-neutral-800 dark:text-white text-base">
              No se encontraron productos
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto">
              Intenta con otra palabra clave o selecciona una categoría diferente de nuestro menú.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
            {filteredProducts.map((producto) => {
              const catInfo = getCategoryInfo(producto.categoriaId);
              const colorCfg = getCategoryColorConfig(producto.categoriaId, catInfo.color);

              return (
                <div
                  key={producto.id}
                  onClick={() => onSelectProduct(producto)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProduct(producto);
                    }
                  }}
                  className="group bg-white dark:bg-neutral-900/90 rounded-2xl sm:rounded-3xl border border-neutral-200/80 dark:border-neutral-800 hover:border-orange-400 dark:hover:border-orange-500/70 hover:shadow-xl hover:shadow-orange-500/10 dark:hover:shadow-orange-950/40 hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col justify-between cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-orange-500/40 select-none relative"
                >
                  {/* Image & Badges - Increased height for bigger appetizing food view */}
                  <div className="relative h-48 sm:h-52 md:h-56 w-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <img
                      src={producto.imagenUrl}
                      alt={producto.nombre}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = '/images/logobutihouse.jpeg';
                      }}
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className={`backdrop-blur-md px-2.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-bold shadow-xs uppercase tracking-wider flex items-center gap-1 ${colorCfg.badge}`}>
                        {renderCategoryIcon(producto.categoriaId, catInfo.cat?.icono, 'w-3 h-3')}
                        <span>{catInfo.label}</span>
                      </span>
                      {producto.enPromocion && (
                        <span className="bg-gradient-to-r from-rose-600 to-orange-500 text-white px-2.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-black shadow-md flex items-center gap-1 uppercase tracking-wider animate-pulse">
                          <Flame className="w-3 h-3 fill-white shrink-0" />
                          <span>{(producto.promocionBadge || 'OFERTA').replace(/^🔥\s*/, '')}</span>
                        </span>
                      )}
                      {producto.destacado && !producto.enPromocion && (
                        <span className="bg-gradient-to-r from-orange-600 to-amber-500 text-white px-2.5 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-black shadow-md flex items-center gap-1 uppercase tracking-wider">
                          <Flame className="w-3 h-3 fill-white" />
                          Más Vendido
                        </span>
                      )}
                    </div>

                    {/* Price Tag Overlay */}
                    <div className="absolute bottom-3 right-3 bg-neutral-950/85 backdrop-blur-md text-white px-2.5 py-1 rounded-xl font-black text-xs sm:text-sm shadow-md group-hover:bg-orange-600 transition-colors flex items-center gap-1.5 border border-white/10">
                      {producto.enPromocion && producto.precioPromocional ? (
                        <>
                          <span className="text-rose-400 font-black">{formatCurrency(producto.precioPromocional)}</span>
                          <span className="line-through text-[10px] text-neutral-400 font-normal">{formatCurrency(producto.precioVenta)}</span>
                        </>
                      ) : (
                        <span>{formatCurrency(producto.precioVenta)}</span>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between space-y-2.5">
                  <div>
                    <h3 className="font-bold text-neutral-900 dark:text-white text-sm sm:text-base leading-snug group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                      {producto.nombre}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-1 leading-relaxed">
                      {producto.descripcion}
                    </p>
                  </div>

                  {/* Actions & Price */}
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                    <div>
                      {producto.enPromocion && producto.precioPromocional ? (
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-black uppercase text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-100 dark:border-rose-900/60 block">
                            Ahorras {formatCurrency(producto.precioVenta - producto.precioPromocional)}
                          </span>
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400">
                              {formatCurrency(producto.precioPromocional)}
                            </span>
                            <span className="text-xs text-neutral-400 dark:text-neutral-500 line-through font-bold">
                              {formatCurrency(producto.precioVenta)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <>
                          {producto.stockDisponible > 5 ? (
                            <span className="text-[11px] text-lime-700 dark:text-lime-400 font-bold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-lime-500 inline-block" />
                              En Brasa / Listo
                            </span>
                          ) : (
                            <span className="text-[11px] text-amber-700 dark:text-amber-400 font-bold block">
                              ¡Últimas {producto.stockDisponible} porciones!
                            </span>
                          )}
                          <span className="text-base sm:text-lg font-black text-neutral-900 dark:text-white">
                            {formatCurrency(producto.precioVenta)}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectProduct(producto);
                      }}
                      disabled={!isBusinessOpen}
                      className="flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 disabled:bg-neutral-200 dark:disabled:bg-neutral-800 disabled:text-neutral-400 dark:disabled:text-neutral-600 text-white text-xs sm:text-sm font-bold px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl shadow-md shadow-orange-600/20 disabled:shadow-none transition-all active:scale-95 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isBusinessOpen ? 'Pedir' : 'Cerrado'}</span>
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
          </div>
        )}
      </div>

    </div>
  );
};
