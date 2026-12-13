import React, { useState, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { parseExcelWorkbook, ParseExcelResult } from '../../utils/excelParser';
import {
  FileSpreadsheet,
  Upload,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  Database,
  ChefHat,
  Package,
  Layers,
  X,
  FileText,
  RotateCcw,
} from 'lucide-react';

interface ExcelImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExcelImporterModal: React.FC<ExcelImporterModalProps> = ({ isOpen, onClose }) => {
  const { importFromExcel } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [parsedData, setParsedData] = useState<ParseExcelResult | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importSuccess, setImportSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Manual text paste tab
  const [activeTab, setActiveTab] = useState<'file' | 'paste'>('file');
  const [pastedText, setPastedText] = useState('');

  if (!isOpen) return null;

  const handleFileProcess = async (file: File) => {
    try {
      setErrorMessage(null);
      setFileName(file.name);
      const buffer = await file.arrayBuffer();
      const result = parseExcelWorkbook(buffer);

      if (result.products.length === 0) {
        setErrorMessage(
          'No se detectaron productos o recetas en el archivo. Asegúrate de que las hojas contengan nombres de platos e ingredientes con sus cantidades y precios.'
        );
        return;
      }

      setParsedData(result);
    } catch (err) {
      console.error('Error al leer Excel:', err);
      setErrorMessage(
        'Ocurrió un error al procesar el archivo Excel. Verifica que sea un formato .xlsx o .xls válido.'
      );
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const handlePasteProcess = () => {
    if (!pastedText.trim()) return;

    try {
      setErrorMessage(null);
      // Process simple pasted table lines
      const lines = pastedText.split('\n').map((l) => l.trim()).filter(Boolean);
      
      // Look for lines
      const ingredients = lines.map((line, idx) => {
        const parts = line.split(/[\t,|]/);
        const name = parts[0]?.trim() || `Ingrediente ${idx + 1}`;
        const qty = parseFloat(parts[1]?.replace(/[^0-9.]/g, '') || '1') || 1;
        const price = parseFloat(parts[2]?.replace(/[^0-9.]/g, '') || parts[3]?.replace(/[^0-9.]/g, '') || '0') || 0;
        return {
          nombreIngrediente: name,
          cantidad: qty,
          unidadMedida: 'unidades',
          costoAproximado: price,
        };
      });

      const totalCost = ingredients.reduce((sum, i) => sum + i.costoAproximado, 0);

      const customProduct = {
        id: `prod-manual-${Date.now()}`,
        categoriaId: 'menu_principal',
        nombre: 'Plato Especial Personalizado',
        descripcion: `Preparado con ${ingredients.slice(0, 3).map((i) => i.nombreIngrediente).join(', ')}.`,
        precioVenta: Math.round((totalCost * 2.2) / 500) * 500 || 18000,
        costoEstimado: totalCost,
        imagenUrl: '/images/logobutihouse.jpeg',
        activo: true,
        stockDisponible: 30,
        orden: 1,
        destacado: false,
        receta: ingredients,
      };

      const customInventory = ingredients.map((ing, idx) => ({
        id: `ins-manual-${idx}-${Date.now()}`,
        nombre: ing.nombreIngrediente,
        unidadMedida: 'unidades' as const,
        stockActual: 50,
        stockMinimo: 10,
        costoUnitario: ing.costoAproximado,
        fechaActualizacion: new Date().toISOString().split('T')[0],
      }));

      setParsedData({
        products: [customProduct],
        inventory: customInventory,
        categories: [
          {
            id: 'menu_principal',
            nombre: 'Platos Especiales',
            descripcion: 'Importado de recetas rápidas',
            orden: 1,
            activo: true,
          },
        ],
        summary: {
          sheetCount: 1,
          productCount: 1,
          ingredientCount: customInventory.length,
        },
      });
      setFileName('Datos copiados y pegados');
    } catch (err) {
      console.error(err);
      setErrorMessage('No pudimos procesar el texto pegado. Prueba con el archivo Excel.');
    }
  };

  const handleConfirmImport = async () => {
    if (!parsedData) return;

    try {
      setIsImporting(true);
      setErrorMessage(null);

      await importFromExcel({
        products: parsedData.products,
        inventory: parsedData.inventory,
        categories: parsedData.categories,
        replaceExisting,
      });

      setImportSuccess(true);
      setTimeout(() => {
        onClose();
        setImportSuccess(false);
        setParsedData(null);
      }, 2000);
    } catch (err) {
      console.error(err);
      setErrorMessage('Hubo un problema al guardar los datos en Firebase Firestore. Intenta nuevamente.');
    } finally {
      setIsImporting(false);
    }
  };

  const resetSelection = () => {
    setParsedData(null);
    setFileName('');
    setErrorMessage(null);
    setPastedText('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-neutral-200/80 overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-neutral-900">
                Importador de Excel: Platos, Recetas e Insumos
              </h3>
              <p className="text-xs text-neutral-500">
                Sube tu archivo con hojas por producto o lista de ingredientes
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-sm">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Atención al importar</p>
                <p className="text-xs mt-0.5 text-rose-700">{errorMessage}</p>
              </div>
            </div>
          )}

          {importSuccess && (
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 text-sm animate-in zoom-in-95">
              <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold text-base">¡Datos importados con éxito en Firebase!</p>
                <p className="text-xs text-emerald-700">
                  Tus platos, costos de receta e inventario ya están sincronizados en tiempo real.
                </p>
              </div>
            </div>
          )}

          {!parsedData && (
            <>
              {/* Method Switcher */}
              <div className="flex bg-neutral-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveTab('file')}
                  className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
                    activeTab === 'file' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500'
                  }`}
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                  Subir Archivo Excel (.xlsx / .xls)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('paste')}
                  className={`flex-1 py-2 text-xs sm:text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
                    activeTab === 'paste' ? 'bg-white text-neutral-900 shadow-xs' : 'text-neutral-500'
                  }`}
                >
                  <FileText className="w-4 h-4 text-amber-600" />
                  Copiar y Pegar Tabla
                </button>
              </div>

              {activeTab === 'file' ? (
                /* Drag and drop zone */
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-3xl p-8 sm:p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                    isDragging
                      ? 'border-emerald-500 bg-emerald-50/50'
                      : 'border-neutral-200 hover:border-emerald-400 hover:bg-neutral-50/60'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".xlsx, .xls, .csv"
                    className="hidden"
                  />
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-xs">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-neutral-900">
                      Haz clic para seleccionar tu archivo Excel
                    </h4>
                    <p className="text-xs text-neutral-500 mt-1">
                      O arrastra y suelta tu archivo <span className="font-semibold text-neutral-700">.xlsx</span> aquí
                    </p>
                  </div>
                  <div className="mt-2 text-[11px] text-neutral-400 max-w-md">
                    El sistema detecta automáticamente cada hoja como un producto, identificando ingredientes,
                    cantidades, unidades y costos para calcular el escandallo de tu restaurante.
                  </div>
                </div>
              ) : (
                /* Text paste zone */
                <div className="space-y-3">
                  <p className="text-xs text-neutral-600">
                    Copia las filas desde tu Excel y pégalas aquí directamente (Nombre de ingrediente, cantidad, precio):
                  </p>
                  <textarea
                    rows={6}
                    value={pastedText}
                    onChange={(e) => setPastedText(e.target.value)}
                    placeholder="Ejemplo:&#10;Carne de Res 150gr	1	3800&#10;Pan Hamburguesa	1	1200&#10;Queso Cheddar	1	800"
                    className="w-full text-xs font-mono p-4 border border-neutral-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={handlePasteProcess}
                    disabled={!pastedText.trim()}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors disabled:opacity-50"
                  >
                    Procesar Filas Pegadas
                  </button>
                </div>
              )}
            </>
          )}

          {/* Preview of Parsed Data */}
          {parsedData && (
            <div className="space-y-5 animate-in fade-in duration-200">
              
              <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-200/80 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-neutral-500 font-medium">Archivo procesado:</span>
                  <h4 className="font-bold text-neutral-900 text-sm flex items-center gap-1.5 mt-0.5">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                    {fileName}
                  </h4>
                </div>
                <button
                  onClick={resetSelection}
                  className="flex items-center gap-1.5 text-xs text-neutral-600 hover:text-neutral-900 font-medium px-3 py-1.5 bg-white border border-neutral-200 rounded-xl hover:bg-neutral-100 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Cambiar archivo
                </button>
              </div>

              {/* Statistics Summary */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 bg-orange-50 border border-orange-100 rounded-2xl">
                  <div className="flex items-center gap-2 text-orange-700 text-xs font-bold">
                    <ChefHat className="w-4 h-4" />
                    Platos Detectados
                  </div>
                  <p className="text-2xl font-black text-orange-950 mt-1">
                    {parsedData.summary.productCount}
                  </p>
                </div>

                <div className="p-3.5 bg-blue-50 border border-blue-100 rounded-2xl">
                  <div className="flex items-center gap-2 text-blue-700 text-xs font-bold">
                    <Package className="w-4 h-4" />
                    Insumos Únicos
                  </div>
                  <p className="text-2xl font-black text-blue-950 mt-1">
                    {parsedData.summary.ingredientCount}
                  </p>
                </div>

                <div className="p-3.5 bg-purple-50 border border-purple-100 rounded-2xl">
                  <div className="flex items-center gap-2 text-purple-700 text-xs font-bold">
                    <Layers className="w-4 h-4" />
                    Hojas Leídas
                  </div>
                  <p className="text-2xl font-black text-purple-950 mt-1">
                    {parsedData.summary.sheetCount}
                  </p>
                </div>
              </div>

              {/* Preview List of Products & Recipes */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                  Detalle de Productos y Recetas a importar:
                </h4>

                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {parsedData.products.map((prod, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl border border-neutral-200/80 bg-white hover:border-neutral-300 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-bold text-sm text-neutral-900 block">
                            {prod.nombre}
                          </span>
                          <span className="text-xs text-neutral-500">
                            {prod.receta?.length || 0} ingredientes registrados en escandallo
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-emerald-700 block">
                            Precio Venta: ${prod.precioVenta.toLocaleString()}
                          </span>
                          <span className="text-[11px] text-neutral-500">
                            Costo estimado: ${prod.costoEstimado.toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Ingredients chips */}
                      {prod.receta && prod.receta.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 pt-2 border-t border-neutral-100">
                          {prod.receta.map((ing, iIdx) => (
                            <span
                              key={iIdx}
                              className="inline-flex items-center gap-1 text-[10px] bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded-md font-medium"
                            >
                              <span>{ing.nombreIngrediente}</span>
                              <span className="text-neutral-400">({ing.cantidad} {ing.unidadMedida})</span>
                              {ing.costoAproximado > 0 && (
                                <span className="font-semibold text-neutral-600">
                                  ${ing.costoAproximado.toLocaleString()}
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Replace or merge option */}
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded-sm border-neutral-300 focus:ring-emerald-500"
                  />
                  <span className="text-xs text-amber-900 font-medium">
                    Reemplazar catálogo actual (si no lo marcas, los productos e insumos de tu Excel se sumarán al catálogo existente sin duplicar nombres).
                  </span>
                </label>
              </div>

            </div>
          )}

        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 border-t border-neutral-100 bg-neutral-50/50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-neutral-900 transition-colors"
          >
            Cancelar
          </button>

          {parsedData && (
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={isImporting}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50"
            >
              {isImporting ? (
                <>
                  <Database className="w-4 h-4 animate-spin" />
                  <span>Sincronizando en Firestore...</span>
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  <span>Confirmar e Importar a Base de Datos</span>
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
