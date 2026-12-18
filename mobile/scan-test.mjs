import { chromium } from "@playwright/test";

import assert from "node:assert/strict";
const server = process.env.STYLIQ_DEV_TEST
  ? null
  : await (
      await import("vite")
    ).preview({
      preview: { host: "127.0.0.1", port: 4191, strictPort: true },
    });
let b;
try {
  b = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(12000);
  p.on("pageerror", (e) => console.error(e));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 150));
  });
  await p.goto(server ? "http://127.0.0.1:4191" : "http://localhost:5173/");
  await p.locator(".scanHero").click();
  await p.getByText("Face", { exact: true }).click();
  assert(await p.getByText("Start live scan").isDisabled());
  await p.getByText("I agree to local photo analysis").click();
  await p.getByText("Start live scan").click();
  await p.locator("video").waitFor();
  await p.getByText("Cancel scan").click();
  assert(await p.locator("video").evaluate((v) => !v.srcObject));
  await p.getByText("Auto-analyze").click();
  await p.evaluate(
    async (src) => {
      const im = new Image();
      im.src = src;
      await im.decode();
      const c = document.createElement("canvas");
      c.width = im.width;
      c.height = im.height;
      navigator.mediaDevices.getUserMedia = async () => {
        const stream = c.captureStream(12);
        window.track = stream.getVideoTracks()[0];
        const interval = setInterval(() => {
          if (window.track.readyState === "ended") clearInterval(interval);
          else c.getContext("2d").drawImage(im, 0, 0);
        }, 80);
        return stream;
      };
    },
    "data:image/jpeg;base64," +
      (await import("node:fs"))
        .readFileSync("../.state/portrait.jpg")
        .toString("base64"),
  );
  await p.getByText("Start live scan").click();
  await p.getByText("Hairstyle", { exact: true }).waitFor();
  assert.equal(await p.evaluate(() => window.track.readyState), "ended");
  const canvas = p.locator(".portrait canvas");
  await p.getByText("Edit original photo").click();
  await canvas.waitFor();
  const size = () => canvas.evaluate((el) => [el.width, el.height]);
  const [w, h] = await size();
  assert(Math.abs(w / h - 0.8) < 0.005);
  await p.getByText("Full frame", { exact: true }).click();
  await p.getByText("Mono", { exact: true }).click();
  const download = p.waitForEvent("download");
  await p.getByText("Download photo").click();
  const jpg = await download;
  assert.equal(jpg.suggestedFilename(), "portrait-mono.jpg");
  const bytes = (await import("node:fs")).readFileSync(await jpg.path());
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert(bytes.length > 5000);
  assert(!bytes.includes("STYLIQ"));
  console.log("Photo export passed", bytes.length);
  await p.getByText("Retake", { exact: true }).first().click();
  assert.equal(await canvas.count(), 0);
  await p.getByText("Auto-analyze").click();
  await p.getByText("Start live scan").click();
  await p.getByRole("button", { name: "Take photo" }).click();
  await p.getByText("Edit original photo").click();
  await canvas.waitFor();
  assert.equal(await p.evaluate(() => window.track.readyState), "ended");
  await p.getByText("Clear photos", { exact: false }).click();
  console.log("Automatic capture and stream shutdown passed");
  await p.route("**/api/fitting", async (route) => {
    if (route.request().method() === "GET")
      return route.fulfill({ json: { ready: true } });
    const req = route.request().postDataJSON();
    assert(
      req.consent && req.images.length === 2 && req.hair === "Layered bob",
    );
    await route.fulfill({ json: { image: req.images[0].data.split(",")[1] } });
  });
  for (const file of ["portrait", "pose"]) {
    if (file === "pose")
      await p.getByText("Full body", { exact: true }).click();
    await p
      .locator("input[type=file]")
      .setInputFiles("../.state/" + file + ".jpg");
    await p.waitForFunction(
      () =>
        document.body.innerText.includes("Hairstyle") ||
        document.body.innerText.includes("Choose photo"),
    );
    assert(
      (await p.locator("article").innerText()).includes(
        file === "pose" ? "Stand square" : "Hairstyle",
      ),
    );
    console.log(file + " passed");
    if (file === "portrait") {
      await p.locator(".offer").first().waitFor();
      assert.equal(await p.locator(".offer").count(), 3);
      for (const size of await p.locator(".offer select").all())
        await size.selectOption({ index: 1 });
      const links = await p
        .locator(".offer > div > a")
        .evaluateAll((nodes) => nodes.map((a) => a.href));
      assert(
        links.every(
          (url) => url.includes("/products/") && url.includes("?variant="),
        ),
      );
      assert(new Set(links.map((url) => new URL(url).hostname)).size >= 2);
      await p.waitForFunction(() =>
        Array.from(document.querySelectorAll(".offer img")).every(
          (i) => i.naturalWidth > 0,
        ),
      );
      const total = await p.locator(".retail .row strong").innerText();
      assert(Number(total.replace(/[^0-9]/g, "")) <= 2500);
      console.log("Retail scan", total, links);
      await p.getByText("Another pick").click();
      await p.getByText("Layered bob").click();
      await p.getByText("Round sunglasses").click();
      assert(await p.getByText("Generate my look").isDisabled());
      await p.getByText("I agree to send", { exact: false }).click();
      await p.getByText("Generate my look").click();
      await p.getByText("Download AI preview").waitFor();
      await p.getByText("Original", { exact: true }).click();
      console.log("Simulated provider flow passed");

      await p.getByText("Clear photos", { exact: false }).click();
    }
  }
  assert.equal(await p.evaluate(() => localStorage.length), 0);
} finally {
  await b?.close();
  server?.httpServer.close();
}


