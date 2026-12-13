import * as XLSX from 'xlsx';
import { Producto, InsumoInventario, Categoria, RecetaIngrediente } from '../types';

export interface ParseExcelResult {
  products: Producto[];
  inventory: InsumoInventario[];
  categories: Categoria[];
  summary: {
    sheetCount: number;
    productCount: number;
    ingredientCount: number;
  };
}

/**
 * Normalizes text to lowercase and cleans accents for fuzzy comparison
 */
function cleanText(text: unknown): string {
  if (!text) return '';
  return String(text)
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Extracts a numeric value from currency or quantity strings (e.g. "$ 12.000", "1.5 kg", "2000")
 */
function parseNumber(value: unknown, fallback: number = 0): number {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number') return isNaN(value) ? fallback : value;

  const str = String(value).trim();
  // Remove currency signs and extraneous spaces
  const cleaned = str.replace(/[$€COP]/gi, '').trim();
  
  // If uses dots as thousand separators (like Colombia: 12.000)
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    const withoutDots = cleaned.replace(/\./g, '').replace(',', '.');
    const num = parseFloat(withoutDots);
    return isNaN(num) ? fallback : num;
  }

  // Remove commas used as thousands
  const standardNum = cleaned.replace(/,/g, '');
  const parsed = parseFloat(standardNum);
  return isNaN(parsed) ? fallback : parsed;
}

/**
 * Parses an Excel file arrayBuffer (supporting multiple sheets per product or master sheet)
 */
