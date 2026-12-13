import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { EstadoPedido, Pedido } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import {
  Search,
  Filter,
  CheckCircle,
  Clock,
  ChefHat,
  Bike,
  PackageCheck,
  XCircle,
  MessageSquare,
  Trash2,
  ExternalLink,
  ChevronRight,
  Eye,
  X,
  AlertTriangle,
  Plus,
  Send,
  MessageCircle,
  Smartphone,
  Volume2,
  Sparkles,
  Edit2,
} from 'lucide-react';
import { ManualOrderModal } from './ManualOrderModal';
import { EditOrderModal } from './EditOrderModal';
import { requestScreenWakeLock, releaseScreenWakeLock, isWakeLockActive } from '../../utils/wakeLock';
import { playNewOrderChime } from '../../utils/notificationSound';

const STATUS_FILTERS: { label: string; value: EstadoPedido | 'todos' }[] = [
  { label: 'Todos', value: 'todos' },
  { label: 'Pendientes', value: 'Pendiente' },
  { label: 'Confirmados', value: 'Confirmado' },
  { label: 'En preparación', value: 'En preparación' },
  { label: 'En camino', value: 'En camino' },
  { label: 'Entregados', value: 'Entregado' },
  { label: 'Cancelados', value: 'Cancelado' },
];

