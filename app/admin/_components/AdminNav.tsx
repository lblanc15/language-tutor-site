"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const adminNavLinks = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/submissions", label: "Submissions" },
  { href: "/admin/enrollees", label: "Enrollees" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin navigation" className="border-t border-slate-100 bg-white">
      <div className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-4 sm:px-6">
        {adminNavLinks.map((link) => {
          const isActive = link.href === "/admin"
            ? pathname === "/admin"
            : link.href === "/admin/submissions"
              ? pathname.startsWith("/admin/submissions") || pathname.startsWith("/admin/enrollments")
              : pathname.startsWith(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive ? "page" : undefined}
              className={`shrink-0 border-b-2 py-2.5 font-body text-xs font-semibold transition-colors ${
                isActive
                  ? "border-red-800 text-red-800"
                  : "border-transparent text-slate-600 hover:border-slate-300 hover:text-blue-950"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
