"use client";
import dynamic from "next/dynamic";
import "./globals.css";

const CalorieCounter = dynamic(() => import("@/components/CalorieCounter"), { ssr: false });

export default function Page() {
  return <CalorieCounter />;
}
