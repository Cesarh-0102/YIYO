// Definiciones de tipos para toda la plataforma de pedidos y administración

export type CategoriaId = 'butifarras' | 'picadas' | 'ceviches' | 'adicionales' | string;

export type CategoryColorTheme =
  | 'orange'
  | 'amber'
  | 'emerald'
  | 'rose'
  | 'blue'
  | 'purple'
  | 'teal'
  | 'lime';

export interface Categoria {
  id: CategoriaId;
  nombre: string;
  descripcion: string;
  orden: number;
  activo: boolean;
  color?: CategoryColorTheme | string;
  icono?: string;
}

export interface Adicional {
  id: string;
  nombre: string;
  precio: number;
  activo: boolean;
  imagenUrl?: string;
  productoId?: string; // ID del producto asociado en catálogo para sincronización de precio
  descripcion?: string;
  orden?: number;
}

export interface RecetaIngrediente {
  insumoId?: string;
  productoId?: string; // ID del producto de catálogo si este plato incluye otro producto
  nombreIngrediente: string;
  cantidad: number;
  unidadMedida: string;
  costoAproximado: number;
}

export interface Producto {
  id: string;
  categoriaId: CategoriaId;
  nombre: string;
  descripcion: string;
  precioVenta: number;
  costoEstimado: number; // Para cálculo de margen y rentabilidad
  imagenUrl: string;
  activo: boolean;
  stockDisponible: number; // Porciones disponibles estimadas
  orden?: number; // Orden de visualización en el menú (1 = primero, ascendente)
  destacado?: boolean; // Etiqueta de plato más vendido / popular
  adicionalesPermitidos?: string[]; // IDs de adicionales aplicables
  receta?: RecetaIngrediente[]; // Ingredientes y escandallo del producto
  // Promociones activas asociadas
  enPromocion?: boolean;
  precioPromocional?: number;
  promocionBadge?: string;
  promocionTitulo?: string;
}

export interface CartItem {
  id: string; // Identificador único de la línea en carrito
  producto: Producto;
  cantidad: number;
  adicionalesSeleccionados: (Adicional & { cantidad?: number })[];
  observaciones?: string;
  subtotal: number;
  precioUnitarioEfectivo?: number; // Puede ser precioPromocional si aplica
  ahorroTotal?: number;
}

export type TipoEntrega = 'domicilio' | 'recoger' | 'recogida';
export type MetodoPagoTipo = 'efectivo' | 'transferencia';
export type CanalTransferencia = 'nequi' | 'llave' | 'daviplata';

export type EstadoPedido = 
  | 'Pendiente'
  | 'Confirmado'
  | 'En preparación'
  | 'En camino'
  | 'Entregado'
  | 'Cancelado';

export interface Cliente {
  nombreCompleto: string;
  email: string;
  telefono: string;
  direccion: string;
}

export interface DetallePedidoItem {
  productoId: string;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  precioOriginal?: number;
  enPromocion?: boolean;
  ahorroItem?: number;
  adicionales: { id: string; nombre: string; precio: number; cantidad?: number }[];
  observaciones?: string;
  subtotal: number;
}

export interface Pedido {
  id: string;
  codigoPedido: string; // Ej: #PED-8392
  cliente: Cliente;
  items: DetallePedidoItem[];
  tipoEntrega: TipoEntrega;
  metodoPago: MetodoPagoTipo;
  canalTransferencia?: CanalTransferencia;
  subtotal: number;
  costoEnvio: number;
  total: number;
  estado: EstadoPedido;
  fechaCreacion: string; // ISO String
  fechaActualizacion?: string;
  notasCliente?: string;
  pagaCon?: number;
  cambio?: number;
}

export type RolUsuario = 'admin_principal' | 'admin_operativo';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  password?: string;
  rol: RolUsuario;
  activo: boolean;
  fechaCreacion: string;
}

export type UnidadMedida = 'kg' | 'gr' | 'unidades' | 'paquetes' | 'litros';

export interface InsumoInventario {
  id: string;
  nombre: string;
  unidadMedida: UnidadMedida;
  stockActual: number;
  stockMinimo: number;
  costoUnitario: number;
  fechaActualizacion: string;
}

export type TipoMovimientoInventario = 'entrada' | 'salida_venta' | 'merma' | 'ajuste';

export interface MovimientoInventario {
  id: string;
  insumoId: string;
  nombreInsumo: string;
  tipo: TipoMovimientoInventario;
  cantidad: number;
  costoUnitario: number;
  motivo: string;
  usuarioNombre: string;
  fecha: string;
}

