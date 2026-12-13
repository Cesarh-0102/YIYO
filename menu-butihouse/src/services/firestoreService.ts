import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  writeBatch,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  Producto,
  Categoria,
  Adicional,
  ConfiguracionNegocio,
  Pedido,
  InsumoInventario,
  MovimientoInventario,
  Usuario,
  RegistroAuditoria,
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

// Collection References
const PRODUCTS_COL = 'products';
const CATEGORIES_COL = 'categories';
const ADDITIONALS_COL = 'additionals';
const SETTINGS_COL = 'settings';
const ORDERS_COL = 'orders';
const INVENTORY_COL = 'inventory';
const MOVEMENTS_COL = 'inventory_movements';
const USERS_COL = 'users';
const AUDIT_COL = 'audit_logs';
const PROMOTIONS_COL = 'promotions';
const COST_ALERTS_COL = 'cost_alerts';

/**
 * Recursively cleans any object to guarantee no 'undefined' fields are passed to Firestore.
 * Firestore strictly rejects documents with undefined values.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return null as unknown as T;
  }
  if (typeof data !== 'object') {
    return data;
  }
  if (Array.isArray(data)) {
    return data.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  const clean: Record<string, any> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) {
      clean[key] = sanitizeForFirestore(value);
    }
  }
  return clean as T;
}

/**
 * Seeds initial database data if collections are empty.
 */
export async function seedInitialFirestoreData(): Promise<void> {
  try {
    // 0. Si el sistema ya fue inicializado, NO tocar absolutamente nada
    const initRef = doc(db, SETTINGS_COL, 'system_initialized');
    const initSnap = await getDoc(initRef);
    if (initSnap.exists()) {
      return;
    }

    // 1. Business settings
    const settingsRef = doc(db, SETTINGS_COL, 'business_info');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      console.log('Seeding initial business config into Firestore...');
      await setDoc(settingsRef, sanitizeForFirestore(INITIAL_BUSINESS_CONFIG));
    }

    // 2. Categories - ONLY if collection is completely empty
    const categoriesSnap = await getDocs(collection(db, CATEGORIES_COL));
    if (categoriesSnap.empty) {
      console.log('Categories collection empty in Firestore. Seeding initial categories...');
      for (const cat of INITIAL_CATEGORIES) {
        await setDoc(doc(db, CATEGORIES_COL, cat.id), sanitizeForFirestore(cat));
      }
    }

    // 3. Products - ONLY if collection is completely empty
    const productsSnap = await getDocs(collection(db, PRODUCTS_COL));
    if (productsSnap.empty) {
      console.log('Products collection empty in Firestore. Seeding initial products...');
      for (const prod of INITIAL_PRODUCTS) {
        await setDoc(doc(db, PRODUCTS_COL, prod.id), sanitizeForFirestore(prod));
      }
    }

    // 4. Additionals - ONLY if collection is empty
    const additionalsSnap = await getDocs(collection(db, ADDITIONALS_COL));
    if (additionalsSnap.empty) {
      for (const add of INITIAL_ADDITIONALS) {
        await setDoc(doc(db, ADDITIONALS_COL, add.id), sanitizeForFirestore(add));
      }
    }

    // 5. Inventory - ONLY if collection is empty
    const inventorySnap = await getDocs(collection(db, INVENTORY_COL));
    if (inventorySnap.empty) {
      for (const inv of INITIAL_INVENTORY) {
        await setDoc(doc(db, INVENTORY_COL, inv.id), sanitizeForFirestore(inv));
      }
    }

    // 6. Movements - ONLY if collection is empty
    const movementsSnap = await getDocs(collection(db, MOVEMENTS_COL));
    if (movementsSnap.empty) {
      for (const mov of INITIAL_MOVEMENTS) {
        await setDoc(doc(db, MOVEMENTS_COL, mov.id), sanitizeForFirestore(mov));
      }
    }

    // 7. Users - ONLY if collection is empty
    const usersSnap = await getDocs(collection(db, USERS_COL));
    if (usersSnap.empty) {
      for (const usr of INITIAL_USERS) {
        await setDoc(doc(db, USERS_COL, usr.id), sanitizeForFirestore(usr));
      }
    }

    // 8. Orders - Keep empty if empty (no auto-seeding of test orders)
    // 9. Audit Logs - ONLY if collection is empty
    const auditSnap = await getDocs(collection(db, AUDIT_COL));
    if (auditSnap.empty) {
      for (const log of INITIAL_AUDIT_LOGS) {
        await setDoc(doc(db, AUDIT_COL, log.id), sanitizeForFirestore(log));
      }
    }

    // Mark system as initialized permanently
    await setDoc(initRef, {
      initializedAt: new Date().toISOString(),
      status: 'ready',
      version: 3,
    });
  } catch (error) {
    console.warn('Firestore auto-seed notice (will fallback to local cache if offline):', error);
  }
}

