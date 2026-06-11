import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "LegalAI Invoice",
  description: "Invoice extraction to Excel for advocates",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <nav className="border-b border-stone-200 bg-white">
          <div className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-4">
            <span className="text-lg font-semibold tracking-tight">
              LegalAI Invoice
            </span>
            <Link href="/" className="text-sm text-stone-600 hover:text-stone-900">
              Upload
            </Link>
            <Link
              href="/ledger"
              className="text-sm text-stone-600 hover:text-stone-900"
            >
              Ledger
            </Link>
          </div>
        </nav>
        <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
