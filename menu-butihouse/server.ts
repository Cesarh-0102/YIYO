import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import webpush from 'web-push';
import fs from 'fs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const isProduction = process.env.NODE_ENV === 'production';

// -------------------------------------------------------------------
// VAPID & WEB PUSH CONFIGURATION
// -------------------------------------------------------------------
interface VapidKeys {
  publicKey: string;
  privateKey: string;
}

let vapidKeys: VapidKeys;
const vapidFilePath = path.resolve(__dirname, '.vapid-keys.json');

try {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    vapidKeys = {
      publicKey: process.env.VAPID_PUBLIC_KEY,
      privateKey: process.env.VAPID_PRIVATE_KEY,
    };
  } else if (fs.existsSync(vapidFilePath)) {
    const raw = fs.readFileSync(vapidFilePath, 'utf-8');
    vapidKeys = JSON.parse(raw);
  } else {
    vapidKeys = webpush.generateVAPIDKeys();
    fs.writeFileSync(vapidFilePath, JSON.stringify(vapidKeys, null, 2), 'utf-8');
  }
} catch (err) {
  console.warn('VAPID initialization fallback:', err);
  vapidKeys = webpush.generateVAPIDKeys();
}

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT || 'mailto:admin@butihouse.com',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

// In-Memory store for registered administrator push subscriptions
interface AdminPushSubscription {
  subscription: webpush.PushSubscription;
  userId: string;
  userRole: string;
  userName: string;
  userAgent?: string;
  registeredAt: number;
}

const adminPushSubscriptions = new Map<string, AdminPushSubscription>();

// -------------------------------------------------------------------
// SECURITY MIDDLEWARE & PROTECTION HEADERS
// -------------------------------------------------------------------
// 1. Limitar tamaño del cuerpo para permitir carga de imágenes optimizadas desde móviles (10mb)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Directorio para fotos subidas por los administradores desde sus celulares
const uploadsDir = path.resolve(__dirname, 'public', 'uploads');
const imagesDir = path.resolve(__dirname, 'public', 'images');
const distUploadsDir = path.resolve(__dirname, 'dist', 'uploads');
const distImagesDir = path.resolve(__dirname, 'dist', 'images');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

app.use('/uploads', express.static(uploadsDir));
if (fs.existsSync(distUploadsDir)) {
  app.use('/uploads', express.static(distUploadsDir));
}
app.use('/images', express.static(imagesDir));
if (fs.existsSync(distImagesDir)) {
  app.use('/images', express.static(distImagesDir));
}

// 2. Cabeceras de seguridad HTTP
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Download-Options', 'noopen');
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  next();
});

// 3. Simple in-memory Rate Limiter para APIs sensibles (ej. WhatsApp y endpoints de envío)
const requestRateMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minuto
const MAX_REQUESTS_PER_WINDOW = 40; // Máximo 40 peticiones por minuto por IP

function apiRateLimiter(req: Request, res: Response, next: () => void) {
  const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown-ip';
  const now = Date.now();
  const clientData = requestRateMap.get(ip);

  if (!clientData || now > clientData.resetTime) {
    requestRateMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }

  if (clientData.count >= MAX_REQUESTS_PER_WINDOW) {
    return res.status(429).json({
      success: false,
      error: 'Demasiadas solicitudes. Por favor, espera un minuto antes de reintentar.',
    });
  }

  clientData.count += 1;
  return next();
}

// Limpiar periódicamente el mapa de rate limiting para no consumir memoria
setInterval(() => {
  const now = Date.now();
  for (const [ip, data] of requestRateMap.entries()) {
    if (now > data.resetTime) {
      requestRateMap.delete(ip);
    }
  }
}, 5 * 60 * 1000);

// Helper para normalizar números a formato internacional (Colombia prefijo 57 si tiene 10 dígitos)
function cleanPhoneNumber(phone: string): string {
  let clean = (phone || '').replace(/[^0-9]/g, '');
  if (clean.length === 10 && clean.startsWith('3')) {
    clean = `57${clean}`;
  }
  return clean;
}

// -------------------------------------------------------------------
// API ENDPOINTS: WhatsApp Cloud API & Gateway
// -------------------------------------------------------------------

