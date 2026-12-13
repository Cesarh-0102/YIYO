import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Producto, Categoria, RecetaIngrediente, Adicional } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { ImageGalleryUploader } from '../common/ImageGalleryUploader';
import {
  getCategoryColorConfig,
  CATEGORY_COLOR_PRESETS,
  CategoryColorTheme,
} from '../../utils/categoryColors';
import {
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  ToggleLeft,
  ToggleRight,
  FolderPlus,
  Layers,
  Image as ImageIcon,
  Calculator,
  AlertTriangle,
  FileSpreadsheet,
  ArrowUp,
  ArrowDown,
  Flame,
  Star,
  ArrowUpDown,
  Filter,
  Palette,
  Tag,
  UtensilsCrossed,
  CupSoda,
  Fish,
  ChefHat,
  Sparkles,
  RefreshCw,
  Link2,
  CheckCircle2,
} from 'lucide-react';
import { ExcelImporterModal } from './ExcelImporterModal';

const AVAILABLE_ICONS = [
  { id: 'flame', label: 'Fuego / Brasa', icon: Flame },
  { id: 'utensils', label: 'Picadas / Asados', icon: UtensilsCrossed },
  { id: 'layers', label: 'Porciones / Acompañantes', icon: Layers },
  { id: 'cupsoda', label: 'Bebidas', icon: CupSoda },
  { id: 'fish', label: 'Ceviches / Mariscos', icon: Fish },
  { id: 'chefhat', label: 'Especiales del Chef', icon: ChefHat },
  { id: 'tag', label: 'General / Otros', icon: Tag },
];

