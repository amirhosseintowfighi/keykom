import "server-only";
import sharp from "sharp";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["jpeg", "png", "webp", "avif"]);

export function uploadDir() {
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./storage/uploads");
}

/** Safe file name check: only our own generated names are ever served. */
export function isSafeName(name: string) {
  return /^[a-f0-9]{24}(-\d+)?\.webp$/.test(name);
}

/**
 * Validates an uploaded image by decoding it (not by trusting the extension or MIME),
 * strips metadata, re-encodes to WebP and stores it under a random name outside /public.
 */
export async function saveImage(file: File): Promise<{ file: string; width: number; height: number }> {
  if (!(file instanceof File) || file.size === 0) throw new Error("فایلی انتخاب نشده است.");
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("حجم تصویر باید کمتر از ۵ مگابایت باشد.");
  const buf = Buffer.from(await file.arrayBuffer());
  let meta;
  try {
    meta = await sharp(buf, { limitInputPixels: 40_000_000 }).metadata();
  } catch {
    throw new Error("فایل تصویر معتبر نیست.");
  }
  if (!meta.format || !ALLOWED.has(meta.format)) throw new Error("فقط تصاویر JPG، PNG، WebP یا AVIF پذیرفته می‌شوند.");
  const id = randomBytes(12).toString("hex");
  const dir = uploadDir();
  await fs.mkdir(dir, { recursive: true });
  const base = sharp(buf, { limitInputPixels: 40_000_000 }).rotate();
  const full = await base.clone().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  await fs.writeFile(path.join(dir, `${id}.webp`), full.data);
  const thumb = await base.clone().resize({ width: 600, height: 600, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  await fs.writeFile(path.join(dir, `${id}-600.webp`), thumb);
  return { file: `${id}.webp`, width: full.info.width, height: full.info.height };
}

export async function deleteImage(name: string | null | undefined) {
  if (!name || !isSafeName(name)) return;
  const dir = uploadDir();
  await fs.rm(path.join(dir, name), { force: true });
  await fs.rm(path.join(dir, name.replace(".webp", "-600.webp")), { force: true });
}

export function mediaUrl(name: string, size?: 600) {
  return `/media/${size ? name.replace(".webp", `-${size}.webp`) : name}`;
}
