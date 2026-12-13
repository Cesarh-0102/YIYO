import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { ClientCatalog } from './components/client/ClientCatalog';
import { ProductDetailModal } from './components/client/ProductDetailModal';
import { CartDrawer } from './components/client/CartDrawer';
import { CheckoutModal } from './components/client/CheckoutModal';
import { OrderTrackerModal } from './components/client/OrderTrackerModal';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminLayout } from './components/admin/AdminLayout';
import { PWAInstallButton } from './components/common/PWAInstallButton';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { Producto } from './types';
import { ArrowLeft, ShoppingBag, ArrowRight, Sparkles, ShieldCheck } from 'lucide-react';
import { formatCurrency } from './utils/formatters';

const MainContent: React.FC = () => {
  const { currentView, setCurrentView, currentUser, cart } = useApp();

  // Modals state
  const [selectedProduct, setSelectedProduct] = useState<Producto | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isTrackerOpen, setIsTrackerOpen] = useState(false);
  const [trackerCode, setTrackerCode] = useState<string | undefined>(undefined);

  const totalCartCount = cart.reduce((sum, it) => sum + it.cantidad, 0);
  const cartSubtotal = cart.reduce((sum, it) => sum + it.subtotal, 0);

  const handleOpenTrackerWithCode = (code: string) => {
    setTrackerCode(code);
    setIsTrackerOpen(true);
  };

  const isAnyModalOpen = Boolean(
    selectedProduct || isCartOpen || isCheckoutOpen || isTrackerOpen
  );

  return (
    <div className="h-full h-[100dvh] w-full flex flex-col overflow-hidden bg-neutral-50 dark:bg-[#0c0d11] text-neutral-900 dark:text-neutral-100 selection:bg-orange-500 selection:text-white font-sans antialiased transition-colors duration-300">
      
      {/* Top Application Header - Solidly Pinned in App Shell */}
      <Header
        onOpenCart={() => setIsCartOpen(true)}
        onOpenTracker={() => {
          setTrackerCode(undefined);
          setIsTrackerOpen(true);
        }}
      />

      {/* Main Scrollable Viewport - Only this area scrolls */}
      <div 
        id="main-scroll-viewport"
        className={`flex-1 overflow-y-auto overflow-x-hidden overscroll-contain ${
          isAnyModalOpen ? 'overflow-y-hidden' : ''
        }`}
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <main className={`max-w-7xl w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-4 sm:py-8 ${
          currentView === 'client' ? (totalCartCount > 0 ? 'pb-28 sm:pb-32' : 'pb-12') : 'pb-12'
        }`}>
          
          {currentView === 'client' ? (
            /* Client-facing Application */
            <div className="space-y-6">
              <ClientCatalog onSelectProduct={(prod) => setSelectedProduct(prod)} />
            </div>
          ) : (
            /* Administrative Application */
            <div className="space-y-6">
              {/* Responsive Admin Header Navigation */}
              <div className="bg-white dark:bg-neutral-900/90 p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl border border-neutral-200/80 dark:border-neutral-800 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 flex items-center justify-center border border-orange-200 dark:border-orange-800/60 shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xs sm:text-sm font-bold text-neutral-900 dark:text-white leading-tight">
                      Módulo Administrativo
                    </h2>
                    <p className="text-[10px] sm:text-[11px] text-neutral-500 dark:text-neutral-400">
                      Panel de control interno Buti House
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setCurrentView('client')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:text-neutral-950 dark:hover:text-white bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-750 active:bg-neutral-200 dark:active:bg-neutral-700 border border-neutral-200/90 dark:border-neutral-700 px-4 py-2.5 rounded-xl transition-all shadow-2xs group cursor-pointer"
                  title="Volver a la vista del menú de clientes"
                >
                  <ArrowLeft className="w-4 h-4 text-orange-600 dark:text-orange-400 group-hover:-translate-1 transition-transform shrink-0" />
                  <span>Volver al Catálogo de Clientes</span>
                </button>
              </div>

              {!currentUser ? <AdminLogin /> : <AdminLayout />}
            </div>
          )}

        </main>

        {/* Global Footer (Visible in Client View inside the scroll container) */}
        {currentView === 'client' && <Footer />}
      </div>

      {/* Aesthetic Floating Cart Bar - VISIBLE SI Y SOLO SI EL CLIENTE TIENE PRODUCTOS EN EL PEDIDO */}
      {currentView === 'client' && !isCartOpen && totalCartCount > 0 && (
        <div className="fixed bottom-5 inset-x-0 z-40 flex justify-center px-4 pointer-events-none animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="w-full max-w-md sm:max-w-lg pointer-events-auto">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="group w-full bg-neutral-950/95 hover:bg-neutral-900 active:scale-[0.99] text-white p-3 sm:p-3.5 md:p-4 rounded-2xl sm:rounded-full shadow-2xl shadow-neutral-950/50 flex items-center justify-between border border-neutral-800/90 backdrop-blur-xl transition-all cursor-pointer ring-1 ring-white/10 hover:ring-orange-500/50"
              aria-label="Ver mi pedido"
            >
              {/* Left: Cart Icon & Item Count */}
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-full bg-orange-600 shadow-orange-600/30 text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform shrink-0">
                  <ShoppingBag className="w-5 h-5 text-white" />
                  <span className="absolute -top-1 -right-1 bg-white text-neutral-950 text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
                    {totalCartCount}
                  </span>
                </div>

                <div className="text-left min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-white tracking-wide truncate">
                      Tu Pedido
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-black px-2 py-0.5 rounded-full whitespace-nowrap border text-orange-300 bg-orange-500/25 border-orange-500/40">
                      {totalCartCount} {totalCartCount === 1 ? 'producto' : 'productos'}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-200/90 font-bold truncate hidden xs:block">
                    Toca para revisar y pedir
                  </p>
                </div>
              </div>

              {/* Right: Price & Action Arrow */}
              <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-2">
                <div className="text-right">
                  <span className="text-[10px] text-neutral-400 uppercase tracking-wider block font-bold">Total</span>
                  <span className="text-sm sm:text-base font-black tracking-tight whitespace-nowrap text-orange-400">
                    {formatCurrency(cartSubtotal)}
                  </span>
                </div>
                <div className="w-8 h-8 rounded-full bg-white/10 group-hover:bg-orange-600 flex items-center justify-center text-white transition-colors shrink-0">
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Client Modals */}
      {selectedProduct && (
        <ProductDetailModal
          producto={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onOpenCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        onOpenTrackerWithCode={handleOpenTrackerWithCode}
      />

      <OrderTrackerModal
        isOpen={isTrackerOpen}
        onClose={() => {
          setIsTrackerOpen(false);
          setTrackerCode(undefined);
        }}
        initialCode={trackerCode}
      />

      {/* Offline Status Toast Indicator */}
      <OfflineIndicator />

    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}
