"use client";

import { useEffect, useState } from "react";
import { getPeriodSummaries } from "@/lib/firestore";
import type { PeriodSummary } from "@/types/dashboard";
import { MultiTrendLineChart } from "@/components/charts/trend-line-chart";
import { TrendCard } from "@/components/dashboard/trend-card";
import { InsightCard } from "@/components/dashboard/insight-card";
import { formatINR, formatINRCompact, formatShortMonth, formatMonthYear } from "@/lib/format";
import { Upload } from "lucide-react";
import Link from "next/link";

type MetricKey =
  | "totalCredits"
  | "totalDebits"
  | "netFlow"
  | "payuRevenue"
  | "codRevenue"
  | "totalAdSpend"
  | "facebookAdSpend"
  | "vendorPayments"
  | "shippingCosts"
  | "foodDelivery"
  | "saasTools"
  | "razorpayPayouts"
  | "selfTransfersOut";

const METRICS: Array<{ key: MetricKey; label: string; color: string }> = [
  { key: "totalCredits", label: "Total Revenue", color: "#34d399" },
  { key: "totalDebits", label: "Total Expenses", color: "#f87171" },
  { key: "netFlow", label: "Net Flow", color: "#60a5fa" },
  { key: "payuRevenue", label: "PayU Revenue", color: "#34d399" },
  { key: "codRevenue", label: "COD Revenue", color: "#22d3ee" },
  { key: "totalAdSpend", label: "Total Ad Spend", color: "#3b82f6" },
  { key: "facebookAdSpend", label: "Facebook Ads", color: "#3b82f6" },
  { key: "vendorPayments", label: "Vendor Payments", color: "#fbbf24" },
  { key: "shippingCosts", label: "Shipping Costs", color: "#22d3ee" },
  { key: "foodDelivery", label: "Food & Groceries", color: "#fb923c" },
  { key: "saasTools", label: "SaaS/Tools", color: "#818cf8" },
  { key: "razorpayPayouts", label: "Razorpay Payouts", color: "#60a5fa" },
  { key: "selfTransfersOut", label: "Self Transfers Out", color: "#9ca3af" },
];