// ----------------------------------------------------
// Realtime Subscriptions
// ----------------------------------------------------

export function subscribeToBusinessConfig(callback: (config: ConfiguracionNegocio) => void) {
  const ref = doc(db, SETTINGS_COL, 'business_info');
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        callback(snap.data() as ConfiguracionNegocio);
      }
    },
    (err) => console.warn('Sync business config notice:', err)
  );
}

export function subscribeToProducts(callback: (products: Producto[]) => void) {
  const q = query(collection(db, PRODUCTS_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Producto[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as Producto;
        let img = data.imagenUrl;
        // Auto-reparar enlaces de Unsplash o vacíos al conectarse desde cualquier celular
        if (!img || img.includes('unsplash.com')) {
          const matchInitial = INITIAL_PRODUCTS.find((p) => p.id === d.id);
          img = matchInitial?.imagenUrl || '/images/logobutihouse.jpeg';
        }
        items.push({
          ...data,
          id: data.id || d.id,
          imagenUrl: img,
        });
      });
      items.sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999));
      callback(items);
    },
    (err) => console.warn('Sync products notice:', err)
  );
}

export function subscribeToCategories(callback: (categories: Categoria[]) => void) {
  const q = query(collection(db, CATEGORIES_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Categoria[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as Categoria;
        items.push({
          ...data,
          id: data.id || d.id,
        });
      });
      items.sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999));
      callback(items);
    },
    (err) => console.warn('Sync categories notice:', err)
  );
}

export function subscribeToAdditionals(callback: (additionals: Adicional[]) => void) {
  const q = query(collection(db, ADDITIONALS_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Adicional[] = [];
      snapshot.forEach((d) => {
        const add = d.data() as Adicional;
        let img = add.imagenUrl;
        if (!img || img.includes('unsplash.com')) {
          const matchInitial = INITIAL_ADDITIONALS.find((a) => a.id === d.id);
          img = matchInitial?.imagenUrl || undefined;
        }
        items.push({
          ...add,
          id: add.id || d.id,
          imagenUrl: img,
        });
      });
      callback(items);
    },
    (err) => console.warn('Sync additionals notice:', err)
  );
}

export function subscribeToOrders(callback: (orders: Pedido[]) => void) {
  // Query all documents without strict orderBy to avoid index errors or skipping docs without fechaCreacion
  const q = query(collection(db, ORDERS_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Pedido[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as Pedido;
        items.push({
          ...data,
          id: data.id || d.id,
        });
      });
      // Sort in memory by date descending
      items.sort((a, b) => {
        const timeA = a.fechaCreacion ? new Date(a.fechaCreacion).getTime() : 0;
        const timeB = b.fechaCreacion ? new Date(b.fechaCreacion).getTime() : 0;
        return timeB - timeA;
      });
      callback(items);
    },
    (err) => console.error('Sync orders notice:', err)
  );
}