export const AdminProducts: React.FC = () => {
  const {
    products,
    categories,
    additionals,
    inventory,
    saveProduct,
    deleteProduct,
    toggleProductStatus,
    saveCategory,
    deleteCategory,
    saveAdditional,
    deleteAdditional,
    syncAdditionalPricesWithProducts,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'productos' | 'categorias' | 'adicionales'>('productos');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('todos');
  const [sortOrderCriteria, setSortOrderCriteria] = useState<'orden' | 'destacado' | 'precio-asc' | 'precio-desc' | 'nombre'>('orden');

  const [editingProduct, setEditingProduct] = useState<Producto | null>(null);
  const [isNewProduct, setIsNewProduct] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Producto | null>(null);
  const [showExcelModal, setShowExcelModal] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Form states for Product
  const [nombre, setNombre] = useState('');
  const [categoriaId, setCategoriaId] = useState('butifarras');
  const [descripcion, setDescripcion] = useState('');
  const [precioVenta, setPrecioVenta] = useState<number>(20000);
  const [costoEstimado, setCostoEstimado] = useState<number>(9000);
  const [imagenUrl, setImagenUrl] = useState('');
  const [stockDisponible, setStockDisponible] = useState<number>(20);
  const [orden, setOrden] = useState<number>(1);
  const [destacado, setDestacado] = useState<boolean>(false);
  const [adicionalesPermitidos, setAdicionalesPermitidos] = useState<string[]>([]);
  const [recetaIngredientes, setRecetaIngredientes] = useState<RecetaIngrediente[]>([]);

  // New ingredient row state
  const [selectedInsumoId, setSelectedInsumoId] = useState('');
  const [insumoCantidad, setInsumoCantidad] = useState<number>(1);

  // Category state for create / edit modal
  const [editingCategory, setEditingCategory] = useState<Categoria | null>(null);
  const [isNewCategory, setIsNewCategory] = useState(false);
  const [catNombre, setCatNombre] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catColor, setCatColor] = useState<CategoryColorTheme>('orange');
  const [catIcono, setCatIcono] = useState('flame');
  const [catOrden, setCatOrden] = useState<number>(1);
  const [catToDelete, setCatToDelete] = useState<Categoria | null>(null);

  // Quick category inline add form state
  const [quickCatNombre, setQuickCatNombre] = useState('');
  const [quickCatDesc, setQuickCatDesc] = useState('');
  const [quickCatColor, setQuickCatColor] = useState<CategoryColorTheme>('orange');

  // Adicionales / Agregados state
  const [editingAdditional, setEditingAdditional] = useState<Adicional | null>(null);
  const [isNewAdditional, setIsNewAdditional] = useState(false);
  const [addNombre, setAddNombre] = useState('');
  const [addPrecio, setAddPrecio] = useState<number>(2000);
  const [addActivo, setAddActivo] = useState(true);
  const [addProductoId, setAddProductoId] = useState('');
  const [addImagenUrl, setAddImagenUrl] = useState('');
  const [additionalToDelete, setAdditionalToDelete] = useState<Adicional | null>(null);
  const [inlineEditingAdditionalId, setInlineEditingAdditionalId] = useState<string | null>(null);
  const [inlineAdditionalPrice, setInlineAdditionalPrice] = useState<number | ''>('');
  const [isSyncingAdds, setIsSyncingAdds] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [isSavingAdditional, setIsSavingAdditional] = useState(false);

  const handleOpenProductModal = (prod?: Producto) => {
    if (prod) {
      setEditingProduct(prod);
      setIsNewProduct(false);
      setNombre(prod.nombre);
      setCategoriaId(prod.categoriaId);
      setDescripcion(prod.descripcion || '');
      setPrecioVenta(prod.precioVenta);
      setCostoEstimado(prod.costoEstimado);
      setImagenUrl(prod.imagenUrl);
      setStockDisponible(prod.stockDisponible);
      setOrden(prod.orden ?? (products.indexOf(prod) + 1));
      setDestacado(prod.destacado ?? false);
      setAdicionalesPermitidos(prod.adicionalesPermitidos || []);

      // Recalcular costos aproximados de la receta usando los costos actuales en inventario y productos
      const updatedReceta = (prod.receta || []).map((ing) => {
        if (ing.productoId) {
          const linkedP = products.find((p) => p.id === ing.productoId);
          if (linkedP) {
            const unitRate = linkedP.precioVenta || linkedP.costoEstimado;
            return {
              ...ing,
              costoAproximado: unitRate * (Number(ing.cantidad) || 1),
            };
          }
        }
        if (ing.insumoId) {
          const inv = inventory.find((i) => i.id === ing.insumoId);
          if (inv) {
            return {
              ...ing,
              costoAproximado: inv.costoUnitario * (Number(ing.cantidad) || 1),
            };
          }
        }
        return ing;
      });
      setRecetaIngredientes(updatedReceta);
    } else {
      setEditingProduct(null);
      setIsNewProduct(true);
      setNombre('');
      setCategoriaId(categories[0]?.id || 'platos-principales');
      setDescripcion('');
      setPrecioVenta(25000);
      setCostoEstimado(0);
      setImagenUrl('/images/logobutihouse.jpeg');
      setStockDisponible(25);
      const maxCurrentOrder = products.reduce((max, p) => Math.max(max, p.orden ?? 0), 0);
      setOrden(maxCurrentOrder + 1);
      setDestacado(false);
      // Por defecto para nuevo plato: todos los adicionales activos permitidos
      setAdicionalesPermitidos(additionals.filter((a) => a.activo).map((a) => a.id));
      setRecetaIngredientes([]);
    }
  };

  const handleOpenCategoryModal = (cat?: Categoria) => {
    if (cat) {
      setEditingCategory(cat);
      setIsNewCategory(false);
      setCatNombre(cat.nombre);
      setCatDesc(cat.descripcion || '');
      setCatColor((cat.color as CategoryColorTheme) || 'orange');
      setCatIcono(cat.icono || 'flame');
      setCatOrden(cat.orden ?? 1);
    } else {
      setEditingCategory(null);
      setIsNewCategory(true);
      setCatNombre('');
      setCatDesc('');
      setCatColor('orange');
      setCatIcono('flame');
      const maxOrder = categories.reduce((max, c) => Math.max(max, c.orden ?? 0), 0);
      setCatOrden(maxOrder + 1);
    }
  };

  const handleAddIngredientToRecipe = () => {
    if (!selectedInsumoId || insumoCantidad <= 0) return;

    if (selectedInsumoId.startsWith('prod-')) {
      const prod = products.find((p) => p.id === selectedInsumoId);
      if (!prod) return;
      const rate = prod.precioVenta || prod.costoEstimado;
      const newIngrediente: RecetaIngrediente = {
        productoId: prod.id,
        nombreIngrediente: prod.nombre,
        cantidad: insumoCantidad,
        unidadMedida: 'porción',
        costoAproximado: rate * insumoCantidad,
      };
      const updated = [...recetaIngredientes, newIngrediente];
      setRecetaIngredientes(updated);
      const totalCosto = updated.reduce((sum, item) => sum + item.costoAproximado, 0);
      setCostoEstimado(Math.round(totalCosto));
    } else {
      const insumo = inventory.find((i) => i.id === selectedInsumoId);
      if (!insumo) return;

      const costoAprox = insumo.costoUnitario * insumoCantidad;
      const newIngrediente: RecetaIngrediente = {
        insumoId: insumo.id,
        nombreIngrediente: insumo.nombre,
        cantidad: insumoCantidad,
        unidadMedida: insumo.unidadMedida,
        costoAproximado: costoAprox,
      };

      const updated = [...recetaIngredientes, newIngrediente];
      setRecetaIngredientes(updated);
      const totalCosto = updated.reduce((sum, item) => sum + item.costoAproximado, 0);
      setCostoEstimado(Math.round(totalCosto));
    }

    setSelectedInsumoId('');
    setInsumoCantidad(1);
  };

  const handleRemoveIngredientFromRecipe = (index: number) => {
    const updated = recetaIngredientes.filter((_, idx) => idx !== index);
    setRecetaIngredientes(updated);
    const totalCosto = updated.reduce((sum, item) => sum + item.costoAproximado, 0);
    setCostoEstimado(Math.round(totalCosto));
  };

  const handleRecalculateCostFromRecipe = () => {
    const totalCosto = recetaIngredientes.reduce((sum, item) => sum + item.costoAproximado, 0);
    setCostoEstimado(Math.round(totalCosto));
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) return;

    setIsSavingProduct(true);
    try {
      const finalImageUrl = imagenUrl.trim() || '/images/logobutihouse.jpeg';
      const isEdit = Boolean(editingProduct);
      const productToSave: Producto = {
        id: editingProduct ? editingProduct.id : `prod-${Date.now()}`,
        nombre: nombre.trim(),
        categoriaId,
        descripcion: descripcion.trim(),
        precioVenta: Number(precioVenta) || 0,
        costoEstimado: Number(costoEstimado) || 0,
        imagenUrl: finalImageUrl,
        activo: editingProduct ? editingProduct.activo : true,
        stockDisponible: Number(stockDisponible) || 0,
        orden: Number(orden) || 1,
        destacado: Boolean(destacado),
        adicionalesPermitidos: adicionalesPermitidos,
        receta: recetaIngredientes,
      };

      await saveProduct(productToSave);
      setEditingProduct(null);
      setIsNewProduct(false);

      setSaveSuccessMsg(
        isEdit
          ? `✅ Plato "${productToSave.nombre}" editado y guardado en la base de datos.`
          : `✅ Plato "${productToSave.nombre}" creado y guardado en el menú.`
      );
      setTimeout(() => {
        setSaveSuccessMsg(null);
      }, 4000);
    } catch (err) {
      console.error('Error saving product:', err);
    } finally {
      setIsSavingProduct(false);
    }
  };

  // Adicionales / Agregados handlers
  const handleOpenAdditionalModal = (adi?: Adicional) => {
    if (adi) {
      setEditingAdditional(adi);
      setIsNewAdditional(false);
      setAddNombre(adi.nombre);
      setAddPrecio(adi.precio);
      setAddActivo(adi.activo);
      setAddProductoId(adi.productoId || '');
      setAddImagenUrl(adi.imagenUrl || '');
    } else {
      setEditingAdditional(null);
      setIsNewAdditional(true);
      setAddNombre('');
      setAddPrecio(2000);
      setAddActivo(true);
      setAddProductoId('');
      setAddImagenUrl('');
    }
  };

  const handleSaveAdditional = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addNombre.trim()) return;

    setIsSavingAdditional(true);
    try {
      const additionalToSave: Adicional = {
        id: editingAdditional ? editingAdditional.id : `adi-${Date.now()}`,
        nombre: addNombre.trim(),
        precio: Number(addPrecio) || 0,
        activo: Boolean(addActivo),
        productoId: addProductoId ? addProductoId : undefined,
        imagenUrl: addImagenUrl.trim() || undefined,
      };

      await saveAdditional(additionalToSave);
      setEditingAdditional(null);
      setIsNewAdditional(false);

      setSaveSuccessMsg(
        editingAdditional
          ? `✅ Adicional "${additionalToSave.nombre}" actualizado con éxito.`
          : `✅ Adicional "${additionalToSave.nombre}" agregado al menú.`
      );
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Error saving additional:', err);
    } finally {
      setIsSavingAdditional(false);
    }
  };

  const handleStartInlineEditAdditional = (adi: Adicional) => {
    setInlineEditingAdditionalId(adi.id);
    setInlineAdditionalPrice(adi.precio);
  };

  const handleSaveInlineAdditionalPrice = async (adi: Adicional) => {
    if (inlineAdditionalPrice !== '' && inlineAdditionalPrice >= 0) {
      await saveAdditional({
        ...adi,
        precio: Number(inlineAdditionalPrice),
      });
      setSaveSuccessMsg(`✅ Precio de "${adi.nombre}" actualizado a ${formatCurrency(Number(inlineAdditionalPrice))}`);
      setTimeout(() => setSaveSuccessMsg(null), 3000);
    }
    setInlineEditingAdditionalId(null);
  };

  const handleToggleAdditionalStatus = async (adi: Adicional) => {
    await saveAdditional({
      ...adi,
      activo: !adi.activo,
    });
  };

  const handleSyncAdditionals = async () => {
    setIsSyncingAdds(true);
    try {
      const count = await syncAdditionalPricesWithProducts();
      setSyncNotice(`✅ ¡Listo! Se sincronizaron los precios de ${count} adicional(es) con los productos del catálogo.`);
      setTimeout(() => setSyncNotice(null), 4500);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSyncingAdds(false);
    }
  };

  // Quick Move Up / Down product order adjuster
  const handleShiftOrder = (prod: Producto, direction: 'up' | 'down') => {
    const sorted = [...products].sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999));
    const currentIndex = sorted.findIndex((p) => p.id === prod.id);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const targetProd = sorted[targetIndex];
    const currentOrder = prod.orden ?? currentIndex + 1;
    const targetOrder = targetProd.orden ?? targetIndex + 1;

    const newCurrentOrder = currentOrder === targetOrder ? (direction === 'up' ? currentOrder - 1 : currentOrder + 1) : targetOrder;
    const newTargetOrder = currentOrder;

    saveProduct({ ...prod, orden: newCurrentOrder });
    saveProduct({ ...targetProd, orden: newTargetOrder });
  };

  // Quick Move Up / Down category order adjuster
  const handleShiftCategoryOrder = (cat: Categoria, direction: 'up' | 'down') => {
    const sorted = [...categories].sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999));
    const currentIndex = sorted.findIndex((c) => c.id === cat.id);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;

    const targetCat = sorted[targetIndex];
    const currentOrder = cat.orden ?? currentIndex + 1;
    const targetOrder = targetCat.orden ?? targetIndex + 1;

    const newCurrentOrder = currentOrder === targetOrder ? (direction === 'up' ? currentOrder - 1 : currentOrder + 1) : targetOrder;
    const newTargetOrder = currentOrder;

    saveCategory({ ...cat, orden: newCurrentOrder });
    saveCategory({ ...targetCat, orden: newTargetOrder });
  };

  // Quick toggle destacado (Más Vendido) directly
  const handleToggleDestacado = (prod: Producto) => {
    saveProduct({
      ...prod,
      destacado: !prod.destacado,
    });
  };

  // Save / Update Category from modal
  const handleSaveCategoryModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catNombre.trim()) return;

    setIsSavingCategory(true);
    try {
      const catId = editingCategory
        ? editingCategory.id
        : catNombre.toLowerCase().replace(/[^a-z0-9]/g, '_');

      const isEdit = Boolean(editingCategory);
      await saveCategory({
        id: catId,
        nombre: catNombre.trim(),
        descripcion: catDesc.trim(),
        orden: Number(catOrden) || 1,
        activo: editingCategory ? editingCategory.activo : true,
        color: catColor,
        icono: catIcono,
      });

      setEditingCategory(null);
      setIsNewCategory(false);

      setSaveSuccessMsg(
        isEdit
          ? `✅ Categoría "${catNombre.trim()}" actualizada y guardada en base de datos.`
          : `✅ Categoría "${catNombre.trim()}" creada y guardada.`
      );
      setTimeout(() => {
        setSaveSuccessMsg(null);
      }, 4000);
    } catch (err) {
      console.error('Error saving category:', err);
    } finally {
      setIsSavingCategory(false);
    }
  };

  // Quick inline add category
  const handleQuickAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCatNombre.trim()) return;

    const newCatId = quickCatNombre.toLowerCase().replace(/[^a-z0-9]/g, '_');
    const maxOrder = categories.reduce((max, c) => Math.max(max, c.orden ?? 0), 0);

    saveCategory({
      id: newCatId,
      nombre: quickCatNombre.trim(),
      descripcion: quickCatDesc.trim(),
      orden: maxOrder + 1,
      activo: true,
      color: quickCatColor,
      icono: 'flame',
    });

    setQuickCatNombre('');
    setQuickCatDesc('');
  };

  // Helper for rendering category icons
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

  // Filter and Sort Products for the Admin view
  const displayedProducts = [...products]
    .filter((p) => {
      if (selectedCategoryFilter === 'todos') return true;
      if (selectedCategoryFilter === 'platos-principales' || selectedCategoryFilter === 'butifarras') {
        return p.categoriaId === 'platos-principales' || p.categoriaId === 'butifarras';
      }
      return p.categoriaId === selectedCategoryFilter;
    })
    .sort((a, b) => {
      if (sortOrderCriteria === 'orden') {
        return (a.orden ?? 999) - (b.orden ?? 999);
      }
      if (sortOrderCriteria === 'destacado') {
        if (a.destacado && !b.destacado) return -1;
        if (!a.destacado && b.destacado) return 1;
        return (a.orden ?? 999) - (b.orden ?? 999);
      }
      if (sortOrderCriteria === 'precio-asc') {
        return a.precioVenta - b.precioVenta;
      }
      if (sortOrderCriteria === 'precio-desc') {
        return b.precioVenta - a.precioVenta;
      }
      if (sortOrderCriteria === 'nombre') {
        return a.nombre.localeCompare(b.nombre);
      }
      return 0;
    });

  const sortedCategories = [...categories].sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999));

  return (
    <div className="space-y-6">
      
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white">
            Catálogo y Menú Digital
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400">
            Administra el orden de visualización, colores de categorías, platos populares, precios y escandallos
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl flex items-center border border-neutral-200 dark:border-neutral-700">
            <button
              onClick={() => setActiveTab('productos')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'productos'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              Platos ({products.length})
            </button>
            <button
              onClick={() => setActiveTab('categorias')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'categorias'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              Categorías ({categories.length})
            </button>
            <button
              onClick={() => setActiveTab('adicionales')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'adicionales'
                  ? 'bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              Adicionales ({additionals.length})
            </button>
          </div>

          {activeTab === 'productos' && (
            <>
              <button
                type="button"
                onClick={() => setShowExcelModal(true)}
                className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
                title="Importar catálogo y recetas desde archivo Excel"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span className="hidden sm:inline">Importar Excel</span>
                <span className="sm:hidden">Excel</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenProductModal()}
                className="flex items-center gap-1.5 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Plato</span>
              </button>
            </>
          )}

          {activeTab === 'categorias' && (
            <button
              type="button"
              onClick={() => handleOpenCategoryModal()}
              className="flex items-center gap-1.5 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Nueva Categoría</span>
            </button>
          )}

          {activeTab === 'adicionales' && (
            <>
              <button
                type="button"
                onClick={handleSyncAdditionals}
                disabled={isSyncingAdds}
                className="flex items-center gap-1.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-750 text-neutral-800 dark:text-neutral-200 text-xs font-bold px-3 py-2 rounded-xl transition-all shadow-xs cursor-pointer border border-neutral-200 dark:border-neutral-700"
                title="Sincronizar automáticamente los precios de adicionales con los productos vinculados del catálogo"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-orange-600 ${isSyncingAdds ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sincronizar Precios</span>
                <span className="sm:hidden">Sincronizar</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenAdditionalModal()}
                className="flex items-center gap-1.5 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Adicional</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* PRODUCTS TAB */}
      {activeTab === 'productos' && (
        <div className="space-y-4">
          
          {/* Sub-bar: Filtro por categoría y selector de orden */}
          <div className="bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-200/90 dark:border-neutral-800 p-3 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
              <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400 mr-1 flex items-center gap-1 shrink-0">
                <Filter className="w-3.5 h-3.5 text-neutral-400" />
                Filtrar:
              </span>
              <button
                onClick={() => setSelectedCategoryFilter('todos')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategoryFilter === 'todos'
                    ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-xs'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                Todos ({products.length})
              </button>
              {sortedCategories.map((c) => {
                const colorCfg = getCategoryColorConfig(c.id, c.color);
                const isSelected = selectedCategoryFilter === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCategoryFilter(c.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 border ${
                      isSelected
                        ? colorCfg.pillSelected
                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 border-transparent dark:border-neutral-750'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${colorCfg.dotColor}`} />
                    <span>{c.nombre}</span>
                  </button>
                );
              })}
            </div>

            {/* Sort Criteria Selector */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                Ordenar por:
              </span>
              <select
                value={sortOrderCriteria}
                onChange={(e) => setSortOrderCriteria(e.target.value as any)}
                className="bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-neutral-900 dark:text-neutral-100 text-xs font-bold rounded-xl px-2.5 py-1.5 focus:outline-hidden focus:ring-2 focus:ring-orange-500"
              >
                <option value="orden">🔢 Orden personalizado (#1, #2, #3...)</option>
                <option value="destacado">🔥 Más Populares / Destacados primero</option>
                <option value="precio-asc">💰 Precio: Menor a Mayor</option>
                <option value="precio-desc">💰 Precio: Mayor a Menor</option>
                <option value="nombre">🔤 Nombre A-Z</option>
              </select>
            </div>
          </div>

          {/* Grid of Products */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedProducts.map((prod) => {
              const matchedCat = categories.find((c) => c.id === prod.categoriaId);
              const colorCfg = getCategoryColorConfig(prod.categoriaId, matchedCat?.color);

              return (
                <div
                  key={prod.id}
                  className={`bg-white dark:bg-neutral-900 rounded-2xl border p-4 flex flex-col justify-between space-y-3 transition-all relative ${
                    prod.activo
                      ? 'border-neutral-200/90 dark:border-neutral-800 shadow-2xs'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 opacity-75'
                  }`}
                >
                  {/* Top badges: Order number, Category, Destacado & Status */}
                  <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-neutral-100 dark:border-neutral-800">
                    <div className="flex items-center gap-1.5">
                      {/* Position in Menu Badge */}
                      <span
                        className="px-2 py-0.5 bg-neutral-900 dark:bg-neutral-800 text-white rounded-md font-mono text-[11px] font-black tracking-tight flex items-center gap-1 border border-neutral-700"
                        title={`Posición #${prod.orden ?? 999} en el menú de clientes`}
                      >
                        <span>#{prod.orden ?? '-'}</span>
                      </span>

                      {/* Quick Move Up / Down Buttons */}
                      <div className="flex items-center bg-neutral-100 dark:bg-neutral-800 rounded-md p-0.5 border border-neutral-200 dark:border-neutral-700">
                        <button
                          type="button"
                          onClick={() => handleShiftOrder(prod, 'up')}
                          className="p-1 hover:bg-white dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-orange-600 rounded transition-colors cursor-pointer"
                          title="Subir posición en el menú"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShiftOrder(prod, 'down')}
                          className="p-1 hover:bg-white dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:text-orange-600 rounded transition-colors cursor-pointer"
                          title="Bajar posición en el menú"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Popular / Best Seller Toggle */}
                      <button
                        type="button"
                        onClick={() => handleToggleDestacado(prod)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                          prod.destacado
                            ? 'bg-orange-500 text-white shadow-xs'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                        }`}
                        title="Marcar / Desmarcar como plato más vendido y popular"
                      >
                        <Flame className={`w-3 h-3 ${prod.destacado ? 'text-amber-200 fill-amber-200' : 'text-neutral-400'}`} />
                        <span>{prod.destacado ? 'Popular' : 'Normal'}</span>
                      </button>
                    </div>

                    <button
                      onClick={() => toggleProductStatus(prod.id)}
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                        prod.activo
                          ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60'
                          : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                      }`}
                      title="Activar/Desactivar visibilidad en catálogo"
                    >
                      {prod.activo ? 'Activo' : 'Inactivo'}
                    </button>
                  </div>

                  {/* Main Product Info & Image */}
                  <div className="flex gap-3">
                    <div className="relative w-20 h-20 shrink-0">
                      <img
                        src={prod.imagenUrl}
                        alt={prod.nombre}
                        className="w-full h-full rounded-xl object-cover border border-neutral-200 dark:border-neutral-700"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            '/images/logobutihouse.jpeg';
                        }}
                      />
                      {prod.destacado && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center shadow-xs text-[10px]">
                          🔥
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase inline-flex items-center gap-1 ${colorCfg.badge}`}>
                        {renderCategoryIcon(prod.categoriaId, matchedCat?.icono, 'w-3 h-3')}
                        <span>{matchedCat?.nombre || prod.categoriaId}</span>
                      </span>
                      <h3 className="font-bold text-neutral-900 dark:text-white text-sm mt-1 truncate">
                        {prod.nombre}
                      </h3>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2 mt-0.5">
                        {prod.descripcion}
                      </p>
                    </div>
                  </div>

                  {/* Pricing and Profitability Grid */}
                  <div className="grid grid-cols-3 gap-2 bg-neutral-50 dark:bg-neutral-800/60 p-2.5 rounded-xl border border-neutral-100 dark:border-neutral-800 text-center">
                    <div>
                      <span className="text-[10px] text-neutral-400 dark:text-neutral-500 block">PVP Venta</span>
                      <span className="font-black text-xs text-neutral-900 dark:text-neutral-100">
                        {formatCurrency(prod.precioVenta)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 dark:text-neutral-500 block">Costo Base</span>
                      <span className="font-bold text-xs text-neutral-600 dark:text-neutral-300">
                        {formatCurrency(prod.costoEstimado)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-neutral-400 dark:text-neutral-500 block">Margen</span>
                      <span className="font-bold text-xs text-emerald-600 dark:text-emerald-400">
                        {prod.precioVenta > 0
                          ? `${Math.round(((prod.precioVenta - prod.costoEstimado) / prod.precioVenta) * 100)}%`
                          : '0%'}
                      </span>
                    </div>
                  </div>

                  {/* Insumos Recipe Summary */}
                  {prod.receta && prod.receta.length > 0 && (
                    <div className="text-[11px] bg-orange-50/50 dark:bg-neutral-800/40 p-2 rounded-xl border border-orange-100 dark:border-neutral-750">
                      <span className="font-bold text-neutral-700 dark:text-neutral-300 block">
                        Escandallo ({prod.receta.length} ingredientes):
                      </span>
                      <p className="line-clamp-2 text-neutral-500 dark:text-neutral-400">
                        {prod.receta.map((i) => `${i.nombreIngrediente} (${i.cantidad} ${i.unidadMedida})`).join(' • ')}
                      </p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                      Stock: <strong className="text-neutral-900 dark:text-neutral-200">{prod.stockDisponible} uds</strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenProductModal(prod)}
                        className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold cursor-pointer"
                        title="Editar plato, precio, orden y receta"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>
                      <button
                        onClick={() => setProductToDelete(prod)}
                        className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                        title="Eliminar plato"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {activeTab === 'categorias' && (
        <div className="space-y-6">
          
          {/* Quick Add Category Bar */}
          <form
            onSubmit={handleQuickAddCategory}
            className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border border-neutral-200/90 dark:border-neutral-800 shadow-2xs flex flex-col md:flex-row items-center gap-3"
          >
            <div className="w-full md:w-1/3">
              <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 mb-1">
                Nombre de la Categoría
              </label>
              <input
                type="text"
                required
                value={quickCatNombre}
                onChange={(e) => setQuickCatNombre(e.target.value)}
                placeholder="Ej: Butifarras, Picadas, Bebidas..."
                className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
              />
            </div>

            <div className="w-full md:flex-1">
              <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 mb-1">
                Descripción para el Menú
              </label>
              <input
                type="text"
                value={quickCatDesc}
                onChange={(e) => setQuickCatDesc(e.target.value)}
                placeholder="Ej: Acompañadas de limón, bollo y salsas artesanales..."
                className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
              />
            </div>

            <div className="w-full md:w-auto">
              <label className="block text-[11px] font-bold text-neutral-500 dark:text-neutral-400 mb-1">
                Color de Identidad
              </label>
              <div className="flex items-center gap-1.5 p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700">
                {(['orange', 'amber', 'emerald', 'blue', 'rose', 'purple'] as CategoryColorTheme[]).map((theme) => {
                  const cfg = CATEGORY_COLOR_PRESETS[theme];
                  return (
                    <button
                      key={theme}
                      type="button"
                      onClick={() => setQuickCatColor(theme)}
                      className={`w-7 h-7 rounded-lg transition-transform flex items-center justify-center cursor-pointer ${
                        cfg.dotColor
                      } ${quickCatColor === theme ? 'ring-2 ring-neutral-900 dark:ring-white scale-110 shadow-xs' : 'opacity-70 hover:opacity-100'}`}
                      title={cfg.name}
                    >
                      {quickCatColor === theme && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="w-full md:w-auto pt-0 md:pt-5">
              <button
                type="submit"
                className="w-full md:w-auto px-5 py-2.5 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Agregar</span>
              </button>
            </div>
          </form>

          {/* Categories Grid with Reordering & Color Showcase */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedCategories.map((cat, index) => {
              const colorCfg = getCategoryColorConfig(cat.id, cat.color);
              const dishCount = products.filter((p) => {
                if (cat.id === 'platos-principales' || cat.id === 'butifarras') {
                  return p.categoriaId === 'platos-principales' || p.categoriaId === 'butifarras';
                }
                return p.categoriaId === cat.id;
              }).length;

              return (
                <div
                  key={cat.id}
                  className="bg-white dark:bg-neutral-900 p-4 sm:p-5 rounded-2xl border border-neutral-200/90 dark:border-neutral-800 shadow-2xs flex flex-col justify-between space-y-3 relative transition-all"
                >
                  {/* Top Bar: Order badge, quick shift arrows & active badge */}
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="px-2 py-0.5 bg-neutral-900 dark:bg-neutral-800 text-white rounded-md font-mono text-xs font-black tracking-tight flex items-center gap-1 border border-neutral-700"
                        title={`Posición #${cat.orden ?? index + 1} en el menú`}
                      >
                        <span>#{cat.orden ?? index + 1}</span>
                      </span>

                      {/* Reorder Buttons */}
                      <div className="flex items-center bg-neutral-100 dark:bg-neutral-800 rounded-md p-0.5 border border-neutral-200 dark:border-neutral-700">
                        <button
                          type="button"
                          onClick={() => handleShiftCategoryOrder(cat, 'up')}
                          disabled={index === 0}
                          className="p-1 hover:bg-white dark:hover:bg-neutral-700 disabled:opacity-30 text-neutral-600 dark:text-neutral-300 hover:text-orange-600 rounded transition-colors cursor-pointer"
                          title="Subir posición de la categoría en el menú"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShiftCategoryOrder(cat, 'down')}
                          disabled={index === sortedCategories.length - 1}
                          className="p-1 hover:bg-white dark:hover:bg-neutral-700 disabled:opacity-30 text-neutral-600 dark:text-neutral-300 hover:text-orange-600 rounded transition-colors cursor-pointer"
                          title="Bajar posición de la categoría en el menú"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Badge Preview */}
                    <span className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold shadow-2xs flex items-center gap-1 ${colorCfg.badge}`}>
                      {renderCategoryIcon(cat.id, cat.icono, 'w-3 h-3')}
                      <span>{colorCfg.name}</span>
                    </span>
                  </div>

                  {/* Main Category Info */}
                  <div>
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center text-white ${colorCfg.dotColor} shadow-2xs shrink-0`}>
                        {renderCategoryIcon(cat.id, cat.icono, 'w-4 h-4 text-white')}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-neutral-900 dark:text-white text-base truncate">
                          {cat.nombre}
                        </h3>
                        <span className="text-[11px] text-neutral-400 dark:text-neutral-500 font-mono">
                          ID: {cat.id}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 line-clamp-2 leading-relaxed">
                      {cat.descripcion || 'Sin descripción asignada.'}
                    </p>
                  </div>

                  {/* Bottom Stats & Actions */}
                  <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-300">
                      Platos: <strong className="text-neutral-900 dark:text-white">{dishCount}</strong>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenCategoryModal(cat)}
                        className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:text-orange-600 dark:hover:text-orange-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold cursor-pointer"
                        title="Editar nombre, color, orden e icono"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Editar</span>
                      </button>

                      <button
                        onClick={() => setCatToDelete(cat)}
                        className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                        title="Eliminar categoría"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ADICIONALES / AGREGADOS TAB */}
      {activeTab === 'adicionales' && (
        <div className="space-y-4">
          {/* Banner de Sincronización Inteligente de Precios */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 dark:from-neutral-850 dark:via-neutral-800 dark:to-neutral-850 border border-orange-200/80 dark:border-neutral-700/80 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5 sm:mt-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-black text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                    Sincronización Bidireccional de Precios en Platos
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-300 dark:border-emerald-800">
                      Activa
                    </span>
                  </h4>
                  <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-0.5 leading-relaxed">
                    Al subir o modificar el precio de un producto en el catálogo (ej: Patacón, Bollo o Butifarras),
                    el cambio se propaga de inmediato a todos los platos que lo tienen agregado como adicional y a los carritos activos.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={handleSyncAdditionals}
                  disabled={isSyncingAdds}
                  className="flex items-center gap-1.5 px-3 py-2 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingAdds ? 'animate-spin' : ''}`} />
                  <span>{isSyncingAdds ? 'Sincronizando...' : 'Verificar Sincronización'}</span>
                </button>
              </div>
            </div>

            {syncNotice && (
              <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{syncNotice}</span>
              </div>
            )}
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-white dark:bg-neutral-850 rounded-2xl border border-neutral-200 dark:border-neutral-800">
              <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">
                Total Agregados
              </span>
              <p className="text-xl font-black text-neutral-900 dark:text-white mt-1">
                {additionals.length}
              </p>
            </div>
            <div className="p-3.5 bg-white dark:bg-neutral-850 rounded-2xl border border-neutral-200 dark:border-neutral-800">
              <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">
                Activos en Menú
              </span>
              <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                {additionals.filter((a) => a.activo).length}
              </p>
            </div>
            <div className="p-3.5 bg-white dark:bg-neutral-850 rounded-2xl border border-neutral-200 dark:border-neutral-800">
              <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">
                Vinculados al Catálogo
              </span>
              <p className="text-xl font-black text-orange-600 dark:text-orange-400 mt-1">
                {additionals.filter((a) => a.productoId).length}
              </p>
            </div>
            <div className="p-3.5 bg-white dark:bg-neutral-850 rounded-2xl border border-neutral-200 dark:border-neutral-800">
              <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wide">
                Platos con Extras
              </span>
              <p className="text-xl font-black text-neutral-900 dark:text-white mt-1">
                {products.filter((p) => (p.adicionalesPermitidos || []).length > 0).length}
              </p>
            </div>
          </div>

          {/* Additionals Table / List */}
          <div className="bg-white dark:bg-neutral-850 rounded-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-neutral-50 dark:bg-neutral-800/80 border-b border-neutral-200 dark:border-neutral-750 text-[11px] font-bold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Adicional / Agregado</th>
                    <th className="py-3 px-4">Precio Venta (COP)</th>
                    <th className="py-3 px-4">Vinculación al Catálogo</th>
                    <th className="py-3 px-4 text-center">Disponible en</th>
                    <th className="py-3 px-4 text-center">Estado</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 font-medium">
                  {additionals.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-neutral-400 dark:text-neutral-500">
                        No hay adicionales configurados. Agrega uno con el botón "Nuevo Adicional".
                      </td>
                    </tr>
                  ) : (
                    additionals.map((adi) => {
                      const linkedProduct = adi.productoId ? products.find((p) => p.id === adi.productoId) : null;
                      const dishesUsingThis = products.filter(
                        (p) => p.adicionalesPermitidos && p.adicionalesPermitidos.includes(adi.id)
                      ).length;
                      const isEditingInline = inlineEditingAdditionalId === adi.id;

                      return (
                        <tr key={adi.id} className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/40 transition-colors">
                          {/* Name & Photo */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {adi.imagenUrl ? (
                                <img
                                  src={adi.imagenUrl}
                                  alt={adi.nombre}
                                  className="w-10 h-10 rounded-xl object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center font-bold text-xs shrink-0">
                                  <Sparkles className="w-4 h-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <span className="font-bold text-neutral-900 dark:text-white block truncate">
                                  {adi.nombre}
                                </span>
                                <span className="text-[11px] text-neutral-400 dark:text-neutral-500 font-mono">
                                  ID: {adi.id}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Price with Inline Edit */}
                          <td className="py-3.5 px-4">
                            {isEditingInline ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min="0"
                                  step="100"
                                  autoFocus
                                  value={inlineAdditionalPrice}
                                  onChange={(e) =>
                                    setInlineAdditionalPrice(
                                      e.target.value === '' ? '' : parseFloat(e.target.value)
                                    )
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveInlineAdditionalPrice(adi);
                                    if (e.key === 'Escape') setInlineEditingAdditionalId(null);
                                  }}
                                  className="w-24 px-2 py-1 text-xs font-bold rounded-lg border border-orange-400 bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white shadow-2xs focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveInlineAdditionalPrice(adi)}
                                  className="p-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
                                  title="Guardar nuevo precio"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setInlineEditingAdditionalId(null)}
                                  className="p-1 rounded-md bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-300 transition-colors cursor-pointer"
                                  title="Cancelar"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div
                                onClick={() => handleStartInlineEditAdditional(adi)}
                                className="group inline-flex items-center gap-2 cursor-pointer py-1 px-2 -ml-2 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-950/40 transition-colors"
                                title="Clic para editar precio rápidamente"
                              >
                                <span className="font-extrabold text-neutral-900 dark:text-white font-mono text-sm">
                                  {formatCurrency(adi.precio)}
                                </span>
                                <Edit2 className="w-3 h-3 text-neutral-400 group-hover:text-orange-600 transition-colors" />
                              </div>
                            )}
                          </td>

                          {/* Linked Catalog Product */}
                          <td className="py-3.5 px-4">
                            {linkedProduct ? (
                              <div className="flex items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-orange-100/80 dark:bg-orange-950/50 text-orange-800 dark:text-orange-300 border border-orange-200 dark:border-orange-800/60 max-w-[220px] truncate">
                                  <Link2 className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{linkedProduct.nombre}</span>
                                </span>
                                {linkedProduct.precioVenta !== adi.precio && (
                                  <span
                                    title="El precio del producto en catálogo es diferente. Haz clic en Sincronizar Precios para igualarlos."
                                    className="text-[10px] bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400 font-bold px-1.5 py-0.5 rounded cursor-help"
                                  >
                                    Desajuste
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-neutral-400 dark:text-neutral-500 text-xs italic">
                                Sin vincular (precio independiente)
                              </span>
                            )}
                          </td>

                          {/* Dishes Count */}
                          <td className="py-3.5 px-4 text-center">
                            <span className="inline-block px-2.5 py-1 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                              {dishesUsingThis} plato{dishesUsingThis === 1 ? '' : 's'}
                            </span>
                          </td>

                          {/* Active Status */}
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleAdditionalStatus(adi)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                                adi.activo
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                                  : 'bg-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400'
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${adi.activo ? 'bg-emerald-500' : 'bg-neutral-400'}`} />
                              <span>{adi.activo ? 'Activo' : 'Pausado'}</span>
                            </button>
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenAdditionalModal(adi)}
                                className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:text-orange-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
                                title="Editar adicional"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setAdditionalToDelete(adi)}
                                className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                                title="Eliminar adicional"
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
        </div>
      )}

      {/* Edit/Create Product Modal */}
      {(editingProduct || isNewProduct) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <div>
                <h3 className="font-bold text-lg text-neutral-900 dark:text-white">
                  {isNewProduct ? 'Crear Nuevo Plato' : `Editar ${editingProduct?.nombre}`}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Configura los datos del plato, su posición en el menú y los insumos
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setIsNewProduct(false);
                }}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Nombre del Plato *</label>
                <input
                  type="text"
                  required
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  placeholder="Ej: Plato 1: Butifarra Tradicional..."
                />
              </div>

              {/* Categoría, Stock y Orden */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Categoría *</label>
                  <select
                    value={categoriaId}
                    onChange={(e) => setCategoriaId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-medium"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Orden en Menú *
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={orden || ''}
                    onChange={(e) => setOrden(e.target.value === '' ? 1 : parseInt(e.target.value, 10))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono font-bold text-center"
                    placeholder="1"
                    title="Posición de visualización en el menú (1 = Primero)"
                  />
                  <span className="text-[10px] text-neutral-400 dark:text-neutral-500 block mt-0.5">1 = Primero</span>
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Stock Porciones</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={stockDisponible || ''}
                    onChange={(e) => setStockDisponible(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold text-center"
                  />
                </div>
              </div>

              {/* Toggle Plato Más Vendido / Popular */}
              <div className="p-3 bg-orange-50/70 dark:bg-orange-950/40 border border-orange-200/80 dark:border-orange-900/60 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-orange-500 text-white flex items-center justify-center shrink-0">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-xs text-orange-950 dark:text-orange-200 block">
                      Marcar como "Más Vendido / Popular"
                    </span>
                    <span className="text-[11px] text-orange-800 dark:text-orange-300">
                      Muestra la etiqueta de fuego 🔥 en el catálogo del cliente
                    </span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={destacado}
                  onChange={(e) => setDestacado(e.target.checked)}
                  className="w-5 h-5 text-orange-600 rounded-md border-neutral-300 focus:ring-orange-500 cursor-pointer"
                />
              </div>

              {/* Precios */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Precio Venta ($COP) *</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={precioVenta || ''}
                    onChange={(e) => setPrecioVenta(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-bold text-neutral-900 dark:text-white"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-semibold text-neutral-700 dark:text-neutral-300">Costo Estimado ($COP)</label>
                    <button
                      type="button"
                      onClick={handleRecalculateCostFromRecipe}
                      className="text-[10px] text-orange-600 dark:text-orange-400 hover:underline font-bold flex items-center gap-1 cursor-pointer"
                      title="Calcular a partir de los insumos de la receta"
                    >
                      <Calculator className="w-3 h-3" />
                      Auto-calcular
                    </button>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={costoEstimado || ''}
                    onChange={(e) => setCostoEstimado(e.target.value === '' ? 0 : Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 font-bold text-neutral-800 dark:text-neutral-200"
                  />
                </div>
              </div>

              {/* Escandallo y receta del plato vinculada a insumos de inventario */}
              <div className="p-3.5 bg-neutral-50 dark:bg-neutral-850 rounded-2xl border border-neutral-200/80 dark:border-neutral-750 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 uppercase tracking-wide">
                      Receta e Insumos ({recetaIngredientes.length})
                    </span>
                  </div>
                  <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
                    Costo: <strong className="text-neutral-900 dark:text-neutral-100">{formatCurrency(recetaIngredientes.reduce((s, i) => s + i.costoAproximado, 0))}</strong>
                  </span>
                </div>

                {/* List of recipe items */}
                {recetaIngredientes.length > 0 ? (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                    {recetaIngredientes.map((ing, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2 bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200/70 dark:border-neutral-700 text-xs shadow-2xs"
                      >
                        <div className="flex-1 min-w-0">
                          <span className="font-bold text-neutral-800 dark:text-neutral-200 block truncate">
                            {ing.nombreIngrediente}
                          </span>
                          <span className="text-[10px] text-neutral-500 dark:text-neutral-400">
                            {ing.cantidad} {ing.unidadMedida} • Costo: {formatCurrency(ing.costoAproximado)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveIngredientFromRecipe(idx)}
                          className="p-1 text-neutral-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
                          title="Quitar de la receta"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 text-center border border-dashed border-neutral-300 dark:border-neutral-700 rounded-xl text-xs text-neutral-400 dark:text-neutral-500">
                    Sin insumos vinculados todavía.
                  </div>
                )}

                {/* Add ingredient controls */}
                <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-700 flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedInsumoId}
                    onChange={(e) => setSelectedInsumoId(e.target.value)}
                    className="flex-1 p-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200"
                  >
                    <option value="">-- Seleccionar insumo o producto --</option>
                    <optgroup label="Insumos de Inventario">
                      {inventory.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.nombre} ({formatCurrency(inv.costoUnitario)}/{inv.unidadMedida})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Productos del Menú (Combos / Porciones)">
                      {products
                        .filter((p) => !editingProduct || p.id !== editingProduct.id)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.nombre} (PVP: {formatCurrency(p.precioVenta)})
                          </option>
                        ))}
                    </optgroup>
                  </select>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Cant."
                      value={insumoCantidad || ''}
                      onChange={(e) => {
                        const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                        setInsumoCantidad(isNaN(val) ? 0 : val);
                      }}
                      className="w-20 p-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-center font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleAddIngredientToRecipe}
                      disabled={!selectedInsumoId || insumoCantidad <= 0}
                      className="px-3 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-neutral-300 dark:disabled:bg-neutral-800 text-white font-bold text-xs rounded-xl flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Añadir</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Adicionales y Agregados Permitidos para este Plato */}
              <div className="p-3.5 bg-neutral-50 dark:bg-neutral-850 rounded-2xl border border-neutral-200/80 dark:border-neutral-750 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    <div>
                      <span className="font-bold text-xs text-neutral-900 dark:text-neutral-100 uppercase tracking-wide block">
                        Adicionales y Agregados Permitidos ({adicionalesPermitidos.length})
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setAdicionalesPermitidos(additionals.map((a) => a.id))}
                      className="text-[10px] text-orange-600 dark:text-orange-400 font-bold hover:underline cursor-pointer"
                    >
                      Todos
                    </button>
                    <span className="text-neutral-300 dark:text-neutral-700">•</span>
                    <button
                      type="button"
                      onClick={() => setAdicionalesPermitidos([])}
                      className="text-[10px] text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-200 font-bold cursor-pointer"
                    >
                      Ninguno
                    </button>
                  </div>
                </div>

                <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-tight">
                  Selecciona los adicionales que el cliente o cajero puede elegir al pedir este plato. Sus precios se mantendrán sincronizados.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                  {additionals.map((adi) => {
                    const isPermitted = adicionalesPermitidos.includes(adi.id);
                    const linkedProduct = adi.productoId ? products.find((p) => p.id === adi.productoId) : null;
                    const currentPrice = linkedProduct ? linkedProduct.precioVenta : adi.precio;

                    return (
                      <label
                        key={adi.id}
                        className={`flex items-center justify-between p-2 rounded-xl border text-xs cursor-pointer transition-all ${
                          isPermitted
                            ? 'bg-orange-50/80 dark:bg-orange-950/30 border-orange-200 dark:border-orange-800/60 text-neutral-900 dark:text-white'
                            : 'bg-white dark:bg-neutral-800 border-neutral-200/70 dark:border-neutral-700/60 text-neutral-500 dark:text-neutral-400 opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-1">
                          <input
                            type="checkbox"
                            checked={isPermitted}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setAdicionalesPermitidos((prev) => [...prev, adi.id]);
                              } else {
                                setAdicionalesPermitidos((prev) => prev.filter((id) => id !== adi.id));
                              }
                            }}
                            className="rounded text-orange-600 focus:ring-orange-500 w-3.5 h-3.5 cursor-pointer"
                          />
                          <span className="font-semibold truncate">{adi.nombre}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-bold text-orange-600 dark:text-orange-400 font-mono text-[11px]">
                            {formatCurrency(currentPrice)}
                          </span>
                          {linkedProduct && (
                            <span title={`Sincronizado con: ${linkedProduct.nombre}`} className="text-[10px]">
                              🔗
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <ImageGalleryUploader
                value={imagenUrl}
                onChange={setImagenUrl}
                label="Foto del Plato"
                helperText="Selecciona una imagen desde la galería o sube una nueva."
              />

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">Descripción</label>
                <textarea
                  rows={2}
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setIsNewProduct(false);
                  }}
                  className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingProduct}
                  className="px-5 py-2 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSavingProduct ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Guardando en BD...</span>
                    </>
                  ) : (
                    <span>Guardar Plato</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit/Create Category Modal */}
      {(editingCategory || isNewCategory) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl p-6 space-y-4 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-950 text-orange-600 flex items-center justify-center">
                  <Palette className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-neutral-900 dark:text-white">
                    {isNewCategory ? 'Nueva Categoría' : `Editar Categoría: ${editingCategory?.nombre}`}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Personaliza nombre, color, orden y estilo de la categoría
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setEditingCategory(null);
                  setIsNewCategory(false);
                }}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategoryModal} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Nombre de la Categoría *
                </label>
                <input
                  type="text"
                  required
                  value={catNombre}
                  onChange={(e) => setCatNombre(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                  placeholder="Ej: Butifarras, Picadas, Bebidas..."
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white resize-none"
                  placeholder="Breve detalle de los platos en esta categoría..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Posición / Orden *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={catOrden || ''}
                    onChange={(e) => setCatOrden(e.target.value === '' ? 1 : parseInt(e.target.value, 10))}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono font-bold text-center"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                    Icono Representativo
                  </label>
                  <select
                    value={catIcono}
                    onChange={(e) => setCatIcono(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-medium"
                  >
                    {AVAILABLE_ICONS.map((ico) => (
                      <option key={ico.id} value={ico.id}>
                        {ico.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Color Presets Picker */}
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Paleta de Color de la Categoría
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(Object.keys(CATEGORY_COLOR_PRESETS) as CategoryColorTheme[]).map((theme) => {
                    const cfg = CATEGORY_COLOR_PRESETS[theme];
                    const isSelected = catColor === theme;
                    return (
                      <button
                        key={theme}
                        type="button"
                        onClick={() => setCatColor(theme)}
                        className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-neutral-900 dark:ring-white border-transparent shadow-xs scale-105 bg-neutral-50 dark:bg-neutral-800'
                            : 'border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800/60'
                        }`}
                      >
                        <span className={`w-5 h-5 rounded-full ${cfg.dotColor} flex items-center justify-center`}>
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                        </span>
                        <span className="text-[10px] font-bold text-neutral-700 dark:text-neutral-300 truncate w-full text-center">
                          {cfg.name.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live Preview Box */}
              <div className="p-3 bg-neutral-50 dark:bg-neutral-850 rounded-2xl border border-neutral-200/80 dark:border-neutral-750">
                <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase block mb-1.5">
                  Vista Previa en Catálogo:
                </span>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-xs ${CATEGORY_COLOR_PRESETS[catColor].pillSelected}`}>
                    {renderCategoryIcon(catNombre || 'demo', catIcono, 'w-3.5 h-3.5')}
                    <span>{catNombre || 'Nombre Categoría'}</span>
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold ${CATEGORY_COLOR_PRESETS[catColor].badge}`}>
                    Badge Plato
                  </span>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setIsNewCategory(false);
                  }}
                  className="px-4 py-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingCategory}
                  className="px-5 py-2 bg-neutral-900 dark:bg-orange-600 hover:bg-black dark:hover:bg-orange-700 text-white font-bold rounded-xl shadow-md cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSavingCategory ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <span>Guardar Categoría</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Product Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-6 space-y-4 border border-rose-100 dark:border-rose-900/60">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-bold text-neutral-900 dark:text-white text-base">¿Eliminar Plato?</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Se eliminará el plato <strong className="text-neutral-900 dark:text-white">{productToDelete.nombre}</strong> del catálogo de forma permanente.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="py-2.5 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteProduct(productToDelete.id);
                  setProductToDelete(null);
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Category Confirmation Modal */}
      {catToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-6 space-y-4 border border-rose-100 dark:border-rose-900/60">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-bold text-neutral-900 dark:text-white text-base">¿Eliminar Categoría?</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Se eliminará la categoría <strong className="text-neutral-900 dark:text-white">{catToDelete.nombre}</strong>. Los platos asignados permanecerán en el catálogo.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatToDelete(null)}
                className="py-2.5 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (categories.length <= 1) {
                    alert('Debe existir al menos una categoría en el menú.');
                    setCatToDelete(null);
                    return;
                  }
                  deleteCategory(catToDelete.id);
                  setCatToDelete(null);
                }}
                className="py-2.5 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer"
              >
                Sí, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit/Create Additional Modal */}
      {(editingAdditional || isNewAdditional) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-3xl shadow-2xl p-6 space-y-4 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
              <div>
                <h3 className="font-bold text-lg text-neutral-900 dark:text-white">
                  {isNewAdditional ? 'Nuevo Adicional / Agregado' : `Editar ${editingAdditional?.nombre}`}
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Configura el precio y vinculación al catálogo del adicional
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingAdditional(null);
                  setIsNewAdditional(false);
                }}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAdditional} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Nombre del Adicional *
                </label>
                <input
                  type="text"
                  required
                  value={addNombre}
                  onChange={(e) => setAddNombre(e.target.value)}
                  placeholder="Ej: Patacón Crocante Extra, Bollo de Yuca..."
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  Precio de Venta al Cliente (COP) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-neutral-400">$</span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    required
                    value={addPrecio || ''}
                    onChange={(e) => setAddPrecio(e.target.value === '' ? 0 : parseFloat(e.target.value))}
                    className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono font-bold"
                  />
                </div>
              </div>

              {/* Vinculación con producto del catálogo */}
              <div className="p-3 bg-orange-50/70 dark:bg-orange-950/20 rounded-2xl border border-orange-200/80 dark:border-orange-850 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-orange-900 dark:text-orange-300">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Vincular con Producto del Catálogo (Opcional)</span>
                </div>
                <p className="text-[11px] text-neutral-600 dark:text-neutral-400 leading-tight">
                  Si vinculas este adicional con un producto, cada vez que subas o bajes el precio de ese producto en el catálogo, el adicional se actualizará automáticamente en todos los platos.
                </p>
                <select
                  value={addProductoId}
                  onChange={(e) => {
                    const selId = e.target.value;
                    setAddProductoId(selId);
                    if (selId) {
                      const matchedProd = products.find((p) => p.id === selId);
                      if (matchedProd && matchedProd.precioVenta > 0) {
                        setAddPrecio(matchedProd.precioVenta);
                      }
                    }
                  }}
                  className="w-full p-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-750 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-medium"
                >
                  <option value="">-- Sin vinculación automática (Precio independiente) --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre} ({formatCurrency(p.precioVenta)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                  URL de Imagen (Opcional)
                </label>
                <input
                  type="text"
                  value={addImagenUrl}
                  onChange={(e) => setAddImagenUrl(e.target.value)}
                  placeholder="/images/... o https://..."
                  className="w-full p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white text-xs"
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                <div>
                  <span className="font-bold text-neutral-900 dark:text-white block text-xs">
                    Estado en el Menú
                  </span>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {addActivo ? 'Disponible para ordenar' : 'Pausado temporalmente'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAddActivo(!addActivo)}
                  className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors ${
                    addActivo ? 'bg-emerald-600 justify-end' : 'bg-neutral-300 dark:bg-neutral-700 justify-start'
                  }`}
                >
                  <div className="bg-white w-4 h-4 rounded-full shadow-md transform transition-transform" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => {
                    setEditingAdditional(null);
                    setIsNewAdditional(false);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 font-bold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingAdditional}
                  className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 active:bg-orange-800 disabled:opacity-50 text-white font-bold transition-colors cursor-pointer shadow-xs"
                >
                  {isSavingAdditional ? 'Guardando...' : 'Guardar Adicional'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Additional Confirmation Modal */}
      {additionalToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/60 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-neutral-900 rounded-2xl shadow-2xl p-6 space-y-4 border border-rose-100 dark:border-rose-900/60">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-bold text-neutral-900 dark:text-white text-base">¿Eliminar Adicional?</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Se eliminará <strong className="text-neutral-900 dark:text-white">{additionalToDelete.nombre}</strong> y se retirará de todos los platos que lo permiten.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdditionalToDelete(null)}
                className="py-2.5 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-bold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteAdditional(additionalToDelete.id);
                  setAdditionalToDelete(null);
                  setSaveSuccessMsg(`✅ Adicional "${additionalToDelete.nombre}" eliminado.`);
                  setTimeout(() => setSaveSuccessMsg(null), 3000);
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

      {/* Floating Success Feedback Toast */}
      {saveSuccessMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 font-bold text-xs sm:text-sm animate-in slide-in-from-bottom-3 duration-200 border border-emerald-500">
          <div className="w-5 h-5 rounded-full bg-white text-emerald-600 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </div>
          <span>{saveSuccessMsg}</span>
          <button
            type="button"
            onClick={() => setSaveSuccessMsg(null)}
            className="ml-2 hover:bg-emerald-700 p-1 rounded-lg text-emerald-100 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

    </div>
  );
};
