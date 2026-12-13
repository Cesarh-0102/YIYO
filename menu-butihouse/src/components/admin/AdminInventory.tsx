import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { InsumoInventario, UnidadMedida, TipoMovimientoInventario, Producto } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import {
  Boxes,
  Plus,
  ArrowDownRight,
  ArrowUpRight,
  AlertTriangle,
  Search,
  Edit2,
  Trash2,
  Check,
  X,
  FileSpreadsheet,
  Layers,
  DollarSign,
  TrendingUp,
  Percent,
} from 'lucide-react';
import { ExcelImporterModal } from './ExcelImporterModal';

export const AdminInventory: React.FC = () => {
  const {
    inventory,
    inventoryMovements,
    products,
    categories,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    registerInventoryMovement,
    saveProduct,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'insumos' | 'productos' | 'movimientos'>('insumos');
  const [searchTerm, setSearchTerm] = useState('');
  const [showExcelModal, setShowExcelModal] = useState(false);

  // New Insumo Modal State
  const [showAddInsumoModal, setShowAddInsumoModal] = useState(false);
  const [nombre, setNombre] = useState('');
  const [unidadMedida, setUnidadMedida] = useState<UnidadMedida>('kg');
  const [stockActual, setStockActual] = useState<number>(10);
  const [stockMinimo, setStockMinimo] = useState<number>(3);
  const [costoUnitario, setCostoUnitario] = useState<number>(15000);

  // Edit Insumo Modal State
  const [editingInsumo, setEditingInsumo] = useState<InsumoInventario | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editUnidadMedida, setEditUnidadMedida] = useState<UnidadMedida>('kg');
  const [editStockActual, setEditStockActual] = useState<number>(0);
  const [editStockMinimo, setEditStockMinimo] = useState<number>(0);
  const [editCostoUnitario, setEditCostoUnitario] = useState<number>(0);

  // Quick In-line Edit for Insumo Cost
  const [inlineEditingInsumoId, setInlineEditingInsumoId] = useState<string | null>(null);
  const [inlineInsumoCost, setInlineInsumoCost] = useState<number | ''>('');

  // Quick In-line Edit for Product Price
  const [inlineEditingProductId, setInlineEditingProductId] = useState<string | null>(null);
  const [inlineProductPrice, setInlineProductPrice] = useState<number | ''>('');

  // Edit Product Price Modal State
  const [editingProductForPrice, setEditingProductForPrice] = useState<Producto | null>(null);
  const [dishNewPrice, setDishNewPrice] = useState<number>(0);

  // Register Movement Modal State
  const [movementInsumo, setMovementInsumo] = useState<InsumoInventario | null>(null);
  const [tipoMov, setTipoMov] = useState<TipoMovimientoInventario>('entrada');
  const [cantidadMov, setCantidadMov] = useState<number>(5);
  const [motivoMov, setMotivoMov] = useState('');

  // Delete Insumo confirmation
  const [itemToDelete, setItemToDelete] = useState<InsumoInventario | null>(null);

  // Inventory Alerts & Totals
  const lowStockItems = inventory.filter(
    (item) => item.stockActual <= item.stockMinimo && item.stockActual > 0
  );
  const outOfStockItems = inventory.filter((item) => item.stockActual <= 0);
  const totalInventoryValuation = inventory.reduce(
    (sum, item) => sum + item.stockActual * item.costoUnitario,
    0
  );

  // Helper for recipe cost calculation
  const getProductRecipeCost = (product: Producto): number => {
    if (product.receta && product.receta.length > 0) {
      return product.receta.reduce((sum, item) => {
        const inv = inventory.find((i) => i.id === item.insumoId);
        const unitCost = inv ? inv.costoUnitario : (item.costoAproximado / (item.cantidad || 1));
        return sum + unitCost * item.cantidad;
      }, 0);
    }
    return product.costoEstimado || 0;
  };

  const calculateMargin = (sellingPrice: number, cost: number): number => {
    if (sellingPrice <= 0) return 0;
    return Math.round(((sellingPrice - cost) / sellingPrice) * 100);
  };

  const handleCreateInsumo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    addInventoryItem({
      nombre: nombre.trim(),
      unidadMedida,
      stockActual: Number(stockActual),
      stockMinimo: Number(stockMinimo),
      costoUnitario: Number(costoUnitario),
    });

    setShowAddInsumoModal(false);
    setNombre('');
    setStockActual(10);
    setStockMinimo(3);
    setCostoUnitario(15000);
  };

  const handleOpenEditInsumo = (item: InsumoInventario) => {
    setEditingInsumo(item);
    setEditNombre(item.nombre);
    setEditUnidadMedida(item.unidadMedida);
    setEditStockActual(item.stockActual);
    setEditStockMinimo(item.stockMinimo);
    setEditCostoUnitario(item.costoUnitario);
  };

  const handleSaveEditInsumo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInsumo || !editNombre.trim()) return;

    updateInventoryItem({
      ...editingInsumo,
      nombre: editNombre.trim(),
      unidadMedida: editUnidadMedida,
      stockActual: Number(editStockActual),
      stockMinimo: Number(editStockMinimo),
      costoUnitario: Number(editCostoUnitario),
      fechaActualizacion: new Date().toISOString(),
    });

    setEditingInsumo(null);
  };

  // Inline Insumo Cost handlers
  const handleStartInlineEditInsumo = (item: InsumoInventario) => {
    setInlineEditingInsumoId(item.id);
    setInlineInsumoCost(item.costoUnitario);
  };

  const handleSaveInlineInsumoCost = (item: InsumoInventario) => {
    if (inlineInsumoCost !== '' && inlineInsumoCost >= 0) {
      updateInventoryItem({
        ...item,
        costoUnitario: Number(inlineInsumoCost),
        fechaActualizacion: new Date().toISOString(),
      });
    }
    setInlineEditingInsumoId(null);
  };

  // Inline Product Price handlers
  const handleStartInlineEditProduct = (prod: Producto) => {
    setInlineEditingProductId(prod.id);
    setInlineProductPrice(prod.precioVenta);
  };

  const handleSaveInlineProductPrice = (prod: Producto) => {
    if (inlineProductPrice !== '' && inlineProductPrice > 0) {
      saveProduct({
        ...prod,
        precioVenta: Number(inlineProductPrice),
      });
    }
    setInlineEditingProductId(null);
  };

  const handleOpenEditProductPriceModal = (prod: Producto) => {
    setEditingProductForPrice(prod);
    setDishNewPrice(prod.precioVenta);
  };

  const handleSaveDishPriceModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProductForPrice || dishNewPrice <= 0) return;

    saveProduct({
      ...editingProductForPrice,
      precioVenta: Number(dishNewPrice),
    });

    setEditingProductForPrice(null);
  };

  const handleRegisterMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementInsumo || cantidadMov <= 0) return;

    registerInventoryMovement(
      movementInsumo.id,
      tipoMov,
      Number(cantidadMov),
      motivoMov.trim() || `Registro manual de ${tipoMov}`
    );

    setMovementInsumo(null);
    setCantidadMov(5);
    setMotivoMov('');
  };

  // Filtered lists
  const filteredInventory = inventory.filter((item) =>
    item.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredProducts = products.filter((p) =>
    p.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.categoriaId.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Header & Main Navigation Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white flex items-center gap-2">
            <Boxes className="w-6 h-6 text-orange-600 dark:text-orange-500" />
            <span>Inventario, Precios y Kárdex</span>
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
            Edita costos de materias primas, ajusta precios de venta de platos y monitorea existencias en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Main Subtabs */}
          <div className="bg-neutral-100 dark:bg-neutral-800/80 p-1 rounded-2xl flex items-center border border-neutral-200 dark:border-neutral-700 shadow-2xs">
            <button
              type="button"
              onClick={() => setActiveTab('insumos')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'insumos'
                  ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Insumos & Costos ({inventory.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('productos')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'productos'
                  ? 'bg-orange-600 text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <DollarSign className="w-3.5 h-3.5" />
              <span>Precios de Platos ({products.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('movimientos')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'movimientos'
                  ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-sm'
                  : 'text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5" />
              <span>Kárdex ({inventoryMovements.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowExcelModal(true)}
            className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
            title="Importar insumos y recetas desde archivo Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span className="hidden sm:inline">Excel</span>
          </button>

          {activeTab === 'insumos' && (
            <button
              type="button"
              onClick={() => setShowAddInsumoModal(true)}
              className="flex items-center gap-1.5 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Insumo</span>
            </button>
          )}
        </div>
      </div>

      {/* Search and Quick Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-neutral-900 p-3.5 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 shadow-2xs transition-colors">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
          <input
            type="text"
            placeholder={
              activeTab === 'insumos'
                ? 'Buscar insumo o ingrediente...'
                : activeTab === 'productos'
                ? 'Buscar plato para editar precio...'
                : 'Buscar movimiento...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 dark:placeholder:text-neutral-500 rounded-xl focus:bg-white dark:focus:bg-neutral-750 focus:outline-hidden focus:ring-2 focus:ring-orange-500/30 font-medium"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 w-full sm:w-auto justify-between sm:justify-end">
          {activeTab === 'insumos' && (
            <span className="font-semibold text-neutral-700 dark:text-neutral-300">
              Valorización total: <strong className="text-emerald-700 dark:text-emerald-400">{formatCurrency(totalInventoryValuation)}</strong>
            </span>
          )}
          {activeTab === 'productos' && (
            <span className="font-semibold text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 px-2.5 py-1 rounded-lg border border-orange-200 dark:border-orange-800/60">
              💡 Haz clic en el lápiz o en cualquier precio para modificarlo al instante
            </span>
          )}
        </div>
      </div>

      {/* Alert Cards (Bajo stock y agotados) */}
      {activeTab === 'insumos' && (lowStockItems.length > 0 || outOfStockItems.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {lowStockItems.length > 0 && (
            <div className="p-3.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/60 rounded-2xl flex items-start gap-3 text-amber-900 dark:text-amber-200 text-xs">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">
                  Alerta: {lowStockItems.length} insumo(s) con stock bajo
                </span>
                <p className="text-amber-800 dark:text-amber-300 mt-0.5">
                  {lowStockItems.map((i) => `${i.nombre} (${i.stockActual} ${i.unidadMedida})`).join(', ')}
                </p>
              </div>
            </div>
          )}

          {outOfStockItems.length > 0 && (
            <div className="p-3.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/60 rounded-2xl flex items-start gap-3 text-rose-900 dark:text-rose-200 text-xs">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">
                  ¡Atención! {outOfStockItems.length} insumo(s) agotados
                </span>
                <p className="text-rose-800 dark:text-rose-300 mt-0.5">
                  {outOfStockItems.map((i) => i.nombre).join(', ')}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 1: INSUMOS & COSTOS UNITARIOS                    */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'insumos' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-neutral-50 dark:bg-neutral-850 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Materia Prima / Insumo</th>
                  <th className="p-3.5">Stock Actual</th>
                  <th className="p-3.5">Stock Mínimo</th>
                  <th className="p-3.5">
                    <span className="flex items-center gap-1">
                      <span>Costo Unitario ($COP)</span>
                      <span className="text-[9px] text-orange-600 dark:text-orange-400 lowercase bg-orange-50 dark:bg-orange-950/60 px-1 rounded font-normal">editable</span>
                    </span>
                  </th>
                  <th className="p-3.5">Estado</th>
                  <th className="p-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-neutral-900 dark:text-neutral-100">
                {filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-neutral-400 dark:text-neutral-500">
                      No se encontraron insumos.
                    </td>
                  </tr>
                ) : (
                  filteredInventory.map((item) => {
                    const isLow = item.stockActual <= item.stockMinimo && item.stockActual > 0;
                    const isOut = item.stockActual <= 0;
                    const isEditingCost = inlineEditingInsumoId === item.id;

                    return (
                      <tr key={item.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/50 transition-colors group">
                        <td className="p-3.5">
                          <div className="font-bold text-neutral-900 dark:text-white">{item.nombre}</div>
                          <span className="text-[10px] text-neutral-400 dark:text-neutral-500">ID: {item.id}</span>
                        </td>
                        <td className="p-3.5 font-black text-neutral-900 dark:text-white">
                          {item.stockActual} <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">{item.unidadMedida}</span>
                        </td>
                        <td className="p-3.5 text-neutral-600 dark:text-neutral-300">
                          {item.stockMinimo} {item.unidadMedida}
                        </td>
                        
                        {/* Costo Unitario con Edición Rápida */}
                        <td className="p-3.5">
                          {isEditingCost ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-neutral-500 dark:text-neutral-400">$</span>
                              <input
                                type="number"
                                min="0"
                                step="100"
                                autoFocus
                                value={inlineInsumoCost}
                                onChange={(e) => setInlineInsumoCost(e.target.value === '' ? '' : Number(e.target.value))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveInlineInsumoCost(item);
                                  if (e.key === 'Escape') setInlineEditingInsumoId(null);
                                }}
                                className="w-24 px-2 py-1 bg-white dark:bg-neutral-800 border-2 border-orange-500 rounded-lg text-xs font-bold text-neutral-900 dark:text-white focus:outline-hidden"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveInlineInsumoCost(item)}
                                className="p-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer"
                                title="Guardar costo"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlineEditingInsumoId(null)}
                                className="p-1 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 rounded-lg cursor-pointer"
                                title="Cancelar"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div
                              onClick={() => handleStartInlineEditInsumo(item)}
                              className="inline-flex items-center gap-1.5 cursor-pointer px-2 py-1 rounded-lg hover:bg-orange-50 dark:hover:bg-neutral-800 border border-transparent hover:border-orange-200 dark:hover:border-orange-900/60 transition-all"
                              title="Haz clic para editar costo unitario rápidamente"
                            >
                              <span className="font-bold text-neutral-900 dark:text-white">
                                {formatCurrency(item.costoUnitario)}
                              </span>
                              <span className="text-[11px] text-neutral-500 dark:text-neutral-400">/ {item.unidadMedida}</span>
                              <Edit2 className="w-3 h-3 text-neutral-400 group-hover:text-orange-600 opacity-60 group-hover:opacity-100 ml-1" />
                            </div>
                          )}
                        </td>

                        <td className="p-3.5">
                          {isOut ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60">
                              Agotado
                            </span>
                          ) : isLow ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60">
                              Stock Bajo
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60">
                              Óptimo
                            </span>
                          )}
                        </td>

                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEditInsumo(item)}
                              className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-orange-50 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                              title="Editar datos y costo del insumo"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setMovementInsumo(item)}
                              className="px-2.5 py-1 text-xs font-bold text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors cursor-pointer"
                            >
                              Ajustar / Mover
                            </button>
                            <button
                              type="button"
                              onClick={() => setItemToDelete(item)}
                              className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                              title="Eliminar insumo"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 2: PLATOS & PRECIOS DE VENTA (EDICIÓN DIRECTA)    */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'productos' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 overflow-hidden shadow-2xs">
          <div className="p-3.5 bg-neutral-50/80 dark:bg-neutral-850 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <div>
              <h3 className="font-black text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                <span>Gestión Directa de Precios de Venta de Platos</span>
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Cambia el precio de venta de cualquier plato directamente aquí. El margen de ganancia se recalculará automáticamente.
              </p>
            </div>
            <span className="text-xs font-bold text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-800 px-3 py-1 rounded-xl border border-neutral-200 dark:border-neutral-700">
              {filteredProducts.length} Platos
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-neutral-50 dark:bg-neutral-850 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Plato / Producto</th>
                  <th className="p-3.5">Categoría</th>
                  <th className="p-3.5">Costo de Producción</th>
                  <th className="p-3.5">
                    <span className="flex items-center gap-1">
                      <span>Precio de Venta ($COP)</span>
                      <span className="text-[9px] text-orange-600 dark:text-orange-400 lowercase bg-orange-50 dark:bg-orange-950/60 px-1 rounded font-normal">editable</span>
                    </span>
                  </th>
                  <th className="p-3.5">Margen de Ganancia</th>
                  <th className="p-3.5">Ganancia Neta</th>
                  <th className="p-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-neutral-900 dark:text-neutral-100">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-neutral-400 dark:text-neutral-500">
                      No se encontraron platos.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((prod) => {
                    const cost = getProductRecipeCost(prod);
                    const margin = calculateMargin(prod.precioVenta, cost);
                    const netProfit = prod.precioVenta - cost;
                    const isLowMargin = margin < 40;
                    const isEditingPrice = inlineEditingProductId === prod.id;
                    const cat = categories.find((c) => c.id === prod.categoriaId);

                    return (
                      <tr key={prod.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/50 transition-colors group">
                        {/* Plato Info */}
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={prod.imagenUrl}
                              alt={prod.nombre}
                              className="w-10 h-10 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  '/images/logobutihouse.jpeg';
                              }}
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-neutral-900 dark:text-white block truncate">
                                {prod.nombre}
                              </span>
                              <span className="text-[10px] text-neutral-400 dark:text-neutral-500">
                                Stock: {prod.stockDisponible} porciones
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Categoría */}
                        <td className="p-3.5">
                          <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                            {cat?.nombre || prod.categoriaId}
                          </span>
                        </td>

                        {/* Costo Escandallo */}
                        <td className="p-3.5">
                          <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                            {formatCurrency(cost)}
                          </span>
                          {prod.receta && prod.receta.length > 0 && (
                            <span className="text-[10px] text-neutral-400 dark:text-neutral-500 block">
                              {prod.receta.length} insumos
                            </span>
                          )}
                        </td>

                        {/* Precio de Venta (Edición rápida) */}
                        <td className="p-3.5">
                          {isEditingPrice ? (
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-neutral-500 dark:text-neutral-400">$</span>
                              <input
                                type="number"
                                min="0"
                                step="500"
                                autoFocus
                                value={inlineProductPrice}
                                onChange={(e) => setInlineProductPrice(e.target.value === '' ? '' : Number(e.target.value))}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSaveInlineProductPrice(prod);
                                  if (e.key === 'Escape') setInlineEditingProductId(null);
                                }}
                                className="w-28 px-2 py-1 bg-white dark:bg-neutral-800 border-2 border-orange-500 rounded-lg text-xs font-bold text-neutral-900 dark:text-white focus:outline-hidden"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveInlineProductPrice(prod)}
                                className="p-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer"
                                title="Guardar precio"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setInlineEditingProductId(null)}
                                className="p-1 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 rounded-lg cursor-pointer"
                                title="Cancelar"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div
                              onClick={() => handleStartInlineEditProduct(prod)}
                              className="inline-flex items-center gap-1.5 cursor-pointer px-2.5 py-1 rounded-xl bg-orange-50/50 dark:bg-neutral-800 hover:bg-orange-100/80 dark:hover:bg-neutral-750 border border-orange-200/60 dark:border-orange-900/60 hover:border-orange-400 transition-all"
                              title="Haz clic para editar el precio de venta"
                            >
                              <span className="font-black text-sm text-neutral-900 dark:text-white">
                                {formatCurrency(prod.precioVenta)}
                              </span>
                              <Edit2 className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 ml-1" />
                            </div>
                          )}
                        </td>

                        {/* Margen % */}
                        <td className="p-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black ${
                              isLowMargin
                                ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60'
                                : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/60'
                            }`}
                          >
                            <Percent className="w-3 h-3" />
                            <span>{margin}%</span>
                          </span>
                        </td>

                        {/* Ganancia Neta */}
                        <td className="p-3.5 font-bold text-emerald-700 dark:text-emerald-400">
                          +{formatCurrency(netProfit)}
                        </td>

                        {/* Acciones */}
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenEditProductPriceModal(prod)}
                            className="px-3 py-1.5 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white text-xs font-bold rounded-xl transition-all shadow-2xs cursor-pointer inline-flex items-center gap-1"
                          >
                            <DollarSign className="w-3.5 h-3.5 text-orange-400 dark:text-white" />
                            <span>Ajustar Precio</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* TAB 3: MOVIMIENTOS KÁRDEX                            */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'movimientos' && (
        <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/80 dark:border-neutral-800 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-neutral-50 dark:bg-neutral-850 border-b border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-3.5">Fecha</th>
                  <th className="p-3.5">Insumo</th>
                  <th className="p-3.5">Tipo Movimiento</th>
                  <th className="p-3.5">Cantidad</th>
                  <th className="p-3.5">Motivo</th>
                  <th className="p-3.5">Responsable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 text-neutral-900 dark:text-neutral-100">
                {inventoryMovements.map((mov) => {
                  const isEntrada = mov.tipo === 'entrada';
                  const isMerma = mov.tipo === 'merma';

                  return (
                    <tr key={mov.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/50 transition-colors">
                      <td className="p-3.5 text-neutral-500 dark:text-neutral-400 text-xs font-mono">{mov.fecha}</td>
                      <td className="p-3.5 font-bold text-neutral-900 dark:text-white">{mov.nombreInsumo}</td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            isEntrada
                              ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300'
                              : isMerma
                              ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300'
                              : 'bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300'
                          }`}
                        >
                          {isEntrada ? <ArrowDownRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          <span className="capitalize">{mov.tipo.replace('_', ' ')}</span>
                        </span>
                      </td>
                      <td className="p-3.5 font-black text-neutral-900 dark:text-white">
                        {isEntrada ? `+${mov.cantidad}` : `-${mov.cantidad}`}
                      </td>
                      <td className="p-3.5 text-neutral-600 dark:text-neutral-300 italic text-xs">{mov.motivo}</td>
                      <td className="p-3.5 text-neutral-500 dark:text-neutral-400 text-xs">{mov.usuarioNombre}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: EDITAR INSUMO COMPLETO                        */}
      {/* ---------------------------------------------------- */}
      {editingInsumo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl p-6 space-y-4 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-neutral-900 dark:text-white">Editar Insumo</h3>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">Actualizar costo y existencias</span>
                </div>
              </div>
              <button
                onClick={() => setEditingInsumo(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditInsumo} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Nombre del Insumo *</label>
                <input
                  type="text"
                  required
                  value={editNombre}
                  onChange={(e) => setEditNombre(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Unidad de Medida</label>
                  <select
                    value={editUnidadMedida}
                    onChange={(e) => setEditUnidadMedida(e.target.value as UnidadMedida)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-medium"
                  >
                    <option value="kg">Kilogramos (kg)</option>
                    <option value="gr">Gramos (gr)</option>
                    <option value="unidades">Unidades</option>
                    <option value="paquetes">Paquetes</option>
                    <option value="litros">Litros</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Stock Actual</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={editStockActual}
                    onChange={(e) => setEditStockActual(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Stock Mínimo (Alerta)</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={editStockMinimo}
                    onChange={(e) => setEditStockMinimo(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Costo Unitario ($COP) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    required
                    value={editCostoUnitario}
                    onChange={(e) => setEditCostoUnitario(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border-2 border-orange-400 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-xl text-[11px] text-amber-800 dark:text-amber-300">
                💡 <strong>Aviso automático:</strong> Si cambias el costo de este insumo, el sistema actualizará el escandallo de todos los platos que lo usan y te sugerirá nuevos precios de venta si el margen baja.
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setEditingInsumo(null)}
                  className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl cursor-pointer font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl cursor-pointer shadow-md shadow-orange-600/20"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: AJUSTAR PRECIO DE PLATO Y PREVISUALIZAR MARGEN */}
      {/* ---------------------------------------------------- */}
      {editingProductForPrice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl p-6 space-y-4 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={editingProductForPrice.imagenUrl}
                  alt={editingProductForPrice.nombre}
                  className="w-10 h-10 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h3 className="font-bold text-base text-neutral-900 dark:text-white leading-tight">
                    {editingProductForPrice.nombre}
                  </h3>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">Ajuste de Precio y Margen</span>
                </div>
              </div>
              <button
                onClick={() => setEditingProductForPrice(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDishPriceModal} className="space-y-4 text-xs sm:text-sm">
              {/* Cost and Margin Live Calculator */}
              {(() => {
                const cost = getProductRecipeCost(editingProductForPrice);
                const projectedMargin = calculateMargin(dishNewPrice, cost);
                const netProfit = dishNewPrice - cost;

                return (
                  <div className="p-4 bg-neutral-50 dark:bg-neutral-850 rounded-2xl border border-neutral-200/80 dark:border-neutral-750 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-neutral-500 dark:text-neutral-400 block">Costo de Producción:</span>
                        <strong className="text-neutral-900 dark:text-white font-bold">{formatCurrency(cost)}</strong>
                      </div>
                      <div>
                        <span className="text-neutral-500 dark:text-neutral-400 block">Precio Actual:</span>
                        <strong className="text-neutral-900 dark:text-white font-bold">{formatCurrency(editingProductForPrice.precioVenta)}</strong>
                      </div>
                    </div>

                    <div className="border-t border-neutral-200/60 dark:border-neutral-700 pt-2 grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-neutral-500 dark:text-neutral-400 text-[11px] block">Margen Proyectado:</span>
                        <span
                          className={`inline-flex items-center gap-1 font-black text-sm ${
                            projectedMargin < 40 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>{projectedMargin}%</span>
                        </span>
                      </div>
                      <div>
                        <span className="text-neutral-500 dark:text-neutral-400 text-[11px] block">Ganancia Neta:</span>
                        <span className="font-black text-sm text-emerald-700 dark:text-emerald-400">
                          +{formatCurrency(netProfit)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div>
                <label className="block font-bold text-neutral-800 dark:text-neutral-200 mb-1.5">
                  Nuevo Precio de Venta ($COP) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-bold text-neutral-500 dark:text-neutral-400 text-sm">$</span>
                  <input
                    type="number"
                    step="500"
                    min="1000"
                    required
                    value={dishNewPrice || ''}
                    onChange={(e) => setDishNewPrice(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl border-2 border-orange-500 bg-white dark:bg-neutral-800 text-base font-black text-neutral-900 dark:text-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setEditingProductForPrice(null)}
                  className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl cursor-pointer font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl cursor-pointer shadow-md shadow-orange-600/20"
                >
                  Guardar Nuevo Precio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: REGISTRAR MOVIMIENTO KÁRDEX                   */}
      {/* ---------------------------------------------------- */}
      {movementInsumo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl p-6 space-y-4 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <div>
                <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                  Registrar Movimiento: {movementInsumo.nombre}
                </h3>
                <span className="text-xs text-neutral-500 dark:text-neutral-400">
                  Stock actual: <strong>{movementInsumo.stockActual} {movementInsumo.unidadMedida}</strong>
                </span>
              </div>
              <button
                onClick={() => setMovementInsumo(null)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterMovement} className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Tipo de Movimiento *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTipoMov('entrada')}
                    className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      tipoMov === 'entrada'
                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    📥 Entrada / Compra
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoMov('salida_venta')}
                    className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      tipoMov === 'salida_venta'
                        ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    📤 Salida (Cocina)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoMov('merma')}
                    className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      tipoMov === 'merma'
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    ⚠️ Merma / Daño
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoMov('ajuste')}
                    className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                      tipoMov === 'ajuste'
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300'
                        : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    🔄 Ajuste Kárdex
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Cantidad ({movementInsumo.unidadMedida}) *
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={cantidadMov}
                    onChange={(e) => setCantidadMov(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Motivo / Factura</label>
                  <input
                    type="text"
                    placeholder="Ej: Compra proveedor"
                    value={motivoMov}
                    onChange={(e) => setMotivoMov(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setMovementInsumo(null)}
                  className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white font-bold rounded-xl cursor-pointer"
                >
                  Registrar Movimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: NUEVO INSUMO                                  */}
      {/* ---------------------------------------------------- */}
      {showAddInsumoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl p-6 space-y-4 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-neutral-900 dark:bg-orange-600 text-white flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-neutral-900 dark:text-white">Nuevo Insumo</h3>
                  <span className="text-xs text-neutral-500 dark:text-neutral-400">Materia prima para recetas</span>
                </div>
              </div>
              <button
                onClick={() => setShowAddInsumoModal(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateInsumo} className="space-y-3 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Nombre del Insumo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Butifarra Soledeña Premium, Bollo de Yuca..."
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold focus:outline-hidden focus:ring-2 focus:ring-orange-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Unidad de Medida</label>
                  <select
                    value={unidadMedida}
                    onChange={(e) => setUnidadMedida(e.target.value as UnidadMedida)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-medium"
                  >
                    <option value="kg">Kilogramos (kg)</option>
                    <option value="gr">Gramos (gr)</option>
                    <option value="unidades">Unidades</option>
                    <option value="paquetes">Paquetes</option>
                    <option value="litros">Litros</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Stock Inicial</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={stockActual || ''}
                    onChange={(e) => setStockActual(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Stock Mínimo (Alerta)</label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    required
                    value={stockMinimo || ''}
                    onChange={(e) => setStockMinimo(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Costo Unitario ($COP)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={costoUnitario || ''}
                    onChange={(e) => setCostoUnitario(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setShowAddInsumoModal(false)}
                  className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white font-bold rounded-xl cursor-pointer"
                >
                  Guardar Insumo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: ELIMINAR INSUMO                               */}
      {/* ---------------------------------------------------- */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-6 space-y-4 border border-rose-100 dark:border-rose-900/60">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-bold text-neutral-900 dark:text-white text-base">¿Eliminar Insumo?</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Se eliminará el insumo <strong className="text-neutral-900 dark:text-white">{itemToDelete.nombre}</strong> ({itemToDelete.stockActual} {itemToDelete.unidadMedida}) del inventario.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="py-2.5 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteInventoryItem(itemToDelete.id);
                  setItemToDelete(null);
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Importar Excel */}
      <ExcelImporterModal
        isOpen={showExcelModal}
        onClose={() => setShowExcelModal(false)}
      />

    </div>
  );
};
