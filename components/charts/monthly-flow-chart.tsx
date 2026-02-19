"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import { formatINRCompact } from "@/lib/format";

interface FlowData {
  period: string;
  credits: number;
  debits: number;
  netFlow: number;
}

interface MonthlyFlowChartProps {
  data: FlowData[];
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload) return null;
  return (
    <div className="bg-card-2 border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="text-white font-medium mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="font-mono">
          {p.name}: {formatINRCompact(p.value)}
        </p>
      ))}
    </div>
  );
}

export function MonthlyFlowChart({ data }: MonthlyFlowChartProps) {
  return (
    <div className="w-full h-[280px]">
      <ResponsiveContainer>
        <BarChart data={data} barGap={4}>
          <XAxis
            dataKey="period"
            tick={{ fill: "#5a6078", fontSize: 11 }}
            axisLine={{ stroke: "#1a1e2a" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#5a6078", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatINRCompact(v)}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="#1a1e2a" />
          <Bar dataKey="credits" name="Credits" fill="#34d399" radius={[4, 4, 0, 0]} />
          <Bar dataKey="debits" name="Debits" fill="#f87171" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function NetFlowChart({ data }: { data: FlowData[] }) {
  return (
    <div className="w-full h-[200px]">
      <ResponsiveContainer>
        <BarChart data={data}>
          <XAxis
            dataKey="period"
            tick={{ fill: "#5a6078", fontSize: 11 }}
            axisLine={{ stroke: "#1a1e2a" }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "#5a6078", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => formatINRCompact(v)}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine y={0} stroke="#5a6078" strokeDasharray="3 3" />
          <Bar dataKey="netFlow" name="Net Flow" radius={[4, 4, 0, 0]}>
            {data.map((entry, i) => (
              <Cell key={i} fill={entry.netFlow >= 0 ? "#34d399" : "#f87171"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
