export type Daily = {
  date: string;
  region: string;
  channel: string;
  revenue: number;
  margin: number;
  orders: number;
  digital: number;
  ontime: number;
  units: number;
};
export type Customer = {
  id: string;
  name: string;
  region: string;
  channel: string;
  revenue: number;
  orders: number;
  digital: number;
  adoption: number;
  potential: number;
  priority: number;
  reason: string;
};
export type Product = {
  id: string;
  name: string;
  category: string;
  pack: string;
  price: number;
  margin: number;
  color: string;
  stock: number;
  title: boolean;
  image: boolean;
  description: boolean;
  unit: boolean;
  active: boolean;
  volumeMl?: number;
  unitsPerCase?: number;
  logisticUnitsPerCase?: number;
};
export type Ticket = {
  id: string;
  customer: string;
  customer_id: string;
  region: string;
  subject: string;
  category: string;
  age: number;
  sla: number;
  team: string;
  status: string;
  priority: string;
};
export type Forecast = {
  history: { date: string; actual: number }[];
  future: { date: string; forecast: number; lower: number; upper: number }[];
  weights: number[];
};
export type Metrics = {
  wape: number;
  baseline_wape: number;
  mae: number;
  coverage: number;
  radius: number;
  test_start: string;
  test_end: string;
  training_end: string;
  calibration_start: string;
  calibration_end: string;
};
export type Platform = {
  meta: {
    seed: number;
    asof: string;
    start: string;
    synthetic: boolean;
    customers: number;
    orders: number;
    version: string;
  };
  regions: string[];
  channels: string[];
  daily: Daily[];
  customers: Customer[];
  products: Product[];
  tickets: Ticket[];
  forecasts: Record<string, Forecast>;
  metrics: Record<string, Metrics>;
};
export const money = (n: number, compact = true) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: compact ? 1 : 0,
    ...(compact && Math.abs(n) >= 1000 ? { notation: "compact" as const } : {}),
  }).format(n);
export const number = (n: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(n);
export const percent = (n: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(n) + " %";
export function shiftDate(iso: string, n: number) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export function windowRows(
  rows: Daily[],
  asof: string,
  days: number,
  region = "France",
  channel = "Tous les circuits",
  offset = 0,
) {
  const end = shiftDate(asof, -offset),
    start = shiftDate(end, 1 - days);
  return rows.filter(
    (r) =>
      r.date >= start &&
      r.date <= end &&
      (region === "France" || r.region === region) &&
      (channel === "Tous les circuits" || r.channel === channel),
  );
}
export function summarize(rows: Daily[]) {
  const total = rows.reduce(
    (a, r) => ({
      revenue: a.revenue + r.revenue,
      margin: a.margin + r.margin,
      orders: a.orders + r.orders,
      digital: a.digital + r.digital,
      ontime: a.ontime + r.ontime,
      units: a.units + r.units,
    }),
    { revenue: 0, margin: 0, orders: 0, digital: 0, ontime: 0, units: 0 },
  );
  return {
    ...total,
    adoption: total.orders ? (100 * total.digital) / total.orders : 0,
    service: total.orders ? (100 * total.ontime) / total.orders : 0,
    marginRate: total.revenue ? (100 * total.margin) / total.revenue : 0,
  };
}
export function chartRows(rows: Daily[]) {
  const map = new Map<
    string,
    { date: string; revenue: number; digital: number; orders: number }
  >();
  for (const r of rows) {
    const x = map.get(r.date) || {
      date: r.date,
      revenue: 0,
      digital: 0,
      orders: 0,
    };
    x.revenue += r.revenue;
    x.digital += r.digital;
    x.orders += r.orders;
    map.set(r.date, x);
  }
  return [...map.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((x) => ({
      ...x,
      digitalRevenueShare: x.orders ? (x.digital / x.orders) * 100 : 0,
      label: new Date(x.date + "T12:00:00").toLocaleDateString("fr-FR", {
        day: "numeric",
        month: "short",
      }),
    }));
}
export const quality = (p: Product) =>
  Math.round(
    (100 * [p.title, p.image, p.description, p.unit].filter(Boolean).length) /
      4,
  );
export const issues = (p: Product) =>
  [
    !p.title && "Titre absent",
    !p.image && "Visuel absent",
    !p.description && "Description absente",
    !p.unit && "Unité absente",
  ].filter(Boolean) as string[];
export function scenario(
  base: number,
  marginRate: number,
  priceChange: number,
  elasticity: number,
  promo: number,
) {
  const price = 1 + priceChange / 100 - promo / 100;
  const volume = Math.pow(price, elasticity);
  const revenue = base * price * volume;
  const cost = base * (1 - marginRate) * volume;
  return {
    revenue,
    contribution: revenue - cost,
    volumeChange: (volume - 1) * 100,
    delta: revenue - base,
    marginRate: revenue ? ((revenue - cost) / revenue) * 100 : 0,
  };
}
export function csv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const keys = Object.keys(rows[0]);
  const cell = (v: unknown) => {
    let s = String(v ?? "");
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  return (
    "\ufeff" +
    [
      keys.map(cell).join(";"),
      ...rows.map((r) => keys.map((k) => cell(r[k])).join(";")),
    ].join("\r\n")
  );
}
