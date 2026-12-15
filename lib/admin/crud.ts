import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { one, run } from "../db";
import { audit, requireAdmin, type Permission } from "../auth/admin";
import { fieldErrors, formObject } from "../validation";

export type AdminResult = { ok?: boolean; message?: string; errors?: Record<string, string>; redirect?: string; values?: Record<string, string> };

export const bool = z.string().optional().transform((v) => (v === "on" || v === "1" || v === "true" ? 1 : 0));
export const idStr = z.string().optional().transform((v) => (v && /^\d+$/.test(v) ? Number(v) : null));

export interface CrudConfig<T extends z.ZodObject> {
  table: string;                 // developer-defined, never user input
  perm: Permission;
  schema: T;
  paths: string[];
  check?: (data: z.infer<T>, id: number | null) => string | Record<string, string> | null;
}

/** Validates + inserts/updates a row. Column names come only from the schema keys. */
export async function crudSave<T extends z.ZodObject>(cfg: CrudConfig<T>, fd: FormData): Promise<AdminResult> {
  const admin = await requireAdmin(cfg.perm);
  const raw = formObject(fd);
  const id = idStr.parse(raw.id);
  const r = cfg.schema.safeParse(raw);
  if (!r.success) return { errors: fieldErrors(r.error), message: "لطفاً خطاهای فرم را برطرف کنید." };
  const data = r.data as Record<string, unknown>;
  const problem = cfg.check?.(r.data, id);
  if (problem) return typeof problem === "string" ? { message: problem } : { errors: problem, message: "لطفاً خطاهای فرم را برطرف کنید." };
  const cols = Object.keys(data);
  try {
    if (id) {
      if (!one(`SELECT 1 FROM ${cfg.table} WHERE id = ?`, id)) return { message: "رکورد پیدا نشد." };
      run(`UPDATE ${cfg.table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`, ...cols.map((c) => data[c]), id);
      audit(admin.id, "update", cfg.table, id);
    } else {
      const info = run(`INSERT INTO ${cfg.table} (${cols.join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`, ...cols.map((c) => data[c]));
      audit(admin.id, "create", cfg.table, Number(info.lastInsertRowid));
    }
  } catch (e) {
    if (String(e).includes("UNIQUE")) return { message: "مقدار تکراری است (نامک یا کد قبلاً استفاده شده)." };
    throw e;
  }
  cfg.paths.forEach((p) => revalidatePath(p, "layout"));
  return { ok: true, message: "ذخیره شد." };
}

export async function crudDelete(table: string, perm: Permission, fd: FormData, paths: string[]): Promise<AdminResult> {
  const admin = await requireAdmin(perm);
  const id = idStr.parse(formObject(fd).id);
  if (!id) return { message: "شناسه نامعتبر است." };
  run(`DELETE FROM ${table} WHERE id = ?`, id);
  audit(admin.id, "delete", table, id);
  paths.forEach((p) => revalidatePath(p, "layout"));
  return { ok: true, message: "حذف شد." };
}
