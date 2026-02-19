"use client";

import { useCallback, useState, useRef } from "react";
import { Upload, FileSpreadsheet, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface DropzoneProps {
  onFileSelect: (file: File) => void;
  isLoading?: boolean;
}

export function Dropzone({ onFileSelect, isLoading }: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      setError(null);
      const ext = file.name.toLowerCase();
      if (!ext.endsWith(".xls") && !ext.endsWith(".xlsx")) {
        setError("Please upload an .xls or .xlsx file");
        return;
      }
      onFileSelect(file);
    },
    [onFileSelect]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => inputRef.current?.click()}
      className={cn(
        "relative border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all",
        isDragging
          ? "border-ca-purple bg-ca-purple-dim/30"
          : "border-border hover:border-muted hover:bg-card-2/30",
        isLoading && "pointer-events-none opacity-60"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xls,.xlsx"
        onChange={handleInputChange}
        className="hidden"
      />

      <div className="flex flex-col items-center gap-4">
        {isLoading ? (
          <div className="w-12 h-12 rounded-full border-2 border-ca-purple border-t-transparent animate-spin" />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-card-2 border border-border flex items-center justify-center">
            <FileSpreadsheet size={24} className="text-ca-green" />
          </div>
        )}

        <div>
          <p className="text-white font-medium text-base">
            {isLoading ? "Parsing statement..." : "Drop your HDFC bank statement here"}
          </p>
          <p className="text-muted text-sm mt-1">
            {isLoading
              ? "Extracting transactions and categorizing..."
              : "Supports .xls and .xlsx files"}
          </p>
        </div>

        {!isLoading && (
          <button className="px-4 py-2 bg-card-2 border border-border rounded-lg text-sm text-foreground hover:bg-border/30 transition-colors flex items-center gap-2">
            <Upload size={14} />
            Browse Files
          </button>
        )}
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 text-ca-red text-sm justify-center">
          <AlertCircle size={14} />
          {error}
        </div>
      )}
    </div>
  );
}
