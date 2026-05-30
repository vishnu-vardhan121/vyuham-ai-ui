"use client";

import Link from "next/link";
import Logo from "@/components/brand/Logo";

const navLinks = [
  { href: "#modules", label: "Features" },
  { href: "#story", label: "How it Works" },
  { href: "#review", label: "Review" },
];

export default function LandingNavbar() {
  return (
    <header
      data-landing-nav
      className="fixed top-0 left-0 right-0 z-[60] border-b border-[var(--border)] bg-[rgba(5,5,5,0.72)] backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
        <Logo size="md" priority />

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="Landing navigation"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--muted)] transition hover:text-[var(--text-main)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="hidden rounded-full px-4 py-2 text-sm font-semibold text-[var(--silver)] transition hover:text-[var(--text-main)] sm:inline-block"
          >
            Login
          </Link>
          <Link href="/signup" className="vy-btn-primary px-4 py-2 text-sm">
            Start Practicing
          </Link>
        </div>
      </div>
    </header>
  );
}
