import { test } from "node:test";
import assert from "node:assert/strict";
import { refreshCatalog } from "./catalog.mjs";
import data from "./retail.json" with { type: "json" };
test("partial outage excludes failed products and sold-out sizes", async () => {
  const first = data.products[0];
  const c = await refreshCatalog(async (url) => {
    if (url !== first.url + ".js") throw Error("offline");
    return Response.json({
      id: first.id.slice(6),
      title: first.name,
      featured_image: first.photo,
      variants: [
        { available: true, price: 59900, id: 5, title: "M" },
        { available: false, price: 49000, id: 6, title: "S" },
      ],
    });
  });
  assert(c.partial);
  assert.equal(c.products.length, 1);
  assert.deepEqual(c.products[0].variants, [
    { price: 599, id: "5", size: "M" },
  ]);
});
test("all retailers unavailable triggers snapshot fallback", async () => {
  await assert.rejects(
    refreshCatalog(async () => {
      throw Error("offline");
    }),
    /No feeds/,
  );
});
