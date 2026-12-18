import { FitControls, standard } from "./Fit";
import { StoreLooks } from "./StoreLooks";
import { useEffect, useState, useRef } from "react";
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
import { AccountAndLegalPages } from "./AccountAndLegal";
import { AuthPages } from "./AuthPages";
import { EMPTY_ONBOARDING_DNA, OnboardingDna, OnboardingFlow } from "./OnboardingFlow";
import { PAGE_TO_ROUTE, PROTECTED_PAGES, ROUTE_TO_PAGE } from "./authCore.mjs";
import { AUTH_CONFIG, AuthUserState, getSupabase, syncStyleProfile } from "./supabaseAuth";
import { formatContextPill, formatGreeting } from "./uiTokens";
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
  dna: EMPTY_ONBOARDING_DNA as OnboardingDna,
  consents: { analytics: false, aiText: false, marketing: false, photoFitting: false },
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
  d.dna ??= { ...EMPTY_ONBOARDING_DNA };
  d.consents ??= { analytics: false, aiText: false, marketing: false, photoFitting: false };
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
  label = "Filter options",
}: {
  list: string[];
  value: string;
  change: (s: string) => void;
  label?: string;
}) {
  return (
    <div className="chipsWrap">
      <div className="chips" role="group" aria-label={label}>
        {list.map((s) => {
          const active = value === s;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={active}
              className={active ? "active" : ""}
              onClick={() => change(s)}
            >
              {active ? "✓ " : ""}
              {s}
            </button>
          );
        })}
      </div>
    </div>
  );
}
function resolveInitialPage(done: boolean): string {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const mapped = ROUTE_TO_PAGE[path];
  if (mapped && path !== "/") return mapped;
  return done ? "Home" : "Discover me";
}

