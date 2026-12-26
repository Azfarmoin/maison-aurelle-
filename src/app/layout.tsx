import "./fx.css"; import { FxAuto } from "@/components/FxAuto"; import { Toaster } from "@/components/Toaster"; import { PwaRegister } from "@/components/PwaRegister";
import "./globals.css"; import type { Metadata, Viewport } from "next";
import { StoreProvider, CurrencyProvider, CurrencyBoundary } from "@/lib/store"; import { AuthProvider } from "@/lib/auth"; import { Chat } from "@/components/Chat"; import { CompareBar } from "@/components/CompareBar"; import { MotionProvider } from "@/components/Motion"; import { Header, CartDrawer, QuickView, Footer } from "@/components/Shell";
export const metadata: Metadata = { manifest: "/manifest.webmanifest", icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" }, metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"), title: { default: "Maison Aurelle", template: "%s — Maison Aurelle" }, description: "A multi-category house for clothing, leather, home, beauty and tech. Fictional brand — design prototype." };
export const viewport: Viewport = { themeColor: "#e9eae5", width: "device-width", initialScale: 1 };
export default function Root({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><head>
    <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,100..700,0..100,0..1;1,9..144,100..700,0..100,0..1&family=Inter+Tight:wght@300..600&family=IBM+Plex+Mono:wght@400&display=swap" />
  </head><body><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:p-3 focus:text-paper">Skip to content</a>
    <StoreProvider><CurrencyProvider><AuthProvider><MotionProvider><CurrencyBoundary><Header /><main id="main">{children}</main><Footer /><CartDrawer /><QuickView /><CompareBar /><Toaster /><FxAuto /><Chat /></CurrencyBoundary><PwaRegister /></MotionProvider></AuthProvider></CurrencyProvider></StoreProvider></body></html>);
}
