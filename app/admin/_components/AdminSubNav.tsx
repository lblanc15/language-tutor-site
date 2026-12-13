"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type AdminSubNavItem = {
  href: string;
  label: string;
};

export function AdminSubNav({
  label,
  items,
}: {
  label: string;
  items: readonly AdminSubNavItem[];
}) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={label}
      className="mt-5 inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1"
    >
      {items.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-lg px-4 py-1.5 font-body text-xs font-semibold transition-all ${
              isActive
                ? "bg-white text-red-800 shadow-sm ring-1 ring-slate-200/80"
                : "text-slate-600 hover:text-blue-950"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
