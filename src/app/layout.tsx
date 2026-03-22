import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "What's Cookin'?",
  description: "Your personal recipe collection",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-rose-50/40 text-stone-800">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-rose-700 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:m-2">
          Skip to content
        </a>
        <header className="bg-rose-900 text-rose-50 shadow-md">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link href="/" className="text-xl font-bold tracking-tight hover:text-rose-200 transition-colors">
              What&apos;s Cookin&apos;?
            </Link>
            <nav aria-label="Main navigation" className="flex gap-4 text-sm font-medium">
              <Link href="/" className="hover:text-rose-200 transition-colors">
                Recipes
              </Link>
              <Link href="/import" className="hover:text-rose-200 transition-colors">
                Import
              </Link>
              <Link href="/ai" className="hover:text-rose-200 transition-colors">
                AI Assistant
              </Link>
            </nav>
          </div>
        </header>
        <main id="main-content" className="max-w-4xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
