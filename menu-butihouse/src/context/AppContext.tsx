import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import {
  Producto,
  Categoria,
  Adicional,
  CartItem,
  ConfiguracionNegocio,
  Pedido,
  InsumoInventario,
  MovimientoInventario,
  Usuario,
  RegistroAuditoria,
  EstadoPedido,
  DetallePedidoItem,
  Promocion,
  AlertaCostoSugerencia,
} from '../types';
import {
  INITIAL_PRODUCTS,
  INITIAL_CATEGORIES,
  INITIAL_ADDITIONALS,
  INITIAL_BUSINESS_CONFIG,
  INITIAL_ORDERS,
  INITIAL_INVENTORY,
  INITIAL_MOVEMENTS,
  INITIAL_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_PROMOTIONS,
  INITIAL_COST_ALERTS,
} from '../data/initialData';
import { generateOrderCode, checkBusinessOpenStatus } from '../utils/formatters';
import { playNewOrderChime, triggerDesktopNotification } from '../utils/notificationSound';
import { broadcastOrderWebPush } from '../utils/webPush';
import { sendWhatsAppNotificationViaApi } from '../services/whatsappApiService';
import {
  seedInitialFirestoreData,
  subscribeToBusinessConfig,
  subscribeToProducts,
  subscribeToCategories,
  subscribeToAdditionals,
  subscribeToOrders,
  subscribeToInventory,
  subscribeToMovements,
  subscribeToUsers,
  subscribeToAuditLogs,
  subscribeToPromotions,
  subscribeToCostAlerts,
  saveOrderToFirestore,
  updateOrderStatusInFirestore,
  deleteOrderFromFirestore,
  clearAllOrdersFromFirestore,
  saveProductToFirestore,
  deleteProductFromFirestore,
  saveCategoryToFirestore,
  deleteCategoryFromFirestore,
  saveBusinessConfigToFirestore,
  saveInventoryItemToFirestore,
  deleteInventoryItemFromFirestore,
  saveMovementToFirestore,
  saveUserToFirestore,
  deleteUserFromFirestore,
  saveAuditLogToFirestore,
  savePromotionToFirestore,
  deletePromotionFromFirestore,
  saveCostAlertToFirestore,
  deleteCostAlertFromFirestore,
  saveAdditionalToFirestore,
  deleteAdditionalFromFirestore,
  saveMultipleAdditionalsToFirestore,
  saveMultipleProductsToFirestore,
  batchImportExcelDataToFirestore,
  syncAllToFirestore,
  getOrderByCode,
} from '../services/firestoreService';

interface AppContextType {
  // Catálogo y Negocio
  products: Producto[];
  categories: Categoria[];
  additionals: Adicional[];
  saveAdditional: (additional: Adicional) => Promise<void>;
  deleteAdditional: (additionalId: string) => Promise<void>;
  syncAdditionalPricesWithProducts: () => Promise<number>;
  businessConfig: ConfiguracionNegocio;
  isBusinessOpen: boolean;
  businessStatusMessage?: string;
  businessNextOpening?: string;
  businessScheduleToday?: string;
  updateBusinessConfig: (newConfig: Partial<ConfiguracionNegocio>) => void;
  toggleManualBusinessOpen: () => void;
  setBusinessOperationMode: (mode: 'automatico' | 'forzar_abierto' | 'forzar_cerrado') => void;

  // Consulta individual de pedido online
  fetchOrderByCode: (code: string) => Promise<Pedido | null>;

  // Promociones & Ofertas
  promotions: Promocion[];
  savePromotion: (promotion: Promocion) => void;
  deletePromotion: (promotionId: string) => void;
  togglePromotionStatus: (promotionId: string) => void;

  // Alertas de Costos y Sugerencias de Precios por Insumos
  costAlerts: AlertaCostoSugerencia[];
  acceptCostAlert: (alertId: string, customPrice?: number) => void;
  dismissCostAlert: (alertId: string) => void;
  checkCostImpactAndSuggestPrices: (updatedInsumo: InsumoInventario, previousCost: number) => void;

  // Carrito de compras
  cart: CartItem[];
  addToCart: (
    producto: Producto,
    cantidad: number,
    adicionales: (Adicional & { cantidad?: number })[],
    observaciones?: string
  ) => void;
  removeFromCart: (cartItemId: string) => void;
  updateCartQuantity: (cartItemId: string, newQuantity: number) => void;
  clearCart: () => void;
  cartSubtotal: number;
  cartTotal: number;

  // Pedidos
  orders: Pedido[];
  createOrder: (orderPayload: {
    cliente: Pedido['cliente'];
    tipoEntrega: Pedido['tipoEntrega'];
    metodoPago: Pedido['metodoPago'];
    canalTransferencia?: Pedido['canalTransferencia'];
    notasCliente?: string;
    pagaCon?: number;
    cambio?: number;
  }) => Pedido;
  createManualOrder: (orderPayload: {
    cliente: Pedido['cliente'];
    items: DetallePedidoItem[];
    tipoEntrega: Pedido['tipoEntrega'];
    metodoPago: Pedido['metodoPago'];
    canalTransferencia?: Pedido['canalTransferencia'];
    costoEnvio?: number;
    estado?: EstadoPedido;
    notasCliente?: string;
  }) => Pedido;
  updateOrderStatus: (orderId: string, newStatus: EstadoPedido) => void;
  updateOrder: (updatedOrder: Pedido) => void;
  deleteOrder: (orderId: string) => void;
  clearAllOrders: () => Promise<void>;

  // Gestión de Productos & Categorías
  saveProduct: (product: Producto) => Promise<void> | void;
  deleteProduct: (productId: string) => Promise<void> | void;
  toggleProductStatus: (productId: string) => Promise<void> | void;
  saveCategory: (category: Categoria) => Promise<void> | void;
  deleteCategory: (categoryId: string) => Promise<void> | void;

  // Inventario
  inventory: InsumoInventario[];
  inventoryMovements: MovimientoInventario[];
  addInventoryItem: (item: Omit<InsumoInventario, 'id' | 'fechaActualizacion'>) => void;
  updateInventoryItem: (item: InsumoInventario) => void;
  deleteInventoryItem: (itemId: string) => void;
  registerInventoryMovement: (
    insumoId: string,
    tipo: MovimientoInventario['tipo'],
    cantidad: number,
    motivo: string
  ) => void;

  // Autenticación & Usuarios
  currentUser: Usuario | null;
  users: Usuario[];
  login: (email: string, password: string) => { success: boolean; message?: string };
  logout: () => void;
  saveUser: (user: Usuario) => void;
  deleteUser: (userId: string) => void;
  toggleUserStatus: (userId: string) => void;

  // Auditoría
  auditLogs: RegistroAuditoria[];
  addAuditLog: (accion: string, entidad: string, detalle: string) => void;

  // Navegación / Modo
  currentView: 'client' | 'admin';
  setCurrentView: (view: 'client' | 'admin') => void;

  // Tema Claro / Oscuro
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;

  // Alerta de nuevo pedido
  newOrderAlert: Pedido | null;
  dismissNewOrderAlert: () => void;
  resetAllData: () => void;

  // Importación desde Excel
  importFromExcel: (data: {
    products: Producto[];
    inventory: InsumoInventario[];
    categories?: Categoria[];
    replaceExisting?: boolean;
  }) => Promise<void>;

  // Sincronización completa con Firestore
  syncDatabaseToCloud: () => Promise<void>;

