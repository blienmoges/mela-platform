import type { Metadata } from "next";
import { Geist, Noto_Sans_Ethiopic } from "next/font/google";
import "./globals.css";
import { ReferralProvider } from "@/lib/referrals";
import { ReportProvider } from "./report/ReportContext";
import { AdminProvider } from "@/lib/admin";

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
    <html lang="en" className={`${geistSans.variable} ${ethiopic.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-ink">
        <ReferralProvider>
          <ReportProvider>
            <AdminProvider>{children}</AdminProvider>
          </ReportProvider>
        </ReferralProvider>
      </body>
    </html>
  );
}
