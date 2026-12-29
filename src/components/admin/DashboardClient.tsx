"use client";

import { useState } from "react";
import { adminFetcher } from "@/lib/admin/fetcher";
import useSWR from "swr";
import type { DashboardMetrics } from "@/types";
import { formatARS } from "@/lib/utils";
import MetricCard from "./MetricCard";
import SalesChart from "./SalesChart";
import TopProductsTable from "./TopProductsTable";
import LowStockAlert from "./LowStockAlert";

type Period = DashboardMetrics["period"];

const PERIODS: { key: Period; label: string }[] = [
  { key: "today", label: "HOY" },
  { key: "week",  label: "SEMANA" },
  { key: "month", label: "MES" },
  { key: "all",   label: "TODO" },
];

const fetcher = adminFetcher<DashboardMetrics>;

function SkeletonCard() {
  return <div className="bg-muted h-28 animate-pulse" />;
}

export default function DashboardClient() {
  const [period, setPeriod] = useState<Period>("month");
  const { data, error, isLoading } = useSWR<DashboardMetrics>(
    `/api/admin/dashboard?period=${period}`,
    fetcher
  );

  return (
    <div className="space-y-8">
      {/* Period selector */}
      <div className="flex flex-wrap gap-1">
        {PERIODS.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setPeriod(key)}
            className={`label-tag text-xs px-4 py-2 transition-colors ${
              period === key
                ? "bg-brand-green text-brand-cream"
                : "border border-border text-muted-foreground hover:border-brand-green hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error.message}</p>}

      {/* Metric cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? (
          [...Array(7)].map((_, i) => <SkeletonCard key={i} />)
        ) : data ? (
          <>
            <MetricCard label="INGRESOS"        value={data.revenue}          format="currency" />
            <MetricCard label="GASTOS"          value={data.expenses_total}   format="currency" negative />
            <MetricCard
              label="GANANCIA NETA"
              value={data.net_profit}
              format="currency"
              sub={`Bruta (sin gastos): ${formatARS(data.profit)}`}
            />
            <MetricCard label="MARGEN PROMEDIO" value={data.margin_avg}       format="percent" />
            <MetricCard label="VENTAS"          value={data.sales_count}      format="number" />
            <MetricCard
              label="STOCK AL COSTO"
              value={data.stock_value_cost}
              format="currency"
              sub={`Valor venta: ${formatARS(data.stock_value_sale)}`}
            />
            <MetricCard label="COSTO DE LO VENDIDO" value={data.cogs}             format="currency" />
          </>
        ) : null}
      </div>

      {/* Sales chart */}
      {!isLoading && data && (
        <div className="bg-card border border-border p-4 sm:p-6">
          <p className="label-tag text-xs text-muted-foreground mb-6">
            INGRESOS VS GANANCIA
          </p>
          <SalesChart data={data.sales_by_day} />
          <div className="flex gap-4 sm:p-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-brand-green" />
              <span className="label-tag text-xs text-muted-foreground">INGRESOS</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-0.5 bg-[#c4607c]" />
              <span className="label-tag text-xs text-muted-foreground">GANANCIA</span>
            </div>
          </div>
        </div>
      )}

      {/* Bottom grid */}
      {!isLoading && data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:p-6">
          <TopProductsTable products={data.top_products} />
          <LowStockAlert    items={data.low_stock} soldOut={data.sold_out} />
        </div>
      )}
    </div>
  );
}