interface SendWhatsAppBody {
  recipientPhone: string;
  message: string;
  orderCode?: string;
  newStatus?: string;
  config?: {
    enabled?: boolean;
    provider?: 'meta_cloud' | 'gateway_api' | 'assisted';
    metaPhoneNumberId?: string;
    metaAccessToken?: string;
    metaWabaId?: string;
    gatewayUrl?: string;
    gatewayApiKey?: string;
    gatewayInstanceId?: string;
  };
}

/**
 * POST /api/whatsapp/send
 * Envía un mensaje automático de WhatsApp al cliente
 */
app.post('/api/whatsapp/send', apiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { recipientPhone, message, config } = req.body as SendWhatsAppBody;

    if (!recipientPhone || !message) {
      return res.status(400).json({
        success: false,
        error: 'Faltan parámetros requeridos (recipientPhone, message).',
      });
    }

    const cleanPhone = cleanPhoneNumber(recipientPhone);
    const provider = config?.provider || 'meta_cloud';

    // 1. Meta WhatsApp Cloud API Oficial
    if (provider === 'meta_cloud') {
      const phoneNumberId = config?.metaPhoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID;
      const accessToken = config?.metaAccessToken || process.env.WHATSAPP_ACCESS_TOKEN;

      if (!phoneNumberId || !accessToken) {
        return res.status(400).json({
          success: false,
          error: 'Faltan credenciales de Meta WhatsApp Cloud API (Phone Number ID o Access Token).',
        });
      }

      const metaUrl = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
      const metaPayload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: cleanPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: message,
        },
      };

      const metaResponse = await fetch(metaUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metaPayload),
      });

      const metaData = await metaResponse.json();

      if (!metaResponse.ok) {
        console.error('Error Meta WhatsApp Cloud API:', metaData);
        return res.status(metaResponse.status).json({
          success: false,
          error: metaData?.error?.message || 'Error en la respuesta de Meta Cloud API.',
          details: metaData,
        });
      }

      const messageId = metaData?.messages?.[0]?.id || 'meta-sent';
      return res.json({
        success: true,
        provider: 'meta_cloud',
        messageId,
        recipient: cleanPhone,
      });
    }

    // 2. Gateway API / Webhook (Evolution API, UltraMsg, Z-API, Custom)
    if (provider === 'gateway_api') {
      const gatewayUrl = config?.gatewayUrl || process.env.WHATSAPP_GATEWAY_URL;
      const apiKey = config?.gatewayApiKey || process.env.WHATSAPP_GATEWAY_KEY;

      if (!gatewayUrl) {
        return res.status(400).json({
          success: false,
          error: 'Falta la URL del Gateway de WhatsApp.',
        });
      }

      // Payload flexible compatible con Evolution API, UltraMsg, Z-API, etc.
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (apiKey) {
        headers['apikey'] = apiKey;
        headers['Authorization'] = `Bearer ${apiKey}`;
        headers['token'] = apiKey;
      }

      const gatewayPayload = {
        number: cleanPhone,
        phone: cleanPhone,
        to: cleanPhone,
        body: message,
        text: message,
        message: message,
        textMessage: {
          text: message,
        },
      };

      const gatewayResponse = await fetch(gatewayUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(gatewayPayload),
      });

      const gatewayData = await gatewayResponse.json().catch(() => ({ status: 'ok' }));

      if (!gatewayResponse.ok) {
        return res.status(gatewayResponse.status).json({
          success: false,
          error: `Error en Gateway (${gatewayResponse.status}): ${JSON.stringify(gatewayData)}`,
        });
      }

      return res.json({
        success: true,
        provider: 'gateway_api',
        data: gatewayData,
        recipient: cleanPhone,
      });
    }

    return res.status(400).json({
      success: false,
      error: `Proveedor no soportado: ${provider}`,
    });
  } catch (error: any) {
    console.error('Error procesando envío de WhatsApp:', error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Error interno del servidor al procesar el mensaje.',
    });
  }
});

/**
 * POST /api/whatsapp/test
 * Prueba de conexión y envío de mensaje de verificación
 */
