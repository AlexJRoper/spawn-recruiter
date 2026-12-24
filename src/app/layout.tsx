import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { THEME_KEY } from "@/lib/theme";
import { CUSTOMISE_TOKENS_KEY } from "@/lib/customise";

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

// Built from the shared keys so the head script and ThemeToggle cannot drift.
// A saved dev customisation is painted before first paint to avoid a flash.
const THEME_INIT = `try{
  var custom=null;
  try{var raw=localStorage.getItem(${JSON.stringify(CUSTOMISE_TOKENS_KEY)});if(raw)custom=JSON.parse(raw)}catch(e){}
  if(custom&&(custom.mode==="dark"||custom.mode==="light")&&custom.cssVars){
    document.documentElement.dataset.theme=custom.mode;
    if(custom.skinId){document.documentElement.dataset.skin=custom.skinId}else{document.documentElement.removeAttribute("data-skin")}
    for(var k in custom.cssVars){if(Object.prototype.hasOwnProperty.call(custom.cssVars,k))document.documentElement.style.setProperty(k,custom.cssVars[k])}
    if(custom.fontUrl){var link=document.createElement("link");link.rel="stylesheet";link.href=custom.fontUrl;link.setAttribute("data-spawn-custom-font","true");document.head.appendChild(link)}
    if(custom.themeColor){var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",custom.themeColor)}
  }else if(localStorage.getItem(${JSON.stringify(THEME_KEY)})==="light"){
    document.documentElement.dataset.theme="light";
  }
}catch(e){}`;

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
