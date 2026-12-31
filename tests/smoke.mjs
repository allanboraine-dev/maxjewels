import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const BASE = process.env.SMOKE_BASE_URL || "http://127.0.0.1:3000";

async function checkRoute(routePath, expectedStatus, mustContain = []) {
  const res = await fetch(`${BASE}${routePath}`, { redirect: "manual" });
  assert.equal(
    res.status,
    expectedStatus,
    `Expected ${expectedStatus} on ${routePath}, got ${res.status}`
  );
  if (mustContain.length > 0) {
    const text = await res.text();
    for (const token of mustContain) {
      assert.ok(
        text.includes(token),
        `Expected ${routePath} body to contain "${token}"`
      );
    }
  }
  console.log(`PASS  ${routePath} -> ${res.status}`);
}

function checkLocalImages() {
  const imgDir = path.join(process.cwd(), "public", "images");
  const files = fs.readdirSync(imgDir);
  const jpgs = files.filter((f) => f.endsWith(".jpg"));
  assert.ok(jpgs.length >= 10, `Expected >=10 high-res JPG assets in public/images, found ${jpgs.length}`);
  assert.ok(files.includes("placeholder-jewelry.svg"), "Missing placeholder-jewelry.svg");
  for (const file of jpgs) {
    const buf = fs.readFileSync(path.join(imgDir, file));
    assert.ok(buf.length > 20_000, `Image too small (${buf.length} bytes): ${file}`);
    assert.equal(buf[0], 0xff, `Invalid JPEG header in ${file}`);
    assert.equal(buf[1], 0xd8, `Invalid JPEG header in ${file}`);
  }
  console.log(`PASS  public/images/ verified (${jpgs.length} high-res JPGs + placeholder SVG)`);
}

async function main() {
  checkLocalImages();
  await checkRoute("/", 200, ["MAX", "JEWELS", "Shop by Category", "Featured Pieces"]);
  await checkRoute("/shop", 200, ["Fine Jewelry Catalogue", "Kimberley Tennis Bracelet"]);
  await checkRoute("/products/kimberley-tennis-bracelet", 200, [
    "Kimberley Tennis Bracelet",
    "application/ld+json",
    "MJ-BR-001-16",
    "wa.me",
  ]);
  await checkRoute("/checkout", 200, ["Your bag is empty", "Browse Collection"]);
  await checkRoute("/admin", 307);
  await checkRoute("/admin/login", 200, ["Max Jewels Admin", "Sign In"]);
  await checkRoute("/api/feeds/meta.csv", 200, [
    "id,title,description,availability",
    "MJ-BR-001-16",
    "ZAR",
  ]);
  await checkRoute("/robots.txt", 200, ["Sitemap:"]);
  await checkRoute("/sitemap.xml", 200, ["/products/kimberley-tennis-bracelet"]);
  console.log("ALL SMOKE CHECKS PASSED");
}

main().catch((err) => {
  console.error("SMOKE CHECK FAILED:", err);
  process.exit(1);
});
