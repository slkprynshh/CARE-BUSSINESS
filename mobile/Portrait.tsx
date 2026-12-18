import { useLayoutEffect, useRef, useState } from "react";
import { Download, RotateCcw, Crop, Maximize2 } from "lucide-react";
import type { Report } from "./vision";

export type Capture = { report: Report; frame: HTMLCanvasElement };
export function Portrait({
  capture,
  face,
  reset,
}: {
  capture: Capture;
  face: boolean;
  reset: () => void;
}) {
  const [crop, setCrop] = useState(face);
  const [tone, setTone] = useState("Natural");
  const output = useRef<HTMLCanvasElement>(null);
  const { frame, report } = capture;
  useLayoutEffect(() => {
    const target = output.current!,
      ctx = target.getContext("2d")!;
    const { width: w, height: h } = frame;
    const width = crop ? Math.min(w, Math.floor(h * 0.8)) : w;
    const height = crop ? Math.round(width * 1.25) : h;
    const x = Math.min(
      w - width,
      Math.max(0, Math.round(w * report.center[0] - width * 0.5)),
    );
    const y = Math.min(
      h - height,
      Math.max(
        0,
        Math.round(h * report.center[1] - height * (face ? 0.42 : 0.3)),
      ),
    );
    target.width = width;
    target.height = height;
    ctx.drawImage(frame, x, y, width, height, 0, 0, width, height);
    if (tone === "Natural") return;
    const image = ctx.getImageData(0, 0, width, height),
      d = image.data;
    for (let i = 0; i < d.length; i += 4) {
      if (tone === "Mono") {
        const gray = 0.213 * d[i] + 0.715 * d[i + 1] + 0.072 * d[i + 2];
        d[i] = d[i + 1] = d[i + 2] = (gray - 128) * 1.08 + 128;
      } else {
        d[i] = d[i] * 1.025 + 5;
        d[i + 1] = d[i + 1] * 1.01 + 2;
        d[i + 2] = d[i + 2] * 0.945 + 2;
      }
    }
    ctx.putImageData(image, 0, 0);
  }, [crop, tone, frame, report, face]);
  function save() {
    const a = document.createElement("a");
    a.download = "portrait-" + tone.toLowerCase() + ".jpg";
    a.href = output.current!.toDataURL("image/jpeg", 0.95);
    a.click();
  }
  return (
    <div className="portrait">
      <div className="row">
        <h1>Your photo</h1>
        <button onClick={reset}>
          <RotateCcw size={16} />
          Retake
        </button>
      </div>
      <canvas ref={output} role="img" aria-label="Your analyzed photo" />
      <div className="formats" aria-label="Photo framing" role="group">
        <button aria-pressed={!crop} onClick={() => setCrop(false)}>
          <Maximize2 size={16} />
          Full frame
        </button>
        <button aria-pressed={crop} onClick={() => setCrop(true)}>
          <Crop size={16} />4 × 5
        </button>
      </div>
      <div className="tones" role="group" aria-label="Photo finish">
        {["Natural", "Warm", "Mono"].map((t) => (
          <button key={t} aria-pressed={tone === t} onClick={() => setTone(t)}>
            {t}
          </button>
        ))}
      </div>
      <button onClick={save} className="dark full">
        <Download size={19} />
        Download photo
      </button>
      <p>
        Only the photo is included in your JPG. Download it before leaving this
        screen.
      </p>
    </div>
  );
}