  // Estado de conexión a base de datos
  isCloudConnected: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_PREFIX = 'comidas_app_';

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(STORAGE_PREFIX + key);
    return item ? JSON.parse(item) : fallback;
  } catch (error) {
    console.error(`Error loading ${key} from storage:`, error);
    return fallback;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error saving ${key} to storage:`, error);
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation
  const [currentView, setCurrentView] = useState<'client' | 'admin'>('client');
  const [isCloudConnected, setIsCloudConnected] = useState(true);

  // Theme (Dark / Light)
  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('comidas_app_theme');
      if (saved === 'dark' || saved === 'light') {
        return saved;
      }
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // Ignore
    }
    return 'light';
  });

  useEffect(() => {
    try {
      localStorage.setItem('comidas_app_theme', theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.setAttribute('data-theme', 'dark');
        document.documentElement.style.colorScheme = 'dark';
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.setAttribute('data-theme', 'light');
        document.documentElement.style.colorScheme = 'light';
      }
    } catch (e) {
      console.error('Error synchronizing theme:', e);
    }
  }, [theme]);

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setTheme = (newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
  };

  // Business config (Firestore is the source of truth)
  const [businessConfig, setBusinessConfig] = useState<ConfiguracionNegocio>(INITIAL_BUSINESS_CONFIG);

  // Products and Categories
  const [products, setProducts] = useState<Producto[]>(INITIAL_PRODUCTS);

  // Promotions & Special Deals
  const [promotions, setPromotions] = useState<Promocion[]>(INITIAL_PROMOTIONS);

  // Cost Impact Alerts & Smart Price Suggestions
  const [costAlerts, setCostAlerts] = useState<AlertaCostoSugerencia[]>(INITIAL_COST_ALERTS);

  // Dynamically enrich products with active promotions for consistent access across the app
  const productsWithPromotions = React.useMemo(() => {
    return (products || []).map((prod) => {
      const activePromo = (promotions || []).find(
        (pr) => pr.productoId === prod.id && pr.activo
      );
      if (activePromo) {
        return {
          ...prod,
          enPromocion: true,
          precioPromocional: activePromo.precioPromocional,
          promocionBadge: activePromo.badgeTexto,
          promocionTitulo: activePromo.titulo,
        };
      }
      return {
        ...prod,
        enPromocion: false,
        precioPromocional: undefined,
        promocionBadge: undefined,
        promocionTitulo: undefined,
      };
    });
  }, [products, promotions]);

  const [categories, setCategories] = useState<Categoria[]>(INITIAL_CATEGORIES);
  const [additionals, setAdditionals] = useState<Adicional[]>(INITIAL_ADDITIONALS);

  // Cart (Cart remains client-side per user session)
  const [cart, setCart] = useState<CartItem[]>(() =>
    loadFromStorage('cart', [])
  );

  // Orders (Strictly from Firestore, never stored in localStorage to prevent reviving stale test orders)
  const [orders, setOrders] = useState<Pedido[]>([]);
  const [newOrderAlert, setNewOrderAlert] = useState<Pedido | null>(null);
  const initialOrdersLoadedRef = useRef(false);
  const knownOrderIdsRef = useRef<Set<string>>(new Set());

  // Inventory
  const [inventory, setInventory] = useState<InsumoInventario[]>(INITIAL_INVENTORY);
  const [inventoryMovements, setInventoryMovements] = useState<MovimientoInventario[]>(INITIAL_MOVEMENTS);

  // Users & Auth
  const [users, setUsers] = useState<Usuario[]>(INITIAL_USERS);
  const [currentUser, setCurrentUser] = useState<Usuario | null>(() =>
    loadFromStorage('currentUser', null)
  );
  const currentUserRef = useRef<Usuario | null>(currentUser);
  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<RegistroAuditoria[]>(INITIAL_AUDIT_LOGS);

  // ----------------------------------------------------
  // Only persist user session states (Cart, Current User)
  // Database collections (products, orders, config) MUST NEVER
  // be saved to localStorage to prevent old mobile caches from
  // reviving deleted orders or old product names.
  // ----------------------------------------------------
  useEffect(() => saveToStorage('cart', cart), [cart]);
  useEffect(() => saveToStorage('currentUser', currentUser), [currentUser]);

  // Helper de seguridad: Asegura que solo usuarios autenticados en el Panel Admin puedan modificar datos
  const requireAdminAuth = (accion: string): boolean => {
    if (!currentUserRef.current) {
      console.warn(`[Seguridad] Operación bloqueada (${accion}): Se requiere iniciar sesión como Administrador en el panel.`);
      return false;
    }
    return true;
  };

  // ----------------------------------------------------
  // 1. Suscripciones Públicas de Catálogo (Lectura ligera del menú)
  // Se ejecutan al iniciar la app para mostrar productos, categorías y estado del negocio.
  // CRÍTICO: Los clientes JAMÁS ejecutan seeding ni sobrescriben datos en Firestore.
  // ----------------------------------------------------
  useEffect(() => {
    const unsubSettings = subscribeToBusinessConfig((cfg) => {
      if (cfg) {
        setBusinessConfig({
          ...INITIAL_BUSINESS_CONFIG,
          ...cfg,
          cuentasTransferencia: {
            ...INITIAL_BUSINESS_CONFIG.cuentasTransferencia,
            ...(cfg.cuentasTransferencia || {}),
          },
        });
      }
      setIsCloudConnected(true);
    });

    const unsubProducts = subscribeToProducts((prods) => {
      if (prods && prods.length > 0) {
        const normalized = prods.map((p, idx) => {
          const match = INITIAL_PRODUCTS.find((initP) => initP.id === p.id);
          return {
            ...p,
            nombre: p.nombre?.trim() || match?.nombre || `Plato ${idx + 1}`,
            precioVenta: typeof p.precioVenta === 'number' ? p.precioVenta : (match?.precioVenta || 0),
            descripcion: p.descripcion || match?.descripcion || '',
            imagenUrl: (!p.imagenUrl || p.imagenUrl.includes('unsplash.com')) ? (match?.imagenUrl || '/images/logobutihouse.jpeg') : p.imagenUrl,
            orden: p.orden ?? (idx + 1),
            destacado: p.destacado ?? false,
          };
        });
        setProducts(normalized);
      } else {
        setProducts(INITIAL_PRODUCTS);
      }
      setIsCloudConnected(true);
    });

    const unsubCategories = subscribeToCategories((cats) => {
      setCategories(cats);
    });

    const unsubAdditionals = subscribeToAdditionals((adds) => {
      setAdditionals(adds);
    });

    const unsubPromotions = subscribeToPromotions((promos) => {
      setPromotions(promos);
    });

    return () => {
      unsubSettings();
      unsubProducts();
      unsubCategories();
      unsubAdditionals();
      unsubPromotions();
    };
  }, []);

  // ----------------------------------------------------
  // 2. Suscripciones Administrativas (Pedidos, Inventario, Usuarios, Auditoría)
  // SOLO se activan cuando un Administrador / Operador inicia sesión en el panel.
  // Protege la base de datos de saturación por cientos de celulares de clientes
  // y evita fugas de información interna.
  // ----------------------------------------------------
  useEffect(() => {
    if (!currentUser) {
      return;
    }

    const unsubOrders = subscribeToOrders((ords) => {
      if (!initialOrdersLoadedRef.current) {
        knownOrderIdsRef.current = new Set(ords.map((o) => o.id));
        initialOrdersLoadedRef.current = true;
      } else {
        const incomingOrders = ords.filter((o) => !knownOrderIdsRef.current.has(o.id));
        if (incomingOrders.length > 0) {
          incomingOrders.forEach((o) => knownOrderIdsRef.current.add(o.id));
          const newest = incomingOrders[0];
          
          if (currentUserRef.current && newest && newest.estado === 'Pendiente') {
            setNewOrderAlert(newest);
            playNewOrderChime();
            triggerDesktopNotification(
              newest.codigoPedido,
              newest.cliente?.nombreCompleto || 'Cliente',
              newest.total,
              newest.tipoEntrega
            );
          }
        }
      }

      setOrders(ords || []);
    });

    const unsubInventory = subscribeToInventory((inv) => {
      setInventory(inv);
    });

    const unsubMovements = subscribeToMovements((movs) => {
      setInventoryMovements(movs);
    });

    const unsubUsers = subscribeToUsers((usrs) => {
      setUsers(usrs);
    });

    const unsubAudit = subscribeToAuditLogs((logs) => {
      setAuditLogs(logs);
    });

    const unsubCostAlerts = subscribeToCostAlerts((alerts) => {
      setCostAlerts(alerts);
    });

    return () => {
      unsubOrders();
      unsubInventory();
      unsubMovements();
      unsubUsers();
      unsubAudit();
      unsubCostAlerts();
    };
  }, [currentUser]);

  // Tick every 30 seconds to react immediately to scheduled business open/close transitions
  const [currentMinuteTick, setCurrentMinuteTick] = useState<number>(Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentMinuteTick(Date.now());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Business open calculation based on configured weekly hours and operating mode
  const businessStatus = useMemo(() => {
    return checkBusinessOpenStatus(businessConfig);
  }, [businessConfig, currentMinuteTick]);

  const isBusinessOpen = businessStatus.isOpen;
  const businessStatusMessage = businessStatus.reason;
  const businessNextOpening = businessStatus.nextOpening;
  const businessScheduleToday = businessStatus.scheduleToday;

  // Audit logger (Solo se registra cuando hay una sesión activa de administrador/personal en el panel)
  const addAuditLog = (accion: string, entidadAfectada: string, detalle: string) => {
    if (!currentUserRef.current) return;
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;

    const newLog: RegistroAuditoria = {
      id: `aud-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      usuarioNombre: currentUserRef.current.nombre,
      accion,
      entidadAfectada,
      detalle,
      fechaHora: formattedDate,
    };
    setAuditLogs((prev) => [newLog, ...prev]);
    saveAuditLogToFirestore(newLog).catch((err) => console.warn('Sync audit log notice:', err));
  };

  // Cart operations
  const addToCart = (
    producto: Producto,
    cantidad: number,
    adicionalesSeleccionados: (Adicional & { cantidad?: number })[] = [],
    observaciones?: string
  ) => {
    const safeAdditionals = Array.isArray(adicionalesSeleccionados) ? adicionalesSeleccionados : [];
    const additionalsTotal = safeAdditionals.reduce((acc, a) => {
      const p = Number(a?.precio) || 0;
      const q = Math.max(1, Number(a?.cantidad) || 1);
      return acc + (p * q);
    }, 0);

    const activePromo = (promotions || []).find((pr) => pr.productoId === producto.id && pr.activo);
    const effectiveBasePrice = activePromo && activePromo.precioPromocional > 0
      ? activePromo.precioPromocional
      : (producto.enPromocion && producto.precioPromocional ? producto.precioPromocional : Number(producto.precioVenta) || 0);

    const unitPrice = effectiveBasePrice + additionalsTotal;
    const safeQty = Math.max(1, Number(cantidad) || 1);
    const subtotal = unitPrice * safeQty;
    const unitSavings = Math.max(0, (Number(producto.precioVenta) || 0) - effectiveBasePrice);
    const ahorroTotal = unitSavings * safeQty;

    const enrichedProduct: Producto = activePromo ? {
      ...producto,
      enPromocion: true,
      precioPromocional: activePromo.precioPromocional,
      promocionBadge: activePromo.badgeTexto,
      promocionTitulo: activePromo.titulo,
    } : producto;

    const newItem: CartItem = {
      id: `cart-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      producto: enrichedProduct,
      cantidad: safeQty,
      adicionalesSeleccionados: safeAdditionals,
      observaciones: observaciones?.trim() || undefined,
      subtotal,
      precioUnitarioEfectivo: effectiveBasePrice,
      ahorroTotal,
    };

    setCart((prev) => [...(Array.isArray(prev) ? prev : []), newItem]);
  };

  const removeFromCart = (cartItemId: string) => {
    setCart((prev) => (Array.isArray(prev) ? prev.filter((item) => item.id !== cartItemId) : []));
  };

  const updateCartQuantity = (cartItemId: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(cartItemId);
      return;
    }
    setCart((prev) =>
      (Array.isArray(prev) ? prev : []).map((item) => {
        if (item.id === cartItemId) {
          const safeAdditionals = Array.isArray(item.adicionalesSeleccionados) ? item.adicionalesSeleccionados : [];
          const additionalsTotal = safeAdditionals.reduce((acc, a) => {
            const p = Number(a?.precio) || 0;
            const q = Math.max(1, Number(a?.cantidad) || 1);
            return acc + (p * q);
          }, 0);

          const activePromo = (promotions || []).find((pr) => pr.productoId === item.producto?.id && pr.activo);
          const effectiveBasePrice = activePromo && activePromo.precioPromocional > 0
            ? activePromo.precioPromocional
            : (item.producto?.enPromocion && item.producto?.precioPromocional ? item.producto.precioPromocional : Number(item.producto?.precioVenta) || 0);

          const unitPrice = effectiveBasePrice + additionalsTotal;
          const safeQty = Number(newQuantity) || 1;
          const unitSavings = Math.max(0, (Number(item.producto?.precioVenta) || 0) - effectiveBasePrice);

          return {
            ...item,
            adicionalesSeleccionados: safeAdditionals,
            cantidad: safeQty,
            subtotal: unitPrice * safeQty,
            precioUnitarioEfectivo: effectiveBasePrice,
            ahorroTotal: unitSavings * safeQty,
          };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartSubtotal = (Array.isArray(cart) ? cart : []).reduce((sum, item) => sum + (Number(item.subtotal) || 0), 0);
  const costoEnvio = businessConfig?.costoDomicilioBase || 5000;
  const cartTotal = cartSubtotal + costoEnvio;

  // Order operations with Firestore persistence
  const createOrder = (orderPayload: {
    cliente: Pedido['cliente'];
    tipoEntrega: Pedido['tipoEntrega'];
    metodoPago: Pedido['metodoPago'];
    canalTransferencia?: Pedido['canalTransferencia'];
    notasCliente?: string;
    pagaCon?: number;
    cambio?: number;
  }): Pedido => {
    const code = generateOrderCode();
    const costoEnvio = orderPayload.tipoEntrega === 'domicilio' 
      ? (businessConfig?.costoDomicilioBase ?? 5000) 
      : 0;

    const safeCart = Array.isArray(cart) ? cart : [];
    const orderItems: DetallePedidoItem[] = safeCart.map((item) => {
      const p = item.producto;
      const effectivePrice = Number(item.precioUnitarioEfectivo) || (p?.enPromocion && p.precioPromocional ? p.precioPromocional : Number(p?.precioVenta)) || 0;
      return {
        productoId: p?.id || 'prod-custom',
        nombreProducto: p?.nombre || 'Plato',
        cantidad: Number(item.cantidad) || 1,
        precioUnitario: effectivePrice,
        precioOriginal: Number(p?.precioVenta) || effectivePrice,
        enPromocion: Boolean(p?.enPromocion),
        ahorroItem: Number(item.ahorroTotal) || 0,
        adicionales: (Array.isArray(item.adicionalesSeleccionados) ? item.adicionalesSeleccionados : []).map((a) => ({
          id: a?.id || `adi-${Math.random()}`,
          nombre: a?.nombre || 'Adicional',
          precio: Number(a?.precio) || 0,
          cantidad: Math.max(1, Number(a?.cantidad) || 1),
        })),
        observaciones: item.observaciones,
        subtotal: Number(item.subtotal) || 0,
      };
    });

    const calculatedSubtotal = orderItems.reduce((acc, it) => acc + (it.subtotal || 0), 0) || cartSubtotal || 0;
    const total = calculatedSubtotal + costoEnvio;

    const safeCliente = {
      nombreCompleto: orderPayload.cliente?.nombreCompleto?.trim() || 'Cliente',
      email: orderPayload.cliente?.email?.trim() || 'cliente@whatsapp.com',
      telefono: orderPayload.cliente?.telefono?.trim() || '3000000000',
      direccion: orderPayload.cliente?.direccion?.trim() || (orderPayload.tipoEntrega === 'domicilio' ? 'Dirección no especificada' : 'Recogida en local'),
    };

    const newOrder: Pedido = {
      id: `ord-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      codigoPedido: code,
      cliente: safeCliente,
      items: orderItems,
      tipoEntrega: orderPayload.tipoEntrega,
      metodoPago: orderPayload.metodoPago,
      canalTransferencia:
        orderPayload.metodoPago === 'transferencia'
          ? orderPayload.canalTransferencia || 'nequi'
          : undefined,
      subtotal: calculatedSubtotal,
      costoEnvio,
      total,
      estado: 'Pendiente',
      fechaCreacion: new Date().toISOString(),
      notasCliente: orderPayload.notasCliente?.trim() || undefined,
      pagaCon: orderPayload.pagaCon,
      cambio: orderPayload.cambio,
    };

    // Update local state immediately
    setOrders((prev) => [newOrder, ...(Array.isArray(prev) ? prev : [])]);
    
    // Sync to Firestore Cloud Database safely in background
    try {
      saveOrderToFirestore(newOrder)
        .then(() => console.log(`Order ${code} saved to Firestore successfully.`))
        .catch((err) => console.warn(`Notice saving order ${code} to Firestore:`, err));
    } catch (saveErr) {
      console.warn('Firestore call notice:', saveErr);
    }

    // Descontar automáticamente el stock de cada insumo/producto según la receta del plato vendido
    try {
      const newMovements: MovimientoInventario[] = [];
      // Si el pedido es creado por un Administrador/Cajero en el panel, actualizar stock e inventario
      if (currentUserRef.current) {
        const updatedInventoryMap = new Map<string, InsumoInventario>();

        safeCart.forEach((item) => {
          const prod = item.producto;
          if (!prod) return;

          // Descontar stock del plato
          setProducts((prevProds) =>
            (prevProds || []).map((p) => {
              if (p.id === prod.id) {
                const updatedProd = {
                  ...p,
                  stockDisponible: Math.max(0, (p.stockDisponible || 0) - (item.cantidad || 1)),
                };
                saveProductToFirestore(updatedProd).catch((err) =>
                  console.warn('Sync updated product stock notice:', err)
                );
                return updatedProd;
              }
              return p;
            })
          );

          // Si el plato tiene receta de insumos, descontar insumos
          if (prod.receta && Array.isArray(prod.receta) && prod.receta.length > 0) {
            prod.receta.forEach((ing) => {
              if (!ing) return;
              const totalQty = (Number(ing.cantidad) || 0) * (Number(item.cantidad) || 1);
              const ingName = (ing.nombreIngrediente || '').toLowerCase().trim();

              const matchedInsumo = (inventory || []).find(
                (inv) =>
                  (ing.insumoId && inv.id === ing.insumoId) ||
                  (inv.nombre && ingName && inv.nombre.toLowerCase().trim() === ingName)
              );

              if (matchedInsumo) {
                const currentItem = updatedInventoryMap.get(matchedInsumo.id) || matchedInsumo;
                const newStock = Math.max(0, (currentItem.stockActual || 0) - totalQty);
                const updatedItem: InsumoInventario = {
                  ...currentItem,
                  stockActual: newStock,
                  fechaActualizacion: new Date().toISOString().split('T')[0],
                };
                updatedInventoryMap.set(matchedInsumo.id, updatedItem);

                newMovements.push({
                  id: `mov-sale-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                  insumoId: matchedInsumo.id,
                  nombreInsumo: matchedInsumo.nombre || 'Insumo',
                  tipo: 'salida_venta',
                  cantidad: totalQty,
                  costoUnitario: matchedInsumo.costoUnitario || 0,
                  motivo: `Venta pedido ${code}: ${item.cantidad || 1}x ${prod.nombre}`,
                  usuarioNombre: currentUserRef.current?.nombre || 'Administrador',
                  fecha: new Date().toISOString().replace('T', ' ').substring(0, 16),
                });
              }
            });
          }
        });

        if (updatedInventoryMap.size > 0) {
          setInventory((prevInv) =>
            (prevInv || []).map((inv) => updatedInventoryMap.get(inv.id) || inv)
          );
          updatedInventoryMap.forEach((updatedItem) => {
            saveInventoryItemToFirestore(updatedItem).catch((err) =>
              console.warn('Sync stock deduction notice:', err)
            );
          });
        }

        if (newMovements.length > 0) {
          setInventoryMovements((prevMovs) => [...newMovements, ...(prevMovs || [])]);
          newMovements.forEach((mov) => {
            saveMovementToFirestore(mov).catch((err) =>
              console.warn('Sync sale movement notice:', err)
            );
          });
        }

        addAuditLog(
          'Creación de Pedido',
          `Pedido ${code}`,
          `Cliente ${safeCliente.nombreCompleto} registró pedido por ${orderPayload.tipoEntrega} total: $${total}`
        );
      }
    } catch (invErr) {
      console.warn('Inventory deduction notice:', invErr);
    }

    // Dispatch Web Push to all registered admin devices in background / sleep mode
    broadcastOrderWebPush(newOrder).catch((err) => console.warn('Web push broadcast notice:', err));

    // Trigger local alert, chime and in-app banner ONLY IF an admin is logged in on this active tab
    if (currentUserRef.current) {
      try {
        knownOrderIdsRef.current.add(newOrder.id);
        setNewOrderAlert(newOrder);
        playNewOrderChime();
        triggerDesktopNotification(
          newOrder.codigoPedido,
          newOrder.cliente.nombreCompleto,
          newOrder.total,
          newOrder.tipoEntrega
        );
      } catch (notifErr) {
        console.warn('Notification sound/alert notice:', notifErr);
      }
    } else {
      knownOrderIdsRef.current.add(newOrder.id);
    }

    clearCart();
    return newOrder;
  };

  const createManualOrder = (orderPayload: {
    cliente: Pedido['cliente'];
    items: DetallePedidoItem[];
    tipoEntrega: Pedido['tipoEntrega'];
    metodoPago: Pedido['metodoPago'];
    canalTransferencia?: Pedido['canalTransferencia'];
    costoEnvio?: number;
    estado?: EstadoPedido;
    notasCliente?: string;
  }): Pedido => {
    const code = generateOrderCode();
    const subtotal = orderPayload.items.reduce((sum, item) => sum + item.subtotal, 0);
    const costoEnvio =
      orderPayload.tipoEntrega === 'domicilio'
        ? orderPayload.costoEnvio !== undefined
          ? orderPayload.costoEnvio
          : businessConfig.costoDomicilioBase
        : 0;
    const total = subtotal + costoEnvio;

    const newOrder: Pedido = {
      id: `ord-man-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      codigoPedido: code,
      cliente: orderPayload.cliente,
      items: orderPayload.items,
      tipoEntrega: orderPayload.tipoEntrega,
      metodoPago: orderPayload.metodoPago,
      canalTransferencia:
        orderPayload.metodoPago === 'transferencia'
          ? orderPayload.canalTransferencia || 'nequi'
          : undefined,
      subtotal,
      costoEnvio,
      total,
      estado: orderPayload.estado || 'Confirmado',
      fechaCreacion: new Date().toISOString(),
      notasCliente: orderPayload.notasCliente?.trim() || undefined,
    };

    // Update local state and sync immediately to Firestore Cloud Database
    setOrders((prev) => [newOrder, ...prev]);
    saveOrderToFirestore(newOrder)
      .then(() => console.log(`Manual Order ${code} saved to Firestore successfully.`))
      .catch((err) => console.error(`Error saving manual order ${code} to Firestore:`, err));

    // Deduct inventory and product stock
    const newMovements: MovimientoInventario[] = [];
    const updatedInventoryMap = new Map<string, InsumoInventario>();

    orderPayload.items.forEach((item) => {
      const prod = products.find((p) => p.id === item.productoId);
      if (prod) {
        // Descontar stock de porciones del plato
        setProducts((prevProds) =>
          prevProds.map((p) => {
            if (p.id === prod.id) {
              const updatedProd = {
                ...p,
                stockDisponible: Math.max(0, (p.stockDisponible || 0) - item.cantidad),
              };
              saveProductToFirestore(updatedProd).catch((err) =>
                console.warn('Sync updated product stock notice:', err)
              );
              return updatedProd;
            }
            return p;
          })
        );

        // Descontar inventario si tiene receta
        if (prod.receta && Array.isArray(prod.receta) && prod.receta.length > 0) {
          prod.receta.forEach((ing) => {
            if (!ing) return;
            const totalQty = (Number(ing.cantidad) || 0) * (Number(item.cantidad) || 1);
            const ingName = (ing.nombreIngrediente || '').toLowerCase().trim();
            const matchedInsumo = (inventory || []).find(
              (inv) =>
                (ing.insumoId && inv.id === ing.insumoId) ||
                (inv.nombre && ingName && inv.nombre.toLowerCase().trim() === ingName)
            );

            if (matchedInsumo) {
              const currentItem = updatedInventoryMap.get(matchedInsumo.id) || matchedInsumo;
              const newStock = Math.max(0, currentItem.stockActual - totalQty);
              const updatedItem: InsumoInventario = {
                ...currentItem,
                stockActual: newStock,
                fechaActualizacion: new Date().toISOString().split('T')[0],
              };
              updatedInventoryMap.set(matchedInsumo.id, updatedItem);

              newMovements.push({
                id: `mov-sale-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
                insumoId: matchedInsumo.id,
                nombreInsumo: matchedInsumo.nombre,
                tipo: 'salida_venta',
                cantidad: totalQty,
                costoUnitario: matchedInsumo.costoUnitario,
                motivo: `Pedido manual ${code}: ${item.cantidad}x ${prod.nombre}`,
                usuarioNombre: currentUser ? currentUser.nombre : 'Administrador',
                fecha: new Date().toISOString().replace('T', ' ').substring(0, 16),
              });
            }
          });
        }
      }
    });

    if (updatedInventoryMap.size > 0) {
      setInventory((prevInv) =>
        prevInv.map((inv) => updatedInventoryMap.get(inv.id) || inv)
      );
      updatedInventoryMap.forEach((updatedItem) => {
        saveInventoryItemToFirestore(updatedItem).catch((err) =>
          console.warn('Sync stock deduction notice:', err)
        );
      });
    }

    if (newMovements.length > 0) {
      setInventoryMovements((prevMovs) => [...newMovements, ...prevMovs]);
      newMovements.forEach((mov) => {
        saveMovementToFirestore(mov).catch((err) =>
          console.warn('Sync sale movement notice:', err)
        );
      });
    }

    addAuditLog(
      'Creación de Pedido Manual',
      `Pedido ${code}`,
      `Administrador ${currentUser ? currentUser.nombre : 'Operador'} ingresó pedido manual para ${orderPayload.cliente.nombreCompleto} (${orderPayload.tipoEntrega}) total: $${total}`
    );

    return newOrder;
  };

  const dismissNewOrderAlert = () => setNewOrderAlert(null);

  const updateOrderStatus = (orderId: string, newStatus: EstadoPedido) => {
    if (!requireAdminAuth('Actualizar Estado de Pedido')) return;

    const targetOrder = orders.find((o) => o.id === orderId);

    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          addAuditLog(
            'Confirmación/Cambio de Estado',
            `Pedido ${order.codigoPedido}`,
            `Estado modificado de "${order.estado}" a "${newStatus}"`
          );
          return {
            ...order,
            estado: newStatus,
            fechaActualizacion: new Date().toISOString(),
          };
        }
        return order;
      })
    );

    // Sync to Firestore
    updateOrderStatusInFirestore(orderId, newStatus).catch((err) =>
      console.warn('Update order status in cloud notice:', err)
    );

    // Enviar notificación automática por WhatsApp API si está habilitada
    if (targetOrder && businessConfig.whatsappApi?.enabled) {
      sendWhatsAppNotificationViaApi(
        { ...targetOrder, estado: newStatus },
        newStatus,
        businessConfig.whatsappApi,
        businessConfig.nombreNegocio
      )
        .then((result) => {
          if (result.success) {
            addAuditLog(
              'WhatsApp API Automático',
              `Pedido ${targetOrder.codigoPedido}`,
              `Mensaje de estado "${newStatus}" enviado automáticamente a ${targetOrder.cliente?.nombreCompleto} (${targetOrder.cliente?.telefono})`
            );
          } else {
            console.warn('Aviso WhatsApp API:', result.error);
          }
        })
        .catch((err) => {
          console.warn('Error al despachar WhatsApp API:', err);
        });
    }
  };

  const updateOrder = (updatedOrder: Pedido) => {
    if (!requireAdminAuth('Modificar Pedido')) return;

    setOrders((prev) =>
      prev.map((order) => (order.id === updatedOrder.id ? updatedOrder : order))
    );
    saveOrderToFirestore(updatedOrder).catch((err) =>
      console.warn('Update order in cloud notice:', err)
    );
    addAuditLog(
      'Modificación de Pedido',
      `Pedido ${updatedOrder.codigoPedido}`,
      `Pedido actualizado manualmente (Cliente: ${updatedOrder.cliente.nombreCompleto}, Total: $${updatedOrder.total})`
    );
  };

  const deleteOrder = (orderId: string) => {
    if (!requireAdminAuth('Eliminar Pedido')) return;

    const target = orders.find((o) => o.id === orderId);
    if (target) {
      addAuditLog('Eliminación de Pedido', `Pedido ${target.codigoPedido}`, 'El pedido fue retirado del sistema');
    }
    setOrders((prev) => prev.filter((o) => o.id !== orderId));
    deleteOrderFromFirestore(orderId).catch((err) => console.warn('Delete order in cloud notice:', err));
  };

  const clearAllOrders = async (): Promise<void> => {
    if (!requireAdminAuth('Vaciar Pedidos')) return;

    setOrders([]);
    await clearAllOrdersFromFirestore();
    addAuditLog('Eliminación Masiva', 'Pedidos', 'Se eliminaron todos los pedidos de prueba del sistema');
  };

  // Helper de coincidencia entre Adicionales y Productos del Catálogo
  const normalizeItemText = (text: string) =>
    (text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

  const isMatchingAdditionalAndProduct = (adi: Adicional, prod: Producto): boolean => {
    if (adi.productoId && adi.productoId === prod.id) return true;
    if (adi.id === prod.id) return true;

    const a = normalizeItemText(adi.nombre);
    const p = normalizeItemText(prod.nombre);

    if (a === p) return true;
    if (p.includes(a) || a.includes(p)) return true;

    // Grupos semánticos de comida para adicionales tradicionales
    const foodKeywords = [
      ['patacon', 'patacones'],
      ['bollo de yuca', 'yuca'],
      ['bollo de maiz', 'maiz'],
      ['chorizo santarrosano', 'santarrosano'],
      ['butifarra', 'butifarras'],
      ['salsa', 'salsas'],
      ['limon'],
      ['queso costeño', 'queso'],
    ];

    for (const group of foodKeywords) {
      const aMatch = group.some((k) => a.includes(k));
      const pMatch = group.some((k) => p.includes(k));
      if (aMatch && pMatch) return true;
    }

    return false;
  };

  // Products & Categories operations
  const saveProduct = async (product: Producto): Promise<void> => {
    if (!requireAdminAuth('Guardar Producto')) return;

    const exists = products.some((p) => p.id === product.id);
    const previous = products.find((p) => p.id === product.id);
    const priceChanged = previous ? previous.precioVenta !== product.precioVenta : true;

    if (exists) {
      setProducts((prev) => prev.map((p) => (p.id === product.id ? product : p)));
      addAuditLog(
        'Modificación de Producto',
        product.nombre,
        `Precio venta: $${product.precioVenta}, Stock: ${product.stockDisponible}`
      );
    } else {
      setProducts((prev) => [product, ...prev]);
      addAuditLog('Creación de Producto', product.nombre, `Nuevo producto en categoría ${product.categoriaId}`);
    }

    await saveProductToFirestore(product);

    // 1. SINCRONIZACIÓN AUTOMÁTICA CON ADICIONALES / AGREGADOS
    // Si el precio del producto cambió, actualizar todos los adicionales vinculados o coincidentes
    if (priceChanged) {
      const matchingAdds = additionals.filter((a) => isMatchingAdditionalAndProduct(a, product));
      if (matchingAdds.length > 0) {
        const updatedAdds = additionals.map((a) => {
          if (isMatchingAdditionalAndProduct(a, product)) {
            return {
              ...a,
              precio: product.precioVenta,
              productoId: product.id,
            };
          }
          return a;
        });

        setAdditionals(updatedAdds);

        matchingAdds.forEach((m) => {
          const updatedAdd: Adicional = {
            ...m,
            precio: product.precioVenta,
            productoId: product.id,
          };
          saveAdditionalToFirestore(updatedAdd).catch((err) =>
            console.warn('Sync additional price error:', err)
          );
        });

        addAuditLog(
          'Sincronización de Precios de Agregados',
          product.nombre,
          `Se actualizó el precio de ${matchingAdds.length} adicional(es)/agregado(s) vinculado(s) a $${product.precioVenta} COP para todos los platos.`
        );
      }

      // 2. SINCRONIZACIÓN DE PLATOS CON ESTE PRODUCTO EN SU RECETA O ESCANDALLO
      const dishesWithThisProduct = products.filter(
        (p) =>
          p.id !== product.id &&
          p.receta &&
          p.receta.some(
            (ing) =>
              (ing.productoId && ing.productoId === product.id) ||
              (ing.nombreIngrediente &&
                normalizeItemText(ing.nombreIngrediente) === normalizeItemText(product.nombre))
          )
      );

      if (dishesWithThisProduct.length > 0) {
        const updatedDishes = dishesWithThisProduct.map((dish) => {
          const updatedReceta = (dish.receta || []).map((ing) => {
            const isThis =
              (ing.productoId && ing.productoId === product.id) ||
              (ing.nombreIngrediente &&
                normalizeItemText(ing.nombreIngrediente) === normalizeItemText(product.nombre));
            if (isThis) {
              const unitRate = product.precioVenta || product.costoEstimado;
              return {
                ...ing,
                productoId: product.id,
                costoAproximado: unitRate * (Number(ing.cantidad) || 1),
              };
            }
            return ing;
          });

          const newTotalCost = updatedReceta.reduce(
            (sum, i) => sum + (Number(i.costoAproximado) || 0),
            0
          );

          return {
            ...dish,
            costoEstimado: Math.round(newTotalCost),
            receta: updatedReceta,
          };
        });

        setProducts((prev) =>
          prev.map((p) => {
            const match = updatedDishes.find((u) => u.id === p.id);
            return match || p;
          })
        );

        saveMultipleProductsToFirestore(updatedDishes).catch((err) =>
          console.warn('Sync recipe dishes error:', err)
        );

        addAuditLog(
          'Actualización de Escandallo de Platos',
          product.nombre,
          `Se actualizó el costo de receta en ${updatedDishes.length} plato(s) que incluyen este producto.`
        );
      }

      // 3. SINCRONIZACIÓN DEL CARRITO ACTIVO
      setCart((prevCart) =>
        (Array.isArray(prevCart) ? prevCart : []).map((item) => {
          let modified = false;
          let itemProd = item.producto;

          if (item.producto?.id === product.id) {
            itemProd = product;
            modified = true;
          }

          const updatedAdds = (item.adicionalesSeleccionados || []).map((adi) => {
            if (isMatchingAdditionalAndProduct(adi, product)) {
              modified = true;
              return { ...adi, precio: product.precioVenta };
            }
            return adi;
          });

          if (!modified) return item;

          const addsSubtotal = updatedAdds.reduce(
            (sum, a) => sum + (Number(a.precio) || 0) * Math.max(1, Number(a.cantidad) || 1),
            0
          );
          const effBase =
            itemProd.enPromocion && itemProd.precioPromocional
              ? itemProd.precioPromocional
              : Number(itemProd.precioVenta) || 0;
          const newUnitPrice = effBase + addsSubtotal;
          const qty = item.cantidad || 1;

          return {
            ...item,
            producto: itemProd,
            adicionalesSeleccionados: updatedAdds,
            subtotal: newUnitPrice * qty,
            precioUnitarioEfectivo: effBase,
          };
        })
      );
    }
  };

  // Gestión de Adicionales y Agregados de los Platos
  const saveAdditional = async (additional: Adicional): Promise<void> => {
    if (!requireAdminAuth('Guardar Adicional')) return;

    const exists = additionals.some((a) => a.id === additional.id);
    const updatedList = exists
      ? additionals.map((a) => (a.id === additional.id ? additional : a))
      : [...additionals, additional];

    setAdditionals(updatedList);

    // Si tiene un productoId asociado o coincide con un producto del catálogo, sincronizar el precio
    let matchingProd = additional.productoId
      ? products.find((p) => p.id === additional.productoId)
      : products.find((p) => isMatchingAdditionalAndProduct(additional, p));

    if (matchingProd && matchingProd.precioVenta !== additional.precio) {
      const updatedProd = { ...matchingProd, precioVenta: additional.precio };
      setProducts((prev) => prev.map((p) => (p.id === matchingProd!.id ? updatedProd : p)));
      saveProductToFirestore(updatedProd).catch((e) =>
        console.warn('Sync product from additional error:', e)
      );
    }

    await saveAdditionalToFirestore(additional);
    addAuditLog(
      exists ? 'Modificación de Adicional' : 'Creación de Adicional',
      additional.nombre,
      `Precio venta: $${additional.precio} COP (${additional.activo ? 'Activo' : 'Inactivo'})`
    );
  };

  const deleteAdditional = async (additionalId: string): Promise<void> => {
    if (!requireAdminAuth('Eliminar Adicional')) return;

    const target = additionals.find((a) => a.id === additionalId);
    if (target) {
      addAuditLog('Eliminación de Adicional', target.nombre, 'Adicional retirado del menú');
    }

    const updatedList = additionals.filter((a) => a.id !== additionalId);
    setAdditionals(updatedList);

    // Retirar de adicionalesPermitidos en los platos
    const dishesWithAdd = products.filter(
      (p) => p.adicionalesPermitidos && p.adicionalesPermitidos.includes(additionalId)
    );
    if (dishesWithAdd.length > 0) {
      const updatedDishes = dishesWithAdd.map((d) => ({
        ...d,
        adicionalesPermitidos: (d.adicionalesPermitidos || []).filter((id) => id !== additionalId),
      }));
      setProducts((prev) =>
        prev.map((p) => {
          const match = updatedDishes.find((u) => u.id === p.id);
          return match || p;
        })
      );
      saveMultipleProductsToFirestore(updatedDishes).catch((e) =>
        console.warn('Clean dishes error:', e)
      );
    }

    await deleteAdditionalFromFirestore(additionalId);
  };

  const syncAdditionalPricesWithProducts = async (): Promise<number> => {
    if (!requireAdminAuth('Sincronizar Precios de Adicionales')) return 0;

    let syncedCount = 0;
    const updatedAdds = additionals.map((adi) => {
      const matchingProd = products.find((p) => isMatchingAdditionalAndProduct(adi, p));
      if (
        matchingProd &&
        (adi.precio !== matchingProd.precioVenta || adi.productoId !== matchingProd.id)
      ) {
        syncedCount++;
        return {
          ...adi,
          precio: matchingProd.precioVenta,
          productoId: matchingProd.id,
        };
      }
      return adi;
    });

    if (syncedCount > 0) {
      setAdditionals(updatedAdds);
      await saveMultipleAdditionalsToFirestore(updatedAdds);
      addAuditLog(
        'Sincronización Masiva de Adicionales',
        'Catálogo y Menú',
        `Se sincronizaron los precios de ${syncedCount} adicionales con los productos del catálogo.`
      );
    }
    return syncedCount;
  };

  const deleteProduct = async (productId: string): Promise<void> => {
    if (!requireAdminAuth('Eliminar Producto')) return;

    const product = products.find((p) => p.id === productId);
    if (product) {
      addAuditLog('Eliminación de Producto', product.nombre, 'Producto eliminado del catálogo');
    }
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    await deleteProductFromFirestore(productId);
  };

  const toggleProductStatus = async (productId: string): Promise<void> => {
    if (!requireAdminAuth('Modificar Estado de Producto')) return;

    const product = products.find((p) => p.id === productId);
    if (product) {
      const updated = { ...product, activo: !product.activo };
      setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
      await saveProductToFirestore(updated);
      addAuditLog(
        'Modificación de Producto',
        product.nombre,
        `Estado de catálogo cambiado a: ${updated.activo ? 'Activo' : 'Inactivo'}`
      );
    }
  };

  const saveCategory = async (category: Categoria): Promise<void> => {
    if (!requireAdminAuth('Guardar Categoría')) return;

    const exists = categories.some((c) => c.id === category.id);
    if (exists) {
      setCategories((prev) => prev.map((c) => (c.id === category.id ? category : c)));
      addAuditLog('Modificación de Categoría', category.nombre, 'Configuración de categoría actualizada');
    } else {
      setCategories((prev) => [...prev, category]);
      addAuditLog('Creación de Categoría', category.nombre, 'Nueva categoría agregada al menú');
    }
    await saveCategoryToFirestore(category);
  };

  const deleteCategory = async (categoryId: string): Promise<void> => {
    if (!requireAdminAuth('Eliminar Categoría')) return;

    const cat = categories.find((c) => c.id === categoryId);
    if (cat) {
      addAuditLog('Eliminación de Categoría', cat.nombre, 'Categoría eliminada');
    }
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    await deleteCategoryFromFirestore(categoryId);
  };

  // Business config operations
  const updateBusinessConfig = (newConfig: Partial<ConfiguracionNegocio>) => {
    if (!requireAdminAuth('Actualizar Configuración')) return;

    const updated = { ...businessConfig, ...newConfig };
    setBusinessConfig(updated);
    saveBusinessConfigToFirestore(updated).catch((err) => console.warn('Save business config in cloud notice:', err));

    addAuditLog(
      'Actualización de Configuración',
      'Configuración del Negocio',
      `Parámetros actualizados (WhatsApp: ${updated.telefonoWhatsapp}, Estado manual: ${updated.abiertoManual ? 'Abierto' : 'Cerrado'})`
    );
  };

  const toggleManualBusinessOpen = () => {
    if (!requireAdminAuth('Control de Horarios del Negocio')) return;

    // If currently forced closed or closed manual, toggle to automatic (respecting schedule)
    const isCurrentlyForcedClosed =
      businessConfig.modoOperacion === 'forzar_cerrado' ||
      (businessConfig.abiertoManual === false && businessConfig.modoOperacion !== 'forzar_abierto');

    const nextMode: 'automatico' | 'forzar_cerrado' = isCurrentlyForcedClosed
      ? 'automatico'
      : 'forzar_cerrado';

    const updated: ConfiguracionNegocio = {
      ...businessConfig,
      abiertoManual: nextMode !== 'forzar_cerrado',
      modoOperacion: nextMode,
    };
    setBusinessConfig(updated);
    saveBusinessConfigToFirestore(updated).catch((err) => console.warn('Toggle open state in cloud notice:', err));

    addAuditLog(
      'Control de Horarios',
      'Disponibilidad del Negocio',
      `Modo de atención cambiado a: ${nextMode === 'automatico' ? 'HORARIO AUTOMÁTICO' : 'CERRADO MANUALMENTE (PAUSA)'}`
    );
  };

  const setBusinessOperationMode = (mode: 'automatico' | 'forzar_abierto' | 'forzar_cerrado') => {
    if (!requireAdminAuth('Modo de Operación del Negocio')) return;
    const updated: ConfiguracionNegocio = {
      ...businessConfig,
      modoOperacion: mode,
      abiertoManual: mode !== 'forzar_cerrado',
    };
    setBusinessConfig(updated);
    saveBusinessConfigToFirestore(updated).catch((err) => console.warn('Set mode in cloud notice:', err));

    const labels: Record<string, string> = {
      automatico: 'Automático por Horario',
      forzar_abierto: 'Forzar Abierto',
      forzar_cerrado: 'Forzar Cerrado (Pausa manual)',
    };

    addAuditLog(
      'Control de Horarios',
      'Modo de Operación',
      `Modo cambiado a: ${labels[mode] || mode}`
    );
  };

  // Promotions & Special Deals Operations
  const savePromotion = (promotion: Promocion) => {
    if (!requireAdminAuth('Guardar Promoción')) return;

    const exists = promotions.some((p) => p.id === promotion.id);
    const updated = exists
      ? promotions.map((p) => (p.id === promotion.id ? promotion : p))
      : [promotion, ...promotions];

    setPromotions(updated);

    if (exists) {
      addAuditLog(
        'Modificación de Promoción',
        promotion.titulo,
        `Precio promo: $${promotion.precioPromocional} (Normal: $${promotion.precioOriginal}) - Estado: ${promotion.activo ? 'Activa' : 'Pausada'}`
      );
    } else {
      addAuditLog(
        'Creación de Promoción',
        promotion.titulo,
        `Nueva oferta creada para plato ${promotion.productoId} por $${promotion.precioPromocional}`
      );
    }
    savePromotionToFirestore(promotion).catch((err) => console.warn('Save promo in cloud notice:', err));
  };

  const deletePromotion = async (promotionId: string) => {
    if (!requireAdminAuth('Eliminar Promoción')) return;

    const promo = promotions.find((p) => p.id === promotionId);
    if (promo) {
      addAuditLog('Eliminación de Promoción', promo.titulo, 'La promoción fue retirada del catálogo');
    }
    const updated = promotions.filter((p) => p.id !== promotionId);
    setPromotions(updated);
    await deletePromotionFromFirestore(promotionId).catch((err) => console.warn('Delete promo in cloud notice:', err));
  };

  const togglePromotionStatus = (promotionId: string) => {
    if (!requireAdminAuth('Modificar Estado de Promoción')) return;

    const promo = promotions.find((p) => p.id === promotionId);
    if (promo) {
      const updated = { ...promo, activo: !promo.activo };
      const updatedList = promotions.map((p) => (p.id === promotionId ? updated : p));
      setPromotions(updatedList);
      savePromotionToFirestore(updated).catch((err) => console.warn('Toggle promo status notice:', err));
      addAuditLog(
        'Modificación de Promoción',
        promo.titulo,
        `Estado cambiado a: ${updated.activo ? 'Activa' : 'Pausada'}`
      );
    }
  };

  // Cost Impact & Smart Price Suggestions
  const checkCostImpactAndSuggestPrices = (
    updatedInsumo: InsumoInventario,
    previousCost: number
  ) => {
    if (!updatedInsumo || previousCost <= 0 || updatedInsumo.costoUnitario <= previousCost) {
      return;
    }

    const generatedAlerts: AlertaCostoSugerencia[] = [];

    products.forEach((prod) => {
      if (!prod.receta || !Array.isArray(prod.receta) || prod.receta.length === 0) return;

      const containsInsumo = prod.receta.some(
        (ing) =>
          (ing.insumoId && ing.insumoId === updatedInsumo.id) ||
          (ing.nombreIngrediente &&
            ing.nombreIngrediente.toLowerCase().trim() === updatedInsumo.nombre.toLowerCase().trim())
      );

      if (containsInsumo) {
        const newTotalCost = prod.receta.reduce((sum, ing) => {
          const isThis =
            (ing.insumoId && ing.insumoId === updatedInsumo.id) ||
            (ing.nombreIngrediente &&
              ing.nombreIngrediente.toLowerCase().trim() === updatedInsumo.nombre.toLowerCase().trim());
          const unitRate = isThis
            ? updatedInsumo.costoUnitario
            : (Number(ing.costoAproximado) || 0) / Math.max(1, Number(ing.cantidad) || 1);
          return sum + (unitRate * (Number(ing.cantidad) || 1));
        }, 0);

        const oldCost = prod.costoEstimado > 0
          ? prod.costoEstimado
          : prod.receta.reduce((s, i) => s + (Number(i.costoAproximado) || 0), 0);

        if (newTotalCost > oldCost) {
          // Margen histórico que se estaba manejando
          const margenAnterior = oldCost > 0 && prod.precioVenta > 0
            ? ((prod.precioVenta - oldCost) / prod.precioVenta) * 100
            : 55;

          // Margen proyectado si no se sube el precio
          const margenProyectado = prod.precioVenta > 0
            ? ((prod.precioVenta - newTotalCost) / prod.precioVenta) * 100
            : 0;

          // Precio sugerido para mantener exactamente el margen anterior
          const marginFactor = Math.max(0.1, Math.min(0.9, 1 - (margenAnterior / 100)));
          const rawSuggestedPrice = newTotalCost / marginFactor;
          const precioSugerido = Math.round(rawSuggestedPrice / 500) * 500; // Redondeo a múltiplos de $500 COP

          const alert: AlertaCostoSugerencia = {
            id: `alert-cost-${Date.now()}-${prod.id}`,
            productoId: prod.id,
            productoNombre: prod.nombre,
            insumoId: updatedInsumo.id,
            insumoNombre: updatedInsumo.nombre,
            costoInsumoAnterior: previousCost,
            costoInsumoNuevo: updatedInsumo.costoUnitario,
            costoPlatoAnterior: Math.round(oldCost),
            costoPlatoNuevo: Math.round(newTotalCost),
            porcentajeAumentoCosto: Number((((newTotalCost - oldCost) / (oldCost || 1)) * 100).toFixed(1)),
            precioVentaActual: prod.precioVenta,
            margenAnteriorPorcentaje: Number(margenAnterior.toFixed(1)),
            margenProyectadoSinAjuste: Number(margenProyectado.toFixed(1)),
            precioSugerido,
            fechaCreacion: new Date().toISOString().replace('T', ' ').substring(0, 16),
            estado: 'pendiente',
          };

          generatedAlerts.push(alert);
        }
      }
    });

    if (generatedAlerts.length > 0) {
      setCostAlerts((prev) => {
        const prodIds = new Set(generatedAlerts.map((a) => a.productoId));
        const kept = (prev || []).filter((a) => a.estado !== 'pendiente' || !prodIds.has(a.productoId));
        return [...generatedAlerts, ...kept];
      });

      generatedAlerts.forEach((a) => {
        saveCostAlertToFirestore(a).catch((err) => console.warn('Save cost alert notice:', err));
      });

      addAuditLog(
        'Alerta de Costo y Sugerencia de Precio',
        'Escandallo de Costos',
        `El insumo ${updatedInsumo.nombre} subió a $${updatedInsumo.costoUnitario}. Se generaron ${generatedAlerts.length} alertas de precio sugerido.`
      );
    }
  };

  const acceptCostAlert = (alertId: string, customPrice?: number) => {
    const alert = costAlerts.find((a) => a.id === alertId);
    if (!alert) return;

    const finalPrice = customPrice !== undefined && customPrice > 0 ? customPrice : alert.precioSugerido;

    // 1. Actualizar el producto en catálogo y base de datos con el nuevo precio y nuevo costo
    const targetProduct = products.find((p) => p.id === alert.productoId);
    if (targetProduct) {
      const updatedProduct: Producto = {
        ...targetProduct,
        precioVenta: finalPrice,
        costoEstimado: alert.costoPlatoNuevo,
        // Actualizar los costos aproximados de la receta con los costos vigentes
        receta: (targetProduct.receta || []).map((ing) => {
          if (
            (ing.insumoId && ing.insumoId === alert.insumoId) ||
            (ing.nombreIngrediente &&
              ing.nombreIngrediente.toLowerCase().trim() === alert.insumoNombre.toLowerCase().trim())
          ) {
            return {
              ...ing,
              costoAproximado: alert.costoInsumoNuevo * (Number(ing.cantidad) || 1),
            };
          }
          return ing;
        }),
      };

      setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updatedProduct : p)));
      saveProductToFirestore(updatedProduct).catch((err) =>
        console.warn('Save updated product price notice:', err)
      );

      // Si el producto tenía una promoción asociada, actualizar su precioOriginal
      setPromotions((prev) =>
        prev.map((pr) => (pr.productoId === targetProduct.id ? { ...pr, precioOriginal: finalPrice } : pr))
      );
    }

    // 2. Marcar la alerta como resuelta/aceptada
    const updatedAlert: AlertaCostoSugerencia = {
      ...alert,
      estado: customPrice !== undefined && customPrice !== alert.precioSugerido ? 'ajustada_manual' : 'aceptada',
      precioFinalAplicado: finalPrice,
      resueltoPor: currentUser ? currentUser.nombre : 'Administrador',
      fechaResolucion: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };

    setCostAlerts((prev) => prev.map((a) => (a.id === alertId ? updatedAlert : a)));
    saveCostAlertToFirestore(updatedAlert).catch((err) => console.warn('Save cost alert notice:', err));

    addAuditLog(
      'Ajuste de Precio por Costos',
      alert.productoNombre,
      `Precio de venta actualizado de $${alert.precioVentaActual} a $${finalPrice} COP tras subida de costo de ${alert.insumoNombre}`
    );
  };

  const dismissCostAlert = (alertId: string) => {
    const alert = costAlerts.find((a) => a.id === alertId);
    if (!alert) return;

    // Solo actualizar el costo estimado del plato para registrar la realidad de costo sin modificar precio de venta
    const targetProduct = products.find((p) => p.id === alert.productoId);
    if (targetProduct) {
      const updatedProduct: Producto = {
        ...targetProduct,
        costoEstimado: alert.costoPlatoNuevo,
      };
      setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updatedProduct : p)));
      saveProductToFirestore(updatedProduct).catch((err) => console.warn('Sync cost notice:', err));
    }

    const updatedAlert: AlertaCostoSugerencia = {
      ...alert,
      estado: 'descartada',
      resueltoPor: currentUser ? currentUser.nombre : 'Administrador',
      fechaResolucion: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };

    setCostAlerts((prev) => prev.map((a) => (a.id === alertId ? updatedAlert : a)));
    saveCostAlertToFirestore(updatedAlert).catch((err) => console.warn('Save cost alert notice:', err));

    addAuditLog(
      'Alerta de Costo Descartada',
      alert.productoNombre,
      `Se mantuvo el precio actual ($${alert.precioVentaActual}) asumiendo la reducción de margen al ${alert.margenProyectadoSinAjuste}%`
    );
  };

  // Inventory operations
  const addInventoryItem = (item: Omit<InsumoInventario, 'id' | 'fechaActualizacion'>) => {
    if (!requireAdminAuth('Creación de Insumo')) return;

    const newItem: InsumoInventario = {
      ...item,
      id: `ins-${Date.now()}`,
      fechaActualizacion: new Date().toISOString().split('T')[0],
    };
    setInventory((prev) => [...prev, newItem]);
    saveInventoryItemToFirestore(newItem).catch((err) => console.warn('Save inventory to cloud notice:', err));
    addAuditLog('Creación de Insumo', newItem.nombre, `Insumo registrado con stock inicial: ${newItem.stockActual} ${newItem.unidadMedida}`);
  };

  const updateInventoryItem = (item: InsumoInventario) => {
    if (!requireAdminAuth('Actualización de Insumo')) return;
    const existing = inventory.find((i) => i.id === item.id);
    const prevCost = existing ? existing.costoUnitario : item.costoUnitario;

    const updated = { ...item, fechaActualizacion: new Date().toISOString().split('T')[0] };
    setInventory((prev) => prev.map((i) => (i.id === item.id ? updated : i)));
    saveInventoryItemToFirestore(updated).catch((err) => console.warn('Update inventory to cloud notice:', err));
    addAuditLog('Actualización de Insumo', item.nombre, `Stock actual: ${item.stockActual} ${item.unidadMedida}, Costo unitario: $${item.costoUnitario}`);

    // Si el costo del insumo cambió, sincronizar automáticamente los platos que lo tienen agregado a su receta
    if (prevCost !== item.costoUnitario) {
      const dishesToUpdate = products.filter(
        (p) =>
          p.receta &&
          p.receta.some(
            (ing) =>
              (ing.insumoId && ing.insumoId === item.id) ||
              (ing.nombreIngrediente &&
                normalizeItemText(ing.nombreIngrediente) === normalizeItemText(item.nombre))
          )
      );

      if (dishesToUpdate.length > 0) {
        const updatedDishes = dishesToUpdate.map((dish) => {
          const updatedReceta = (dish.receta || []).map((ing) => {
            const isThis =
              (ing.insumoId && ing.insumoId === item.id) ||
              (ing.nombreIngrediente &&
                normalizeItemText(ing.nombreIngrediente) === normalizeItemText(item.nombre));
            if (isThis) {
              return {
                ...ing,
                insumoId: item.id,
                costoAproximado: item.costoUnitario * (Number(ing.cantidad) || 1),
              };
            }
            return ing;
          });

          const newTotalCost = updatedReceta.reduce(
            (sum, i) => sum + (Number(i.costoAproximado) || 0),
            0
          );

          return {
            ...dish,
            costoEstimado: Math.round(newTotalCost),
            receta: updatedReceta,
          };
        });

        setProducts((prev) =>
          prev.map((p) => {
            const found = updatedDishes.find((u) => u.id === p.id);
            return found || p;
          })
        );

        saveMultipleProductsToFirestore(updatedDishes).catch((err) =>
          console.warn('Sync insumo recipe update to cloud:', err)
        );

        addAuditLog(
          'Recálculo de Costos de Platos',
          item.nombre,
          `Se recalculó el costo de escandallo en ${updatedDishes.length} plato(s) que tienen agregado este insumo.`
        );
      }
    }

    // Si el costo del insumo subió, ejecutar automáticamente el motor de impacto y sugerencia de precios
    if (prevCost > 0 && item.costoUnitario > prevCost) {
      checkCostImpactAndSuggestPrices(updated, prevCost);
    }
  };

  const deleteInventoryItem = (itemId: string) => {
    if (!requireAdminAuth('Eliminación de Insumo')) return;

    const item = inventory.find((i) => i.id === itemId);
    if (item) {
      addAuditLog('Eliminación de Insumo', item.nombre, 'Insumo eliminado del inventario');
    }
    setInventory((prev) => prev.filter((i) => i.id !== itemId));
    deleteInventoryItemFromFirestore(itemId).catch((err) =>
      console.warn('Delete inventory in cloud notice:', err)
    );
  };

  const registerInventoryMovement = (
    insumoId: string,
    tipo: MovimientoInventario['tipo'],
    cantidad: number,
    motivo: string
  ) => {
    if (!requireAdminAuth('Movimiento de Inventario')) return;

    const insumo = inventory.find((i) => i.id === insumoId);
    if (!insumo) return;

    let newStock = insumo.stockActual;
    if (tipo === 'entrada') {
      newStock += cantidad;
    } else if (tipo === 'salida_venta' || tipo === 'merma') {
      newStock = Math.max(0, newStock - cantidad);
    } else if (tipo === 'ajuste') {
      newStock = cantidad;
    }

    const newMovement: MovimientoInventario = {
      id: `mov-${Date.now()}`,
      insumoId,
      nombreInsumo: insumo.nombre,
      tipo,
      cantidad,
      costoUnitario: insumo.costoUnitario,
      motivo,
      usuarioNombre: currentUser?.nombre || 'Administrador',
      fecha: new Date().toISOString().replace('T', ' ').substring(0, 16),
    };

    setInventoryMovements((prev) => [newMovement, ...prev]);
    saveMovementToFirestore(newMovement).catch((err) => console.warn('Save movement to cloud notice:', err));

    updateInventoryItem({ ...insumo, stockActual: newStock });
    addAuditLog('Movimiento de Inventario', insumo.nombre, `${tipo.toUpperCase()} de ${cantidad} ${insumo.unidadMedida}. Motivo: ${motivo}`);
  };

  // Auth & Users
  const login = (email: string, pass: string): { success: boolean; message?: string } => {
    const trimmedEmail = email.trim().toLowerCase();
    const user = users.find((u) => u.email.toLowerCase() === trimmedEmail);

    if (!user) {
      return { success: false, message: 'Usuario no registrado en el sistema.' };
    }
    if (!user.activo) {
      return { success: false, message: 'Esta cuenta se encuentra desactivada por el Administrador.' };
    }

    if (!pass || pass.trim().length < 4) {
      return { success: false, message: 'La contraseña debe tener al menos 4 caracteres.' };
    }

    if (user.password && user.password !== pass.trim()) {
      return { success: false, message: 'Contraseña incorrecta.' };
    }

    setCurrentUser(user);
    addAuditLog('Inicio de sesión', 'Autenticación', `Usuario ${user.nombre} (${user.rol}) inició sesión`);
    return { success: true };
  };

  const logout = () => {
    if (currentUser) {
      addAuditLog('Cierre de sesión', 'Autenticación', `Usuario ${currentUser.nombre} cerró su sesión activa`);
    }
    setNewOrderAlert(null);
    setCurrentUser(null);
  };

  const saveUser = (user: Usuario) => {
    if (!requireAdminAuth('Guardar Usuario')) return;

    setUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      if (exists) {
        addAuditLog('Modificación de Usuario', user.nombre, `Rol: ${user.rol}, Activo: ${user.activo}`);
        return prev.map((u) => (u.id === user.id ? user : u));
      } else {
        addAuditLog('Creación de Usuario', user.nombre, `Nuevo usuario con rol: ${user.rol}`);
        return [...prev, user];
      }
    });
    saveUserToFirestore(user).catch((err) => console.warn('Save user in cloud notice:', err));
  };

  const deleteUser = (userId: string) => {
    if (!requireAdminAuth('Eliminar Usuario')) return;

    const target = users.find((u) => u.id === userId);
    if (target) {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      deleteUserFromFirestore(userId).catch((err) => console.warn('Delete user in cloud notice:', err));
      addAuditLog('Eliminación de Usuario', target.nombre, `Usuario ${target.nombre} (${target.email}) eliminado`);
    }
  };

  const toggleUserStatus = (userId: string) => {
    if (!requireAdminAuth('Modificar Estado de Usuario')) return;

    const target = users.find((u) => u.id === userId);
    if (target) {
      const updated = { ...target, activo: !target.activo };
      setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      saveUserToFirestore(updated).catch((err) => console.warn('Toggle user status notice:', err));
      addAuditLog('Modificación de Usuario', target.nombre, `Estado cambiado a: ${updated.activo ? 'Activo' : 'Inactivo'}`);
    }
  };

  const importFromExcel = async (data: {
    products: Producto[];
    inventory: InsumoInventario[];
    categories?: Categoria[];
    replaceExisting?: boolean;
  }) => {
    if (!requireAdminAuth('Importar desde Excel')) return;

    try {
      if (data.replaceExisting) {
        setProducts(data.products);
        setInventory(data.inventory);
        if (data.categories && data.categories.length > 0) {
          setCategories(data.categories);
        }
      } else {
        // Merge without duplicate IDs or names
        setProducts((prev) => {
          const prevNames = new Set(prev.map((p) => p.nombre.toLowerCase().trim()));
          const newOnes = data.products.filter((p) => !prevNames.has(p.nombre.toLowerCase().trim()));
          return [...prev, ...newOnes];
        });

        setInventory((prev) => {
          const prevNames = new Set(prev.map((i) => i.nombre.toLowerCase().trim()));
          const newOnes = data.inventory.filter((i) => !prevNames.has(i.nombre.toLowerCase().trim()));
          return [...prev, ...newOnes];
        });

        if (data.categories && data.categories.length > 0) {
          setCategories((prev) => {
            const prevIds = new Set(prev.map((c) => c.id));
            const newCats = data.categories!.filter((c) => !prevIds.has(c.id));
            return [...prev, ...newCats];
          });
        }
      }

      // Sync batch to Firestore database
      await batchImportExcelDataToFirestore({
        products: data.products,
        inventory: data.inventory,
        categories: data.categories,
      });

      addAuditLog(
        'Importación de Excel',
        'Catálogo e Inventario',
        `Importados ${data.products.length} productos con recetas y ${data.inventory.length} insumos de inventario sincronizados en Firestore.`
      );
    } catch (err) {
      console.error('Error importing excel to cloud:', err);
      throw err;
    }
  };

  const syncDatabaseToCloud = async () => {
    if (!requireAdminAuth('Sincronización a Base de Datos')) return;

    await syncAllToFirestore({
      businessConfig,
      categories,
      products,
      additionals,
      inventory,
      movements: inventoryMovements,
      users,
      orders,
      auditLogs,
    });
    addAuditLog(
      'Sincronización a Base de Datos',
      'Firebase Firestore',
      `Sincronizados ${products.length} platos con recetas de escandallo y ${inventory.length} materias primas directamente en Firestore.`
    );
  };

  const resetAllData = () => {
    if (!requireAdminAuth('Restablecimiento General')) return;

    setBusinessConfig(INITIAL_BUSINESS_CONFIG);
    setProducts(INITIAL_PRODUCTS);
    setCategories(INITIAL_CATEGORIES);
    setAdditionals(INITIAL_ADDITIONALS);
    setCart([]);
    setOrders([]);
    setInventory(INITIAL_INVENTORY);
    setInventoryMovements(INITIAL_MOVEMENTS);
    setUsers(INITIAL_USERS);
    setCurrentUser(null);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    localStorage.clear();
  };

  // Consulta ligera de un pedido individual (usado por clientes para rastreo en tiempo real)
  const fetchOrderByCode = async (code: string): Promise<Pedido | null> => {
    if (!code || !code.trim()) return null;
    const clean = code.trim().toLowerCase();
    const local = orders.find((o) => o.codigoPedido.toLowerCase() === clean);
    if (local) return local;
    return await getOrderByCode(code);
  };

  return (
    <AppContext.Provider
      value={{
        products: productsWithPromotions,
        categories,
        additionals,
        saveAdditional,
        deleteAdditional,
        syncAdditionalPricesWithProducts,
        businessConfig,
        isBusinessOpen,
        businessStatusMessage,
        businessNextOpening,
        businessScheduleToday,
        updateBusinessConfig,
        toggleManualBusinessOpen,
        setBusinessOperationMode,

        fetchOrderByCode,

        promotions,
        savePromotion,
        deletePromotion,
        togglePromotionStatus,

        costAlerts,
        acceptCostAlert,
        dismissCostAlert,
        checkCostImpactAndSuggestPrices,

        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        cartSubtotal,
        cartTotal,

        orders,
        createOrder,
        createManualOrder,
        updateOrderStatus,
        updateOrder,
        deleteOrder,
        clearAllOrders,

        saveProduct,
        deleteProduct,
        toggleProductStatus,
        saveCategory,
        deleteCategory,

        inventory,
        inventoryMovements,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        registerInventoryMovement,

        currentUser,
        users,
        login,
        logout,
        saveUser,
        deleteUser,
        toggleUserStatus,

        auditLogs,
        addAuditLog,

        currentView,
        setCurrentView,

        theme,
        toggleTheme,
        setTheme,

        newOrderAlert,
        dismissNewOrderAlert,
        resetAllData,
        importFromExcel,
        syncDatabaseToCloud,

        isCloudConnected,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
