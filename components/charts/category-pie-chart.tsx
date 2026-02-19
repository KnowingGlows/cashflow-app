"use client";

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { formatINR, formatPercent } from "@/lib/format";
import { CATEGORY_CONFIG } from "@/lib/constants";
import type { TransactionCategory } from "@/lib/constants";

interface PieData {
  category: string;
  amount: number;
}

interface CategoryPieChartProps {
  data: PieData[];
  title?: string;
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.[0]) return null;
  const d = payload[0].payload;
  const config = CATEGORY_CONFIG[d.category as TransactionCategory];
  return (
    <div className="bg-card-2 border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="text-white font-medium">{config?.label || d.category}</p>
      <p className="font-mono text-foreground">{formatINR(d.amount)}</p>
    </div>
  );
}

export function CategoryPieChart({ data, title }: CategoryPieChartProps) {
  const total = data.reduce((s, d) => s + d.amount, 0);

  return (
    <div>
      {title && (
        <h4 className="text-xs uppercase tracking-wider text-muted font-medium mb-3">
          {title}
        </h4>
      )}
      <div className="flex items-center gap-6">
        <div className="w-[180px] h-[180px] flex-shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie
                data={data}
                dataKey="amount"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={45}
                outerRadius={80}
                paddingAngle={2}
                stroke="none"
              >
                {data.map((d, i) => (
                  <Cell
                    key={i}
                    fill={CATEGORY_CONFIG[d.category as TransactionCategory]?.color || "#4b5563"}
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="flex-1 space-y-1.5 max-h-[180px] overflow-y-auto">
          {data
            .sort((a, b) => b.amount - a.amount)
            .map((d) => {
              const config = CATEGORY_CONFIG[d.category as TransactionCategory];
              const pct = total > 0 ? (d.amount / total) * 100 : 0;
              return (
                <div key={d.category} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: config?.color || "#6b7280" }}
                    />
                    <span className="text-foreground truncate">
                      {config?.shortLabel || d.category}
                    </span>
                  </div>
                  <span className="text-muted font-mono ml-2">
                    {formatPercent(pct)}
                  </span>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
