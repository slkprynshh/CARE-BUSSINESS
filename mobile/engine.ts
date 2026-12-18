export const types = ["Top", "Bottom", "Shoes", "Layer", "Accessory"];
export type Piece = {
  id: string;
  name: string;
  type: string;
  color: string;
  price: number;
  owned: boolean;
  wears: number;
  available: boolean;
  photo?: string;
  brand?: string;
  size?: string;
  care?: string;
  source?: string;
  offer?: {
    store: string;
    url: string;
    size: string;
    checked: string;
    offline: boolean;
  };
};
export const item = (
  name: string,
  type: string,
  color: string,
  price: number,
  owned = true,
  id = crypto.randomUUID() as string,
): Piece => ({
  name,
  type,
  color,
  price,
  owned,
  id,
  available: true,
  wears: 0,
});
const reference = (
  n: number,
  name: string,
  type: string,
  price: number,
  color: string,
): Piece => ({
  ...item(name, type, color, price, false, "ref-" + n),
  photo: "/catalog/" + n + ".jpg",
});
export const seed = [
  reference(0, "White crew tee", "Top", 499, "#ffffff"),
  reference(1, "Dark wash jeans", "Bottom", 899, "#273344"),
  reference(2, "Caramel sneakers", "Shoes", 999, "#935728"),
  reference(3, "Black biker jacket", "Layer", 2499, "#161616"),
  reference(4, "Blue button-down", "Top", 599, "#405472"),
  reference(6, "Crimson runners", "Shoes", 1399, "#ae153b"),
  reference(7, "White strap watch", "Accessory", 899, "#eeeedd"),
  reference(8, "Round sunglasses", "Accessory", 699, "#403a35"),
  reference(10, "Ivory running shoes", "Shoes", 1099, "#efe4d2"),
  reference(11, "Cloud sweatshirt", "Top", 799, "#fffefe"),
  reference(5, "Light blue denim", "Bottom", 999, "#667f95"),
];
export const cost = (pieces: Piece[]) =>
  pieces.reduce((s, i) => s + (i.owned ? 0 : i.price), 0);
export function suggest(
  items: Piece[],
  budget: number,
  only: boolean,
  occasion: string,
  climate: string,
  locks: string[],
  recent: string[],
  style: string,
) {
  const fixed = items.filter((i) => locks.includes(i.id));
  let sets: Piece[][] = [[]];
  for (const t of types) {
    const selected = fixed.find((i) => i.type === t);
    const options = items.filter(
      (i) =>
        i.type === t &&
        i.available &&
        (!only || i.owned) &&
        (!selected || selected.id === i.id),
    );
    const optional = t === "Accessory" || t === "Layer";
    sets = sets
      .flatMap((s) => [
        ...(optional && !selected ? [s] : []),
        ...options
          .filter((i) => cost(s) + (i.owned ? 0 : i.price) <= budget)
          .map((i) => [...s, i]),
      ])
      .sort((a, b) => score(b) - score(a))
      .slice(0, 75);
  }
  function score(s: Piece[]) {
    return s.reduce(
      (v, i) =>
        v +
        (i.owned ? 5 : 0) -
        (recent.includes(i.id) ? 2 : 0) -
        i.wears * 0.05 +
        (i.type === "Layer"
          ? climate === "Hot"
            ? -12
            : climate === "Cold"
              ? 12
              : 1
          : 0) +
        (/Office|Wedding/.test(occasion) && /button-down|blazer/.test(i.name)
          ? 9
          : 0) +
        (/Campus|Weekend/.test(occasion) && /chinos|sneakers/.test(i.name)
          ? 7
          : 0) +
        (style === "Classic" && /button-down|chinos/.test(i.name) ? 4 : 0),
      0,
    );
  }
  return sets;
}
