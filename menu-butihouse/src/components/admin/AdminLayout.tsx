import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { AdminDashboard } from './AdminDashboard';
import { AdminOrders } from './AdminOrders';
import { AdminProducts } from './AdminProducts';
import { AdminPromotions } from './AdminPromotions';
import { AdminCostAlerts } from './AdminCostAlerts';
import { AdminInventory } from './AdminInventory';
import { AdminSettings } from './AdminSettings';
import { AdminDatabase } from './AdminDatabase';
import { AdminUsers } from './AdminUsers';
import { AdminAudit } from './AdminAudit';
import {
  playNewOrderChime,
  isSoundEnabled,
  setSoundEnabled,
  requestDesktopNotificationPermission,
  getDesktopNotificationStatus,
  triggerDesktopNotification,
  triggerTestDesktopNotification,
  getSoundType,
  setSoundType,
  getSoundVolume,
  setSoundVolume,
  SoundType,
} from '../../utils/notificationSound';
import {
  subscribeAdminToPush,
  unsubscribeAdminFromPush,
  sendTestWebPush,
  getActivePushSubscription,
} from '../../utils/webPush';
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Boxes,
  Clock,
  Database,
  Cloud,
  Users,
  ShieldAlert,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  Sparkles,
  Send,
  HelpCircle,
  Play,
  Sliders,
  Smartphone,
  Check,
  AlertCircle,
  Radio,
  Flame,
  Tag,
  TrendingUp,
  AlertTriangle,
} from 'lucide-react';

export type AdminTab =
  | 'dashboard'
  | 'pedidos'
  | 'productos'
  | 'promociones'
  | 'costos'
  | 'inventario'
  | 'configuracion'
  | 'basedatos'
  | 'usuarios'
  | 'auditoria';

