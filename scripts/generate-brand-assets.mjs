// Generates app icons and the default Open Graph image from the vector logo.
// Run: node scripts/generate-brand-assets.mjs
import sharp from "sharp";
import fs from "node:fs";

const svg = fs.readFileSync("public/brand/logo.svg", "utf8");
const paths = svg.match(/<path[\s\S]*?\/>/g).join("").replace(/fill="currentColor"/g, "");
const INK = "#2b2620";
const CREAM = "#f6f1e7";

function icon(size, pad) {
  const s = (512 - 2 * pad) / 508;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">` +
      `<rect width="512" height="512" rx="112" fill="${INK}"/>` +
      `<g transform="translate(${pad},${pad + 40}) scale(${s}) translate(-24,-140)" fill="${CREAM}">${paths}</g></svg>`,
  );
}

function og() {
  const s = 360 / 548;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">` +
      `<rect width="1200" height="630" fill="${INK}"/>` +
      `<g transform="translate(${600 - (508 * s) / 2},${135}) scale(${s}) translate(-24,-140)" fill="${CREAM}">${paths}</g></svg>`,
  );
}

await sharp(icon(512, 56)).png().toFile("app/icon.png");
await sharp(icon(512, 56)).resize(180, 180).png().toFile("app/apple-icon.png");
await sharp(og()).png().toFile("public/brand/og-default.png");
console.log("brand assets generated");
