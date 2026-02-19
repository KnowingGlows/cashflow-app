export interface TrendIndicator {
  change: number;
  percentChange: number;
  direction: "up" | "down" | "flat";
}

export interface PeriodSummary {
  id: string;
  accountNumber: string;
  yearMonth: string;
  year: number;
  month: number;

  totalCredits: number;
  totalDebits: number;
  netFlow: number;
  creditCount: number;
  debitCount: number;
  openingBalance: number;
  closingBalance: number;

  creditsByCategory: Record<string, number>;
  debitsByCategory: Record<string, number>;

  payuRevenue: number;
  codRevenue: number;
  facebookAdSpend: number;
  totalAdSpend: number;
  vendorPayments: number;
  shippingCosts: number;
  selfTransfersOut: number;
  selfTransfersIn: number;
  foodDelivery: number;
  saasTools: number;
  rent: number;
  razorpayPayouts: number;

  trends: Record<string, TrendIndicator>;
  updatedAt: Date;
}

export interface DashboardMetrics {
  totalCreditsAllTime: number;
  totalDebitsAllTime: number;
  totalTransactions: number;
  latestBalance: number;
  periodCount: number;
  periods: PeriodSummary[];
}
