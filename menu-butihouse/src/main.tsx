import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Purge stale local storage cache and Service Worker caches from older versions
const CLIENT_CACHE_VERSION = 'butihouse_v8_dishes_restored';
try {
  const currentSaved = localStorage.getItem('butihouse_cache_version');
  if (currentSaved !== CLIENT_CACHE_VERSION) {
    const keysToPurge = [
      'comidas_app_orders',
      'comidas_app_products',
      'comidas_app_categories',
      'comidas_app_businessConfig',
      'comidas_app_additionals',
      'comidas_app_promotions',
      'comidas_app_inventory',
      'comidas_app_movements',
      'comidas_app_costAlerts',
    ];
    keysToPurge.forEach((k) => localStorage.removeItem(k));

    if ('caches' in window) {
      caches.keys().then((names) => {
        names.forEach((name) => caches.delete(name));
      });
    }

    localStorage.setItem('butihouse_cache_version', CLIENT_CACHE_VERSION);
  }
} catch (e) {
  console.warn('Cache purge notice:', e);
}

// Auto-refresh when a new Service Worker claims control
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!sessionStorage.getItem('sw_updated_reloaded')) {
      sessionStorage.setItem('sw_updated_reloaded', 'true');
      window.location.reload();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
