import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Pedido,
  DetallePedidoItem,
  TipoEntrega,
  MetodoPagoTipo,
  EstadoPedido,
  CanalTransferencia,
} from '../../types';
import { formatCurrency } from '../../utils/formatters';
import {
  X,
  Plus,
  Minus,
  Trash2,
  User,
  Phone,
  MapPin,
  FileText,
  DollarSign,
  Bike,
  Store,
  CheckCircle2,
  AlertCircle,
  Save,
} from 'lucide-react';

interface EditOrderModalProps {
  order: Pedido | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

export const EditOrderModal: React.FC<EditOrderModalProps> = ({
  order,
  isOpen,
  onClose,
  onSaved,
}) => {
  const { products, updateOrder } = useApp();

  if (!order || !isOpen) return null;

  // Form states initialized with order data
  const [nombre, setNombre] = useState(order.cliente.nombreCompleto || '');
  const [telefono, setTelefono] = useState(order.cliente.telefono || '');
  const [email, setEmail] = useState(order.cliente.email || '');
  const [direccion, setDireccion] = useState(order.cliente.direccion || '');
  const [tipoEntrega, setTipoEntrega] = useState<TipoEntrega>(order.tipoEntrega || 'domicilio');
  const [costoEnvio, setCostoEnvio] = useState<number>(order.costoEnvio || 0);

  const [metodoPago, setMetodoPago] = useState<MetodoPagoTipo>(order.metodoPago || 'efectivo');
  const [canalTransferencia, setCanalTransferencia] = useState<CanalTransferencia>(
    order.canalTransferencia || 'nequi'
  );
  const [estado, setEstado] = useState<EstadoPedido>(order.estado || 'Pendiente');
  const [notasCliente, setNotasCliente] = useState(order.notasCliente || '');

  // Items in order
  const [items, setItems] = useState<DetallePedidoItem[]>(order.items || []);
  const [selectedProductIdToAdd, setSelectedProductIdToAdd] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Subtotal and Total calculations
  const itemsSubtotal = useMemo(() => {
    return items.reduce((sum, it) => sum + (Number(it.subtotal) || 0), 0);
  }, [items]);

  const deliveryFee = tipoEntrega === 'domicilio' ? Number(costoEnvio || 0) : 0;
  const total = itemsSubtotal + deliveryFee;

  const handleUpdateItemQuantity = (index: number, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(index);
      return;
    }
    setItems((prev) =>
      prev.map((item, idx) => {
        if (idx === index) {
          const additionalsUnit = (item.adicionales || []).reduce(
            (s, a) => s + (Number(a.precio) || 0) * (a.cantidad || 1),
            0
          );
          const unitPrice = Number(item.precioUnitario) + additionalsUnit;
          return {
            ...item,
            cantidad: newQty,
            subtotal: unitPrice * newQty,
          };
        }
        return item;
      })
    );
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleAddProductToOrder = () => {
    if (!selectedProductIdToAdd) return;
    const prod = products.find((p) => p.id === selectedProductIdToAdd);
    if (!prod) return;

    const effectivePrice =
      prod.enPromocion && prod.precioPromocional ? prod.precioPromocional : prod.precioVenta;

    const newItem: DetallePedidoItem = {
      productoId: prod.id,
      nombreProducto: prod.nombre,
      cantidad: 1,
      precioUnitario: effectivePrice,
      precioOriginal: prod.precioVenta,
      enPromocion: Boolean(prod.enPromocion),
      ahorroItem: Math.max(0, prod.precioVenta - effectivePrice),
      adicionales: [],
      subtotal: effectivePrice,
    };

    setItems((prev) => [...prev, newItem]);
    setSelectedProductIdToAdd('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!nombre.trim()) {
      setErrorMessage('El nombre del cliente es obligatorio');
      return;
    }

    if (!telefono.trim()) {
      setErrorMessage('El teléfono del cliente es obligatorio');
      return;
    }

    if (tipoEntrega === 'domicilio' && !direccion.trim()) {
      setErrorMessage('Para pedidos a domicilio la dirección es obligatoria');
      return;
    }

    if (items.length === 0) {
      setErrorMessage('El pedido debe tener al menos un plato o producto');
      return;
    }

    setIsSaving(true);
    try {
      const updatedOrder: Pedido = {
        ...order,
        cliente: {
          nombreCompleto: nombre.trim(),
          telefono: telefono.trim(),
          email: email.trim() || 'cliente@local.com',
          direccion: tipoEntrega === 'domicilio' ? direccion.trim() : 'Recogida en local',
        },
        items,
        tipoEntrega,
        metodoPago,
        canalTransferencia: metodoPago === 'transferencia' ? canalTransferencia : undefined,
        costoEnvio: deliveryFee,
        subtotal: itemsSubtotal,
        total,
        estado,
        notasCliente: notasCliente.trim() || undefined,
        fechaActualizacion: new Date().toISOString(),
      };

      updateOrder(updatedOrder);
      if (onSaved) onSaved();
      onClose();
    } catch (err) {
      console.error('Error saving order edits:', err);
      setErrorMessage('Error al guardar las modificaciones del pedido.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-neutral-950/80 backdrop-blur-xs overscroll-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative m-auto w-full max-w-3xl bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col animate-in zoom-in-95 duration-200 border border-neutral-200 dark:border-neutral-800"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/70 dark:bg-neutral-850/60">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-black text-sm text-neutral-900 dark:text-white bg-neutral-200 dark:bg-neutral-700 px-2.5 py-0.5 rounded-lg">
                {order.codigoPedido}
              </span>
              <h2 className="font-black text-lg text-neutral-900 dark:text-white">
                Editar Pedido
              </h2>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Modifica datos del cliente, productos de la comanda, entrega y estado
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-500 dark:text-neutral-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMessage && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/60 rounded-2xl flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Section 1: Estado del Pedido */}
          <div className="space-y-2">
            <label className="block text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Estado del Pedido
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {(
                ['Pendiente', 'Confirmado', 'En preparación', 'En camino', 'Entregado', 'Cancelado'] as EstadoPedido[]
              ).map((est) => (
                <button
                  key={est}
                  type="button"
                  onClick={() => setEstado(est)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                    estado === est
                      ? 'bg-neutral-900 dark:bg-orange-600 text-white border-transparent shadow-xs'
                      : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-750'
                  }`}
                >
                  {est}
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Datos del Cliente */}
          <div className="space-y-3">
            <span className="block text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Datos del Cliente
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Nombre Completo *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-medium"
                    placeholder="Nombre del cliente"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Teléfono / WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono font-medium"
                    placeholder="Ej: 3001234567"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                  Dirección de Entrega {tipoEntrega === 'domicilio' && '*'}
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    disabled={tipoEntrega === 'recogida'}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white disabled:opacity-50"
                    placeholder={tipoEntrega === 'recogida' ? 'Recogida en local' : 'Dirección completa, barrio y referencias'}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Entrega y Pago */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <span className="block text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Tipo de Entrega
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setTipoEntrega('domicilio')}
                  className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    tipoEntrega === 'domicilio'
                      ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 text-orange-700 dark:text-orange-300'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <Bike className="w-4 h-4" />
                  <span>Domicilio</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTipoEntrega('recogida')}
                  className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    tipoEntrega === 'recogida'
                      ? 'bg-orange-50 dark:bg-orange-950/60 border-orange-500 text-orange-700 dark:text-orange-300'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  <span>En Local</span>
                </button>
              </div>

              {tipoEntrega === 'domicilio' && (
                <div className="pt-1">
                  <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                    Costo Domicilio ($COP)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="500"
                    value={costoEnvio}
                    onChange={(e) => setCostoEnvio(Number(e.target.value) || 0)}
                    className="w-full p-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-bold"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Método de Pago
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setMetodoPago('efectivo')}
                  className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    metodoPago === 'efectivo'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span>💵 Efectivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMetodoPago('transferencia')}
                  className={`p-2.5 rounded-xl border font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    metodoPago === 'transferencia'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                      : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <span>📲 Transferencia</span>
                </button>
              </div>

              {metodoPago === 'transferencia' && (
                <div className="pt-1">
                  <label className="block text-[11px] font-bold text-neutral-600 dark:text-neutral-400 mb-1">
                    Canal de Transferencia
                  </label>
                  <select
                    value={canalTransferencia}
                    onChange={(e) => setCanalTransferencia(e.target.value as CanalTransferencia)}
                    className="w-full p-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-bold"
                  >
                    <option value="nequi">Nequi</option>
                    <option value="bancolombia">Bancolombia</option>
                    <option value="daviplata">Daviplata</option>
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Section 4: Items / Platos en el pedido */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="block text-xs font-black uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Platos y Comanda ({items.length})
              </span>
              <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                Subtotal: <strong className="text-orange-600">{formatCurrency(itemsSubtotal)}</strong>
              </span>
            </div>

            {/* List of items */}
            <div className="space-y-2">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="p-3 bg-neutral-50 dark:bg-neutral-800/80 rounded-2xl border border-neutral-200 dark:border-neutral-700 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-neutral-900 dark:text-white block truncate">
                      {item.nombreProducto}
                    </span>
                    <span className="text-neutral-500 dark:text-neutral-400 text-[11px]">
                      {formatCurrency(item.precioUnitario)} c/u
                      {item.adicionales && item.adicionales.length > 0 && (
                        <span> • +{item.adicionales.map((a) => `${a.cantidad || 1}x ${a.nombre}`).join(', ')}</span>
                      )}
                    </span>
                  </div>

                  {/* Quantity Controls */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleUpdateItemQuantity(index, item.cantidad - 1)}
                      className="w-6 h-6 rounded-lg bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 text-neutral-700 dark:text-neutral-200 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-mono font-bold w-6 text-center text-neutral-900 dark:text-white">
                      {item.cantidad}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleUpdateItemQuantity(index, item.cantidad + 1)}
                      className="w-6 h-6 rounded-lg bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 text-neutral-700 dark:text-neutral-200 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <span className="font-black text-neutral-900 dark:text-white shrink-0 min-w-16 text-right">
                    {formatCurrency(item.subtotal)}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer shrink-0"
                    title="Eliminar plato de la comanda"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Quick add product row */}
            <div className="flex items-center gap-2 pt-1">
              <select
                value={selectedProductIdToAdd}
                onChange={(e) => setSelectedProductIdToAdd(e.target.value)}
                className="flex-1 p-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 font-medium"
              >
                <option value="">-- Agregar otro plato del menú --</option>
                {products
                  .filter((p) => p.activo)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({formatCurrency(p.precioVenta)})
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={handleAddProductToOrder}
                disabled={!selectedProductIdToAdd}
                className="px-3 py-2 bg-neutral-900 dark:bg-neutral-700 hover:bg-neutral-800 text-white rounded-xl text-xs font-bold disabled:opacity-40 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar</span>
              </button>
            </div>
          </div>

          {/* Section 5: Notas del cliente */}
          <div className="space-y-1 text-xs">
            <label className="block font-bold text-neutral-700 dark:text-neutral-300">
              Observaciones / Notas de Comanda
            </label>
            <textarea
              rows={2}
              value={notasCliente}
              onChange={(e) => setNotasCliente(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white resize-none"
              placeholder="Indicaciones especiales de entrega o preparación..."
            />
          </div>

          {/* Total Summary Footer */}
          <div className="p-4 bg-orange-50/80 dark:bg-orange-950/40 rounded-2xl border border-orange-200 dark:border-orange-900/60 flex items-center justify-between">
            <div>
              <span className="text-xs text-orange-900 dark:text-orange-300 block font-medium">
                Total a Cobrar:
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                Subtotal {formatCurrency(itemsSubtotal)} + Domicilio {formatCurrency(deliveryFee)}
              </span>
            </div>
            <span className="text-xl sm:text-2xl font-black text-orange-600 dark:text-orange-400">
              {formatCurrency(total)}
            </span>
          </div>

          {/* Modal Actions */}
          <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl font-medium text-xs sm:text-sm cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold rounded-xl shadow-md flex items-center gap-1.5 text-xs sm:text-sm cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : 'Guardar Cambios del Pedido'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
