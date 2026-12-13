import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatTime12h, getNowInTimeZone } from '../../utils/formatters';
import { WhatsAppProvider, WhatsAppApiConfig } from '../../types';
import { testWhatsAppApiConnection } from '../../services/whatsappApiService';
import {
  Settings,
  Clock,
  Phone,
  CreditCard,
  Power,
  Save,
  CheckCircle2,
  AlertCircle,
  Truck,
  MapPin,
  Store,
  Timer,
  Info,
  MessageSquare,
  Bot,
  Send,
  Key,
  Globe,
  Sparkles,
  Check,
  RefreshCw,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  Smartphone,
  Radio,
} from 'lucide-react';
import {
  playNewOrderChime,
  isSoundEnabled,
  setSoundEnabled,
  requestDesktopNotificationPermission,
  getDesktopNotificationStatus,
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

export const AdminSettings: React.FC = () => {
  const {
    businessConfig,
    updateBusinessConfig,
    toggleManualBusinessOpen,
    setBusinessOperationMode,
    isBusinessOpen,
    businessStatusMessage,
    businessNextOpening,
    businessScheduleToday,
    currentUser,
  } = useApp();

  // Local editable form states
  const [nombreNegocio, setNombreNegocio] = useState(businessConfig?.nombreNegocio || 'Buti House');
  const [telefonoWhatsapp, setTelefonoWhatsapp] = useState(businessConfig?.telefonoWhatsapp || '573001234567');
  const [desktopPerm, setDesktopPerm] = useState(() => getDesktopNotificationStatus());
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [soundType, setSoundTypeState] = useState<SoundType>(() => getSoundType());
  const [soundVolume, setSoundVolumeState] = useState<number>(() => getSoundVolume());
  const [testPushSent, setTestPushSent] = useState(false);
  const [isWebPushSubscribed, setIsWebPushSubscribed] = useState(false);
  const [pushLoading, setPushLoading] = useState(false);
  const [pushStatusMessage, setPushStatusMessage] = useState<string | null>(null);
  const [activeAdminDevices, setActiveAdminDevices] = useState<number>(0);
  const [scheduleSavedNotice, setScheduleSavedNotice] = useState(false);

  useEffect(() => {
    async function checkStatus() {
      const sub = await getActivePushSubscription();
      setIsWebPushSubscribed(!!sub);
      try {
        const res = await fetch('/api/push/status');
        if (res.ok) {
          const data = await res.json();
          setActiveAdminDevices(data.activeAdminDevices || 0);
        }
      } catch {
        // Ignore
      }
    }
    checkStatus();
  }, []);
  const [direccionNegocio, setDireccionNegocio] = useState(
    businessConfig?.direccionNegocio || 'Calle 6 sur #15-34 Barrio san francisco'
  );
  const [costoDomicilioBase, setCostoDomicilioBase] = useState(businessConfig?.costoDomicilioBase ?? 5000);
  const [tiempoEsperaRecogida, setTiempoEsperaRecogida] = useState(
    businessConfig?.tiempoEsperaRecogida || '15 - 25 min'
  );
  const [tiempoEsperaDomicilio, setTiempoEsperaDomicilio] = useState(
    businessConfig?.tiempoEsperaDomicilio || '30 - 45 min'
  );
  const [zonasCobertura, setZonasCobertura] = useState(
    businessConfig?.zonasCobertura || 'Barrio San Francisco y toda el área de cobertura'
  );
  
  // Payment accounts
  const [nequiNumero, setNequiNumero] = useState(businessConfig?.cuentasTransferencia?.nequi?.numero || '3001234567');
  const [nequiTitular, setNequiTitular] = useState(businessConfig?.cuentasTransferencia?.nequi?.titular || 'Buti House');
  const [llaveNumero, setLlaveNumero] = useState(businessConfig?.cuentasTransferencia?.llave?.numero || '3001234567');
  const [llaveTitular, setLlaveTitular] = useState(businessConfig?.cuentasTransferencia?.llave?.titular || 'Buti House');

  // WhatsApp API Settings
  const [whatsappApiEnabled, setWhatsappApiEnabled] = useState<boolean>(
    businessConfig?.whatsappApi?.enabled ?? false
  );
  const [whatsappProvider, setWhatsappProvider] = useState<WhatsAppProvider>(
    businessConfig?.whatsappApi?.provider || 'meta_cloud'
  );
  const [metaPhoneNumberId, setMetaPhoneNumberId] = useState<string>(
    businessConfig?.whatsappApi?.metaPhoneNumberId || ''
  );
  const [metaAccessToken, setMetaAccessToken] = useState<string>(
    businessConfig?.whatsappApi?.metaAccessToken || ''
  );
  const [metaWabaId, setMetaWabaId] = useState<string>(
    businessConfig?.whatsappApi?.metaWabaId || ''
  );
  const [gatewayUrl, setGatewayUrl] = useState<string>(
    businessConfig?.whatsappApi?.gatewayUrl || ''
  );
  const [gatewayApiKey, setGatewayApiKey] = useState<string>(
    businessConfig?.whatsappApi?.gatewayApiKey || ''
  );
  const [gatewayInstanceId, setGatewayInstanceId] = useState<string>(
    businessConfig?.whatsappApi?.gatewayInstanceId || ''
  );
  const [notifyOnConfirmed, setNotifyOnConfirmed] = useState<boolean>(
    businessConfig?.whatsappApi?.notifyOnConfirmed ?? true
  );
  const [notifyOnInPreparation, setNotifyOnInPreparation] = useState<boolean>(
    businessConfig?.whatsappApi?.notifyOnInPreparation ?? true
  );
  const [notifyOnOnWay, setNotifyOnOnWay] = useState<boolean>(
    businessConfig?.whatsappApi?.notifyOnOnWay ?? true
  );
  const [notifyOnDelivered, setNotifyOnDelivered] = useState<boolean>(
    businessConfig?.whatsappApi?.notifyOnDelivered ?? true
  );
  const [notifyOnCancelled, setNotifyOnCancelled] = useState<boolean>(
    businessConfig?.whatsappApi?.notifyOnCancelled ?? false
  );

  // Testing WhatsApp API
  const [testPhone, setTestPhone] = useState<string>('');
  const [testingWhatsApp, setTestingWhatsApp] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Schedule
  const [horarios, setHorarios] = useState(businessConfig.horarioSemanal);
  const [savedNotice, setSavedNotice] = useState(false);

  // Sync state if businessConfig updates from external/cloud
  useEffect(() => {
    if (businessConfig) {
      setNombreNegocio(businessConfig.nombreNegocio || 'Buti House');
      setTelefonoWhatsapp(businessConfig.telefonoWhatsapp || '573001234567');
      setDireccionNegocio(businessConfig.direccionNegocio || 'Calle 6 sur #15-34 Barrio san francisco');
      setCostoDomicilioBase(businessConfig.costoDomicilioBase ?? 5000);
      setTiempoEsperaRecogida(businessConfig.tiempoEsperaRecogida || '15 - 25 min');
      setTiempoEsperaDomicilio(businessConfig.tiempoEsperaDomicilio || '30 - 45 min');
      setZonasCobertura(businessConfig.zonasCobertura || 'Barrio San Francisco y toda el área de cobertura');
      if (businessConfig.cuentasTransferencia?.nequi) {
        setNequiNumero(businessConfig.cuentasTransferencia.nequi.numero || '3001234567');
        setNequiTitular(businessConfig.cuentasTransferencia.nequi.titular || 'Buti House');
      }
      if (businessConfig.cuentasTransferencia?.llave) {
        setLlaveNumero(businessConfig.cuentasTransferencia.llave.numero || '3001234567');
        setLlaveTitular(businessConfig.cuentasTransferencia.llave.titular || 'Buti House');
      }
      if (businessConfig.horarioSemanal) {
        setHorarios(businessConfig.horarioSemanal);
      }
      if (businessConfig.whatsappApi) {
        setWhatsappApiEnabled(businessConfig.whatsappApi.enabled ?? false);
        setWhatsappProvider(businessConfig.whatsappApi.provider || 'meta_cloud');
        setMetaPhoneNumberId(businessConfig.whatsappApi.metaPhoneNumberId || '');
        setMetaAccessToken(businessConfig.whatsappApi.metaAccessToken || '');
        setMetaWabaId(businessConfig.whatsappApi.metaWabaId || '');
        setGatewayUrl(businessConfig.whatsappApi.gatewayUrl || '');
        setGatewayApiKey(businessConfig.whatsappApi.gatewayApiKey || '');
        setGatewayInstanceId(businessConfig.whatsappApi.gatewayInstanceId || '');
        setNotifyOnConfirmed(businessConfig.whatsappApi.notifyOnConfirmed ?? true);
        setNotifyOnInPreparation(businessConfig.whatsappApi.notifyOnInPreparation ?? true);
        setNotifyOnOnWay(businessConfig.whatsappApi.notifyOnOnWay ?? true);
        setNotifyOnDelivered(businessConfig.whatsappApi.notifyOnDelivered ?? true);
        setNotifyOnCancelled(businessConfig.whatsappApi.notifyOnCancelled ?? false);
      }
    }
  }, [businessConfig]);

  const handleUpdateSchedule = (
    diaSemana: number,
    field: 'horaApertura' | 'horaCierre' | 'activo',
    value: string | boolean
  ) => {
    setHorarios((prev) =>
      prev.map((h) => (h.diaSemana === diaSemana ? { ...h, [field]: value } : h))
    );
  };

  const handleSaveScheduleOnly = () => {
    updateBusinessConfig({
      horarioSemanal: horarios,
    });
    setScheduleSavedNotice(true);
    setTimeout(() => setScheduleSavedNotice(false), 3000);
  };

  const handleTestWhatsApp = async () => {
    if (!testPhone.trim()) {
      setTestResult({
        success: false,
        message: 'Por favor ingresa un número de teléfono para enviar la prueba.',
      });
      return;
    }

    setTestingWhatsApp(true);
    setTestResult(null);

    const tempConfig: WhatsAppApiConfig = {
      enabled: whatsappApiEnabled,
      provider: whatsappProvider,
      metaPhoneNumberId: metaPhoneNumberId.trim(),
      metaAccessToken: metaAccessToken.trim(),
      metaWabaId: metaWabaId.trim(),
      gatewayUrl: gatewayUrl.trim(),
      gatewayApiKey: gatewayApiKey.trim(),
      gatewayInstanceId: gatewayInstanceId.trim(),
      notifyOnConfirmed,
      notifyOnInPreparation,
      notifyOnOnWay,
      notifyOnDelivered,
      notifyOnCancelled,
    };

    const res = await testWhatsAppApiConnection(testPhone.trim(), tempConfig, nombreNegocio);
    setTestingWhatsApp(false);

    if (res.success) {
      setTestResult({
        success: true,
        message: '¡Mensaje de prueba enviado con éxito! Revisa tu WhatsApp.',
      });
    } else {
      setTestResult({
        success: false,
        message: res.error || 'No se pudo enviar el mensaje. Revisa los datos y credenciales ingresados.',
      });
    }
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    updateBusinessConfig({
      nombreNegocio: nombreNegocio.trim(),
      telefonoWhatsapp: telefonoWhatsapp.trim(),
      direccionNegocio: direccionNegocio.trim(),
      costoDomicilioBase: Number(costoDomicilioBase),
      tiempoEsperaRecogida: tiempoEsperaRecogida.trim(),
      tiempoEsperaDomicilio: tiempoEsperaDomicilio.trim(),
      zonasCobertura: zonasCobertura.trim(),
      horarioSemanal: horarios,
      cuentasTransferencia: {
        nequi: {
          numero: nequiNumero.trim(),
          titular: nequiTitular.trim(),
          activo: true,
        },
        llave: {
          numero: llaveNumero.trim(),
          titular: llaveTitular.trim(),
          activo: true,
        },
      },
      whatsappApi: {
        enabled: whatsappApiEnabled,
        provider: whatsappProvider,
        metaPhoneNumberId: metaPhoneNumberId.trim(),
        metaAccessToken: metaAccessToken.trim(),
        metaWabaId: metaWabaId.trim(),
        gatewayUrl: gatewayUrl.trim(),
        gatewayApiKey: gatewayApiKey.trim(),
        gatewayInstanceId: gatewayInstanceId.trim(),
        notifyOnConfirmed,
        notifyOnInPreparation,
        notifyOnOnWay,
        notifyOnDelivered,
        notifyOnCancelled,
      },
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-neutral-900">
            Configuración y Horarios del Negocio
          </h2>
          <p className="text-xs sm:text-sm text-neutral-500">
            Gestiona la ubicación, tiempos de espera, WhatsApp oficial, domicilios y disponibilidad
          </p>
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 bg-emerald-50 text-emerald-800 border border-emerald-200 px-3.5 py-1.5 rounded-xl text-xs font-bold animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Cambios sincronizados en toda la app</span>
          </div>
        )}
      </div>

      {/* Sección 0: Estado del Negocio y Modo de Operación */}
      {(() => {
        const nowInBogota = getNowInTimeZone(businessConfig?.zonaHoraria || 'America/Bogota');
        const activeMode: 'automatico' | 'forzar_abierto' | 'forzar_cerrado' =
          businessConfig?.modoOperacion ||
          (businessConfig?.abiertoManual ? 'automatico' : 'forzar_cerrado');

        return (
          <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    isBusinessOpen
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                      : 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                  }`}
                >
                  <Power className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-neutral-900 text-base">
                      Estado en Tiempo Real:
                    </h3>
                    <span
                      className={`text-xs font-black uppercase px-2.5 py-0.5 rounded-full ${
                        isBusinessOpen
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {isBusinessOpen ? '● Abierto Ahora' : '● Cerrado Ahora'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-1">
                    {businessStatusMessage ||
                      (isBusinessOpen
                        ? 'El restaurante está recibiendo pedidos con normalidad.'
                        : 'La recepción de nuevos pedidos está pausada.')}
                  </p>
                  <p className="text-[11px] text-neutral-400 mt-0.5">
                    Hora detectada: {nowInBogota.formattedTime} ({formatTime12h(nowInBogota.formattedTime)}) — Colombia (UTC-5)
                  </p>
                </div>
              </div>
            </div>

            {/* Selector de modo de atención */}
            <div>
              <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-2">
                Modo de Operación del Negocio:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setBusinessOperationMode('automatico')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    activeMode === 'automatico'
                      ? 'bg-orange-50/80 border-orange-500 ring-2 ring-orange-500/20 shadow-xs'
                      : 'bg-neutral-50 hover:bg-neutral-100/80 border-neutral-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-neutral-900 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-orange-600" />
                      Horario Automático
                    </span>
                    {activeMode === 'automatico' && (
                      <span className="w-2 h-2 rounded-full bg-orange-600" />
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 leading-tight">
                    Abre y cierra por reloj según los días y horas semanales configurados abajo.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setBusinessOperationMode('forzar_abierto')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    activeMode === 'forzar_abierto'
                      ? 'bg-emerald-50/80 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                      : 'bg-neutral-50 hover:bg-neutral-100/80 border-neutral-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-neutral-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Forzar Abierto
                    </span>
                    {activeMode === 'forzar_abierto' && (
                      <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 leading-tight">
                    Mantiene el catálogo abierto para pedidos de inmediato, ignorando el horario.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setBusinessOperationMode('forzar_cerrado')}
                  className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                    activeMode === 'forzar_cerrado'
                      ? 'bg-rose-50/80 border-rose-500 ring-2 ring-rose-500/20 shadow-xs'
                      : 'bg-neutral-50 hover:bg-neutral-100/80 border-neutral-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-neutral-900 flex items-center gap-1.5">
                      <Power className="w-3.5 h-3.5 text-rose-600" />
                      Forzar Cerrado (Pausa)
                    </span>
                    {activeMode === 'forzar_cerrado' && (
                      <span className="w-2 h-2 rounded-full bg-rose-600" />
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 leading-tight">
                    Pausa pedidos inmediatamente ante imprevistos, lluvia o exceso de pedidos.
                  </p>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <form onSubmit={handleSaveAll} className="space-y-6">
        
        {/* SECCIÓN 1: Ubicación, Domicilios y Tiempos de Espera */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 space-y-5 shadow-2xs">
          <div className="flex items-center gap-2.5 pb-2 border-b border-neutral-100">
            <MapPin className="w-5 h-5 text-orange-500" />
            <div>
              <h3 className="font-bold text-neutral-900 text-base">
                Ubicación, Domicilios y Tiempos de Espera
              </h3>
              <p className="text-xs text-neutral-500">
                Al guardar aquí, se actualiza automáticamente en el checkout, catálogo, pie de página y rastreador
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            {/* Dirección de punto de recogida */}
            <div className="sm:col-span-2">
              <label className="block font-bold text-neutral-800 mb-1 flex items-center gap-1.5">
                <Store className="w-4 h-4 text-orange-600" />
                <span>Dirección del Punto de Venta / Recogida en Local *</span>
              </label>
              <input
                type="text"
                required
                value={direccionNegocio}
                onChange={(e) => setDireccionNegocio(e.target.value)}
                placeholder="Calle 6 sur #15-34 Barrio san francisco"
                className="w-full p-3 rounded-xl border border-neutral-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-neutral-900 font-medium"
              />
              <span className="text-[11px] text-neutral-500 mt-1 block">
                Esta es la dirección exacta mostrada al cliente cuando elige &quot;Recoger en local&quot;.
              </span>
            </div>

            {/* Tiempo de espera para recoger */}
            <div>
              <label className="block font-bold text-neutral-800 mb-1 flex items-center gap-1.5">
                <Timer className="w-4 h-4 text-orange-500" />
                <span>Tiempo de Espera para Recoger en Local</span>
              </label>
              <input
                type="text"
                required
                value={tiempoEsperaRecogida}
                onChange={(e) => setTiempoEsperaRecogida(e.target.value)}
                placeholder="15 - 25 min"
                className="w-full p-2.5 rounded-xl border border-neutral-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-neutral-900"
              />
              <span className="text-[11px] text-neutral-400 mt-1 block">
                Ej: 15 - 25 min, 20 min tras confirmación
              </span>
            </div>

            {/* Tiempo de espera para domicilio */}
            <div>
              <label className="block font-bold text-neutral-800 mb-1 flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-orange-500" />
                <span>Tiempo de Espera para Domicilio</span>
              </label>
              <input
                type="text"
                required
                value={tiempoEsperaDomicilio}
                onChange={(e) => setTiempoEsperaDomicilio(e.target.value)}
                placeholder="30 - 45 min"
                className="w-full p-2.5 rounded-xl border border-neutral-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-neutral-900"
              />
              <span className="text-[11px] text-neutral-400 mt-1 block">
                Ej: 30 - 45 min, 40 - 55 min
              </span>
            </div>

            {/* Costo Base de Domicilio */}
            <div>
              <label className="block font-bold text-neutral-800 mb-1 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-orange-500" />
                <span>Costo Base de Domicilio ($COP)</span>
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={costoDomicilioBase || ''}
                onChange={(e) => setCostoDomicilioBase(e.target.value === '' ? 0 : Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-neutral-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-neutral-900 font-mono"
              />
              <span className="text-[11px] text-neutral-400 mt-1 block">
                Valor sumado automáticamente cuando el cliente escoge Domicilio.
              </span>
            </div>

            {/* Zonas de Cobertura */}
            <div>
              <label className="block font-bold text-neutral-800 mb-1 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-orange-500" />
                <span>Zonas de Cobertura de Domicilios</span>
              </label>
              <input
                type="text"
                value={zonasCobertura}
                onChange={(e) => setZonasCobertura(e.target.value)}
                placeholder="Barrio San Francisco y toda el área de cobertura"
                className="w-full p-2.5 rounded-xl border border-neutral-200 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-neutral-900"
              />
              <span className="text-[11px] text-neutral-400 mt-1 block">
                Visible en el catálogo y pie de página de la tienda.
              </span>
            </div>
          </div>

          {/* Tarjeta de previsualización en vivo */}
          <div className="p-3.5 bg-orange-50/60 border border-orange-200/80 rounded-2xl">
            <span className="text-[11px] font-bold text-orange-900 uppercase tracking-wider block mb-1.5 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-orange-600" />
              <span>Vista previa en vivo para el cliente:</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-orange-200/60 shadow-2xs">
                <span className="font-bold text-neutral-900 block">🛍️ Recogida en Local:</span>
                <span className="text-neutral-600 block text-[11px] truncate">
                  📍 {direccionNegocio || 'Calle 6 sur #15-34 Barrio san francisco'}
                </span>
                <span className="text-orange-700 font-bold block text-[11px]">
                  ⏱️ {tiempoEsperaRecogida || '15 - 25 min'}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-orange-200/60 shadow-2xs">
                <span className="font-bold text-neutral-900 block">🛵 Domicilio:</span>
                <span className="text-neutral-600 block text-[11px] truncate">
                  Tarifa: {formatCurrency(Number(costoDomicilioBase) || 0)}
                </span>
                <span className="text-orange-700 font-bold block text-[11px]">
                  ⏱️ {tiempoEsperaDomicilio || '30 - 45 min'} ({zonasCobertura || 'Cobertura estándar'})
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* SECCIÓN 2: Datos del Negocio y WhatsApp Oficial */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 space-y-4 shadow-2xs">
          <div className="flex items-center gap-2.5 pb-2 border-b border-neutral-100">
            <Phone className="w-5 h-5 text-orange-500" />
            <div>
              <h3 className="font-bold text-neutral-900 text-base">
                Datos del Negocio y WhatsApp Oficial
              </h3>
              <p className="text-xs text-neutral-500">
                Los clientes enviarán los pedidos directamente a este número
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div>
              <label className="block font-semibold text-neutral-700 mb-1">
                Nombre del Negocio
              </label>
              <input
                type="text"
                required
                value={nombreNegocio}
                onChange={(e) => setNombreNegocio(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-neutral-200"
              />
            </div>

            <div>
              <label className="block font-semibold text-neutral-700 mb-1">
                Número Oficial de WhatsApp (con indicativo país) *
              </label>
              <input
                type="text"
                required
                value={telefonoWhatsapp}
                onChange={(e) => setTelefonoWhatsapp(e.target.value)}
                placeholder="+573001234567"
                className="w-full p-2.5 rounded-xl border border-neutral-200 font-mono"
              />
              <span className="text-[11px] text-neutral-400 mt-1 block">
                Ejemplo: +573001234567 (Colombia: +57)
              </span>
            </div>
          </div>
        </div>

        {/* SECCIÓN 3: Métodos de Pago Transferencia (Nequi y Llave/Daviplata editables) */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 space-y-4 shadow-2xs">
          <div className="flex items-center gap-2.5 pb-2 border-b border-neutral-100">
            <CreditCard className="w-5 h-5 text-purple-600" />
            <div>
              <h3 className="font-bold text-neutral-900 text-base">
                Cuentas para Pago por Transferencia
              </h3>
              <p className="text-xs text-neutral-500">
                Información mostrada a los clientes con botón de copia automática al portapapeles
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs sm:text-sm">
            {/* Nequi */}
            <div className="p-4 bg-purple-50/50 border border-purple-200 rounded-2xl space-y-3">
              <span className="font-black text-purple-950 text-sm block">
                Cuenta Nequi
              </span>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Número de Celular Nequi
                </label>
                <input
                  type="text"
                  required
                  value={nequiNumero}
                  onChange={(e) => setNequiNumero(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Nombre del Titular
                </label>
                <input
                  type="text"
                  required
                  value={nequiTitular}
                  onChange={(e) => setNequiTitular(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white"
                />
              </div>
            </div>

            {/* Llave */}
            <div className="p-4 bg-indigo-50/50 border border-indigo-200 rounded-2xl space-y-3">
              <span className="font-black text-indigo-950 text-sm block">
                Cuenta Llave / Daviplata / Bre-B
              </span>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Número o Clave Llave
                </label>
                <input
                  type="text"
                  required
                  value={llaveNumero}
                  onChange={(e) => setLlaveNumero(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Nombre del Titular
                </label>
                <input
                  type="text"
                  required
                  value={llaveTitular}
                  onChange={(e) => setLlaveTitular(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* SECCIÓN 4: Notificaciones Push de Escritorio y Timbre Acústico */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-amber-200/90 space-y-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shadow-xs">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-neutral-900 text-base">
                  Notificaciones Push de Pedidos & Timbre
                </h3>
                <p className="text-xs text-neutral-500">
                  Alertas acústicas y ventanas emergentes nativas al entrar pedidos a cocina
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setTestPushSent(true);
                  triggerTestDesktopNotification();
                  setTimeout(() => setTestPushSent(false), 3000);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer ${
                  testPushSent
                    ? 'bg-emerald-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>{testPushSent ? '¡Notificación Disparada!' : 'Probar Notificación Real'}</span>
              </button>
            </div>
          </div>

          {/* Web Push Background Notifications Card */}
          <div className="bg-linear-to-br from-indigo-50/80 to-blue-50/50 rounded-2xl p-5 border border-indigo-200/90 space-y-4 shadow-xs">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-bold text-sm sm:text-base text-neutral-900">
                      Web Push en Segundo Plano (Service Worker + VAPID)
                    </h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-700">
                      Funciona con App Cerrada
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 mt-1 max-w-2xl leading-relaxed">
                    Envía notificaciones nativas a través del servidor backend con cifrado VAPID. Despierta tu teléfono celular incluso cuando la aplicación está cerrada en segundo plano o con el teléfono en el bolsillo. <em>(Exclusivo para cuentas con rol de Administrador)</em>.
                  </p>
                </div>
              </div>

              {isWebPushSubscribed ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Celular Vinculado</span>
                </span>
              ) : (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-black bg-neutral-200 text-neutral-700">
                  No vinculado
                </span>
              )}
            </div>

            {pushStatusMessage && (
              <div className="p-3 rounded-xl bg-white text-xs font-medium text-indigo-950 border border-indigo-100 flex items-start gap-2 shadow-xs">
                <Radio className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5 animate-pulse" />
                <span>{pushStatusMessage}</span>
              </div>
            )}

            <div className="pt-3 border-t border-indigo-100/80 flex items-center justify-between gap-3 flex-wrap">
              <div className="text-xs text-neutral-600 font-medium">
                {activeAdminDevices > 0 ? (
                  <span>📡 <strong>{activeAdminDevices}</strong> dispositivo(s) de administradores activo(s) para recibir comandas</span>
                ) : (
                  <span>Sin dispositivos vinculados. Haz clic en "Vincular este Celular" para empezar.</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isWebPushSubscribed && (
                  <button
                    type="button"
                    onClick={async () => {
                      setTestPushSent(true);
                      const res = await sendTestWebPush();
                      setPushStatusMessage(res.message);
                      setTimeout(() => setTestPushSent(false), 3000);
                    }}
                    disabled={testPushSent}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{testPushSent ? 'Enviando...' : 'Probar Notificación en Celular'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    if (!currentUser) return;
                    setPushLoading(true);
                    setPushStatusMessage(null);

                    if (isWebPushSubscribed) {
                      const res = await unsubscribeAdminFromPush();
                      setIsWebPushSubscribed(false);
                      setPushStatusMessage(res.message);
                    } else {
                      const res = await subscribeAdminToPush(currentUser);
                      setIsWebPushSubscribed(res.success);
                      setPushStatusMessage(res.message);
                      if (res.success) setDesktopPerm('granted');
                    }

                    try {
                      const statusRes = await fetch('/api/push/status');
                      if (statusRes.ok) {
                        const data = await statusRes.json();
                        setActiveAdminDevices(data.activeAdminDevices || 0);
                      }
                    } catch {
                      // Ignore
                    }
                    setPushLoading(false);
                  }}
                  disabled={pushLoading}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1.5 ${
                    isWebPushSubscribed
                      ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {pushLoading ? (
                    <span>Procesando...</span>
                  ) : isWebPushSubscribed ? (
                    <span>Desvincular Notificaciones Push</span>
                  ) : (
                    <>
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Vincular este Celular para Alertas</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
            {/* Estado de Notificaciones Push */}
            <div className="p-4 bg-neutral-50 border border-neutral-200/80 rounded-2xl space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-neutral-900 text-sm">Notificaciones de Escritorio</span>
                  </div>
                  {desktopPerm === 'granted' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                      <Check className="w-3 h-3" />
                      <span>Activas</span>
                    </span>
                  ) : desktopPerm === 'denied' ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700 border border-rose-200">
                      Bloqueadas
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                      Sin solicitar
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Te avisa con un popup nativo de Windows/Android/Mac al recibir pedidos, incluso con el navegador minimizado.
                </p>
              </div>

              {desktopPerm !== 'granted' ? (
                <button
                  type="button"
                  onClick={async () => {
                    const perm = await requestDesktopNotificationPermission();
                    setDesktopPerm(perm);
                    if (perm === 'granted') triggerTestDesktopNotification();
                  }}
                  className="w-full py-2 bg-neutral-900 hover:bg-black text-white text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <BellRing className="w-3.5 h-3.5 text-amber-400" />
                  <span>Permitir Notificaciones en Navegador</span>
                </button>
              ) : (
                <div className="text-[11px] text-emerald-700 bg-emerald-50/70 p-2 rounded-xl border border-emerald-200/60 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>Tu navegador está listo para recibir alertas en vivo.</span>
                </div>
              )}
            </div>

            {/* Timbre Sonoro de Cocina */}
            <div className="p-4 bg-neutral-50 border border-neutral-200/80 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Volume2 className="w-4 h-4 text-orange-600" />
                  <span className="font-bold text-neutral-900 text-sm">Timbre Acústico</span>
                </div>
                <label className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out">
                  <input
                    type="checkbox"
                    checked={soundOn}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setSoundOn(next);
                      setSoundEnabled(next);
                      if (next) playNewOrderChime(soundType);
                    }}
                    className="sr-only"
                  />
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      soundOn ? 'translate-x-5 bg-white' : 'translate-x-0'
                    }`}
                  />
                  <span
                    className={`absolute inset-0 rounded-full transition-colors ${
                      soundOn ? 'bg-orange-600' : 'bg-neutral-300'
                    }`}
                  />
                </label>
              </div>

              {soundOn && (
                <div className="space-y-2.5 pt-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-600 font-semibold">Tono de campana:</span>
                    <select
                      value={soundType}
                      onChange={(e) => {
                        const next = e.target.value as SoundType;
                        setSoundTypeState(next);
                        setSoundType(next);
                        playNewOrderChime(next);
                      }}
                      className="bg-white border border-neutral-200 rounded-lg px-2 py-1 text-xs font-bold text-neutral-800"
                    >
                      <option value="clasico">🔔 Clásico (Restaurante)</option>
                      <option value="moderno">⚡ Moderno (Digital)</option>
                      <option value="suave">✨ Suave (Armónico)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-neutral-600 font-semibold">Volumen: {Math.round(soundVolume * 100)}%</span>
                    <button
                      type="button"
                      onClick={() => playNewOrderChime(soundType)}
                      className="text-orange-600 hover:text-orange-700 font-bold text-[11px] underline"
                    >
                      Probar sonido
                    </button>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={soundVolume}
                    onChange={(e) => {
                      const next = parseFloat(e.target.value);
                      setSoundVolumeState(next);
                      setSoundVolume(next);
                    }}
                    className="w-full accent-orange-600 cursor-pointer"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SECCIÓN 5: Configuración de WhatsApp API & Mensajería Automática */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-emerald-200/80 space-y-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-neutral-900 text-base flex items-center gap-2">
                  <span>Integración de WhatsApp API</span>
                  {whatsappApiEnabled ? (
                    <span className="text-[11px] bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-2 py-0.5 rounded-full">
                      API Activa
                    </span>
                  ) : (
                    <span className="text-[11px] bg-neutral-100 text-neutral-600 font-bold px-2 py-0.5 rounded-full">
                      Modo Asistido (Manual)
                    </span>
                  )}
                </h3>
                <p className="text-xs text-neutral-500">
                  Envía notificaciones de estado 100% automáticas a los clientes por WhatsApp Cloud API de Meta o Gateway
                </p>
              </div>
            </div>

            {/* Switch Master API */}
            <label className="flex items-center gap-2.5 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 px-3.5 py-2 rounded-2xl cursor-pointer select-none">
              <input
                type="checkbox"
                checked={whatsappApiEnabled}
                onChange={(e) => setWhatsappApiEnabled(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500"
              />
              <span className="text-xs font-bold text-neutral-800">
                {whatsappApiEnabled ? 'WhatsApp API Habilitada' : 'Habilitar WhatsApp API'}
              </span>
            </label>
          </div>

          {whatsappApiEnabled ? (
            <div className="space-y-5 animate-in fade-in">
              {/* Selector de Proveedor */}
              <div>
                <label className="block text-xs font-bold text-neutral-700 mb-2">
                  Selecciona el Proveedor de API:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setWhatsappProvider('meta_cloud')}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      whatsappProvider === 'meta_cloud'
                        ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                        : 'border-neutral-200 hover:border-neutral-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-neutral-900 text-sm">
                        Meta WhatsApp Cloud API (Oficial)
                      </span>
                      {whatsappProvider === 'meta_cloud' && (
                        <Check className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Conexión directa con la API oficial de Meta for Developers (Graph API).
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWhatsappProvider('gateway_api')}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      whatsappProvider === 'gateway_api'
                        ? 'border-emerald-500 bg-emerald-50/50 ring-2 ring-emerald-500/20'
                        : 'border-neutral-200 hover:border-neutral-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-neutral-900 text-sm">
                        Gateway / Webhook (Evolution, UltraMsg, Z-API)
                      </span>
                      {whatsappProvider === 'gateway_api' && (
                        <Check className="w-4 h-4 text-emerald-600" />
                      )}
                    </div>
                    <p className="text-[11px] text-neutral-500">
                      Conecta cualquier bot o servidor WhatsApp propio mediante endpoint POST y API Key.
                    </p>
                  </button>
                </div>
              </div>

              {/* Formulario Credenciales Meta Cloud API */}
              {whatsappProvider === 'meta_cloud' && (
                <div className="p-4 bg-emerald-50/40 border border-emerald-200/80 rounded-2xl space-y-3">
                  <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                    <Key className="w-3.5 h-3.5 text-emerald-700" />
                    Credenciales de Meta for Developers (WhatsApp Cloud API)
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">
                        Phone Number ID (Identificador de Teléfono)
                      </label>
                      <input
                        type="text"
                        value={metaPhoneNumberId}
                        onChange={(e) => setMetaPhoneNumberId(e.target.value)}
                        placeholder="Ej: 104523891726354"
                        className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">
                        WABA ID (WhatsApp Business Account ID - Opcional)
                      </label>
                      <input
                        type="text"
                        value={metaWabaId}
                        onChange={(e) => setMetaWabaId(e.target.value)}
                        placeholder="Ej: 109827364512398"
                        className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white font-mono"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-neutral-700 mb-1">
                        Access Token (Token de Acceso Permanente o Temporal de Meta)
                      </label>
                      <input
                        type="password"
                        value={metaAccessToken}
                        onChange={(e) => setMetaAccessToken(e.target.value)}
                        placeholder="EAABw..."
                        className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white font-mono text-xs"
                      />
                      <p className="text-[10px] text-neutral-500 mt-1">
                        Obtén tu token en Meta for Developers &gt; Tu App &gt; WhatsApp &gt; Configuración de la API.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Formulario Credenciales Gateway / Webhook */}
              {whatsappProvider === 'gateway_api' && (
                <div className="p-4 bg-emerald-50/40 border border-emerald-200/80 rounded-2xl space-y-3">
                  <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-emerald-700" />
                    Configuración de Endpoint Gateway / Servidor WhatsApp
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block font-semibold text-neutral-700 mb-1">
                        Gateway URL (Endpoint POST para enviar mensajes)
                      </label>
                      <input
                        type="text"
                        value={gatewayUrl}
                        onChange={(e) => setGatewayUrl(e.target.value)}
                        placeholder="https://tu-evolution-api.com/message/sendText/instancia1"
                        className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">
                        API Key / Token de Autorización (Opcional)
                      </label>
                      <input
                        type="password"
                        value={gatewayApiKey}
                        onChange={(e) => setGatewayApiKey(e.target.value)}
                        placeholder="Bearer token o apikey secreta"
                        className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-neutral-700 mb-1">
                        Instance ID / Nombre de Instancia (Opcional)
                      </label>
                      <input
                        type="text"
                        value={gatewayInstanceId}
                        onChange={(e) => setGatewayInstanceId(e.target.value)}
                        placeholder="Ej: instance-1"
                        className="w-full p-2.5 rounded-xl border border-neutral-200 bg-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Eventos Disparadores Automáticos */}
              <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-2xl space-y-2.5">
                <span className="font-bold text-neutral-900 text-xs block">
                  🔔 ¿En cuáles cambios de estado deseas enviar el mensaje automático?
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyOnConfirmed}
                      onChange={(e) => setNotifyOnConfirmed(e.target.checked)}
                      className="text-emerald-600 rounded"
                    />
                    <span className="font-medium text-neutral-800">
                      Al Confirmar pedido (Confirmado)
                    </span>
                  </label>

                  <label className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyOnInPreparation}
                      onChange={(e) => setNotifyOnInPreparation(e.target.checked)}
                      className="text-emerald-600 rounded"
                    />
                    <span className="font-medium text-neutral-800">
                      Al enviar a Cocina (En preparación)
                    </span>
                  </label>

                  <label className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyOnOnWay}
                      onChange={(e) => setNotifyOnOnWay(e.target.checked)}
                      className="text-emerald-600 rounded"
                    />
                    <span className="font-medium text-neutral-800">
                      Al Despachar / En camino (Domicilio)
                    </span>
                  </label>

                  <label className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-neutral-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyOnDelivered}
                      onChange={(e) => setNotifyOnDelivered(e.target.checked)}
                      className="text-emerald-600 rounded"
                    />
                    <span className="font-medium text-neutral-800">
                      Al marcar como Entregado
                    </span>
                  </label>

                  <label className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-neutral-200 cursor-pointer sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={notifyOnCancelled}
                      onChange={(e) => setNotifyOnCancelled(e.target.checked)}
                      className="text-rose-600 rounded"
                    />
                    <span className="font-medium text-neutral-800">
                      Al Cancelar pedido (Notificación de cancelación)
                    </span>
                  </label>
                </div>
              </div>

              {/* Herramienta de Prueba en Vivo */}
              <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-2xl space-y-3">
                <span className="font-bold text-emerald-950 text-xs flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                  Probar Conexión y Enviar Mensaje de Verificación
                </span>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="tel"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="Número de destino (ej: 3001234567)"
                    className="flex-1 p-2.5 rounded-xl border border-neutral-200 bg-white text-xs font-mono"
                  />
                  <button
                    type="button"
                    disabled={testingWhatsApp}
                    onClick={handleTestWhatsApp}
                    className="flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-colors cursor-pointer shrink-0 shadow-xs"
                  >
                    {testingWhatsApp ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Enviando prueba...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span>Enviar Mensaje de Prueba</span>
                      </>
                    )}
                  </button>
                </div>

                {testResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-medium ${
                      testResult.success
                        ? 'bg-emerald-100/70 border-emerald-300 text-emerald-900'
                        : 'bg-rose-100/70 border-rose-300 text-rose-900'
                    }`}
                  >
                    {testResult.message}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-neutral-50 rounded-2xl border border-neutral-150 text-xs text-neutral-600 space-y-1">
              <p className="font-semibold text-neutral-800">
                ℹ️ La plataforma está funcionando en modo asistido gratuito (1-Clic).
              </p>
              <p>
                Al cambiar el estado de un pedido desde la bandeja de pedidos, se abrirá la conversación de WhatsApp con el mensaje ya redactado para que lo envíes con un solo clic. Si deseas que los mensajes se envíen de forma 100% invisible en segundo plano, marca la casilla superior &quot;Habilitar WhatsApp API&quot; e ingresa tus credenciales.
              </p>
            </div>
          )}
        </div>

        {/* SECCIÓN 5: Configuración de Horarios de Apertura y Cierre */}
        {(() => {
          const nowInBogota = getNowInTimeZone(businessConfig?.zonaHoraria || 'America/Bogota');
          const currentDayOfWeek = nowInBogota.dayOfWeek;

          return (
            <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 space-y-4 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-5 h-5 text-amber-600" />
                  <div>
                    <h3 className="font-bold text-neutral-900 text-base">
                      Horario Semanal de Atención
                    </h3>
                    <p className="text-xs text-neutral-500">
                      Activa los días de servicio y define la hora exacta de apertura y cierre
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {scheduleSavedNotice && (
                    <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      Horarios guardados
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveScheduleOnly}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-bold text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Guardar Horarios</span>
                  </button>
                </div>
              </div>

              {/* Banner informativo de hoy */}
              <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 text-amber-900">
                  <Info className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Día actual: <strong>{['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'][currentDayOfWeek]}</strong> — Hora Colombia: {nowInBogota.formattedTime} ({formatTime12h(nowInBogota.formattedTime)})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-amber-800">Estado hoy:</span>
                  <span
                    className={`font-black uppercase px-2 py-0.5 rounded-full text-[10px] ${
                      isBusinessOpen
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {isBusinessOpen ? 'Abierto' : 'Cerrado'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs sm:text-sm">
                {horarios.map((dia) => {
                  const isToday = dia.diaSemana === currentDayOfWeek;
                  return (
                    <div
                      key={dia.diaSemana}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between p-3.5 rounded-2xl border transition-all gap-2.5 ${
                        isToday
                          ? 'bg-amber-50/40 border-amber-300 ring-1 ring-amber-400/30'
                          : 'border-neutral-100 hover:border-neutral-200 bg-neutral-50/30'
                      }`}
                    >
                      <div className="w-44 flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          id={`active-${dia.diaSemana}`}
                          checked={dia.activo}
                          onChange={(e) => handleUpdateSchedule(dia.diaSemana, 'activo', e.target.checked)}
                          className="w-4 h-4 rounded text-orange-600 focus:ring-orange-500 cursor-pointer"
                        />
                        <label
                          htmlFor={`active-${dia.diaSemana}`}
                          className="font-bold text-neutral-800 cursor-pointer flex items-center gap-1.5"
                        >
                          <span>{dia.nombreDia}</span>
                          {isToday && (
                            <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-500 text-white leading-none">
                              Hoy
                            </span>
                          )}
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {dia.activo ? (
                          <>
                            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-neutral-200 shadow-2xs">
                              <span className="text-neutral-500 text-[11px] font-medium">Apertura:</span>
                              <input
                                type="time"
                                value={dia.horaApertura}
                                onChange={(e) => handleUpdateSchedule(dia.diaSemana, 'horaApertura', e.target.value)}
                                className="font-mono text-xs font-semibold text-neutral-900 focus:outline-none"
                              />
                              <span className="text-[11px] font-bold text-neutral-400">
                                ({formatTime12h(dia.horaApertura)})
                              </span>
                            </div>

                            <span className="text-neutral-300 hidden sm:inline">—</span>

                            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-neutral-200 shadow-2xs">
                              <span className="text-neutral-500 text-[11px] font-medium">Cierre:</span>
                              <input
                                type="time"
                                value={dia.horaCierre}
                                onChange={(e) => handleUpdateSchedule(dia.diaSemana, 'horaCierre', e.target.value)}
                                className="font-mono text-xs font-semibold text-neutral-900 focus:outline-none"
                              />
                              <span className="text-[11px] font-bold text-neutral-400">
                                ({formatTime12h(dia.horaCierre)})
                              </span>
                            </div>
                          </>
                        ) : (
                          <span className="text-neutral-400 italic text-xs py-1 px-3 rounded-xl bg-neutral-100">
                            Día de descanso (Cerrado)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Submit button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 active:bg-orange-800 text-white font-bold px-6 py-3.5 rounded-2xl shadow-lg shadow-orange-600/25 transition-all active:scale-95 text-sm cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Guardar Todos los Cambios</span>
          </button>
        </div>

      </form>

    </div>
  );
};
