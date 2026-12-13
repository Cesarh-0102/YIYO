import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AlertaCostoSugerencia, InsumoInventario, Producto } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Sparkles,
  Calculator,
  DollarSign,
  Layers,
  History,
  ShieldCheck,
  Check,
  X,
  HelpCircle,
  RefreshCw,
  Zap,
} from 'lucide-react';

export const AdminCostAlerts: React.FC = () => {
  const {
    products,
    inventory,
    costAlerts,
    acceptCostAlert,
    dismissCostAlert,
    checkCostImpactAndSuggestPrices,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'pendientes' | 'simulador' | 'historial'>('pendientes');
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});
  const [successToast, setSuccessToast] = useState<string | null>(null);

  // Simulator State
  const [simInsumoId, setSimInsumoId] = useState<string>('');
  const [simNewCost, setSimNewCost] = useState<number | ''>('');

  const pendingAlerts = (costAlerts || []).filter((a) => a.estado === 'pendiente');
  const resolvedAlerts = (costAlerts || []).filter((a) => a.estado !== 'pendiente');

  const showToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  const handleAccept = (alert: AlertaCostoSugerencia) => {
    const custom = customPrices[alert.id];
    acceptCostAlert(alert.id, custom);
    showToast(`✅ Precio actualizado con éxito para ${alert.productoNombre} a ${formatCurrency(custom || alert.precioSugerido)} COP`);
  };

  const handleDismiss = (alert: AlertaCostoSugerencia) => {
    dismissCostAlert(alert.id);
    showToast(`ℹ️ Alerta descartada. Se mantuvo el precio actual de ${alert.productoNombre}`);
  };

  // Run a manual simulation
  const handleRunSimulation = (e: React.FormEvent) => {
    e.preventDefault();
    const insumo = inventory.find((i) => i.id === simInsumoId);
    if (!insumo || typeof simNewCost !== 'number' || simNewCost <= insumo.costoUnitario) return;

    checkCostImpactAndSuggestPrices({ ...insumo, costoUnitario: simNewCost }, insumo.costoUnitario);
    setActiveSubTab('pendientes');
    showToast(`⚡ Simulación ejecutada para ${insumo.nombre}. Se generaron nuevas sugerencias de precios.`);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-neutral-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-neutral-700 flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300">
          <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
          <span className="text-xs sm:text-sm font-bold">{successToast}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-br from-amber-900 via-neutral-900 to-orange-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-amber-500/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-black tracking-wider uppercase">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Protección de Márgenes & Sugerencia de Precios</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
              Alertas de Variación de Costos de Insumos
            </h1>
            <p className="text-sm text-neutral-300 max-w-xl leading-relaxed">
              Si la butifarra, el bollo o el queso suben de precio, el sistema calcula automáticamente el impacto en la receta y te sugiere el nuevo precio de venta para mantener tus ganancias.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-white/10 text-center">
              <span className="text-xs text-neutral-400 block font-medium">Alertas Pendientes</span>
              <span className="text-2xl font-black text-amber-400">{pendingAlerts.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Subtabs */}
      <div className="flex items-center gap-2 border-b border-neutral-200 pb-3">
        <button
          onClick={() => setActiveSubTab('pendientes')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeSubTab === 'pendientes'
              ? 'bg-neutral-900 text-white shadow-xs'
              : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-500" />
          <span>Alertas Pendientes</span>
          {pendingAlerts.length > 0 && (
            <span className="w-5 h-5 rounded-full bg-amber-500 text-neutral-950 text-[10px] font-black flex items-center justify-center">
              {pendingAlerts.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('simulador')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeSubTab === 'simulador'
              ? 'bg-neutral-900 text-white shadow-xs'
              : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <Calculator className="w-4 h-4 text-orange-500" />
          <span>Simulador de Impacto</span>
        </button>

        <button
          onClick={() => setActiveSubTab('historial')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
            activeSubTab === 'historial'
              ? 'bg-neutral-900 text-white shadow-xs'
              : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          <History className="w-4 h-4 text-blue-500" />
          <span>Historial Resuelto ({resolvedAlerts.length})</span>
        </button>
      </div>

      {/* Tab: Pendientes */}
      {activeSubTab === 'pendientes' && (
        <div className="space-y-4">
          {pendingAlerts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-neutral-200 p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h3 className="font-black text-neutral-900 text-lg">Tus márgenes de ganancia están protegidos</h3>
                <p className="text-xs sm:text-sm text-neutral-500 max-w-md mx-auto mt-1">
                  No hay aumentos de costos de insumos pendientes de revisión. Cuando modifiques el costo de una materia prima en el inventario, las sugerencias aparecerán aquí automáticamente.
                </p>
              </div>
              <button
                onClick={() => setActiveSubTab('simulador')}
                className="px-5 py-2.5 rounded-xl bg-neutral-900 text-white font-bold text-xs shadow-md transition-all inline-flex items-center gap-2 cursor-pointer hover:bg-black"
              >
                <Zap className="w-4 h-4 text-amber-400" />
                <span>Probar con el Simulador de Costos</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5">
              {pendingAlerts.map((alert) => {
                const prod = products.find((p) => p.id === alert.productoId);
                const currentInputValue = customPrices[alert.id] !== undefined
                  ? customPrices[alert.id]
                  : alert.precioSugerido;

                const expectedMarginWithSuggested = Math.round(
                  ((currentInputValue - alert.costoPlatoNuevo) / currentInputValue) * 100
                );

                return (
                  <div
                    key={alert.id}
                    className="bg-white rounded-3xl border-2 border-amber-300 shadow-md p-5 sm:p-7 space-y-5 relative overflow-hidden"
                  >
                    {/* Top alert badge & timestamp */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-black">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                            Aumento Detectado en Insumo
                          </span>
                          <h3 className="text-base sm:text-lg font-black text-neutral-900 mt-0.5">
                            {alert.insumoNombre}: Subió de {formatCurrency(alert.costoInsumoAnterior)} a {formatCurrency(alert.costoInsumoNuevo)} COP
                          </h3>
                        </div>
                      </div>

                      <span className="text-xs font-bold text-neutral-400">
                        {alert.fechaCreacion}
                      </span>
                    </div>

                    {/* Impact on Dish */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      
                      {/* Dish Card */}
                      <div className="bg-neutral-50 p-4 rounded-2xl border border-neutral-200/80 flex items-center gap-3">
                        <img
                          src={prod?.imagenUrl || '/images/logobutihouse.jpeg'}
                          alt={alert.productoNombre}
                          className="w-14 h-14 rounded-xl object-cover shrink-0 border border-neutral-200"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                            Plato Afectado
                          </span>
                          <h4 className="text-sm font-black text-neutral-900 truncate">
                            {alert.productoNombre}
                          </h4>
                          <span className="text-xs font-black text-neutral-700 block">
                            Venta actual: {formatCurrency(alert.precioVentaActual)}
                          </span>
                        </div>
                      </div>

                      {/* Production Cost Breakdown */}
                      <div className="bg-rose-50/70 p-4 rounded-2xl border border-rose-100 space-y-1">
                        <span className="text-[10px] font-black text-rose-700 uppercase tracking-wider block">
                          Costo de Producción (Escandallo)
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-neutral-500 line-through">
                            {formatCurrency(alert.costoPlatoAnterior)}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-rose-400" />
                          <span className="text-base font-black text-rose-700">
                            {formatCurrency(alert.costoPlatoNuevo)}
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-rose-600 block">
                          +{alert.porcentajeAumentoCosto}% costo de elaboración
                        </span>
                      </div>

                      {/* Profit Margin Drop Impact */}
                      <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-100 space-y-1">
                        <span className="text-[10px] font-black text-amber-800 uppercase tracking-wider block">
                          Margen de Ganancia
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-emerald-700">
                            {alert.margenAnteriorPorcentaje}% (Anterior)
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                          <span className="text-base font-black text-amber-800">
                            {alert.margenProyectadoSinAjuste}% (Si no ajustas)
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-amber-700 block">
                          Pierdes {(alert.margenAnteriorPorcentaje - alert.margenProyectadoSinAjuste).toFixed(1)}% de margen
                        </span>
                      </div>

                    </div>

                    {/* Smart Price Suggestion Box & Actions */}
                    <div className="bg-gradient-to-r from-neutral-900 to-neutral-800 text-white p-5 rounded-2xl border border-neutral-700 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                      
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
                          <span className="text-xs font-black text-amber-300 uppercase tracking-wider">
                            Sugerencia Automática de Precio
                          </span>
                        </div>
                        <p className="text-xs text-neutral-300 leading-relaxed">
                          Para conservar exactamente tu margen del <strong>{alert.margenAnteriorPorcentaje}%</strong>, el precio sugerido es <strong>{formatCurrency(alert.precioSugerido)} COP</strong>. Puedes editarlo a tu gusto antes de confirmar.
                        </p>
                      </div>

                      {/* Price input + Actions */}
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <div className="bg-white/10 p-2 rounded-xl border border-white/20 flex items-center gap-2">
                          <span className="text-xs font-bold text-neutral-300 pl-1">$</span>
                          <input
                            type="number"
                            step="500"
                            value={currentInputValue}
                            onChange={(e) =>
                              setCustomPrices({
                                ...customPrices,
                                [alert.id]: Number(e.target.value) || 0,
                              })
                            }
                            className="w-28 bg-white text-neutral-950 font-black text-sm px-2.5 py-1.5 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-400"
                          />
                          <span className="text-[11px] font-black text-emerald-400 pr-1">
                            {expectedMarginWithSuggested}% Margen
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAccept(alert)}
                          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black text-xs shadow-lg shadow-emerald-900/30 flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                          <span>Aceptar y Aplicar Precio</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDismiss(alert)}
                          className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-300 hover:text-white font-bold text-xs transition-colors cursor-pointer"
                          title="Mantener precio actual y absorber la subida de costo"
                        >
                          <span>Mantener Precio Actual</span>
                        </button>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab: Simulator */}
      {activeSubTab === 'simulador' && (
        <div className="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-black text-orange-600 uppercase tracking-wider">
              <Calculator className="w-4 h-4" />
              <span>Simulador de Escenarios de Costos</span>
            </div>
            <h3 className="text-xl font-black text-neutral-900">
              ¿Qué pasaría si un insumo sube de precio mañana?
            </h3>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-2xl">
              Selecciona un ingrediente de tu inventario y prueba un nuevo costo. El motor escaneará las recetas de todos tus platos y te mostrará el impacto en el margen y el precio sugerido de inmediato.
            </p>
          </div>

          <form onSubmit={handleRunSimulation} className="bg-neutral-50 p-5 rounded-2xl border border-neutral-200/80 space-y-4 max-w-xl">
            <div>
              <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                Selecciona el Insumo a Simular *
              </label>
              <select
                value={simInsumoId}
                onChange={(e) => {
                  setSimInsumoId(e.target.value);
                  const found = inventory.find((i) => i.id === e.target.value);
                  if (found) {
                    setSimNewCost(Math.round(found.costoUnitario * 1.2)); // +20% sample
                  }
                }}
                required
                className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-xs sm:text-sm font-bold text-neutral-900 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
              >
                <option value="" disabled>Selecciona un ingrediente...</option>
                {inventory.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.nombre} (Costo actual: {formatCurrency(i.costoUnitario)} COP / {i.unidadMedida})
                  </option>
                ))}
              </select>
            </div>

            {simInsumoId && (
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-1.5">
                  Nuevo Costo Simulado ($ COP) *
                </label>
                <input
                  type="number"
                  value={simNewCost}
                  onChange={(e) => setSimNewCost(e.target.value ? Number(e.target.value) : '')}
                  required
                  min="10"
                  step="50"
                  placeholder="Ej. 300"
                  className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-xl text-sm font-black text-amber-600 focus:outline-hidden focus:ring-2 focus:ring-amber-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={!simInsumoId || typeof simNewCost !== 'number'}
              className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 disabled:opacity-50 text-white font-black text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              <Zap className="w-4 h-4 fill-white" />
              <span>Ejecutar Simulación de Precios</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab: Historial */}
      {activeSubTab === 'historial' && (
        <div className="bg-white rounded-3xl border border-neutral-200 overflow-hidden shadow-xs">
          <div className="p-5 border-b border-neutral-100 flex items-center justify-between">
            <h3 className="font-black text-neutral-900 text-base">
              Historial de Decisiones de Precios
            </h3>
            <span className="text-xs font-bold text-neutral-400">
              {resolvedAlerts.length} resoluciones registradas
            </span>
          </div>

          {resolvedAlerts.length === 0 ? (
            <div className="p-12 text-center text-xs text-neutral-400">
              No hay registros históricos de decisiones de costos aún.
            </div>
          ) : (
            <div className="divide-y divide-neutral-100">
              {resolvedAlerts.map((h) => (
                <div key={h.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-neutral-50/70 transition-colors">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        h.estado === 'aceptada' || h.estado === 'ajustada_manual'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-neutral-100 text-neutral-600'
                      }`}>
                        {h.estado === 'aceptada'
                          ? 'Precio Sugerido Aplicado'
                          : h.estado === 'ajustada_manual'
                          ? 'Ajuste Manual Personalizado'
                          : 'Precio Mantenido (Descartada)'}
                      </span>
                      <span className="text-xs font-bold text-neutral-900">{h.productoNombre}</span>
                    </div>
                    <p className="text-xs text-neutral-500">
                      Insumo: <strong>{h.insumoNombre}</strong> subió a {formatCurrency(h.costoInsumoNuevo)} COP.
                      {h.precioFinalAplicado && (
                        <span> Precio final aplicado: <strong className="text-emerald-700">{formatCurrency(h.precioFinalAplicado)} COP</strong>.</span>
                      )}
                    </p>
                  </div>

                  <div className="text-right text-[11px] text-neutral-400 shrink-0">
                    <div>Resuelto por: <strong>{h.resueltoPor || 'Administrador'}</strong></div>
                    <div>{h.fechaResolucion || h.fechaCreacion}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
