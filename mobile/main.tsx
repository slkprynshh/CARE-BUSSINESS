import { FitControls, standard } from "./Fit";
import { StoreLooks } from "./StoreLooks";
import { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Shirt,
  Sparkles,
  ShoppingBag,
  UserRound,
  Heart,
  CalendarDays,
  ArrowLeft,
  ChevronRight,
  ScanFace,
  Lock,
  Plus,
  RefreshCw,
  Watch,
  Wind,
  Scissors,
} from "lucide-react";
import "@fontsource/playfair-display/500.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/700.css";
import "./style.css";
import { types, item, seed, cost, suggest, type Piece } from "./engine";
import Art from "./Art";
import { Compare, Packing } from "./Extras";
import { Scan } from "./Scan";
type Look = {
  collection?: string;
  rating?: number;
  pieces: Piece[];
  date: string;
  event: string;
  id: string;
};
const initial = {
  catalogVersion: 2,
  fit: standard,
  tracked: {} as Record<string, number>,
  name: "",
  style: "Minimalist",
  climate: "Mild",
  budget: 2500,
  only: false,
  items: seed,
  saved: [] as Look[],
  history: [] as Look[],
  plans: [] as Look[],
  wish: [] as string[],
  event: "Date night",
  done: false,
};
const key = "styliq.v1";
function load() {
  const d: typeof initial =
    JSON.parse(localStorage.getItem(key) || "null") ?? initial;
  d.fit ??= { ...standard };
  d.tracked ??= {};
  if (d.catalogVersion === 2) return d;
  const legacy = [
    "Ivory crew",
    "Charcoal pleats",
    "Cognac loafers",
    "Olive overshirt",
    "Oxford blue",
    "Sand chinos",
    "Bone sneakers",
    "Midnight blazer",
    "Forest polo",
  ];
  const items = d.items.filter(
    (i) =>
      i.photo ||
      i.wears ||
      legacy.indexOf(i.name) < 0 ||
      i.id !== String.fromCharCode(97 + legacy.indexOf(i.name)),
  );
  return {
    ...d,
    catalogVersion: 2,
    items: [...items, ...seed.filter((i) => !items.some((j) => j.id === i.id))],
  };
}
const money = (n: number) => "₹" + n.toLocaleString("en-IN");
const today = (n = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + n);
  return date.toLocaleDateString("sv-SE");
};
const tabs = ["Home", "Wardrobe", "Style", "Shop", "Profile"];
function Chips({
  list,
  value,
  change,
}: {
  list: string[];
  value: string;
  change: (s: string) => void;
}) {
  return (
    <div className="chips">
      {list.map((s) => (
        <button
          key={s}
          className={value === s ? "active" : ""}
          onClick={() => change(s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
function App() {
  const [d, set] = useState(load);
  const [page, P] = useState(d.done ? "Home" : "Discover me"),
    [stack, S] = useState<string[]>([]);
  const [locked, L] = useState<string[]>([]),
    [index, I] = useState(0),
    [filter, F] = useState("All"),
    [draft, D] = useState<Piece>(() => item("", "Top", "#73816b", 0)),
    [date, T] = useState(today()),
    [msg, M] = useState("");
  const timer = useRef(0);
  function note(m: string) {
    M(m);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => M(""), 2600);
  }
  function update(p: Partial<typeof initial>) {
    const next = { ...d, ...p };
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      if (!p.saved && !p.plans && !p.wish) I(0);
      return true;
    } catch {
      note("Storage full. Remove a photo and retry.");
      return false;
    }
  }
  function go(p: string) {
    S(tabs.includes(p) ? [] : [...stack, page]);
    P(p);
    window.scrollTo(0, 0);
  }
  function back() {
    P(stack.at(-1) || "Home");
    S(stack.slice(0, -1));
    window.scrollTo(0, 0);
  }
  const owned = d.items.filter((i) => i.owned),
    shop = d.items.filter((i) => !i.owned);
  const sets = suggest(
    d.items,
    d.budget,
    d.only,
    d.event,
    d.climate,
    locked,
    d.history[0]?.pieces.map((i) => i.id) || [],
    d.style,
  );
  const look = sets[index % sets.length] || [];
  const snapshot = (day = today()): Look => ({
    date: day,
    pieces: look,
    event: d.event,
    id: crypto.randomUUID(),
  });
  const saved = d.saved.find(
    (s) =>
      s.event === d.event &&
      s.pieces.map((i) => i.id).join() === look.map((i) => i.id).join(),
  );
  const link = (p: string) => (
    <button key={p} className="link" onClick={() => go(p)}>
      {p}
      <ChevronRight size={17} />
    </button>
  );
  const budget = (
    <section>
      <strong>
        Strict budget <b>{money(d.budget)}</b>
      </strong>
      <input
        aria-label="Budget"
        type="range"
        min={0}
        max={20000}
        step={100}
        value={d.budget}
        onChange={(e) => {
          L([]);
          update({ budget: +e.target.value });
        }}
      />
      <label>
        <input
          type="checkbox"
          checked={d.only}
          onChange={() => {
            L([]);
            update({ only: !d.only });
          }}
        />{" "}
        Only use clothes I own
      </label>
    </section>
  );
  const events = (
    <Chips
      list={["Date night", "Office", "Campus", "Weekend", "Wedding"]}
      value={d.event}
      change={(event) => update({ event })}
    />
  );
  function wear() {
    if (look.some((i) => !i.owned)) {
      go("Shop");
      return;
    }
    if (
      update({
        history: [snapshot(), ...d.history],
        items: d.items.map((i) =>
          look.includes(i) ? { ...i, wears: i.wears + 1 } : i,
        ),
      })
    ) {
      L([]);
      note("Added to wear history");
      go("History");
    }
  }
  const fitting = () => go("Virtual fitting");
  const feature = (
    <div className="scanEntry">
      <div className="editorial">
        {[0, 1, 2].map((n) => (
          <img alt="" key={n} src={"/catalog/" + n + ".jpg"} />
        ))}
      </div>
      <small>Virtual fitting room</small>
      <h2>See it on you</h2>
      <p>
        Try a full outfit from head to toe or explore a new hairstyle with a
        selfie.
      </p>
      <button className="scanHero" onClick={fitting}>
        <ScanFace size={21} />
        Start a fitting
        <ChevronRight size={17} />
      </button>
    </div>
  );
  const board = look.length ? (
    <section className="hero">
      <div className="row">
        <small>
          {d.event} / {d.style}
        </small>
        <button
          className="icon"
          aria-label="Save look"
          onClick={() => {
            if (
              update({
                saved: saved
                  ? d.saved.filter((s) => s !== saved)
                  : [snapshot(), ...d.saved],
              })
            )
              note(saved ? "Removed from saved" : "Look saved");
          }}
        >
          <Heart fill={saved ? "#a57525" : "none"} />
        </button>
      </div>
      <div className="board">
        {look.map((i) => (
          <button
            key={i.id}
            aria-label={"Swap " + i.name}
            className={locked.includes(i.id) ? "locked" : ""}
            onClick={() => {
              D(i);
              go("Swap item");
            }}
          >
            <Art i={i} />
            {locked.includes(i.id) && <Lock size={13} />} {i.name}
          </button>
        ))}
      </div>
      <p>
        <em>{look.filter((i) => i.owned).length} owned</em>{" "}
        {cost(look) ? money(cost(look)) + " estimated" : "No spending needed"}
      </p>
      <div className="row">
        <button disabled={sets.length < 2} onClick={() => I(index + 1)}>
          <RefreshCw size={16} /> Another
        </button>
        <button className="dark" onClick={wear}>
          {look.some((i) => !i.owned) ? "Find missing" : "Wear this"}
        </button>
      </div>
      <button className="full trySelected" onClick={fitting}>
        <ScanFace />
        Try on this outfit
      </button>
    </section>
  ) : (
    <section>
      <h2>No complete look yet</h2>
      <p>Add an available top, bottom and shoes, or change your limits.</p>
      <button
        onClick={() => {
          L([]);
          go("Wardrobe");
        }}
      >
        Open wardrobe
      </button>
      <button onClick={() => L([])}>Clear locks</button>
    </section>
  );
  const grooming = [
    [
      "Hair",
      d.event === "Office"
        ? "Neat side part with a matte finish"
        : "Soft texture with a natural finish",
      Scissors,
    ],
    ["Facial hair", "Tidy the edges or keep a clean shave.", UserRound],
    [
      "Accessories",
      d.event === "Campus"
        ? "Canvas strap watch and a simple tote"
        : "Slim watch and a belt to match your shoes",
      Watch,
    ],
    [
      "Fragrance",
      d.climate === "Hot"
        ? "Citrus, neroli and green tea"
        : "Bergamot, cardamom and cedar",
      Wind,
    ],
  ] as const;
  const edit = (i: Piece) => {
    D(i);
    go("Item details");
  };
  const change = (p: Partial<Piece>) => D({ ...draft, ...p });
  const cards = (items: Piece[]) => (
    <div className="grid">
      {items.map((i) => (
        <section key={i.id}>
          <button
            aria-label={i.name}
            className="product"
            onClick={() => edit(i)}
          >
            <Art i={i} />
            {i.name}
          </button>
          <p>
            {i.owned
              ? i.available
                ? i.wears + " wears"
                : i.care || "Unavailable"
              : money(i.price)}
          </p>
          {!i.owned && (
            <button
              onClick={() =>
                update({
                  wish: d.wish.includes(i.id)
                    ? d.wish.filter((id) => id !== i.id)
                    : [...d.wish, i.id],
                })
              }
            >
              {d.wish.includes(i.id) ? "♥ Wishlisted" : "♡ Wishlist"}
            </button>
          )}
        </section>
      ))}
    </div>
  );
  const [collection, setCollection] = useState("All");
  const folders = [
    "All",
    ...new Set(d.saved.map((s) => s.collection || "Unfiled")),
  ];
  const entries =
    page === "Planner"
      ? d.plans
      : page === "History"
        ? d.history
        : d.saved.filter(
            (s) =>
              !folders.includes(collection) ||
              collection === "All" ||
              (s.collection || "Unfiled") === collection,
          );
  const nextPlan = d.plans.find((p) => p.date >= today());
  const tab = tabs.includes(page) ? page : stack[0];
  return (
    <>
      <main>
        <header>
          {stack.length > 0 && (
            <button className="icon" aria-label="Back" onClick={back}>
              <ArrowLeft />
            </button>
          )}
          <span>STYLIQ</span>
          {d.done && (
            <>
              <button
                className="icon"
                aria-label="Saved looks"
                onClick={() => go("Saved looks")}
              >
                <Heart />
              </button>
              <button
                className="icon"
                aria-label="Planner"
                onClick={() => go("Planner")}
              >
                <CalendarDays />
              </button>
            </>
          )}
        </header>
        <article key={page}>
          {page === "Virtual fitting" ? (
            <Scan
              prefs={d}
              items={d.only ? owned : d.items}
              look={look}
              budget={d.budget}
            />
          ) : page === "Home" ? (
            <>
              <small>
                {d.climate} climate · {today()}
              </small>
              <h1>Hello{d.name ? ", " + d.name : ""}.</h1>
              {feature}
              <p>What are you dressing for?</p>
            </>
          ) : (
            <h1>
              {page === "Style"
                ? "Style me"
                : page === "Shop"
                  ? "Collection"
                  : page === "Wardrobe"
                    ? "My wardrobe"
                    : page}
            </h1>
          )}
          {page === "Discover me" && (
            <>
              {!d.done && feature}
              <label>
                First name
                <input
                  placeholder="Optional"
                  value={d.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </label>
              <FitControls fit={d.fit} change={(fit) => update({ fit })} />
              <small>Style direction</small>
              <Chips
                list={["Minimalist", "Classic"]}
                value={d.style}
                change={(style) => update({ style })}
              />
              <small>Climate</small>
              <Chips
                list={["Hot", "Mild", "Cold"]}
                value={d.climate}
                change={(climate) => update({ climate })}
              />
              {budget}
              <button
                className="dark full"
                onClick={() => {
                  if (update({ done: true })) go("Home");
                }}
              >
                {d.done ? "Save preferences" : "Browse the collection"}
              </button>
              {!d.done && (
                <button
                  className="full"
                  onClick={() => {
                    if (update({ done: true })) go("Wardrobe");
                  }}
                >
                  Add my own clothes
                </button>
              )}
            </>
          )}
          {["Style", "Home"].includes(page) && (
            <>
              {events}
              {board}
              {page === "Style" ? (
                <>
                  {sets.length > 1 && (
                    <details className="comparePanel">
                      <summary>Side-by-side preview</summary>
                      <Compare
                        looks={[look, ...sets.filter((s) => s !== look)]}
                      />
                    </details>
                  )}
                  {budget}
                  {!!look.length && (
                    <>
                      <p>Tap a piece to swap or lock it.</p>
                      <label>
                        Plan for
                        <input
                          type="date"
                          min={today()}
                          value={date}
                          onChange={(e) => T(e.target.value)}
                        />
                      </label>
                      <button
                        className="full"
                        disabled={date < today() || !date}
                        onClick={() => {
                          if (
                            update({
                              plans: [...d.plans, snapshot(date)].sort((a, b) =>
                                a.date.localeCompare(b.date),
                              ),
                            })
                          )
                            go("Planner");
                        }}
                      >
                        Schedule look
                      </button>
                    </>
                  )}
                </>
              ) : (
                nextPlan && (
                  <section className="upNext">
                    <small>Next outfit · {nextPlan.date}</small>
                    <h2>{nextPlan.event}</h2>
                    <div className="mini">
                      {nextPlan.pieces.map((i) => (
                        <Art key={i.id} i={i} />
                      ))}
                    </div>
                  </section>
                )
              )}
              {!!look.length && (
                <section className="finishLook">
                  <small>Finishing touches</small>
                  {grooming
                    .filter((_, i) => page === "Style" || i >= 2)
                    .map(([title, body, Icon]) => (
                      <div className="tip" key={title}>
                        <Icon size={20} />
                        <div>
                          <strong>{title}</strong>
                          <p>{body}</p>
                        </div>
                      </div>
                    ))}
                </section>
              )}
            </>
          )}
          {page === "Swap item" && (
            <>
              <button
                className="full dark"
                onClick={() => {
                  L(
                    locked.includes(draft.id)
                      ? locked.filter((id) => id !== draft.id)
                      : [...locked, draft.id],
                  );
                  I(0);
                  back();
                }}
              >
                {locked.includes(draft.id) ? "Unlock" : "Lock"} {draft.name}
              </button>
              <p>
                Select a replacement within your budget. It will stay locked.
              </p>
              {d.items
                .filter(
                  (i) =>
                    i.id !== draft.id &&
                    i.type === draft.type &&
                    i.available &&
                    (!d.only || i.owned) &&
                    cost([...look.filter((j) => j.type !== i.type), i]) <=
                      d.budget,
                )
                .map((i) => (
                  <button
                    className="link"
                    key={i.id}
                    onClick={() => {
                      L([
                        ...look
                          .filter((j) => j.type !== i.type)
                          .map((j) => j.id),
                        i.id,
                      ]);
                      I(0);
                      back();
                    }}
                  >
                    <Art i={i} />
                    {i.name} · {i.owned ? "Owned" : money(i.price)}
                  </button>
                ))}
              <button
                className="full"
                onClick={() => {
                  L([]);
                  back();
                }}
              >
                Clear all locks
              </button>
            </>
          )}
          {page === "Wardrobe" && (
            <>
              <button
                className="dark full"
                onClick={() =>
                  edit(
                    item(
                      "",
                      types.includes(filter) ? filter : "Top",
                      "#70765a",
                      0,
                    ),
                  )
                }
              >
                <Plus /> Add item
              </button>
              <Chips list={["All", ...types]} value={filter} change={F} />
              {cards(
                owned.filter((i) => filter === "All" || i.type === filter),
              )}
              {!owned.length && (
                <p>
                  Add photos of your own clothes to use them in the fitting
                  room.
                </p>
              )}
              {link("Insights")}
              {link("History")}
            </>
          )}
          {page === "Item details" && (
            <>
              <section className="detail">
                <Art i={draft} />
              </section>
              {draft.owned ? (
                <>
                  <label>
                    Item name
                    <input
                      value={draft.name}
                      onChange={(e) => change({ name: e.target.value })}
                    />
                  </label>
                  <Chips
                    list={types}
                    value={draft.type}
                    change={(type) => change({ type })}
                  />
                  <label>
                    Brand
                    <input
                      value={draft.brand || ""}
                      onChange={(e) => change({ brand: e.target.value })}
                    />
                  </label>
                  <label>
                    Size
                    <input
                      value={draft.size || ""}
                      onChange={(e) => change({ size: e.target.value })}
                    />
                  </label>
                  {draft.source && (
                    <p>
                      Check the photo, label and price paid before saving. This
                      will not place an order.
                    </p>
                  )}
                  {owned.some(
                    (i) =>
                      i.id !== draft.id &&
                      i.name.trim().toLowerCase() ===
                        draft.name.trim().toLowerCase(),
                  ) && (
                    <p role="status">
                      Your wardrobe already contains an item with this name.
                    </p>
                  )}
                  <label>
                    Colour
                    <input
                      type="color"
                      value={draft.color}
                      onChange={(e) => change({ color: e.target.value })}
                    />
                  </label>
                  <label>
                    Photo · stored on this device
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          const pic = await createImageBitmap(file);
                          const c = document.createElement("canvas");
                          const k = Math.min(
                            1,
                            720 / Math.max(pic.width, pic.height),
                          );
                          c.width = pic.width * k;
                          c.height = pic.height * k;
                          c.getContext("2d")!.drawImage(
                            pic,
                            0,
                            0,
                            c.width,
                            c.height,
                          );
                          pic.close();
                          D((prev) =>
                            prev.id === draft.id
                              ? {
                                  ...prev,
                                  photo: c.toDataURL("image/webp", 0.8),
                                }
                              : prev,
                          );
                        } catch {
                          note("Try a JPEG or PNG image");
                        }
                      }}
                    />
                  </label>
                  {draft.photo && (
                    <button onClick={() => change({ photo: undefined })}>
                      Remove photo from item
                    </button>
                  )}
                  <label>
                    Purchase price (₹)
                    <input
                      type="number"
                      min="0"
                      value={draft.price}
                      onChange={(e) =>
                        change({ price: Math.max(0, +e.target.value) })
                      }
                    />
                  </label>
                  <small>Availability</small>
                  <Chips
                    list={[
                      "Ready",
                      "Laundry",
                      "Dry cleaning",
                      "Packed",
                      "Unavailable",
                      "Archived",
                    ]}
                    value={
                      draft.care || (draft.available ? "Ready" : "Unavailable")
                    }
                    change={(care) =>
                      change({ care, available: care === "Ready" })
                    }
                  />
                  <p>
                    {draft.wears} wears{" "}
                    {draft.wears > 0 &&
                      " · " +
                        money(Math.round(draft.price / draft.wears)) +
                        " per wear"}
                  </p>
                  <button
                    className="dark full"
                    disabled={!draft.name.trim()}
                    onClick={() => {
                      if (
                        update({
                          items: [
                            draft,
                            ...d.items.filter((i) => i.id !== draft.id),
                          ],
                        })
                      ) {
                        F("All");
                        L([]);
                        back();
                      }
                    }}
                  >
                    Save item
                  </button>
                  {d.items.some((i) => i.id === draft.id) && (
                    <button
                      className="full"
                      onClick={() => {
                        if (
                          confirm(
                            "Delete item? Existing look snapshots retain a copy.",
                          )
                        ) {
                          update({
                            items: d.items.filter((i) => i.id !== draft.id),
                          });
                          L([]);
                          back();
                        }
                      }}
                    >
                      Delete item
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h2>{draft.name}</h2>
                  <p>Budget estimate {money(draft.price)}</p>
                  <a
                    className="saveLook"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={
                      "https://www.google.com/search?tbm=shop&q=" +
                      encodeURIComponent(draft.name)
                    }
                  >
                    Shop similar items ↗
                  </a>
                  <button
                    className="dark full"
                    onClick={() => {
                      if (
                        update({
                          items: d.items.map((i) =>
                            i.id === draft.id ? { ...i, owned: true } : i,
                          ),
                          wish: d.wish.filter((id) => id !== draft.id),
                        })
                      )
                        go("Wardrobe");
                    }}
                  >
                    I own this piece
                  </button>
                </>
              )}
            </>
          )}
          {page === "Shop" && (
            <>
              {budget}
              <FitControls fit={d.fit} change={(fit) => update({ fit })} />
              <StoreLooks
                prefs={d}
                items={d.items}
                budget={d.budget}
                tracked={d.tracked}
                track={(tracked) => update({ tracked })}
                add={edit}
              />
              {!d.only && (
                <details>
                  <summary>Extra styling references</summary>
                  <p>
                    Photo references · Estimated budgets only. Choose a piece to
                    shop for similar items.
                  </p>
                  {cards(
                    shop
                      .filter((i) => i.price <= d.budget)
                      .sort(
                        (a, b) =>
                          Number(d.wish.includes(b.id)) -
                          Number(d.wish.includes(a.id)),
                      ),
                  )}
                  {!shop.some((i) => i.price <= d.budget) && (
                    <p>No items within budget.</p>
                  )}
                </details>
              )}
            </>
          )}
          {page === "Packing list" && <Packing plans={d.plans} />}
          {page === "Planner" && (
            <>
              {link("Packing list")}
              {sets.length > 0 && (
                <button
                  className="full"
                  onClick={() => {
                    const week = Array.from({ length: 7 }, (_, n) => ({
                      ...snapshot(today(n)),
                      pieces: sets[(index + n) % sets.length],
                    })).filter((p) => !d.plans.some((x) => x.date === p.date));
                    if (
                      update({
                        plans: [...d.plans, ...week].sort((a, b) =>
                          a.date.localeCompare(b.date),
                        ),
                      })
                    )
                      note(week.length + " days added");
                  }}
                >
                  Fill open days this week · {d.event}
                </button>
              )}
            </>
          )}
          {["Planner", "History", "Saved looks"].includes(page) && (
            <>
              {page === "Saved looks" && (
                <Chips
                  list={folders}
                  value={folders.includes(collection) ? collection : "All"}
                  change={setCollection}
                />
              )}
              {!entries.length && <p>No looks here yet.</p>}
              {entries.map((s) => (
                <section key={s.id}>
                  <small>{s.date}</small>
                  <h2>{s.event}</h2>
                  <div className="mini">
                    {s.pieces.map((i) => (
                      <Art i={i} key={i.id} />
                    ))}
                  </div>
                  <p>{s.pieces.map((i) => i.name).join(" · ")}</p>
                  {page === "Saved looks" && (
                    <details className="organize">
                      <summary>
                        {s.collection || "Unfiled"} ·{" "}
                        {s.rating ? s.rating + "/5" : "Organize look"}
                      </summary>
                      <label>
                        Collection
                        <input
                          maxLength={40}
                          placeholder="Weekend favourites"
                          defaultValue={s.collection}
                          onBlur={(e) => {
                            const name = e.target.value.trim();
                            if (name !== s.collection && name !== "All") {
                              setCollection("All");
                              update({
                                saved: d.saved.map((v) =>
                                  v.id === s.id
                                    ? { ...v, collection: name }
                                    : v,
                                ),
                              });
                            }
                          }}
                        />
                      </label>
                      <div className="chips">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            aria-label={"Rate " + n + " of 5"}
                            aria-pressed={s.rating === n}
                            className={s.rating === n ? "active" : ""}
                            onClick={() =>
                              update({
                                saved: d.saved.map((v) =>
                                  v.id === s.id ? { ...v, rating: n } : v,
                                ),
                              })
                            }
                          >
                            {n} ★
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(
                              [s.event, ...s.pieces.map((i) => i.name)].join(
                                String.fromCharCode(10),
                              ),
                            );
                            note("Outfit list copied");
                          } catch {
                            note("Clipboard unavailable");
                          }
                        }}
                      >
                        Copy outfit list
                      </button>
                    </details>
                  )}
                  {page !== "History" && (
                    <button
                      onClick={() => {
                        const ids = s.pieces.map((i) => i.id);
                        const pos = suggest(
                          d.items,
                          d.budget,
                          d.only,
                          s.event,
                          d.climate,
                          ids,
                          d.history[0]?.pieces.map((i) => i.id) || [],
                          d.style,
                        ).findIndex(
                          (set) =>
                            set.length === ids.length &&
                            set.every((i) => ids.includes(i.id)),
                        );
                        if (pos < 0)
                          return note("Check availability and budget");
                        update({ event: s.event });
                        L(ids);
                        I(pos);
                        go("Style");
                      }}
                    >
                      Restyle
                    </button>
                  )}
                  <button
                    onClick={() =>
                      update({
                        [page === "History"
                          ? "history"
                          : page === "Planner"
                            ? "plans"
                            : "saved"]: entries.filter((x) => x.id !== s.id),
                      })
                    }
                  >
                    Remove
                  </button>
                </section>
              ))}
            </>
          )}
          {page === "Insights" && (
            <>
              <section>
                <h2>
                  {owned.length} {owned.length === 1 ? "piece" : "pieces"}
                </h2>
                <p>
                  Purchase value {money(owned.reduce((v, i) => v + i.price, 0))}
                </p>
                <p>{owned.filter((i) => !i.wears).length} never worn</p>
                <p>
                  {owned.filter((i) => i.available).length} ready ·{" "}
                  {owned.filter((i) => i.care === "Laundry").length} in laundry
                </p>
                <p>
                  {
                    owned.filter((i, n) =>
                      owned
                        .slice(0, n)
                        .some(
                          (j) =>
                            j.name.trim().toLowerCase() ===
                            i.name.trim().toLowerCase(),
                        ),
                    ).length
                  }{" "}
                  repeated item names
                </p>
              </section>
              {[...owned]
                .sort((a, b) => b.wears - a.wears)
                .map((i) => (
                  <button className="link" key={i.id} onClick={() => edit(i)}>
                    {i.name} · {i.wears} wears
                  </button>
                ))}
            </>
          )}
          {page === "Profile" && (
            <>
              <section>
                <small>Style profile</small>
                <h2>
                  {d.name || "Guest"} · {d.style}
                </h2>
                {owned.length} items · {d.saved.length} saved looks
              </section>
              {[
                "Discover me",
                "Insights",
                "History",
                "Planner",
                "Account & privacy",
              ].map(link)}
            </>
          )}
          {page === "Account & privacy" && (
            <>
              <p>
                Guest data and wardrobe photos stay in browser storage. Exports
                include wardrobe photos. Generating an AI preview sends your
                photo and selected references to OpenAI with your confirmation.
                Fitting previews clear on exit.
              </p>
              <button
                className="full"
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob([JSON.stringify(d)], { type: "application/json" }),
                  );
                  a.download = "styliq.json";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
                }}
              >
                Export my data
              </button>
              <button
                className="full"
                onClick={() => {
                  if (confirm("Erase all local STYLIQ data?")) {
                    localStorage.removeItem(key);
                    location.reload();
                  }
                }}
              >
                Delete local data
              </button>
            </>
          )}
        </article>
      </main>
      {msg && <aside role="status">{msg}</aside>}
      {d.done && (
        <nav>
          {[House, Shirt, Sparkles, ShoppingBag, UserRound].map((Icon, n) => (
            <button
              key={n}
              className={tab === tabs[n] ? "selected" : ""}
              onClick={() => go(tabs[n])}
            >
              <Icon size={22} />
              {tabs[n]}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