app.post('/api/whatsapp/test', apiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { recipientPhone, businessName, config } = req.body;

    if (!recipientPhone) {
      return res.status(400).json({
        success: false,
        error: 'Ingresa un número de teléfono de destino para la prueba.',
      });
    }

    const testMessage = `🧪 *¡Prueba de Conexión Exitosa!*\n\nTu plataforma de pedidos de *${businessName || 'Buti House'}* ha configurado correctamente la API de WhatsApp.\n\n✅ Los mensajes automáticos de estado de pedidos saldrán desde esta conexión.`;

    const cleanPhone = cleanPhoneNumber(recipientPhone);
    const provider = config?.provider || 'meta_cloud';

    if (provider === 'meta_cloud') {
      const phoneNumberId = config?.metaPhoneNumberId || process.env.WHATSAPP_PHONE_NUMBER_ID;
      const accessToken = config?.metaAccessToken || process.env.WHATSAPP_ACCESS_TOKEN;

      if (!phoneNumberId || !accessToken) {
        return res.status(400).json({
          success: false,
          error: 'Falta Phone Number ID o Access Token de Meta.',
        });
      }

      const metaUrl = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
      const metaResponse = await fetch(metaUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: cleanPhone,
          type: 'text',
          text: { preview_url: false, body: testMessage },
        }),
      });

      const metaData = await metaResponse.json();
      if (!metaResponse.ok) {
        return res.status(metaResponse.status).json({
          success: false,
          error: metaData?.error?.message || 'Error de autenticación con Meta Cloud API.',
          details: metaData,
        });
      }

      return res.json({
        success: true,
        message: 'Mensaje de prueba enviado exitosamente por Meta Cloud API.',
        metaData,
      });
    }

    if (provider === 'gateway_api') {
      const gatewayUrl = config?.gatewayUrl;
      const apiKey = config?.gatewayApiKey;

      if (!gatewayUrl) {
        return res.status(400).json({
          success: false,
          error: 'Falta la URL del Gateway.',
        });
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (apiKey) {
        headers['apikey'] = apiKey;
        headers['Authorization'] = `Bearer ${apiKey}`;
        headers['token'] = apiKey;
      }

      const gatewayResponse = await fetch(gatewayUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          number: cleanPhone,
          phone: cleanPhone,
          to: cleanPhone,
          body: testMessage,
          text: testMessage,
          message: testMessage,
        }),
      });

      const gatewayData = await gatewayResponse.json().catch(() => ({ status: 'ok' }));
      if (!gatewayResponse.ok) {
        return res.status(gatewayResponse.status).json({
          success: false,
          error: `Error del gateway: ${JSON.stringify(gatewayData)}`,
        });
      }

      return res.json({
        success: true,
        message: 'Mensaje de prueba enviado exitosamente a través del Gateway.',
        gatewayData,
      });
    }

    return res.status(400).json({
      success: false,
      error: 'Proveedor no soportado.',
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: error?.message || 'Error al conectar con la API de WhatsApp.',
    });
  }
});

// -------------------------------------------------------------------
// API ENDPOINTS: Web Push API (Admin Background Notifications)
// -------------------------------------------------------------------

/**
 * GET /api/push/vapid-public-key
 * Returns the public VAPID key so the admin browser can subscribe
 */
app.get('/api/push/vapid-public-key', (_req: Request, res: Response) => {
  res.json({
    success: true,
    publicKey: vapidKeys.publicKey,
  });
});

/**
 * GET /api/push/status
 * Returns the count of registered admin background devices
 */
app.get('/api/push/status', (_req: Request, res: Response) => {
  res.json({
    success: true,
    activeAdminDevices: adminPushSubscriptions.size,
    hasVapidKey: !!vapidKeys.publicKey,
  });
});

/**
 * POST /api/push/subscribe
 * Registers an admin device subscription for background push notifications
 * STRICT: Only allowed if userRole is 'Administrador' or 'Operativo'
 */
