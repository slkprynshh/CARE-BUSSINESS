import { chromium } from "@playwright/test";
import { preview } from "vite";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4189, strictPort: true },
});
let b;
try {
  b = await chromium.launch({ channel: "chrome", headless: true });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(4000);
  p.on("pageerror", (e) => console.error(e));
  await p.goto("http://127.0.0.1:4189");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Browse the collection");
  if (await p.locator("article .link").count())
    throw Error("Duplicate shortcuts");
  await p.getByText("Finishing touches").waitFor();
  await click("Style");
  await p.getByText("Side-by-side preview").click();
  await p.getByText("Change look B").waitFor();
  await click("Home");
  await click("Save look");
  await click("Find missing");
  await p.reload();
  await click("Saved looks");
  await p.locator(".organize summary").click();
  await p.getByPlaceholder("Weekend favourites").fill("Travel");
  await p.getByPlaceholder("Weekend favourites").blur();
  await click("Rate 5 of 5");
  await p.reload();
  await click("Saved looks");
  await p.getByText("Travel · 5/5").waitFor();
  await click("Restyle");
  await click("Schedule look");
  await click("Home");
  await p.locator(".upNext").waitFor();
  await click("Wardrobe");
  await click("Add item");
  await p.getByLabel("Item name").fill("Test shirt");
  await click("Laundry");
  await click("Save item");
  await p.reload();
  await click("Wardrobe");
  await p.getByText("Laundry", { exact: true }).waitFor();
  await click("Test shirt");
  await click("Profile");
  await click("Insights");
  await p.getByText("1 piece").waitFor();
  await click("Home");
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    throw Error("overflow");
  console.log("Mobile smoke passed");
} finally {
  await b?.close();
  server.httpServer.close();
}
