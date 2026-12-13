import type { ReactNode } from "react";

export const ADMIN_CARD_CLASS = "rounded-xl border border-slate-200 bg-white shadow-sm";

export const ADMIN_INPUT_CLASS =
  "h-10 border-slate-300 bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100";

export const ADMIN_TEXTAREA_CLASS =
  "w-full rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2.5 font-body text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors focus:border-red-700 focus:ring-2 focus:ring-red-100 aria-invalid:border-red-700 aria-invalid:ring-2 aria-invalid:ring-red-100";

export const ADMIN_PRIMARY_BUTTON_CLASS =
  "bg-red-800 text-white shadow-sm hover:bg-red-900 disabled:opacity-100";

export const ADMIN_CANCEL_BUTTON_CLASS =
  "border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-100";

export const ADMIN_ERROR_BANNER_CLASS =
  "rounded-xl border border-red-200 bg-red-50 p-4 font-body text-sm text-red-800";

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1.5">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-blue-950">
          {title}
        </h1>
        <p className="max-w-2xl font-body text-sm leading-relaxed text-slate-600">
          {description}
        </p>
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </header>
  );
}
