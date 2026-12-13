import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { EstadoPedido, Pedido } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import {
  X,
  Search,
  Clock,
  CheckCircle2,
  ChefHat,
  Bike,
  PackageCheck,
  XCircle,
  MessageCircle,
  MapPin,
  Store,
  Truck,
} from 'lucide-react';

interface OrderTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCode?: string;
}

const DOMICILIO_STEPS: { estado: EstadoPedido; label: string; icon: React.FC<{ className?: string }> }[] = [
  { estado: 'Pendiente', label: 'Pendiente de Confirmación', icon: Clock },
  { estado: 'Confirmado', label: 'Confirmado por Cocina', icon: CheckCircle2 },
  { estado: 'En preparación', label: 'En Preparación', icon: ChefHat },
  { estado: 'En camino', label: 'En Camino a tu Destino', icon: Bike },
  { estado: 'Entregado', label: 'Entregado con Éxito', icon: PackageCheck },
];

const RECOGIDA_STEPS: { estado: EstadoPedido; label: string; icon: React.FC<{ className?: string }> }[] = [
  { estado: 'Pendiente', label: 'Pendiente de Confirmación', icon: Clock },
  { estado: 'Confirmado', label: 'Confirmado por Cocina', icon: CheckCircle2 },
  { estado: 'En preparación', label: 'En Preparación', icon: ChefHat },
  { estado: 'Entregado', label: 'Listo / Retirado en Local', icon: PackageCheck },
];

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  isOpen,
  onClose,
  initialCode = '',
}) => {
  const { orders, businessConfig, fetchOrderByCode } = useApp();
  const [searchCode, setSearchCode] = useState(initialCode);
  const [searched, setSearched] = useState(Boolean(initialCode));
  const [isSearchingOnline, setIsSearchingOnline] = useState(false);
  const [remoteOrder, setRemoteOrder] = useState<Pedido | null>(null);

  const localOrder = orders.find(
    (o) => o.codigoPedido.toLowerCase() === searchCode.trim().toLowerCase()
  );
  const currentOrder = localOrder || remoteOrder;

  const handleSearch = async (codeToQuery?: string) => {
    const code = (codeToQuery || searchCode).trim();
    if (!code) return;
    setSearched(true);

    const matchLocal = orders.find(
      (o) => o.codigoPedido.toLowerCase() === code.toLowerCase()
    );
    if (matchLocal) {
      setRemoteOrder(matchLocal);
      return;
    }

    setIsSearchingOnline(true);
    try {
      const order = await fetchOrderByCode(code);
      setRemoteOrder(order);
    } catch (err) {
      console.warn('Error fetching order online:', err);
      setRemoteOrder(null);
    } finally {
      setIsSearchingOnline(false);
    }
  };

  useEffect(() => {
    if (initialCode && initialCode.trim()) {
      setSearchCode(initialCode);
      handleSearch(initialCode);
    }
  }, [initialCode]);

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

  const isPickup = currentOrder?.tipoEntrega === 'recogida' || currentOrder?.tipoEntrega === 'recoger';
  const orderSteps = isPickup ? RECOGIDA_STEPS : DOMICILIO_STEPS;

  const getStepIndex = (estado: EstadoPedido): number => {
    if (isPickup) {
      switch (estado) {
        case 'Pendiente':
          return 0;
        case 'Confirmado':
          return 1;
        case 'En preparación':
          return 2;
        case 'Entregado':
          return 3;
        case 'Cancelado':
          return -1;
        default:
          return 0;
      }
    } else {
      switch (estado) {
        case 'Pendiente':
          return 0;
        case 'Confirmado':
          return 1;
        case 'En preparación':
          return 2;
        case 'En camino':
          return 3;
        case 'Entregado':
          return 4;
        case 'Cancelado':
          return -1;
      }
    }
  };

  const currentStepIdx = currentOrder ? getStepIndex(currentOrder.estado) : 0;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-8 bg-neutral-950/75 backdrop-blur-xs overscroll-none touch-none app-modal-overlay animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative m-auto w-full max-w-lg md:max-w-xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[85vh] max-h-[85dvh] md:max-h-[580px] flex flex-col animate-in zoom-in-95 duration-200 border border-neutral-100 touch-auto"
      >
        
        {/* Header */}
        <div className="p-3.5 sm:p-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/90 shrink-0">
          <div>
            <h3 className="font-bold text-neutral-900 text-sm sm:text-lg leading-tight">
              Consultar Estado del Pedido
            </h3>
            <p className="text-[11px] sm:text-xs text-neutral-500">
              Ingresa el código que recibiste al finalizar tu compra
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white border border-neutral-200 text-neutral-500 hover:text-neutral-900 flex items-center justify-center transition-colors shrink-0 ml-2"
            title="Cerrar rastreo"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="overflow-y-auto flex-1 min-h-0 p-5 sm:p-6 space-y-5">
          
          {/* Search Box */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSearch();
                }}
                placeholder="Ejemplo: #PED-1001"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-neutral-200 focus:outline-hidden focus:border-orange-500 font-mono font-bold uppercase"
              />
            </div>
            <button
              type="button"
              disabled={isSearchingOnline}
              onClick={() => handleSearch()}
              className="bg-orange-600 hover:bg-orange-700 active:bg-orange-800 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              {isSearchingOnline ? (
                <span>Buscando...</span>
              ) : (
                <span>Consultar</span>
              )}
            </button>
          </div>

          {/* Format Example / Help */}
          <div className="flex items-center gap-2 text-xs text-neutral-500 bg-neutral-50 px-3 py-2 rounded-xl border border-neutral-100">
            <span className="font-medium text-neutral-600">Ejemplo de formato:</span>
            <span className="font-mono font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded border border-orange-200">#PED-1234</span>
            <span className="text-[11px] text-neutral-400 hidden sm:inline">(lo encuentras en el resumen de tu compra o WhatsApp)</span>
          </div>

          {/* Results */}
          {searched && (
            <div>
              {isSearchingOnline ? (
                <div className="p-8 text-center bg-neutral-50 rounded-2xl border border-neutral-200 space-y-2">
                  <div className="w-6 h-6 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-neutral-600 font-medium">Buscando tu pedido en el sistema...</p>
                </div>
              ) : !currentOrder ? (
                <div className="p-6 text-center bg-neutral-50 rounded-2xl border border-neutral-200 space-y-2">
                  <XCircle className="w-10 h-10 text-neutral-400 mx-auto" />
                  <h4 className="font-bold text-neutral-800 text-sm">
                    No encontramos el pedido &quot;{searchCode}&quot;
                  </h4>
                  <p className="text-xs text-neutral-500">
                    Verifica que el código coincida con el número generado (incluyendo el prefijo #PED-).
                  </p>
                </div>
              ) : (
                <div className="space-y-6 animate-in fade-in">
                  
                  {/* Order Overview Header */}
                  <div className={`p-4 rounded-2xl flex items-center justify-between border ${
                    currentOrder.estado === 'Entregado'
                      ? 'bg-emerald-50/80 border-emerald-200'
                      : currentOrder.estado === 'Cancelado'
                      ? 'bg-rose-50/80 border-rose-200'
                      : 'bg-orange-50/70 border-orange-200/80'
                  }`}>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-neutral-900 font-mono font-bold block">
                          {currentOrder.codigoPedido}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            currentOrder.estado === 'Entregado'
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                              : currentOrder.estado === 'Cancelado'
                              ? 'bg-rose-100 text-rose-800 border-rose-200'
                              : 'bg-orange-100 text-orange-800 border-orange-200'
                          }`}
                        >
                          {currentOrder.estado}
                        </span>
                      </div>
                      <span className="text-xs text-neutral-600 block mt-0.5">
                        Cliente: <strong>{currentOrder.cliente.nombreCompleto}</strong>
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-black text-neutral-900 block">
                        {formatCurrency(currentOrder.total)}
                      </span>
                      <span className="text-[11px] text-neutral-500">
                        {currentOrder.tipoEntrega === 'domicilio' ? '🛵 Domicilio' : '🛍️ Para recoger'}
                      </span>
                    </div>
                  </div>

                  {/* Delivery / Pickup & Waiting Time Card */}
                  <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-xl space-y-1.5 text-xs">
                    {currentOrder.tipoEntrega === 'recoger' ? (
                      <div className="flex items-start gap-2.5 text-neutral-800">
                        <Store className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block">Punto de Recogida:</span>
                          <span className="text-neutral-600 block">
                            📍 {businessConfig?.direccionNegocio || 'Calle 6 sur #15-34 Barrio san francisco'}
                          </span>
                          <span className="text-orange-700 font-bold block text-[11px] mt-0.5">
                            ⏱️ Tiempo estimado: {businessConfig?.tiempoEsperaRecogida || '15 - 25 min'} tras confirmación
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5 text-neutral-800">
                        <Truck className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block">Dirección de Entrega:</span>
                          <span className="text-neutral-600 block">
                            📍 {currentOrder.cliente.direccion || 'Dirección registrada'}
                          </span>
                          <span className="text-orange-700 font-bold block text-[11px] mt-0.5">
                            ⏱️ Tiempo de despacho estimado: {businessConfig?.tiempoEsperaDomicilio || '30 - 45 min'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Cancelled State Alert */}
                  {currentOrder.estado === 'Cancelado' ? (
                    <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800">
                      <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
                      <div>
                        <h4 className="font-bold text-sm">Este pedido fue cancelado</h4>
                        <p className="text-xs text-rose-700">
                          Si tienes dudas, contáctanos directamente a nuestro WhatsApp oficial.
                        </p>
                      </div>
                    </div>
                  ) : (
                    /* Timeline Steps (RF-10) */
                    <div className="space-y-4 pt-1">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">
                          Línea de Tiempo del Pedido
                        </h4>
                        {currentOrder.estado === 'Entregado' && (
                          <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Completado</span>
                          </span>
                        )}
                      </div>

                      <div className={`space-y-3 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 ${
                        currentOrder.estado === 'Entregado' ? 'before:bg-emerald-300' : 'before:bg-neutral-200'
                      }`}>
                        {orderSteps.map((step, idx) => {
                          const Icon = step.icon;
                          const isDeliveredOrder = currentOrder.estado === 'Entregado';
                          const isPast = idx < currentStepIdx;
                          const isCurrent = idx === currentStepIdx;

                          // Determinar estilos del icono según si está completado, en proceso (naranja) o final entregado (verde)
                          let circleStyle = 'bg-neutral-100 text-neutral-400';
                          let titleStyle = 'text-neutral-400';
                          let subtitleText: string | null = null;
                          let subtitleStyle = '';

                          if (isDeliveredOrder) {
                            // Todo el flujo finalizado: todos en verde
                            if (idx === orderSteps.length - 1) {
                              circleStyle = 'bg-emerald-600 text-white ring-4 ring-emerald-100 shadow-sm';
                              titleStyle = 'text-emerald-800 font-bold';
                              subtitleText = '• ¡Pedido entregado con éxito!';
                              subtitleStyle = 'text-emerald-600 font-semibold';
                            } else {
                              circleStyle = 'bg-emerald-500 text-white';
                              titleStyle = 'text-neutral-800 font-medium';
                            }
                          } else {
                            // En flujo activo
                            if (isCurrent) {
                              circleStyle = 'bg-orange-500 text-white ring-4 ring-orange-100 shadow-sm animate-pulse';
                              titleStyle = 'text-orange-600 font-bold';
                              subtitleText = '• Estado actual en proceso';
                              subtitleStyle = 'text-orange-700 font-medium';
                            } else if (isPast) {
                              circleStyle = 'bg-emerald-500 text-white';
                              titleStyle = 'text-neutral-900 font-medium';
                            } else {
                              circleStyle = 'bg-neutral-100 text-neutral-400';
                              titleStyle = 'text-neutral-400';
                            }
                          }

                          return (
                            <div key={step.estado} className="flex items-center gap-3.5 relative">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${circleStyle}`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex-1">
                                <span className={`text-xs sm:text-sm block ${titleStyle}`}>
                                  {step.label}
                                </span>
                                {subtitleText && (
                                  <span className={`text-[11px] block ${subtitleStyle}`}>
                                    {subtitleText}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* WhatsApp Support Button */}
                  <div className="pt-2 border-t border-neutral-100">
                    <a
                      href={`https://wa.me/${businessConfig.telefonoWhatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                        `Hola, tengo una pregunta sobre mi pedido ${currentOrder.codigoPedido}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center gap-2 bg-neutral-100 hover:bg-neutral-200/80 text-neutral-800 font-bold py-2.5 rounded-xl text-xs transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-600" />
                      <span>Contactar al Restaurante por WhatsApp</span>
                    </a>
                  </div>

                </div>
              )}
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
