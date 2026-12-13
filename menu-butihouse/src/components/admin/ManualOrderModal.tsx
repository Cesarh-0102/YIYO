import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Producto,
  Adicional,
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
  Search,
  User,
  Phone,
  MapPin,
  CreditCard,
  DollarSign,
  Bike,
  Store,
  ChefHat,
  CheckCircle2,
  FileText,
  AlertCircle,
  ShoppingBag,
} from 'lucide-react';

interface ManualOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderCreated?: (orderCode: string) => void;
}

export const ManualOrderModal: React.FC<ManualOrderModalProps> = ({
  isOpen,
  onClose,
  onOrderCreated,
}) => {
  const { products, categories, additionals, businessConfig, createManualOrder } = useApp();

  // Customer State
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [email, setEmail] = useState('');
  const [direccion, setDireccion] = useState('');
  const [tipoEntrega, setTipoEntrega] = useState<TipoEntrega>('domicilio');
  const [costoEnvio, setCostoEnvio] = useState<number>(businessConfig.costoDomicilioBase || 5000);

  // Payment & Status State
  const [metodoPago, setMetodoPago] = useState<MetodoPagoTipo>('efectivo');
  const [canalTransferencia, setCanalTransferencia] = useState<CanalTransferencia>('nequi');
  const [estadoInicial, setEstadoInicial] = useState<EstadoPedido>('Confirmado');
  const [notasGenerales, setNotasGenerales] = useState('');

  // Item Builder State
  const [searchProductTerm, setSearchProductTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('todas');
  const [selectedProduct, setSelectedProduct] = useState<Producto | null>(null);
  const [builderQuantity, setBuilderQuantity] = useState(1);
  const [builderAdditionalsQty, setBuilderAdditionalsQty] = useState<Record<string, number>>({});
  const [builderObservation, setBuilderObservation] = useState('');

  // Items added to the manual order
  const [orderItems, setOrderItems] = useState<DetallePedidoItem[]>([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Available additionals for the selected product with updated synced prices
  const availableAdditionals = useMemo(() => {
    if (!selectedProduct || !selectedProduct.adicionalesPermitidos) return [];
    return additionals
      .filter((adi) =>
        selectedProduct.adicionalesPermitidos?.includes(adi.id)
      )
      .map((adi) => {
        if (adi.productoId) {
          const linked = products.find((p) => p.id === adi.productoId);
          if (linked && linked.precioVenta > 0) {
            return { ...adi, precio: linked.precioVenta };
          }
        }
        return adi;
      });
  }, [selectedProduct, additionals, products]);

  // Filtered products list for selector
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.activo) return false;
      const matchesCat =
        selectedCategoryFilter === 'todas' || p.categoriaId === selectedCategoryFilter;
      const matchesSearch =
        searchProductTerm.trim() === '' ||
        p.nombre.toLowerCase().includes(searchProductTerm.toLowerCase()) ||
        p.descripcion?.toLowerCase().includes(searchProductTerm.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategoryFilter, searchProductTerm]);

  // Financial calculations
  const itemsSubtotal = useMemo(() => {
    return orderItems.reduce((acc, item) => acc + item.subtotal, 0);
  }, [orderItems]);

  const deliveryFeeEffective = tipoEntrega === 'domicilio' ? Number(costoEnvio || 0) : 0;
  const orderTotal = itemsSubtotal + deliveryFeeEffective;

  // Increment / Decrement additionals in builder
  const handleIncrementBuilderAdditional = (adi: Adicional) => {
    setBuilderAdditionalsQty((prev) => ({
      ...prev,
      [adi.id]: (prev[adi.id] || 0) + 1,
    }));
  };

  const handleDecrementBuilderAdditional = (adi: Adicional) => {
    setBuilderAdditionalsQty((prev) => {
      const curr = prev[adi.id] || 0;
      if (curr <= 1) {
        const copy = { ...prev };
        delete copy[adi.id];
        return copy;
      }
      return {
        ...prev,
        [adi.id]: curr - 1,
      };
    });
  };

  // Add constructed item to the list
  const handleAddItemToOrder = () => {
    if (!selectedProduct) return;

    const selectedAdditionalsList = availableAdditionals
      .filter((adi) => (builderAdditionalsQty[adi.id] || 0) > 0)
      .map((adi) => ({
        id: adi.id,
        nombre: adi.nombre,
        precio: adi.precio,
        cantidad: builderAdditionalsQty[adi.id] || 1,
      }));

    const additionalsTotal = selectedAdditionalsList.reduce(
      (sum, a) => sum + (Number(a.precio) || 0) * a.cantidad,
      0
    );
    const unitPrice = selectedProduct.precioVenta;
    const itemSubtotal = (unitPrice + additionalsTotal) * builderQuantity;

    const newItem: DetallePedidoItem = {
      productoId: selectedProduct.id,
      nombreProducto: selectedProduct.nombre,
      cantidad: builderQuantity,
      precioUnitario: unitPrice,
      adicionales: selectedAdditionalsList,
      observaciones: builderObservation.trim() || undefined,
      subtotal: itemSubtotal,
    };

    setOrderItems((prev) => [...prev, newItem]);

    // Reset item builder
    setSelectedProduct(null);
    setBuilderQuantity(1);
    setBuilderAdditionalsQty({});
    setBuilderObservation('');
    setSearchProductTerm('');
    setErrorMessage('');
  };

  // Remove item
  const handleRemoveItem = (index: number) => {
    setOrderItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Update item quantity
  const handleUpdateItemQuantity = (index: number, delta: number) => {
    setOrderItems((prev) =>
      prev
        .map((item, idx) => {
          if (idx === index) {
            const newQty = item.cantidad + delta;
            if (newQty <= 0) return null;
            const additionalsUnit = item.adicionales.reduce((s, a) => s + (Number(a.precio) || 0) * (a.cantidad || 1), 0);
            const unitPrice = item.precioUnitario + additionalsUnit;
            return {
              ...item,
              cantidad: newQty,
              subtotal: unitPrice * newQty,
            };
          }
          return item;
        })
        .filter((item): item is DetallePedidoItem => item !== null)
    );
  };

  // Submit manual order
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!nombre.trim()) {
      setErrorMessage('Por favor ingresa el nombre del cliente');
      return;
    }

    if (!telefono.trim()) {
      setErrorMessage('Por favor ingresa el número de teléfono o WhatsApp');
      return;
    }

    if (tipoEntrega === 'domicilio' && !direccion.trim()) {
      setErrorMessage('Para pedidos a domicilio es obligatorio indicar la dirección de entrega');
      return;
    }

    if (orderItems.length === 0) {
      setErrorMessage('Debes añadir al menos un plato o bebida a la comanda');
      return;
    }

    setIsSubmitting(true);

    try {
      const created = createManualOrder({
        cliente: {
          nombreCompleto: nombre.trim(),
          telefono: telefono.trim(),
          email: email.trim() || 'cliente@mostrador.com',
          direccion: tipoEntrega === 'domicilio' ? direccion.trim() : 'Recoge en Local / Mesa',
        },
        items: orderItems,
        tipoEntrega,
        metodoPago,
        canalTransferencia: metodoPago === 'transferencia' ? canalTransferencia : undefined,
        costoEnvio: deliveryFeeEffective,
        estado: estadoInicial,
        notasCliente: notasGenerales.trim() || undefined,
      });

      if (onOrderCreated) {
        onOrderCreated(created.codigoPedido);
      }
      onClose();
    } catch (err) {
      console.error('Error creating manual order:', err);
      setErrorMessage('Ocurrió un error al registrar el pedido manual. Intenta nuevamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-neutral-950/80 backdrop-blur-xs overscroll-none app-modal-overlay animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative m-auto w-full max-w-4xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] max-h-[92dvh] flex flex-col animate-in zoom-in-95 duration-200 border border-neutral-100 touch-auto"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-100 flex items-center justify-between bg-gradient-to-r from-neutral-900 to-neutral-800 text-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-md">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white leading-tight">
                Ingresar Pedido Manual / Comanda Directa
              </h2>
              <p className="text-xs text-neutral-300">
                Registra órdenes presenciales, por llamada o WhatsApp con descuento automático de inventario
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Cerrar ventana"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6 space-y-6">
          {errorMessage && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-800 text-xs sm:text-sm font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Grid: Left Column (Customer & Delivery) | Right Column (Payment & Initial Status) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            
            {/* Section 1: Customer Data */}
            <div className="bg-neutral-50/80 p-4 rounded-2xl border border-neutral-200/80 space-y-3.5">
              <div className="flex items-center gap-2 text-neutral-900 font-bold text-xs sm:text-sm pb-1 border-b border-neutral-200">
                <User className="w-4 h-4 text-orange-600" />
                <span>Datos del Cliente</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Nombre Completo *
                </label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej: Andrés Morales"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-xl border border-neutral-300 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 bg-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Teléfono / WhatsApp *
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      placeholder="300 123 4567"
                      className="w-full text-xs sm:text-sm pl-8 pr-3 py-2 rounded-xl border border-neutral-300 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Correo (Opcional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="correo@ejemplo.com"
                    className="w-full text-xs sm:text-sm px-3 py-2 rounded-xl border border-neutral-300 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 bg-white"
                  />
                </div>
              </div>

              {/* Delivery Type */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Tipo de Entrega *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTipoEntrega('domicilio');
                      setCostoEnvio(businessConfig.costoDomicilioBase || 5000);
                    }}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      tipoEntrega === 'domicilio'
                        ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-2xs'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    <Bike className="w-4 h-4" />
                    <span>A Domicilio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setTipoEntrega('recoger');
                      setCostoEnvio(0);
                    }}
                    className={`flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      tipoEntrega === 'recoger'
                        ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-2xs'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                    <span>Recoger / En Mesa</span>
                  </button>
                </div>
              </div>

              {/* Address / Location */}
              {tipoEntrega === 'domicilio' ? (
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Dirección de Entrega *
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={direccion}
                      onChange={(e) => setDireccion(e.target.value)}
                      placeholder="Calle 45 # 12-34, Apto 201"
                      className="w-full text-xs sm:text-sm pl-8 pr-3 py-2 rounded-xl border border-neutral-300 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 bg-white"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Número de Mesa o Identificador
                  </label>
                  <input
                    type="text"
                    value={direccion}
                    onChange={(e) => setDireccion(e.target.value)}
                    placeholder="Ej: Mesa 4, Barra, o Pedido para llevar"
                    className="w-full text-xs sm:text-sm px-3 py-2 rounded-xl border border-neutral-300 focus:outline-hidden focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 bg-white"
                  />
                </div>
              )}
            </div>

            {/* Section 2: Payment, Delivery Cost & Status */}
            <div className="bg-neutral-50/80 p-4 rounded-2xl border border-neutral-200/80 space-y-3.5">
              <div className="flex items-center gap-2 text-neutral-900 font-bold text-xs sm:text-sm pb-1 border-b border-neutral-200">
                <CreditCard className="w-4 h-4 text-orange-600" />
                <span>Pago y Estado Operativo</span>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  Método de Pago
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMetodoPago('efectivo')}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      metodoPago === 'efectivo'
                        ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-2xs'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    <DollarSign className="w-4 h-4" />
                    <span>Efectivo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMetodoPago('transferencia')}
                    className={`flex items-center justify-center gap-2 p-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      metodoPago === 'transferencia'
                        ? 'bg-orange-50 border-orange-500 text-orange-700 shadow-2xs'
                        : 'bg-white border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>Transferencia</span>
                  </button>
                </div>

                {metodoPago === 'transferencia' && (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[11px] font-semibold text-neutral-600">Canal:</span>
                    {(['nequi', 'daviplata', 'llave'] as CanalTransferencia[]).map((canal) => (
                      <button
                        key={canal}
                        type="button"
                        onClick={() => setCanalTransferencia(canal)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors ${
                          canalTransferencia === canal
                            ? 'bg-purple-600 text-white border-purple-600'
                            : 'bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                        }`}
                      >
                        {canal.toUpperCase()}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Initial Order Status */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Estado Inicial en Cocina
                </label>
                <select
                  value={estadoInicial}
                  onChange={(e) => setEstadoInicial(e.target.value as EstadoPedido)}
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-xl border border-neutral-300 focus:outline-hidden focus:border-orange-500 bg-white font-medium"
                >
                  <option value="Confirmado">Confirmado (Pasa a fila de cocina)</option>
                  <option value="En preparación">En preparación (Cocinándose ya)</option>
                  <option value="Pendiente">Pendiente (Por confirmar o verificar)</option>
                  <option value="En camino">En camino (Despachado a domicilio)</option>
                  <option value="Entregado">Entregado (Cobrado y servido al cliente)</option>
                </select>
              </div>

              {/* Delivery Fee Input */}
              {tipoEntrega === 'domicilio' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-neutral-700">
                      Costo de Domicilio ($)
                    </label>
                    <span className="text-[10px] text-neutral-500">Base sugerida configurada</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={costoEnvio}
                    onChange={(e) => setCostoEnvio(Number(e.target.value) || 0)}
                    className="w-full text-xs sm:text-sm px-3 py-2 rounded-xl border border-neutral-300 focus:outline-hidden focus:border-orange-500 bg-white"
                  />
                </div>
              )}

              {/* General Order Notes */}
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Instrucciones Generales del Pedido
                </label>
                <input
                  type="text"
                  value={notasGenerales}
                  onChange={(e) => setNotasGenerales(e.target.value)}
                  placeholder="Ej: Cliente pide servilletas extra, cambio de billete de $50k"
                  className="w-full text-xs sm:text-sm px-3 py-2 rounded-xl border border-neutral-300 focus:outline-hidden focus:border-orange-500 bg-white"
                />
              </div>

            </div>
          </div>

          {/* Section 3: Product Selector & Builder */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-orange-600" />
                <h3 className="font-bold text-neutral-900 text-sm sm:text-base">
                  Seleccionar Platos y Bebidas
                </h3>
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryFilter('todas')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    selectedCategoryFilter === 'todas'
                      ? 'bg-neutral-900 text-white'
                      : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                  }`}
                >
                  Todas
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(c.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
                      selectedCategoryFilter === c.id
                        ? 'bg-neutral-900 text-white'
                        : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                    }`}
                  >
                    {c.nombre}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Quick Search & Grid Selection */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchProductTerm}
                  onChange={(e) => setSearchProductTerm(e.target.value)}
                  placeholder="Buscar plato por nombre o descripción..."
                  className="w-full text-xs sm:text-sm pl-9 pr-3 py-2 rounded-xl border border-neutral-200 focus:outline-hidden focus:border-orange-500 bg-neutral-50/50"
                />
              </div>

              {/* Product Cards Picker (Scrollable Grid) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-52 overflow-y-auto p-1 border border-neutral-100 rounded-xl bg-neutral-50/30">
                {filteredProducts.map((p) => {
                  const isSelected = selectedProduct?.id === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedProduct(p);
                        setBuilderAdditionalsQty({});
                        setBuilderQuantity(1);
                      }}
                      className={`text-left p-2.5 rounded-xl border transition-all flex flex-col justify-between cursor-pointer ${
                        isSelected
                          ? 'border-orange-500 bg-orange-50/70 ring-2 ring-orange-500/20 shadow-2xs'
                          : 'border-neutral-200 hover:border-neutral-300 bg-white'
                      }`}
                    >
                      <div>
                        <span className="text-[10px] text-neutral-400 block uppercase font-bold tracking-wider">
                          {p.categoriaId}
                        </span>
                        <h4 className="font-bold text-xs text-neutral-900 line-clamp-1">
                          {p.nombre}
                        </h4>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs font-black text-orange-600">
                          {formatCurrency(p.precioVenta)}
                        </span>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-full bg-orange-600 text-white flex items-center justify-center text-[10px]">
                            ✓
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Customizer for Selected Product */}
            {selectedProduct && (
              <div className="p-3.5 bg-orange-50/40 border border-orange-200/80 rounded-xl space-y-3 animate-in fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-neutral-900">
                      Plato seleccionado: {selectedProduct.nombre}
                    </span>
                    <span className="text-xs font-bold text-orange-600 bg-orange-100 px-2 py-0.5 rounded-md">
                      {formatCurrency(selectedProduct.precioVenta)}
                    </span>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center bg-white border border-neutral-300 rounded-lg p-0.5 shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setBuilderQuantity(Math.max(1, builderQuantity - 1))}
                      className="w-7 h-7 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 rounded"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center font-bold text-xs text-neutral-900">
                      {builderQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setBuilderQuantity(builderQuantity + 1)}
                      className="w-7 h-7 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 rounded"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Available Additionals */}
                {availableAdditionals.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-orange-100">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-neutral-700 block">
                        Adicionales opcionales:
                      </span>
                      <span className="text-[10px] text-neutral-400">
                        Usa + / - para agregar múltiples cantidades
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {availableAdditionals.map((adi) => {
                        const qty = builderAdditionalsQty[adi.id] || 0;
                        const isChosen = qty > 0;
                        return (
                          <div
                            key={adi.id}
                            className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-xl border transition-colors ${
                              isChosen
                                ? 'bg-orange-50 text-orange-950 border-orange-400 font-semibold shadow-2xs'
                                : 'bg-white text-neutral-700 border-neutral-300 hover:border-neutral-400'
                            }`}
                          >
                            <span>{adi.nombre}</span>
                            <span className="text-orange-700 font-semibold text-[11px]">
                              +{formatCurrency(adi.precio)}
                            </span>
                            
                            {/* Stepper buttons */}
                            {qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => handleIncrementBuilderAdditional(adi)}
                                className="ml-1 w-5 h-5 bg-orange-100 hover:bg-orange-600 hover:text-white text-orange-800 rounded-md flex items-center justify-center font-bold text-xs transition-colors cursor-pointer"
                                title="Agregar adicional"
                              >
                                +
                              </button>
                            ) : (
                              <div className="ml-1 flex items-center bg-white rounded-lg border border-orange-300 px-1 py-0.5 gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDecrementBuilderAdditional(adi)}
                                  className="w-4 h-4 text-neutral-600 hover:text-orange-700 flex items-center justify-center text-xs font-bold"
                                >
                                  -
                                </button>
                                <span className="font-bold text-orange-600 text-[11px] px-0.5">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleIncrementBuilderAdditional(adi)}
                                  className="w-4 h-4 text-neutral-600 hover:text-orange-700 flex items-center justify-center text-xs font-bold"
                                >
                                  +
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Observation for this item */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={builderObservation}
                    onChange={(e) => setBuilderObservation(e.target.value)}
                    placeholder="Observaciones de este plato (ej: Sin cebolla, término medio, salsa aparte...)"
                    className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-neutral-300 focus:outline-hidden focus:border-orange-500 bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddItemToOrder}
                    className="bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold px-3.5 py-1.5 rounded-lg shadow-sm flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Añadir a comanda</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Live Order Items List & Summary */}
          <div className="bg-neutral-50/90 p-4 sm:p-5 rounded-2xl border border-neutral-200 space-y-3.5">
            <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
              <div className="flex items-center gap-2 text-neutral-900 font-bold text-xs sm:text-sm">
                <FileText className="w-4 h-4 text-orange-600" />
                <span>Resumen de la Comanda ({orderItems.length} {orderItems.length === 1 ? 'ítem' : 'ítems'})</span>
              </div>
              <span className="text-xs font-bold text-neutral-500">
                Subtotal: {formatCurrency(itemsSubtotal)}
              </span>
            </div>

            {orderItems.length === 0 ? (
              <div className="py-6 text-center text-neutral-400 text-xs sm:text-sm space-y-1">
                <ShoppingBag className="w-8 h-8 text-neutral-300 mx-auto" />
                <p className="font-semibold text-neutral-600">No hay platos en la comanda aún</p>
                <p className="text-neutral-400 text-xs">Selecciona un plato en el panel superior para añadirlo</p>
              </div>
            ) : (
              <div className="space-y-2">
                {orderItems.map((item, idx) => (
                  <div
                    key={`${item.productoId}-${idx}`}
                    className="flex items-center justify-between gap-3 p-3 bg-white rounded-xl border border-neutral-200/90 shadow-2xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-neutral-900 truncate">
                          {item.nombreProducto}
                        </span>
                        <span className="text-[11px] text-neutral-400 font-semibold">
                          ({formatCurrency(item.precioUnitario)} c/u)
                        </span>
                      </div>

                      {item.adicionales.length > 0 && (
                        <p className="text-[11px] text-orange-700 font-medium">
                          + Adicionales: {item.adicionales.map((a) => {
                            const qty = a.cantidad && a.cantidad > 1 ? ` (x${a.cantidad})` : '';
                            const totalAdi = (Number(a.precio) || 0) * (a.cantidad || 1);
                            return `${a.nombre}${qty} (+${formatCurrency(totalAdi)})`;
                          }).join(', ')}
                        </p>
                      )}

                      {item.observaciones && (
                        <p className="text-[11px] text-neutral-500 italic">
                          Nota: {item.observaciones}
                        </p>
                      )}
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex items-center bg-neutral-100 border border-neutral-200 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateItemQuantity(idx, -1)}
                          className="w-6 h-6 flex items-center justify-center text-neutral-600 hover:bg-white rounded"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center font-bold text-xs text-neutral-900">
                          {item.cantidad}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUpdateItemQuantity(idx, 1)}
                          className="w-6 h-6 flex items-center justify-center text-neutral-600 hover:bg-white rounded"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <span className="text-xs sm:text-sm font-black text-neutral-900 w-20 text-right">
                        {formatCurrency(item.subtotal)}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="w-7 h-7 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 flex items-center justify-center transition-colors"
                        title="Eliminar de la comanda"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Financial Breakdown Card */}
            {orderItems.length > 0 && (
              <div className="pt-3 border-t border-neutral-200 space-y-1.5 text-xs text-neutral-600">
                <div className="flex justify-between">
                  <span>Subtotal platos:</span>
                  <span className="font-semibold text-neutral-900">{formatCurrency(itemsSubtotal)}</span>
                </div>
                {tipoEntrega === 'domicilio' && (
                  <div className="flex justify-between">
                    <span>Costo de envío:</span>
                    <span className="font-semibold text-neutral-900">{formatCurrency(deliveryFeeEffective)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm sm:text-base font-black text-neutral-900 pt-1.5 border-t border-neutral-200">
                  <span>TOTAL A COBRAR:</span>
                  <span className="text-orange-600">{formatCurrency(orderTotal)}</span>
                </div>
              </div>
            )}
          </div>

          {/* Modal Footer Controls */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-neutral-100">
            <div className="text-xs text-neutral-500 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>El inventario y el panel de cocina se sincronizan automáticamente.</span>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-neutral-200 text-neutral-700 hover:bg-neutral-100 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmitting || orderItems.length === 0}
                className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 active:bg-orange-800 disabled:bg-neutral-300 text-white text-xs sm:text-sm font-bold shadow-md shadow-orange-600/20 disabled:shadow-none flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Registrar Pedido Manual</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
