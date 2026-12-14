import { tryOn } from "./vite.config.mjs";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
test("Only confirmed fittings send the person and every reference in order", async () => {
  let calls = 0;
  const server = createServer(
    tryOn("test", async (url, { body }) => {
      calls++;
      assert.equal(body.getAll("image[]").length, 6);
      assert(body.get("prompt").includes("Layered bob"));
      assert(body.get("prompt").includes("Image 6 watch"));
      return Response.json({ data: [{ b64_json: "test" }] });
    }),
  );
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  try {
    const origin = "http://127.0.0.1:" + server.address().port;
    const images = ["person", "tee", "jeans", "shoes", "jacket", "watch"].map(
      (name, n) => ({
        name,
        data:
          "data:image/jpeg;base64," +
          readFileSync(
            "public/catalog/" + [0, 0, 1, 2, 3, 7][n] + ".jpg",
          ).toString("base64"),
      }),
    );
    const post = (consent) =>
      fetch(origin, {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({
          consent,
          hair: "Layered bob",
          images,
          portrait: false,
        }),
      });
    assert.equal((await post(false)).status, 400);
    assert.equal(calls, 0);
    assert.equal((await (await post(true)).json()).image, "test");
    assert.equal(calls, 1);
  } finally {
    server.close();
  }
});
