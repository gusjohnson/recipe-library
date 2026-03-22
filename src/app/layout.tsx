import type { Metadata } from "next";
import Link from "next/link";
import { SideNavLinks, MobileNavLinks } from "@/components/NavLinks";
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
      <body className="min-h-screen bg-gray-50 text-stone-800">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-green-700 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:m-2">
          Skip to content
        </a>
        <div className="flex min-h-screen">
          <aside className="hidden md:flex w-56 shrink-0 bg-green-900 text-green-50 flex-col shadow-md">
            <div className="px-5 py-6">
              <Link href="/" className="text-xl font-bold tracking-tight hover:text-green-200 transition-colors">
                What&apos;s Cookin&apos;?
              </Link>
            </div>
            <nav aria-label="Main navigation" className="flex flex-col gap-1 px-3 text-sm font-medium flex-1">
              <SideNavLinks />
            </nav>
          </aside>
          {/* Mobile top bar */}
          <div className="flex flex-col flex-1 min-w-0">
            <header className="md:hidden bg-green-900 text-green-50 shadow-md">
              <div className="px-4 py-3 flex items-center justify-between">
                <Link href="/" className="text-lg font-bold tracking-tight hover:text-green-200 transition-colors">
                  What&apos;s Cookin&apos;?
                </Link>
                <nav aria-label="Main navigation" className="flex gap-3 text-sm font-medium">
                  <MobileNavLinks />
                </nav>
              </div>
            </header>
            <main id="main-content" className="flex-1 max-w-4xl w-full mx-auto px-6 py-10">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
