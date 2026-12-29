"use client";

import { adminFetcher } from "@/lib/admin/fetcher";
import useSWR from "swr";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatARS } from "@/lib/utils";

interface Bucket {
  revenue: number;
  profit: number;
  units: number;
}

interface ReportsData {
  byCategory: Record<string, Bucket>;
  byChannel:  Record<string, Bucket>;
  byPayment:  Record<string, Bucket>;
}

const fetcher = adminFetcher<ReportsData>;

const LABELS: Record<string, string> = { online: "Web", offline: "En persona", transfer: "Transferencia web", transferencia: "Transferencia en persona" };

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; dataKey: string }>;
  label?: string;
}

function ChartTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-brand-green border border-green-mid px-3 py-2 text-xs text-brand-cream space-y-1">
      <p className="font-bold capitalize">{label}</p>
      {payload.map((e) => (
        <p key={e.dataKey}>
          {e.dataKey === "revenue" ? "Ingresos" : "Ganancia"}: {formatARS(e.value)}
        </p>
      ))}
    </div>
  );
}

function StatRow({ label, bucket }: { label: string; bucket: Bucket }) {
  const margin =
    bucket.revenue > 0
      ? Math.round((bucket.profit / bucket.revenue) * 100)
      : 0;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3 border-b border-border last:border-0">
      <span className="label-tag text-xs capitalize">{label}</span>
      <div className="flex gap-6 text-sm">
        <span className="text-muted-foreground">{bucket.units} u.</span>
        <span>{formatARS(bucket.revenue)}</span>
        <span className="text-green-600">{formatARS(bucket.profit)}</span>
        <span className="label-tag text-xs text-muted-foreground">{margin}%</span>
      </div>
    </div>
  );
}

export default function ReportsClient() {
  const { data, error, isLoading } = useSWR<ReportsData>("/api/admin/reports", fetcher);

  const categoryData = data
    ? Object.entries(data.byCategory).map(([name, v]) => ({ name, ...v }))
    : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-4xl">Reportes</h1>
        <p className="text-sm text-muted-foreground mt-1">Datos del mes en curso.</p>
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error.message}</p>}

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-muted h-40 animate-pulse" />
          ))}
        </div>
      ) : data ? (
        <>
          {/* Revenue by category — bar chart */}
          <div className="bg-card border border-border p-6">
            <p className="label-tag text-xs text-muted-foreground mb-6">
              INGRESOS POR CATEGORÍA
            </p>
            {categoryData.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin ventas este mes.</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart
                  data={categoryData}
                  margin={{ top: 4, right: 8, left: 8, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#f4b8c3"
                    strokeOpacity={0.4}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: "#75636a" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12, fill: "#75636a" }}
                    tickFormatter={(v: number) =>
                      v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`
                    }
                    tickLine={false}
                    axisLine={false}
                    width={48}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="revenue" fill="#860016" maxBarSize={48} />
                  <Bar dataKey="profit"  fill="#c4607c" maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Channel breakdown */}
          <div className="bg-card border border-border p-6">
            <p className="label-tag text-xs text-muted-foreground mb-4">
              VENTAS POR CANAL
            </p>
            {Object.entries(data.byChannel).map(([key, bucket]) => (
              <StatRow key={key} label={LABELS[key] ?? key} bucket={bucket} />
            ))}
          </div>

          {/* Payment breakdown */}
          <div className="bg-card border border-border p-6">
            <p className="label-tag text-xs text-muted-foreground mb-4">
              VENTAS POR MÉTODO DE PAGO
            </p>
            {Object.entries(data.byPayment).map(([key, bucket]) => (
              <StatRow key={key} label={LABELS[key] ?? key} bucket={bucket} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
