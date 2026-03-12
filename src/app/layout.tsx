import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Recipe Library",
  description: "Your personal recipe collection",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-amber-50 text-stone-800">
        <header className="bg-amber-800 text-amber-50 shadow-md">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link href="/" className="text-xl font-bold tracking-tight hover:text-amber-200 transition-colors">
              Recipe Library
            </Link>
            <nav className="flex gap-4 text-sm font-medium">
              <Link href="/" className="hover:text-amber-200 transition-colors">
                Recipes
              </Link>
              <Link href="/recipes/new" className="hover:text-amber-200 transition-colors">
                + New Recipe
              </Link>
              <Link href="/ai" className="hover:text-amber-200 transition-colors">
                AI Assistant
              </Link>
            </nav>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