export function parseExcelWorkbook(buffer: ArrayBuffer): ParseExcelResult {
  const workbook = XLSX.read(buffer, { type: 'array' });
  const products: Producto[] = [];
  const inventoryMap = new Map<string, InsumoInventario>();
  const categoriesMap = new Map<string, Categoria>();

  // Ensure standard category exists
  categoriesMap.set('menu_principal', {
    id: 'menu_principal',
    nombre: 'Menú y Platos de la Casa',
    descripcion: 'Productos importados desde recetario Excel',
    orden: 1,
    activo: true,
  });

  const sheetNames = workbook.SheetNames;

  sheetNames.forEach((sheetName, index) => {
    // Skip auxiliary/template sheets if named "instrucciones" or "resumen"
    const lowerName = cleanText(sheetName);
    if (lowerName.includes('instruccion') || lowerName.includes('ejemplo_vacio')) {
      return;
    }

    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) return;

    // Convert sheet to matrix of rows
    const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
      header: 1,
      defval: '',
    }) as unknown as unknown[][];

    if (!rawData || rawData.length === 0) return;

    // Detect if this sheet represents a single Product (Sheet name = Product name)
    // with list of ingredients, OR a flat table
    let detectedProductName = sheetName.trim();
    let detectedSalePrice = 0;
    let detectedDescription = '';
    const recetaIngredientes: RecetaIngrediente[] = [];

    // Scan the first few rows to search for metadata like "Precio Venta", "Descripción", "PVP"
    let headerRowIndex = -1;
    let colIndexNombre = 0;
    let colIndexCantidad = 1;
    let colIndexUnidad = 2;
    let colIndexPrecio = 3;

    for (let r = 0; r < Math.min(rawData.length, 10); r++) {
      const row = rawData[r] || [];
      const rowString = row.map((c) => cleanText(c)).join(' ');

      if (rowString.includes('precio') || rowString.includes('pvp') || rowString.includes('venta')) {
        // Look for price in this row or next cell
        for (let c = 0; c < row.length; c++) {
          const cellStr = cleanText(row[c]);
          if (cellStr.includes('precio') || cellStr.includes('pvp') || cellStr.includes('venta')) {
            const possiblePrice = row[c + 1] ?? row[c + 2];
            const parsedP = parseNumber(possiblePrice);
            if (parsedP > 0) {
              detectedSalePrice = parsedP;
            }
          }
        }
      }

      // Check for column header row
      if (
        rowString.includes('ingrediente') ||
        rowString.includes('insumo') ||
        rowString.includes('material') ||
        rowString.includes('descripcion')
      ) {
        headerRowIndex = r;
        // Identify column mappings
        row.forEach((col, cIdx) => {
          const colClean = cleanText(col);
          if (colClean.includes('ingrediente') || colClean.includes('insumo') || colClean.includes('nombre') || colClean.includes('material')) {
            colIndexNombre = cIdx;
          } else if (colClean.includes('cant') || colClean.includes('porc') || colClean.includes('peso')) {
            colIndexCantidad = cIdx;
          } else if (colClean.includes('unid') || colClean.includes('medida')) {
            colIndexUnidad = cIdx;
          } else if (colClean.includes('cost') || colClean.includes('precio') || colClean.includes('subtotal') || colClean.includes('valor')) {
            colIndexPrecio = cIdx;
          }
        });
        break;
      }
    }

    const startRow = headerRowIndex !== -1 ? headerRowIndex + 1 : 0;
    let calculatedRecipeCost = 0;

    for (let r = startRow; r < rawData.length; r++) {
      const row = rawData[r];
      if (!row || row.length === 0) continue;

      const rawNombre = String(row[colIndexNombre] || '').trim();
      if (!rawNombre || rawNombre.toLowerCase().includes('total') || rawNombre.toLowerCase().includes('subtotal')) {
        // Might be a summary row
        const possibleTotal = parseNumber(row[colIndexPrecio] || row[colIndexCantidad]);
        if (possibleTotal > 0 && detectedSalePrice === 0) {
          // If no sale price was found, use row total as baseline
        }
        continue;
      }

      const cantidad = parseNumber(row[colIndexCantidad], 1);
      const unidadMedida = String(row[colIndexUnidad] || 'unidades').trim() || 'unidades';
      const costo = parseNumber(row[colIndexPrecio], 0);

      calculatedRecipeCost += costo;

      // Add to inventory pool
      const insumoKey = cleanText(rawNombre);
      let insumoId = `ins-${insumoKey.replace(/\s+/g, '-')}`;

      if (!inventoryMap.has(insumoKey)) {
        inventoryMap.set(insumoKey, {
          id: insumoId,
          nombre: rawNombre,
          unidadMedida: (['kg', 'gr', 'unidades', 'paquetes', 'litros'].includes(unidadMedida.toLowerCase())
            ? unidadMedida.toLowerCase()
            : 'unidades') as InsumoInventario['unidadMedida'],
          stockActual: 100, // Stock inicial sugerido
          stockMinimo: 20,
          costoUnitario: costo > 0 && cantidad > 0 ? Math.round(costo / cantidad) : costo,
          fechaActualizacion: new Date().toISOString().split('T')[0],
        });
      } else {
        insumoId = inventoryMap.get(insumoKey)!.id;
      }

      recetaIngredientes.push({
        insumoId,
        nombreIngrediente: rawNombre,
        cantidad,
        unidadMedida,
        costoAproximado: costo,
      });
    }

    // Default sale price if not found: 2.2x recipe cost or fallback
    if (detectedSalePrice === 0) {
      detectedSalePrice = calculatedRecipeCost > 0 ? Math.round((calculatedRecipeCost * 2.2) / 500) * 500 : 15000;
    }

    const productId = `prod-excel-${index + 1}-${cleanText(detectedProductName).replace(/\s+/g, '-')}`;
    
    // Choose appropriate image based on product name keywords
    let imageUrl = '/images/logobutihouse.jpeg';
    const lowerP = cleanText(detectedProductName);
    if (lowerP.includes('desvare')) {
      imageUrl = '/images/el-desvare.webp';
    } else if (lowerP.includes('sabrosa')) {
      imageUrl = '/images/lasabrosa.webp';
    } else if (lowerP.includes('firme')) {
      imageUrl = '/images/lafirme.webp';
    } else if (lowerP.includes('patacon')) {
      imageUrl = '/images/patacones.jpg';
    } else if (lowerP.includes('bollo de yuca') || lowerP.includes('bollos de yuca')) {
      imageUrl = '/images/bollodeyuca.jpg';
    } else if (lowerP.includes('bollo de maiz') || lowerP.includes('bollos de maiz')) {
      imageUrl = '/images/bollodemaiz.jpeg';
    } else if (lowerP.includes('bollo') || lowerP.includes('bollos')) {
      imageUrl = '/images/duo-de-bollos-costenos.jpg';
    } else {
      imageUrl = '/images/logobutihouse.jpeg';
    }

    products.push({
      id: productId,
      categoriaId: 'menu_principal',
      nombre: detectedProductName,
      descripcion: detectedDescription || `Preparado fresco con ingredientes seleccionados: ${recetaIngredientes.map((i) => i.nombreIngrediente).slice(0, 4).join(', ')}.`,
      precioVenta: detectedSalePrice,
      costoEstimado: calculatedRecipeCost,
      imagenUrl: imageUrl,
      activo: true,
      stockDisponible: 50,
      orden: index + 1,
      destacado: false,
      receta: recetaIngredientes,
    });
  });

  return {
    products,
    inventory: Array.from(inventoryMap.values()),
    categories: Array.from(categoriesMap.values()),
    summary: {
      sheetCount: sheetNames.length,
      productCount: products.length,
      ingredientCount: inventoryMap.size,
    },
  };
}
