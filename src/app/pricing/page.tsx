import type { Metadata } from "next";
import PricingClient from "./PricingClient";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Spawn pricing in USD: a free studio plan with one active job post, One-Time Shortlist at $49 USD, Studio Pro at $35 USD per month, and a free developer plan. 0% platform fee on every plan.",
};

export default function PricingPage() {
  return <PricingClient />;
}
