import type {
  RawTransaction,
  CategorizedTransaction,
  TransactionType,
  TransactionMethod,
} from "@/types/transaction";
import type { TransactionCategory } from "@/lib/constants";
import { parseDate } from "@/lib/parse-hdfc";

// ─── Narration Parsers ────────────────────────────────────

function extractMethod(narration: string): TransactionMethod {
  const n = narration.toUpperCase();
  if (n.startsWith("UPI-") || n.startsWith("UPI/")) return "UPI";
  if (n.startsWith("IMPS-") || n.startsWith("IMPS/")) return "IMPS";
  if (n.startsWith("NEFT")) return "NEFT";
  if (n.startsWith("RTGS")) return "RTGS";
  if (n.includes("POS ") || n.startsWith("POS/")) return "POS";
  if (n.includes("ATM") || n.includes("NFS-") || n.includes("NFS/")) return "ATM";
  if (n.startsWith("CHQ") || n.includes("CLG/") || n.includes("CHEQUE")) return "CHEQUE";
  if (n.startsWith("ME DC SI") || n.includes("STANDING INSTRUCTION")) return "AUTO_DEBIT";
  if (n.includes("IB FUND") || n.includes("IB FUNDS") || n.includes("IBFUND")) return "IB_TRANSFER";
  return "OTHER";
}

function extractUPIPayee(narration: string): string {
  // UPI-<payee>-<upi_id>-<ifsc>-<ref>-<remark>
  const parts = narration.split("-");
  if (parts.length >= 2) {
    return parts[1].trim();
  }
  return "";
}

function extractIMPSPayee(narration: string): string {
  // IMPS-<ref>-<payee>-<detail>
  const parts = narration.split("-");
  if (parts.length >= 3) {
    return parts[2].trim();
  }
  return "";
}

function extractNEFTPayee(narration: string): string {
  // NEFT CR-<ifsc>-<sender>-<detail> or NEFT DR-<ifsc>-<receiver>
  const parts = narration.split("-");
  if (parts.length >= 3) {
    return parts[2].trim();
  }
  return "";
}

function extractPayeeGeneric(narration: string): string {
  const method = extractMethod(narration);
  switch (method) {
    case "UPI":
      return extractUPIPayee(narration);
    case "IMPS":
      return extractIMPSPayee(narration);
    case "NEFT":
      return extractNEFTPayee(narration);
    default:
      return "";
  }
}

// ─── Rule Matching Helpers ────────────────────────────────

function has(narration: string, ...keywords: string[]): boolean {
  const upper = narration.toUpperCase();
  return keywords.some((k) => upper.includes(k.toUpperCase()));
}

// ─── Categorization Rules ─────────────────────────────────

interface CatResult {
  category: TransactionCategory;
  subcategory: string;
  payee: string;
}

function categorizeCredit(narration: string): CatResult {
  // PayU
  if (has(narration, "PAYU", "PAY U", "PAYUBIZ")) {
    return { category: "revenue_payu", subcategory: "payu", payee: "PayU" };
  }

  // Delhivery COD
  if (has(narration, "DELHIVERY", "DELHVRY")) {
    return { category: "revenue_cod_delhivery", subcategory: "delhivery_cod", payee: "Delhivery" };
  }

  // Shiprocket COD
  if (has(narration, "SHIPROCKET", "SHIP ROCKET")) {
    return { category: "revenue_cod_shiprocket", subcategory: "shiprocket_cod", payee: "Shiprocket" };
  }

  // Cashfree
  if (has(narration, "CASHFREE")) {
    return { category: "revenue_cashfree", subcategory: "cashfree", payee: "Cashfree" };
  }

  // Razorpay incoming
  if (has(narration, "RAZORPAY", "RAZRPAY")) {
    return { category: "revenue_razorpay", subcategory: "razorpay", payee: "Razorpay" };
  }

  // Self transfer in
  if (
    has(narration, "IB FUND", "IB FUNDS", "IBFUND") ||
    has(narration, "MB FUND TRANSFER") ||
    has(narration, "INTER BANK TRANSFER")
  ) {
    return { category: "self_transfer", subcategory: "self_in", payee: "Self" };
  }

  // Legaro / Kairova (business transfers)
  if (has(narration, "LEGARO")) {
    return { category: "revenue_other", subcategory: "legaro", payee: "Legaro" };
  }
  if (has(narration, "KAIROVA")) {
    return { category: "revenue_other", subcategory: "kairova", payee: "Kairova" };
  }

  return { category: "revenue_other", subcategory: "other", payee: extractPayeeGeneric(narration) || "Unknown" };
}

