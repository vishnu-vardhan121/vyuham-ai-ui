"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/brand/Logo";

const LANDING_LINKS = [
  { href: "/#modules", label: "Features" },
  { href: "/#story", label: "How it Works" },
  { href: "/#review", label: "Review" },
];

export default function Navbar() {
  const pathname = usePathname();
  const isLanding = pathname === "/";

  const links = isLanding
    ? LANDING_LINKS
    : [
        { href: "/dashboard", label: "Dashboard" },
        { href: "/interview", label: "Interviews" },
      ];

  return (
    <header className="vy-app-header">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
        <Logo size="md" priority />

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Main navigation"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--muted)] transition hover:text-[var(--text-main)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {!isLanding ? (
            <Link
              href="/login"
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-[var(--silver)] transition hover:text-[var(--text-main)] sm:inline-block"
            >
              Login
            </Link>
          ) : (
            <Link
              href="/dashboard"
              className="hidden rounded-full px-4 py-2 text-sm font-semibold text-[var(--silver)] transition hover:text-[var(--text-main)] sm:inline-block"
            >
              Dashboard
            </Link>
          )}
          <Link href="/signup" className="vy-btn-primary px-4 py-2 text-sm">
            Start Practicing
          </Link>
        </div>
      </div>
    </header>
  );
}
