"use client";

import { formatINR, formatDate, formatNumber } from "@/lib/format";
import { CATEGORY_CONFIG } from "@/lib/constants";
import type { CategorizedTransaction, StatementMetadata } from "@/types/transaction";
import { CheckCircle2, AlertTriangle, Save, Loader2 } from "lucide-react";

interface ParsePreviewProps {
  metadata: StatementMetadata;
  transactions: CategorizedTransaction[];
  isDuplicate: boolean;
  isSaving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ParsePreview({
  metadata,
  transactions,
  isDuplicate,
  isSaving,
  onConfirm,
  onCancel,
}: ParsePreviewProps) {
  const credits = transactions.filter((t) => t.type === "credit");
  const debits = transactions.filter((t) => t.type === "debit");
  const totalCredits = credits.reduce((s, t) => s + t.amount, 0);
  const totalDebits = debits.reduce((s, t) => s + t.amount, 0);

  // Category breakdown
  const catCounts: Record<string, { count: number; amount: number }> = {};
  for (const t of transactions) {
    if (!catCounts[t.category]) catCounts[t.category] = { count: 0, amount: 0 };
    catCounts[t.category].count++;
    catCounts[t.category].amount += t.amount;
  }

  const sortedCats = Object.entries(catCounts).sort((a, b) => b[1].amount - a[1].amount);

  // Unique months
  const months = [...new Set(transactions.map((t) => t.yearMonth))].sort();

  return (
    <div className="bg-card border border-border rounded-xl p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-white font-bold text-lg flex items-center gap-2">
            <CheckCircle2 size={20} className="text-ca-green" />
            Statement Parsed Successfully
          </h3>
          <p className="text-muted text-sm mt-1">
            Review the data below before saving to your dashboard
          </p>
        </div>
      </div>

      {/* Duplicate warning */}
      {isDuplicate && (
        <div className="bg-ca-orange-dim border border-ca-orange/20 rounded-lg p-4 flex items-start gap-3">
          <AlertTriangle size={18} className="text-ca-orange flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-ca-orange font-medium text-sm">Duplicate detected</p>
            <p className="text-muted text-xs mt-1">
              A statement with the same content has already been uploaded. Saving again will create duplicate entries.
            </p>
          </div>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-card-2 rounded-lg p-4 border border-border">
          <div className="text-[10px] uppercase tracking-wider text-muted font-medium">Account</div>
          <div className="text-white font-bold text-sm mt-1 font-mono">
            {metadata.accountNumber || "—"}
          </div>
        </div>
        <div className="bg-card-2 rounded-lg p-4 border border-border">
          <div className="text-[10px] uppercase tracking-wider text-muted font-medium">Period</div>
          <div className="text-white font-bold text-sm mt-1">
            {months.length > 0
              ? `${months[0]} → ${months[months.length - 1]}`
              : "—"}
          </div>
        </div>
        <div className="bg-card-2 rounded-lg p-4 border border-border">
          <div className="text-[10px] uppercase tracking-wider text-muted font-medium">Total Credits</div>
          <div className="text-ca-green font-bold text-sm mt-1 font-mono">
            {formatINR(totalCredits)}
          </div>
        </div>
        <div className="bg-card-2 rounded-lg p-4 border border-border">
          <div className="text-[10px] uppercase tracking-wider text-muted font-medium">Total Debits</div>
          <div className="text-ca-red font-bold text-sm mt-1 font-mono">
            {formatINR(totalDebits)}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-6 text-sm">
        <span className="text-muted">
          <span className="text-white font-medium">{formatNumber(transactions.length)}</span> transactions
        </span>
        <span className="text-muted">
          <span className="text-ca-green font-medium">{credits.length}</span> credits
        </span>
        <span className="text-muted">
          <span className="text-ca-red font-medium">{debits.length}</span> debits
        </span>
        <span className="text-muted">
          <span className="text-white font-medium">{months.length}</span> month{months.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Category breakdown */}
      <div>
        <h4 className="text-xs uppercase tracking-wider text-muted font-medium mb-3">
          Category Breakdown
        </h4>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {sortedCats.map(([cat, data]) => {
            const config = CATEGORY_CONFIG[cat as keyof typeof CATEGORY_CONFIG];
            return (
              <div key={cat} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: config?.color || "#6b7280" }}
                  />
                  <span className="text-foreground">{config?.label || cat}</span>
                  <span className="text-muted text-xs">({data.count})</span>
                </div>
                <span className="font-mono text-xs font-medium text-white">
                  {formatINR(data.amount)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sample transactions */}
      <div>
        <h4 className="text-xs uppercase tracking-wider text-muted font-medium mb-3">
          Sample Transactions
        </h4>
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {transactions.slice(0, 8).map((t, i) => (
            <div
              key={i}
              className="flex items-center justify-between text-xs bg-card-2 rounded-lg px-3 py-2 border border-border"
            >
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="text-muted font-mono flex-shrink-0">
                  {formatDate(t.date)}
                </span>
                <span className="truncate text-foreground">{t.payee}</span>
                <span
                  className="flex-shrink-0 text-[10px] px-1.5 py-0.5 rounded"
                  style={{
                    backgroundColor: (CATEGORY_CONFIG[t.category]?.color || "#6b7280") + "15",
                    color: CATEGORY_CONFIG[t.category]?.color || "#6b7280",
                  }}
                >
                  {CATEGORY_CONFIG[t.category]?.shortLabel || t.category}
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
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
        <button
          onClick={onCancel}
          disabled={isSaving}
          className="px-4 py-2 text-sm text-muted hover:text-foreground transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={isSaving}
          className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 text-white font-medium text-sm rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2 disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save size={14} />
              Save to Dashboard
            </>
          )}
        </button>
      </div>
    </div>
  );
}
