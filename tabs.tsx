"use client";
import * as React from "react";
import clsx from "@/lib/clsx";

export function Tabs({ value, onValueChange, children }: { value: string; onValueChange: (v: string)=>void; children: React.ReactNode }) {
  return <div data-value={value}>{React.Children.map(children, child => {
    if (!React.isValidElement(child)) return child;
    return React.cloneElement(child as any, { value, onValueChange });
  })}</div>;
}

export function TabsList({ className="", children, value, onValueChange }: any) {
  return <div className={clsx("inline-flex p-1 rounded-xl border border-black/10 bg-white", className)}>
    {React.Children.map(children, (child: any) => React.cloneElement(child, { value, onValueChange }))}
  </div>;
}

export function TabsTrigger({ value: tab, value: _ignored, onValueChange, className="", children, ...props }: any) {
  const active = props.value === tab;
  return (
    <button
      className={clsx("px-3 py-1.5 rounded-lg text-sm", active ? "bg-[var(--apple-blue)] text-white" : "text-slate-700", className)}
      onClick={() => onValueChange(tab)}
    >{children}</button>
  );
}