/**
 * Consulta un pedido individual por su código único (#PED-XXXX).
 * Permite a los clientes rastrear su pedido sin tener que descargar todos los pedidos de la base de datos.
 */
export async function getOrderByCode(codigoPedido: string): Promise<Pedido | null> {
  if (!codigoPedido || !codigoPedido.trim()) return null;
  try {
    const rawCode = codigoPedido.trim();
    const upperCode = rawCode.toUpperCase();
    
    // Consulta directa por código en mayúsculas
    const qUpper = query(collection(db, ORDERS_COL), where('codigoPedido', '==', upperCode));
    const snapUpper = await getDocs(qUpper);
    if (!snapUpper.empty) {
      const docData = snapUpper.docs[0].data() as Pedido;
      return { ...docData, id: docData.id || snapUpper.docs[0].id };
    }

    // Consulta con el código tal como fue ingresado
    if (rawCode !== upperCode) {
      const qRaw = query(collection(db, ORDERS_COL), where('codigoPedido', '==', rawCode));
      const snapRaw = await getDocs(qRaw);
      if (!snapRaw.empty) {
        const docData = snapRaw.docs[0].data() as Pedido;
        return { ...docData, id: docData.id || snapRaw.docs[0].id };
      }
    }

    return null;
  } catch (err) {
    console.warn('Error fetching order by code from Firestore:', err);
    return null;
  }
}

export function subscribeToInventory(callback: (items: InsumoInventario[]) => void) {
  const q = query(collection(db, INVENTORY_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: InsumoInventario[] = [];
      snapshot.forEach((d) => items.push(d.data() as InsumoInventario));
      callback(items);
    },
    (err) => console.warn('Sync inventory notice:', err)
  );
}

export function subscribeToMovements(callback: (movements: MovimientoInventario[]) => void) {
  const q = query(collection(db, MOVEMENTS_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MovimientoInventario[] = [];
      snapshot.forEach((d) => items.push(d.data() as MovimientoInventario));
      items.sort((a, b) => {
        const timeA = a.fecha ? new Date(a.fecha).getTime() : 0;
        const timeB = b.fecha ? new Date(b.fecha).getTime() : 0;
        return timeB - timeA;
      });
      callback(items);
    },
    (err) => console.warn('Sync inventory movements notice:', err)
  );
}

export function subscribeToUsers(callback: (users: Usuario[]) => void) {
  const q = query(collection(db, USERS_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Usuario[] = [];
      snapshot.forEach((d) => items.push(d.data() as Usuario));
      callback(items);
    },
    (err) => console.warn('Sync users notice:', err)
  );
}

export function subscribeToAuditLogs(callback: (logs: RegistroAuditoria[]) => void) {
  const q = query(collection(db, AUDIT_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: RegistroAuditoria[] = [];
      snapshot.forEach((d) => items.push(d.data() as RegistroAuditoria));
      items.sort((a, b) => {
        const timeA = a.fechaHora ? new Date(a.fechaHora).getTime() : 0;
        const timeB = b.fechaHora ? new Date(b.fechaHora).getTime() : 0;
        return timeB - timeA;
      });
      callback(items);
    },
    (err) => console.warn('Sync audit logs notice:', err)
  );
}

export function subscribeToPromotions(callback: (promotions: Promocion[]) => void) {
  const q = query(collection(db, PROMOTIONS_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Promocion[] = [];
      snapshot.forEach((d) => {
        const p = d.data() as Promocion;
        let banner = p.bannerUrl;
        if (banner && banner.includes('unsplash.com')) {
          banner = '/images/portada.webp';
        }
        items.push({
          ...p,
          id: p.id || d.id,
          bannerUrl: banner,
        });
      });
      items.sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
      callback(items);
    },
    (err) => console.warn('Sync promotions notice:', err)
  );
}

