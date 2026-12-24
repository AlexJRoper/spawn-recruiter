import type { Metadata } from "next";
import CalculatorClient from "./CalculatorClient";

export const metadata: Metadata = {
  title: "DevEx & Quote Calculator",
  description: "Convert Robux to USD using 2026 Roblox DevEx rates and build shareable project quotes.",
};

export default function CalculatorPage() {
  return <CalculatorClient />;
}
