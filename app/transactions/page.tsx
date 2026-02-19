"use client";

import { useEffect, useState, useMemo } from "react";
import { getAllTransactions, getPeriodSummaries } from "@/lib/firestore";
import type { StoredTransaction } from "@/types/transaction";
import type { PeriodSummary } from "@/types/dashboard";
import { CATEGORY_CONFIG, type TransactionCategory } from "@/lib/constants";
import { formatINR, formatDate, formatNumber } from "@/lib/format";
import { Search, Filter, Upload } from "lucide-react";
import Link from "next/link";

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<StoredTransaction[]>([]);
  const [periods, setPeriods] = useState<PeriodSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 50;

  useEffect(() => {
    async function load() {
      try {
        const [txns, summaries] = await Promise.all([
          getAllTransactions(),
          getPeriodSummaries(),
        ]);
        setTransactions(txns);
        setPeriods(summaries);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const filtered = useMemo(() => {
    let result = transactions;

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (t) =>
          t.narration.toLowerCase().includes(q) ||
          t.payee.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      );
    }

    if (categoryFilter !== "all") {
      result = result.filter((t) => t.category === categoryFilter);
    }

    if (typeFilter !== "all") {
      result = result.filter((t) => t.type === typeFilter);
    }

    if (periodFilter !== "all") {
      result = result.filter((t) => t.yearMonth === periodFilter);
    }

    return result;
  }, [transactions, search, categoryFilter, typeFilter, periodFilter]);

  const totalCredits = filtered.filter((t) => t.type === "credit").reduce((s, t) => s + t.amount, 0);
  const totalDebits = filtered.filter((t) => t.type === "debit").reduce((s, t) => s + t.amount, 0);

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  // Get unique categories from data
  const categories = [...new Set(transactions.map((t) => t.category))].sort();
  const monthOptions = [...new Set(transactions.map((t) => t.yearMonth))].sort();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="w-8 h-8 rounded-full border-2 border-ca-purple border-t-transparent animate-spin" />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-4">
        <Upload size={28} className="text-muted" />
        <p className="text-muted">No transactions yet</p>
        <Link href="/upload" className="text-ca-purple text-sm hover:underline">
          Upload Statement
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Transactions</h1>
        <p className="text-muted text-sm mt-1">
          {formatNumber(transactions.length)} total transactions
        </p>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-xl p-4">
        <div className="flex flex-wrap gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="text"
              placeholder="Search narration, payee..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="w-full bg-card-2 border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-ca-purple"
            />
          </div>

          {/* Category filter */}
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(0); }}
            className="bg-card-2 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-ca-purple"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_CONFIG[cat as TransactionCategory]?.label || cat}
              </option>
            ))}
          </select>

          {/* Type filter */}
          <select
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }}
            className="bg-card-2 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-ca-purple"
          >
            <option value="all">All Types</option>
            <option value="credit">Credits</option>
            <option value="debit">Debits</option>
          </select>

          {/* Period filter */}
          <select
            value={periodFilter}
            onChange={(e) => { setPeriodFilter(e.target.value); setPage(0); }}
            className="bg-card-2 border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:border-ca-purple"
          >
            <option value="all">All Periods</option>
            {monthOptions.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        {/* Summary bar */}
        <div className="flex items-center gap-6 mt-3 text-xs">
          <span className="text-muted">
            <span className="text-white font-medium">{formatNumber(filtered.length)}</span> matches
          </span>
          <span className="text-ca-green font-mono">
            +{formatINR(totalCredits)}
          </span>
          <span className="text-ca-red font-mono">
            -{formatINR(totalDebits)}
          </span>
          <span className={`font-mono font-medium ${totalCredits - totalDebits >= 0 ? "text-ca-green" : "text-ca-red"}`}>
            Net: {formatINR(totalCredits - totalDebits)}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-border bg-card-2">
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-muted font-medium">Date</th>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-muted font-medium">Payee</th>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-muted font-medium">Category</th>
                <th className="text-left py-3 px-4 text-[10px] uppercase tracking-wider text-muted font-medium">Method</th>
                <th className="text-right py-3 px-4 text-[10px] uppercase tracking-wider text-muted font-medium">Amount</th>
                <th className="text-right py-3 px-4 text-[10px] uppercase tracking-wider text-muted font-medium">Balance</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((t) => {
                const config = CATEGORY_CONFIG[t.category as TransactionCategory];
                return (
                  <tr key={t.id} className="border-b border-border hover:bg-card-2/50 transition-colors">
                    <td className="py-2.5 px-4 text-muted font-mono whitespace-nowrap">
                      {formatDate(t.date)}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="text-foreground font-medium truncate max-w-[200px]">{t.payee}</div>
                      <div className="text-[11px] text-muted truncate max-w-[200px]">{t.narration.slice(0, 60)}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                        style={{
                          backgroundColor: (config?.color || "#6b7280") + "15",
                          color: config?.color || "#6b7280",
                        }}
                      >
                        {config?.shortLabel || t.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-muted text-xs">
                      {t.transactionMethod}
                    </td>
                    <td className={`py-2.5 px-4 text-right font-mono font-medium ${t.type === "credit" ? "text-ca-green" : "text-ca-red"}`}>
                      {t.type === "credit" ? "+" : "-"}{formatINR(t.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-muted">
                      {formatINR(t.closingBalance)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border">
            <span className="text-xs text-muted">
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="px-3 py-1.5 bg-card-2 border border-border rounded text-xs text-foreground disabled:opacity-40 hover:bg-border/30 transition-colors"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
                className="px-3 py-1.5 bg-card-2 border border-border rounded text-xs text-foreground disabled:opacity-40 hover:bg-border/30 transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