export function subscribeToCostAlerts(callback: (alerts: AlertaCostoSugerencia[]) => void) {
  const q = query(collection(db, COST_ALERTS_COL));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: AlertaCostoSugerencia[] = [];
      snapshot.forEach((d) => items.push(d.data() as AlertaCostoSugerencia));
      items.sort((a, b) => {
        const timeA = a.fechaCreacion ? new Date(a.fechaCreacion).getTime() : 0;
        const timeB = b.fechaCreacion ? new Date(b.fechaCreacion).getTime() : 0;
        return timeB - timeA;
      });
      callback(items);
    },
    (err) => console.warn('Sync cost alerts notice:', err)
  );
}

// ----------------------------------------------------
// Firestore Write & Update Operations
// ----------------------------------------------------

export async function saveOrderToFirestore(order: Pedido): Promise<void> {
  const clean = sanitizeForFirestore(order);
  await setDoc(doc(db, ORDERS_COL, order.id), clean);
}

export async function updateOrderStatusInFirestore(orderId: string, status: Pedido['estado']): Promise<void> {
  const ref = doc(db, ORDERS_COL, orderId);
  await updateDoc(ref, {
    estado: status,
    fechaActualizacion: new Date().toISOString(),
  });
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  await deleteDoc(doc(db, ORDERS_COL, orderId));
}

export async function clearAllOrdersFromFirestore(): Promise<void> {
  const snapshot = await getDocs(collection(db, ORDERS_COL));
  if (snapshot.empty) return;
  const batch = writeBatch(db);
  snapshot.forEach((d) => {
    batch.delete(d.ref);
  });
  await batch.commit();
}

export async function deleteInventoryItemFromFirestore(itemId: string): Promise<void> {
  await deleteDoc(doc(db, INVENTORY_COL, itemId));
}

export async function saveProductToFirestore(product: Producto): Promise<void> {
  await setDoc(doc(db, PRODUCTS_COL, product.id), sanitizeForFirestore(product));
}

export async function saveMultipleProductsToFirestore(products: Producto[]): Promise<void> {
  const batchOps = products.map((p) =>
    setDoc(doc(db, PRODUCTS_COL, p.id), sanitizeForFirestore(p))
  );
  await Promise.all(batchOps);
}

export async function deleteProductFromFirestore(productId: string): Promise<void> {
  await deleteDoc(doc(db, PRODUCTS_COL, productId));
}

export async function saveAdditionalToFirestore(additional: Adicional): Promise<void> {
  await setDoc(doc(db, ADDITIONALS_COL, additional.id), sanitizeForFirestore(additional));
}

export async function saveMultipleAdditionalsToFirestore(additionals: Adicional[]): Promise<void> {
  const batchOps = additionals.map((a) =>
    setDoc(doc(db, ADDITIONALS_COL, a.id), sanitizeForFirestore(a))
  );
  await Promise.all(batchOps);
}

export async function deleteAdditionalFromFirestore(additionalId: string): Promise<void> {
  await deleteDoc(doc(db, ADDITIONALS_COL, additionalId));
}

export async function saveCategoryToFirestore(category: Categoria): Promise<void> {
  await setDoc(doc(db, CATEGORIES_COL, category.id), sanitizeForFirestore(category));
}

export async function deleteCategoryFromFirestore(categoryId: string): Promise<void> {
  await deleteDoc(doc(db, CATEGORIES_COL, categoryId));
}

export async function saveBusinessConfigToFirestore(config: ConfiguracionNegocio): Promise<void> {
  await setDoc(doc(db, SETTINGS_COL, 'business_info'), sanitizeForFirestore(config));
}

export async function saveInventoryItemToFirestore(item: InsumoInventario): Promise<void> {
  await setDoc(doc(db, INVENTORY_COL, item.id), sanitizeForFirestore(item));
}

export async function saveMovementToFirestore(movement: MovimientoInventario): Promise<void> {
  await setDoc(doc(db, MOVEMENTS_COL, movement.id), sanitizeForFirestore(movement));
}

