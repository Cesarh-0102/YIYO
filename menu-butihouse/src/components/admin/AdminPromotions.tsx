import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Promocion, Producto } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import {
  Tag,
  Plus,
  Flame,
  Percent,
  Sparkles,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Edit3,
  Power,
  TrendingDown,
  Clock,
  Search,
  Eye,
  ArrowRight,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';

export const AdminPromotions: React.FC = () => {
  const { products, promotions, savePromotion, deletePromotion, togglePromotionStatus } = useApp();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<Promocion | null>(null);
  const [deletingPromoId, setDeletingPromoId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [badgeTexto, setBadgeTexto] = useState('🔥 OFERTA ESPECIAL');
  const [precioPromocional, setPrecioPromocional] = useState<number | ''>('');
  const [descuentoPorcentaje, setDescuentoPorcentaje] = useState<number | ''>('');
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [activo, setActivo] = useState(true);
  const [bannerUrl, setBannerUrl] = useState('');

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  // Recalculate discount percentage or promotional price dynamically
  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      if (!titulo) setTitulo(`Promo Especial ${prod.nombre}`);
      if (!descripcion) setDescripcion(`Aprovecha este descuento exclusivo por tiempo limitado en ${prod.nombre}.`);
      if (!bannerUrl) setBannerUrl(prod.imagenUrl);
      if (typeof precioPromocional === 'number' && prod.precioVenta > 0) {
        const pct = Math.round(((prod.precioVenta - precioPromocional) / prod.precioVenta) * 100);
        setDescuentoPorcentaje(Math.max(0, pct));
      }
    }
  };

  const handlePriceChange = (val: number | '') => {
    setPrecioPromocional(val);
    if (typeof val === 'number' && selectedProduct && selectedProduct.precioVenta > 0) {
      const pct = Math.round(((selectedProduct.precioVenta - val) / selectedProduct.precioVenta) * 100);
      setDescuentoPorcentaje(Math.max(0, pct));
    }
  };

  const handlePercentChange = (pct: number | '') => {
    setDescuentoPorcentaje(pct);
    if (typeof pct === 'number' && selectedProduct && selectedProduct.precioVenta > 0) {
      const calculatedPrice = Math.round((selectedProduct.precioVenta * (1 - pct / 100)) / 500) * 500;
      setPrecioPromocional(calculatedPrice);
    }
  };

  const openCreateModal = () => {
    setEditingPromo(null);
    const firstProduct = products[0];
    setSelectedProductId(firstProduct ? firstProduct.id : '');
    setTitulo(firstProduct ? `Super Promo: ${firstProduct.nombre}` : 'Promoción del Día');
    setDescripcion('Descuento especial directo en tu pedido.');
    setBadgeTexto('🔥 20% OFF');
    const defaultPrice = firstProduct ? Math.round((firstProduct.precioVenta * 0.8) / 500) * 500 : 10000;
    setPrecioPromocional(defaultPrice);
    setDescuentoPorcentaje(20);
    setFechaInicio(new Date().toISOString().split('T')[0]);
    setFechaFin('');
    setActivo(true);
    setBannerUrl(firstProduct ? firstProduct.imagenUrl : '');
    setIsModalOpen(true);
  };

  const openEditModal = (promo: Promocion) => {
    setEditingPromo(promo);
    setSelectedProductId(promo.productoId);
    setTitulo(promo.titulo);
    setDescripcion(promo.descripcion || '');
    setBadgeTexto(promo.badgeTexto || '🔥 OFERTA');
    setPrecioPromocional(promo.precioPromocional);
    setDescuentoPorcentaje(promo.descuentoPorcentaje || 0);
    setFechaInicio(promo.fechaInicio || '');
    setFechaFin(promo.fechaFin || '');
    setActivo(promo.activo);
    setBannerUrl(promo.bannerUrl || promo.bannerImagenUrl || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || typeof precioPromocional !== 'number' || precioPromocional <= 0) return;

    const discountPct = typeof descuentoPorcentaje === 'number' && descuentoPorcentaje > 0
      ? descuentoPorcentaje
      : Math.round(((selectedProduct.precioVenta - precioPromocional) / (selectedProduct.precioVenta || 1)) * 100);

    const promoData: Promocion = {
      id: editingPromo ? editingPromo.id : `promo-${Date.now()}`,
      productoId: selectedProduct.id,
      titulo: titulo.trim() || `Promo ${selectedProduct.nombre}`,
      descripcion: descripcion.trim(),
      precioOriginal: selectedProduct.precioVenta,
      precioPromocional: precioPromocional,
      descuentoPorcentaje: Math.max(1, discountPct),
      badgeTexto: badgeTexto.trim() || '🔥 OFERTA',
      activo,
      fechaInicio: fechaInicio || undefined,
      fechaFin: fechaFin || undefined,
      bannerUrl: bannerUrl || selectedProduct.imagenUrl,
    };

    savePromotion(promoData);
    setIsModalOpen(false);
  };

  const filteredPromotions = (promotions || []).filter((p) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const prod = products.find((pr) => pr.id === p.productoId);
    return (
      p.titulo.toLowerCase().includes(term) ||
      (prod && prod.nombre.toLowerCase().includes(term)) ||
      (p.badgeTexto && p.badgeTexto.toLowerCase().includes(term))
    );
  });

  const activeCount = promotions.filter((p) => p.activo).length;

  return (
    <div className="space-y-6">
      {/* Header & Stats Banner */}
      <div className="bg-gradient-to-br from-rose-900 via-neutral-900 to-amber-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-rose-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-xs font-black tracking-wider uppercase">
              <Flame className="w-3.5 h-3.5 fill-rose-400" />
              <span>Centro de Promociones & Descuentos</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Gestiona tus Ofertas y Platos en Promoción
            </h1>
            <p className="text-sm text-neutral-300 max-w-xl leading-relaxed">
              Define descuentos, combos y precios especiales. Los clientes verán los precios rebajados de inmediato con insignias llamativas en el menú web.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-center">
              <span className="text-xs text-neutral-400 block font-medium">Promociones Activas</span>
              <span className="text-xl font-black text-emerald-400">{activeCount} / {promotions.length}</span>
            </div>
            <button
              onClick={openCreateModal}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-500 hover:to-orange-400 text-white font-black text-sm shadow-lg shadow-rose-600/30 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Crear Nueva Promoción</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-neutral-200 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por plato, título de oferta o insignia..."
            className="w-full pl-10 pr-4 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs sm:text-sm text-neutral-800 placeholder-neutral-400 focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:bg-white transition-all"
          />
        </div>
        <span className="text-xs font-bold text-neutral-500">
          Mostrando {filteredPromotions.length} promociones
        </span>
      </div>

      {/* Promotions Grid */}
      {filteredPromotions.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-neutral-300 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
            <Tag className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-black text-neutral-900 text-lg">No hay promociones configuradas</h3>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto mt-1">
              Crea tu primera oferta para impulsar las ventas de los platos más populares o destacar los combos del día.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="px-6 py-2.5 rounded-xl bg-neutral-900 hover:bg-black text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Crear Primera Promoción</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPromotions.map((promo) => {
            const prod = products.find((p) => p.id === promo.productoId);
            const ahorro = Math.max(0, (promo.precioOriginal || (prod ? prod.precioVenta : 0)) - promo.precioPromocional);

            return (
              <div
                key={promo.id}
                className={`bg-white rounded-3xl border transition-all duration-300 overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md ${
                  promo.activo ? 'border-neutral-200' : 'border-neutral-200 opacity-70 bg-neutral-50/50'
                }`}
              >
                <div>
                  {/* Image & Badges */}
                  <div className="relative h-44 w-full bg-neutral-900 overflow-hidden">
                    <img
                      src={promo.bannerUrl || (prod ? prod.imagenUrl : '/images/portada.webp')}
                      alt={promo.titulo}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                    {/* Top Status & Badge */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-rose-600 text-white shadow-md flex items-center gap-1 uppercase tracking-wider">
                        {promo.badgeTexto || '🔥 OFERTA'}
                      </span>

                      <button
                        type="button"
                        onClick={() => togglePromotionStatus(promo.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-black transition-all flex items-center gap-1 cursor-pointer ${
                          promo.activo
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : 'bg-neutral-800 text-neutral-300'
                        }`}
                        title={promo.activo ? 'Pausar promoción' : 'Activar promoción'}
                      >
                        <Power className="w-3 h-3" />
                        <span>{promo.activo ? 'Activa' : 'Pausada'}</span>
                      </button>
                    </div>

                    {/* Bottom Discount Pill */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                      <div className="bg-emerald-500/90 backdrop-blur-xs text-white px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1 shadow-md">
                        <TrendingDown className="w-3.5 h-3.5" />
                        <span>-{promo.descuentoPorcentaje}% OFF</span>
                      </div>
                      <span className="text-[11px] font-bold text-neutral-300 bg-neutral-900/80 px-2 py-0.5 rounded-md">
                        Ahorro: {formatCurrency(ahorro)}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-wider text-rose-600 block">
                        {prod ? prod.nombre : 'Plato asignado'}
                      </span>
                      <h3 className="text-base font-black text-neutral-900 leading-snug">
                        {promo.titulo}
                      </h3>
                      {promo.descripcion && (
                        <p className="text-xs text-neutral-500 line-clamp-2 mt-1 leading-relaxed">
                          {promo.descripcion}
                        </p>
                      )}
                    </div>

                    {/* Price Comparison Card */}
                    <div className="bg-neutral-50 p-3 rounded-2xl border border-neutral-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-neutral-400 block">Precio Normal</span>
                        <span className="text-xs font-bold text-neutral-400 line-through">
                          {formatCurrency(promo.precioOriginal || (prod ? prod.precioVenta : 0))}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-neutral-300" />
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-bold text-rose-600 block">Precio Promo</span>
                        <span className="text-lg font-black text-rose-600">
                          {formatCurrency(promo.precioPromocional)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="p-4 bg-neutral-50/70 border-t border-neutral-100 flex flex-col gap-2">
                  {deletingPromoId === promo.id ? (
                    <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between gap-2 animate-in fade-in duration-150">
                      <span className="text-xs font-bold text-rose-900">¿Eliminar esta promoción?</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deletePromotion(promo.id);
                            setDeletingPromoId(null);
                          }}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                          Sí, Eliminar
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPromoId(null)}
                          className="px-2.5 py-1 bg-white hover:bg-neutral-100 text-neutral-700 rounded-lg text-xs font-bold border border-neutral-200 transition-all cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-neutral-400 font-medium">
                        {promo.fechaFin ? `Hasta ${promo.fechaFin}` : 'Indefinida'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(promo)}
                          className="p-2 rounded-xl text-neutral-600 hover:text-neutral-900 hover:bg-neutral-200/80 transition-colors cursor-pointer"
                          title="Editar promoción"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingPromoId(promo.id)}
                          className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Eliminar promoción"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Promotion Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/75 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-neutral-100 overflow-hidden max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/60">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 text-white flex items-center justify-center shadow-md">
                  <Flame className="w-5 h-5 fill-white" />
                </div>
                <div>
                  <h3 className="font-black text-neutral-900 text-base">
                    {editingPromo ? 'Editar Promoción' : 'Nueva Promoción Especial'}
                  </h3>
                  <p className="text-xs text-neutral-500">Configura el precio rebajado y los distintivos visuales</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              
              {/* Product Selector */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  Seleccionar Plato del Catálogo *
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs sm:text-sm font-bold text-neutral-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:bg-white"
                >
                  <option value="" disabled>Selecciona un plato...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} — Precio actual: {formatCurrency(p.precioVenta)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Title & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                    Título de la Promoción *
                  </label>
                  <input
                    type="text"
                    value={titulo}
                    onChange={(e) => setTitulo(e.target.value)}
                    required
                    placeholder="Ej. Combo del Día Soledeño"
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs sm:text-sm text-neutral-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                    Texto de la Insignia (Badge) *
                  </label>
                  <input
                    type="text"
                    value={badgeTexto}
                    onChange={(e) => setBadgeTexto(e.target.value)}
                    required
                    placeholder="Ej. 🔥 25% OFF, COMBO HOY"
                    className="w-full px-3.5 py-2.5 bg-neutral-50 border border-neutral-200 rounded-xl text-xs sm:text-sm font-bold text-rose-600 focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Price Calculation Controls */}
              <div className="bg-rose-50/60 p-4 rounded-2xl border border-rose-100 space-y-3">
                <span className="text-xs font-black text-rose-900 uppercase tracking-wider block">
                  Cálculo de Precios y Descuento
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Precio Promocional ($ COP) *
                    </label>
                    <input
                      type="number"
                      value={precioPromocional}
                      onChange={(e) => handlePriceChange(e.target.value ? Number(e.target.value) : '')}
                      required
                      min="1000"
                      step="500"
                      placeholder="Ej. 12000"
                      className="w-full px-3.5 py-2.5 bg-white border border-rose-200 rounded-xl text-sm font-black text-rose-600 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      % de Descuento Directo
                    </label>
                    <input
                      type="number"
                      value={descuentoPorcentaje}
                      onChange={(e) => handlePercentChange(e.target.value ? Number(e.target.value) : '')}
                      min="1"
                      max="90"
                      placeholder="Ej. 20"
                      className="w-full px-3.5 py-2.5 bg-white border border-rose-200 rounded-xl text-sm font-black text-neutral-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500"
                    />
                  </div>
                </div>

                {selectedProduct && typeof precioPromocional === 'number' && (
                  <div className="flex items-center justify-between text-xs font-bold text-rose-800 pt-1 border-t border-rose-200/60">
                    <span>Precio Regular: {formatCurrency(selectedProduct.precioVenta)}</span>
                    <span className="bg-rose-200/80 px-2 py-0.5 rounded-md">
                      El cliente ahorra: {formatCurrency(Math.max(0, selectedProduct.precioVenta - precioPromocional))}
                    </span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  Descripción / Beneficio de la Promoción
                </label>
                <textarea
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  rows={2}
                  placeholder="Ej. Incluye porción doble de butifarra y bollo de cortesía por tiempo limitado."
                  className="w-full px-3.5 py-2 bg-neutral-50 border border-neutral-200 rounded-xl text-xs text-neutral-900 focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:bg-white resize-none"
                />
              </div>

              {/* Status Switch */}
              <div className="flex items-center justify-between p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200">
                <div>
                  <span className="text-xs font-bold text-neutral-900 block">Promoción Activa en Catálogo</span>
                  <span className="text-[11px] text-neutral-500">Los clientes verán la oferta inmediatamente</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActivo(!activo)}
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
                    activo ? 'bg-emerald-500 justify-end' : 'bg-neutral-300 justify-start'
                  }`}
                >
                  <div className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </button>
              </div>

              {/* Modal Actions */}
              <div className="pt-3 border-t border-neutral-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 text-neutral-600 hover:bg-neutral-100 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-rose-600 to-orange-500 hover:from-rose-500 hover:to-orange-400 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer"
                >
                  {editingPromo ? 'Guardar Cambios' : 'Publicar Promoción'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
