import { catalog } from "./catalog.mjs";
import { createAuthMiddleware } from "./authCore.mjs";
import { loadEnv } from "vite";
export function tryOn(apiKey, send = fetch) {
  let active = false;
  return async (req, res) => {
    const reply = (code, data) => {
      res.writeHead(code, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    const fail = (code, error) => reply(code, { error });
    if (req.method === "GET") return reply(200, { ready: !!apiKey });
    if (
      req.method !== "POST" ||
      !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(
        req.headers.origin || "",
      ) ||
      req.headers.origin !== "http://" + req.headers.host ||
      req.headers["content-type"] !== "application/json"
    )
      return fail(403, "Use the local studio.");
    if (!apiKey) return fail(503, "Image generation is not configured.");
    if (active)
      return fail(429, "Another fitting is in progress. Try again shortly.");
    active = true;
    try {
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 14000000)
          return fail(413, "Please choose smaller photos.");
      }
      const { consent, images, hair, portrait } = JSON.parse(raw);
      if (
        consent !== true ||
        !Array.isArray(images) ||
        images.length < 1 ||
        images.length > 9 ||
        typeof hair !== "string" ||
        hair.length > 80
      )
        return fail(400, "Check your selections and permission.");
      const form = new FormData();
      form.append("model", "gpt-image-2");
      form.append("size", "1024x1536");
      form.append("quality", "medium");
      const names = [];
      for (const [n, im] of images.entries()) {
        if (
          typeof im.data !== "string" ||
          !/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(im.data) ||
          typeof im.name !== "string"
        )
          return fail(400, "Invalid image.");
        const bytes = Buffer.from(im.data.split(",")[1], "base64");
        if (bytes[0] !== 255 || bytes[1] !== 216)
          return fail(400, "Expected JPEG.");
        form.append(
          "image[]",
          new Blob([bytes], { type: "image/jpeg" }),
          n + ".jpg",
        );
        if (n) names.push("Image " + (n + 1) + " " + im.name.slice(0, 100));
      }
      form.append(
        "prompt",
        [
          "Create one photorealistic fashion photo of the same person in image 1. Preserve their identity, facial features, age, skin tone, natural proportions and expression. No other people, text, borders, panels or watermarks. Soft studio daylight, neutral warm background, realistic fabric drape, shadows and anatomy.",
          portrait
            ? "Head and shoulders beauty portrait. Keep the clothing unchanged."
            : "Show entire body including both shoes, standing naturally with hands visible. Keep the build and pose of the reference. Dress them in the exact selected garments and accessories using the references for fabric, colors and cut. Ignore people and backgrounds in product photos.",
          "Hairstyle: " + hair,
          ...names,
        ].join("\n"),
      );
      const upstream = await send("https://api.openai.com/v1/images/edits", {
        method: "POST",
        headers: { Authorization: "Bearer " + apiKey },
        body: form,
        signal: AbortSignal.timeout(180000),
      });
      if (!upstream.ok)
        return fail(
          502,
          upstream.status === 401
            ? "Check the server API key."
            : upstream.status === 429
              ? "Check provider usage limits and billing."
              : "Image service declined the request. Try another photo or check model access.",
        );
      const image = (await upstream.json()).data?.[0]?.b64_json;
      if (!image) return fail(502, "No image returned.");
      reply(200, { image });
    } catch (e) {
      fail(
        502,
        e.name === "TimeoutError"
          ? "The fitting timed out."
          : "Could not process the fitting. Check the connection and retry.",
      );
    } finally {
      active = false;
    }
  };
}
export default ({ mode }) => {
  const key =
    process.env.OPENAI_API_KEY ||
    loadEnv(mode, process.cwd(), "OPENAI_").OPENAI_API_KEY;
  const supaEnv = loadEnv(mode, process.cwd(), "SUPABASE_");
  const viteEnv = loadEnv(mode, process.cwd(), "VITE_");
  const supabaseUrl = process.env.SUPABASE_URL || supaEnv.SUPABASE_URL || viteEnv.VITE_SUPABASE_URL || "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || supaEnv.SUPABASE_SERVICE_ROLE_KEY || "";

  function install(server) {
    server.middlewares.use("/api/catalog", catalog);
    server.middlewares.use("/api/fitting", tryOn(key));
    server.middlewares.use(createAuthMiddleware({ supabaseUrl, serviceRoleKey }));
  }
  return {
    plugins: [
      {
        name: "local-fitting",
        configureServer: install,
        configurePreviewServer: install,
      },
    ],
  };
};
