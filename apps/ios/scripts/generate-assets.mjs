#!/usr/bin/env node
/**
 * Generates the iOS icon, dark icon and splash marks from the supplied brand
 * artwork in `assets/brand/`. The source PNGs are transparent 2000×2000 marks;
 * App Store icons must be opaque, so each is flattened onto the app's paper
 * colour. Nothing here redraws the mark.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, "..");
const repoRoot = path.resolve(appRoot, "../..");
const images = path.join(appRoot, "assets", "images");

fs.mkdirSync(images, { recursive: true });

async function makeIcon(source, background, target) {
  const artwork = await sharp(source)
    .resize(640, 640, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({
    create: { width: 1024, height: 1024, channels: 3, background },
  })
    .composite([{ input: artwork, gravity: "centre" }])
    .png()
    .toFile(target);
}

async function makeSplash(source, target) {
  await sharp(source)
    .resize(384, 384, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toFile(target);
}

const light = path.join(repoRoot, "assets", "brand", "mushafly-light.png");
const dark = path.join(repoRoot, "assets", "brand", "mushafly-dark.png");

await makeIcon(light, "#FAF8F3", path.join(images, "icon.png"));
await makeIcon(dark, "#171916", path.join(images, "icon-dark.png"));
await makeSplash(light, path.join(images, "splash-icon.png"));
await makeSplash(dark, path.join(images, "splash-icon-dark.png"));

for (const variant of ["light", "dark"]) {
  fs.copyFileSync(
    path.join(repoRoot, "public", "brand", `mark-${variant}.png`),
    path.join(images, `mark-${variant}.png`),
  );
}

console.log("icons and splash generated");
