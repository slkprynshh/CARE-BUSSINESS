import { LookBoard, Review } from "./LookBoard";
import { FitControls } from "./Fit";
import { StoreLooks, type Preferences } from "./StoreLooks";
import { useState, useEffect } from "react";
import { cost, type Piece } from "./engine";
import { Download, RefreshCw, Sparkles, Check, X } from "lucide-react";
import type { Capture } from "./Portrait";
async function jpeg(src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.referrerPolicy = "no-referrer";
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas"),
    k = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight));
  c.width = img.naturalWidth * k;
  c.height = img.naturalHeight * k;
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.91);
}
export function Fitting({
  prefs: defaults,
  budget: initialBudget,
  capture,
  face,
  items,
  look,
  reset,
}: {
  prefs: Preferences;
  budget: number;
  capture: Capture;
  face: boolean;
  items: Piece[];
  look: Piece[];
  reset: () => void;
}) {
  const [prefs, setPrefs] = useState<Preferences>({
    style: defaults.style,
    fit: defaults.fit,
    event: defaults.event,
    only: defaults.only,
  });
  const [budget, setBudget] = useState(initialBudget);
  const pool = items.filter(
    (i) =>
      i.available &&
      i.photo &&
      (!face || /glass|earring|hat|scarf/i.test(i.name)),
  );
  const groups = face
    ? ["Accessory"]
    : ["Top", "Bottom", "Shoes", "Layer", "Accessory"];
  const [chosen, setChosen] = useState(() =>
    groups.flatMap((t) => {
      const piece =
        look.find((i) => i.type === t && pool.includes(i)) ??
        (t === "Layer" || t === "Accessory"
          ? undefined
          : pool.find((i) => i.type === t));
      return piece ? [piece] : [];
    }),
  );
  const [hair, H] = useState(
      face
        ? capture.report.ratio < 1.21
          ? "Textured crop"
          : "Soft side part"
        : "Keep my hairstyle",
    ),
    [ready, R] = useState<boolean>(),
    [consent, C] = useState(false),
    [pending, P] = useState(false),
    [error, E] = useState(""),
    [after, A] = useState(""),
    [before, B] = useState(false);
  const [original] = useState(() =>
    capture.frame.toDataURL("image/jpeg", 0.94),
  );
  useEffect(() => {
    fetch("/api/fitting")
      .then((r) => r.json())
      .then((r) => R(!!r.ready))
      .catch(() => R(false));
  }, []);
  function select(i: Piece) {
    C(false);
    E("");
    const exists = chosen.includes(i);
    setChosen([
      ...chosen.filter(
        (p) => p !== i && (i.type === "Accessory" || p.type !== i.type),
      ),
      ...(exists ? [] : [i]),
    ]);
  }
  const complete =
    face ||
    ["Top", "Bottom", "Shoes"].every((t) => chosen.some((i) => i.type === t));
  function adjust(changes: Partial<Preferences>, limit = budget) {
    setPrefs({ ...prefs, ...changes });
    setBudget(limit);
    C(false);
    E("");
    setChosen((current) => current.filter((i) => !i.offer));
  }
  const purchase = chosen.filter((i) => i.offer);
  const links = purchase.length > 0 && (
    <section className="checkout">
      <small>Selected retailer pieces</small>
      <h2>Shop this outfit</h2>
      {purchase.map((i) => (
        <a
          key={i.id}
          href={i.offer!.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <img src={i.photo} alt="" />
          <div>
            <strong>{i.name}</strong>
            <p>
              {i.offer!.size} · ₹{i.price}
            </p>
            Buy at {i.offer!.store} ↗
          </div>
        </a>
      ))}
      <strong>
        Retailer subtotal ₹{purchase.reduce((sum, i) => sum + i.price, 0)}
      </strong>
      <p>
        {purchase.some((i) => i.offer?.offline) ? "Saved listings. " : ""}
        Checked {new Date(purchase[0].offer!.checked).toLocaleString("en-IN")}.
        Confirm price, size and stock at each store. Shipping is extra.
      </p>
    </section>
  );
  async function generate() {
    P(true);
    E("");
    try {
      const images = [
        { name: "Person", data: original },
        ...(await Promise.all(
          chosen.map(async (i) => ({
            name: i.type + " · " + i.name,
            data: await jpeg(i.photo!),
          })),
        )),
      ];
      const r = await fetch("/api/fitting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images, hair, portrait: face, consent }),
      });
      const data = await r.json();
      if (!r.ok || !data.image) throw Error(data.error || "Try again later.");
      A("data:image/png;base64," + data.image);
      B(false);
      C(false);
      window.scrollTo(0, 0);
    } catch (e) {
      E(e instanceof Error ? e.message : "Could not generate preview.");
    } finally {
      P(false);
    }
  }
  return (
    <div className="fitting">
      <div className="row">
        <h1>{after ? "Your new look" : "Your fitting"}</h1>
        <button disabled={pending} onClick={reset}>
          <RefreshCw size={15} />
          Retake
        </button>
      </div>
      <img
        className="person"
        src={after && !before ? after : original}
        alt={after && !before ? "AI styling preview" : "Original photo"}
      />
      {after ? (
        <>
          <div className="formats">
            <button aria-pressed={before} onClick={() => B(true)}>
              Original
            </button>
            <button aria-pressed={!before} onClick={() => B(false)}>
              AI preview
            </button>
          </div>
          <Review original={original} photo={after} />
          {links}
          <p>AI simulation. Facial details, garment fit and colors may vary.</p>
          <a className="saveLook" href={after} download="my-look.png">
            <Download size={18} />
            Download AI preview
          </a>
          <button
            className="full"
            onClick={() => {
              A("");
              B(false);
            }}
          >
            Change styling
          </button>
        </>
      ) : (
        <>
          <small>Original photo</small>
          <fieldset disabled={pending}>
            <section className="criteria">
              <small>For this fitting</small>
              <h2>What are you dressing for?</h2>
              <div className="row">
                {(["event", "style"] as const).map((k) => (
                  <label key={k}>
                    {k === "event" ? "Occasion" : "Style"}
                    <select
                      value={prefs[k]}
                      onChange={(e) => adjust({ [k]: e.target.value })}
                    >
                      {(k === "event"
                        ? [
                            "Date night",
                            "Office",
                            "Campus",
                            "Weekend",
                            "Wedding",
                          ]
                        : ["Minimalist", "Classic"]
                      ).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
              <label>
                Maximum spend (₹)
                <input
                  type="number"
                  min="0"
                  max="20000"
                  value={budget || ""}
                  placeholder="0"
                  onChange={(e) =>
                    adjust(
                      {},
                      Math.min(20000, Math.max(0, Math.floor(+e.target.value))),
                    )
                  }
                />
              </label>
              <p>
                {face
                  ? "Face mode previews hair and eyewear only. Clothing picks use your preferences."
                  : "Full-body mode uses shoulder and hip proportions for styling, not sizing."}
              </p>
            </section>
            <FitControls fit={prefs.fit} change={(fit) => adjust({ fit })} />
            <StoreLooks
              chosen={chosen}
              prefs={prefs}
              items={items}
              budget={budget}
              ratio={face ? undefined : capture.report.ratio}
              apply={
                face
                  ? undefined
                  : (pieces) => {
                      C(false);
                      setChosen(pieces);
                      E("");
                    }
              }
            />
            {links}
            <h2>Hairstyle</h2>
            <div className="hair">
              {[
                "Keep my hairstyle",
                "Soft side part",
                "Textured crop",
                "Curtain bangs",
                "Layered bob",
                "Loose waves",
                "Natural curls",
                "Slick bun",
              ].map((h) => (
                <button
                  key={h}
                  aria-pressed={hair === h}
                  onClick={() => {
                    C(false);
                    H(h);
                  }}
                >
                  {h}
                </button>
              ))}
            </div>
            {groups.map((t) => {
              const options = [
                ...chosen.filter((i) => i.id.startsWith("store-")),
                ...pool,
              ].filter(
                (i) =>
                  i.type === t &&
                  (!face || /glass|earring|hat|scarf/i.test(i.name)),
              );
              return (
                <div key={t}>
                  <h2>
                    {t === "Bottom"
                      ? "Trousers"
                      : t === "Accessory"
                        ? "Accessories"
                        : t}
                  </h2>
                  <div className="rail">
                    {options.map((i) => (
                      <button
                        key={i.id}
                        aria-pressed={chosen.includes(i)}
                        onClick={() => select(i)}
                        disabled={
                          !chosen.includes(i) &&
                          chosen.length >= 8 &&
                          t === "Accessory"
                        }
                      >
                        <img src={i.photo} alt="" />
                        {chosen.includes(i) && <Check size={20} />}
                        {i.name}
                        {i.owned && <small>Yours</small>}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            <p>
              {face
                ? "For a complete outfit, retake with Full body."
                : "Select a top, trousers and shoes. Add optional layers and accessories."}{" "}
              Tap a selected item to remove it.
            </p>
            <p>
              Estimated extras ₹{cost(chosen)} · Limit ₹{budget}
            </p>
            {cost(chosen) > budget && (
              <p role="alert">
                Over your limit. Remove an item or change your budget.
              </p>
            )}
            {chosen.length > 0 && (
              <LookBoard original={original} chosen={chosen} hair={hair} />
            )}
            {ready === false ? (
              <section role="status">
                <strong>AI rendering unavailable</strong>
                <p>
                  You can still shop, compare pieces and save an outfit board.
                  Realistic try-on needs a configured image service.
                </p>
              </section>
            ) : ready ? (
              <label>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => C(e.target.checked)}
                />{" "}
                I agree to send my photo and selected references to OpenAI for
                this preview. API charges may apply.
              </label>
            ) : (
              <p>Checking image service…</p>
            )}
            <button
              className="dark full"
              disabled={
                cost(chosen) > budget || !ready || !complete || !consent
              }
              onClick={generate}
            >
              <Sparkles size={18} />
              {pending ? "Creating your look…" : "Generate my look"}
            </button>
            {error && <p role="alert">{error}</p>}
          </fieldset>
        </>
      )}
      <button className="full" disabled={pending} onClick={reset}>
        <X size={16} />
        Clear photos
      </button>
      {pending && (
        <p>Leaving clears the screen but cannot undo a submitted request.</p>
      )}
    </div>
  );
}