export interface ConfiguracionHorario {
  diaSemana: number; // 0: Domingo, 1: Lunes, etc.
  nombreDia: string;
  horaApertura: string; // "11:00"
  horaCierre: string; // "23:00"
  activo: boolean;
}

export type WhatsAppProvider = 'meta_cloud' | 'gateway_api' | 'assisted';

export interface WhatsAppApiConfig {
  enabled: boolean;
  provider: WhatsAppProvider; // 'meta_cloud' | 'gateway_api' | 'assisted'
  // Meta Cloud API Oficial
  metaPhoneNumberId?: string;
  metaAccessToken?: string;
  metaWabaId?: string;
  // Gateway / Webhook API (Evolution API, UltraMsg, Twilio, Z-API, Custom)
  gatewayUrl?: string;
  gatewayApiKey?: string;
  gatewayInstanceId?: string;
  // Disparadores automáticos por evento de estado
  notifyOnConfirmed: boolean;
  notifyOnInPreparation: boolean;
  notifyOnOnWay: boolean;
  notifyOnDelivered: boolean;
  notifyOnCancelled: boolean;
}

export interface ConfiguracionNegocio {
  nombreNegocio: string;
  direccionNegocio?: string;
  telefonoWhatsapp: string; // Ej: "+573001234567"
  mensajeWhatsappPlantilla?: string;
  costoDomicilioBase: number;
  zonasCobertura?: string;
  tiempoEsperaRecogida?: string; // Ej: "15 - 25 min"
  tiempoEsperaDomicilio?: string; // Ej: "30 - 45 min"
  abiertoManual: boolean; // Control manual de emergencia para abrir/cerrar
  modoOperacion?: 'automatico' | 'forzar_abierto' | 'forzar_cerrado'; // Control de modo de atención
  zonaHoraria?: string; // Por defecto 'America/Bogota'
  horarioSemanal: ConfiguracionHorario[];
  cuentasTransferencia: {
    nequi: {
      numero: string;
      titular: string;
      activo: boolean;
    };
    llave: {
      numero: string;
      titular: string;
      activo: boolean;
    };
  };
  whatsappApi?: WhatsAppApiConfig;
}

export interface RegistroAuditoria {
  id: string;
  usuarioId?: string;
  usuarioNombre: string;
  accion: string;
  entidadAfectada: string;
  detalle: string;
  fechaHora: string;
}

// -------------------------------------------------------------------
// MÓDULO DE PROMOCIONES Y OFERTAS ESPECIALES
// -------------------------------------------------------------------
export type TipoPromocion = 'descuento_porcentaje' | 'precio_fijo_oferta' | 'combo_especial';

export interface Promocion {
  id: string;
  titulo: string;
  descripcion?: string;
  productoId: string; // Producto asociado
  tipo?: TipoPromocion;
  precioOriginal: number;
  precioPromocional: number;
  descuentoPorcentaje?: number;
  badgeTexto: string; // Ej: "🔥 20% OFF", "COMBO DEL DÍA", "OFERTA"
  activo: boolean;
  destacada?: boolean;
  fechaInicio?: string;
  fechaFin?: string;
  orden?: number;
  bannerImagenUrl?: string;
  bannerUrl?: string;
  limitePorPedido?: number;
}

// -------------------------------------------------------------------
// ESCANDALLO: ALERTAS DE SUBIDA DE COSTOS Y SUGERENCIA DE PRECIOS
// -------------------------------------------------------------------
export type EstadoAlertaCosto = 'pendiente' | 'aceptada' | 'descartada' | 'ajustada_manual';

export interface AlertaCostoSugerencia {
  id: string;
  productoId: string;
  productoNombre: string;
  insumoId: string;
  insumoNombre: string;
  costoInsumoAnterior: number;
  costoInsumoNuevo: number;
  costoPlatoAnterior: number;
  costoPlatoNuevo: number;
  porcentajeAumentoCosto: number;
  precioVentaActual: number;
  margenAnteriorPorcentaje: number; // Ej: 57.4%
  margenProyectadoSinAjuste: number; // Ej: 41.2%
  precioSugerido: number; // Ej: $18,500
  fechaCreacion: string;
  estado: EstadoAlertaCosto;
  precioFinalAplicado?: number;
  resueltoPor?: string;
  fechaResolucion?: string;
}

