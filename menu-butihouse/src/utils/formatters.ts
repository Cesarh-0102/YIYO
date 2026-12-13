import { ConfiguracionNegocio, Pedido } from '../types';

/**
 * Formatea un valor numérico a pesos colombianos (COP).
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Genera un código único alfanumérico para el pedido.
 */
export function generateOrderCode(): string {
  const randomNum = Math.floor(1000 + Math.random() * 9000);
  return `#PED-${randomNum}`;
}

/**
 * Formatea una hora en formato militar "11:30" o "22:00" a formato amigable "11:30 AM" o "10:00 PM".
 */
export function formatTime12h(timeStr?: string): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  let h = parseInt(hStr, 10);
  if (isNaN(h)) return timeStr;
  const m = mStr ? mStr.padStart(2, '0') : '00';
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  h = h === 0 ? 12 : h;
  return `${h}:${m} ${ampm}`;
}

/**
 * Convierte una cadena de hora "HH:MM" a minutos totales del día (0 a 1439).
 */
export function parseTimeToMinutes(timeStr?: string): number {
  if (!timeStr) return 0;
  const parts = timeStr.split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1], 10) || 0;
  return (h % 24) * 60 + (m % 60);
}

/**
 * Obtiene la hora y día actual con precisión según la zona horaria del restaurante (por defecto America/Bogota).
 */
export function getNowInTimeZone(timeZone = 'America/Bogota'): {
  dayOfWeek: number; // 0: Domingo, 1: Lunes, 2: Martes, 3: Miércoles, 4: Jueves, 5: Viernes, 6: Sábado
  hours: number;
  minutes: number;
  totalMinutes: number;
  formattedTime: string;
} {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const parts = formatter.formatToParts(now);
    let weekdayStr = '';
    let hour = 0;
    let min = 0;
    for (const p of parts) {
      if (p.type === 'weekday') weekdayStr = p.value;
      if (p.type === 'hour') hour = parseInt(p.value, 10);
      if (p.type === 'minute') min = parseInt(p.value, 10);
    }
    const dayMap: Record<string, number> = {
      Sun: 0,
      Mon: 1,
      Tue: 2,
      Wed: 3,
      Thu: 4,
      Fri: 5,
      Sat: 6,
    };
    const dayOfWeek = dayMap[weekdayStr] !== undefined ? dayMap[weekdayStr] : now.getDay();
    const safeHour = hour % 24;
    return {
      dayOfWeek,
      hours: safeHour,
      minutes: min,
      totalMinutes: safeHour * 60 + min,
      formattedTime: `${String(safeHour).padStart(2, '0')}:${String(min).padStart(2, '0')}`,
    };
  } catch {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    return {
      dayOfWeek: now.getDay(),
      hours: h,
      minutes: m,
      totalMinutes: h * 60 + m,
      formattedTime: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
    };
  }
}

/**
 * Comprueba si el negocio está abierto según los horarios de atención y el switch manual.
 * Soporta días activos/inactivos, turnos normales, turnos que pasan de medianoche, y modos forzados.
 */
