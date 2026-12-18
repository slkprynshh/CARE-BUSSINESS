import type { Preferences } from "./StoreLooks";
import { Fitting } from "./Fitting";
import type { Piece } from "./engine";
import { Portrait, type Capture } from "./Portrait";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  ScanFace,
  PersonStanding,
  SwitchCamera,
} from "lucide-react";
import type { Report } from "./vision";
export function Scan({
  prefs,
  items,
  look,
  budget,
}: {
  prefs: Preferences;
  items: Piece[];
  budget: number;
  look: Piece[];
}) {
  const [face, F] = useState(false),
    [ok, O] = useState(false),
    [auto, A] = useState(false),
    [live, L] = useState(false),
    [busy, B] = useState(false),
    [msg, M] = useState(""),
    [capture, R] = useState<Capture>();
  const report = capture?.report;
  const video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    seq = useRef(0),
    file = useRef<HTMLInputElement>(null),
    rear = useRef(false),
    result = useRef<Capture | undefined>(undefined),
    cleanup = useRef(() => {});
  function stop() {
    seq.current++;
    cleanup.current();
    cleanup.current = () => {};
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    result.current = undefined;
  }
  function reset() {
    stop();
    L(false);
    B(false);
    R(undefined);
    M("");
  }
  useEffect(() => {
    const hide = () => {
      if (document.hidden && stream.current) reset();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  function finish(r: Capture) {
    reset();
    R(r);
    window.scrollTo(0, 0);
  }
  async function start(photo?: File) {
    reset();
    B(true);
    const id = seq.current;
    let pic: ImageBitmap | undefined;
    try {
      if (!photo) {
        M("Waiting for camera permission…");
        if (!navigator.mediaDevices?.getUserMedia)
          throw Error("Use localhost or HTTPS, or choose a photo.");
        const s = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: rear.current ? "environment" : "user" },
            width: { ideal: 1440 },
          },
        });
        if (id !== seq.current || document.hidden) {
          s.getTracks().forEach((t) => t.stop());
          if (id === seq.current) reset();
          return;
        }
        stream.current = s;
        L(true);
        const v = video.current!;
        v.srcObject = s;
        await v.play();
      } else {
        pic = await createImageBitmap(photo);
      }
      if (id !== seq.current) return;
      M("Loading on-device analysis…");
      const { loadModel, inspect } = await import("./vision");
      if (id !== seq.current) return;
      const model = await loadModel(face);
      if (id !== seq.current) {
        model.close();
        return;
      }
      let timer = 0,
        stable = 0,
        last = 0,
        center = [0, 0];
      cleanup.current = () => {
        clearTimeout(timer);
        model.close();
      };
      const canvas = document.createElement("canvas"),
        ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      const image = document.createElement("canvas");
      function frame() {
        if (id !== seq.current) return;
        try {
          const v = video.current!,
            w = pic?.width || v.videoWidth,
            h = pic?.height || v.videoHeight,
            k = Math.min(1, 900 / Math.max(w, h));
          canvas.width = Math.round(w * k);
          canvas.height = Math.round(h * k);
          const scale = Math.min(1, 1920 / Math.max(w, h));
          if (
            image.width !== Math.round(w * scale) ||
            image.height !== Math.round(h * scale)
          ) {
            image.width = Math.round(w * scale);
            image.height = Math.round(h * scale);
          }
          image
            .getContext("2d")!
            .drawImage(pic || v, 0, 0, image.width, image.height);
          ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
          const r = inspect(model, canvas, face);
          if (typeof r === "string") {
            result.current = undefined;
            stable = 0;
            if (pic) {
              reset();
              M(r + " Try another photo.");
              return;
            }
            M(r);
          } else {
            stable =
              Math.abs(last - r.ratio) < 0.06 &&
              Math.hypot(center[0] - r.center[0], center[1] - r.center[1]) <
                0.035
                ? stable + 1
                : 1;
            last = r.ratio;
            center = r.center;
            if (pic || (auto && stable >= 5)) {
              finish({ report: r, frame: image });
              return;
            }
            result.current = { report: r, frame: image };
            M(
              auto
                ? "Hold still · " + stable + " / 5"
                : "Ready · Tap Analyze now",
            );
          }
          B(false);
          timer = window.setTimeout(frame, 300);
        } catch {
          reset();
          M(
            "Could not read this frame. Try a different photo or restart the camera.",
          );
        }
      }
      frame();
    } catch (e) {
      if (id !== seq.current) return;
      reset();
      M(
        e instanceof DOMException
          ? e.name === "NotAllowedError"
            ? "Camera permission was blocked. Allow camera access in site settings or choose a photo."
            : "Could not open the camera or image. Try a JPEG or PNG."
          : e instanceof Error && e.message.startsWith("Use localhost")
            ? e.message
            : "Analysis could not start. Reload or try another browser.",
      );
    } finally {
      pic?.close();
    }
  }
  return (
    <div className="scan">
      {!capture && <h1>{live ? "Frame your shot" : "Virtual fitting"}</h1>}
      <video
        hidden={!live}
        muted
        playsInline
        ref={video}
        style={{ transform: rear.current ? "none" : "scaleX(-1)" }}
      />
      {capture && report ? (
        <>
          <Fitting
            prefs={prefs}
            budget={budget}
            capture={capture}
            face={face}
            items={items}
            look={look}
            reset={reset}
          />
          <details className="comparePanel">
            <summary>Edit original photo</summary>
            <Portrait capture={capture} face={face} reset={reset} />
          </details>
        </>
      ) : (
        <>
          {!live && !busy && (
            <>
              <div className="row">
                {[true, false].map((f) => (
                  <button
                    key={String(f)}
                    aria-pressed={f === face}
                    className={f === face ? "active" : ""}
                    onClick={() => {
                      reset();
                      F(f);
                    }}
                  >
                    {f ? <ScanFace /> : <PersonStanding />}
                    {f ? "Face" : "Full body"}
                  </button>
                ))}
              </div>
              <section>
                <small>Private · On this device</small>
                <h2>{face ? "Hair & eyewear" : "Head-to-toe styling"}</h2>
                {face
                  ? "Face the camera in soft daylight. Keep your forehead and chin visible for a hairstyle preview."
                  : "Stand upright, facing the camera. Include your full head and both feet to preview clothing and shoes."}
                <p>
                  Framing runs on this device. AI previews require a separate
                  confirmation before any photos are sent.
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={ok}
                    onChange={(e) => O(e.target.checked)}
                  />{" "}
                  I agree to local photo analysis
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={auto}
                    onChange={(e) => A(e.target.checked)}
                  />{" "}
                  Auto-analyze after five steady checks
                </label>
              </section>
              <button
                className="dark full"
                disabled={!ok}
                onClick={() => start()}
              >
                <Camera />
                Start live scan
              </button>
              <button
                className="full"
                disabled={!ok}
                onClick={() => file.current?.click()}
              >
                <ImagePlus />
                Choose photo
              </button>
              <input
                hidden
                style={{ display: "none" }}
                type="file"
                ref={file}
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (f && ok) start(f);
                }}
              />
            </>
          )}
          {msg && <section role="status">{msg}</section>}
          {live && (
            <>
              <button
                className="dark full"
                disabled={!result.current}
                onClick={() => result.current && finish(result.current)}
              >
                <Camera size={19} /> Take photo
              </button>
              <button
                className="full"
                onClick={() => {
                  rear.current = !rear.current;
                  start();
                }}
              >
                <SwitchCamera />
                Switch camera
              </button>
            </>
          )}
          {(busy || live) && (
            <button className="full" onClick={reset}>
              Cancel scan
            </button>
          )}
        </>
      )}
    </div>
  );
}
