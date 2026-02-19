"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { formatINRCompact } from "@/lib/format";

interface TrendData {
  period: string;
  value: number;
}

interface TrendLineChartProps {
  data: TrendData[];
  color?: string;
  height?: number;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.[0]) return null;
  return (
    <div className="bg-card-2 border border-border rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="text-white font-medium">{label}</p>
      <p className="font-mono" style={{ color: payload[0].stroke }}>
        {formatINRCompact(payload[0].value)}
      </p>
    </div>
  );
}

export function TrendLineChart({
  data,
  color = "#a78bfa",
  height = 200,
}: TrendLineChartProps) {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer>
        <AreaChart data={data}>
          <defs>
            <linearGradient id={`grad-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a1e2a" />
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
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={`url(#grad-${color.replace("#", "")})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface MultiTrendData {
  period: string;
  [key: string]: string | number;
}

interface MultiTrendLineChartProps {
  data: MultiTrendData[];
  lines: Array<{ dataKey: string; color: string; label: string }>;
  height?: number;
}

export function MultiTrendLineChart({
  data,
  lines,
  height = 280,
}: MultiTrendLineChartProps) {
  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer>
        <AreaChart data={data}>
          <defs>
            {lines.map((line) => (
              <linearGradient
                key={line.dataKey}
                id={`mgrad-${line.dataKey}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={line.color} stopOpacity={0.2} />
                <stop offset="100%" stopColor={line.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1a1e2a" />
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
          {lines.map((line) => (
            <Area
              key={line.dataKey}
              type="monotone"
              dataKey={line.dataKey}
              name={line.label}
              stroke={line.color}
              strokeWidth={2}
              fill={`url(#mgrad-${line.dataKey})`}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
