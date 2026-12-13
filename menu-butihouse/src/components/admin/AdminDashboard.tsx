import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatters';
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Package,
  AlertTriangle,
  Flame,
  Calendar,
  BarChart3,
  PieChart as PieIcon,
  ArrowUpRight,
  Truck,
  Store,
  Clock,
  Filter,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart as RePieChart,
  Pie,
  Cell,
} from 'recharts';

type PeriodMode = 'daily' | 'monthly';
type DailyRange = '7' | '14' | '30' | 'all';

interface TrendDataPoint {
  key: string;
  label: string;
  fullLabel?: string;
  ventas: number;
  ganancia: number;
  pedidos: number;
  domicilio: number;
  recoger: number;
  entregados?: number;
  ticketPromedio?: number;
  timestamp: number;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

const MONTH_SHORT = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
];

const PIE_COLORS = [
  '#ea580c', // Orange-600
  '#f59e0b', // Amber-500
  '#10b981', // Emerald-500
  '#06b6d4', // Cyan-500
  '#6366f1', // Indigo-500
  '#ec4899', // Pink-500
  '#8b5cf6', // Violet-500
];

export const AdminDashboard: React.FC = () => {
  const { orders, products, inventory } = useApp();

  // Controls
  const [periodMode, setPeriodMode] = useState<PeriodMode>('daily');
  const [dailyRange, setDailyRange] = useState<DailyRange>('14');
  const [productMetric, setProductMetric] = useState<'qty' | 'revenue'>('qty');

  // Filter out cancelled orders for revenue calculations
  const nonCancelledOrders = useMemo(
    () => orders.filter((o) => o && o.estado !== 'Cancelado'),
    [orders]
  );

  // 1. KPI Calculations (Global / Total)
  const totalSales = useMemo(
    () => nonCancelledOrders.reduce((sum, o) => sum + (o.total || 0), 0),
    [nonCancelledOrders]
  );

  const totalEstimatedCosts = useMemo(() => {
    return nonCancelledOrders.reduce((sum, order) => {
      if (!order || !order.items) return sum;
      const orderCost = order.items.reduce((itemSum, item) => {
        const prod = products.find((p) => p.id === item.productoId);
        const unitCost = prod ? prod.costoEstimado : item.precioUnitario * 0.45;
        return itemSum + unitCost * item.cantidad;
      }, 0);
      return sum + orderCost;
    }, 0);
  }, [nonCancelledOrders, products]);

  const totalNetProfit = totalSales - totalEstimatedCosts;
  const profitMarginPercent = totalSales > 0 ? Math.round((totalNetProfit / totalSales) * 100) : 0;
  const averageTicket = nonCancelledOrders.length > 0
    ? Math.round(totalSales / nonCancelledOrders.length)
    : 0;

  // 2. Daily Sales & Orders Trend Data
  const dailyChartData = useMemo<TrendDataPoint[]>(() => {
    const map = new Map<string, TrendDataPoint>();

    nonCancelledOrders.forEach((o) => {
      if (!o.fechaCreacion) return;
      const d = new Date(o.fechaCreacion);
      if (isNaN(d.getTime())) return;

      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dateKey = `${yyyy}-${mm}-${dd}`;
      const label = `${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;

      // Calculate order cost
      const orderCost = (o.items || []).reduce((sum, it) => {
        const prod = products.find((p) => p.id === it.productoId);
        const unitCost = prod ? prod.costoEstimado : it.precioUnitario * 0.45;
        return sum + unitCost * it.cantidad;
      }, 0);

      const netProfit = (o.total || 0) - orderCost;

      const existing = map.get(dateKey) || {
        key: dateKey,
        label,
        ventas: 0,
        ganancia: 0,
        pedidos: 0,
        domicilio: 0,
        recoger: 0,
        entregados: 0,
        timestamp: new Date(yyyy, d.getMonth(), d.getDate()).getTime(),
      };

      existing.ventas += o.total || 0;
      existing.ganancia += netProfit;
      existing.pedidos += 1;
      if (o.tipoEntrega === 'domicilio') existing.domicilio += 1;
      if (o.tipoEntrega === 'recoger') existing.recoger += 1;
      if (o.estado === 'Entregado') existing.entregados = (existing.entregados || 0) + 1;

      map.set(dateKey, existing);
    });

    let sorted = Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp);

    // Apply daily range slice if selected
    if (dailyRange !== 'all') {
      const limit = parseInt(dailyRange, 10);
      if (sorted.length > limit) {
        sorted = sorted.slice(-limit);
      }
    }

    return sorted;
  }, [nonCancelledOrders, products, dailyRange]);

  // 3. Monthly Sales & Orders Trend Data
  const monthlyChartData = useMemo<TrendDataPoint[]>(() => {
    const map = new Map<string, TrendDataPoint>();

    nonCancelledOrders.forEach((o) => {
      if (!o.fechaCreacion) return;
      const d = new Date(o.fechaCreacion);
      if (isNaN(d.getTime())) return;

      const yyyy = d.getFullYear();
      const mIdx = d.getMonth();
      const monthKey = `${yyyy}-${String(mIdx + 1).padStart(2, '0')}`;
      const label = `${MONTH_SHORT[mIdx]} ${yyyy}`;
      const fullLabel = `${MONTH_NAMES[mIdx]} ${yyyy}`;

      const orderCost = (o.items || []).reduce((sum, it) => {
        const prod = products.find((p) => p.id === it.productoId);
        const unitCost = prod ? prod.costoEstimado : it.precioUnitario * 0.45;
        return sum + unitCost * it.cantidad;
      }, 0);

      const netProfit = (o.total || 0) - orderCost;

      const existing = map.get(monthKey) || {
        key: monthKey,
        label,
        fullLabel,
        ventas: 0,
        ganancia: 0,
        pedidos: 0,
        domicilio: 0,
        recoger: 0,
        ticketPromedio: 0,
        timestamp: new Date(yyyy, mIdx, 1).getTime(),
      };

      existing.ventas += o.total || 0;
      existing.ganancia += netProfit;
      existing.pedidos += 1;
      if (o.tipoEntrega === 'domicilio') existing.domicilio += 1;
      if (o.tipoEntrega === 'recoger') existing.recoger += 1;

      map.set(monthKey, existing);
    });

    const sorted = Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp);
    sorted.forEach((item) => {
      item.ticketPromedio = item.pedidos > 0 ? Math.round(item.ventas / item.pedidos) : 0;
    });

    return sorted;
  }, [nonCancelledOrders, products]);

  // 4. Products Sales Ranking & Chart Data
  const productRankingData = useMemo(() => {
    const map = new Map<string, {
      id: string;
      nombre: string;
      nombreCorto: string;
      porciones: number;
      ingresos: number;
      costo: number;
      ganancia: number;
      imagenUrl: string;
    }>();

    nonCancelledOrders.forEach((o) => {
      if (!o.items) return;
      o.items.forEach((it) => {
        const prod = products.find((p) => p.id === it.productoId);
        const unitCost = prod ? prod.costoEstimado : it.precioUnitario * 0.45;
        const totalItemCost = unitCost * it.cantidad;

        const existing = map.get(it.productoId) || {
          id: it.productoId,
          nombre: it.nombreProducto,
          nombreCorto: it.nombreProducto.length > 22
            ? `${it.nombreProducto.substring(0, 22)}...`
            : it.nombreProducto,
          porciones: 0,
          ingresos: 0,
          costo: 0,
          ganancia: 0,
          imagenUrl: prod?.imagenUrl || '/images/logobutihouse.jpeg',
        };

        existing.porciones += it.cantidad;
        existing.ingresos += it.subtotal;
        existing.costo += totalItemCost;
        existing.ganancia = existing.ingresos - existing.costo;

        map.set(it.productoId, existing);
      });
    });

    return Array.from(map.values()).sort((a, b) =>
      productMetric === 'qty' ? b.porciones - a.porciones : b.ingresos - a.ingresos
    );
  }, [nonCancelledOrders, products, productMetric]);

  // Top 5 products for charts
  const topProductsChartData = useMemo(() => {
    return productRankingData.slice(0, 6);
  }, [productRankingData]);

  // Pie chart data: shares of top products
  const productPieData = useMemo(() => {
    const top = productRankingData.slice(0, 5);
    const topIds = new Set(top.map((p) => p.id));
    const others = productRankingData.filter((p) => !topIds.has(p.id));

    const result = top.map((p) => ({
      name: p.nombreCorto,
      value: productMetric === 'qty' ? p.porciones : p.ingresos,
    }));

    if (others.length > 0) {
      const othersValue = others.reduce(
        (sum, p) => sum + (productMetric === 'qty' ? p.porciones : p.ingresos),
        0
      );
      result.push({
        name: 'Otros platos',
        value: othersValue,
      });
    }

    return result;
  }, [productRankingData, productMetric]);

  // 5. Orders by Status
  const statesCount = useMemo(() => ({
    Pendiente: orders.filter((o) => o && o.estado === 'Pendiente').length,
    Confirmado: orders.filter((o) => o && o.estado === 'Confirmado').length,
    'En preparación': orders.filter((o) => o && o.estado === 'En preparación').length,
    'En camino': orders.filter((o) => o && o.estado === 'En camino').length,
    Entregado: orders.filter((o) => o && o.estado === 'Entregado').length,
    Cancelado: orders.filter((o) => o && o.estado === 'Cancelado').length,
  }), [orders]);

  // 6. Inventory critical alerts
  const lowStock = useMemo(
    () => inventory.filter((i) => i.stockActual <= i.stockMinimo),
    [inventory]
  );

  // Peak Hours distribution analysis
  const peakHoursSummary = useMemo(() => {
    let almuerzo = 0; // 11:00 - 15:00
    let tarde = 0;    // 15:00 - 19:00
    let cena = 0;     // 19:00 - 23:00
    let otros = 0;

    orders.forEach((o) => {
      if (!o.fechaCreacion) return;
      const hour = new Date(o.fechaCreacion).getHours();
      if (hour >= 11 && hour < 15) almuerzo++;
      else if (hour >= 15 && hour < 19) tarde++;
      else if (hour >= 19 && hour <= 23) cena++;
      else otros++;
    });

    return { almuerzo, tarde, cena, otros };
  }, [orders]);

  // Active chart data based on periodMode
  const activeTrendData = periodMode === 'daily' ? dailyChartData : monthlyChartData;

  return (
    <div className="space-y-6">

      {/* Header & Controls Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-neutral-200/80 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-orange-600 text-white flex items-center justify-center shadow-xs">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-neutral-900">
              Dashboard Analítico y Financiero
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Visualización gráfica en tiempo real de ventas, platos más vendidos y tendencias de pedidos.
          </p>
        </div>

        {/* Period Selector Tabs (Día vs Mes) */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 bg-neutral-100 rounded-2xl border border-neutral-200/80">
            <button
              type="button"
              onClick={() => setPeriodMode('daily')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                periodMode === 'daily'
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Por Día</span>
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('monthly')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                periodMode === 'monthly'
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Por Mes</span>
            </button>
          </div>

          {/* Daily range selector (shown only in daily mode) */}
          {periodMode === 'daily' && (
            <div className="inline-flex items-center gap-1 bg-neutral-100 p-1 rounded-2xl border border-neutral-200/80 text-xs">
              <Filter className="w-3 h-3 text-neutral-400 ml-1.5" />
              <button
                type="button"
                onClick={() => setDailyRange('7')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-all ${
                  dailyRange === '7' ? 'bg-white text-orange-600 shadow-2xs' : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                7 días
              </button>
              <button
                type="button"
                onClick={() => setDailyRange('14')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-all ${
                  dailyRange === '14' ? 'bg-white text-orange-600 shadow-2xs' : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                14 días
              </button>
              <button
                type="button"
                onClick={() => setDailyRange('all')}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer transition-all ${
                  dailyRange === 'all' ? 'bg-white text-orange-600 shadow-2xs' : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Todo
              </button>
            </div>
          )}
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Sales */}
        <div className="p-5 bg-white rounded-3xl border border-neutral-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-bold uppercase tracking-wider">Ventas Totales</span>
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-neutral-900">
            {formatCurrency(totalSales)}
          </div>
          <div className="flex items-center gap-1 text-xs text-emerald-600 font-bold">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Ingresos netos acumulados</span>
          </div>
        </div>

        {/* Orders Count */}
        <div className="p-5 bg-white rounded-3xl border border-neutral-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-bold uppercase tracking-wider">Total Pedidos</span>
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-neutral-900">
            {orders.length}
          </div>
          <div className="text-xs text-neutral-500 font-medium">
            <span className="text-amber-600 font-bold">{statesCount.Pendiente}</span> pendientes de confirmación
          </div>
        </div>

        {/* Average Ticket */}
        <div className="p-5 bg-white rounded-3xl border border-neutral-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-bold uppercase tracking-wider">Ticket Promedio</span>
            <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-neutral-900">
            {formatCurrency(averageTicket)}
          </div>
          <div className="text-xs text-neutral-500 font-medium">
            Por orden confirmada
          </div>
        </div>

        {/* Profit Margin */}
        <div className="p-5 bg-white rounded-3xl border border-neutral-200/80 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-xs font-bold uppercase tracking-wider">Ganancia Neta Estimada</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600">
            {formatCurrency(totalNetProfit)}
          </div>
          <div className="text-xs text-emerald-700 font-bold">
            Margen de contribución: {profitMarginPercent}%
          </div>
        </div>
      </div>

      {/* 1. MAIN SALES CHART (Daily or Monthly) */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-neutral-100">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-orange-600" />
              <h3 className="font-bold text-neutral-900 text-base sm:text-lg">
                {periodMode === 'daily'
                  ? 'Evolución de Ventas Diarias'
                  : 'Evolución de Ventas Mensuales'}
              </h3>
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">
              {periodMode === 'daily'
                ? 'Monitorea las ventas brutas y el margen de ganancia día a día'
                : 'Histórico consolidado mes a mes con ingresos y rentabilidad estimada'}
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5 text-neutral-700">
              <span className="w-3 h-3 rounded-md bg-orange-500" />
              <span>Ventas Brutas ($)</span>
            </div>
            <div className="flex items-center gap-1.5 text-neutral-700">
              <span className="w-3 h-3 rounded-md bg-emerald-500" />
              <span>Ganancia Neta ($)</span>
            </div>
          </div>
        </div>

        {activeTrendData.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-neutral-400 text-xs">
            <Calendar className="w-8 h-8 text-neutral-300 mb-2" />
            <p>No se encontraron registros de ventas para este período.</p>
          </div>
        ) : (
          <div className="w-full h-72 sm:h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={activeTrendData}
                margin={{ top: 10, right: 10, left: 10, bottom: 20 }}
              >
                <defs>
                  <linearGradient id="ventasGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ea580c" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#ea580c" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="gananciaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 600 }}
                  dy={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                  width={48}
                />
                <Tooltip
                  formatter={(val: any, name: any) => [
                    formatCurrency(Number(val) || 0),
                    name === 'ventas' ? 'Ventas Brutas' : 'Ganancia Neta'
                  ]}
                  labelFormatter={(lbl) => `Período: ${lbl}`}
                  contentStyle={{
                    backgroundColor: '#171717',
                    borderColor: '#262626',
                    borderRadius: '16px',
                    color: '#fff',
                    fontSize: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                  }}
                  itemStyle={{ padding: '2px 0' }}
                />
                <Area
                  type="monotone"
                  dataKey="ventas"
                  name="ventas"
                  stroke="#ea580c"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#ventasGradient)"
                  dot={{ r: 3, fill: '#ea580c', strokeWidth: 0 }}
                  activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="ganancia"
                  name="ganancia"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#gananciaGradient)"
                  dot={{ r: 3, fill: '#10b981', strokeWidth: 0 }}
                  activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 2. ORDER TRENDS CHART (Pedidos día a día / mes a mes) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Order Volume Bar/Line Chart */}
        <div className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-neutral-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                <h3 className="font-bold text-neutral-900 text-base">
                  Tendencias en Cantidad de Pedidos ({periodMode === 'daily' ? 'Diario' : 'Mensual'})
                </h3>
              </div>
              <p className="text-xs text-neutral-500 mt-0.5">
                Volumen de órdenes recibidas según método de entrega (Domicilios vs Recoger)
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs font-semibold">
              <div className="flex items-center gap-1.5 text-neutral-600">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <span>Domicilio</span>
              </div>
              <div className="flex items-center gap-1.5 text-neutral-600">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
                <span>Recoger</span>
              </div>
            </div>
          </div>

          <div className="w-full h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={activeTrendData}
                margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={{ stroke: '#e5e7eb' }}
                  tick={{ fontSize: 11, fill: '#6b7280', fontWeight: 600 }}
                  dy={6}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                  allowDecimals={false}
                  width={30}
                />
                <Tooltip
                  formatter={(val: any, name: any) => [
                    `${val} pedidos`,
                    name === 'domicilio' ? 'A Domicilio' : 'Para Recoger'
                  ]}
                  contentStyle={{
                    backgroundColor: '#171717',
                    borderColor: '#262626',
                    borderRadius: '16px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="domicilio"
                  name="domicilio"
                  stackId="a"
                  fill="#3b82f6"
                  radius={[0, 0, 0, 0]}
                />
                <Bar
                  dataKey="recoger"
                  name="recoger"
                  stackId="a"
                  fill="#818cf8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Operational Flow: Peak hours & delivery stats */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 shadow-2xs space-y-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-2 border-b border-neutral-100">
              <Clock className="w-4 h-4 text-orange-600" />
              <h3 className="font-bold text-neutral-900 text-base">
                Horarios y Demanda
              </h3>
            </div>
            <p className="text-xs text-neutral-500 mt-1">
              Concentración de pedidos durante la jornada
            </p>

            <div className="space-y-3 mt-4">
              <div className="p-3 rounded-2xl bg-orange-50/60 border border-orange-100">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-neutral-800">Almuerzo (11:00 - 15:00)</span>
                  <span className="font-black text-orange-700">{peakHoursSummary.almuerzo} pedidos</span>
                </div>
                <div className="w-full h-1.5 bg-orange-200/50 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-orange-500 rounded-full"
                    style={{
                      width: `${orders.length > 0 ? (peakHoursSummary.almuerzo / orders.length) * 100 : 0}%`
                    }}
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-amber-50/60 border border-amber-100">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-neutral-800">Tarde (15:00 - 19:00)</span>
                  <span className="font-black text-amber-700">{peakHoursSummary.tarde} pedidos</span>
                </div>
                <div className="w-full h-1.5 bg-amber-200/50 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{
                      width: `${orders.length > 0 ? (peakHoursSummary.tarde / orders.length) * 100 : 0}%`
                    }}
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-indigo-50/60 border border-indigo-100">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-neutral-800">Cena (19:00 - 23:00)</span>
                  <span className="font-black text-indigo-700">{peakHoursSummary.cena} pedidos</span>
                </div>
                <div className="w-full h-1.5 bg-indigo-200/50 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{
                      width: `${orders.length > 0 ? (peakHoursSummary.cena / orders.length) * 100 : 0}%`
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-neutral-100 flex items-center justify-between text-xs text-neutral-600">
            <span className="font-medium">Total de órdenes auditadas:</span>
            <span className="font-bold text-neutral-900">{orders.length} pedidos</span>
          </div>
        </div>

      </div>

      {/* 3. TOP SELLING PRODUCTS SECTION (Charts & Ranking) */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 shadow-2xs space-y-6">
        
        {/* Section Header with Metric Switch */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 text-base sm:text-lg">
                Productos y Platos Más Vendidos
              </h3>
              <p className="text-xs text-neutral-500">
                Ranking de ventas por volumen de porciones e ingresos generados
              </p>
            </div>
          </div>

          {/* Metric Selector (Porciones vs Ingresos) */}
          <div className="inline-flex p-1 bg-neutral-100 rounded-2xl border border-neutral-200/80 self-start sm:self-auto text-xs">
            <button
              type="button"
              onClick={() => setProductMetric('qty')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                productMetric === 'qty'
                  ? 'bg-white text-orange-600 shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              Por Porciones
            </button>
            <button
              type="button"
              onClick={() => setProductMetric('revenue')}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer ${
                productMetric === 'revenue'
                  ? 'bg-white text-orange-600 shadow-2xs'
                  : 'text-neutral-600 hover:text-neutral-950'
              }`}
            >
              Por Ingresos ($)
            </button>
          </div>
        </div>

        {/* Charts Grid: Horizontal Bar Chart + Donut Pie Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Horizontal Bar Chart */}
          <div className="lg:col-span-2 space-y-2">
            <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wider">
              Top Platos Estrella ({productMetric === 'qty' ? 'Volumen en Unidades' : 'Facturación en COP'})
            </h4>
            
            <div className="w-full h-64 sm:h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topProductsChartData}
                  layout="vertical"
                  margin={{ top: 10, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                  <XAxis
                    type="number"
                    tickLine={false}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tick={{ fontSize: 10, fill: '#9ca3af' }}
                    tickFormatter={(val) =>
                      productMetric === 'revenue'
                        ? `$${(val / 1000).toFixed(0)}k`
                        : `${val}`
                    }
                  />
                  <YAxis
                    type="category"
                    dataKey="nombreCorto"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#374151', fontWeight: 600 }}
                    width={110}
                  />
                  <Tooltip
                    formatter={(val: any) => [
                      productMetric === 'revenue' ? formatCurrency(Number(val)) : `${val} porciones`,
                      productMetric === 'revenue' ? 'Ingresos' : 'Porciones'
                    ]}
                    contentStyle={{
                      backgroundColor: '#171717',
                      borderColor: '#262626',
                      borderRadius: '16px',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey={productMetric === 'qty' ? 'porciones' : 'ingresos'}
                    fill="#ea580c"
                    radius={[0, 8, 8, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Donut Chart: Sales Share */}
          <div className="space-y-2 flex flex-col items-center justify-center">
            <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wider self-start">
              Participación en Ventas
            </h4>

            <div className="w-full h-52 sm:h-60 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={productPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {productPieData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [
                      productMetric === 'revenue' ? formatCurrency(Number(val)) : `${val} porciones`,
                      'Aporte'
                    ]}
                    contentStyle={{
                      backgroundColor: '#171717',
                      borderColor: '#262626',
                      borderRadius: '16px',
                      color: '#fff',
                      fontSize: '11px',
                    }}
                  />
                </RePieChart>
              </ResponsiveContainer>

              {/* Center Stat Badge in Donut */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[10px] uppercase font-bold text-neutral-400">Total</span>
                <span className="text-xs sm:text-sm font-black text-neutral-900">
                  {productMetric === 'qty'
                    ? `${productRankingData.reduce((s, p) => s + p.porciones, 0)} u`
                    : `$${(totalSales / 1000).toFixed(0)}k`}
                </span>
              </div>
            </div>

            {/* Micro legend */}
            <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-neutral-600 max-w-xs">
              {productPieData.slice(0, 4).map((entry, idx) => (
                <div key={idx} className="flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                  />
                  <span className="truncate max-w-[90px]">{entry.name}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Detailed Top Products Cards */}
        <div className="pt-2 border-t border-neutral-100">
          <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-3">
            Detalle por Plato Despachado
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {productRankingData.slice(0, 6).map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-neutral-50/80 border border-neutral-200/70 hover:border-orange-200 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-6 h-6 rounded-lg text-xs font-black flex items-center justify-center shrink-0 ${
                    idx === 0
                      ? 'bg-amber-500 text-white'
                      : idx === 1
                      ? 'bg-neutral-300 text-neutral-800'
                      : idx === 2
                      ? 'bg-amber-700 text-white'
                      : 'bg-neutral-200 text-neutral-600'
                  }`}>
                    #{idx + 1}
                  </span>
                  <img
                    src={item.imagenUrl}
                    alt={item.nombre}
                    className="w-10 h-10 rounded-xl object-cover border border-neutral-200 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="min-w-0">
                    <h5 className="font-bold text-neutral-900 text-xs truncate">
                      {item.nombre}
                    </h5>
                    <p className="text-[11px] text-neutral-500">
                      {item.porciones} porciones despachadas
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-2">
                  <span className="font-black text-neutral-900 text-xs sm:text-sm block">
                    {formatCurrency(item.ingresos)}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-600 block">
                    +{formatCurrency(item.ganancia)} neta
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* 4. ORDERS STATUS DISTRIBUTION & INVENTORY CONTROL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Orders by State */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-neutral-900 text-base">
              Distribución de Pedidos por Estado
            </h3>
            <span className="text-xs text-neutral-400 font-medium">Total: {orders.length}</span>
          </div>

          <div className="space-y-3 pt-2">
            {Object.entries(statesCount).map(([stateName, count]) => {
              const pct = orders.length > 0 ? Math.round((count / orders.length) * 100) : 0;
              return (
                <div key={stateName} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-neutral-700">{stateName}</span>
                    <span className="font-bold text-neutral-900">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        stateName === 'Pendiente'
                          ? 'bg-amber-500'
                          : stateName === 'Confirmado'
                          ? 'bg-blue-500'
                          : stateName === 'En preparación'
                          ? 'bg-purple-500'
                          : stateName === 'En camino'
                          ? 'bg-indigo-500'
                          : stateName === 'Entregado'
                          ? 'bg-emerald-500'
                          : 'bg-rose-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Inventory Critical Alerts */}
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-200/80 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-neutral-900 text-base">
                Control de Insumos Críticos
              </h3>
            </div>
            <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
              {lowStock.length} en alerta
            </span>
          </div>

          {lowStock.length === 0 ? (
            <p className="text-xs text-neutral-500 text-center py-6">
              Todos los insumos e ingredientes cuentan con existencias por encima del umbral mínimo requerido.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {lowStock.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-bold text-neutral-900 text-xs">{item.nombre}</h4>
                    <span className="text-[11px] text-neutral-500">
                      Mínimo: {item.stockMinimo} {item.unidadMedida}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-black text-rose-600 block">
                      {item.stockActual} {item.unidadMedida}
                    </span>
                    <span className="text-[10px] font-bold text-rose-700 uppercase">
                      Reabastecer
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
