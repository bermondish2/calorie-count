import * as React from "react";
export function Alert({ className="", children }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`rounded-xl border border-amber-200 bg-amber-50 p-3 ${className}`}>{children}</div>;
}
export function AlertTitle({ children }: { children: React.ReactNode }) {
  return <div className="font-semibold mb-1">{" "}{children}</div>;
}
export function AlertDescription({ children }: { children: React.ReactNode }) {
  return <div className="text-sm text-amber-800">{children}</div>;
}
