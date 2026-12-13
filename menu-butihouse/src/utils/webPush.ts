// Web Push Client Utility for Restaurant Admin Background Notifications

import { Usuario, Pedido } from '../types';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function isPushSupported(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    if (!reg || !reg.pushManager) return null;
    return await reg.pushManager.getSubscription();
  } catch (err) {
    console.warn('Error checking push subscription:', err);
    return null;
  }
}

/**
 * Subscribes this administrator device to native Web Push notifications.
 * STRICT: Only allowed if user has 'Administrador' or 'Operativo' role.
 */
export async function subscribeAdminToPush(
  currentUser: Usuario
): Promise<{ success: boolean; message: string }> {
  const allowedAdminRoles = ['admin_principal', 'admin_operativo', 'Administrador', 'Operativo', 'admin', 'administrator'];
  if (!currentUser || !allowedAdminRoles.includes(currentUser.rol)) {
    return {
      success: false,
      message: 'Solo administradores y personal de cocina pueden activar notificaciones push.',
    };
  }

  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !('PushManager' in window)) {
    return {
      success: false,
      message: 'Tu navegador no soporta la API de Web Push. Usa Chrome o instala la PWA.',
    };
  }

  try {
    // 1. Request notification permission
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      return {
        success: false,
        message: 'Permiso de notificaciones denegado en tu navegador.',
      };
    }

    // 2. Fetch VAPID public key from backend server
    const vapidRes = await fetch('/api/push/vapid-public-key');
    if (!vapidRes.ok) {
      throw new Error('No se pudo obtener la clave pública VAPID del servidor.');
    }
    const { publicKey } = await vapidRes.json();
    if (!publicKey) {
      throw new Error('Clave VAPID no configurada en el servidor.');
    }

    // 3. Register or get Service Worker
    const registration = await navigator.serviceWorker.ready;
    if (!registration || !registration.pushManager) {
      throw new Error('El Service Worker no está listo o no soporta PushManager.');
    }

    // 4. Subscribe with PushManager
    const applicationServerKey = urlBase64ToUint8Array(publicKey);
    let subscription = await registration.pushManager.getSubscription();

    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        // @ts-expect-error ArrayBuffer typing compatibility
        applicationServerKey,
      });
    }

    // 5. Send subscription to backend server
    const response = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription,
        userRole: currentUser.rol,
        userId: currentUser.id,
        userName: currentUser.nombre,
      }),
    });

    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Error al registrar suscripción en el servidor.');
    }

    localStorage.setItem('butihouse_web_push_active', 'true');
    return {
      success: true,
      message: '✅ ¡Celular vinculado! Recibirás avisos de pedidos con la pantalla apagada o en el bolsillo.',
    };
  } catch (err: any) {
    console.error('Error suscribiendo a Web Push:', err);
    return {
      success: false,
      message: err?.message || 'Error inesperado al activar notificaciones push.',
    };
  }
}

/**
 * Unsubscribes this administrator device from native Web Push notifications.
 */
export async function unsubscribeAdminFromPush(): Promise<{ success: boolean; message: string }> {
  try {
    const subscription = await getActivePushSubscription();
    if (subscription) {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();

      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint }),
      });
    }

    localStorage.removeItem('butihouse_web_push_active');
    return {
      success: true,
      message: 'Dispositivo desvinculado de las notificaciones push.',
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Error al desactivar notificaciones.',
    };
  }
}

/**
 * Broadcasts a Web Push notification to all active admin devices when a customer creates a new order.
 */
export async function broadcastOrderWebPush(order: Pedido): Promise<void> {
  try {
    await fetch('/api/push/broadcast-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order }),
    });
  } catch (err) {
    console.warn('Web push broadcast notice:', err);
  }
}

/**
 * Sends a test push notification to this device.
 */
export async function sendTestWebPush(): Promise<{ success: boolean; message: string }> {
  try {
    const subscription = await getActivePushSubscription();
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription }),
    });
    const data = await res.json();
    return {
      success: res.ok && data.success,
      message: data.message || data.error || 'Prueba enviada.',
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Error enviando prueba.',
    };
  }
}
