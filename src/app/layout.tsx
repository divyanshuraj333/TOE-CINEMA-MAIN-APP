import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { SplashScreen } from "@/components/brand/SplashScreen";
import { TopNav } from "@/components/layout/TopNav";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";

export const metadata: Metadata = {
  title: "TOE CINEMA — The Next Frame of Cinema",
  description:
    "AI-powered cinema streaming platform where independent creators publish and showcase AI-generated movies, web series, and vertical short serials.",
};

export const viewport: Viewport = {
  themeColor: "#090909",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#090909] text-[#F8F8F8] min-h-screen selection:bg-[#F9C74F] selection:text-[#090909]">
        <AuthProvider>
          <SplashScreen />
          <TopNav />
          <main className="pb-20 md:pb-12">{children}</main>
          <MobileBottomNav />
        </AuthProvider>
      </body>
    </html>
  );
}
