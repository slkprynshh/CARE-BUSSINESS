export type Fit = {
  collection: string;
  cut: string;
  Top: string;
  Bottom: string;
  Shoes: string;
};
export const standard: Fit = {
  collection: "Men",
  cut: "Any",
  Top: "",
  Bottom: "",
  Shoes: "",
};
export function sizeLabel(label: string) {
  const parts = label.toUpperCase().split(/\s+\/\s+/);
  const part = parts.find((v) =>
    /^((\d?X{1,4})?[SL]|M|\d{1,2}(\.5)?)(-|$)/.test(v),
  );
  return (part || parts.at(-1) || "").split("-")[0].trim();
}
export function FitControls({
  fit,
  change,
}: {
  fit: Fit;
  change: (v: Fit) => void;
}) {
  return (
    <div className="fitControls">
      <div className="formats">
        {["Men", "Women"].map((c) => (
          <button
            key={c}
            aria-pressed={fit.collection === c}
            onClick={() => {
              if (c !== fit.collection) change({ ...standard, collection: c });
            }}
          >
            {c}’s collection
          </button>
        ))}
      </div>
      <details>
        <summary>
          Size & fit · {fit.cut}{" "}
          {Object.values(fit).slice(2).filter(Boolean).join(" / ")}
        </summary>
        <label>
          Preferred cut
          <select
            value={fit.cut}
            onChange={(e) => change({ ...fit, cut: e.target.value })}
          >
            {["Any", "Slim", "Regular", "Relaxed", "Oversized"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <div className="fitSizes">
          {(["Top", "Bottom", "Shoes"] as const).map((k) => (
            <label key={k}>
              {k} size
              <input
                value={fit[k]}
                placeholder="Any"
                maxLength={6}
                onChange={(e) =>
                  change({ ...fit, [k]: e.target.value.toUpperCase().trim() })
                }
              />
            </label>
          ))}
        </div>
        <p>
          Enter the size printed on your label, such as M, 30 or 7. Only
          matching labels appear. Check each brand’s size chart before buying. A
          preferred cut changes ranking.
        </p>
        <button
          onClick={() => change({ ...standard, collection: fit.collection })}
        >
          Clear sizes and cut
        </button>
      </details>
    </div>
  );
}
export function Marketplace({ term }: { term: string }) {
  const q = encodeURIComponent(term);
  return (
    <details className="market">
      <summary>Find similar items</summary>
      <p>External searches · Check availability and prices on each site.</p>
      {Object.entries({
        Myntra:
          "https://www.myntra.com/" +
          encodeURIComponent(term.toLowerCase().replace(/[^a-z0-9]+/g, "-")),
        Amazon: "https://www.amazon.in/s?k=" + q,
        Flipkart: "https://www.flipkart.com/search?q=" + q,
        AJIO: "https://www.ajio.com/search/?text=" + q,
      }).map(([name, url]) => (
        <a key={name} href={url} target="_blank" rel="noopener noreferrer">
          {name} ↗
        </a>
      ))}
    </details>
  );
}
