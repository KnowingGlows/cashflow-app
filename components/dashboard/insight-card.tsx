"use client";

import { cn } from "@/lib/utils";

interface InsightCardProps {
  children: React.ReactNode;
  variant?: "default" | "warning" | "fire" | "good" | "purple";
}

const borderColors = {
  default: "border-l-ca-blue",
  warning: "border-l-ca-orange",
  fire: "border-l-ca-red",
  good: "border-l-ca-green",
  purple: "border-l-ca-purple",
};

export function InsightCard({ children, variant = "default" }: InsightCardProps) {
  return (
    <div
      className={cn(
        "bg-card-2 border-l-[3px] px-4 py-3 rounded-r-lg text-[13px] leading-relaxed",
        borderColors[variant]
      )}
    >
      {children}
    </div>
  );
}
