import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { preview } from "vite";
const s = await preview({
  preview: { host: "127.0.0.1", port: 4220, strictPort: true },
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 360, height: 800 } });
  p.setDefaultTimeout(16000);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto("http://127.0.0.1:4220");
  await click("Women’s collection");
  await click("Browse the collection");
  await click("Shop");
  await p.getByText("Your outfit pick").waitFor();
  assert.equal(await p.locator(".offer").count(), 3);
  assert.equal(await p.locator(".market a").count(), 12);
  console.log(await p.locator(".offer strong").allTextContents());
  await p.locator(".fitControls summary").click();
  await p.getByLabel("Top size").fill("M");
  await p.getByLabel("Shoes size").fill("5");
  await p.getByLabel("Bottom size").fill("28");
  await p.getByText("Your outfit pick").waitFor();
  const sizes = await p.locator(".offer select").evaluateAll((nodes) =>
    nodes.map((n) =>
      Array.from(n.options)
        .slice(1)
        .map((o) => o.textContent),
    ),
  );
  assert(
    sizes.every(
      (arr, i) =>
        arr.length && arr.every((s) => s.endsWith(["M", "28", "5"][i])),
    ),
  );
  await p.getByLabel("Search collection").fill("Campus");
  await p.locator(".browse .grid button").first().click();
  await p.reload();
  await click("Shop");
  await p.locator(".browse").waitFor();
  await p.locator(".browse .chips").getByText("Saved").click();
  assert.equal(await p.locator(".browse .grid section").count(), 1);
  for (const width of [320, 375, 430, 768]) {
    await p.setViewportSize({ width, height: 820 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      String(width),
    );
  }
  await click("Add to wardrobe");
  await click("Save item");
  await click("Wardrobe");
  assert.equal(await p.locator("button.product").count(), 1);
  await click("Shop");
  await click("Men’s collection");
  await p.getByText("Your outfit pick").waitFor();
  console.log(
    "Collections, fit, shopping links, saved items and four mobile widths passed",
  );
} finally {
  await browser.close();
  s.httpServer.close();
}