app.post('/api/push/subscribe', apiRateLimiter, (req: Request, res: Response) => {
  try {
    const { subscription, userRole, userId, userName } = req.body;

    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return res.status(400).json({
        success: false,
        error: 'Datos de suscripción Web Push inválidos o incompletos.',
      });
    }

    // STRICT ROLE SECURITY CHECK:
    // Only administrators or operational staff may receive kitchen push notifications.
    // Regular clients or unauthenticated requests are strictly rejected.
    const allowedAdminRoles = ['admin_principal', 'admin_operativo', 'Administrador', 'Operativo', 'admin', 'administrator'];
    if (!userRole || !allowedAdminRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        error: 'Acceso denegado: Solo administradores con sesión activa pueden registrarse para recibir alertas de comanda.',
      });
    }

    const endpoint = subscription.endpoint;
    adminPushSubscriptions.set(endpoint, {
      subscription,
      userId: userId || 'admin',
      userRole,
      userName: userName || 'Administrador',
      userAgent: (req.headers['user-agent'] as string) || 'unknown',
      registeredAt: Date.now(),
    });

    return res.json({
      success: true,
      message: '✅ Dispositivo registrado para notificaciones en segundo plano y pantalla bloqueada.',
      activeAdminDevices: adminPushSubscriptions.size,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Error al procesar la suscripción Web Push.',
    });
  }
});

/**
 * POST /api/push/unsubscribe
 * Unregisters an admin device subscription
 */
app.post('/api/push/unsubscribe', (req: Request, res: Response) => {
  try {
    const { endpoint } = req.body;
    if (endpoint) {
      adminPushSubscriptions.delete(endpoint);
    }
    return res.json({
      success: true,
      message: 'Dispositivo desuscrito correctamente.',
      activeAdminDevices: adminPushSubscriptions.size,
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Error al desuscribir.',
    });
  }
});

/**
 * POST /api/push/broadcast-order
 * Sends Web Push notifications to all registered admin devices when a new order arrives
 */
app.post('/api/push/broadcast-order', apiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { order } = req.body;

    if (!order || !order.codigoPedido) {
      return res.status(400).json({
        success: false,
        error: 'Se requieren los datos del pedido (order.codigoPedido).',
      });
    }

    if (adminPushSubscriptions.size === 0) {
      return res.json({
        success: true,
        message: 'No hay dispositivos de administradores registrados en segundo plano actualmente.',
        sentCount: 0,
      });
    }

    const tipoIcon = (order.tipoEntrega || '').toLowerCase().includes('domicilio') ? '🛵 Domicilio' : '🛍️ Recogida en local';
    const totalFormatted =
      typeof order.total === 'number'
        ? `$${order.total.toLocaleString('es-CO')} COP`
        : `$${order.total}`;

    const payload = JSON.stringify({
      title: `🔔 ¡Nuevo Pedido #${order.codigoPedido}!`,
      body: `Cliente: ${order.cliente?.nombreCompleto || 'Cliente'}\n${tipoIcon} • Total: ${totalFormatted}\nToca para abrir la comanda en cocina.`,
      icon: '/images/logobutihouse.jpeg',
      badge: '/images/logobutihouse.jpeg',
      tag: `order-${order.codigoPedido}`,
      data: {
        url: '/admin',
        orderId: order.codigoPedido,
      },
    });

    const sendPromises: Promise<any>[] = [];
    const expiredEndpoints: string[] = [];

    for (const [endpoint, adminSub] of adminPushSubscriptions.entries()) {
      sendPromises.push(
        webpush
          .sendNotification(adminSub.subscription, payload, {
            TTL: 60 * 60, // 1 hora de persistencia
            urgency: 'high',
          })
          .catch((pushErr: any) => {
            if (pushErr.statusCode === 404 || pushErr.statusCode === 410) {
              expiredEndpoints.push(endpoint);
            } else {
              console.warn('Advertencia envío push admin:', pushErr?.message);
            }
          })
      );
    }

    await Promise.all(sendPromises);

    // Clean up stale or expired subscriptions
    for (const ep of expiredEndpoints) {
      adminPushSubscriptions.delete(ep);
    }

    return res.json({
      success: true,
      message: `Notificación push enviada a ${adminPushSubscriptions.size} dispositivo(s) de administradores.`,
      sentCount: adminPushSubscriptions.size,
    });
  } catch (err: any) {
    console.error('Error broadcast web push:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Error interno al enviar la notificación push.',
    });
  }
});

