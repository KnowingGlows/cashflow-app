"use client";

import { formatINR, formatPercent } from "@/lib/format";

export interface BarItem {
  label: string;
  amount: number;
  color: string;
  gradient?: string;
}

interface BarChartRowsProps {
  items: BarItem[];
  maxAmount?: number;
}

export function BarChartRows({ items, maxAmount }: BarChartRowsProps) {
  const max = maxAmount || Math.max(...items.map((i) => i.amount), 1);
  const total = items.reduce((s, i) => s + i.amount, 0);

  return (
    <div className="space-y-2">
      {items.map((item, i) => {
        const widthPct = Math.max((item.amount / max) * 100, 1);
        const sharePct = total > 0 ? (item.amount / total) * 100 : 0;

        return (
          <div key={i} className="flex items-center gap-1.5">
            <div className="w-[200px] lg:w-[220px] text-[11.5px] text-foreground flex-shrink-0 text-right pr-2.5 whitespace-nowrap overflow-hidden text-ellipsis">
              {item.label}
            </div>
            <div className="flex-1 h-[22px] bg-card-2 rounded border border-border overflow-hidden">
              <div
                className="h-full rounded-[3px] bar-fill-animate"
                style={{
                  width: `${widthPct}%`,
                  background: item.gradient || item.color,
                }}
              />
            </div>
            <div
              className="w-[100px] text-xs font-semibold flex-shrink-0 font-mono"
              style={{ color: item.color }}
            >
              {formatINR(item.amount)}
            </div>
            <div className="w-[48px] text-right text-[11px] text-muted flex-shrink-0">
              {formatPercent(sharePct)}
            </div>
          </div>
        );
      })}
    </div>
  );
}
