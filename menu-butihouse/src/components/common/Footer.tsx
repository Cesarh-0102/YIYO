import React from 'react';
import { useApp } from '../../context/AppContext';
import { formatTime12h, getNowInTimeZone } from '../../utils/formatters';
import { ButiHouseLogo } from './ButiHouseLogo';
import {
  MapPin,
  Phone,
  Clock,
  CreditCard,
  ShieldCheck,
  Heart,
  MessageCircle,
  Flame,
} from 'lucide-react';

export const Footer: React.FC = () => {
  const { businessConfig, setCurrentView } = useApp();

  return (
    <footer className="bg-neutral-950 text-neutral-300 pt-14 pb-8 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          
          {/* Brand & Mission with Buti House Logo */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-3">
              <ButiHouseLogo size="sm" />
              <div>
                <span className="font-black text-xl text-white tracking-tight leading-none block">
                  Buti <span className="text-orange-500">House</span>
                </span>
                <span className="text-[11px] text-neutral-400 font-semibold tracking-wider uppercase mt-1 block">
                  Sabor a la Brasa
                </span>
              </div>
            </div>
            
            <p className="text-xs text-neutral-400 leading-relaxed">
              Auténticas butifarras soledeñas, asados al carbón y picadas criollas con el inconfundible toque del limón. Tradición, fuego y calidad en cada comanda.
            </p>
            <div className="pt-1">
              <a
                href={`https://wa.me/${businessConfig.telefonoWhatsapp.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-lime-600 hover:bg-lime-500 active:scale-95 text-neutral-950 font-black text-xs shadow-md shadow-lime-600/20 transition-all"
              >
                <MessageCircle className="w-4 h-4 text-neutral-950" />
                <span>Atención por WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Business Hours (RF-09) */}
          <div className="space-y-2 text-xs">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Horarios de Atención</span>
            </h4>
            <div className="space-y-1 text-neutral-400">
              {(() => {
                const currentDay = getNowInTimeZone(businessConfig?.zonaHoraria || 'America/Bogota').dayOfWeek;
                return businessConfig.horarioSemanal.map((h) => {
                  const isToday = h.diaSemana === currentDay;
                  return (
                    <div
                      key={h.diaSemana}
                      className={`flex justify-between py-1 border-b transition-colors ${
                        isToday
                          ? 'border-orange-500/50 text-orange-300 font-semibold'
                          : 'border-neutral-800/60'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span className={isToday ? 'text-orange-400 font-bold' : 'text-neutral-300'}>
                          {h.nombreDia}:
                        </span>
                        {isToday && (
                          <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-orange-600 text-white font-black">
                            Hoy
                          </span>
                        )}
                      </span>
                      <span className={isToday ? 'text-orange-200' : 'text-neutral-400'}>
                        {h.activo
                          ? `${formatTime12h(h.horaApertura)} - ${formatTime12h(h.horaCierre)}`
                          : 'Cerrado'}
                      </span>
                    </div>
                  );
                });
              })()}
            </div>
          </div>

          {/* Location & Delivery (RF-09) */}
          <div className="space-y-2 text-xs">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-orange-400" />
              <span>Ubicación y Domicilios</span>
            </h4>
            <p className="text-neutral-300 font-medium">
              📍 {businessConfig.direccionNegocio || 'Calle 6 sur #15-34 Barrio san francisco'}
            </p>
            <p className="text-neutral-400">
              Tel / WhatsApp: <span className="font-mono text-neutral-200">{businessConfig.telefonoWhatsapp}</span>
            </p>
            <div className="p-2.5 rounded-xl bg-neutral-900 border border-neutral-800 space-y-1 mt-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-400">🛍️ Recoger en local:</span>
                <span className="text-orange-400 font-bold">{businessConfig.tiempoEsperaRecogida || '15 - 25 min'}</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-400">🛵 Domicilio:</span>
                <span className="text-orange-400 font-bold">{businessConfig.tiempoEsperaDomicilio || '30 - 45 min'}</span>
              </div>
              <div className="pt-1 border-t border-neutral-800 text-[10px] text-neutral-400">
                <span className="text-amber-400 font-bold">Cobertura: </span>
                <span>{businessConfig.zonasCobertura || 'Barrio San Francisco y toda el área de cobertura'}</span>
              </div>
            </div>
          </div>

          {/* Payment Methods & Admin Link (RF-06) */}
          <div className="space-y-3 text-xs">
            <h4 className="font-bold text-white text-sm flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-purple-400" />
              <span>Medios de Pago</span>
            </h4>
            <div className="space-y-1 text-neutral-400">
              <p>• <strong>Efectivo</strong> contra entrega (puedes indicar con cuánto pagas)</p>
              <p>• <strong>Nequi / Llave:</strong> {businessConfig.cuentasTransferencia.nequi.numero || businessConfig.cuentasTransferencia.llave.numero}</p>
            </div>

            <div className="pt-3 border-t border-neutral-800">
              <button
                onClick={() => setCurrentView('admin')}
                className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-amber-400 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Acceso Administrativo</span>
              </button>
            </div>
          </div>

        </div>

        {/* Bottom copyright */}
        <div className="pt-6 border-t border-neutral-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-500 gap-2">
          <p>© {new Date().getFullYear()} {businessConfig.nombreNegocio}. Todos los derechos reservados.</p>
          <p className="flex items-center gap-1">
            Plataforma modular de comidas rápidas tradicionales
          </p>
        </div>

      </div>
    </footer>
  );
};
