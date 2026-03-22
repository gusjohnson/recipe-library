"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Recipes", mobileLabel: "Recipes" },
  { href: "/ai", label: "AI Assistant", mobileLabel: "AI" },
  { href: "/import", label: "Import", mobileLabel: "Import" },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function SideNavLinks() {
  const pathname = usePathname();
  return (
    <>
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={`px-3 py-2 rounded-lg transition-colors ${
            isActive(pathname, href)
              ? "bg-green-800 text-white"
              : "hover:bg-green-800 hover:text-green-100"
          }`}
        >
          {label}
        </Link>
      ))}
    </>
  );
}

export function MobileNavLinks() {
  const pathname = usePathname();
  return (
    <>
      {links.map(({ href, mobileLabel }) => (
        <Link
          key={href}
          href={href}
          className={`transition-colors ${
            isActive(pathname, href)
              ? "text-white font-semibold"
              : "text-green-200 hover:text-white"
          }`}
        >
          {mobileLabel}
        </Link>
      ))}
    </>
  );
}
