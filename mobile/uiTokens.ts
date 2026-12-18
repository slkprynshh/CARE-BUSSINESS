export const UI_TOKENS = {
  viewport: {
    maxWidthPx: 430,
    minTouchPx: 44,
  },
  surfaces: {
    canvas: "#FAF9FC",
    card: "#FFFFFF",
    outfitCream: "#FFFDF5",
    borderSubtle: "#ECEAF2",
    borderSecondary: "#E2E4E9",
    borderControl: "#8E95A2",
    inkPrimary: "#111111",
    inkSecondary: "#4B5563",
  },
  pastels: {
    lavender: "#DDD3FC",
    lavenderAccent: "#C8B6FF",
    lavenderSoft: "#F5F2FF",
    butter: "#EFE5B8",
    butterSoft: "#FFFDF5",
    mint: "#CBEEDB",
    mintSoft: "#E6F6EC",
    mintText: "#065F46",
    blush: "#F2D5E0",
    blushSoft: "#FDF2F6",
  },
  radii: {
    card: 24,
    cardLg: 28,
    item: 16,
    pill: 9999,
  },
  elevation: {
    ambient: "0 4px 14px rgba(17, 17, 17, 0.04)",
  },
} as const;

export function formatContextPill(climate: string, date = new Date()): string {
  const shortDate = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
  return `${shortDate} · ${climate}`;
}

export function formatGreeting(rawName: string): string {
  const clean = rawName.trim();
  return clean ? `Hello, ${clean}` : "Hello";
}