export function checkBusinessOpenStatus(config?: ConfiguracionNegocio): {
  isOpen: boolean;
  reason?: string;
  scheduleToday?: string;
  nextOpening?: string;
  currentDayName?: string;
  currentTimeFormatted?: string;
} {
  if (!config) {
    return { isOpen: true };
  }

  const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const nowInfo = getNowInTimeZone(config.zonaHoraria || 'America/Bogota');
  const currentDayIndex = nowInfo.dayOfWeek;
  const currentMinutes = nowInfo.totalMinutes;
  const currentDayName = dayNames[currentDayIndex];
  const currentTimeFormatted = formatTime12h(nowInfo.formattedTime);

  const scheduleToday = config.horarioSemanal?.find((h) => h.diaSemana === currentDayIndex);
  const scheduleTodayStr = scheduleToday && scheduleToday.activo
    ? `${formatTime12h(scheduleToday.horaApertura)} - ${formatTime12h(scheduleToday.horaCierre)}`
    : 'Cerrado hoy';

  // 1. Control manual explícito
  if (
    config.modoOperacion === 'forzar_cerrado' ||
    (config.abiertoManual === false && config.modoOperacion !== 'forzar_abierto')
  ) {
    return {
      isOpen: false,
      reason: 'El restaurante se encuentra temporalmente en pausa por alta demanda, descanso o mantenimiento.',
      scheduleToday: scheduleTodayStr,
      nextOpening: 'Apertura manual por administración',
      currentDayName,
      currentTimeFormatted,
    };
  }

  if (config.modoOperacion === 'forzar_abierto') {
    return {
      isOpen: true,
      reason: 'Atención habilitada (abierto manualmente).',
      scheduleToday: scheduleTodayStr,
      nextOpening: undefined,
      currentDayName,
      currentTimeFormatted,
    };
  }

  // 2. Modo automático: si no hay horarios configurados, abierto por defecto
  if (!config.horarioSemanal || config.horarioSemanal.length === 0) {
    return {
      isOpen: true,
      scheduleToday: 'Horario continuo',
      nextOpening: undefined,
      currentDayName,
      currentTimeFormatted,
    };
  }

  // Helper para calcular la próxima apertura
  const findNextOpening = (): string => {
    // Si hoy está activo pero aún no ha abierto
    if (scheduleToday && scheduleToday.activo) {
      const openM = parseTimeToMinutes(scheduleToday.horaApertura);
      if (currentMinutes < openM) {
        return `Hoy a las ${formatTime12h(scheduleToday.horaApertura)}`;
      }
    }
    // Buscar en los próximos 7 días
    for (let offset = 1; offset <= 7; offset++) {
      const targetDay = (currentDayIndex + offset) % 7;
      const sched = config.horarioSemanal?.find((h) => h.diaSemana === targetDay && h.activo);
      if (sched) {
        const dayLabel = offset === 1 ? 'Mañana' : dayNames[targetDay];
        return `${dayLabel} a las ${formatTime12h(sched.horaApertura)}`;
      }
    }
    return 'Próximamente';
  };

  const nextOpening = findNextOpening();

  // Comprobar turno de hoy
  let isCurrentlyOpen = false;
  let closeTimeToday = '';

  if (scheduleToday && scheduleToday.activo) {
    const openM = parseTimeToMinutes(scheduleToday.horaApertura);
    const closeM = parseTimeToMinutes(scheduleToday.horaCierre);

    if (openM <= closeM) {
      // Turno normal diurno/nocturno sin pasar medianoche (ej: 11:30 a 22:30)
      if (currentMinutes >= openM && currentMinutes < closeM) {
        isCurrentlyOpen = true;
        closeTimeToday = formatTime12h(scheduleToday.horaCierre);
      }
    } else {
      // Turno que pasa la medianoche (ej: 18:00 a 02:00)
      if (currentMinutes >= openM) {
        isCurrentlyOpen = true;
        closeTimeToday = formatTime12h(scheduleToday.horaCierre);
      }
    }
  }

  // Comprobar si estamos en la madrugada de un turno de ayer que cruzó medianoche
  if (!isCurrentlyOpen) {
    const yesterdayIndex = (currentDayIndex + 6) % 7;
    const yesterdaySched = config.horarioSemanal?.find((h) => h.diaSemana === yesterdayIndex);
    if (yesterdaySched && yesterdaySched.activo) {
      const yOpenM = parseTimeToMinutes(yesterdaySched.horaApertura);
      const yCloseM = parseTimeToMinutes(yesterdaySched.horaCierre);
      if (yOpenM > yCloseM && currentMinutes < yCloseM) {
        isCurrentlyOpen = true;
        closeTimeToday = formatTime12h(yesterdaySched.horaCierre);
      }
    }
  }

  // Si está abierto
  if (isCurrentlyOpen) {
    return {
      isOpen: true,
      reason: `Abierto ahora hasta las ${closeTimeToday}`,
      scheduleToday: scheduleTodayStr,
      nextOpening: undefined,
      currentDayName,
      currentTimeFormatted,
    };
  }

  // Si está cerrado, armar mensaje claro y empático
  let reason = '';
  if (!scheduleToday || !scheduleToday.activo) {
    reason = `Hoy ${currentDayName} no tenemos servicio de atención. Nuestro próximo horario es el ${nextOpening}.`;
  } else {
    const openM = parseTimeToMinutes(scheduleToday.horaApertura);
    if (currentMinutes < openM) {
      reason = `Hoy ${currentDayName} abrimos a las ${formatTime12h(scheduleToday.horaApertura)}. Horario de hoy: ${scheduleTodayStr}.`;
    } else {
      reason = `Por hoy hemos finalizado el servicio de cocina. Nuestro próximo horario es el ${nextOpening}.`;
    }
  }

  return {
    isOpen: false,
    reason,
    scheduleToday: scheduleTodayStr,
    nextOpening,
    currentDayName,
    currentTimeFormatted,
  };
}

