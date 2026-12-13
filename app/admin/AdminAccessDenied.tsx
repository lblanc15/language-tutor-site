"use client";

import { useEffect } from "react";
import { UserButton } from "@clerk/nextjs";
import { toast } from "sonner";

export function AdminAccessDenied() {
  useEffect(() => {
    toast.error("Admin access required");
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50/50 px-6 text-center">
      <div className="max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="font-heading text-lg font-bold text-blue-950">Access Denied</h1>
        <p className="mt-2 font-body text-sm text-slate-600">
          You do not have permission to access this area.
        </p>
        <div className="mt-4 flex justify-center">
          <UserButton />
        </div>
      </div>
    </main>
  );
}
