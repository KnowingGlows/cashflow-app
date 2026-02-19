import type { CategorizedTransaction } from "@/types/transaction";
import type { PeriodSummary, TrendIndicator } from "@/types/dashboard";

function computeTrend(current: number, previous: number | undefined): TrendIndicator {
  if (previous === undefined || previous === 0) {
    return { change: current, percentChange: 0, direction: current > 0 ? "up" : "flat" };
  }
  const change = current - previous;
  const percentChange = (change / Math.abs(previous)) * 100;
  const direction = Math.abs(percentChange) < 1 ? "flat" : change > 0 ? "up" : "down";
  return { change, percentChange, direction };
}

export function computePeriodSummary(
  transactions: CategorizedTransaction[],
  accountNumber: string,
  yearMonth: string,
  previousPeriod?: PeriodSummary
): PeriodSummary {
  const [year, month] = yearMonth.split("-").map(Number);

  const credits = transactions.filter((t) => t.type === "credit");
  const debits = transactions.filter((t) => t.type === "debit");

  const totalCredits = credits.reduce((sum, t) => sum + t.amount, 0);
  const totalDebits = debits.reduce((sum, t) => sum + t.amount, 0);
  const netFlow = totalCredits - totalDebits;

  // Opening balance = first transaction's closing balance adjusted
  // (closing - deposit + withdrawal for first txn)
  let openingBalance = 0;
  let closingBalance = 0;
  if (transactions.length > 0) {
    const sorted = [...transactions].sort((a, b) => a.date.getTime() - b.date.getTime());
    const first = sorted[0];
    openingBalance = first.closingBalance - (first.depositAmount || 0) + (first.withdrawalAmount || 0);
    closingBalance = sorted[sorted.length - 1].closingBalance;
  }

  // Aggregate by category
  const creditsByCategory: Record<string, number> = {};
  const debitsByCategory: Record<string, number> = {};

  for (const t of credits) {
    creditsByCategory[t.category] = (creditsByCategory[t.category] || 0) + t.amount;
  }
  for (const t of debits) {
    debitsByCategory[t.category] = (debitsByCategory[t.category] || 0) + t.amount;
  }

  // Named metrics
  const payuRevenue = creditsByCategory["revenue_payu"] || 0;
  const codRevenue =
    (creditsByCategory["revenue_cod_delhivery"] || 0) +
    (creditsByCategory["revenue_cod_shiprocket"] || 0);
  const facebookAdSpend = debitsByCategory["ads_facebook"] || 0;
  const totalAdSpend = facebookAdSpend + (debitsByCategory["ads_zocket"] || 0);
  const vendorPayments = debitsByCategory["vendors"] || 0;
  const shippingCosts =
    (debitsByCategory["shipping_delhivery"] || 0) +
    (debitsByCategory["shipping_shiprocket"] || 0) +
    (debitsByCategory["shipping_vcfl"] || 0) +
    (debitsByCategory["shipping_other"] || 0);
  const selfTransfersOut = debits
    .filter((t) => t.category === "self_transfer")
    .reduce((s, t) => s + t.amount, 0);
  const selfTransfersIn = credits
    .filter((t) => t.category === "self_transfer")
    .reduce((s, t) => s + t.amount, 0);
  const foodDelivery = (debitsByCategory["food_delivery"] || 0) + (debitsByCategory["groceries"] || 0);
  const saasTools = debitsByCategory["saas_tools"] || 0;
  const rent = debitsByCategory["rent"] || 0;
  const razorpayPayouts = debitsByCategory["razorpay_payout"] || 0;

  // Compute trends vs previous period
  const prev = previousPeriod;
  const trends: Record<string, TrendIndicator> = {
    totalCredits: computeTrend(totalCredits, prev?.totalCredits),
    totalDebits: computeTrend(totalDebits, prev?.totalDebits),
    netFlow: computeTrend(netFlow, prev?.netFlow),
    payuRevenue: computeTrend(payuRevenue, prev?.payuRevenue),
    codRevenue: computeTrend(codRevenue, prev?.codRevenue),
    facebookAdSpend: computeTrend(facebookAdSpend, prev?.facebookAdSpend),
    totalAdSpend: computeTrend(totalAdSpend, prev?.totalAdSpend),
    vendorPayments: computeTrend(vendorPayments, prev?.vendorPayments),
    shippingCosts: computeTrend(shippingCosts, prev?.shippingCosts),
    foodDelivery: computeTrend(foodDelivery, prev?.foodDelivery),
    saasTools: computeTrend(saasTools, prev?.saasTools),
    razorpayPayouts: computeTrend(razorpayPayouts, prev?.razorpayPayouts),
  };

  return {
    id: `${accountNumber}_${yearMonth}`,
    accountNumber,
    yearMonth,
    year,
    month,
    totalCredits,
    totalDebits,
    netFlow,
    creditCount: credits.length,
    debitCount: debits.length,
    openingBalance,
    closingBalance,
    creditsByCategory,
    debitsByCategory,
    payuRevenue,
    codRevenue,
    facebookAdSpend,
    totalAdSpend,
    vendorPayments,
    shippingCosts,
    selfTransfersOut,
    selfTransfersIn,
    foodDelivery,
    saasTools,
    rent,
    razorpayPayouts,
    trends,
    updatedAt: new Date(),
  };
}

export function groupByYearMonth(
  transactions: CategorizedTransaction[]
): Map<string, CategorizedTransaction[]> {
  const groups = new Map<string, CategorizedTransaction[]>();
  for (const t of transactions) {
    const existing = groups.get(t.yearMonth) || [];
    existing.push(t);
    groups.set(t.yearMonth, existing);
  }
  return groups;
}
