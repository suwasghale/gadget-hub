"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MAX_COMPARE_ITEMS, addId, normaliseIds, removeId } from "./compareList";

export { MAX_COMPARE_ITEMS };
const STORAGE_KEY = "gadget-hub:compare:v1";

interface CompareContextValue {
  ids: string[];
  ready: boolean;
  count: number;
  contains: (slug: string) => boolean;
  add: (slug: string) => boolean;
  remove: (slug: string) => void;
  clear: () => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

export function CompareProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      setIds(normaliseIds(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]")));
    } catch {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Keep comparison available in memory when browser storage is blocked.
      }
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  }, [ids, ready]);

  const contains = useCallback((slug: string) => ids.includes(slug), [ids]);
  const add = useCallback((slug: string) => {
    if (addId(ids, slug).result === "full") return false;
    setIds((current) => addId(current, slug).ids);
    return true;
  }, [ids]);
  const remove = useCallback((slug: string) => setIds((current) => removeId(current, slug)), []);
  const clear = useCallback(() => setIds([]), []);

  const value = useMemo(() => ({ ids, ready, count: ids.length, contains, add, remove, clear }), [ids, ready, contains, add, remove, clear]);
  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const value = useContext(CompareContext);
  if (!value) throw new Error("useCompare must be used inside <CompareProvider>.");
  return value;
}
