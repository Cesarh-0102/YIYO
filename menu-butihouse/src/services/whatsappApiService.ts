import { Pedido, EstadoPedido, WhatsAppApiConfig } from '../types';

export interface WhatsAppSendResult {
  success: boolean;
  messageId?: string;
  error?: string;
  provider?: string;
}

/**
 * Redacta el mensaje estructurado para el cliente según el nuevo estado del pedido.
 */
export function buildStatusMessageForCustomer(
  order: Pedido,
  newStatus: EstadoPedido,
  businessName: string = 'Buti House'
): string {
  const nombre = order.cliente?.nombreCompleto || 'Cliente';
  const codigo = order.codigoPedido || '#PED';
  const direccion =
    order.tipoEntrega === 'domicilio' && order.cliente?.direccion
      ? `\n📍 *Dirección de entrega:* ${order.cliente.direccion}`
      : '';

  switch (newStatus) {
    case 'Confirmado':
      return `👋 *¡Hola ${nombre}!* Tu pedido *${codigo}* ha sido *CONFIRMADO* por el equipo de *${businessName}* ✅.\n\n🍳 Tu pedido ha ingresado a la cola y pronto comenzará a prepararse.`;

    case 'En preparación':
      return `👨‍🍳 *¡Hola ${nombre}!* Tu pedido *${codigo}* ya está *EN PREPARACIÓN* en nuestra cocina 🔥.\n\nNuestros cocineros están preparando todo con los mejores ingredientes.`;

    case 'En camino':
      return `🛵💨 *¡Buenas noticias ${nombre}!* Tu pedido *${codigo}* ya está *EN CAMINO*${direccion}.\n\n¡Por favor mantente atento para recibirlo! 📦`;

    case 'Entregado':
      return `🎉 *¡Pedido Entregado con Éxito!* Hola ${nombre}, tu pedido *${codigo}* figura como entregado. ✨\n\n¡Esperamos que disfrutes mucho tu comida! Gracias por preferir *${businessName}*. 🍽️`;

    case 'Cancelado':
      return `⚠️ *Hola ${nombre}*, te informamos que tu pedido *${codigo}* ha sido *CANCELADO*. Si tienes dudas, puedes responder directamente a este chat.`;

    default:
      return `Hola ${nombre}, el estado de tu pedido *${codigo}* es ahora: *${newStatus}*.`;
  }
}

/**
 * Envía un mensaje de WhatsApp a través del backend (/api/whatsapp/send)
 */
export async function sendWhatsAppNotificationViaApi(
  order: Pedido,
  newStatus: EstadoPedido,
  config: WhatsAppApiConfig,
  businessName: string
): Promise<WhatsAppSendResult> {
  if (!config || !config.enabled || config.provider === 'assisted') {
    return {
      success: false,
      error: 'WhatsApp API no está habilitada o está en modo asistido manual.',
    };
  }

  // Verificar si la notificación para este estado está activada en la configuración
  const shouldNotify =
    (newStatus === 'Confirmado' && config.notifyOnConfirmed) ||
    (newStatus === 'En preparación' && config.notifyOnInPreparation) ||
    (newStatus === 'En camino' && config.notifyOnOnWay) ||
    (newStatus === 'Entregado' && config.notifyOnDelivered) ||
    (newStatus === 'Cancelado' && config.notifyOnCancelled);

  if (!shouldNotify) {
    return {
      success: false,
      error: `Notificación para el estado "${newStatus}" está desactivada en ajustes.`,
    };
  }

  const phone = order.cliente?.telefono;
  if (!phone) {
    return {
      success: false,
      error: 'El pedido no cuenta con número de teléfono del cliente.',
    };
  }

  const message = buildStatusMessageForCustomer(order, newStatus, businessName);

  try {
    const response = await fetch('/api/whatsapp/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipientPhone: phone,
        message,
        orderCode: order.codigoPedido,
        newStatus,
        config,
      }),
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error enviando notificación por WhatsApp API:', error);
    return {
      success: false,
      error: error?.message || 'Error de conexión con el servidor de WhatsApp.',
    };
  }
}

/**
 * Envía un mensaje de prueba para validar credenciales y conexión de la API.
 */
export async function testWhatsAppApiConnection(
  testPhone: string,
  config: WhatsAppApiConfig,
  businessName: string
): Promise<WhatsAppSendResult> {
  try {
    const response = await fetch('/api/whatsapp/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        recipientPhone: testPhone,
        businessName,
        config,
      }),
    });

    const data = await response.json();
    return data;
  } catch (error: any) {
    console.error('Error al probar conexión con WhatsApp API:', error);
    return {
      success: false,
      error: error?.message || 'No se pudo conectar al endpoint de prueba.',
    };
  }
}