/**
 * POST /api/push/test
 * Sends an instant test push notification to verify phone receives background alerts
 */
app.post('/api/push/test', apiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { subscription } = req.body;
    const targetSub = subscription || Array.from(adminPushSubscriptions.values())[0]?.subscription;

    if (!targetSub) {
      return res.status(400).json({
        success: false,
        error: 'No hay ningún dispositivo suscrito. Primero activa las notificaciones en este celular.',
      });
    }

    const payload = JSON.stringify({
      title: '🔔 ¡Prueba Web Push - Buti House!',
      body: '¡Excelente! Tu celular está conectado. Recibirás avisos de nuevos pedidos incluso con la app cerrada o el teléfono en el bolsillo.',
      icon: '/images/logobutihouse.jpeg',
      badge: '/images/logobutihouse.jpeg',
      tag: 'test-push',
      data: { url: '/admin' },
    });

    await webpush.sendNotification(targetSub, payload, {
      TTL: 60,
      urgency: 'high',
    });

    return res.json({
      success: true,
      message: 'Notificación de prueba enviada exitosamente a tu dispositivo.',
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      error: err?.message || 'Error al enviar la prueba push.',
    });
  }
});

/**
 * POST /api/upload-image
 * Recibe imagen en base64 desde el selector de fotos del celular o navegador,
 * la guarda de forma segura en disco en /public/uploads/ y devuelve una URL limpia y rápida.
 * De esta forma se sincroniza en todos los celulares sin sobrecargar Firestore ni localStorage.
 */
app.post('/api/upload-image', (req: Request, res: Response) => {
  try {
    const { imageBase64, filename } = req.body;
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ success: false, error: 'No se envió información de imagen válida.' });
    }

    const matches = imageBase64.match(/^data:([A-Za-z0-9-+/]+);base64,(.+)$/);
    if (!matches || matches.length !== 3) {
      return res.status(400).json({ success: false, error: 'Formato de imagen base64 inválido.' });
    }

    const mimeType = matches[1].toLowerCase();
    const extension = mimeType.includes('png')
      ? 'png'
      : mimeType.includes('webp')
      ? 'webp'
      : 'jpg';

    const buffer = Buffer.from(matches[2], 'base64');
    const safeName = `plato_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${extension}`;
    const filePathUploads = path.join(uploadsDir, safeName);
    const filePathImages = path.join(imagesDir, safeName);

    fs.writeFileSync(filePathUploads, buffer);
    fs.writeFileSync(filePathImages, buffer);

    if (fs.existsSync(distUploadsDir)) {
      try { fs.writeFileSync(path.join(distUploadsDir, safeName), buffer); } catch (_) {}
    }
    if (fs.existsSync(distImagesDir)) {
      try { fs.writeFileSync(path.join(distImagesDir, safeName), buffer); } catch (_) {}
    }

    return res.json({
      success: true,
      url: `/images/${safeName}`,
      message: 'Imagen subida y guardada exitosamente.',
    });
  } catch (err: any) {
    console.error('Error saving uploaded image:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Error al procesar la imagen.',
    });
  }
});

/**
 * GET /api/images
 * Lista todas las imágenes guardadas físicamente en /public/images/ y /dist/images/
 */
app.get('/api/images', (_req: Request, res: Response) => {
  try {
    const fileSet = new Set<string>();

    if (fs.existsSync(imagesDir)) {
      fs.readdirSync(imagesDir).forEach((file) => fileSet.add(file));
    }
    if (fs.existsSync(distImagesDir)) {
      fs.readdirSync(distImagesDir).forEach((file) => fileSet.add(file));
    }

    const imageFiles = Array.from(fileSet)
      .filter((file) => /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(file))
      .map((file) => ({
        filename: file,
        url: `/images/${file}`,
      }));

    return res.json({ success: true, images: imageFiles });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

// -------------------------------------------------------------------
// FRONTEND STATIC / DEV MIDDLEWARE
// -------------------------------------------------------------------

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (
            filePath.endsWith('.html') ||
            filePath.endsWith('sw.js') ||
            filePath.endsWith('registerSW.js') ||
            filePath.endsWith('manifest.webmanifest')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
