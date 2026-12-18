import { useState } from "react";
import type { Piece } from "./engine";
import { Download, Share2 } from "lucide-react";
async function image(src: string) {
  const i = new Image();
  i.crossOrigin = "anonymous";
  i.referrerPolicy = "no-referrer";
  i.src = src;
  await i.decode();
  return i;
}
function fit(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const k = Math.min(w / img.naturalWidth, h / img.naturalHeight),
    width = img.naturalWidth * k,
    height = img.naturalHeight * k;
  ctx.drawImage(img, x + (w - width) / 2, y + (h - height) / 2, width, height);
}
export function LookBoard({
  original,
  chosen,
  hair,
}: {
  original: string;
  chosen: Piece[];
  hair: string;
}) {
  const [status, setStatus] = useState("");
  async function download() {
    setStatus("Preparing your board…");
    try {
      const images = await Promise.all(
        [original, ...chosen.map((i) => i.photo!)].map(image),
      );
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 1500;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#faf8f4";
      ctx.fillRect(0, 0, 1200, 1500);
      fit(ctx, images[0], 24, 24, 660, 1370);
      const rows = Math.ceil(chosen.length / 2),
        height = 1370 / rows;
      images
        .slice(1)
        .forEach((img, n) =>
          fit(
            ctx,
            img,
            708 + (n % 2) * 238,
            24 + Math.floor(n / 2) * height,
            226,
            height - 14,
          ),
        );
      ctx.fillStyle = "#153c34";
      ctx.font = "32px Georgia";
      ctx.fillText(hair, 30, 1450);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/jpeg", 0.93);
      a.download = "outfit-board.jpg";
      a.click();
      setStatus("");
    } catch {
      setStatus(
        "A product image could not load. Check your connection or choose another item.",
      );
    }
  }
  return (
    <section className="lookBoard">
      <small>Outfit board</small>
      <p>
        Your original photo beside the pieces you selected. No AI generation
        required.
      </p>
      <div>
        <img src={original} alt="Your original" />
        <div>
          {chosen.map((i) => (
            <img
              key={i.id}
              src={i.photo}
              alt={i.name}
              referrerPolicy="no-referrer"
            />
          ))}
        </div>
      </div>
      <p>{hair}</p>
      <button
        className="full"
        onClick={download}
        disabled={status.startsWith("Preparing")}
      >
        <Download size={17} />
        Download outfit board
      </button>
      {status && <p role="status">{status}</p>}
    </section>
  );
}
export function Review({
  original,
  photo,
}: {
  original: string;
  photo: string;
}) {
  const [position, setPosition] = useState(50),
    [message, setMessage] = useState("");
  async function share() {
    try {
      const file = new File(
        [await (await fetch(photo)).blob()],
        "my-look.png",
        { type: "image/png" },
      );
      if (!navigator.canShare?.({ files: [file] })) {
        setMessage("Download the image to share from this browser.");
        return;
      }
      await navigator.share({ files: [file] });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setMessage("Sharing unavailable. Download the preview instead.");
    }
  }
  return (
    <details className="comparePanel">
      <summary>Check the preview</summary>
      <div className="splitPreview">
        <img src={original} alt="Original" />
        <img
          src={photo}
          style={{ clipPath: "inset(0 0 0 " + position + "%)" }}
          alt="Preview"
        />
        <div style={{ left: position + "%" }} />
      </div>
      <input
        type="range"
        aria-label="Compare original and preview"
        value={position}
        onChange={(e) => setPosition(+e.target.value)}
      />
      <p>
        Slide to compare. Check your face, hairstyle, garment details, shoes and
        accessories. A preview cannot confirm sizing.
      </p>
      <button onClick={share}>
        <Share2 size={16} />
        Share preview
      </button>
      {message && <p>{message}</p>}
    </details>
  );
}