export const AdminLayout: React.FC = () => {
  const {
    currentUser,
    orders,
    inventory,
    promotions,
    costAlerts,
    newOrderAlert,
    dismissNewOrderAlert,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('pedidos');
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [soundType, setSoundTypeState] = useState<SoundType>(() => getSoundType());
  const [soundVolume, setSoundVolumeState] = useState<number>(() => getSoundVolume());
  const [desktopPerm, setDesktopPerm] = useState(() => getDesktopNotificationStatus());
  const [testSent, setTestSent] = useState(false);

  // Web Push Background State
  const [isWebPushSubscribed, setIsWebPushSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(null);
  const [activeAdminDevices, setActiveAdminDevices] = useState<number>(0);

  const pendingCostAlertsCount = (costAlerts || []).filter((a) => a.estado === 'pendiente').length;
  const activePromosCount = (promotions || []).filter((p) => p.activo).length;

  const refreshPushStatus = async () => {
    try {
      const sub = await getActivePushSubscription();
      setIsWebPushSubscribed(!!sub);
      const res = await fetch('/api/push/status');
      if (res.ok) {
        const data = await res.json();
        setActiveAdminDevices(data.activeAdminDevices || 0);
      }
    } catch {
      // Ignore
    }
  };

  // Keep desktop permission & push status up to date
  useEffect(() => {
    setDesktopPerm(getDesktopNotificationStatus());
    refreshPushStatus();
  }, []);

  const handleToggleWebPush = async () => {
    if (!currentUser) return;
    setPushLoading(true);
    setPushStatusMessage(null);

    if (isWebPushSubscribed) {
      const res = await unsubscribeAdminFromPush();
      setIsWebPushSubscribed(false);
      setPushStatusMessage(res.message);
      await refreshPushStatus();
    } else {
      const res = await subscribeAdminToPush(currentUser);
      setIsWebPushSubscribed(res.success);
      setPushStatusMessage(res.message);
      await refreshPushStatus();
      if (res.success) {
        setDesktopPerm('granted');
      }
    }
    setPushLoading(false);
  };

  const handleSendBackgroundTestPush = async () => {
    setTestSent(true);
    const res = await sendTestWebPush();
    setPushStatusMessage(res.message);
    setTimeout(() => setTestSent(false), 3000);
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) {
      playNewOrderChime(soundType);
    }
  };

  const handleTestSound = () => {
    playNewOrderChime(soundType);
  };

  const handleChangeSoundType = (type: SoundType) => {
    setSoundTypeState(type);
    setSoundType(type);
    playNewOrderChime(type);
  };

  const handleChangeVolume = (vol: number) => {
    setSoundVolumeState(vol);
    setSoundVolume(vol);
    playNewOrderChime(soundType);
  };

  const handleRequestDesktopPermission = async () => {
    const perm = await requestDesktopNotificationPermission();
    setDesktopPerm(perm);
    if (perm === 'granted') {
      triggerTestDesktopNotification();
    }
  };

  const handleSendTestPush = () => {
    setTestSent(true);
    triggerTestDesktopNotification();
    setTimeout(() => setTestSent(false), 3000);
  };

  const pendingOrdersCount = orders.filter((o) => o && o.estado === 'Pendiente').length;
  const lowStockCount = inventory.filter((i) => i && i.stockActual <= i.stockMinimo).length;

  return (
    <div className="space-y-6">
      
      {/* Real-time New Order Popup Notification */}
      {newOrderAlert && (
        <div className="p-4 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-2xl shadow-xl flex items-center justify-between animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center animate-bounce">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-sm sm:text-base">
                ¡Nuevo Pedido Recibido (#{newOrderAlert.codigoPedido})!
              </h4>
              <p className="text-xs text-white/90">
                Cliente: {newOrderAlert.cliente?.nombreCompleto || 'Cliente'} • Total: ${(newOrderAlert.total || 0).toLocaleString()} ({newOrderAlert.tipoEntrega})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestSound}
              className="p-1.5 bg-white/20 hover:bg-white/30 text-white rounded-xl transition-colors flex items-center gap-1 text-xs font-bold"
              title="Escuchar sonido de nuevo"
            >
              <Volume2 className="w-4 h-4" />
              <span className="hidden sm:inline">Repetir sonido</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('pedidos');
                dismissNewOrderAlert();
              }}
              className="px-3.5 py-1.5 bg-white text-orange-600 hover:bg-neutral-100 font-bold text-xs rounded-xl shadow-xs transition-colors"
            >
              Ver en Bandeja
            </button>
            <button
              onClick={dismissNewOrderAlert}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* RF-ALERT: Persistent Cost Impact & Price Suggestion Banner if pending alerts */}
      {pendingCostAlertsCount > 0 && activeTab !== 'costos' && (
        <div className="bg-gradient-to-r from-amber-500 via-orange-600 to-rose-600 text-white p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl shadow-lg flex items-center justify-between gap-3 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5 animate-bounce" />
            </div>
            <div>
              <h4 className="font-black text-xs sm:text-sm">
                ¡Alerta de Costos! {pendingCostAlertsCount} {pendingCostAlertsCount === 1 ? 'insumo subió de precio' : 'insumos subieron de precio'}
              </h4>
              <p className="text-[11px] text-amber-100 hidden sm:block">
                Tus platos tienen nuevos costos de elaboración calculados. Revisa los precios sugeridos para mantener tus márgenes.
              </p>
            </div>
          </div>

          <button
            onClick={() => setActiveTab('costos')}
            className="px-4 py-2 bg-white text-neutral-900 hover:bg-neutral-100 font-black text-xs rounded-xl shadow-xs transition-transform active:scale-95 shrink-0 cursor-pointer"
          >
            Revisar Sugerencias
          </button>
        </div>
      )}

      {/* Redesigned Admin Navigation & Quick Bar */}
      <div className="bg-white dark:bg-neutral-900 rounded-2xl sm:rounded-3xl border border-neutral-200/80 dark:border-neutral-800 shadow-sm p-3 sm:p-4 space-y-3 transition-colors">
        {/* Top Control Bar: User Info + Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 dark:border-neutral-800/80 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
              BH
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-neutral-900 dark:text-white leading-tight">
                Panel de Administración
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {currentUser?.nombre || 'Administrador'} • <span className="text-orange-600 dark:text-orange-400 font-semibold capitalize">{currentUser?.rol?.replace('_', ' ') || 'Admin'}</span>
              </p>
            </div>
          </div>

          {/* Quick Toolbar */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Notification & Sound Center */}
            <button
              type="button"
              onClick={() => setShowNotificationModal(true)}
              className={`px-3 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                desktopPerm === 'granted' && soundOn
                  ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200 dark:hover:bg-neutral-750'
              }`}
              title="Ajustes de Sonido y Notificaciones Push"
            >
              {soundOn ? (
                <BellRing className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 animate-pulse" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-neutral-400" />
              )}
              <span>{soundOn ? 'Sonido Activo' : 'Silenciado'}</span>
            </button>

            {/* Quick stats badge */}
            <div className="hidden md:flex items-center gap-3 px-3 py-1.5 bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/70 dark:border-neutral-700/60 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-300">
              <span className="flex items-center gap-1">
                <ShoppingBag className="w-3.5 h-3.5 text-orange-500" />
                <span>{orders.length} pedidos</span>
              </span>
              {pendingOrdersCount > 0 && (
                <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  <span>{pendingOrdersCount} pendientes</span>
                </span>
              )}
              {lowStockCount > 0 && (
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{lowStockCount} stock bajo</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Categorized Navigation Tabs */}
        <div className="space-y-2">
          {/* Main Navigation Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {/* Grupo 1: Operación */}
            <div className="flex items-center gap-1 bg-neutral-100/90 dark:bg-neutral-800/80 p-1 rounded-xl sm:rounded-2xl shrink-0">
              <button
                onClick={() => setActiveTab('pedidos')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'pedidos'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Pedidos</span>
                {pendingOrdersCount > 0 && (
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                    activeTab === 'pedidos' ? 'bg-white text-orange-600' : 'bg-rose-500 text-white'
                  }`}>
                    {pendingOrdersCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('productos')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'productos'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span>Platos & Menú</span>
              </button>

              <button
                onClick={() => setActiveTab('inventario')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'inventario'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <Boxes className="w-4 h-4" />
                <span>Inventario</span>
                {lowStockCount > 0 && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </button>

              <button
                onClick={() => setActiveTab('promociones')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'promociones'
                    ? 'bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <Flame className="w-4 h-4" />
                <span>Promociones</span>
                {activePromosCount > 0 && (
                  <span className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                    activeTab === 'promociones' ? 'bg-white text-orange-600' : 'bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-300'
                  }`}>
                    {activePromosCount}
                  </span>
                )}
              </button>
            </div>

            {/* Grupo 2: Finanzas & Métricas */}
            <div className="flex items-center gap-1 bg-neutral-100/90 dark:bg-neutral-800/80 p-1 rounded-xl sm:rounded-2xl shrink-0">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'dashboard'
                    ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </button>

              <button
                onClick={() => setActiveTab('costos')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'costos'
                    ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>Costos</span>
                {pendingCostAlertsCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-neutral-950 text-[10px] font-black animate-pulse">
                    {pendingCostAlertsCount}
                  </span>
                )}
              </button>
            </div>

            {/* Grupo 3: Sistema & Configuración */}
            <div className="flex items-center gap-1 bg-neutral-100/90 dark:bg-neutral-800/80 p-1 rounded-xl sm:rounded-2xl shrink-0">
              <button
                onClick={() => setActiveTab('configuracion')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'configuracion'
                    ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>Configuración</span>
              </button>

              <button
                onClick={() => setActiveTab('usuarios')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'usuarios'
                    ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Usuarios</span>
              </button>

              <button
                onClick={() => setActiveTab('basedatos')}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'basedatos'
                    ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-xs'
                    : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                }`}
              >
                <Database className="w-4 h-4" />
                <span>Nube BD</span>
              </button>

              {currentUser?.rol === 'admin_principal' && (
                <button
                  onClick={() => setActiveTab('auditoria')}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                    activeTab === 'auditoria'
                      ? 'bg-neutral-900 dark:bg-orange-600 text-white shadow-xs'
                      : 'text-neutral-700 dark:text-neutral-300 hover:bg-white dark:hover:bg-neutral-700/70'
                  }`}
                >
                  <ShieldAlert className="w-4 h-4" />
                  <span>Auditoría</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Active Tab View */}
      <div className="animate-in fade-in duration-200">
        {activeTab === 'dashboard' && <AdminDashboard />}
        {activeTab === 'pedidos' && <AdminOrders />}
        {activeTab === 'promociones' && <AdminPromotions />}
        {activeTab === 'costos' && <AdminCostAlerts />}
        {activeTab === 'productos' && <AdminProducts />}
        {activeTab === 'inventario' && <AdminInventory />}
        {activeTab === 'configuracion' && <AdminSettings />}
        {activeTab === 'basedatos' && <AdminDatabase />}
        {activeTab === 'usuarios' && <AdminUsers />}
        {activeTab === 'auditoria' && <AdminAudit />}
      </div>

      {/* Notification & Sound Settings Modal */}
      {showNotificationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-neutral-900 rounded-3xl max-w-lg w-full shadow-2xl border border-neutral-100 dark:border-neutral-800 overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-5 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between bg-neutral-50/50 dark:bg-neutral-800/40 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-md">
                  <BellRing className="w-5 h-5 animate-bounce" />
                </div>
                <div>
                  <h3 className="font-black text-neutral-900 dark:text-white text-base">Notificaciones Push & Sonidos</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">Alertas instantáneas para la cocina y caja</p>
                </div>
              </div>
              <button
                onClick={() => setShowNotificationModal(false)}
                className="p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-5 overflow-y-auto">
              
              {/* Web Push Background Notifications (Phone in pocket / App closed) */}
              <div className="bg-gradient-to-br from-indigo-50/70 to-blue-50/50 dark:from-indigo-950/30 dark:to-blue-950/20 rounded-2xl p-4 border border-indigo-200/80 dark:border-indigo-800/50 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-sm text-neutral-900 dark:text-white">Web Push en Segundo Plano</h4>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300">
                          App Cerrada
                        </span>
                      </div>
                      {isWebPushSubscribed ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Celular Vinculado</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-black bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                          No vinculado
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 leading-relaxed">
                      Utiliza <strong>Service Workers + VAPID</strong> para despertar tu celular cuando entra un pedido, incluso con la app cerrada o el teléfono en el bolsillo.
                    </p>
                  </div>
                </div>

                {pushStatusMessage && (
                  <div className="p-2.5 rounded-xl bg-white dark:bg-neutral-800 text-xs font-medium text-indigo-950 dark:text-indigo-200 border border-indigo-100 dark:border-indigo-800/60 flex items-start gap-2">
                    <Radio className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5 animate-pulse" />
                    <span>{pushStatusMessage}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-indigo-100 dark:border-indigo-800/40 flex items-center justify-between gap-2 flex-wrap">
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 font-medium">
                    {activeAdminDevices > 0 ? (
                      <span>📡 {activeAdminDevices} dispositivo(s) admin conectado(s)</span>
                    ) : (
                      <span>Vincular para recibir alertas en este dispositivo</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {isWebPushSubscribed && (
                      <button
                        type="button"
                        onClick={handleSendBackgroundTestPush}
                        disabled={testSent}
                        className="px-3 py-1.5 rounded-xl font-bold text-xs bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{testSent ? 'Enviando...' : 'Probar Alerta en Celular'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleToggleWebPush}
                      disabled={pushLoading}
                      className={`px-3.5 py-1.5 rounded-xl font-bold text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5 ${
                        isWebPushSubscribed
                          ? 'bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                      }`}
                    >
                      {pushLoading ? (
                        <span>Procesando...</span>
                      ) : isWebPushSubscribed ? (
                        <span>Desvincular</span>
                      ) : (
                        <>
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>Vincular este Celular</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Push Notifications Section */}
              <div className="bg-neutral-50 dark:bg-neutral-800/50 rounded-2xl p-4 border border-neutral-200/80 dark:border-neutral-800 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white">Notificaciones de Pestaña / Navegador</h4>
                      {desktopPerm === 'granted' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Permitidas</span>
                        </span>
                      ) : desktopPerm === 'denied' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-black bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                          Bloqueadas
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          Pendiente
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
                      Muestra una ventana emergente nativa con el nombre del cliente, tipo de entrega y total en $COP cuando tienes la ventana abierta o minimizada.
                    </p>
                  </div>
                </div>

                {desktopPerm !== 'granted' ? (
                  <div className="space-y-2 pt-2 border-t border-neutral-200/70 dark:border-neutral-700/60">
                    <button
                      type="button"
                      onClick={handleRequestDesktopPermission}
                      className="w-full py-2.5 bg-neutral-900 dark:bg-white dark:text-neutral-900 hover:bg-black text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <BellRing className="w-4 h-4 text-amber-400 dark:text-amber-600" />
                      <span>Solicitar Permiso de Notificaciones</span>
                    </button>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-700/60 flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-400">
                      ✅ Permiso otorgado
                    </span>
                    <button
                      type="button"
                      onClick={handleSendTestPush}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer ${
                        testSent
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 hover:bg-blue-700 text-white'
                      }`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{testSent ? '¡Enviada!' : 'Probar Alerta'}</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Sound & Kitchen Chime Section */}
              <div className="bg-neutral-50 dark:bg-neutral-800/50 rounded-2xl p-4 border border-neutral-200/80 dark:border-neutral-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                      {soundOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5 text-neutral-400" />}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-neutral-900 dark:text-white">Timbre Acústico de Cocina</h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">Sonido de campana para avisar al personal</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={toggleSound}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                      soundOn ? 'bg-orange-600' : 'bg-neutral-300 dark:bg-neutral-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                        soundOn ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {soundOn && (
                  <div className="space-y-3 pt-2 border-t border-neutral-200/70 dark:border-neutral-700/60 text-xs">
                    {/* Sound Style Selector */}
                    <div>
                      <label className="font-bold text-neutral-700 dark:text-neutral-300 block mb-1.5">
                        Tipo de Timbre:
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleChangeSoundType('clasico')}
                          className={`p-2 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                            soundType === 'clasico'
                              ? 'bg-neutral-900 dark:bg-orange-600 text-white border-transparent shadow-xs'
                              : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700'
                          }`}
                        >
                          🔔 Clásico
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChangeSoundType('moderno')}
                          className={`p-2 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                            soundType === 'moderno'
                              ? 'bg-neutral-900 dark:bg-orange-600 text-white border-transparent shadow-xs'
                              : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700'
                          }`}
                        >
                          ⚡ Moderno
                        </button>
                        <button
                          type="button"
                          onClick={() => handleChangeSoundType('suave')}
                          className={`p-2 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                            soundType === 'suave'
                              ? 'bg-neutral-900 dark:bg-orange-600 text-white border-transparent shadow-xs'
                              : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700'
                          }`}
                        >
                          ✨ Suave
                        </button>
                      </div>
                    </div>

                    {/* Volume Slider */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-neutral-700 dark:text-neutral-300">Volumen del Timbre:</span>
                        <span className="font-bold text-neutral-900 dark:text-white">{Math.round(soundVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.05"
                        value={soundVolume}
                        onChange={(e) => handleChangeVolume(parseFloat(e.target.value))}
                        className="w-full accent-orange-600 cursor-pointer"
                      />
                    </div>

                    {/* Test Audio Button */}
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={handleTestSound}
                        className="px-3.5 py-1.5 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Escuchar Timbre</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Tips */}
              <div className="flex items-start gap-2.5 text-xs text-neutral-600 dark:text-neutral-300 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/50 rounded-2xl p-3.5">
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>En tiempo real con Firestore:</strong> Cuando un cliente haga un pedido desde su celular, tu pantalla sonará al instante y te llegará la alerta push para que comiences la preparación sin demora.
                </p>
              </div>

            </div>

            {/* Footer */}
            <div className="p-4 bg-neutral-50 dark:bg-neutral-800/60 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between shrink-0">
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                Cambios guardados automáticamente
              </span>
              <button
                type="button"
                onClick={() => setShowNotificationModal(false)}
                className="px-5 py-2 bg-neutral-900 dark:bg-white dark:text-neutral-900 hover:bg-black text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
