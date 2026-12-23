import type { Metadata } from "next";
import OffersClient from "./OffersClient";

export const metadata: Metadata = {
  title: "Offers & Roster",
  description: "Track pending, accepted, and declined offers and manage your hired Roblox developer roster.",
};

export default function OffersPage() {
  return <OffersClient />;
}