export async function saveUserToFirestore(user: Usuario): Promise<void> {
  await setDoc(doc(db, USERS_COL, user.id), sanitizeForFirestore(user));
}

export async function deleteUserFromFirestore(userId: string): Promise<void> {
  await deleteDoc(doc(db, USERS_COL, userId));
}

export async function saveAuditLogToFirestore(log: RegistroAuditoria): Promise<void> {
  await setDoc(doc(db, AUDIT_COL, log.id), sanitizeForFirestore(log));
}

export async function savePromotionToFirestore(promotion: Promocion): Promise<void> {
  await setDoc(doc(db, PROMOTIONS_COL, promotion.id), sanitizeForFirestore(promotion));
}

export async function deletePromotionFromFirestore(promotionId: string): Promise<void> {
  await deleteDoc(doc(db, PROMOTIONS_COL, promotionId));
}

export async function saveCostAlertToFirestore(alert: AlertaCostoSugerencia): Promise<void> {
  await setDoc(doc(db, COST_ALERTS_COL, alert.id), sanitizeForFirestore(alert));
}

export async function deleteCostAlertFromFirestore(alertId: string): Promise<void> {
  await deleteDoc(doc(db, COST_ALERTS_COL, alertId));
}

/**
 * Batch import of products, recipes, and inventory into Firestore
 */
export async function batchImportExcelDataToFirestore(params: {
  products: Producto[];
  inventory: InsumoInventario[];
  categories?: Categoria[];
}): Promise<void> {
  const batch = writeBatch(db);

  if (params.categories) {
    for (const cat of params.categories) {
      batch.set(doc(db, CATEGORIES_COL, cat.id), sanitizeForFirestore(cat));
    }
  }

  for (const prod of params.products) {
    batch.set(doc(db, PRODUCTS_COL, prod.id), sanitizeForFirestore(prod));
  }

  for (const inv of params.inventory) {
    batch.set(doc(db, INVENTORY_COL, inv.id), sanitizeForFirestore(inv));
  }

  await batch.commit();
}

/**
 * Forces synchronization of all current local business data, products, recipes and inventory to Firestore
 */
export async function syncAllToFirestore(params: {
  businessConfig: ConfiguracionNegocio;
  categories: Categoria[];
  products: Producto[];
  additionals: Adicional[];
  inventory: InsumoInventario[];
  movements: MovimientoInventario[];
  users: Usuario[];
  orders: Pedido[];
  auditLogs: RegistroAuditoria[];
}): Promise<void> {
  const batch = writeBatch(db);

  batch.set(doc(db, SETTINGS_COL, 'business_info'), sanitizeForFirestore(params.businessConfig));

  for (const cat of params.categories) {
    batch.set(doc(db, CATEGORIES_COL, cat.id), sanitizeForFirestore(cat));
  }

  for (const prod of params.products) {
    batch.set(doc(db, PRODUCTS_COL, prod.id), sanitizeForFirestore(prod));
  }

  for (const add of params.additionals) {
    batch.set(doc(db, ADDITIONALS_COL, add.id), sanitizeForFirestore(add));
  }

  for (const inv of params.inventory) {
    batch.set(doc(db, INVENTORY_COL, inv.id), sanitizeForFirestore(inv));
  }

  for (const mov of params.movements) {
    batch.set(doc(db, MOVEMENTS_COL, mov.id), sanitizeForFirestore(mov));
  }

  for (const usr of params.users) {
    batch.set(doc(db, USERS_COL, usr.id), sanitizeForFirestore(usr));
  }

  for (const ord of params.orders) {
    batch.set(doc(db, ORDERS_COL, ord.id), sanitizeForFirestore(ord));
  }

  for (const log of params.auditLogs) {
    batch.set(doc(db, AUDIT_COL, log.id), sanitizeForFirestore(log));
  }

  await batch.commit();
}
