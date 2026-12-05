import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Noto_Sans_Ethiopic } from "next/font/google";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { ReferralProvider } from "@/lib/referrals";
import { ReportProvider } from "./report/ReportContext";
import { AdminProvider } from "@/lib/admin";
import { LANG_BOOT_SCRIPT, LanguageProvider } from "@/lib/i18n";
import { DISGUISE_BOOT_SCRIPT, DisguiseProvider } from "@/lib/disguise";
import { DisguiseGate } from "@/components/DisguiseGate";
import { QuickExit } from "@/components/QuickExit";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const ethiopic = Noto_Sans_Ethiopic({
  variable: "--font-ethiopic",
  subsets: ["ethiopic"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "Mela (መላ) — Your safety. Your voice.",
  description:
    "A survivor-centered GBV reporting and support navigation platform for Ethiopia.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${ethiopic.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: DISGUISE_BOOT_SCRIPT + LANG_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-white text-ink">
        <DisguiseProvider>
          <LanguageProvider>
            <ReferralProvider>
              <ReportProvider>
                <AdminProvider>
                  <DisguiseGate>
                    {children}
                    <Suspense fallback={null}>
                      <QuickExit />
                    </Suspense>
                  </DisguiseGate>
                </AdminProvider>
              </ReportProvider>
            </ReferralProvider>
          </LanguageProvider>
        </DisguiseProvider>
      </body>
    </html>
  );
}