export default function TrendsPage() {
  const [periods, setPeriods] = useState<PeriodSummary[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>("totalCredits");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getPeriodSummaries();
        setPeriods(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 rounded-full border-2 border-ca-purple border-t-transparent animate-spin" />
      </div>
    );
  }

  if (periods.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
        <Upload size={28} className="text-muted" />
        <p className="text-muted">Upload statements first to see trends</p>
        <Link href="/upload" className="text-ca-purple text-sm hover:underline">
          Upload Statement
        </Link>
      </div>
    );
  }

  const currentMetric = METRICS.find((m) => m.key === selectedMetric)!;

  // Revenue & Expenses chart data
  const overviewData = periods.map((p) => ({
    period: formatShortMonth(p.yearMonth),
    revenue: p.totalCredits,
    expenses: p.totalDebits,
    netFlow: p.netFlow,
  }));

  // Single metric trend
  const metricData = periods.map((p) => ({
    period: formatShortMonth(p.yearMonth),
    value: p[selectedMetric] as number,
  }));

  // Comparison table data
  const tableMetrics: Array<{ label: string; key: MetricKey; color: string }> = [
    { label: "Total Revenue", key: "totalCredits", color: "#34d399" },
    { label: "Total Expenses", key: "totalDebits", color: "#f87171" },
    { label: "Net Flow", key: "netFlow", color: "#60a5fa" },
    { label: "PayU Online Sales", key: "payuRevenue", color: "#34d399" },
    { label: "COD Revenue", key: "codRevenue", color: "#22d3ee" },
    { label: "Ad Spend (Total)", key: "totalAdSpend", color: "#3b82f6" },
    { label: "Facebook Ads", key: "facebookAdSpend", color: "#3b82f6" },
    { label: "Vendor Payments", key: "vendorPayments", color: "#fbbf24" },
    { label: "Shipping", key: "shippingCosts", color: "#22d3ee" },
    { label: "Razorpay Payouts", key: "razorpayPayouts", color: "#60a5fa" },
    { label: "Food & Groceries", key: "foodDelivery", color: "#fb923c" },
    { label: "SaaS/Tools", key: "saasTools", color: "#818cf8" },
    { label: "Self Transfers Out", key: "selfTransfersOut", color: "#9ca3af" },
  ];

  // Auto insights
  const latest = periods[periods.length - 1];
  const insights: Array<{ text: React.ReactNode; variant: "default" | "warning" | "fire" | "good" | "purple" }> = [];

  if (periods.length >= 2) {
    const prev = periods[periods.length - 2];
    const revChange = ((latest.totalCredits - prev.totalCredits) / prev.totalCredits) * 100;
    const adChange = prev.totalAdSpend > 0 ? ((latest.totalAdSpend - prev.totalAdSpend) / prev.totalAdSpend) * 100 : 0;

    if (adChange < -50 && revChange > -20) {
      insights.push({
        text: <><b>Ad spend cut {Math.abs(adChange).toFixed(0)}% but revenue only changed {revChange > 0 ? "+" : ""}{revChange.toFixed(0)}%</b> — organic growth or delayed effect from previous ad spend?</>,
        variant: "good",
      });
    }

    if (latest.foodDelivery > prev.foodDelivery * 1.3) {
      insights.push({
        text: <><b>Food spending up {(((latest.foodDelivery - prev.foodDelivery) / prev.foodDelivery) * 100).toFixed(0)}%</b> — went from {formatINR(prev.foodDelivery)} to {formatINR(latest.foodDelivery)}</>,
        variant: "warning",
      });
    }

    if (latest.razorpayPayouts > prev.razorpayPayouts * 1.5 && prev.razorpayPayouts > 0) {
      insights.push({
        text: <><b>Razorpay payouts surged to {formatINR(latest.razorpayPayouts)}</b> (up from {formatINR(prev.razorpayPayouts)}). Monitor these automated settlements closely.</>,
        variant: "fire",
      });
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Trends</h1>
        <p className="text-muted text-sm mt-1">Track how your metrics change over time</p>
      </div>

      {/* Revenue vs Expenses overview */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h3 className="text-base font-bold text-white mb-4">Revenue vs Expenses</h3>
        <MultiTrendLineChart
          data={overviewData}
          lines={[
            { dataKey: "revenue", color: "#34d399", label: "Revenue" },
            { dataKey: "expenses", color: "#f87171", label: "Expenses" },
          ]}
          height={280}
        />
      </div>

      {/* Metric selector + chart */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white">Metric Deep Dive</h3>
          <select
            value={selectedMetric}
            onChange={(e) => setSelectedMetric(e.target.value as MetricKey)}
            className="bg-card-2 border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:border-ca-purple"
          >
            {METRICS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        {/* Trend cards for selected metric */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 mb-4">
          {periods.map((p) => (
            <TrendCard
              key={p.yearMonth}
              yearMonth={p.yearMonth}
              value={p[selectedMetric] as number}
              trend={p.trends[selectedMetric]}
              color={currentMetric.color}
            />
          ))}
        </div>

        <MultiTrendLineChart
          data={metricData.map((d) => ({ ...d, [selectedMetric]: d.value }))}
          lines={[{ dataKey: selectedMetric, color: currentMetric.color, label: currentMetric.label }]}
          height={220}
        />
      </div>

      {/* Comparison table */}
      <div className="bg-card border border-border rounded-xl p-6 overflow-x-auto">
        <h3 className="text-base font-bold text-white mb-4">Period Comparison</h3>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b-2 border-border">
              <th className="text-left py-2.5 px-2 text-[11px] uppercase tracking-wider text-muted font-medium">
                Metric
              </th>
              {periods.map((p) => (
                <th key={p.yearMonth} className="text-right py-2.5 px-2 text-[11px] uppercase tracking-wider text-muted font-medium">
                  {formatShortMonth(p.yearMonth)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableMetrics.map((metric) => (
              <tr key={metric.key} className="border-b border-border">
                <td className="py-2.5 px-2 text-foreground">{metric.label}</td>
                {periods.map((p) => {
                  const val = p[metric.key] as number;
                  const trend = p.trends[metric.key];
                  return (
                    <td key={p.yearMonth} className="text-right py-2.5 px-2 font-mono font-medium" style={{ color: metric.color }}>
                      {formatINRCompact(val)}
                      {trend && trend.direction !== "flat" && (
                        <span className={`text-[10px] ml-1 ${trend.direction === "up" ? "text-ca-green" : "text-ca-red"}`}>
                          {trend.direction === "up" ? "↑" : "↓"}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Insights */}
      {insights.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white">Trend Insights</h3>
          {insights.map((ins, i) => (
            <InsightCard key={i} variant={ins.variant}>
              {ins.text}
            </InsightCard>
          ))}
        </div>
      )}
    </div>
  );
}
