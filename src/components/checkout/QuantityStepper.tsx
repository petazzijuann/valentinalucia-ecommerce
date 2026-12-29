"use client";

import { Minus, Plus } from "lucide-react";

interface Props {
  value: number;
  /** Tope: unidades en stock. */
  max?: number;
  onChange: (value: number) => void;
  label: string;
  size?: "sm" | "md";
}

export default function QuantityStepper({ value, max, onChange, label, size = "md" }: Props) {
  const box = `flex items-center justify-center rounded-full transition-colors hover:bg-brand-cream disabled:opacity-30 disabled:hover:bg-transparent ${
    size === "sm" ? "h-9 w-9" : "h-11 w-11"
  }`;
  const atMax = max !== undefined && max > 0 && value >= max;
  return (
    <div className="flex items-center rounded-full border border-border bg-white" role="group" aria-label={label}>
      <button type="button" onClick={() => onChange(value - 1)} aria-label="Restar una unidad" className={box}>
        <Minus size={15} strokeWidth={1.75} />
      </button>
      <span aria-live="polite" className="min-w-6 text-center tabular-nums">{value}</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={atMax}
        aria-label={atMax ? "No hay más unidades en stock" : "Sumar una unidad"}
        className={box}
      >
        <Plus size={15} strokeWidth={1.75} />
      </button>
    </div>
  );
}
