import { chromium } from "@playwright/test";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4210, strictPort: true },
});
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(15000);
  let calls = 0,
    request;
  await p.route("**/api/fitting", async (r) => {
    if (r.request().method() === "GET")
      return r.fulfill({ json: { ready: true } });
    calls++;
    request = r.request().postDataJSON();
    if (calls === 1)
      return r.fulfill({
        status: 502,
        json: { error: "Simulated provider outage" },
      });
    return r.fulfill({ json: { image: request.images[0].data.split(",")[1] } });
  });
  await p.goto("http://127.0.0.1:4210");
  await p.locator(".scanHero").click();
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.getByText("I agree to local photo analysis").click();
  await p.locator("input[type=file]").setInputFiles("../.state/body2.jpg");
  await p.locator(".offer").first().waitFor();
  await p.getByLabel("Occasion").selectOption("Campus");
  await p
    .getByRole("combobox", { name: "Style", exact: true })
    .selectOption("Classic");
  const budget = p.getByLabel(/Maximum spend/);
  await budget.fill("0");
  await p.getByText("No matching items").waitFor();
  assert.equal(await p.locator(".offer").count(), 0);
  await budget.fill("700");
  await p.getByText("Start with one piece").waitFor();
  await budget.fill("5500");
  await p.getByText("Your outfit pick").waitFor();
  for (const size of await p.locator(".offer select").all())
    await size.selectOption({ index: 2 });
  await click("Use these pieces in preview");
  await click("Round sunglasses");
  await p.getByText("I agree to send", { exact: false }).click();
  assert(await p.getByText("Generate my look").isDisabled());
  await p.getByText(/Over your limit/).waitFor();
  await budget.fill("8000");
  await p.getByText("Your outfit pick").waitFor();
  await p.getByText("Use these pieces in preview").waitFor();
  for (const size of await p.locator(".offer select").all())
    await size.selectOption({ index: 2 });
  const urls = await p
    .locator(".offer > div > a")
    .evaluateAll((nodes) => nodes.map((a) => a.href));
  const names = await p.locator(".offer strong").allTextContents();
  await click("Use these pieces in preview");
  const download = p.waitForEvent("download");
  await click("Download outfit board");
  assert.equal((await download).suggestedFilename(), "outfit-board.jpg");
  await click("Loose waves");
  await click("Round sunglasses");
  assert.equal(calls, 0);
  console.log(await p.getByText(/Estimated extras/).innerText());
  await p.getByText("I agree to send", { exact: false }).click();
  await click("Generate my look");
  await p.locator("[role=alert]").waitFor();
  console.log(await p.locator("[role=alert]").innerText());
  assert.equal(calls, 1);
  await click("Generate my look");
  await p.getByText("Download AI preview").waitFor();
  await p.getByText("Check the preview").click();
  await p.getByLabel("Compare original and preview").fill("80");
  assert.equal(request.images.length, 5);
  assert.equal(request.hair, "Loose waves");
  assert(!request.portrait);
  assert(names.every((n) => request.images.some((i) => i.name.endsWith(n))));
  assert.deepEqual(
    await p
      .locator(".checkout a")
      .evaluateAll((nodes) => nodes.map((a) => a.href)),
    urls,
  );
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    false,
  );
  await click("Change styling");
  await budget.fill("500");
  assert.equal(await p.locator(".checkout").count(), 0);
  await click("Clear photos");
  await p.route("**/api/catalog", (r) => r.abort());
  await p.locator("input[type=file]").setInputFiles("../.state/body2.jpg");
  await p.getByText(/Saved listings/).waitFor();
  await click("Clear photos");
  assert.equal(await p.locator(".person").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Full body, preferences, limits, product photos, consent, retry, simulated preview, variant links and clearing passed",
    urls,
  );
} finally {
  await b.close();
  server.httpServer.close();
}
