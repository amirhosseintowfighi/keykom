import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { one, run } from "../db";
import type { AdminUser, Role } from "../types";
import { readSession } from "./session";

export type Permission =
  | "dashboard" | "products" | "categories" | "orders" | "customers" | "discounts"
  | "shipping" | "content" | "settings" | "users" | "messages" | "stays";

const MATRIX: Record<Role, Permission[]> = {
  owner: ["dashboard", "products", "categories", "orders", "customers", "discounts", "shipping", "content", "settings", "users", "messages", "stays"],
  manager: ["dashboard", "products", "categories", "orders", "customers", "discounts", "shipping", "content", "settings", "messages", "stays"],
  editor: ["dashboard", "products", "categories", "content", "messages"],
  orders: ["dashboard", "orders", "customers", "messages", "stays"],
};

export const ROLE_LABEL: Record<Role, string> = {
  owner: "مالک", manager: "مدیر فروشگاه", editor: "ویراستار محتوا و محصول", orders: "مسئول سفارش‌ها و رزروها",
};

export function can(role: Role, perm: Permission) {
  return MATRIX[role].includes(perm);
}

export const currentAdmin = cache(async (): Promise<AdminUser | null> => {
  const id = await readSession("admin");
  if (!id) return null;
  const user = one<AdminUser>(
    "SELECT id, name, email, role, is_active, last_login_at, created_at FROM admin_users WHERE id = ?", id);
  return user && user.is_active ? user : null;
});

/** Must be called at the top of every admin page AND every admin server action. */
export async function requireAdmin(perm: Permission): Promise<AdminUser> {
  const user = await currentAdmin();
  if (!user) redirect("/admin/login");
  if (!can(user.role, perm)) redirect("/admin?denied=1");
  return user;
}

export function audit(adminId: number, action: string, entity: string, entityId?: string | number | null) {
  run("INSERT INTO audit_log (admin_id, action, entity, entity_id, created_at) VALUES (?, ?, ?, ?, ?)",
    adminId, action, entity, entityId == null ? null : String(entityId), Date.now());
}