function categorizeDebit(narration: string, amount: number): CatResult {
  // Facebook/Meta Ads
  if (has(narration, "FACEBOOK", "FACEBK", "META PLATFORMS", "FB ")) {
    return { category: "ads_facebook", subcategory: "facebook", payee: "Facebook/Meta" };
  }

  // Zocket
  if (has(narration, "ZOCKET")) {
    return { category: "ads_zocket", subcategory: "zocket", payee: "Zocket" };
  }

  // Razorpay payout
  if (has(narration, "RAZORPAY", "RAZRPAY")) {
    return { category: "razorpay_payout", subcategory: "razorpay", payee: "Razorpay" };
  }

  // Self transfer out
  if (
    has(narration, "IB FUND", "IB FUNDS", "IBFUND") ||
    has(narration, "MB FUND TRANSFER") ||
    has(narration, "INTER BANK TRANSFER")
  ) {
    return { category: "self_transfer", subcategory: "self_out", payee: "Self" };
  }

  // ATM
  if (has(narration, "ATM", "NFS-", "NFS/", "CASH WDR")) {
    return { category: "atm", subcategory: "atm", payee: "ATM Cash" };
  }

  // Shipping - Delhivery
  if (has(narration, "DELHIVERY", "DELHVRY")) {
    return { category: "shipping_delhivery", subcategory: "delhivery", payee: "Delhivery" };
  }

  // Shipping - Shiprocket
  if (has(narration, "SHIPROCKET", "SHIP ROCKET")) {
    return { category: "shipping_shiprocket", subcategory: "shiprocket", payee: "Shiprocket" };
  }

  // Shipping - VCFL
  if (has(narration, "VCFL")) {
    return { category: "shipping_vcfl", subcategory: "vcfl", payee: "VCFL Express" };
  }

  // Shipping - Paytm Delhivery combo
  if (has(narration, "PAYTMDELHIVERY", "PAYTM DELHIVERY")) {
    return { category: "shipping_delhivery", subcategory: "paytm_delhivery", payee: "Paytm Delhivery" };
  }

  // Cheques
  if (has(narration, "CHQ PAID", "CLG/", "CHEQUE", "DABHOLI")) {
    return { category: "cheque", subcategory: "cheque", payee: extractPayeeGeneric(narration) || "Cheque" };
  }

  // Rent / Housing
  if (has(narration, "STANZA", "S Y COMFORTS", "SY COMFORTS", "AANANDCHETAN")) {
    let payee = "Housing";
    if (has(narration, "STANZA")) payee = "Stanza Living";
    else if (has(narration, "S Y COMFORTS", "SY COMFORTS")) payee = "S Y Comforts";
    else if (has(narration, "AANANDCHETAN")) payee = "Aanandchetan";
    return { category: "rent", subcategory: "rent", payee };
  }

  // Food delivery
  if (has(narration, "SWIGGY")) {
    return { category: "food_delivery", subcategory: "swiggy", payee: "Swiggy" };
  }
  if (has(narration, "ZOMATO")) {
    return { category: "food_delivery", subcategory: "zomato", payee: "Zomato" };
  }

  // Groceries
  if (has(narration, "BLINKIT")) {
    return { category: "groceries", subcategory: "blinkit", payee: "Blinkit" };
  }
  if (has(narration, "ZEPTO")) {
    return { category: "groceries", subcategory: "zepto", payee: "Zepto" };
  }
  if (has(narration, "BIGBASKET")) {
    return { category: "groceries", subcategory: "bigbasket", payee: "BigBasket" };
  }

  // SaaS & Tools
  if (has(narration, "SHOPIFY")) {
    return { category: "saas_tools", subcategory: "shopify", payee: "Shopify" };
  }
  if (has(narration, "CLAUDE", "ANTHROPIC")) {
    return { category: "saas_tools", subcategory: "claude", payee: "Claude AI" };
  }
  if (has(narration, "OPENAI", "CHATGPT")) {
    return { category: "saas_tools", subcategory: "openai", payee: "OpenAI" };
  }
  if (has(narration, "CANVA")) {
    return { category: "saas_tools", subcategory: "canva", payee: "Canva" };
  }
  if (has(narration, "MAKE.COM", "MAKE COM")) {
    return { category: "saas_tools", subcategory: "make", payee: "Make.com" };
  }
  if (has(narration, "HIGGSFIELD")) {
    return { category: "saas_tools", subcategory: "higgsfield", payee: "Higgsfield AI" };
  }
  if (has(narration, "SPURTASTIC")) {
    return { category: "saas_tools", subcategory: "spurtastic", payee: "Spurtastic Tech" };
  }
  if (has(narration, "LOOM")) {
    return { category: "saas_tools", subcategory: "loom", payee: "Loom" };
  }
  if (has(narration, "PADDLE")) {
    return { category: "saas_tools", subcategory: "paddle", payee: "Paddle.net" };
  }
  if (has(narration, "GOOGLE CLOUD")) {
    return { category: "saas_tools", subcategory: "gcloud", payee: "Google Cloud" };
  }
  if (has(narration, "MICROSOFT")) {
    return { category: "saas_tools", subcategory: "microsoft", payee: "Microsoft" };
  }
  if (has(narration, "GOOGLE ONE")) {
    return { category: "saas_tools", subcategory: "google_one", payee: "Google One" };
  }

  // Entertainment
  if (has(narration, "BOOKMYSHOW", "BOOK MY SHOW")) {
    return { category: "entertainment", subcategory: "bookmyshow", payee: "BookMyShow" };
  }
  if (has(narration, "PVR", "INOX")) {
    return { category: "entertainment", subcategory: "movies", payee: "PVR INOX" };
  }
  if (has(narration, "NETFLIX")) {
    return { category: "entertainment", subcategory: "netflix", payee: "Netflix" };
  }
  if (has(narration, "YOUTUBE PREMIUM", "YOUTUBE PRE")) {
    return { category: "saas_tools", subcategory: "youtube", payee: "YouTube Premium" };
  }

  // Travel
  if (has(narration, "MAKEMYTRIP", "MMT", "MAKEMY")) {
    return { category: "travel", subcategory: "makemytrip", payee: "MakeMyTrip" };
  }
  if (has(narration, "GOIBIBO")) {
    return { category: "travel", subcategory: "goibibo", payee: "Goibibo" };
  }
  if (has(narration, "IRCTC")) {
    return { category: "travel", subcategory: "irctc", payee: "IRCTC" };
  }

  // Telecom
  if (has(narration, "AIRTEL")) {
    return { category: "telecom", subcategory: "airtel", payee: "Airtel" };
  }
  if (has(narration, "JIO")) {
    return { category: "telecom", subcategory: "jio", payee: "Jio" };
  }

  // Dining (POS at restaurants, specific names)
  if (
    has(
      narration,
      "STARBUCKS",
      "BARBEQUE",
      "MCDONALDS",
      "BASKIN",
      "BETEL LEAF",
      "LITE BITE",
      "ROYAL INDIA",
      "KANTI SWEETS",
      "AIRMENUS",
      "BURGER KING",
      "KFC",
      "DOMINOS",
      "PIZZA HUT",
      "SUBWAY",
      "CHAAYOS",
      "HALDIRAM"
    )
  ) {
    const payee = extractPayeeGeneric(narration) || "Restaurant";
    return { category: "dining", subcategory: "dining", payee };
  }

  // Bank charges
  if (has(narration, "DC INTL", "CHARGES", "COMMISSION", "GST ON", "INT.COLL")) {
    return { category: "bank_charges", subcategory: "bank", payee: "Bank" };
  }

  // Fulfillment services
  if (has(narration, "VFULFILL", "V FULFILL")) {
    return { category: "vendors", subcategory: "vfulfill", payee: "vFulfill" };
  }
  if (has(narration, "ECOMFIRST")) {
    return { category: "vendors", subcategory: "ecomfirst", payee: "Ecomfirst Ventures" };
  }
  if (has(narration, "BIGFOOT")) {
    return { category: "vendors", subcategory: "bigfoot", payee: "Bigfoot Retail" };
  }
  if (has(narration, "LUKESPUR")) {
    return { category: "vendors", subcategory: "lukespur", payee: "Lukespur" };
  }
  if (has(narration, "BOUNDLESS TRENDS")) {
    return { category: "vendors", subcategory: "boundless", payee: "Boundless Trends" };
  }

  // Auto-debit (standing instruction) — often subscriptions
  if (has(narration, "ME DC SI")) {
    // Try to extract merchant name after card number
    const match = narration.match(/ME DC SI \d+ (.+)/i);
    const merchant = match ? match[1].trim() : "Auto-Debit";
    // Re-check if it's a known SaaS/food
    if (has(merchant, "SHOPIFY", "NETFLIX", "GOOGLE", "MICROSOFT")) {
      return { category: "saas_tools", subcategory: "auto_debit", payee: merchant };
    }
    if (has(merchant, "SWIGGY", "ZOMATO")) {
      return { category: "food_delivery", subcategory: "auto_debit", payee: merchant };
    }
    return { category: "other", subcategory: "auto_debit", payee: merchant };
  }

  // Generic vendor detection — IMPS/NEFT/UPI to individuals with amount > 5000
  const method = extractMethod(narration);
  if ((method === "IMPS" || method === "NEFT" || method === "UPI") && amount >= 5000) {
    const payee = extractPayeeGeneric(narration) || "Vendor";
    return { category: "vendors", subcategory: "vendor", payee };
  }

  // Catch-all
  return {
    category: "other",
    subcategory: "other",
    payee: extractPayeeGeneric(narration) || "Unknown",
  };
}

