import type { Metadata, Viewport } from "next";
import { DM_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { DemoStoreProvider } from "@/components/DemoStoreProvider";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "JustifPro — Démo Artisan & Cabinet Comptable",
  description:
    "Photographiez. On classe, on vérifie, votre comptable reçoit tout. Web App & App Mobile PWA pour artisans et petits commerçants.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "JustifPro",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#111214",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${dmSans.variable} ${jetbrainsMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#f3f5f8] text-[#111214] flex flex-col">
        <ServiceWorkerRegister />
        <DemoStoreProvider>{children}</DemoStoreProvider>
      </body>
    </html>
  );
}
