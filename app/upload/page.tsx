"use client";

import { useState, useCallback } from "react";
import { Dropzone } from "@/components/upload/dropzone";
import { ParsePreview } from "@/components/upload/parse-preview";
import { parseHDFCStatement } from "@/lib/parse-hdfc";
import { categorizeAll } from "@/lib/categorize";
import { hashFile, checkDuplicate, saveStatement, getStatements } from "@/lib/firestore";
import type { CategorizedTransaction, StatementMetadata, StoredStatement } from "@/types/transaction";
import { formatINR, formatDate } from "@/lib/format";
import { useEffect } from "react";
import { CheckCircle2, FileSpreadsheet, Trash2 } from "lucide-react";
import { deleteStatement } from "@/lib/firestore";
import Link from "next/link";

type UploadState = "idle" | "parsing" | "preview" | "saving" | "done";

export default function UploadPage() {
  const [state, setState] = useState<UploadState>("idle");
  const [metadata, setMetadata] = useState<StatementMetadata | null>(null);
  const [transactions, setTransactions] = useState<CategorizedTransaction[]>([]);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [fileHash, setFileHash] = useState("");
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedStatementId, setSavedStatementId] = useState<string | null>(null);
  const [statements, setStatements] = useState<StoredStatement[]>([]);

  useEffect(() => {
    loadStatements();
  }, []);

  async function loadStatements() {
    try {
      const stmts = await getStatements();
      setStatements(stmts);
    } catch {
      // Firestore not configured yet — that's ok
    }
  }

  const handleFileSelect = useCallback(async (file: File) => {
    setState("parsing");
    setError(null);
    setCurrentFile(file);

    try {
      const [parsed, hash] = await Promise.all([
        parseHDFCStatement(file),
        hashFile(file),
      ]);

      const categorized = categorizeAll(parsed.transactions);

      setMetadata(parsed.metadata);
      setTransactions(categorized);
      setFileHash(hash);

      // Check duplicate
      try {
        const dup = await checkDuplicate(hash);
        setIsDuplicate(dup);
      } catch {
        setIsDuplicate(false);
      }

      setState("preview");
    } catch (err) {
      console.error("Parse error:", err);
      setError(err instanceof Error ? err.message : "Failed to parse file");
      setState("idle");
    }
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!metadata || transactions.length === 0 || !currentFile) return;

    setState("saving");
    try {
      const stmtId = await saveStatement(
        currentFile.name,
        metadata.accountNumber,
        fileHash,
        transactions,
        metadata.periodStart,
        metadata.periodEnd
      );
      setSavedStatementId(stmtId);
      setState("done");
      loadStatements();
    } catch (err) {
      console.error("Save error:", err);
      setError(err instanceof Error ? err.message : "Failed to save to Firestore");
      setState("preview");
    }
  }, [metadata, transactions, currentFile, fileHash]);

  const handleCancel = useCallback(() => {
    setState("idle");
    setMetadata(null);
    setTransactions([]);
    setCurrentFile(null);
    setFileHash("");
    setIsDuplicate(false);
    setError(null);
  }, []);

  const handleReset = useCallback(() => {
    handleCancel();
    setSavedStatementId(null);
  }, [handleCancel]);

  const handleDelete = useCallback(async (stmtId: string) => {
    if (!confirm("Delete this statement and all its transactions?")) return;
    try {
      await deleteStatement(stmtId);
      loadStatements();
    } catch (err) {
      console.error("Delete error:", err);
    }
  }, []);

  // Determine unique months for navigation after save
  const months = [...new Set(transactions.map((t) => t.yearMonth))].sort();

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Upload Statement</h1>
        <p className="text-muted text-sm mt-1">
          Upload your HDFC bank statement (.xls) to parse and analyze
        </p>
      </div>

      {/* Upload area */}
      {state === "idle" && (
        <Dropzone onFileSelect={handleFileSelect} />
      )}

      {state === "parsing" && (
        <Dropzone onFileSelect={handleFileSelect} isLoading />
      )}

      {state === "preview" && metadata && (
        <ParsePreview
          metadata={metadata}
          transactions={transactions}
          isDuplicate={isDuplicate}
          isSaving={false}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}

      {state === "saving" && metadata && (
        <ParsePreview
          metadata={metadata}
          transactions={transactions}
          isDuplicate={isDuplicate}
          isSaving
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}

      {state === "done" && (
        <div className="bg-card border border-ca-green/20 rounded-xl p-8 text-center space-y-4">
          <CheckCircle2 size={48} className="text-ca-green mx-auto" />
          <div>
            <h3 className="text-white font-bold text-lg">Statement Saved!</h3>
            <p className="text-muted text-sm mt-1">
              {transactions.length} transactions saved across {months.length} month(s)
            </p>
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={handleReset}
              className="px-4 py-2 bg-card-2 border border-border rounded-lg text-sm text-foreground hover:bg-border/30 transition-colors"
            >
              Upload Another
            </button>
            <Link
              href="/dashboard"
              className="px-5 py-2.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-purple-500 text-white font-medium text-sm rounded-lg hover:opacity-90 transition-opacity"
            >
              View Dashboard
            </Link>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-ca-red-dim border border-ca-red/20 rounded-lg p-4 text-ca-red text-sm">
          {error}
        </div>
      )}

      {/* Previously uploaded statements */}
      {statements.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-muted uppercase tracking-wider">
            Previously Uploaded
          </h2>
          <div className="space-y-2">
            {statements.map((stmt) => (
              <div
                key={stmt.id}
                className="bg-card border border-border rounded-lg px-4 py-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <FileSpreadsheet size={16} className="text-ca-green flex-shrink-0" />
                  <div>
                    <p className="text-sm text-white font-medium">{stmt.fileName}</p>
                    <p className="text-xs text-muted">
                      {formatDate(stmt.periodStart)} — {formatDate(stmt.periodEnd)} · {stmt.transactionCount} txns · Credits: {formatINR(stmt.totalCredits)}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(stmt.id)}
                  className="text-muted hover:text-ca-red transition-colors p-1"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
