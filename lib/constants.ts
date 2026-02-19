export type TransactionCategory =
  | "revenue_payu"
  | "revenue_cod_delhivery"
  | "revenue_cod_shiprocket"
  | "revenue_cashfree"
  | "revenue_razorpay"
  | "revenue_other"
  | "ads_facebook"
  | "ads_zocket"
  | "vendors"
  | "shipping_delhivery"
  | "shipping_shiprocket"
  | "shipping_vcfl"
  | "shipping_other"
  | "self_transfer"
  | "saas_tools"
  | "food_delivery"
  | "groceries"
  | "dining"
  | "rent"
  | "entertainment"
  | "atm"
  | "travel"
  | "telecom"
  | "bank_charges"
  | "razorpay_payout"
  | "cheque"
  | "other";

export type CategoryGroup =
  | "revenue"
  | "ads"
  | "vendors"
  | "shipping"
  | "self_transfer"
  | "saas"
  | "food"
  | "lifestyle"
  | "fixed_costs"
  | "cash"
  | "business_payout"
  | "other";

export interface CategoryConfig {
  category: TransactionCategory;
  group: CategoryGroup;
  label: string;
  shortLabel: string;
  color: string;
  gradient: string;
}

export const CATEGORY_CONFIG: Record<TransactionCategory, CategoryConfig> = {
  revenue_payu: {
    category: "revenue_payu",
    group: "revenue",
    label: "PayU (E-commerce Sales)",
    shortLabel: "PayU",
    color: "#34d399",
    gradient: "linear-gradient(90deg, #059669, #34d399)",
  },
  revenue_cod_delhivery: {
    category: "revenue_cod_delhivery",
    group: "revenue",
    label: "Delhivery COD Remittance",
    shortLabel: "Delhivery COD",
    color: "#2dd4bf",
    gradient: "linear-gradient(90deg, #0d9488, #2dd4bf)",
  },
  revenue_cod_shiprocket: {
    category: "revenue_cod_shiprocket",
    group: "revenue",
    label: "Shiprocket COD",
    shortLabel: "Shiprocket COD",
    color: "#6366f1",
    gradient: "linear-gradient(90deg, #4f46e5, #6366f1)",
  },
  revenue_cashfree: {
    category: "revenue_cashfree",
    group: "revenue",
    label: "Cashfree PG",
    shortLabel: "Cashfree",
    color: "#fbbf24",
    gradient: "linear-gradient(90deg, #d97706, #fbbf24)",
  },
  revenue_razorpay: {
    category: "revenue_razorpay",
    group: "revenue",
    label: "Razorpay Incoming",
    shortLabel: "Razorpay In",
    color: "#60a5fa",
    gradient: "linear-gradient(90deg, #2563eb, #60a5fa)",
  },
  revenue_other: {
    category: "revenue_other",
    group: "revenue",
    label: "Other Income",
    shortLabel: "Other Income",
    color: "#6b7280",
    gradient: "linear-gradient(90deg, #4b5563, #6b7280)",
  },
  ads_facebook: {
    category: "ads_facebook",
    group: "ads",
    label: "Facebook/Meta Ads",
    shortLabel: "FB Ads",
    color: "#3b82f6",
    gradient: "linear-gradient(90deg, #1d4ed8, #3b82f6)",
  },
  ads_zocket: {
    category: "ads_zocket",
    group: "ads",
    label: "Zocket (Ad Platform)",
    shortLabel: "Zocket",
    color: "#f472b6",
    gradient: "linear-gradient(90deg, #db2777, #f472b6)",
  },
  vendors: {
    category: "vendors",
    group: "vendors",
    label: "Vendor/Supplier Payments",
    shortLabel: "Vendors",
    color: "#fbbf24",
    gradient: "linear-gradient(90deg, #b45309, #f59e0b)",
  },
  shipping_delhivery: {
    category: "shipping_delhivery",
    group: "shipping",
    label: "Shipping (Delhivery)",
    shortLabel: "Delhivery",
    color: "#22d3ee",
    gradient: "linear-gradient(90deg, #0891b2, #22d3ee)",
  },
  shipping_shiprocket: {
    category: "shipping_shiprocket",
    group: "shipping",
    label: "Shipping (Shiprocket)",
    shortLabel: "Shiprocket",
    color: "#0ea5e9",
    gradient: "linear-gradient(90deg, #0284c7, #0ea5e9)",
  },
  shipping_vcfl: {
    category: "shipping_vcfl",
    group: "shipping",
    label: "VCFL Express (Logistics)",
    shortLabel: "VCFL",
    color: "#6b7280",
    gradient: "linear-gradient(90deg, #4b5563, #6b7280)",
  },
  shipping_other: {
    category: "shipping_other",
    group: "shipping",
    label: "Other Shipping/Logistics",
    shortLabel: "Other Shipping",
    color: "#9ca3af",
    gradient: "linear-gradient(90deg, #6b7280, #9ca3af)",
  },
  self_transfer: {
    category: "self_transfer",
    group: "self_transfer",
    label: "Self Transfer (Own Accounts)",
    shortLabel: "Self Transfer",
    color: "#374151",
    gradient: "linear-gradient(90deg, #1f2937, #374151)",
  },
  saas_tools: {
    category: "saas_tools",
    group: "saas",
    label: "SaaS & Tools",
    shortLabel: "SaaS/Tools",
    color: "#818cf8",
    gradient: "linear-gradient(90deg, #6366f1, #818cf8)",
  },
  food_delivery: {
    category: "food_delivery",
    group: "food",
    label: "Food Delivery",
    shortLabel: "Food Delivery",
    color: "#fb923c",
    gradient: "linear-gradient(90deg, #ea580c, #fb923c)",
  },
  groceries: {
    category: "groceries",
    group: "food",
    label: "Groceries",
    shortLabel: "Groceries",
    color: "#22d3ee",
    gradient: "linear-gradient(90deg, #06b6d4, #22d3ee)",
  },
  dining: {
    category: "dining",
    group: "food",
    label: "Dining Out",
    shortLabel: "Dining",
    color: "#f472b6",
    gradient: "linear-gradient(90deg, #ec4899, #f472b6)",
  },
  rent: {
    category: "rent",
    group: "fixed_costs",
    label: "Rent/Housing",
    shortLabel: "Rent",
    color: "#fbbf24",
    gradient: "linear-gradient(90deg, #ca8a04, #fbbf24)",
  },
  entertainment: {
    category: "entertainment",
    group: "lifestyle",
    label: "Entertainment",
    shortLabel: "Entertainment",
    color: "#ec4899",
    gradient: "linear-gradient(90deg, #be185d, #ec4899)",
  },
  atm: {
    category: "atm",
    group: "cash",
    label: "ATM Cash Withdrawal",
    shortLabel: "ATM",
    color: "#f87171",
    gradient: "linear-gradient(90deg, #dc2626, #f87171)",
  },
  travel: {
    category: "travel",
    group: "lifestyle",
    label: "Travel",
    shortLabel: "Travel",
    color: "#818cf8",
    gradient: "linear-gradient(90deg, #6366f1, #818cf8)",
  },
  telecom: {
    category: "telecom",
    group: "fixed_costs",
    label: "Telecom",
    shortLabel: "Telecom",
    color: "#6b7280",
    gradient: "linear-gradient(90deg, #4b5563, #6b7280)",
  },
  bank_charges: {
    category: "bank_charges",
    group: "other",
    label: "Bank Charges",
    shortLabel: "Bank Charges",
    color: "#ef4444",
    gradient: "linear-gradient(90deg, #b91c1c, #ef4444)",
  },
  razorpay_payout: {
    category: "razorpay_payout",
    group: "business_payout",
    label: "Razorpay (Business Payouts)",
    shortLabel: "Razorpay Out",
    color: "#3b82f6",
    gradient: "linear-gradient(90deg, #1e40af, #3b82f6)",
  },
  cheque: {
    category: "cheque",
    group: "other",
    label: "Cheque Payment",
    shortLabel: "Cheque",
    color: "#9ca3af",
    gradient: "linear-gradient(90deg, #6b7280, #9ca3af)",
  },
  other: {
    category: "other",
    group: "other",
    label: "Other",
    shortLabel: "Other",
    color: "#4b5563",
    gradient: "linear-gradient(90deg, #374151, #4b5563)",
  },
};

export const GROUP_LABELS: Record<CategoryGroup, string> = {
  revenue: "Revenue",
  ads: "Advertising",
  vendors: "Vendors & Suppliers",
  shipping: "Shipping & Logistics",
  self_transfer: "Self Transfers",
  saas: "SaaS & Tools",
  food: "Food & Groceries",
  lifestyle: "Lifestyle",
  fixed_costs: "Fixed Costs",
  cash: "Cash",
  business_payout: "Business Payouts",
  other: "Other",
};
