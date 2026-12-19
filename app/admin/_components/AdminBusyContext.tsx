"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type AdminBusyContextValue = {
  isAnyBusy: boolean;
  setBusy: (key: string, busy: boolean) => void;
};

const AdminBusyContext = createContext<AdminBusyContextValue | null>(null);

export function AdminBusyProvider({ children }: { children: ReactNode }) {
  const [busyKeys, setBusyKeys] = useState<ReadonlySet<string>>(() => new Set());

  const setBusy = useCallback((key: string, busy: boolean) => {
    setBusyKeys((current) => {
      const hasKey = current.has(key);
      if (busy === hasKey) return current;
      const next = new Set(current);
      if (busy) next.add(key);
      else next.delete(key);
      return next;
    });
  }, []);

  const value = useMemo<AdminBusyContextValue>(
    () => ({ isAnyBusy: busyKeys.size > 0, setBusy }),
    [busyKeys, setBusy],
  );

  return (
    <AdminBusyContext.Provider value={value}>
      {children}
    </AdminBusyContext.Provider>
  );
}

export function useAdminBusy(key: string) {
  const context = useContext(AdminBusyContext);
  const setContextBusy = context?.setBusy;

  const setBusy = useCallback(
    (busy: boolean) => {
      setContextBusy?.(key, busy);
    },
    [key, setContextBusy],
  );

  return {
    isAnyBusy: context?.isAnyBusy ?? false,
    setBusy,
  };
}
