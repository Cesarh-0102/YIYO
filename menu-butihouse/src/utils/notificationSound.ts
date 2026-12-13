// Sound and Browser Desktop / Mobile Push Notifications utility for Restaurant Orders

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!sharedAudioCtx) {
      const AudioCtxClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        sharedAudioCtx = new AudioCtxClass();
      }
    }
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

// Automatically resume/unlock AudioContext on user interaction so sounds play reliably
if (typeof window !== 'undefined') {
  const unlockAudio = () => {
    if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }
  };
  window.addEventListener('click', unlockAudio, { passive: true });
  window.addEventListener('keydown', unlockAudio, { passive: true });
  window.addEventListener('touchstart', unlockAudio, { passive: true });
}

const SOUND_PREF_KEY = 'admin_order_sound_enabled';
const SOUND_TYPE_KEY = 'admin_order_sound_type';
const SOUND_VOLUME_KEY = 'admin_order_sound_volume';

export type SoundType = 'clasico' | 'moderno' | 'suave';

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const pref = localStorage.getItem(SOUND_PREF_KEY);
  return pref === null ? true : pref === 'true';
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SOUND_PREF_KEY, String(enabled));
}

export function getSoundType(): SoundType {
  if (typeof window === 'undefined') return 'clasico';
  const type = localStorage.getItem(SOUND_TYPE_KEY) as SoundType;
  return type && ['clasico', 'moderno', 'suave'].includes(type) ? type : 'clasico';
}

export function setSoundType(type: SoundType): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SOUND_TYPE_KEY, type);
}

export function getSoundVolume(): number {
  if (typeof window === 'undefined') return 0.8;
  const vol = localStorage.getItem(SOUND_VOLUME_KEY);
  return vol ? Math.min(1, Math.max(0.1, parseFloat(vol))) : 0.8;
}

export function setSoundVolume(vol: number): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(SOUND_VOLUME_KEY, String(vol));
}

/**
 * Plays a bright, clear restaurant kitchen chime.
 */
export function playNewOrderChime(customType?: SoundType): void {
  if (!isSoundEnabled()) return;

  // Trigger mobile vibration if supported
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([300, 100, 400, 100, 400]);
    } catch {
      // Ignore vibration errors
    }
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const soundType = customType || getSoundType();
    const volume = getSoundVolume();

    if (soundType === 'moderno') {
      // Modern electronic ping (two quick high-pitch chime tones)
      const tones = [
        { freq: 880, time: 0, dur: 0.15, gain: 0.35 * volume },
        { freq: 1318.5, time: 0.12, dur: 0.45, gain: 0.45 * volume },
      ];
      tones.forEach(({ freq, time, dur, gain: maxGain }) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + time);
        gainNode.gain.setValueAtTime(0, now + time);
        gainNode.gain.linearRampToValueAtTime(maxGain, now + time + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + time + dur);
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start(now + time);
        osc.stop(now + time + dur);
      });
    } else if (soundType === 'suave') {
      // Gentle soft warm chime
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.2); // E5
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.4 * volume, now + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
    } else {
      // Clásico: Harmonic bell sequence: F5 (698.46 Hz) -> A5 (880 Hz) -> C6 (1046.5 Hz)
      const tones = [
        { freq: 698.46, time: 0, dur: 0.35, gain: 0.4 * volume },
        { freq: 880.0, time: 0.12, dur: 0.5, gain: 0.45 * volume },
        { freq: 1046.5, time: 0.26, dur: 0.85, gain: 0.5 * volume },
      ];

      tones.forEach(({ freq, time, dur, gain: maxGain }) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + time);
        gainNode.gain.setValueAtTime(0, now + time);
        gainNode.gain.linearRampToValueAtTime(maxGain, now + time + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + time + dur);
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.start(now + time);
        osc.stop(now + time + dur);
      });
    }
  } catch (err) {
    console.warn('Audio chime playback notice:', err);
  }
}

/**
 * Requests desktop/mobile push notification permission from the browser.
 */
export async function requestDesktopNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied';
  }
  try {
    const permission = await Notification.requestPermission();
    return permission;
  } catch {
    return 'default';
  }
}

/**
 * Checks if browser notifications are supported and granted.
 */
export function getDesktopNotificationStatus(): 'granted' | 'denied' | 'default' | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

/**
 * Dispatches a native push notification with restaurant order details.
 * Uses Service Worker Registration for background execution and phone vibration!
 */
export async function triggerDesktopNotification(
  codigoPedido: string,
  clienteNombre: string,
  total: number,
  tipoEntrega: string
): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;

  if (Notification.permission === 'granted') {
    const tipoIcon = tipoEntrega.toLowerCase().includes('domicilio') ? '🛵 Domicilio' : '🛍️ Recogida en local';
    const title = `🔔 ¡Nuevo Pedido #${codigoPedido}!`;
    const body = `Cliente: ${clienteNombre}\n${tipoIcon} • Total: $${total.toLocaleString('es-CO')} COP\nHaz clic para ver la comanda en cocina.`;
    const options: NotificationOptions = {
      body,
      icon: '/images/logobutihouse.jpeg',
      badge: '/images/logobutihouse.jpeg',
      tag: `order-${codigoPedido}`,
      requireInteraction: true,
      // Standard mobile phone vibration pattern (vibrate 300ms, pause 100ms, vibrate 400ms...)
      // @ts-expect-error vibrate is part of NotificationOptions on modern mobile browsers
      vibrate: [300, 100, 400, 100, 400],
      data: {
        url: window.location.origin,
        orderId: codigoPedido,
      },
    };

    // Vibrate device directly if API is available
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([300, 100, 400, 100, 400]);
      } catch {
        // Ignore
      }
    }

    // Try dispatching via ServiceWorker registration (Best for background / PWA on Android & iOS)
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready;
        if (registration && typeof registration.showNotification === 'function') {
          await registration.showNotification(title, options);
          return;
        }
      } catch (swErr) {
        console.warn('ServiceWorker showNotification fallback:', swErr);
      }
    }

    // Fallback standard Notification Constructor
    try {
      const notification = new Notification(title, options);
      notification.onclick = () => {
        window.focus();
        notification.close();
      };
    } catch (e) {
      console.warn('Standard notification dispatch error:', e);
    }
  }
}

/**
 * Dispatches an instant test push notification, vibration, and audio chime.
 */
export function triggerTestDesktopNotification(): void {
  playNewOrderChime();
  triggerDesktopNotification(
    'BH-TEST',
    'Cliente de Prueba (Carlos M.)',
    38000,
    'domicilio'
  );
}
