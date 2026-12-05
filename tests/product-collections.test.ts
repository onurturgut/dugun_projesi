import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { catalogs, productSlug } from "../src/lib/product-collections";

test("public product catalog only exposes the new design collections", () => {
  const archivedNames = [
    "Wedding Envelope",
    "Wedding Album",
    "Botanical Davetiye",
    "Bluebell — Zamansız Zarafet",
    "Başlangıç",
    "Davet",
    "Premium Hikâye",
  ];
  const visibleNames = new Set(
    Object.values(catalogs).flatMap((catalog) =>
      catalog.items.map((item) => item.name),
    ),
  );

  for (const name of archivedNames) assert.equal(visibleNames.has(name), false);
  assert.equal(catalogs.paketler.items.length, 21);
  assert.equal(catalogs["tum-urunler"].items.length, 21);
  assert.equal(catalogs["fiziksel-davetiyeler"].items.length, 21);
});

test("every visible product image and detail gallery asset exists", () => {
  for (const [category, catalog] of Object.entries(catalogs)) {
    const slugs = new Set<string>();
    for (const item of catalog.items) {
      const slug = productSlug(item.name);
      assert.equal(slugs.has(slug), false, `${category}/${slug} is duplicated`);
      slugs.add(slug);

      for (const image of [item.image, ...item.gallery]) {
        assert.equal(
          existsSync(join(process.cwd(), "public", image)),
          true,
          `${category}/${slug} references missing asset ${image}`,
        );
      }

      for (const [surface, image] of Object.entries(item.surfaces)) {
        if (!image) continue;
        assert.equal(
          existsSync(join(process.cwd(), "public", image)),
          true,
          `${category}/${slug} references missing ${surface} asset ${image}`,
        );
      }
    }
  }
});

test("QR products expose physical format choices only when their assets exist", () => {
  for (const item of catalogs["qr-kod-tasarimlari"].items) {
    assert.ok(item.surfaces.qrHorizontal);
    assert.ok(item.surfaces.welcome);
  }

  const complete = catalogs["qr-kod-tasarimlari"].items.find(
    (item) => item.collection === "altin-damask-v1",
  );
  assert.ok(complete?.surfaces.qrVertical);
});

test("category cards use their category-specific visual", () => {
  assert.ok(
    catalogs["dijital-davetiyeler"].items.every((item) =>
      item.image.endsWith("digital-invitation-screen-concept.png"),
    ),
  );
  assert.ok(
    catalogs["loading-ekranlari"].items.every((item) =>
      item.image.endsWith("loading-screen-concept.png"),
    ),
  );
  assert.ok(
    catalogs.paketler.items.every((item) =>
      item.image.includes("collection-presentation-concept"),
    ),
  );
});
