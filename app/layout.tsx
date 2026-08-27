import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { UserProvider } from "@/components/user-provider";
import { UserSwitcher } from "@/components/user-switcher";
import { ToastProvider } from "@/components/toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Document content is set in serif; the app chrome stays sans. */
const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Ajaia Docs",
  description: "A small collaborative document editor.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${sourceSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-desk">
        <UserProvider>
          <ToastProvider>
            <header className="sticky top-0 z-30 border-b border-rule bg-paper/85 backdrop-blur">
              <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
                <Link
                  href="/"
                  className="shrink-0 text-[0.95rem] font-semibold tracking-tight text-ink"
                >
                  Ajaia<span className="text-accent"> Docs</span>
                </Link>
                <UserSwitcher />
              </div>
            </header>
            <main className="flex-1">{children}</main>
          </ToastProvider>
        </UserProvider>
      </body>
    </html>
  );
}
