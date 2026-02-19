"use client";

import { formatINR } from "@/lib/format";

interface CompareBoxProps {
  leftLabel: string;
  leftValue: number;
  rightLabel: string;
  rightValue: number;
}

export function CompareBox({ leftLabel, leftValue, rightLabel, rightValue }: CompareBoxProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="bg-ca-green-dim border border-[#1a5d3f] rounded-xl p-5 text-center">
        <div className="text-[11px] uppercase tracking-wider text-muted mb-1">{leftLabel}</div>
        <div className="text-2xl font-bold text-ca-green font-mono">{formatINR(leftValue)}</div>
      </div>
      <div className="bg-ca-red-dim border border-[#5d1a1a] rounded-xl p-5 text-center">
        <div className="text-[11px] uppercase tracking-wider text-muted mb-1">{rightLabel}</div>
        <div className="text-2xl font-bold text-ca-red font-mono">{formatINR(rightValue)}</div>
      </div>
    </div>
  );
}
