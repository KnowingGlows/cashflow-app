"use client";

import { cn } from "@/lib/utils";

interface PeriodSectionProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

export function PeriodSection({ title, subtitle, children, className }: PeriodSectionProps) {
  return (
    <div className={cn("bg-card border border-border rounded-xl p-6", className)}>
      <h2 className="text-xl font-bold text-white mb-0.5">{title}</h2>
      {subtitle && <p className="text-[13px] text-muted mb-5">{subtitle}</p>}
      {children}
    </div>
  );
}

export function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[13px] font-semibold text-muted uppercase tracking-wider mt-5 mb-3 pb-1.5 border-b border-border">
      {children}
    </div>
  );
}

export function Divider() {
  return <div className="h-px bg-border my-4" />;
}
