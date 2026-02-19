"use client";

import { cn } from "@/lib/utils";
import { formatINRCompact } from "@/lib/format";
import { formatMonthYear } from "@/lib/format";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { TrendIndicator } from "@/types/dashboard";

interface TrendCardProps {
  yearMonth: string;
  value: number;
  trend?: TrendIndicator;
  label?: string;
  color?: string;
}

export function TrendCard({ yearMonth, value, trend, label, color }: TrendCardProps) {
  return (
    <div className="bg-card border border-border rounded-xl p-5 text-center">
      <div className="text-[13px] text-muted font-medium mb-1.5">
        {formatMonthYear(yearMonth)}
      </div>
      <div
        className="text-2xl font-bold font-mono"
        style={{ color: color || "#eef0f6" }}
      >
        {formatINRCompact(value)}
      </div>
      {trend && (
        <div
          className={cn(
            "text-[11px] mt-1.5 flex items-center justify-center gap-1",
            trend.direction === "up" && "text-ca-green",
            trend.direction === "down" && "text-ca-red",
            trend.direction === "flat" && "text-muted"
          )}
        >
          {trend.direction === "up" && <TrendingUp size={12} />}
          {trend.direction === "down" && <TrendingDown size={12} />}
          {trend.direction === "flat" && <Minus size={12} />}
          {trend.direction !== "flat"
            ? `${trend.percentChange > 0 ? "+" : ""}${trend.percentChange.toFixed(0)}%`
            : "Flat"}
        </div>
      )}
      {label && <div className="text-[11px] text-muted mt-1">{label}</div>}
    </div>
  );
}
