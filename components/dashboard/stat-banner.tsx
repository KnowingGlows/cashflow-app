"use client";

import { cn } from "@/lib/utils";

interface StatCard {
  label: string;
  value: string;
  subtitle?: string;
  color: "green" | "red" | "blue" | "orange" | "purple" | "cyan" | "yellow";
}

const colorMap = {
  green: { text: "text-ca-green", bg: "bg-ca-green" },
  red: { text: "text-ca-red", bg: "bg-ca-red" },
  blue: { text: "text-ca-blue", bg: "bg-ca-blue" },
  orange: { text: "text-ca-orange", bg: "bg-ca-orange" },
  purple: { text: "text-ca-purple", bg: "bg-ca-purple" },
  cyan: { text: "text-ca-cyan", bg: "bg-ca-cyan" },
  yellow: { text: "text-ca-yellow", bg: "bg-ca-yellow" },
};

export function StatBanner({ cards }: { cards: StatCard[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((card, i) => {
        const c = colorMap[card.color];
        return (
          <div
            key={i}
            className="bg-card border border-border rounded-xl p-5 relative overflow-hidden"
          >
            <div className={cn("absolute top-0 right-0 w-16 h-16 rounded-bl-full opacity-[0.07]", c.bg)} />
            <div className="text-[10px] uppercase tracking-[1.2px] text-muted font-medium mb-1.5">
              {card.label}
            </div>
            <div className={cn("text-2xl font-bold tracking-tight font-mono", c.text)}>
              {card.value}
            </div>
            {card.subtitle && (
              <div className="text-[11px] text-muted mt-1">{card.subtitle}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
