import { useState } from "react";
import { cost, type Piece } from "./engine";
import Art from "./Art";
export function Compare({ looks }: { looks: Piece[][] }) {
  const [n, N] = useState(1);
  const pair = [looks[0], looks[n % looks.length]];
  return (
    <>
      <p>
        Compare combinations and spending. Photos show individual pieces
        only.
      </p>
      <div className="grid">
        {pair.map((set, j) => (
          <section key={j}>
            <small>Look {j ? "B" : "A"}</small>
            {set.map((i) => (
              <div key={i.id}>
                <Art i={i} />
                {i.name}
              </div>
            ))}
            <h2>₹{cost(set)}</h2>
            {set.filter((i) => i.owned).length} owned
          </section>
        ))}
      </div>
      <button
        className="full"
        disabled={looks.length < 3}
        onClick={() => N(n >= looks.length - 1 ? 1 : n + 1)}
      >
        Change look B
      </button>
    </>
  );
}
export function Packing({
  plans,
}: {
  plans: { date: string; pieces: Piece[] }[];
}) {
  const [from, F] = useState(new Date().toLocaleDateString("sv-SE"));
  const [to, T] = useState(from);
  const [done, D] = useState<string[]>([]);
  const items = new Map(
    plans
      .filter((p) => p.date >= from && p.date <= to)
      .flatMap((p) => p.pieces.map((i) => [i.id, i] as const)),
  );
  return (
    <>
      <label>
        Depart
        <input type="date" value={from} onChange={(e) => F(e.target.value)} />
      </label>
      <label>
        Return
        <input
          type="date"
          min={from}
          value={to}
          onChange={(e) => T(e.target.value)}
        />
      </label>
      <p>From scheduled looks · Checks reset when you leave this screen.</p>
      {items.size === 0 ? (
        <p>Schedule looks for your travel dates first.</p>
      ) : (
        <section>
          {Array.from(items.values()).map((i) => (
            <label key={i.id}>
              <input
                type="checkbox"
                checked={done.includes(i.id)}
                onChange={(e) =>
                  D(
                    e.target.checked
                      ? [...done, i.id]
                      : done.filter((id) => id !== i.id),
                  )
                }
              />
              {i.name} {i.owned ? "" : "· Check purchase"}
            </label>
          ))}
        </section>
      )}
    </>
  );
}

