import React from 'react';
import { useApp } from '../../context/AppContext';
import { Sun, Moon, Sparkles } from 'lucide-react';

interface ThemeToggleProps {
  variant?: 'compact' | 'full' | 'pill';
  className?: string;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'compact',
  className = '',
}) => {
  const { theme, toggleTheme } = useApp();
  const isDark = theme === 'dark';

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className={`relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all duration-300 border cursor-pointer select-none ${
          isDark
            ? 'bg-neutral-900 text-amber-300 border-neutral-700 hover:bg-neutral-800 hover:border-amber-400/50 shadow-inner'
            : 'bg-neutral-100 text-neutral-800 border-neutral-200 hover:bg-neutral-200 hover:border-orange-300 shadow-2xs'
        } ${className}`}
        title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
        aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      >
        <div
          className={`w-4 h-4 rounded-full flex items-center justify-center transition-transform duration-500 ${
            isDark ? 'rotate-180 text-amber-400' : 'rotate-0 text-orange-500'
          }`}
        >
          {isDark ? <Moon className="w-3.5 h-3.5 fill-amber-400/30" /> : <Sun className="w-3.5 h-3.5 fill-orange-400/30" />}
        </div>
        <span>{isDark ? 'Modo Oscuro' : 'Modo Claro'}</span>
      </button>
    );
  }

  if (variant === 'full') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all duration-300 cursor-pointer ${
          isDark
            ? 'bg-neutral-900 hover:bg-neutral-850 border-neutral-800 text-neutral-100 hover:border-amber-500/40'
            : 'bg-white hover:bg-neutral-50 border-neutral-200 text-neutral-900 hover:border-orange-400'
        } ${className}`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              isDark
                ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-xs'
                : 'bg-orange-50 text-orange-600 border border-orange-200 shadow-xs'
            }`}
          >
            {isDark ? <Moon className="w-5 h-5 fill-amber-400/30" /> : <Sun className="w-5 h-5 fill-orange-500/30" />}
          </div>
          <div className="text-left">
            <span className="font-bold text-sm block">
              Tema {isDark ? 'Oscuro' : 'Claro'}
            </span>
            <span className="text-xs text-neutral-400">
              {isDark ? 'Activado: Elegante fondo negro y carbón' : 'Activado: Fondo claro y limpio'}
            </span>
          </div>
        </div>

        <div
          className={`relative w-12 h-6.5 rounded-full transition-colors duration-300 p-0.5 flex items-center ${
            isDark ? 'bg-orange-600 justify-end' : 'bg-neutral-300 justify-start'
          }`}
        >
          <div className="w-5 h-5 rounded-full bg-white shadow-md flex items-center justify-center transition-transform">
            {isDark ? <Moon className="w-3 h-3 text-orange-600" /> : <Sun className="w-3 h-3 text-amber-500" />}
          </div>
        </div>
      </button>
    );
  }

  // Default: Compact Icon Button with Glow & Tooltip
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`relative group p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-bold transition-all duration-300 border flex items-center gap-1.5 cursor-pointer select-none active:scale-95 ${
        isDark
          ? 'bg-neutral-900 hover:bg-neutral-800 text-amber-300 border-neutral-700/80 hover:border-amber-400/50 shadow-md shadow-amber-500/10'
          : 'bg-neutral-100 hover:bg-neutral-200/90 text-neutral-700 border-neutral-200/80 hover:border-orange-300 shadow-2xs'
      } ${className}`}
      title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
      aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
    >
      <div
        className={`transition-transform duration-500 ${
          isDark ? 'rotate-180 scale-110' : 'rotate-0 scale-100'
        }`}
      >
        {isDark ? (
          <Moon className="w-4 h-4 text-amber-400 fill-amber-400/30 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]" />
        ) : (
          <Sun className="w-4 h-4 text-orange-500 fill-orange-400/30 group-hover:rotate-45 transition-transform" />
        )}
      </div>
      <span className="hidden md:inline font-bold tracking-tight">
        {isDark ? 'Oscuro' : 'Claro'}
      </span>
      {/* Subtle indicator dot */}
      <span
        className={`w-1.5 h-1.5 rounded-full hidden sm:inline-block ${
          isDark ? 'bg-amber-400 animate-pulse' : 'bg-orange-500'
        }`}
      />
    </button>
  );
};
