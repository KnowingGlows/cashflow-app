"use client";

import { useEffect, useState } from "react";
import { getPeriodSummaries } from "@/lib/firestore";
import type { PeriodSummary } from "@/types/dashboard";
import { StatBanner } from "@/components/dashboard/stat-banner";
import { TrendCard } from "@/components/dashboard/trend-card";
import { CompareBox } from "@/components/dashboard/compare-box";
import { InsightCard } from "@/components/dashboard/insight-card";
import { MonthlyFlowChart, NetFlowChart } from "@/components/charts/monthly-flow-chart";
import { CategoryPieChart } from "@/components/charts/category-pie-chart";
import { formatINR, formatINRCompact, formatNumber, formatShortMonth } from "@/lib/format";
import { CATEGORY_CONFIG } from "@/lib/constants";
import Link from "next/link";
import { Upload, ArrowRight } from "lucide-react";

export default function DashboardPage() {
  const [periods, setPeriods] = useState<PeriodSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const data = await getPeriodSummaries();
        setPeriods(data);
      } catch (err) {
        console.error("Failed to load data:", err);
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
        <div className="w-16 h-16 rounded-2xl bg-card-2 border border-border flex items-center justify-center">
          <Upload size={28} className="text-muted" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-white">No data yet</h2>
          <p className="text-muted text-sm mt-1">
            Upload your first HDFC bank statement to get started
          </p>
        </div>
        <Link
          href="/upload"
          className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 text-white font-medium text-sm rounded-lg hover:opacity-90 transition-opacity"
        >
          Upload Statement
        </Link>
      </div>
    );
  }

  // Aggregate data
  const totalCredits = periods.reduce((s, p) => s + p.totalCredits, 0);
  const totalDebits = periods.reduce((s, p) => s + p.totalDebits, 0);
  const totalTxns = periods.reduce((s, p) => s + p.creditCount + p.debitCount, 0);
  const latestPeriod = periods[periods.length - 1];
  const latestBalance = latestPeriod.closingBalance;

  // Chart data
  const flowData = periods.map((p) => ({
    period: formatShortMonth(p.yearMonth),
    credits: p.totalCredits,
    debits: p.totalDebits,
    netFlow: p.netFlow,
  }));

  // Aggregate categories for pie chart
  const allDebits: Record<string, number> = {};
  const allCredits: Record<string, number> = {};
  for (const p of periods) {
    for (const [k, v] of Object.entries(p.debitsByCategory)) {
      allDebits[k] = (allDebits[k] || 0) + v;
    }
    for (const [k, v] of Object.entries(p.creditsByCategory)) {
      allCredits[k] = (allCredits[k] || 0) + v;
    }
  }

  const debitPieData = Object.entries(allDebits)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ category: k, amount: v }))
    .sort((a, b) => b.amount - a.amount);

  const creditPieData = Object.entries(allCredits)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ category: k, amount: v }))
    .sort((a, b) => b.amount - a.amount);

  // Generate insights
  const insights: Array<{ text: React.ReactNode; variant: "default" | "warning" | "fire" | "good" | "purple" }> = [];

  if (latestPeriod.trends.totalCredits?.direction === "up") {
    insights.push({
      text: <><b>Revenue grew {latestPeriod.trends.totalCredits.percentChange.toFixed(0)}%</b> from the previous period. Total: {formatINR(latestPeriod.totalCredits)}</>,
      variant: "good",
    });
  } else if (latestPeriod.trends.totalCredits?.direction === "down") {
    insights.push({
      text: <><b>Revenue dropped {Math.abs(latestPeriod.trends.totalCredits.percentChange).toFixed(0)}%</b> from the previous period. Total: {formatINR(latestPeriod.totalCredits)}</>,
      variant: "warning",
    });
  }

  if (latestPeriod.totalAdSpend > 0) {
    const adPct = (latestPeriod.totalAdSpend / latestPeriod.totalCredits) * 100;
    insights.push({
      text: <><b>Ad spend: {formatINR(latestPeriod.totalAdSpend)} ({adPct.toFixed(0)}% of revenue)</b> — Facebook {formatINR(latestPeriod.facebookAdSpend)}{latestPeriod.totalAdSpend > latestPeriod.facebookAdSpend ? ` + Zocket ${formatINR(latestPeriod.totalAdSpend - latestPeriod.facebookAdSpend)}` : ""}</>,
      variant: adPct > 30 ? "fire" : "default",
    });
  }

  if (latestPeriod.foodDelivery > 0) {
    insights.push({
      text: <><b>Food & groceries: {formatINR(latestPeriod.foodDelivery)}</b> this period</>,
      variant: latestPeriod.foodDelivery > 40000 ? "warning" : "default",
    });
  }

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="text-center relative pb-4">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-[3px] bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 rounded" />
        <h1 className="text-2xl font-bold text-white mt-6">Cashflow Alchemy</h1>
        <p className="text-muted text-sm mt-1">
          {periods.length} period{periods.length !== 1 ? "s" : ""} · {formatNumber(totalTxns)} transactions
        </p>
      </div>

      {/* Top stat cards */}
      <StatBanner
        cards={[
          { label: "Total Credits", value: formatINR(totalCredits), subtitle: `Across ${periods.length} months`, color: "green" },
          { label: "Total Debits", value: formatINR(totalDebits), subtitle: `${formatNumber(totalTxns)} transactions`, color: "red" },
          { label: "Net Flow", value: formatINR(totalCredits - totalDebits), subtitle: totalCredits - totalDebits >= 0 ? "Positive" : "Negative", color: totalCredits - totalDebits >= 0 ? "green" : "red" },
          { label: "Latest Balance", value: formatINR(latestBalance), subtitle: `As of ${latestPeriod.yearMonth}`, color: "blue" },
        ]}
      />

      {/* Period trend cards */}
      <div>
        <h2 className="text-lg font-bold text-white mb-3">Monthly Revenue</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {periods.map((p) => (
            <Link key={p.yearMonth} href={`/period/${p.id}`}>
              <TrendCard
                yearMonth={p.yearMonth}
                value={p.totalCredits}
                trend={p.trends.totalCredits}
                color="#34d399"
              />
            </Link>
          ))}
        </div>
      </div>

      {/* Credits vs Debits chart */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h3 className="text-base font-bold text-white mb-4">Credits vs Debits</h3>
        <MonthlyFlowChart data={flowData} />
      </div>

      {/* Net flow chart */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h3 className="text-base font-bold text-white mb-4">Net Cash Flow</h3>
        <NetFlowChart data={flowData} />
      </div>

      {/* Pie charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-xl p-6">
          <CategoryPieChart data={creditPieData} title="Revenue Sources (All Time)" />
        </div>
        <div className="bg-card border border-border rounded-xl p-6">
          <CategoryPieChart data={debitPieData} title="Expense Breakdown (All Time)" />
        </div>
      </div>

      {/* Latest period quick view */}
      <div className="bg-card border border-border rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white">
            Latest: {latestPeriod.yearMonth}
          </h3>
          <Link
            href={`/period/${latestPeriod.id}`}
            className="text-xs text-ca-purple hover:text-ca-purple/80 flex items-center gap-1"
          >
            Full breakdown <ArrowRight size={12} />
          </Link>
        </div>
        <CompareBox
          leftLabel="Revenue In"
          leftValue={latestPeriod.totalCredits}
          rightLabel="Money Out"
          rightValue={latestPeriod.totalDebits}
        />
      </div>

      {/* Insights */}
      {insights.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white">Key Insights</h3>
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
