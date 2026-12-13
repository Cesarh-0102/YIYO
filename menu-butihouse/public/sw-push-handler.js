// Service Worker Web Push Notification Handler for Buti House

self.addEventListener('push', function (event) {
  if (!event.data) return;

  try {
    const payload = event.data.json();
    const title = payload.title || '🔔 ¡Nuevo Pedido en Buti House!';
    const options = {
      body: payload.body || 'Tienes una nueva comanda pendiente en cocina.',
      icon: payload.icon || '/images/logobutihouse.jpeg',
      badge: payload.badge || '/images/logobutihouse.jpeg',
      image: payload.image || undefined,
      tag: payload.tag || 'order-notification',
      data: payload.data || { url: '/' },
      vibrate: [300, 100, 400, 100, 400, 100, 500],
      requireInteraction: true,
      actions: [
        { action: 'open_order', title: '👀 Ver Comanda' },
        { action: 'close', title: 'Cerrar' }
      ]
    };

    event.waitUntil(
      self.registration.showNotification(title, options)
    );
  } catch (err) {
    const text = event.data.text();
    event.waitUntil(
      self.registration.showNotification('🔔 ¡Nuevo Pedido en Buti House!', {
        body: text || 'Nuevo pedido pendiente en cocina.',
        icon: '/images/logobutihouse.jpeg',
        badge: '/images/logobutihouse.jpeg',
        vibrate: [300, 100, 400, 100, 400],
        requireInteraction: true,
      })
    );
  }
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();

  if (event.action === 'close') {
    return;
  }

  const targetUrl = (event.notification.data && event.notification.data.url) ? event.notification.data.url : '/';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