function App() {
  const [d, set] = useState(load);
  const [authState, setAuthState] = useState<AuthUserState>(null);
  const [page, P] = useState(() => resolveInitialPage(load().done)),
    [stack, S] = useState<string[]>([]);
  const [locked, L] = useState<string[]>([]),
    [index, I] = useState(0),
    [filter, F] = useState("All"),
    [draft, D] = useState<Piece>(() => item("", "Top", "#73816b", 0)),
    [date, T] = useState(today()),
    [msg, M] = useState("");
  const timer = useRef(0);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    sb.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setAuthState({
          user: data.session.user,
          session: data.session,
          emailVerified: Boolean(data.session.user.email_confirmed_at),
        });
      }
    });
    const { data: sub } = sb.auth.onAuthStateChange((_evt, session) => {
      if (session?.user) {
        setAuthState({
          user: session.user,
          session,
          emailVerified: Boolean(session.user.email_confirmed_at),
        });
      } else {
        setAuthState(null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onPop = () => {
      const p = resolveInitialPage(d.done);
      P(p);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [d.done]);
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
    let target = p;
    if (AUTH_CONFIG.supabaseConfigured && PROTECTED_PAGES.has(p) && p !== "Onboarding") {
      if (!authState) {
        note("Sign in to access account and security settings.");
        target = "Login";
      } else if (AUTH_CONFIG.requireVerification && !authState.emailVerified) {
        note("Verify your email address first.");
        target = "Verify email";
      }
    }
    const route = PAGE_TO_ROUTE[target];
    if (route && window.location.pathname !== route) {
      window.history.pushState({}, "", route);
    } else if (!route && window.location.pathname !== "/") {
      window.history.pushState({}, "", "/");
    }
    S(tabs.includes(target) ? [] : [...stack, page]);
    P(target);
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
      label="What are you dressing for?"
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
      <img
        alt="Portrait preview inside STYLIQ virtual fitting room"
        className="scanThumb"
        src="/catalog/0.jpg"
      />
      <div className="scanCopy">
        <h2>Virtual Fitting Room</h2>
        <p>Try outfits or hair with a selfie.</p>
      </div>
      <button type="button" className="scanHero" onClick={fitting}>
        <ScanFace size={16} aria-hidden="true" />
        Try on
      </button>
    </div>
  );
  const board = look.length ? (
    <section className="hero" aria-label={`${d.event} ${d.style} recommendation`}>
      <div className="row heroHeader">
        <small className="occasionBadge">
          <span>{d.event}</span>
          <span className="eyebrowDivider" aria-hidden="true">
            /
          </span>
          <span>{d.style}</span>
        </small>
        <button
          type="button"
          className="icon saveHeartBtn"
          aria-pressed={Boolean(saved)}
          aria-label={`Save ${d.event} ${d.style} outfit`}
          title={saved ? "Saved to favorites" : "Save outfit"}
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
          <Heart size={19} aria-hidden="true" fill={saved ? "#111111" : "none"} />
        </button>
      </div>
      <div className="board">
        {look.map((i) => (
          <button
            type="button"
            key={i.id}
            aria-label={"Swap or lock " + i.name}
            className={locked.includes(i.id) ? "locked" : ""}
            onClick={() => {
              D(i);
              go("Swap item");
            }}
          >
            <Art i={i} />
            <span>
              {locked.includes(i.id) && <Lock size={13} aria-hidden="true" />} {i.name}
            </span>
          </button>
        ))}
      </div>
      <p className="lookCostSummary">
        <em>{look.filter((i) => i.owned).length} owned</em>
        <span aria-hidden="true">·</span>
        <span>{cost(look) ? money(cost(look)) + " est." : "No spend needed"}</span>
      </p>
      <div className="heroActionBar">
        <button type="button" className="trySelected" onClick={fitting}>
          <ScanFace size={17} aria-hidden="true" />
          Try on this outfit
        </button>
        <div className="heroQuietActions">
          <button
            type="button"
            className="quietAction"
            disabled={sets.length < 2}
            onClick={() => I(index + 1)}
          >
            <RefreshCw size={14} aria-hidden="true" /> Another
          </button>
          <button type="button" className="quietAction" onClick={wear}>
            {look.some((i) => !i.owned) ? "Find missing" : "Wear this"}
          </button>
        </div>
      </div>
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
      <a className="skipLink" href="#main-content">
        Skip to main content
      </a>
      <main id="main-content" tabIndex={-1}>
        <header>
          {stack.length > 0 && (
            <button type="button" className="icon" aria-label="Back" title="Back" onClick={back}>
              <ArrowLeft aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            className="brandLink"
            aria-label="STYLIQ home"
            onClick={() => go("Home")}
          >
            STYLIQ
          </button>
          {d.done && (
            <>
              <button
                type="button"
                className="icon"
                aria-label="Saved looks"
                title="Saved looks"
                onClick={() => go("Saved looks")}
              >
                <Heart aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon"
                aria-label="Outfit planner"
                title="Outfit planner"
                onClick={() => go("Planner")}
              >
                <CalendarDays aria-hidden="true" />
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
              <div className="homeIntro">
                <h1>{formatGreeting(d.name)}</h1>
                <span className="contextBadge">{formatContextPill(d.climate)}</span>
              </div>
              {feature}
              <p className="sectionPrompt">What are you dressing for?</p>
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
                  <div className="finishGrid">
                    {grooming
                      .filter((_, i) => page === "Style" || i >= 2)
                      .map(([title, body, Icon]) => (
                        <div className="tipCard" key={title}>
                          <div className="tipCardHead">
                            <Icon size={17} aria-hidden="true" />
                            <strong>{title}</strong>
                          </div>
                          <p>{body}</p>
                        </div>
                      ))}
                  </div>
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
                <small>
                  {authState
                    ? authState.emailVerified
                      ? "Verified account"
                      : "Pending email verification"
                    : "Guest profile"}
                </small>
                <h2>
                  {d.name || authState?.user.user_metadata?.display_name || "Guest"} · {d.style}
                </h2>
                {owned.length} items · {d.saved.length} saved looks
              </section>
              {!authState && (
                <div className="row">
                  <button className="dark" onClick={() => go("Login")}>
                    Sign in
                  </button>
                  <button onClick={() => go("Register")}>Create account</button>
                </div>
              )}
              {[
                "Onboarding",
                "Discover me",
                "Insights",
                "History",
                "Planner",
                ...(authState
                  ? ["Account settings", "Privacy settings", "Security settings", "Export data"]
                  : []),
                "Account & privacy",
                "Privacy policy",
                "Terms",
                "Cookie policy",
                "AI policy",
                "Contact",
              ].map(link)}
            </>
          )}
          {(page === "Login" ||
            page === "Register" ||
            page === "Verify email" ||
            page === "Forgot password" ||
            page === "Reset password" ||
            page === "Auth callback") && (
            <AuthPages
              page={page}
              go={go}
              note={note}
              onSignedIn={({ isNewSignup, displayName, marketing }) => {
                if (displayName) update({ name: displayName });
                if (typeof marketing === "boolean") {
                  update({ consents: { ...d.consents, marketing } });
                }
                note("Signed in.");
                go(isNewSignup ? "Onboarding" : "Home");
              }}
            />
          )}
          {page === "Onboarding" && (
            <OnboardingFlow
              dna={d.dna}
              fit={d.fit}
              style={d.style}
              climate={d.climate}
              budget={d.budget}
              onChangeDna={(patch) => update({ dna: { ...d.dna, ...patch } })}
              onUpdatePrefs={(patch) => update(patch)}
              onFinish={async () => {
                update({ done: true });
                if (authState?.user) {
                  await syncStyleProfile(authState.user.id, {
                    displayName: d.name,
                    climateZone: d.climate.toLowerCase(),
                    budgetInr: d.budget,
                    preferredStyles: [d.style.toLowerCase()],
                    preferredColors: d.dna.preferredColors,
                    heightCm: d.dna.heightCm ? Number(d.dna.heightCm) : null,
                    proportionNote: d.dna.proportionsNote || null,
                  });
                }
                note("Style DNA saved.");
                go("Home");
              }}
            />
          )}
          {(page === "Account settings" ||
            page === "Privacy settings" ||
            page === "Security settings" ||
            page === "Export data" ||
            page === "Delete account" ||
            page === "Privacy policy" ||
            page === "Terms" ||
            page === "Cookie policy" ||
            page === "AI policy" ||
            page === "Contact") && (
            <AccountAndLegalPages
              page={page}
              authState={authState}
              guestData={d}
              consents={d.consents}
              onToggleConsent={(k, next) => update({ consents: { ...d.consents, [k]: next } })}
              onUpdateDisplayName={(name) => update({ name })}
              onExportJson={() => {
                const a = document.createElement("a");
                a.href = URL.createObjectURL(
                  new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
                );
                a.download = "styliq.json";
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 2000);
              }}
              onClearLocalData={() => {
                localStorage.removeItem(key);
                location.reload();
              }}
              onSignOut={async () => {
                const sb = getSupabase();
                if (sb) await sb.auth.signOut();
                setAuthState(null);
                note("Signed out.");
                go("Home");
              }}
              go={go}
              note={note}
            />
          )}
          {page === "Account & privacy" && (
            <>
              <p>
                Guest data and wardrobe photos stay in browser storage. Exports
                include wardrobe photos. Generating an AI preview sends your
                photo and selected references to OpenAI with your confirmation.
                Fitting previews clear on exit.
              </p>
              {link("Privacy settings")}
              {link("Export data")}
              {link("Delete account")}
              {link("Privacy policy")}
              {link("Terms")}
            </>
          )}
        </article>
      </main>
      {msg && <aside role="status">{msg}</aside>}
      {d.done &&
        !["Login", "Register", "Verify email", "Forgot password", "Reset password", "Auth callback"].includes(
          page,
        ) && (
        <nav aria-label="Primary">
          {[House, Shirt, Sparkles, ShoppingBag, UserRound].map((Icon, n) => (
            <button
              key={n}
              type="button"
              aria-current={tab === tabs[n] ? "page" : undefined}
              className={tab === tabs[n] ? "selected" : ""}
              onClick={() => go(tabs[n])}
            >
              <Icon size={20} aria-hidden="true" />
              {tabs[n]}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
