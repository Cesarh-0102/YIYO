import React from 'react';
import { useApp } from '../../context/AppContext';
import { ButiHouseLogo } from './ButiHouseLogo';
import { ThemeToggle } from './ThemeToggle';
import { ShoppingBag, ShieldCheck, UtensilsCrossed, Search, Clock, LogOut, Flame, Download } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  onOpenCart: () => void;
  onOpenTracker: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenCart, onOpenTracker }) => {
  const {
    businessConfig,
    isBusinessOpen,
    cart,
    currentView,
    setCurrentView,
    currentUser,
    logout,
  } = useApp();

  const totalCartItems = cart.reduce((sum, item) => sum + item.cantidad, 0);

  return (
    <header className="w-full shrink-0 z-40 bg-white/95 dark:bg-neutral-900/90 backdrop-blur-md border-b border-neutral-200/80 dark:border-neutral-800 shadow-xs transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          
          {/* Brand & Status with Buti House Logo */}
          <div className="flex items-center min-w-0">
            <button
              onClick={() => setCurrentView('client')}
              className="flex items-center gap-2 sm:gap-3 text-left focus:outline-hidden group min-w-0"
              title="Ir al inicio"
            >
              {/* Responsive Logo Container */}
              <div className="shrink-0 group-hover:scale-105 transition-transform">
                <div className="block sm:hidden">
                  <ButiHouseLogo size="xs" />
                </div>
                <div className="hidden sm:block">
                  <ButiHouseLogo size="sm" />
                </div>
              </div>

              {/* Brand Title & Business Status */}
              <div className="flex flex-col min-w-0 justify-center">
                <span className="font-black text-base sm:text-2xl text-neutral-950 dark:text-white tracking-tight leading-tight whitespace-nowrap">
                  Buti <span className="text-orange-600 dark:text-orange-500">House</span>
                </span>

                <div className="flex items-center gap-1.5 mt-0.5 whitespace-nowrap">
                  <span
                    className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                      isBusinessOpen
                        ? 'bg-lime-500 shadow-xs shadow-lime-500/50 animate-pulse'
                        : 'bg-rose-500'
                    }`}
                  />
                  {isBusinessOpen ? (
                    <span className="text-[11px] sm:text-xs font-bold leading-none text-lime-700 dark:text-lime-400 flex items-center gap-1">
                      <span>Abierto</span>
                      <span className="hidden sm:inline text-neutral-400 dark:text-neutral-500 font-normal">•</span>
                      <span className="hidden sm:inline text-neutral-500 dark:text-neutral-400 font-medium">Fuego & Sabor</span>
                    </span>
                  ) : (
                    <span className="text-[11px] sm:text-xs font-bold leading-none text-rose-600 dark:text-rose-400">
                      Cerrado
                    </span>
                  )}
                </div>
              </div>
            </button>
          </div>

          {/* Quick Switch View (Client vs Admin - Large screens) */}
          <div className="hidden lg:flex items-center bg-neutral-100 dark:bg-neutral-800/80 p-1 rounded-2xl border border-neutral-200/80 dark:border-neutral-700/80 shrink-0">
            <button
              onClick={() => setCurrentView('client')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                currentView === 'client'
                  ? 'bg-neutral-950 dark:bg-orange-600 text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-orange-500 dark:text-orange-200" />
              Menú & Carta
            </button>
            <button
              onClick={() => setCurrentView('admin')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                currentView === 'admin'
                  ? 'bg-neutral-950 dark:bg-orange-600 text-white shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-orange-400 dark:text-orange-200" />
              Panel Admin
              {currentUser && (
                <span className="w-2 h-2 rounded-full bg-lime-500" title="Sesión activa" />
              )}
            </button>
          </div>

          {/* Actions depending on View */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            
            {/* Real-time Theme Toggle Button (Light / Dark) */}
            <ThemeToggle />

            {currentView === 'client' ? (
              <>
                {/* In-App PWA Install Button */}
                <PWAInstallButton variant="compact" />

                {/* Tracker Button - Icon on mobile, labeled on desktop */}
                <button
                  onClick={onOpenTracker}
                  className="flex items-center justify-center gap-1.5 p-2 sm:px-3 sm:py-2 text-xs sm:text-sm font-semibold text-neutral-700 dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200/80 dark:hover:bg-neutral-700 border border-transparent dark:border-neutral-700/60 rounded-xl transition-colors shrink-0 cursor-pointer"
                  title="Consultar estado de tu pedido"
                >
                  <Search className="w-4 h-4 text-neutral-600 dark:text-neutral-300" />
                  <span className="hidden sm:inline">Rastrear</span>
                </button>

                {/* Cart Button with Flame Accent - visible only when client has selected at least one item */}
                {totalCartItems > 0 && (
                  <button
                    onClick={onOpenCart}
                    className="relative flex items-center justify-center gap-1.5 p-2 sm:px-4 sm:py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white font-bold rounded-xl shadow-md shadow-orange-600/20 transition-all shrink-0 animate-in fade-in zoom-in-95 duration-200 cursor-pointer"
                    title="Ver mi pedido"
                    aria-label="Ver mi pedido"
                  >
                    <ShoppingBag className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline text-xs sm:text-sm">Mi Pedido</span>
                    <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] sm:text-xs font-black bg-neutral-950 dark:bg-black text-white rounded-full shadow-xs">
                      {totalCartItems}
                    </span>
                  </button>
                )}
              </>
            ) : (
              <>
                {currentUser ? (
                  <div className="flex items-center gap-2">
                    <div className="hidden sm:block text-right">
                      <p className="text-xs font-semibold text-neutral-900 dark:text-white leading-tight">
                        {currentUser.nombre}
                      </p>
                      <p className="text-[11px] text-amber-700 dark:text-amber-400 capitalize">
                        {currentUser.rol === 'admin_principal' ? 'Admin Principal' : 'Operativo'}
                      </p>
                    </div>
                    <button
                      onClick={logout}
                      className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 p-2 sm:px-3 sm:py-2 rounded-xl transition-colors cursor-pointer"
                      title="Cerrar sesión"
                    >
                      <LogOut className="w-4 h-4" />
                      <span className="hidden sm:inline">Salir</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setCurrentView('admin')}
                    className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-800/60 px-3 py-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="hidden xs:inline">Iniciar Sesión</span>
                  </button>
                )}
              </>
            )}

            {/* Mobile & Tablet Switch View Button */}
            <div className="lg:hidden flex items-center">
              <button
                onClick={() => setCurrentView(currentView === 'client' ? 'admin' : 'client')}
                className="p-2 sm:px-3 sm:py-2 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200/80 dark:hover:bg-neutral-700 rounded-xl transition-colors border border-neutral-200/60 dark:border-neutral-700/60 flex items-center gap-1.5 cursor-pointer"
                title={currentView === 'client' ? 'Ir al Panel Administrativo' : 'Ir al Menú de Clientes'}
              >
                {currentView === 'client' ? (
                  <>
                    <ShieldCheck className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                    <span className="hidden sm:inline text-xs font-bold text-neutral-700 dark:text-neutral-200">Admin</span>
                  </>
                ) : (
                  <>
                    <Flame className="w-4 h-4 text-orange-500 dark:text-orange-400" />
                    <span className="hidden sm:inline text-xs font-bold text-neutral-700 dark:text-neutral-200">Menú</span>
                  </>
                )}
              </button>
            </div>

          </div>
        </div>
      </div>
    </header>
  );
};