// ─── Helpers ──────────────────────────────────────────────

function getYearMonth(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function getWeekOfYear(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

// ─── Main Categorization ─────────────────────────────────

export function categorizeTransaction(raw: RawTransaction): CategorizedTransaction {
  const date = parseDate(raw.date);
  const valueDate = parseDate(raw.valueDate || raw.date);

  const hasWithdrawal = raw.withdrawalAmount !== "" && raw.withdrawalAmount !== "0";
  const hasDeposit = raw.depositAmount !== "" && raw.depositAmount !== "0";

  const type: TransactionType = hasWithdrawal ? "debit" : "credit";
  const amount = hasWithdrawal
    ? parseFloat(raw.withdrawalAmount) || 0
    : parseFloat(raw.depositAmount) || 0;

  const closingBalance = parseFloat(raw.closingBalance) || 0;

  const result =
    type === "credit"
      ? categorizeCredit(raw.narration)
      : categorizeDebit(raw.narration, amount);

  return {
    date,
    valueDate,
    narration: raw.narration,
    chequeRefNo: raw.chequeRefNo,
    withdrawalAmount: hasWithdrawal ? amount : null,
    depositAmount: hasDeposit ? amount : null,
    closingBalance,
    type,
    amount,
    category: result.category,
    subcategory: result.subcategory,
    payee: result.payee,
    transactionMethod: extractMethod(raw.narration),
    yearMonth: getYearMonth(date),
    weekOfYear: getWeekOfYear(date),
  };
}

export function categorizeAll(transactions: RawTransaction[]): CategorizedTransaction[] {
  return transactions.map(categorizeTransaction);
}
