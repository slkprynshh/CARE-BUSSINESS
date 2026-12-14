import { Marketplace, sizeLabel, type Fit } from "./Fit";
import { useEffect, useState } from "react";
import { ArrowUpRight, Check, ShoppingBag } from "lucide-react";
import snapshot from "./retail.json";
import type { Piece } from "./engine";
type Catalog = typeof snapshot & { offline?: boolean; partial?: boolean };
type Product = Catalog["products"][number];
export type Preferences = {
  event: string;
  style: string;
  only: boolean;
  fit: Fit;
};
const money = (value: number) => "₹" + value.toLocaleString("en-IN");
export function StoreLooks({
  prefs,
  items,
  budget,
  ratio,
  tracked = {},
  track,
  add,
  chosen = [],
  apply,
}: {
  prefs: Preferences;
  items: Piece[];
  budget: number;
  ratio?: number;
  tracked?: Record<string, number>;
  add?: (i: Piece) => void;
  track?: (v: Record<string, number>) => void;
  chosen?: Piece[];
  apply?: (p: Piece[]) => void;
}) {
  const [query, Q] = useState(""),
    [category, K] = useState("All");
  const [catalog, setCatalog] = useState<Catalog>(),
    [index, setIndex] = useState(0),
    [sizes, setSizes] = useState<Record<string, string>>({}),
    [selected, setSelected] = useState("");
  useEffect(() => {
    setIndex(0);
    setSelected("");
  }, [prefs.style, prefs.event, budget, prefs.fit]);
  useEffect(() => {
    setSizes({});
  }, [prefs.fit]);
  useEffect(() => {
    if (prefs.only) return;
    const ctrl = new AbortController();
    fetch("/api/catalog", { signal: ctrl.signal })
      .then((r) => r.json())
      .then((c) => {
        if (!Array.isArray(c.products)) throw Error();
        setCatalog(c);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setCatalog({ ...snapshot, offline: true });
      });
    return () => ctrl.abort();
  }, [prefs.only]);
  if (prefs.only)
    return (
      <p>Owned-only mode is on. Turn it off in Style to see retailer picks.</p>
    );
  if (!catalog) return <p role="status">Checking retailer prices…</p>;
  const dressy =
    ["Office", "Wedding"].includes(prefs.event) || prefs.style === "Classic";
  const relaxed = ratio !== undefined && ratio > 1.5;
  const preferred = dressy
    ? "Classic"
    : prefs.event === "Campus" || relaxed
      ? "Street"
      : "Sport";
  const variant = (p: Product) =>
    p.variants.find((v) => v.id === sizes[p.id]) ?? p.variants[0];
  const price = (p: Product) =>
    sizes[p.id]
      ? variant(p).price
      : Math.min(...p.variants.map((v) => v.price));
  const fit = prefs.fit;
  const products = catalog.products
    .filter((p) => p.collection === fit.collection)
    .map((p) => {
      const required = fit[p.type as "Top" | "Bottom" | "Shoes"];
      return {
        ...p,
        variants: p.variants.filter(
          (v) => !required || sizeLabel(v.size) === required,
        ),
      };
    })
    .filter((p) => p.variants.length);
  const available = products.filter((p) => price(p) <= budget);
  const photo = (p: Product) =>
    sizes[p.id] ? variant(p).photo || p.photo : p.photo;
  const matched = available.filter(
    (p) =>
      (category === "All" ||
        category === p.type ||
        (category === "Saved" && p.id in tracked)) &&
      (p.name + " " + p.store).toLowerCase().includes(query.toLowerCase()),
  );
  const cuts: Record<string, RegExp> = {
    Relaxed: /relaxed|wide|baggy|boyfriend|loose/i,
    Slim: /slim|skinny/i,
    Regular: /regular|straight/i,
    Oversized: /oversized|boyfriend/i,
  };

  const group = (type: string) => available.filter((p) => p.type === type);
  const sum = (list: Product[]) => list.reduce((n, p) => n + price(p), 0);
  const score = (list: Product[]) =>
    list.reduce(
      (n, p) =>
        n +
        (p.style === preferred ? 4 : 0) +
        (cuts[fit.cut]?.test(p.name) ? 6 : 0) +
        (p.type === "Top" && relaxed && p.name.includes("Oversized") ? 2 : 0) +
        (p.type === "Shoes" && p.name.includes("White") ? 1 : 0),
      0,
    );
  const combos = group("Top")
    .flatMap((t) =>
      group("Bottom").flatMap((b) => group("Shoes").map((s) => [t, b, s])),
    )
    .filter((c) => sum(c) <= budget)
    .sort((a, b) => score(b) - score(a) || sum(a) - sum(b));
  const missing = (p: Product) =>
    !items.some((i) => i.owned && i.available && i.type === p.type);
  const singles = [...available]
    .sort(
      (a, b) =>
        Number(missing(b)) - Number(missing(a)) ||
        score([b]) - score([a]) ||
        price(a) - price(b),
    )
    .map((p) => [p]);
  const choices = combos.length ? combos : singles;
  const pick = choices[index % choices.length] || [];
  const total = sum(pick);
  const priority = [...pick].sort(
    (a, b) => Number(missing(b)) - Number(missing(a)) || price(a) - price(b),
  )[0];
  const id = pick.map((p) => variant(p).id).join("-");
  return (
    <section className="retail">
      <small>
        <ShoppingBag size={16} />
        Shop the look
      </small>
      <h2>
        {!pick.length
          ? "No matching items"
          : combos.length
            ? "Your outfit pick"
            : "Start with one piece"}
      </h2>
      {priority && (
        <>
          <p>
            {!combos.length
              ? "No complete set is available within this budget. "
              : ""}
            {missing(priority)
              ? "Buy first · " +
                priority.name +
                ". Your available wardrobe is missing this category."
              : "You have these categories already. Reuse your own pieces before buying more."}
          </p>
          <p>
            {prefs.event} ·{" "}
            {preferred === "Street"
              ? "Relaxed cuts"
              : preferred === "Classic"
                ? "Smart casual pieces"
                : "Sport-inspired pieces"}{" "}
            ranked within {money(budget)}.
          </p>
          {["Wedding", "Office"].includes(prefs.event) &&
            pick.some((p) => p.style !== "Classic") && (
              <p>
                Casual alternatives only. Check the dress code before buying.
              </p>
            )}
          {pick.map((p) => (
            <div className="offer" key={p.id}>
              <img src={photo(p)} alt={p.name} referrerPolicy="no-referrer" />
              <div>
                <small>{p.store}</small>
                <strong>{p.name}</strong>
                <div>
                  {!sizes[p.id] &&
                  new Set(p.variants.map((v) => v.price)).size > 1
                    ? "From "
                    : ""}
                  {money(price(p))}
                </div>
                <select
                  aria-label={"Size for " + p.name}
                  value={sizes[p.id] ?? ""}
                  onChange={(e) => {
                    if (selected === id && apply) apply([]);
                    setSizes({ ...sizes, [p.id]: e.target.value });
                    setSelected("");
                  }}
                >
                  <option disabled value="">
                    Choose size
                  </option>
                  {p.variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.size}
                    </option>
                  ))}
                </select>
                <a
                  href={
                    sizes[p.id] ? p.url + "?variant=" + variant(p).id : p.url
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on {p.store}
                  <ArrowUpRight size={16} />
                </a>
                <Marketplace term={fit.collection + " " + p.name} />
              </div>
            </div>
          ))}
          <div className="row">
            <strong>{money(total)} total</strong>
            <button
              disabled={choices.length < 2}
              onClick={() => {
                if (selected === id && apply) apply([]);
                setIndex((index + 1) % choices.length);
                setSelected("");
              }}
            >
              Another pick
            </button>
          </div>
          {apply && combos.length > 0 && (
            <button
              className="dark full"
              disabled={pick.some((p) => !sizes[p.id])}
              onClick={() => {
                apply(
                  pick.map((p) => ({
                    id: p.id,
                    name: p.name,
                    type: p.type,
                    price: price(p),
                    owned: false,
                    color: "",
                    photo: photo(p),
                    offer: {
                      store: p.store,
                      url: p.url + "?variant=" + variant(p).id,
                      size: variant(p).size,
                      checked: catalog.checked,
                      offline: !!catalog.offline,
                    },
                    wears: 0,
                    available: true,
                  })),
                );
                setSelected(id);
              }}
            >
              {selected === id &&
              pick.every((p) => chosen.some((i) => i.id === p.id)) ? (
                <>
                  <Check size={17} />
                  Selected for preview
                </>
              ) : pick.some((p) => !sizes[p.id]) ? (
                "Choose sizes to preview"
              ) : (
                "Use these pieces in preview"
              )}
            </button>
          )}
        </>
      )}
      {track && (
        <div className="browse">
          <h2>Browse pieces</h2>
          <input
            type="search"
            aria-label="Search collection"
            placeholder="Search by name or brand"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
          <div className="chips">
            {["All", "Top", "Bottom", "Shoes", "Saved"].map((k) => (
              <button
                key={k}
                className={category === k ? "active" : ""}
                onClick={() => K(k)}
              >
                {k}
              </button>
            ))}
          </div>
          <p>
            {matched.length} products within your filters. Saved prices are
            checked when the catalog refreshes.
          </p>
          <div className="grid">
            {matched.map((p) => {
              const lowest = Math.min(...p.variants.map((v) => v.price));
              const saved = p.id in tracked;
              const owned = items.find((i) => i.source === p.id);
              return (
                <section key={p.id}>
                  <img
                    className="garment"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    src={p.photo}
                    alt={p.name}
                  />
                  <small>{p.store}</small>
                  <strong>{p.name}</strong>
                  <p>From {money(lowest)}</p>
                  {saved && tracked[p.id] > lowest && !catalog.offline && (
                    <em>Down {money(tracked[p.id] - lowest)}</em>
                  )}
                  <button
                    aria-pressed={saved}
                    onClick={() => {
                      const next = { ...tracked };
                      if (saved) delete next[p.id];
                      else next[p.id] = lowest;
                      track(next);
                    }}
                  >
                    {saved ? "Saved ♥" : "Save ♡"}
                  </button>
                  <a href={p.url} target="_blank" rel="noreferrer">
                    View item ↗
                  </a>
                  {add && (
                    <button
                      disabled={!!owned}
                      onClick={() =>
                        add({
                          id: crypto.randomUUID(),
                          name: p.name,
                          photo: photo(p),
                          price: price(p),
                          type: p.type,
                          wears: 0,
                          available: true,
                          owned: true,
                          color: "#808080",
                          brand: p.store,
                          source: p.id,
                          size: sizes[p.id] ? variant(p).size : "",
                        })
                      }
                    >
                      {owned ? "In wardrobe" : "Add to wardrobe"}
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}
      <p className="sourceNote">
        {catalog.offline
          ? "Saved listings · Prices and sizes may be outdated"
          : catalog.partial
            ? "Partial retailer update"
            : "Retailer data"}{" "}
        · {new Date(catalog.checked).toLocaleString("en-IN")}. {fit.collection}
        ’s collection. Sizes are retailer options, not fit predictions. Check
        stock, shipping and final prices before buying.
      </p>
    </section>
  );
}
