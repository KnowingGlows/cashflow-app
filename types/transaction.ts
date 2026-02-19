import type { TransactionCategory } from "@/lib/constants";

export interface RawTransaction {
  date: string;
  narration: string;
  chequeRefNo: string;
  valueDate: string;
  withdrawalAmount: string;
  depositAmount: string;
  closingBalance: string;
}

export interface StatementMetadata {
  accountNumber: string;
  accountHolder: string;
  branch: string;
  periodStart: Date;
  periodEnd: Date;
  generatedAt: string;
}

export interface ParsedStatement {
  metadata: StatementMetadata;
  transactions: RawTransaction[];
}

export type TransactionType = "debit" | "credit";

export type TransactionMethod =
  | "UPI"
  | "IMPS"
  | "NEFT"
  | "POS"
  | "ATM"
  | "CHEQUE"
  | "AUTO_DEBIT"
  | "RTGS"
  | "IB_TRANSFER"
  | "OTHER";

export interface CategorizedTransaction {
  date: Date;
  valueDate: Date;
  narration: string;
  chequeRefNo: string;
  withdrawalAmount: number | null;
  depositAmount: number | null;
  closingBalance: number;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  subcategory: string;
  payee: string;
  transactionMethod: TransactionMethod;
  yearMonth: string;
  weekOfYear: string;
}

export interface StoredTransaction extends CategorizedTransaction {
  id: string;
  statementId: string;
}

export interface StoredStatement {
  id: string;
  fileName: string;
  accountNumber: string;
  periodStart: Date;
  periodEnd: Date;
  totalCredits: number;
  totalDebits: number;
  transactionCount: number;
  openingBalance: number;
  closingBalance: number;
  uploadedAt: Date;
  fileHash: string;
}
