import snapshot from "./retail.json" with { type: "json" };
let cache, refreshing;
export async function refreshCatalog(send = fetch) {
  async function fetchOne(p) {
    const response = await send(p.url + ".js", {
      signal: AbortSignal.timeout(7000),
      redirect: "error",
    });
    if (!response.ok) throw Error("Unavailable");
    const product = await response.json();
    if ("store-" + product.id !== p.id || !Array.isArray(product.variants))
      throw Error("Unexpected product");
    const variants = product.variants
      .filter((v) => v.available && Number.isFinite(v.price) && v.price > 0)
      .map((v) => ({
        size: v.title,
        id: String(v.id),
        price: v.price / 100,
        ...(v.featured_image?.src?.match(/^https:\/\/cdn\.shopify\.com\//)
          ? {
              photo:
                v.featured_image.src.split("&width=")[0] +
                (v.featured_image.src.includes("?") ? "&" : "?") +
                "width=480",
            }
          : {}),
      }));
    const photo = new URL(product.featured_image, p.url);
    if (photo.hostname !== "cdn.shopify.com" || photo.protocol !== "https:")
      throw Error("Unexpected photo source");
    photo.searchParams.set("width", "480");
    return { ...p, name: product.title, variants, photo: photo.href };
  }
  const products = [];
  const queue = [...snapshot.products];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (queue.length) {
        const p = queue.shift();
        try {
          products.push({ status: "fulfilled", value: await fetchOne(p) });
        } catch {
          products.push({ status: "rejected" });
        }
      }
    }),
  );
  const valid = products
    .filter((p) => p.status === "fulfilled")
    .map((p) => p.value)
    .sort(
      (a, b) =>
        snapshot.products.findIndex((p) => p.id === a.id) -
        snapshot.products.findIndex((p) => p.id === b.id),
    );
  if (!valid.length) throw Error("No feeds");
  return {
    checked: new Date().toISOString(),
    products: valid.filter((p) => p.variants.length),
    partial: valid.length !== products.length,
  };
}
export async function catalog(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.writeHead(405).end();
    return;
  }
  try {
    if (!cache || Date.now() - Date.parse(cache.checked) > 900000) {
      refreshing ??= refreshCatalog().finally(() => {
        refreshing = null;
      });
      cache = await refreshing;
    }
    res.end(JSON.stringify(cache));
  } catch {
    res.end(JSON.stringify({ ...snapshot, offline: true }));
  }
}
