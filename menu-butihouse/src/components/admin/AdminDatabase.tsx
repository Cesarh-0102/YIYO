import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ExcelImporterModal } from './ExcelImporterModal';
import {
  Database,
  RefreshCw,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Server,
  Cloud,
  Layers,
  ShoppingBag,
  Boxes,
  UtensilsCrossed,
  ShieldCheck,
  Download,
  Info,
} from 'lucide-react';

export const AdminDatabase: React.FC = () => {
  const {
    products,
    inventory,
    orders,
    businessConfig,
    syncDatabaseToCloud,
  } = useApp();

  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [showExcelModal, setShowExcelModal] = useState(false);

  const handleSyncToCloud = async () => {
    setIsSyncing(true);
    setSyncSuccess(false);
    setSyncError(null);
    try {
      await syncDatabaseToCloud();
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 4000);
    } catch (err: any) {
      console.error('Error during manual sync to cloud:', err);
      setSyncError(err?.message || 'Error al conectar con Firebase Firestore');
    } finally {
      setIsSyncing(false);
    }
  };

  const exportBackupJSON = () => {
    const data = {
      version: '1.0',
      timestamp: new Date().toISOString(),
      businessConfig,
      productsCount: products.length,
      inventoryCount: inventory.length,
      ordersCount: orders.length,
      products,
      inventory,
      orders,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `buti-house-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header Card */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200 shrink-0">
              <Database className="w-6 h-6 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-neutral-900 leading-tight">
                Gestión de Base de Datos y Sincronización
              </h2>
              <p className="text-xs sm:text-sm text-neutral-500">
                Sincronización en tiempo real con Firebase Firestore, carga masiva vía Excel y respaldos
              </p>
            </div>
          </div>

          {/* Connection Status Badge */}
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200/90 text-emerald-900 text-xs font-bold w-fit shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <Cloud className="w-4 h-4 text-emerald-600" />
            <span>Firestore Activo (En Línea)</span>
          </div>
        </div>

        {/* Real-time Collections Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-5 border-t border-neutral-100">
          <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/70">
            <div className="flex items-center gap-2 text-neutral-500 text-xs font-semibold mb-1">
              <UtensilsCrossed className="w-3.5 h-3.5 text-orange-600" />
              <span>Platos y Menú</span>
            </div>
            <p className="text-xl sm:text-2xl font-black text-neutral-900">{products.length}</p>
            <span className="text-[11px] text-neutral-400">Colección &apos;products&apos;</span>
          </div>

          <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/70">
            <div className="flex items-center gap-2 text-neutral-500 text-xs font-semibold mb-1">
              <Boxes className="w-3.5 h-3.5 text-blue-600" />
              <span>Insumos Inventario</span>
            </div>
            <p className="text-xl sm:text-2xl font-black text-neutral-900">{inventory.length}</p>
            <span className="text-[11px] text-neutral-400">Colección &apos;inventory&apos;</span>
          </div>

          <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/70">
            <div className="flex items-center gap-2 text-neutral-500 text-xs font-semibold mb-1">
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
              <span>Historial Pedidos</span>
            </div>
            <p className="text-xl sm:text-2xl font-black text-neutral-900">{orders.length}</p>
            <span className="text-[11px] text-neutral-400">Colección &apos;orders&apos;</span>
          </div>

          <div className="p-3.5 bg-neutral-50 rounded-2xl border border-neutral-200/70">
            <div className="flex items-center gap-2 text-neutral-500 text-xs font-semibold mb-1">
              <Server className="w-3.5 h-3.5 text-purple-600" />
              <span>Reglas de Seguridad</span>
            </div>
            <p className="text-base sm:text-lg font-black text-emerald-700 mt-1">Protegidas</p>
            <span className="text-[11px] text-neutral-400">Modo Producción</span>
          </div>
        </div>
      </div>

      {/* Main Operations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Subir / Sincronizar a Firestore */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-orange-50 text-orange-600 border border-orange-200">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-neutral-900 text-base">
                  Sincronización Manual con Firestore
                </h3>
                <p className="text-xs text-neutral-500">
                  Respalda todos los datos locales en la nube de Firebase
                </p>
              </div>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed pt-1">
              Fuerza la subida y sincronización de todo el catálogo de platos, ingredientes, existencias de inventario, configuraciones comerciales y pedidos hacia la base de datos distribuida de Firebase Firestore.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={handleSyncToCloud}
              disabled={isSyncing}
              className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer ${
                syncSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-neutral-900 hover:bg-black active:scale-98 text-white'
              }`}
            >
              {isSyncing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                  <span>Sincronizando con Firestore...</span>
                </>
              ) : syncSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>¡Datos Sincronizados con Éxito!</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4 text-orange-400" />
                  <span>Subir Catálogo e Inventario a Firestore</span>
                </>
              )}
            </button>

            {syncError && (
              <p className="text-xs text-rose-600 font-semibold text-center mt-1">
                ⚠️ {syncError}
              </p>
            )}

            <div className="flex items-center gap-2 text-[11px] text-neutral-400 justify-center">
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>Los cambios automáticos se sincronizan en vivo sin necesidad de pulsar este botón.</span>
            </div>
          </div>
        </div>

        {/* Card 2: Importar desde Excel */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-neutral-900 text-base">
                  Carga Masiva desde Archivo Excel
                </h3>
                <p className="text-xs text-neutral-500">
                  Importa platos, precios, recetas y existencias en lote
                </p>
              </div>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed pt-1">
              Actualiza o agrega rápidamente decenas de platos, precios de venta, recetas con insumos (gramos, unidades) y existencias de almacén mediante una hoja de cálculo estándar (.xlsx o .xls).
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => setShowExcelModal(true)}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Abrir Importador Masivo de Excel</span>
            </button>

            <button
              type="button"
              onClick={exportBackupJSON}
              className="w-full flex items-center justify-center gap-2 bg-neutral-100 hover:bg-neutral-200 active:bg-neutral-300 text-neutral-800 px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer border border-neutral-200/80"
            >
              <Download className="w-3.5 h-3.5 text-neutral-500" />
              <span>Descargar Copia de Seguridad Completa (JSON)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Excel Importer Modal */}
      {showExcelModal && (
        <ExcelImporterModal
          isOpen={showExcelModal}
          onClose={() => setShowExcelModal(false)}
        />
      )}
    </div>
  );
};
