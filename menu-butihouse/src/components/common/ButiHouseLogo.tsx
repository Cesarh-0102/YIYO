import React, { useState } from 'react';

interface ButiHouseLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showSubtitle?: boolean;
  theme?: 'light' | 'dark' | 'auto';
  imageOnly?: boolean;
  zoom?: number; // Factor de acercamiento para eliminar bordes blancos (ej: 1.45)
}

/**
 * Authentic Buti House Brand Emblem
 * Uses the uploaded official image `/images/logobutihouse.jpeg`
 * with smart cropping & zoom to eliminate excess white margins.
 */
export const ButiHouseLogo: React.FC<ButiHouseLogoProps> = ({
  className = '',
  size = 'md',
  showSubtitle = false,
  theme = 'light',
  imageOnly = false,
  zoom = 1.14, // Acercamiento suave y equilibrado para mostrar todo el emblema completo
}) => {
  const [imageError, setImageError] = useState(false);

  // Dimension presets (ancho y alto del contenedor visible)
  const sizeConfig = {
    xs: { px: 42, tw: 'w-10 h-10', rounded: 'rounded-xl' },
    sm: { px: 54, tw: 'w-13 h-13 sm:w-14 sm:h-14', rounded: 'rounded-xl sm:rounded-2xl' },
    md: { px: 76, tw: 'w-18 h-18 sm:w-20 sm:h-20', rounded: 'rounded-2xl' },
    lg: { px: 110, tw: 'w-26 h-26 sm:w-28 sm:h-28', rounded: 'rounded-2xl sm:rounded-3xl' },
    xl: { px: 160, tw: 'w-36 h-36 sm:w-40 sm:h-40', rounded: 'rounded-3xl' },
  };

  const dim = sizeConfig[size] || sizeConfig.md;

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {!imageError ? (
        <div
          className={`${dim.tw} ${dim.rounded} overflow-hidden bg-white shrink-0 flex items-center justify-center p-0.5 shadow-2xs border border-neutral-200/80 group-hover:border-orange-400/80 transition-all`}
          style={{ width: dim.px, height: dim.px }}
        >
          <img
            src="/images/logobutihouse.jpeg"
            alt="Logo Buti House"
            onError={() => setImageError(true)}
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="w-full h-full object-contain object-center select-none pointer-events-none transition-transform duration-300"
          />
        </div>
      ) : (
        <svg
          width={dim.px}
          height={dim.px}
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="shrink-0 drop-shadow-xs transition-transform hover:scale-105"
          role="img"
          aria-label="Logo Buti House"
        >
          <defs>
            <linearGradient id="bhFlame" x1="225" y1="20" x2="245" y2="75" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF176" />
              <stop offset="25%" stopColor="#FF7043" />
              <stop offset="70%" stopColor="#EA580C" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
            <linearGradient id="bhButiGrad" x1="220" y1="200" x2="360" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F97316" />
              <stop offset="35%" stopColor="#C2410C" />
              <stop offset="75%" stopColor="#9A3412" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
            <linearGradient id="bhLimeGrad" x1="290" y1="220" x2="370" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#BEF264" />
              <stop offset="50%" stopColor="#84CC16" />
              <stop offset="100%" stopColor="#65A30D" />
            </linearGradient>
          </defs>

          {/* HOUSE SILHOUETTE */}
          <path
            d="M 50 148 L 92 148 L 172 52 L 214 102 L 214 74 L 244 74 L 244 138 L 278 178"
            stroke="#18181B"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="miter"
          />
          <path
            d="M 85 146 L 85 260"
            stroke="#18181B"
            strokeWidth="14"
            strokeLinecap="square"
          />

          {/* CHIMNEY FLAME */}
          <path
            d="M 228 72 C 220 54 224 38 230 24 C 233 34 238 38 242 32 C 248 22 238 12 244 4 C 252 18 258 32 254 50 C 252 58 248 64 246 72 Z"
            fill="url(#bhFlame)"
          />

          {/* BUTI TYPOGRAPHY */}
          <path
            d="M 102 136 C 102 136 142 134 162 144 C 176 151 180 166 172 178 C 184 186 186 206 174 218 C 160 228 116 226 102 224 Z"
            fill="#18181B"
          />
          <text
            x="94"
            y="262"
            fontFamily="system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
            fontWeight="900"
            fontSize="44"
            letterSpacing="1"
            fill="#18181B"
          >
            HOUSE
          </text>
        </svg>
      )}

      {/* Optional Side Title & Subtitle for large headers */}
      {showSubtitle && !imageOnly && (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-black text-xl sm:text-2xl tracking-tight leading-none ${
                theme === 'dark' ? 'text-white' : 'text-neutral-950'
              }`}
            >
              Buti <span className="text-orange-600">House</span>
            </span>
          </div>
          <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider mt-0.5">
            Butifarras & Sabor a la Brasa
          </span>
        </div>
      )}
    </div>
  );
};
