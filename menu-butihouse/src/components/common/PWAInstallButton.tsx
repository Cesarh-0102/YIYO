import React, { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { Download, Smartphone, Share, PlusSquare, X, CheckCircle2, Sparkles } from 'lucide-react';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'banner' | 'pill';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  // If already running in standalone mode (already installed), hide
  if (isInstalled) {
    return null;
  }

  // Handle Banner variant
  if (variant === 'banner') {
    if (dismissedBanner) return null;
    if (!isInstallable && !isIOS) return null;

    return (
      <>
        <div className={`p-3.5 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-2xl shadow-lg flex items-center justify-between gap-3 animate-in slide-in-from-top duration-300 ${className}`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-black border border-white/20 shadow-md shrink-0">
              <img
                src="/images/logobutihouse.jpeg"
                alt="Logo Buti House"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div>
              <h4 className="font-black text-xs sm:text-sm leading-tight flex items-center gap-1.5">
                <span>Instalar App de Buti House</span>
                <span className="px-1.5 py-0.5 bg-white/20 text-[10px] rounded-full uppercase">PWA</span>
              </h4>
              <p className="text-[11px] text-white/90">
                Pide más rápido, recibe alertas y acceso directo en tu celular
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isInstallable && (
              <button
                type="button"
                onClick={install}
                className="px-3.5 py-1.5 bg-white text-orange-600 hover:bg-neutral-100 font-black text-xs rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Instalar</span>
              </button>
            )}

            {isIOS && !isInstallable && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="px-3.5 py-1.5 bg-white text-orange-600 hover:bg-neutral-100 font-black text-xs rounded-xl shadow-xs transition-all active:scale-95 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Instalar en iPhone</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setDismissedBanner(true)}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors text-white/80 hover:text-white cursor-pointer"
              title="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Guía iOS */}
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 border border-neutral-100">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-black border border-neutral-200 shadow-xs shrink-0">
                    <img
                      src="/images/logobutihouse.jpeg"
                      alt="Buti House"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-black text-neutral-900 text-sm">Instalar en iPhone / iPad</h3>
                    <p className="text-[10px] text-neutral-500">Agrega el ícono oficial a tu pantalla</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-neutral-600">
                <div className="flex items-start gap-3 p-3 bg-neutral-50 rounded-2xl border border-neutral-100">
                  <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-black text-xs flex items-center justify-center shrink-0">1</span>
                  <p>
                    Toca el botón <strong>Compartir</strong> <Share className="w-3.5 h-3.5 inline mx-1 text-blue-600" /> en la barra inferior de Safari.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-neutral-50 rounded-2xl border border-neutral-100">
                  <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-black text-xs flex items-center justify-center shrink-0">2</span>
                  <p>
                    Desliza hacia abajo y selecciona <strong>"Agregar al inicio"</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-neutral-800" />.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-emerald-50 rounded-2xl border border-emerald-100 text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <p className="font-semibold">
                    ¡Listo! Tendrás el ícono oficial de Buti House en tu pantalla con carga instantánea.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Compact / Pill Button
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-700 hover:to-amber-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer ${className}`}
        title="Instalar App en este dispositivo"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Instalar App</span>
      </button>
    );
  }

  // iOS Safari Compact Button
  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 hover:bg-black text-white rounded-xl text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer ${className}`}
          title="Instalar en iPhone"
        >
          <Smartphone className="w-3.5 h-3.5 text-amber-400" />
          <span>Instalar App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/70 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-4 border border-neutral-100">
              <div className="flex items-center justify-between pb-3 border-b border-neutral-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl overflow-hidden bg-black border border-neutral-200 shadow-xs shrink-0">
                    <img
                      src="/images/logobutihouse.jpeg"
                      alt="Buti House"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <h3 className="font-black text-neutral-900 text-sm">Instalar en iPhone / iPad</h3>
                    <p className="text-[10px] text-neutral-500">Agrega el logo oficial a tu pantalla</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 text-neutral-400 hover:text-neutral-700 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-neutral-600">
                <div className="flex items-start gap-3 p-3 bg-neutral-50 rounded-2xl border border-neutral-100">
                  <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-black text-xs flex items-center justify-center shrink-0">1</span>
                  <p>
                    Toca el botón <strong>Compartir</strong> <Share className="w-3.5 h-3.5 inline mx-1 text-blue-600" /> en la barra inferior de Safari.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-neutral-50 rounded-2xl border border-neutral-100">
                  <span className="w-6 h-6 rounded-full bg-orange-500 text-white font-black text-xs flex items-center justify-center shrink-0">2</span>
                  <p>
                    Desliza hacia abajo y presiona <strong>"Agregar al inicio"</strong> <PlusSquare className="w-3.5 h-3.5 inline mx-1 text-neutral-800" />.
                  </p>
                </div>
                <div className="flex items-start gap-3 p-3 bg-emerald-50 rounded-2xl border border-emerald-100 text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <p className="font-semibold">
                    ¡Listo! Tendrás el acceso directo con el logo oficial de Buti House.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 bg-neutral-900 hover:bg-black text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
