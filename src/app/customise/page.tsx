import type { Metadata } from "next";
import { CustomiseClient } from "@/components/customise/CustomiseClient";

export const metadata: Metadata = {
  title: "Customisation menu",
  description: "Dev picker for Spawn colour palettes and font pairings.",
  robots: { index: false, follow: false },
};

export default function CustomisePage() {
  return <CustomiseClient />;
}
