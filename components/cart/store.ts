"use client";
import { useSyncExternalStore } from "react";

export interface Line { id: number; qty: number }
const KEY = "keykom.cart.v1";
const MAX = 20;
const listeners = new Set<() => void>();
let cache: Line[] | null = null;
const EMPTY: Line[] = [];

function read(): Line[] {
  if (cache) return cache;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    cache = Array.isArray(v) ? v.filter((l) => Number.isInteger(l?.id) && Number.isInteger(l?.qty) && l.qty > 0).slice(0, 50) : [];
  } catch { cache = []; }
  return cache!;
}
function write(lines: Line[]) {
  cache = lines;
  try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage full or blocked */ }
  listeners.forEach((l) => l());
}
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => { if (e.key === KEY) { cache = null; listeners.forEach((l) => l()); } });
}

export const cart = {
  add(id: number, qty = 1) {
    const lines = [...read()];
    const i = lines.findIndex((l) => l.id === id);
    if (i >= 0) lines[i] = { id, qty: Math.min(MAX, lines[i].qty + qty) };
    else lines.push({ id, qty: Math.min(MAX, qty) });
    write(lines);
  },
  set(id: number, qty: number) {
    write(qty <= 0 ? read().filter((l) => l.id !== id) : read().map((l) => (l.id === id ? { id, qty: Math.min(MAX, qty) } : l)));
  },
  remove(id: number) { write(read().filter((l) => l.id !== id)); },
  clear() { write([]); },
};

export function useCart(): Line[] {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    read,
    () => EMPTY,
  );
}
export function useCartCount() {
  return useCart().reduce((s, l) => s + l.qty, 0);
}
