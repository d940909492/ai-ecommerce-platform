import type { Metadata } from "next";
import { Albert_Sans, Lato, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "../components/AuthProvider";
import { CartProvider } from "../components/CartProvider";
import SiteFooter from "../components/SiteFooter";
import SiteHeader from "../components/SiteHeader";

const albert = Albert_Sans({ subsets: ["latin"], variable: "--font-albert" });
const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-lato" });
const mono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-mono-spline" });

export const metadata: Metadata = {
  title: "Shop",
  description: "Online store with personalized recommendations",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${albert.variable} ${lato.variable} ${mono.variable}`}>
      <body className="flex min-h-screen flex-col bg-white text-ink">
        <AuthProvider>
          <CartProvider>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}