/**
 * Construye el mensaje estructurado de WhatsApp y retorna el enlace click-to-chat.
 */
export function buildWhatsAppLink(
  phone: string,
  order: Pedido,
  businessName: string
): string {
  // Limpiar número telefónico a solo dígitos con fallback seguro
  const safePhone = phone || '573001234567';
  const cleanPhone = safePhone.replace(/[^0-9]/g, '') || '573001234567';
  const safeBusinessName = businessName || 'Buti House';

  if (!order) {
    return `https://wa.me/${cleanPhone}`;
  }

  const deliveryTypeLabel =
    order.tipoEntrega === 'domicilio'
      ? '🛵 Domicilio'
      : '🏪 Recoger en local';

  const paymentLabel =
    order.metodoPago === 'efectivo'
      ? '💵 Efectivo contra entrega'
      : `📲 Transferencia (${order.canalTransferencia?.toUpperCase() || 'Nequi / Llave'})`;

  // Construir desglose de items
  const itemsText = (order.items || [])
    .map((item, idx) => {
      let text = `${idx + 1}. *${item.nombreProducto || 'Plato'}* x${item.cantidad || 1} - ${formatCurrency(item.subtotal || 0)}`;
      if (item.adicionales && item.adicionales.length > 0) {
        const adiList = item.adicionales
          .filter(Boolean)
          .map((a) => {
            const qty = a.cantidad && a.cantidad > 1 ? ` (x${a.cantidad})` : '';
            const totalAdiPrice = (Number(a.precio) || 0) * (a.cantidad || 1);
            return `${a.nombre}${qty} (+${formatCurrency(totalAdiPrice)})`;
          })
          .join(', ');
        if (adiList) {
          text += `\n   ➕ _Adicionales:_ ${adiList}`;
        }
      }
      if (item.observaciones) {
        text += `\n   📝 _Nota:_ ${item.observaciones}`;
      }
      return text;
    })
    .join('\n\n');

  const clienteNombre = order.cliente?.nombreCompleto || 'Cliente';
  const clienteTelefono = order.cliente?.telefono || '';
  const clienteEmail = order.cliente?.email || '';
  const clienteDireccion = order.cliente?.direccion || '';

  const messageLines = [
    `👋 *¡Hola ${safeBusinessName}!*`,
    `Acabo de realizar un nuevo pedido desde la web.`,
    ``,
    `🔖 *Código de Pedido:* ${order.codigoPedido || '#PED'}`,
    `👤 *Cliente:* ${clienteNombre}`,
    ...(clienteTelefono ? [`📞 *Teléfono:* ${clienteTelefono}`] : []),
    ...(clienteEmail && clienteEmail !== 'cliente@whatsapp.com' && clienteEmail !== 'No especificado'
      ? [`📧 *Email:* ${clienteEmail}`]
      : []),
    ...(order.tipoEntrega === 'domicilio' && clienteDireccion
      ? [`📍 *Dirección de Entrega:* ${clienteDireccion}`]
      : []),
    `📦 *Tipo de Entrega:* ${deliveryTypeLabel}`,
    `💳 *Método de Pago:* ${paymentLabel}`,
    ...(order.metodoPago === 'efectivo' && order.pagaCon
      ? [
          `💵 *Paga con:* ${formatCurrency(order.pagaCon)}`,
          `🔄 *Cambio / Vueltas:* ${formatCurrency(order.cambio || 0)}`,
        ]
      : []),
    ``,
    `🍽️ *DETALLE DEL PEDIDO:*`,
    itemsText || '1x Pedido registrado',
    ``,
    `--------------------------`,
    `Subtotal: ${formatCurrency(order.subtotal || 0)}`,
    ...(order.tipoEntrega === 'domicilio'
      ? [`Costo de Envío: ${formatCurrency(order.costoEnvio || 0)}`]
      : []),
    `*TOTAL A PAGAR:* ${formatCurrency(order.total || 0)}`,
    `--------------------------`,
    ...(order.notasCliente ? [`💬 *Comentarios adicionales:* ${order.notasCliente}`, ``] : []),
    `🙏 _Quedo atento a la confirmación de mi pedido. ¡Muchas gracias!_`,
  ];

  const fullMessage = messageLines.join('\n');
  const encodedMessage = encodeURIComponent(fullMessage);

  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}
