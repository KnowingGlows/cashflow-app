"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getPeriodSummary, getTransactionsByPeriod } from "@/lib/firestore";
import type { PeriodSummary } from "@/types/dashboard";
import type { StoredTransaction } from "@/types/transaction";
import { StatBanner } from "@/components/dashboard/stat-banner";
import { CompareBox } from "@/components/dashboard/compare-box";
import { BarChartRows, type BarItem } from "@/components/dashboard/bar-chart-row";
import { InsightCard } from "@/components/dashboard/insight-card";
import { PeriodSection, SectionHeader, Divider } from "@/components/dashboard/period-section";
import { CategoryPieChart } from "@/components/charts/category-pie-chart";
import { formatINR, formatINRCompact, formatMonthYear, formatNumber } from "@/lib/format";
import { CATEGORY_CONFIG, type TransactionCategory } from "@/lib/constants";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PeriodPage() {
  const params = useParams();
  const periodId = params.id as string;
  const [summary, setSummary] = useState<PeriodSummary | null>(null);
  const [transactions, setTransactions] = useState<StoredTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [s, txns] = await Promise.all([
          getPeriodSummary(periodId),
          // Extract yearMonth from periodId (format: "accountNumber_YYYY-MM")
          getTransactionsByPeriod(periodId.includes("_") ? periodId.split("_").slice(1).join("_") : periodId),
        ]);
        setSummary(s);
        setTransactions(txns);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [periodId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 rounded-full border-2 border-ca-purple border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="text-center py-20">
        <p className="text-muted">Period not found</p>
        <Link href="/dashboard" className="text-ca-purple text-sm mt-2 inline-block">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const ym = summary.yearMonth;

  // Build credit bar items
  const creditItems: BarItem[] = Object.entries(summary.creditsByCategory)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amount]) => {
      const config = CATEGORY_CONFIG[cat as TransactionCategory];
      return {
        label: config?.label || cat,
        amount,
        color: config?.color || "#6b7280",
        gradient: config?.gradient,
      };
    });

  // Build debit bar items
  const debitItems: BarItem[] = Object.entries(summary.debitsByCategory)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, amount]) => {
      const config = CATEGORY_CONFIG[cat as TransactionCategory];
      return {
        label: config?.label || cat,
        amount,
        color: config?.color || "#6b7280",
        gradient: config?.gradient,
      };
    });

  // Pie data
  const creditPieData = Object.entries(summary.creditsByCategory)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ category: k, amount: v }));
  const debitPieData = Object.entries(summary.debitsByCategory)
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ category: k, amount: v }));

  // SaaS breakdown from transactions
  const saasTxns = transactions.filter((t) => t.category === "saas_tools");
  const saasByPayee: Record<string, number> = {};
  for (const t of saasTxns) {
    saasByPayee[t.payee] = (saasByPayee[t.payee] || 0) + t.amount;
  }

  // Top payees for vendors
  const vendorTxns = transactions.filter((t) => t.category === "vendors");
  const vendorsByPayee: Record<string, number> = {};
  for (const t of vendorTxns) {
    vendorsByPayee[t.payee] = (vendorsByPayee[t.payee] || 0) + t.amount;
  }
  const topVendors = Object.entries(vendorsByPayee)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  // Generate insights
  const insights: Array<{ text: React.ReactNode; variant: "default" | "warning" | "fire" | "good" | "purple" }> = [];

  if (summary.facebookAdSpend > 0) {
    const adPct = (summary.totalAdSpend / summary.totalCredits) * 100;
    insights.push({
      text: <><b>{formatINR(summary.totalAdSpend)} on ads</b> — Facebook {formatINR(summary.facebookAdSpend)}{summary.totalAdSpend > summary.facebookAdSpend ? ` + Zocket ${formatINR(summary.totalAdSpend - summary.facebookAdSpend)}` : ""}. That&apos;s {adPct.toFixed(0)}% of revenue going to ads.</>,
      variant: adPct > 30 ? "fire" : "default",
    });
  }

  if (summary.vendorPayments > 0) {
    const vendorStr = topVendors.slice(0, 4).map(([name, amt]) => `${name} (${formatINRCompact(amt)})`).join(", ");
    insights.push({
      text: <><b>{formatINR(summary.vendorPayments)} to vendors/suppliers</b> — {vendorStr}</>,
      variant: "warning",
    });
  }

  if (summary.payuRevenue > 0 && summary.codRevenue > 0) {
    const payuPct = (summary.payuRevenue / (summary.payuRevenue + summary.codRevenue)) * 100;
    insights.push({
      text: <><b>Revenue split: {payuPct.toFixed(0)}% PayU + {(100 - payuPct).toFixed(0)}% COD</b> — Online {formatINR(summary.payuRevenue)}, Cash on Delivery {formatINR(summary.codRevenue)}</>,
      variant: "default",
    });
  }

  if (summary.selfTransfersOut > 0) {
    insights.push({
      text: <><b>{formatINR(summary.selfTransfersOut)} transferred to personal accounts</b></>,
      variant: "purple",
    });
  }

  if (summary.foodDelivery > 20000) {
    insights.push({
      text: <><b>Food & groceries: {formatINR(summary.foodDelivery)}</b> this month</>,
      variant: summary.foodDelivery > 40000 ? "fire" : "warning",
    });
  }

  if (summary.razorpayPayouts > 0) {
    insights.push({
      text: <><b>{formatINR(summary.razorpayPayouts)} via Razorpay payouts</b> — automated business settlements to suppliers/partners</>,
      variant: "default",
    });
  }

  if (summary.trends.facebookAdSpend?.direction === "down" && summary.trends.facebookAdSpend.percentChange < -50) {
    insights.push({
      text: <><b>Ad spend dropped {Math.abs(summary.trends.facebookAdSpend.percentChange).toFixed(0)}% from last period!</b> {summary.trends.totalCredits?.direction !== "down" ? "Revenue held — could indicate organic growth." : ""}</>,
      variant: "good",
    });
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Back nav */}
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
        <ArrowLeft size={14} /> Dashboard
      </Link>

      {/* Header */}
      <div className="text-center relative pb-4">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-[3px] bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 rounded" />
        <h1 className="text-2xl font-bold text-white mt-6">{formatMonthYear(ym)}</h1>
        <p className="text-muted text-sm mt-1">
          {formatNumber(summary.creditCount + summary.debitCount)} transactions · {summary.creditCount} Cr / {summary.debitCount} Dr
        </p>
      </div>

      {/* Compare box */}
      <CompareBox
        leftLabel="Revenue In"
        leftValue={summary.totalCredits}
        rightLabel="Money Out"
        rightValue={summary.totalDebits}
      />

      {/* Quick stats */}
      <StatBanner
        cards={[
          { label: "Net Flow", value: formatINR(summary.netFlow), color: summary.netFlow >= 0 ? "green" : "red" },
          { label: "PayU Revenue", value: formatINR(summary.payuRevenue), color: "green" },
          { label: "COD Revenue", value: formatINR(summary.codRevenue), color: "cyan" },
          { label: "Ad Spend", value: formatINR(summary.totalAdSpend), color: "red" },
        ]}
      />

      {/* Credit breakdown */}
      <PeriodSection title="Where Money Came From">
        <SectionHeader>Credits — {formatINR(summary.totalCredits)}</SectionHeader>
        <BarChartRows items={creditItems} />
        <div className="mt-6">
          <CategoryPieChart data={creditPieData} title="Credit Sources" />
        </div>
      </PeriodSection>

      {/* Debit breakdown */}
      <PeriodSection title="Where Money Went">
        <SectionHeader>Debits — {formatINR(summary.totalDebits)}</SectionHeader>
        <BarChartRows items={debitItems} />
        <div className="mt-6">
          <CategoryPieChart data={debitPieData} title="Expense Categories" />
        </div>
      </PeriodSection>

      {/* SaaS stack */}
      {Object.keys(saasByPayee).length > 0 && (
        <PeriodSection title="SaaS & Tool Stack">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mt-2">
            {Object.entries(saasByPayee)
              .sort((a, b) => b[1] - a[1])
              .map(([name, amount]) => (
                <div key={name} className="bg-card-2 border border-border rounded-lg p-3 text-center">
                  <div className="text-sm font-semibold text-white">{name}</div>
                  <div className="text-xs font-mono text-ca-purple mt-1">
                    {formatINR(amount)}
                  </div>
                </div>
              ))}
            <div className="bg-card-2 border border-border rounded-lg p-3 text-center">
              <div className="text-sm font-semibold text-white">Total SaaS</div>
              <div className="text-xs font-mono text-white mt-1">
                {formatINR(summary.saasTools)}
              </div>
            </div>
          </div>
        </PeriodSection>
      )}

      {/* Top Vendors */}
      {topVendors.length > 0 && (
        <PeriodSection title="Top Vendor Payments">
          <div className="space-y-2 mt-2">
            {topVendors.map(([name, amount]) => (
              <div key={name} className="flex items-center justify-between text-sm bg-card-2 rounded-lg px-4 py-2.5 border border-border">
                <span className="text-foreground">{name}</span>
                <span className="font-mono font-medium text-ca-yellow">{formatINR(amount)}</span>
              </div>
            ))}
          </div>
        </PeriodSection>
      )}

      {/* Insights */}
      {insights.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-base font-bold text-white">Insights</h3>
          {insights.map((ins, i) => (
            <InsightCard key={i} variant={ins.variant}>
              {ins.text}
            </InsightCard>
          ))}
        </div>
      )}

      {/* Transaction preview */}
      <PeriodSection title="Recent Transactions">
        <div className="space-y-1 max-h-[400px] overflow-y-auto mt-2">
          {transactions.slice(0, 30).map((t) => {
            const config = CATEGORY_CONFIG[t.category as TransactionCategory];
            return (
              <div
                key={t.id}
                className="flex items-center justify-between text-xs bg-card-2 rounded-lg px-3 py-2 border border-border"
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <span className="text-muted font-mono flex-shrink-0 w-[70px]">
                    {t.date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                  </span>
                  <span className="truncate text-foreground flex-1">{t.payee}</span>
                  <span
                    className="flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded"
                    style={{
                      backgroundColor: (config?.color || "#6b7280") + "15",
                      color: config?.color || "#6b7280",
                    }}
                  >
                    {config?.shortLabel || t.category}
                  </span>
                </div>
                <span
                  className={`font-mono font-medium flex-shrink-0 ml-3 ${
                    t.type === "credit" ? "text-ca-green" : "text-ca-red"
                  }`}
                >
                  {t.type === "credit" ? "+" : "-"}{formatINR(t.amount)}
                </span>
              </div>
            );
          })}
        </div>
        {transactions.length > 30 && (
          <Link
            href={`/transactions?period=${summary.yearMonth}`}
            className="text-xs text-ca-purple hover:underline mt-3 inline-block"
          >
            View all {transactions.length} transactions →
          </Link>
        )}
      </PeriodSection>
    </div>
  );
}
