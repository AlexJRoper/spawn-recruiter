import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { THEME_KEY } from "@/lib/theme";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0c0e0d",
};

// Built from the shared key so the head script and ThemeToggle cannot drift.
const THEME_INIT = `try{if(localStorage.getItem(${JSON.stringify(THEME_KEY)})==="light"){document.documentElement.dataset.theme="light"}}catch(e){}`;

export const metadata: Metadata = {
  title: {
    default: "Spawn — Hire Roblox developers",
    template: "%s — Spawn",
  },
  description:
    "Find your next Roblox scripter, builder or designer. Post a brief and get five vetted developers ranked against it within 48 hours, or browse the directory free.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning className={`${manrope.variable} ${jetbrains.variable}`}>
      <head>
        {/* Runs before paint so a saved light-mode choice never flashes dark. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
      </head>
      <body className="bg-canvas text-ink antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
