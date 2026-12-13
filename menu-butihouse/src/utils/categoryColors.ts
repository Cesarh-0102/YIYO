export type CategoryColorTheme =
  | 'orange'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'blue'
  | 'purple'
  | 'teal'
  | 'lime';

export interface CategoryColorConfig {
  id: CategoryColorTheme;
  name: string;
  pillSelected: string;
  pillUnselected: string;
  badge: string;
  iconColor: string;
  dotColor: string;
  borderColor: string;
}

export const CATEGORY_COLOR_PRESETS: Record<CategoryColorTheme, CategoryColorConfig> = {
  orange: {
    id: 'orange',
    name: 'Naranja Fuego',
    pillSelected: 'bg-orange-600 text-white shadow-md shadow-orange-600/30 border-orange-500',
    pillUnselected: 'bg-orange-50/70 dark:bg-orange-950/40 text-orange-900 dark:text-orange-200 hover:bg-orange-100 dark:hover:bg-orange-900/60 border-orange-200/80 dark:border-orange-900/60',
    badge: 'bg-orange-100 dark:bg-orange-950/80 text-orange-800 dark:text-orange-300 border border-orange-200/90 dark:border-orange-800/60',
    iconColor: 'text-orange-500 dark:text-orange-400',
    dotColor: 'bg-orange-500',
    borderColor: 'border-orange-500',
  },
  amber: {
    id: 'amber',
    name: 'Ámbar Brasas',
    pillSelected: 'bg-amber-600 text-white shadow-md shadow-amber-600/30 border-amber-500',
    pillUnselected: 'bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 border-amber-200/80 dark:border-amber-900/60',
    badge: 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200/90 dark:border-amber-800/60',
    iconColor: 'text-amber-500 dark:text-amber-400',
    dotColor: 'bg-amber-500',
    borderColor: 'border-amber-500',
  },
  emerald: {
    id: 'emerald',
    name: 'Esmeralda Criollo',
    pillSelected: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 border-emerald-500',
    pillUnselected: 'bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border-emerald-200/80 dark:border-emerald-900/60',
    badge: 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 border border-emerald-200/90 dark:border-emerald-800/60',
    iconColor: 'text-emerald-500 dark:text-emerald-400',
    dotColor: 'bg-emerald-500',
    borderColor: 'border-emerald-500',
  },
  rose: {
    id: 'rose',
    name: 'Rosa Promoción / Picante',
    pillSelected: 'bg-rose-600 text-white shadow-md shadow-rose-600/30 border-rose-500',
    pillUnselected: 'bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900/60 border-rose-200/80 dark:border-rose-900/60',
    badge: 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300 border border-rose-200/90 dark:border-rose-800/60',
    iconColor: 'text-rose-500 dark:text-rose-400',
    dotColor: 'bg-rose-500',
    borderColor: 'border-rose-500',
  },
  blue: {
    id: 'blue',
    name: 'Azul Bebidas / Refrescante',
    pillSelected: 'bg-blue-600 text-white shadow-md shadow-blue-600/30 border-blue-500',
    pillUnselected: 'bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/60 border-blue-200/80 dark:border-blue-900/60',
    badge: 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border border-blue-200/90 dark:border-blue-800/60',
    iconColor: 'text-blue-500 dark:text-blue-400',
    dotColor: 'bg-blue-500',
    borderColor: 'border-blue-500',
  },
  purple: {
    id: 'purple',
    name: 'Púrpura Gourmet',
    pillSelected: 'bg-purple-600 text-white shadow-md shadow-purple-600/30 border-purple-500',
    pillUnselected: 'bg-purple-50/70 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 hover:bg-purple-100 dark:hover:bg-purple-900/60 border-purple-200/80 dark:border-purple-900/60',
    badge: 'bg-purple-100 dark:bg-purple-950/80 text-purple-800 dark:text-purple-300 border border-purple-200/90 dark:border-purple-800/60',
    iconColor: 'text-purple-500 dark:text-purple-400',
    dotColor: 'bg-purple-500',
    borderColor: 'border-purple-500',
  },
  teal: {
    id: 'teal',
    name: 'Turquesa Especial',
    pillSelected: 'bg-teal-600 text-white shadow-md shadow-teal-600/30 border-teal-500',
    pillUnselected: 'bg-teal-50/70 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200 hover:bg-teal-100 dark:hover:bg-teal-900/60 border-teal-200/80 dark:border-teal-900/60',
    badge: 'bg-teal-100 dark:bg-teal-950/80 text-teal-800 dark:text-teal-300 border border-teal-200/90 dark:border-teal-800/60',
    iconColor: 'text-teal-500 dark:text-teal-400',
    dotColor: 'bg-teal-500',
    borderColor: 'border-teal-500',
  },
  lime: {
    id: 'lime',
    name: 'Lima & Toque Cítrico',
    pillSelected: 'bg-lime-600 text-white shadow-md shadow-lime-600/30 border-lime-500',
    pillUnselected: 'bg-lime-50/70 dark:bg-lime-950/40 text-lime-900 dark:text-lime-200 hover:bg-lime-100 dark:hover:bg-lime-900/60 border-lime-200/80 dark:border-lime-900/60',
    badge: 'bg-lime-100 dark:bg-lime-950/80 text-lime-800 dark:text-lime-300 border border-lime-200/90 dark:border-lime-800/60',
    iconColor: 'text-lime-500 dark:text-lime-400',
    dotColor: 'bg-lime-500',
    borderColor: 'border-lime-500',
  },
};

/**
 * Returns color config for a given category ID or color theme
 */
export function getCategoryColorConfig(
  catId?: string,
  explicitColor?: string
): CategoryColorConfig {
  if (explicitColor && explicitColor in CATEGORY_COLOR_PRESETS) {
    return CATEGORY_COLOR_PRESETS[explicitColor as CategoryColorTheme];
  }

  // Fallback mappings based on known IDs
  if (!catId) return CATEGORY_COLOR_PRESETS.orange;
  const idLower = catId.toLowerCase();

  if (idLower.includes('butifarra') || idLower.includes('principal')) {
    return CATEGORY_COLOR_PRESETS.orange;
  }
  if (idLower.includes('picada') || idLower.includes('asado') || idLower.includes('carne')) {
    return CATEGORY_COLOR_PRESETS.amber;
  }
  if (idLower.includes('adicional') || idLower.includes('bollo') || idLower.includes('acompaña')) {
    return CATEGORY_COLOR_PRESETS.emerald;
  }
  if (idLower.includes('bebida') || idLower.includes('jugo') || idLower.includes('gaseosa')) {
    return CATEGORY_COLOR_PRESETS.blue;
  }
  if (idLower.includes('ceviche') || idLower.includes('mar') || idLower.includes('pescado')) {
    return CATEGORY_COLOR_PRESETS.teal;
  }
  if (idLower.includes('combo') || idLower.includes('especial') || idLower.includes('gourmet')) {
    return CATEGORY_COLOR_PRESETS.purple;
  }
  if (idLower.includes('salsa') || idLower.includes('limon') || idLower.includes('vegetal')) {
    return CATEGORY_COLOR_PRESETS.lime;
  }

  return CATEGORY_COLOR_PRESETS.orange;
}
