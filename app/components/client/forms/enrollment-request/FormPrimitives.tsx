import type { ComponentProps, ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export { formatTuitionRate } from "@/lib/utils";

export const textInputClass = "h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs shadow-none outline-none placeholder:text-slate-400 focus:border-red-700 focus:ring-2 focus:ring-red-100";
export const selectClass = "h-9 w-full appearance-none rounded-md border border-slate-300 bg-white py-1 pl-2.5 pr-9 text-xs font-normal text-slate-800 outline-none transition-colors focus:border-red-700 focus:ring-2 focus:ring-red-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 disabled:opacity-70";

export function Field({
  label,
  required = false,
  className = "",
  description,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 text-xs font-semibold text-slate-800 ${className}`}>
      <span>
        {label}
        {required && <span className="text-red-700"> *</span>}
      </span>
      {description && <span className="-mt-1 text-[11px] font-normal text-slate-500">{description}</span>}
      {children}
    </label>
  );
}

export function SelectControl({ children, className, ...props }: ComponentProps<"select">) {
  return (
    <span className="relative block w-full">
      <select className={className} {...props}>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
        aria-hidden="true"
      />
    </span>
  );
}

export function RadioCard({
  name,
  value,
  selected,
  title,
  detail,
  featured = false,
  required = false,
  onChange,
}: {
  name: string;
  value: string;
  selected: boolean;
  title: string;
  detail?: string;
  featured?: boolean;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label
      className={`relative flex min-w-0 cursor-pointer items-start gap-2 rounded-md border p-2.5 text-xs transition-colors ${
        selected
          ? "border-blue-950 bg-blue-50/70 ring-1 ring-blue-950/20"
          : featured
            ? "border-red-300 bg-red-50/35 hover:border-red-400"
            : "border-slate-300 bg-white hover:border-slate-400"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={selected}
        onChange={() => onChange(value)}
        required={required}
        className="mt-0.5 shrink-0 accent-blue-950"
      />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-semibold text-slate-800">{title}</span>
          {featured && (
            <span className="inline-flex shrink-0 items-center rounded-full bg-red-800 px-2 py-0.5 text-[10px] font-semibold text-white">
              Featured
            </span>
          )}
        </span>
        {detail && <span className="mt-0.5 block text-[11px] font-normal text-slate-500">{detail}</span>}
      </span>
    </label>
  );
}

export function SectionHeading({ id, title, description }: { id: string; title: string; description: string }) {
  return (
    <header className="space-y-1">
      <h2 id={id} className="font-heading text-lg font-bold text-blue-950">{title}</h2>
      <p className="text-xs leading-relaxed text-slate-500">{description}</p>
    </header>
  );
}
