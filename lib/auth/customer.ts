import "server-only";
import { cache } from "react";
import { one } from "../db";
import type { Customer } from "../types";
import { readSession } from "./session";

export const currentCustomer = cache(async (): Promise<Customer | null> => {
  const id = await readSession("customer");
  if (!id) return null;
  const c = one<Customer>("SELECT id, name, phone, email, is_active, created_at FROM customers WHERE id = ?", id);
  return c && c.is_active ? c : null;
});
