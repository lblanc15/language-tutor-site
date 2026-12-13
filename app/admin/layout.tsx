import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { ClerkLoaded, UserButton } from "@clerk/nextjs";
import Image from "next/image";
import Link from "next/link";
import { AdminAccessDenied } from "./AdminAccessDenied";
import { AdminNav } from "./_components/AdminNav";

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { has } = await auth();

  if (!has({ role: "org:admin" })) {
    return <AdminAccessDenied />;
  }

  return (
    <main className="min-h-screen bg-slate-50/50 font-body text-sm text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link className="flex items-center gap-3" href="/">
            <Image
              alt="Academia de Español Rico logo"
              src="/assets/images/aer-logo.png"
              width={44}
              height={44}
              className="size-10 sm:size-11"
              priority
            />
            <div className="font-heading text-xs font-bold uppercase tracking-wide">
              <span className="text-blue-950">Academia de Español</span>{" "}
              <span className="text-red-800">Rico</span>
            </div>
          </Link>
          <ClerkLoaded>
            <UserButton />
          </ClerkLoaded>
        </div>
        <AdminNav />
      </header>
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {children}
      </section>
    </main>
  );
}
