import Link from "next/link";
import Logo from "@/components/brand/Logo";

const footerLinks = [
  {
    title: "Product",
    items: [
      { href: "/#modules", label: "Features" },
      { href: "/interview", label: "Mock interviews" },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/login", label: "Sign in" },
      { href: "/signup", label: "Sign up" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--black)] text-[var(--muted)]">
      <div className="mx-auto max-w-7xl px-5 py-12 md:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <Logo size="lg" />
            <p className="mt-3 max-w-sm text-sm leading-6">
              AI interview and communication training for students and freshers.
            </p>
          </div>

          {footerLinks.map((group) => (
            <div key={group.title}>
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                {group.title}
              </p>
              <ul className="mt-4 space-y-2">
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-sm font-medium text-[var(--silver)] transition hover:text-[var(--lime)]"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--border)] pt-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Vyuham-ai. All rights reserved.</p>
          <p className="text-xs">Yudh Vyuham × Interview Strategy</p>
        </div>
      </div>
    </footer>
  );
}
