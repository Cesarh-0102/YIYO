import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { TipoEntrega, MetodoPagoTipo, CanalTransferencia, Pedido } from '../../types';
import { formatCurrency, buildWhatsAppLink, checkBusinessOpenStatus } from '../../utils/formatters';
import { ButiHouseLogo } from '../common/ButiHouseLogo';
import confetti from 'canvas-confetti';
import {
  X,
  Check,
  CheckCircle2,
  Copy,
  Send,
  ArrowLeft,
  Truck,
  Store,
  CreditCard,
  Banknote,
  Building2,
  ShoppingBag,
  ExternalLink,
  Search,
  Lock,
  Clock,
  ChevronDown,
  ChevronUp,
  MapPin,
  AlertCircle,
} from 'lucide-react';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenTrackerWithCode: (code: string) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  onOpenTrackerWithCode,
}) => {
  const { cart, cartSubtotal, businessConfig, createOrder } = useApp();

  // Form states
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [tipoEntrega, setTipoEntrega] = useState<TipoEntrega>('recoger'); // Defaults to 'recoger'
  const [direccion, setDireccion] = useState('');
  const [notasCliente, setNotasCliente] = useState('');
  
  // Payment states
  const [metodoPago, setMetodoPago] = useState<MetodoPagoTipo>('efectivo');
  const [canalTransferencia, setCanalTransferencia] = useState<CanalTransferencia>('nequi');
  const [pagaConInput, setPagaConInput] = useState<string>('');

  // UI Flow states
  const [showOrderItemsPreview, setShowOrderItemsPreview] = useState(false);
  const [currentStep, setCurrentStep] = useState<'form' | 'success'>('form');
  const [completedOrder, setCompletedOrder] = useState<Pedido | null>(null);
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Business open/closed status calculation
  const businessStatus = checkBusinessOpenStatus(businessConfig);
  const isBusinessOpen = businessStatus.isOpen;

  // Lock scroll while modal is active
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

  // Reset steps and validation errors when modal opens
  useEffect(() => {
    if (isOpen) {
      setCurrentStep('form');
      setSubmitError(null);
      setErrors({});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const costoEnvio = tipoEntrega === 'domicilio' ? (businessConfig?.costoDomicilioBase ?? 5000) : 0;
  const totalPagar = cartSubtotal + costoEnvio;

  // Cash calculation
  const rawPagaConNum = parseInt(pagaConInput.replace(/[^0-9]/g, ''), 10);
  const pagaConNum = !isNaN(rawPagaConNum) && rawPagaConNum > 0 ? rawPagaConNum : undefined;
  const cambioCalculado = pagaConNum && pagaConNum >= totalPagar ? pagaConNum - totalPagar : 0;

  // Quick cash suggestion pills
  const getQuickCashOptions = (total: number) => {
    const list: number[] = [total];
    const round10k = Math.ceil(total / 10000) * 10000;
    if (round10k > total && !list.includes(round10k)) list.push(round10k);
    const round20k = Math.ceil(total / 20000) * 20000;
    if (round20k > total && !list.includes(round20k)) list.push(round20k);
    const round50k = Math.ceil(total / 50000) * 50000;
    if (round50k > total && !list.includes(round50k)) list.push(round50k);
    const round100k = Math.ceil(total / 100000) * 100000;
    if (round100k > total && !list.includes(round100k)) list.push(round100k);
    return list.slice(0, 4);
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNumber(label);
    setTimeout(() => setCopiedNumber(null), 2500);
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!nombreCompleto.trim()) {
      newErrors.nombreCompleto = 'Ingresa el nombre de quien recibe o recoge.';
    }
    if (!telefono.trim() || telefono.length < 7) {
      newErrors.telefono = 'Ingresa un número telefónico o WhatsApp válido.';
    }
    if (tipoEntrega === 'domicilio' && !direccion.trim()) {
      newErrors.direccion = 'La dirección de entrega es obligatoria para domicilios.';
    }
    if (metodoPago === 'efectivo' && pagaConNum && pagaConNum < totalPagar) {
      newErrors.pagaCon = `El valor a pagar debe ser mínimo ${formatCurrency(totalPagar)}.`;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirmAndSend = (e?: React.FormEvent) => {
    if (e && e.preventDefault) e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) {
      return;
    }

    try {
      setIsSubmitting(true);

      const finalAddress =
        tipoEntrega === 'domicilio'
          ? direccion.trim()
          : `Recoger en local (${businessConfig?.nombreNegocio || 'Buti House'} - ${businessConfig?.direccionNegocio || 'Calle 6 sur #15-34 Barrio san francisco'})`;

      // 1. Guardar en base de datos en estado "Pendiente"
      const newOrder = createOrder({
        cliente: {
          nombreCompleto: nombreCompleto.trim(),
          email: email.trim() || 'cliente@whatsapp.com',
          telefono: telefono.trim(),
          direccion: finalAddress,
        },
        tipoEntrega,
        metodoPago,
        canalTransferencia: metodoPago === 'transferencia' ? canalTransferencia : undefined,
        notasCliente: notasCliente.trim() || undefined,
        pagaCon: metodoPago === 'efectivo' ? pagaConNum : undefined,
        cambio: metodoPago === 'efectivo' ? cambioCalculado : undefined,
      });

      setCompletedOrder(newOrder);
      setCurrentStep('success');

      // Efecto de celebración con confeti en colores Buti House
      try {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#EA580C', '#F97316', '#F59E0B', '#18181B', '#BEF264'],
        });
      } catch {
        // Safe fallback
      }

      // 2. Abrir WhatsApp con el mensaje estructurado prellenado
      try {
        const waUrl = buildWhatsAppLink(
          businessConfig?.telefonoWhatsapp || '573001234567',
          newOrder,
          businessConfig?.nombreNegocio || 'Buti House'
        );
        window.open(waUrl, '_blank', 'noopener,noreferrer');
      } catch (waErr) {
        console.warn('Notice opening WhatsApp link:', waErr);
      }
    } catch (err: any) {
      console.error('Error completing order:', err);
      setSubmitError(err?.message || 'Ocurrió un error al procesar tu pedido. Por favor intenta de nuevo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedTransferAccount =
    canalTransferencia === 'nequi'
      ? businessConfig?.cuentasTransferencia?.nequi || { numero: '3001234567', titular: 'Buti House' }
      : businessConfig?.cuentasTransferencia?.llave || { numero: '3001234567', titular: 'Buti House' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-neutral-950/75 backdrop-blur-xs overscroll-none touch-none app-modal-overlay animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative m-auto w-full max-w-lg bg-neutral-50 rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] max-h-[92dvh] flex flex-col border border-neutral-100 touch-auto animate-in zoom-in-95 duration-200"
      >
        {/* Top Header matching native mobile style with Buti House warm accent */}
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 bg-white border-b border-neutral-200/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-neutral-100 hover:bg-orange-50 active:bg-orange-100 text-neutral-700 hover:text-orange-600 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              title="Volver"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h2 className="text-base sm:text-lg font-black text-neutral-900 tracking-tight leading-tight">
                {currentStep === 'success' ? '¡Pedido Completado!' : 'Finalizar y pagar'}
              </h2>
              <span className="text-[10px] sm:text-[11px] font-bold text-orange-600 uppercase tracking-wider block">
                {businessConfig?.nombreNegocio || 'Buti House'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-neutral-400 hover:text-neutral-700 hover:bg-neutral-100 flex items-center justify-center transition-colors cursor-pointer"
            title="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="overflow-y-auto flex-1 min-h-0 p-3.5 sm:p-5 space-y-4 overscroll-contain">
          {currentStep === 'form' && (
            <form id="order-form" onSubmit={handleConfirmAndSend} className="space-y-4">
              {/* SECTION 1: ¿Cómo recibes tu pedido? */}
              <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 border border-neutral-200/80 shadow-2xs space-y-3">
                <h3 className="text-sm font-black text-neutral-900 flex items-center gap-2">
                  <span className="text-base">🛵</span>
                  <span>¿Cómo recibes tu pedido?</span>
                </h3>

                <div className="space-y-2.5">
                  {/* Card Domicilio */}
                  <div
                    onClick={() => setTipoEntrega('domicilio')}
                    className={`flex items-center gap-3.5 p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      tipoEntrega === 'domicilio'
                        ? 'border-2 border-orange-500 bg-orange-50/40 shadow-xs'
                        : 'border-neutral-200 hover:border-orange-200 bg-white'
                    }`}
                  >
                    {/* Radio indicator */}
                    <div className="shrink-0">
                      {tipoEntrega === 'domicilio' ? (
                        <div className="w-5 h-5 rounded-full bg-orange-600 flex items-center justify-center text-white shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-neutral-300" />
                      )}
                    </div>

                    {/* Icon Square */}
                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-xl shrink-0 shadow-2xs transition-colors ${
                        tipoEntrega === 'domicilio'
                          ? 'bg-orange-100/70 border-orange-200 text-orange-700'
                          : 'bg-neutral-100 border-neutral-200/60'
                      }`}
                    >
                      🛵
                    </div>

                    {/* Text info */}
                    <div className="flex-1 min-w-0">
                      <span className="font-bold text-neutral-900 text-sm block">Domicilio</span>
                      <span className="text-xs text-neutral-500 block truncate">
                        Envío a tu dirección (+{formatCurrency(businessConfig?.costoDomicilioBase ?? 5000)}) • {businessConfig?.tiempoEsperaDomicilio || '30 - 45 min'}
                      </span>
                    </div>
                  </div>

                  {/* Card Recoger en Local */}
                  <div
                    onClick={() => setTipoEntrega('recoger')}
                    className={`flex items-center gap-3.5 p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      tipoEntrega === 'recoger'
                        ? 'border-2 border-orange-500 bg-orange-50/40 shadow-xs'
                        : 'border-neutral-200 hover:border-orange-200 bg-white'
                    }`}
                  >
                    {/* Radio indicator */}
                    <div className="shrink-0">
                      {tipoEntrega === 'recoger' ? (
                        <div className="w-5 h-5 rounded-full bg-orange-600 flex items-center justify-center text-white shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-neutral-300" />
                      )}
                    </div>

                    {/* Icon Square */}
                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-xl shrink-0 shadow-2xs transition-colors ${
                        tipoEntrega === 'recoger'
                          ? 'bg-orange-100/70 border-orange-200 text-orange-700'
                          : 'bg-neutral-100 border-neutral-200/60'
                      }`}
                    >
                      🛍️
                    </div>

                    {/* Text info */}
                    <div className="flex-1 min-w-0">
                      <span className="font-bold text-neutral-900 text-sm block">Recoger en local</span>
                      <span className="text-xs text-neutral-500 block truncate">
                        Recoges en el local • {businessConfig?.tiempoEsperaRecogida || '15 - 25 min'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SECTION 2: Datos de contacto */}
              <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 border border-neutral-200/80 shadow-2xs space-y-3">
                <h3 className="text-sm font-black text-neutral-900 flex items-center gap-2">
                  <span className="text-base">📋</span>
                  <span>Datos de contacto</span>
                </h3>

                <div className="space-y-2.5">
                  {/* Nombre de quien recibe */}
                  <div>
                    <input
                      id="nombre-cliente"
                      type="text"
                      value={nombreCompleto}
                      onChange={(e) => setNombreCompleto(e.target.value)}
                      placeholder="Nombre de quien recibe"
                      className={`w-full text-sm p-3.5 rounded-xl border ${
                        errors.nombreCompleto
                          ? 'border-rose-500 bg-rose-50/20'
                          : 'border-neutral-200/90 bg-neutral-50/40 focus:bg-white'
                      } text-neutral-900 placeholder:text-neutral-400 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all`}
                    />
                    {errors.nombreCompleto && (
                      <p className="text-xs text-rose-600 font-medium mt-1 ml-1">{errors.nombreCompleto}</p>
                    )}
                  </div>

                  {/* Teléfono del cliente */}
                  <div>
                    <input
                      id="telefono-cliente"
                      type="tel"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      placeholder="Teléfono del cliente"
                      className={`w-full text-sm p-3.5 rounded-xl border ${
                        errors.telefono
                          ? 'border-rose-500 bg-rose-50/20'
                          : 'border-neutral-200/90 bg-neutral-50/40 focus:bg-white'
                      } text-neutral-900 placeholder:text-neutral-400 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all`}
                    />
                    {errors.telefono && (
                      <p className="text-xs text-rose-600 font-medium mt-1 ml-1">{errors.telefono}</p>
                    )}
                  </div>

                  {/* Condicional según Tipo de Entrega: */}
                  {tipoEntrega === 'domicilio' ? (
                    <>
                      <div>
                        <input
                          id="direccion-entrega"
                          type="text"
                          value={direccion}
                          onChange={(e) => setDireccion(e.target.value)}
                          placeholder="Dirección de entrega (calle, número, apto...)"
                          className={`w-full text-sm p-3.5 rounded-xl border ${
                            errors.direccion
                              ? 'border-rose-500 bg-rose-50/20'
                              : 'border-neutral-200/90 bg-neutral-50/40 focus:bg-white'
                          } text-neutral-900 placeholder:text-neutral-400 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all`}
                        />
                        {errors.direccion && (
                          <p className="text-xs text-rose-600 font-medium mt-1 ml-1">{errors.direccion}</p>
                        )}
                      </div>

                      <div>
                        <input
                          id="notas-domicilio"
                          type="text"
                          value={notasCliente}
                          onChange={(e) => setNotasCliente(e.target.value)}
                          placeholder="Barrio o referencia adicional (opcional)"
                          className="w-full text-sm p-3.5 rounded-xl border border-neutral-200/90 bg-neutral-50/40 focus:bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                        />
                      </div>

                      <div className="p-2.5 bg-orange-50/60 rounded-xl border border-orange-200/70 text-[11px] text-orange-900 flex items-center gap-2">
                        <Truck className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                        <span>
                          ⏱️ <strong>Entrega estimada:</strong> {businessConfig?.tiempoEsperaDomicilio || '30 - 45 min'} • {businessConfig?.zonasCobertura || 'Barrio San Francisco y alrededores'}
                        </span>
                      </div>
                    </>
                  ) : (
                    /* Tarjeta informativa para Recoger en Local en tonos Buti House */
                    <div className="space-y-2.5">
                      <div className="p-3.5 bg-orange-50/70 rounded-2xl border border-orange-200/90 flex items-start gap-3">
                        <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0 border border-orange-200">
                          <Store className="w-4 h-4" />
                        </div>
                        <div className="text-xs space-y-0.5">
                          <span className="font-bold text-neutral-900 block">
                            Punto de recogida: {businessConfig?.nombreNegocio || 'Buti House'}
                          </span>
                          <span className="text-neutral-600 block">
                            📍 {businessConfig?.direccionNegocio || 'Calle 6 sur #15-34 Barrio san francisco'}
                          </span>
                          <span className="text-orange-800 font-bold block pt-0.5">
                            ⏱️ Tiempo estimado: {businessConfig?.tiempoEsperaRecogida || '15 - 25 min'} tras confirmación
                          </span>
                        </div>
                      </div>

                      <div>
                        <input
                          id="notas-recogida"
                          type="text"
                          value={notasCliente}
                          onChange={(e) => setNotasCliente(e.target.value)}
                          placeholder="Indicaciones para recoger (opcional, ej. paso en 20 min)"
                          className="w-full text-sm p-3.5 rounded-xl border border-neutral-200/90 bg-neutral-50/40 focus:bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* SECTION 3: Método de pago */}
              <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 border border-neutral-200/80 shadow-2xs space-y-3">
                <h3 className="text-sm font-black text-neutral-900 flex items-center gap-2">
                  <span className="text-base">🔒</span>
                  <span>Método de pago</span>
                </h3>

                <div className="space-y-2.5">
                  {/* Card Efectivo */}
                  <div
                    onClick={() => setMetodoPago('efectivo')}
                    className={`flex items-center gap-3.5 p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      metodoPago === 'efectivo'
                        ? 'border-2 border-orange-500 bg-orange-50/40 shadow-xs'
                        : 'border-neutral-200 hover:border-orange-200 bg-white'
                    }`}
                  >
                    <div className="shrink-0">
                      {metodoPago === 'efectivo' ? (
                        <div className="w-5 h-5 rounded-full bg-orange-600 flex items-center justify-center text-white shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-neutral-300" />
                      )}
                    </div>

                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-xl shrink-0 shadow-2xs transition-colors ${
                        metodoPago === 'efectivo'
                          ? 'bg-orange-100/70 border-orange-200 text-orange-700'
                          : 'bg-neutral-100 border-neutral-200/60'
                      }`}
                    >
                      💵
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="font-bold text-neutral-900 text-sm block">Efectivo</span>
                      <span className="text-xs text-neutral-500 block truncate">
                        {tipoEntrega === 'recoger' ? 'Paga al recoger en el local' : 'Paga al recibir'}
                      </span>
                    </div>
                  </div>

                  {/* Card Transferencia */}
                  <div
                    onClick={() => setMetodoPago('transferencia')}
                    className={`flex items-center gap-3.5 p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      metodoPago === 'transferencia'
                        ? 'border-2 border-orange-500 bg-orange-50/40 shadow-xs'
                        : 'border-neutral-200 hover:border-orange-200 bg-white'
                    }`}
                  >
                    <div className="shrink-0">
                      {metodoPago === 'transferencia' ? (
                        <div className="w-5 h-5 rounded-full bg-orange-600 flex items-center justify-center text-white shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-neutral-300" />
                      )}
                    </div>

                    <div
                      className={`w-11 h-11 rounded-2xl border flex items-center justify-center text-xl shrink-0 shadow-2xs transition-colors ${
                        metodoPago === 'transferencia'
                          ? 'bg-orange-100/70 border-orange-200 text-orange-700'
                          : 'bg-neutral-100 border-neutral-200/60'
                      }`}
                    >
                      🏛️
                    </div>

                    <div className="flex-1 min-w-0">
                      <span className="font-bold text-neutral-900 text-sm block">Transferencia</span>
                      <span className="text-xs text-neutral-500 block truncate">Transferencia bancaria</span>
                    </div>
                  </div>
                </div>

                {/* Sub-bloque Transferencia (Nequi / Llave) */}
                {metodoPago === 'transferencia' && (
                  <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200 space-y-3 mt-3 animate-in fade-in">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-neutral-700">Canal de transferencia:</span>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setCanalTransferencia('nequi')}
                          className={`text-xs px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                            canalTransferencia === 'nequi'
                              ? 'bg-purple-900 text-white shadow-xs'
                              : 'bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          Nequi
                        </button>
                        <button
                          type="button"
                          onClick={() => setCanalTransferencia('llave')}
                          className={`text-xs px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                            canalTransferencia === 'llave'
                              ? 'bg-indigo-900 text-white shadow-xs'
                              : 'bg-white text-neutral-700 border border-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          Llave
                        </button>
                      </div>
                    </div>

                    <div className="bg-white p-3.5 rounded-xl border border-neutral-200 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-orange-600 block uppercase tracking-wider">
                          Número oficial de {canalTransferencia.toUpperCase()}
                        </span>
                        <span className="text-base font-black text-neutral-900 tracking-wide font-mono">
                          {selectedTransferAccount.numero}
                        </span>
                        <span className="text-xs text-neutral-500 block">
                          Titular: {selectedTransferAccount.titular}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopy(selectedTransferAccount.numero, canalTransferencia)}
                        className={`flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl transition-all cursor-pointer border ${
                          copiedNumber === canalTransferencia
                            ? 'bg-orange-50 text-orange-700 border-orange-300'
                            : 'bg-neutral-100 hover:bg-orange-50 text-neutral-800 hover:text-orange-700 border-neutral-200'
                        }`}
                      >
                        {copiedNumber === canalTransferencia ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-orange-600" />
                            <span>¡Copiado!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-neutral-600" />
                            <span>Copiar</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-[11px] text-neutral-500 leading-tight">
                      * Realiza la transferencia y adjunta el comprobante en la conversación de WhatsApp.
                    </p>
                  </div>
                )}
              </div>

              {/* SECTION 4: ¿Con cuánto vas a pagar? (WHEN EFECTIVO) */}
              {metodoPago === 'efectivo' && (
                <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 border border-neutral-200/80 shadow-2xs space-y-3 animate-in fade-in">
                  <h3 className="text-sm font-black text-neutral-900 flex items-center gap-2">
                    <span className="text-base">💵</span>
                    <span>¿Con cuánto vas a pagar?</span>
                  </h3>

                  <div>
                    <input
                      id="paga-con-input"
                      type="text"
                      inputMode="numeric"
                      value={pagaConInput}
                      onChange={(e) => setPagaConInput(e.target.value)}
                      placeholder={`Mínimo ${formatCurrency(totalPagar)}`}
                      className={`w-full text-sm p-3.5 rounded-xl border ${
                        errors.pagaCon
                          ? 'border-rose-500 bg-rose-50/20'
                          : 'border-neutral-200/90 bg-neutral-50/40 focus:bg-white'
                      } text-neutral-900 placeholder:text-neutral-400 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all font-mono`}
                    />

                    {/* Quick suggestion buttons */}
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {getQuickCashOptions(totalPagar).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setPagaConInput(opt.toString())}
                          className={`text-xs px-2.5 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                            pagaConNum === opt
                              ? 'bg-orange-600 text-white border-orange-600 shadow-xs'
                              : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-orange-50 hover:text-orange-700'
                          }`}
                        >
                          {opt === totalPagar ? `Exacto: ${formatCurrency(opt)}` : formatCurrency(opt)}
                        </button>
                      ))}
                    </div>

                    {/* Change calculator feedback */}
                    {pagaConNum !== undefined && (
                      <div className="mt-2.5">
                        {pagaConNum > totalPagar ? (
                          <div className="p-2.5 bg-orange-50 border border-orange-200/90 rounded-xl text-xs text-orange-950 flex items-center justify-between font-bold">
                            <span>🔄 Tu cambio / vueltas:</span>
                            <span className="text-orange-700 font-black text-sm">
                              {formatCurrency(cambioCalculado)}
                            </span>
                          </div>
                        ) : pagaConNum === totalPagar ? (
                          <div className="p-2.5 bg-neutral-100 rounded-xl text-xs text-neutral-700 text-center font-bold">
                            ✅ Pagas con monto exacto (sin cambio requerido)
                          </div>
                        ) : (
                          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-bold">
                            ⚠️ El monto ingresado ({formatCurrency(pagaConNum)}) es menor al total a pagar ({formatCurrency(totalPagar)})
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SECTION: Revisa tu pedido (Order items review preview) */}
              <div className="bg-white dark:bg-neutral-800 rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 border border-orange-200/90 dark:border-neutral-700 shadow-2xs space-y-3">
                <button
                  type="button"
                  onClick={() => setShowOrderItemsPreview(!showOrderItemsPreview)}
                  className="w-full flex items-center justify-between text-neutral-900 dark:text-white font-black hover:text-orange-600 dark:hover:text-orange-400 cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">🛒</span>
                    <span className="text-sm">Revisa tu pedido ({cart.length} {cart.length === 1 ? 'producto' : 'productos'})</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800 hidden xs:inline-block">
                      {formatCurrency(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-orange-600 dark:text-orange-400 font-bold">
                    <span>{showOrderItemsPreview ? 'Ocultar' : 'Ver detalle'}</span>
                    {showOrderItemsPreview ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </div>
                </button>

                {showOrderItemsPreview && (
                  <div className="pt-2 border-t border-orange-100 dark:border-neutral-700 space-y-2.5 animate-in fade-in">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 bg-neutral-50 dark:bg-neutral-800/80 rounded-xl border border-neutral-200/70 dark:border-neutral-700/80 flex items-start gap-2.5"
                      >
                        <img
                          src={item.producto.imagenUrl}
                          alt={item.producto.nombre}
                          className="w-12 h-12 rounded-lg object-cover shrink-0 border border-neutral-200 dark:border-neutral-700"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="min-w-0">
                              <span className="font-bold text-neutral-900 dark:text-white text-xs block leading-tight">
                                <span className="text-orange-600 dark:text-orange-400 font-black mr-1">{item.cantidad}x</span>
                                {item.producto.nombre}
                              </span>
                              {item.producto.enPromocion && (
                                <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded text-[9px] font-black bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                                  {item.producto.promocionBadge || '🔥 PROMO'}
                                </span>
                              )}
                            </div>
                            <span className="font-black text-neutral-900 dark:text-white text-xs whitespace-nowrap">
                              {formatCurrency(item.subtotal)}
                            </span>
                          </div>

                          {item.adicionalesSeleccionados.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                              {item.adicionalesSeleccionados.map((a) => (
                                <span
                                  key={a.id}
                                  className="inline-flex items-center text-[10px] font-medium bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 px-1.5 py-0.5 rounded border border-amber-200/60 dark:border-amber-900/50"
                                >
                                  +{a.nombre} {a.cantidad && a.cantidad > 1 ? `(x${a.cantidad})` : ''}
                                </span>
                              ))}
                            </div>
                          )}

                          {item.observaciones && (
                            <p className="mt-1 text-[10px] text-neutral-600 dark:text-neutral-300 italic">
                              Nota: &quot;{item.observaciones}&quot;
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {submitError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-bold">
                  ⚠️ {submitError}
                </div>
              )}
            </form>
          )}

          {/* SUCCESS STEP */}
          {currentStep === 'success' && completedOrder && (
            <div className="text-center py-4 space-y-5 animate-in zoom-in-95">
              <div className="flex flex-col items-center justify-center gap-2">
                <div className="p-2.5 bg-neutral-50 rounded-2xl shadow-xs border border-neutral-200/80">
                  <ButiHouseLogo size="md" />
                </div>
                <div className="w-11 h-11 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center shadow-xs border border-orange-200">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
              </div>

              <div>
                <span className="text-xs font-black text-orange-800 uppercase tracking-widest bg-orange-100/80 px-3 py-1 rounded-full border border-orange-200">
                  Estado: {completedOrder.estado}
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-neutral-900 mt-2">
                  ¡Pedido {completedOrder.codigoPedido} Registrado!
                </h3>
                <p className="text-xs sm:text-sm text-neutral-600 mt-1 max-w-sm mx-auto">
                  {completedOrder.tipoEntrega === 'recoger'
                    ? `Te esperamos en ${businessConfig?.nombreNegocio || 'Buti House'} para entregarte tu pedido recién asado y preparado.`
                    : 'Nuestro equipo ya tiene tu pedido en cocina para despacho a domicilio.'}
                </p>
              </div>

              {/* Code Card */}
              <div className="p-4 bg-white rounded-2xl border border-orange-200 max-w-xs mx-auto shadow-xs">
                <span className="text-xs text-neutral-500 font-semibold block">Tu código de seguimiento:</span>
                <span className="text-2xl font-black text-orange-600 tracking-wider font-mono block mt-0.5">
                  {completedOrder.codigoPedido}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2.5 max-w-xs mx-auto pt-2">
                <a
                  href={buildWhatsAppLink(
                    businessConfig?.telefonoWhatsapp || '573001234567',
                    completedOrder,
                    businessConfig?.nombreNegocio || 'Buti House'
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba59] active:bg-[#1da850] text-white font-bold py-3.5 px-4 rounded-2xl shadow-md shadow-emerald-600/20 active:scale-95 transition-all text-sm cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Enviar Pedido a WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTrackerWithCode(completedOrder.codigoPedido);
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-white border border-neutral-300 hover:bg-neutral-50 text-neutral-800 font-bold py-2.5 px-4 rounded-xl text-xs transition-all cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5 text-neutral-500" />
                  <span>Rastrear Estado en Vivo</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM STICKY SUMMARY BAR */}
        {currentStep === 'form' && (
          <div className="shrink-0 p-4 bg-white border-t border-neutral-200/90 shadow-lg space-y-3">
            {/* Financial summary lines */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-neutral-500">
                <span>Subtotal</span>
                <span>{formatCurrency(cartSubtotal)}</span>
              </div>
              {tipoEntrega === 'domicilio' && (
                <div className="flex justify-between text-neutral-500">
                  <span>Costo de envío</span>
                  <span>{formatCurrency(costoEnvio)}</span>
                </div>
              )}
              <div className="flex justify-between items-baseline pt-1">
                <span className="font-bold text-neutral-900 text-sm sm:text-base">Total a pagar</span>
                <span className="text-xl sm:text-2xl font-black text-neutral-950 font-mono">
                  {formatCurrency(totalPagar)}
                </span>
              </div>
            </div>

            {/* Business Status banner if closed */}
            {!isBusinessOpen ? (
              <div className="space-y-2">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-lg shrink-0">
                    ⏰
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-amber-950 block">Cerrado</span>
                    <span className="text-amber-800 font-medium block">
                      Próxima apertura: {businessStatus.nextOpening || 'Horario habitual'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled
                  className="w-full py-3.5 px-4 bg-neutral-200 text-neutral-400 font-bold rounded-2xl flex items-center justify-center gap-2 cursor-not-allowed text-sm"
                >
                  <Lock className="w-4 h-4" />
                  <span>Estamos cerrados</span>
                </button>
              </div>
            ) : (
              /* Button to complete order in Buti House signature orange */
              <button
                type="submit"
                form="order-form"
                onClick={handleConfirmAndSend}
                disabled={isSubmitting}
                className="w-full min-h-[48px] py-3.5 px-4 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 disabled:opacity-50 text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-orange-600/25 transition-all active:scale-[0.98] text-sm cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Procesando pedido...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4 shrink-0" />
                    <span>Completar Pedido</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
