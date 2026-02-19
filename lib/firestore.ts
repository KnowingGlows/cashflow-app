import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  writeBatch,
  Timestamp,
  deleteDoc,
} from "firebase/firestore";
import { getDb, COLLECTIONS } from "@/lib/firebase";
import type { CategorizedTransaction, StoredStatement, StoredTransaction } from "@/types/transaction";
import type { PeriodSummary } from "@/types/dashboard";
import { computePeriodSummary, groupByYearMonth } from "@/lib/aggregate";

// ─── File Hashing ─────────────────────────────────────────

export async function hashFile(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ─── Duplicate Check ──────────────────────────────────────

export async function checkDuplicate(fileHash: string): Promise<boolean> {
  const db = getDb();
  const q = query(
    collection(db, COLLECTIONS.STATEMENTS),
    where("fileHash", "==", fileHash)
  );
  const snap = await getDocs(q);
  return !snap.empty;
}

// ─── Helper: serialize dates for Firestore ────────────────

function serializeTransaction(t: CategorizedTransaction, statementId: string) {
  return {
    statementId,
    date: Timestamp.fromDate(t.date),
    valueDate: Timestamp.fromDate(t.valueDate),
    narration: t.narration,
    chequeRefNo: t.chequeRefNo,
    withdrawalAmount: t.withdrawalAmount,
    depositAmount: t.depositAmount,
    closingBalance: t.closingBalance,
    type: t.type,
    amount: t.amount,
    category: t.category,
    subcategory: t.subcategory,
    payee: t.payee,
    transactionMethod: t.transactionMethod,
    yearMonth: t.yearMonth,
    weekOfYear: t.weekOfYear,
  };
}

function serializePeriodSummary(ps: PeriodSummary) {
  return {
    ...ps,
    updatedAt: Timestamp.fromDate(ps.updatedAt),
  };
}

// ─── Save Statement + Transactions ────────────────────────

const BATCH_SIZE = 450;

export async function saveStatement(
  fileName: string,
  accountNumber: string,
  fileHash: string,
  transactions: CategorizedTransaction[],
  periodStart: Date,
  periodEnd: Date
): Promise<string> {
  const db = getDb();

  // Create statement document
  const stmtRef = doc(collection(db, COLLECTIONS.STATEMENTS));
  const stmtId = stmtRef.id;

  const credits = transactions.filter((t) => t.type === "credit");
  const debits = transactions.filter((t) => t.type === "debit");
  const sorted = [...transactions].sort((a, b) => a.date.getTime() - b.date.getTime());

  const stmtData = {
    fileName,
    accountNumber,
    periodStart: Timestamp.fromDate(periodStart),
    periodEnd: Timestamp.fromDate(periodEnd),
    totalCredits: credits.reduce((s, t) => s + t.amount, 0),
    totalDebits: debits.reduce((s, t) => s + t.amount, 0),
    transactionCount: transactions.length,
    openingBalance: sorted.length > 0
      ? sorted[0].closingBalance - (sorted[0].depositAmount || 0) + (sorted[0].withdrawalAmount || 0)
      : 0,
    closingBalance: sorted.length > 0 ? sorted[sorted.length - 1].closingBalance : 0,
    uploadedAt: Timestamp.now(),
    fileHash,
  };

  await setDoc(stmtRef, stmtData);

  // Batch write transactions
  for (let i = 0; i < transactions.length; i += BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = transactions.slice(i, i + BATCH_SIZE);
    for (const txn of chunk) {
      const txnRef = doc(collection(db, COLLECTIONS.TRANSACTIONS));
      batch.set(txnRef, serializeTransaction(txn, stmtId));
    }
    await batch.commit();
  }

  // Compute and save period summaries
  const groups = groupByYearMonth(transactions);
  const yearMonths = Array.from(groups.keys()).sort();

  // Get existing period summaries for trend computation
  const existingSummaries = await getPeriodSummaries();
  const existingMap = new Map(existingSummaries.map((s) => [s.yearMonth, s]));

  for (let i = 0; i < yearMonths.length; i++) {
    const ym = yearMonths[i];
    const txns = groups.get(ym)!;

    // Find previous period (either from existing data or from current batch)
    const prevYm = getPreviousYearMonth(ym);
    const prevSummary = existingMap.get(prevYm);

    const summary = computePeriodSummary(txns, accountNumber, ym, prevSummary);

    // If there's already data for this period, merge it
    const existing = existingMap.get(ym);
    if (existing) {
      summary.totalCredits += existing.totalCredits;
      summary.totalDebits += existing.totalDebits;
      summary.netFlow = summary.totalCredits - summary.totalDebits;
      summary.creditCount += existing.creditCount;
      summary.debitCount += existing.debitCount;
      // Merge category maps
      for (const [k, v] of Object.entries(existing.creditsByCategory)) {
        summary.creditsByCategory[k] = (summary.creditsByCategory[k] || 0) + v;
      }
      for (const [k, v] of Object.entries(existing.debitsByCategory)) {
        summary.debitsByCategory[k] = (summary.debitsByCategory[k] || 0) + v;
      }
    }

    const psRef = doc(db, COLLECTIONS.PERIOD_SUMMARIES, summary.id);
    await setDoc(psRef, serializePeriodSummary(summary));
    existingMap.set(ym, summary);
  }

  return stmtId;
}

function getPreviousYearMonth(ym: string): string {
  const [y, m] = ym.split("-").map(Number);
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, "0")}`;
}

// ─── Read Operations ──────────────────────────────────────

export async function getStatements(): Promise<StoredStatement[]> {
  const db = getDb();
  const q = query(
    collection(db, COLLECTIONS.STATEMENTS),
    orderBy("uploadedAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      fileName: data.fileName,
      accountNumber: data.accountNumber,
      periodStart: data.periodStart.toDate(),
      periodEnd: data.periodEnd.toDate(),
      totalCredits: data.totalCredits,
      totalDebits: data.totalDebits,
      transactionCount: data.transactionCount,
      openingBalance: data.openingBalance,
      closingBalance: data.closingBalance,
      uploadedAt: data.uploadedAt.toDate(),
      fileHash: data.fileHash,
    };
  });
}

export async function getPeriodSummaries(): Promise<PeriodSummary[]> {
  const db = getDb();
  const q = query(
    collection(db, COLLECTIONS.PERIOD_SUMMARIES),
    orderBy("yearMonth", "asc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      ...data,
      id: d.id,
      updatedAt: data.updatedAt?.toDate() || new Date(),
    } as PeriodSummary;
  });
}

export async function getPeriodSummary(periodId: string): Promise<PeriodSummary | null> {
  const db = getDb();
  const ref = doc(db, COLLECTIONS.PERIOD_SUMMARIES, periodId);
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    ...data,
    id: snap.id,
    updatedAt: data.updatedAt?.toDate() || new Date(),
  } as PeriodSummary;
}

export async function getTransactionsByPeriod(yearMonth: string): Promise<StoredTransaction[]> {
  const db = getDb();
  const q = query(
    collection(db, COLLECTIONS.TRANSACTIONS),
    where("yearMonth", "==", yearMonth),
    orderBy("date", "asc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      statementId: data.statementId,
      date: data.date.toDate(),
      valueDate: data.valueDate.toDate(),
      narration: data.narration,
      chequeRefNo: data.chequeRefNo,
      withdrawalAmount: data.withdrawalAmount,
      depositAmount: data.depositAmount,
      closingBalance: data.closingBalance,
      type: data.type,
      amount: data.amount,
      category: data.category,
      subcategory: data.subcategory,
      payee: data.payee,
      transactionMethod: data.transactionMethod,
      yearMonth: data.yearMonth,
      weekOfYear: data.weekOfYear,
    } as StoredTransaction;
  });
}

export async function getAllTransactions(): Promise<StoredTransaction[]> {
  const db = getDb();
  const q = query(
    collection(db, COLLECTIONS.TRANSACTIONS),
    orderBy("date", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      statementId: data.statementId,
      date: data.date.toDate(),
      valueDate: data.valueDate.toDate(),
      narration: data.narration,
      chequeRefNo: data.chequeRefNo,
      withdrawalAmount: data.withdrawalAmount,
      depositAmount: data.depositAmount,
      closingBalance: data.closingBalance,
      type: data.type,
      amount: data.amount,
      category: data.category,
      subcategory: data.subcategory,
      payee: data.payee,
      transactionMethod: data.transactionMethod,
      yearMonth: data.yearMonth,
      weekOfYear: data.weekOfYear,
    } as StoredTransaction;
  });
}

export async function deleteStatement(statementId: string): Promise<void> {
  const db = getDb();

  // Delete all transactions for this statement
  const txnQuery = query(
    collection(db, COLLECTIONS.TRANSACTIONS),
    where("statementId", "==", statementId)
  );
  const txnSnap = await getDocs(txnQuery);

  for (let i = 0; i < txnSnap.docs.length; i += BATCH_SIZE) {
    const batch = writeBatch(db);
    const chunk = txnSnap.docs.slice(i, i + BATCH_SIZE);
    for (const d of chunk) {
      batch.delete(d.ref);
    }
    await batch.commit();
  }

  // Delete statement
  await deleteDoc(doc(db, COLLECTIONS.STATEMENTS, statementId));
}