export const AdminOrders: React.FC = () => {
  const { orders, updateOrderStatus, deleteOrder, clearAllOrders, businessConfig } = useApp();
  const [selectedStatus, setSelectedStatus] = useState<EstadoPedido | 'todos'>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Pedido | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<Pedido | null>(null);
  const [orderToEdit, setOrderToEdit] = useState<Pedido | null>(null);
  const [isManualOrderOpen, setIsManualOrderOpen] = useState(false);
  const [isClearAllOpen, setIsClearAllOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  
  // Opción para auto-abrir WhatsApp al cambiar de estado
  const [autoOpenWhatsApp, setAutoOpenWhatsApp] = useState<boolean>(() => {
    return localStorage.getItem('butihouse_auto_whatsapp') === 'true';
  });

  const [wakeLockActive, setWakeLockActive] = useState<boolean>(false);

  const toggleWakeLock = async () => {
    if (wakeLockActive) {
      await releaseScreenWakeLock();
      setWakeLockActive(false);
    } else {
      const success = await requestScreenWakeLock();
      setWakeLockActive(success);
      if (success) {
        playNewOrderChime();
      }
    }
  };

  const toggleAutoWhatsApp = () => {
    setAutoOpenWhatsApp((prev) => {
      const nextVal = !prev;
      localStorage.setItem('butihouse_auto_whatsapp', String(nextVal));
      return nextVal;
    });
  };

  const filteredOrders = orders.filter((order) => {
    if (!order) return false;
    const matchesStatus = selectedStatus === 'todos' ? true : order.estado === selectedStatus;
    const term = searchTerm.trim().toLowerCase();
    if (!term) return matchesStatus;

    const code = (order.codigoPedido || '').toLowerCase();
    const name = (order.cliente?.nombreCompleto || '').toLowerCase();
    const phone = order.cliente?.telefono || '';

    const matchesSearch = code.includes(term) || name.includes(term) || phone.includes(term);
    return matchesStatus && matchesSearch;
  });

  const getStatusBadge = (estado: EstadoPedido) => {
    switch (estado) {
      case 'Pendiente':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Confirmado':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'En preparación':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'En camino':
        return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'Entregado':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Cancelado':
        return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  const buildStatusNotificationMessage = (order: Pedido, newStatus: EstadoPedido): string => {
    const nombre = order.cliente?.nombreCompleto || 'Cliente';
    const codigo = order.codigoPedido;
    const negocio = businessConfig?.nombreNegocio || 'Buti House';
    const isPickup = order.tipoEntrega === 'recogida' || order.tipoEntrega === 'recoger';

    switch (newStatus) {
      case 'Confirmado':
        return `👋 *¡Hola ${nombre}!* Tu pedido *${codigo}* ha sido *CONFIRMADO* por el equipo de *${negocio}* ✅.\n\n🍳 Pronto entrará a preparación en cocina.`;
      case 'En preparación':
        if (isPickup) {
          return `👨‍🍳 *¡Hola ${nombre}!* Tu pedido *${codigo}* ya está *EN PREPARACIÓN* en nuestra cocina 🔥.\n\nTe avisaremos en cuanto esté listo para que pases a recogerlo en nuestro local. 🏪`;
        }
        return `👨‍🍳 *¡Hola ${nombre}!* Tu pedido *${codigo}* ya está *EN PREPARACIÓN* en nuestra cocina 🔥.\n\nTe avisaremos en cuanto salga para entrega a tu domicilio. 🛵`;
      case 'En camino':
        const dir = order.cliente?.direccion ? ` a la dirección: _${order.cliente.direccion}_` : '';
        return `🛵💨 *¡Buenas noticias ${nombre}!* Tu pedido *${codigo}* ya está *EN CAMINO*${dir}.\n\n¡Por favor mantente atento para recibirlo! 📦`;
      case 'Entregado':
        if (isPickup) {
          return `🎉 *¡Pedido Entregado con Éxito!* Hola ${nombre}, tu pedido *${codigo}* ha sido entregado en nuestro local. ✨\n\n¡Esperamos que disfrutes mucho tu comida! Gracias por preferir *${negocio}*. 🍽️`;
        }
        return `🎉 *¡Pedido Entregado con Éxito!* Hola ${nombre}, tu pedido *${codigo}* ha sido entregado a domicilio. ✨\n\n¡Esperamos que disfrutes mucho tu comida! Gracias por preferir *${negocio}*. 🍽️`;
      case 'Cancelado':
        return `⚠️ *Hola ${nombre}*, te informamos que tu pedido *${codigo}* ha sido *CANCELADO*. Si tienes alguna inquietud, escríbenos directamente.`;
      default:
        return `Hola ${nombre}, tu pedido *${codigo}* ahora está en estado: *${newStatus}*.`;
    }
  };

  const handleStatusChangeWithNotification = (order: Pedido, newStatus: EstadoPedido) => {
    updateOrderStatus(order.id, newStatus);

    if (autoOpenWhatsApp && order.cliente?.telefono) {
      const phoneDigits = order.cliente.telefono.replace(/[^0-9]/g, '');
      const fullPhone = phoneDigits.startsWith('57') ? phoneDigits : `57${phoneDigits}`;
      const message = buildStatusNotificationMessage(order, newStatus);
      window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`, '_blank');
    }
  };

  const openWhatsAppCustomer = (order: Pedido, customStatus?: EstadoPedido) => {
    const phoneDigits = (order.cliente?.telefono || '').replace(/[^0-9]/g, '');
    const fullPhone = phoneDigits.startsWith('57') ? phoneDigits : `57${phoneDigits}`;
    const msg = customStatus 
      ? buildStatusNotificationMessage(order, customStatus)
      : `¡Hola ${order.cliente.nombreCompleto}! Te escribimos de ${businessConfig.nombreNegocio} con respecto a tu pedido *${order.codigoPedido}*. Tu estado actual es: *${order.estado}*.`;
    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900">
            Bandeja de Pedidos en Vivo
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Control operativo de cocina, domicilios y confirmaciones en tiempo real
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* WhatsApp Mode Indicator / Toggle */}
          {businessConfig.whatsappApi?.enabled ? (
            <div className="flex items-center gap-2 bg-emerald-100/90 text-emerald-900 border border-emerald-300 px-3 py-2 rounded-xl text-xs font-bold shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-ping" />
              <MessageCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>WhatsApp API: Envíos Automáticos Activos</span>
            </div>
          ) : (
            <label className="flex items-center gap-2 bg-emerald-50 hover:bg-emerald-100/70 border border-emerald-200 text-emerald-900 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors select-none">
              <input
                type="checkbox"
                checked={autoOpenWhatsApp}
                onChange={toggleAutoWhatsApp}
                className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500 border-neutral-300"
              />
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="hidden sm:inline">Auto-abrir WhatsApp al cambiar estado</span>
              <span className="sm:hidden">Auto-WhatsApp</span>
            </label>
          )}

          {/* Screen WakeLock / Shift Mode Toggle */}
          <button
            type="button"
            onClick={toggleWakeLock}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
              wakeLockActive
                ? 'bg-amber-500 text-white border-amber-600 shadow-sm animate-pulse'
                : 'bg-white text-neutral-700 hover:bg-neutral-50 border-neutral-200'
            }`}
            title={
              wakeLockActive
                ? 'Modo Turno Activo: La pantalla no se suspenderá para no perder avisos sonoros'
                : 'Activar Modo Turno: Mantiene la pantalla encendida para sonar fuerte sin suspenderse'
            }
          >
            <Smartphone className={`w-3.5 h-3.5 ${wakeLockActive ? 'text-white' : 'text-amber-500'}`} />
            <span>{wakeLockActive ? '🔥 Pantalla Siempre Activa' : 'Mantener Pantalla Activa'}</span>
          </button>

          {/* Test Chime button */}
          <button
            type="button"
            onClick={() => playNewOrderChime()}
            className="flex items-center gap-1.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
            title="Probar sonido y vibración de alerta"
          >
            <Volume2 className="w-3.5 h-3.5 text-orange-600" />
            <span className="hidden md:inline">Probar Timbre</span>
          </button>

          {/* Search */}
          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar #PED, cliente..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-neutral-200 focus:outline-hidden focus:border-orange-500 bg-white"
            />
          </div>

          {/* Manual Order Button */}
          <button
            type="button"
            onClick={() => setIsManualOrderOpen(true)}
            className="flex items-center justify-center gap-1.5 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>+ Ingresar Pedido Manual</span>
          </button>

          {/* Delete All Test Orders Button */}
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() => setIsClearAllOpen(true)}
              className="flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm px-3.5 py-2 rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
              title="Borrar todos los pedidos de prueba de la base de datos"
            >
              <Trash2 className="w-4 h-4" />
              <span>Vaciar Pedidos ({orders.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {STATUS_FILTERS.map((f) => {
          const isSelected = selectedStatus === f.value;
          const count =
            f.value === 'todos'
              ? orders.length
              : orders.filter((o) => o.estado === f.value).length;

          return (
            <button
              key={f.value}
              onClick={() => setSelectedStatus(f.value)}
              className={`whitespace-nowrap px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'bg-white hover:bg-neutral-100 text-neutral-600 border border-neutral-200/80'
              }`}
            >
              <span>{f.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-neutral-700 text-neutral-200' : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Orders Table & Cards */}
      {filteredOrders.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-neutral-200/80 space-y-2">
          <Clock className="w-10 h-10 text-neutral-400 mx-auto" />
          <h3 className="font-bold text-neutral-800 text-base">
            No hay pedidos en este estado
          </h3>
          <p className="text-xs text-neutral-500">
            Los nuevos pedidos aparecerán automáticamente aquí y emitirán una alerta sonora.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredOrders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-neutral-200/80 hover:border-amber-400 p-4 sm:p-5 shadow-xs transition-all space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-neutral-100 pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono font-black text-sm sm:text-base text-neutral-900 bg-neutral-100 px-2.5 py-1 rounded-lg">
                    {order.codigoPedido}
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                      order.estado
                    )}`}
                  >
                    {order.estado}
                  </span>
                  <span className="text-xs text-neutral-400">
                    {new Date(order.fechaCreacion).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-neutral-500">
                    {order.tipoEntrega === 'domicilio' ? '🛵 Domicilio' : '🏪 En Local'}
                  </span>
                  <span className="text-xs font-medium text-neutral-400">•</span>
                  <span className="text-xs font-bold text-neutral-500 capitalize">
                    {order.metodoPago === 'transferencia'
                      ? `📲 ${order.canalTransferencia || 'Transf.'}`
                      : '💵 Efectivo'}
                  </span>
                  <span className="text-xs font-medium text-neutral-400">•</span>
                  <span className="text-sm sm:text-base font-black text-orange-600">
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </div>

              {/* Order Info & Items */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                
                {/* Client column */}
                <div className="space-y-1.5 md:col-span-5 lg:col-span-4 bg-neutral-50/80 p-3 rounded-xl border border-neutral-200/60">
                  <span className="font-bold text-neutral-400 uppercase tracking-wider text-[10px] block">
                    Datos del Cliente
                  </span>
                  <p className="font-bold text-neutral-900 text-sm leading-tight">{order.cliente.nombreCompleto}</p>
                  <p className="text-neutral-600 font-mono text-xs">{order.cliente.telefono}</p>
                  {order.tipoEntrega === 'domicilio' && (
                    <p className="text-neutral-700 italic text-xs leading-relaxed">
                      📍 {order.cliente.direccion}
                    </p>
                  )}
                </div>

                {/* Items summary */}
                <div className="space-y-1.5 md:col-span-7 lg:col-span-8">
                  <span className="font-bold text-neutral-400 uppercase tracking-wider text-[10px] block">
                    Productos del Pedido ({order.items.length})
                  </span>
                  <div className="space-y-1.5">
                    {order.items.map((item, idx) => (
                      <div key={idx} className="text-neutral-800 bg-neutral-50/50 p-2 rounded-lg border border-neutral-100 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-neutral-900 leading-snug">
                            <strong className="text-orange-600 font-bold">{item.cantidad}x</strong> {item.nombreProducto}
                          </p>
                          {item.adicionales.length > 0 && (
                            <p className="text-neutral-500 text-[11px] leading-tight">
                              + {item.adicionales.map((a) => `${a.nombre}${a.cantidad && a.cantidad > 1 ? ` (x${a.cantidad})` : ''}`).join(', ')}
                            </p>
                          )}
                          {item.observaciones && (
                            <p className="text-amber-800 italic text-[11px] leading-tight mt-0.5">
                              Nota: &quot;{item.observaciones}&quot;
                            </p>
                          )}
                        </div>
                        <span className="font-bold text-neutral-700 whitespace-nowrap text-xs">
                          {formatCurrency(item.subtotal)}
                        </span>
                      </div>
                    ))}
                    {order.notasCliente && (
                      <p className="text-amber-900 bg-amber-50 p-2 rounded-lg border border-amber-200 text-xs">
                        💬 <strong>Indicación cliente:</strong> &quot;{order.notasCliente}&quot;
                      </p>
                    )}
                  </div>
                </div>

              </div>

              {/* Action Buttons Bar (RF-18: Cambiar estados) */}
              <div className="pt-3 border-t border-neutral-100 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
                
                {/* Status transitions */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-neutral-400 mr-1">Cambiar a:</span>
                  
                  {order.estado !== 'Confirmado' && order.estado !== 'Entregado' && order.estado !== 'Cancelado' && (
                    <button
                      onClick={() => handleStatusChangeWithNotification(order, 'Confirmado')}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors"
                      title="Confirmar pedido (notifica por WhatsApp si está activo)"
                    >
                      Confirmar
                    </button>
                  )}

                  {order.estado !== 'En preparación' && order.estado !== 'Entregado' && order.estado !== 'Cancelado' && (
                    <button
                      onClick={() => handleStatusChangeWithNotification(order, 'En preparación')}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 transition-colors flex items-center gap-1"
                      title="Enviar a Cocina (notifica por WhatsApp si está activo)"
                    >
                      <ChefHat className="w-3 h-3" />
                      <span>A Cocina</span>
                    </button>
                  )}

                  {/* Despachar button: ONLY for delivery orders */}
                  {order.tipoEntrega === 'domicilio' && order.estado !== 'En camino' && order.estado !== 'Entregado' && order.estado !== 'Cancelado' && (
                    <button
                      onClick={() => handleStatusChangeWithNotification(order, 'En camino')}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 transition-colors flex items-center gap-1"
                      title="Despachar a Domicilio (notifica por WhatsApp si está activo)"
                    >
                      <Bike className="w-3 h-3" />
                      <span>Despachar</span>
                    </button>
                  )}

                  {order.estado !== 'Entregado' && (
                    <button
                      onClick={() => handleStatusChangeWithNotification(order, 'Entregado')}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center gap-1"
                      title="Marcar como Entregado (notifica por WhatsApp si está activo)"
                    >
                      <PackageCheck className="w-3 h-3" />
                      <span>Entregado</span>
                    </button>
                  )}

                  {order.estado !== 'Cancelado' && order.estado !== 'Entregado' && (
                    <button
                      onClick={() => handleStatusChangeWithNotification(order, 'Cancelado')}
                      className="px-2.5 py-1 text-xs font-bold rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-colors"
                      title="Cancelar pedido"
                    >
                      Cancelar
                    </button>
                  )}
                </div>

                {/* Auxiliary tools */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOrderToEdit(order)}
                    className="flex items-center gap-1 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                    title="Editar datos y productos del pedido"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-neutral-600" />
                    <span>Editar</span>
                  </button>

                  <button
                    onClick={() => openWhatsAppCustomer(order)}
                    className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg transition-colors"
                    title="Chatear con el cliente por WhatsApp"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    onClick={() => setSelectedOrder(order)}
                    className="flex items-center gap-1 text-xs font-semibold text-neutral-700 bg-neutral-100 hover:bg-neutral-200 px-3 py-1.5 rounded-lg transition-colors"
                    title="Ver detalle completo"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Ver</span>
                  </button>

                  <button
                    onClick={() => setOrderToDelete(order)}
                    className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Eliminar pedido"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

              </div>

            </div>
          ))}
        </div>
      )}

      {/* Confirmation Modal to Delete Order */}
      {orderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl p-6 space-y-4 border border-rose-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-bold text-neutral-900 text-base">¿Eliminar Pedido?</h3>
              <p className="text-xs text-neutral-500">
                Se eliminará permanentemente el pedido <strong className="text-neutral-900">{orderToDelete.codigoPedido}</strong> de <strong className="text-neutral-900">{orderToDelete.cliente.nombreCompleto}</strong>.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setOrderToDelete(null)}
                className="py-2.5 px-3 rounded-xl border border-neutral-200 text-xs font-bold text-neutral-700 hover:bg-neutral-100 transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteOrder(orderToDelete.id);
                  if (selectedOrder?.id === orderToDelete.id) {
                    setSelectedOrder(null);
                  }
                  setOrderToDelete(null);
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-sm transition-colors"
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <h3 className="font-bold text-lg text-neutral-900">
                  Detalle del Pedido {selectedOrder.codigoPedido}
                </h3>
                <span className="text-xs text-neutral-500">
                  Registrado el {new Date(selectedOrder.fechaCreacion).toLocaleString()}
                </span>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Content info */}
            <div className="space-y-4 text-xs sm:text-sm">
              <div className="p-3.5 bg-neutral-50 rounded-2xl space-y-1">
                <p><strong>Cliente:</strong> {selectedOrder.cliente.nombreCompleto}</p>
                <p><strong>Teléfono:</strong> {selectedOrder.cliente.telefono}</p>
                <p><strong>Email:</strong> {selectedOrder.cliente.email}</p>
                <p><strong>Dirección:</strong> {selectedOrder.cliente.direccion}</p>
                <p><strong>Entrega:</strong> {selectedOrder.tipoEntrega === 'domicilio' ? 'A Domicilio' : 'Recogida en local'}</p>
                <p><strong>Pago:</strong> {selectedOrder.metodoPago} ({selectedOrder.canalTransferencia || 'N/A'})</p>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-neutral-900">Items:</h4>
                {selectedOrder.items.map((it, i) => (
                  <div key={i} className="p-2.5 border border-neutral-200 rounded-xl flex justify-between">
                    <div>
                      <p className="font-bold">{it.cantidad}x {it.nombreProducto}</p>
                      {it.adicionales.length > 0 && (
                        <p className="text-xs text-neutral-500">+ {it.adicionales.map(a => `${a.nombre}${a.cantidad && a.cantidad > 1 ? ` (x${a.cantidad})` : ''}`).join(', ')}</p>
                      )}
                      {it.observaciones && <p className="text-xs text-amber-800 italic">&quot;{it.observaciones}&quot;</p>}
                    </div>
                    <span className="font-bold">{formatCurrency(it.subtotal)}</span>
                  </div>
                ))}
              </div>

              <div className="border-t border-neutral-200 pt-2 flex justify-between font-black text-base">
                <span>TOTAL:</span>
                <span className="text-orange-600">{formatCurrency(selectedOrder.total)}</span>
              </div>

              {/* Quick WhatsApp Notify from Modal */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => openWhatsAppCustomer(selectedOrder)}
                  className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 shadow-xs transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Notificar al cliente por WhatsApp ({selectedOrder.estado})</span>
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedOrder;
                  setSelectedOrder(null);
                  setOrderToEdit(target);
                }}
                className="py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>Editar Pedido</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOrderToDelete(selectedOrder);
                }}
                className="py-2.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                <span>Eliminar</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="flex-1 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cerrar Detalle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Order Modal (POS / Comanda Directa) */}
      <ManualOrderModal
        isOpen={isManualOrderOpen}
        onClose={() => setIsManualOrderOpen(false)}
      />

      {/* Edit Order Modal */}
      <EditOrderModal
        order={orderToEdit}
        isOpen={Boolean(orderToEdit)}
        onClose={() => setOrderToEdit(null)}
      />

      {/* Clear All Orders Confirmation Modal */}
      {isClearAllOpen && (
        <div className="fixed inset-0 bg-neutral-950/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 bg-rose-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-neutral-900 leading-snug">
                  ¿Vaciar todos los pedidos?
                </h3>
                <p className="text-xs text-neutral-500">
                  Esta acción no se puede deshacer
                </p>
              </div>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed bg-rose-50 border border-rose-100 rounded-xl p-3.5">
              Se eliminarán de forma permanente los <strong>{orders.length} pedidos</strong> de prueba almacenados en la base de datos de Firestore y en la memoria local.
            </p>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                disabled={isClearing}
                onClick={() => setIsClearAllOpen(false)}
                className="flex-1 py-2.5 px-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isClearing}
                onClick={async () => {
                  try {
                    setIsClearing(true);
                    await clearAllOrders();
                    setIsClearAllOpen(false);
                  } catch (e) {
                    console.error('Error clearing orders:', e);
                  } finally {
                    setIsClearing(false);
                  }
                }}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>{isClearing ? 'Eliminando...' : 'Sí, Vaciar Todos'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
