export interface PaletteItem {
  href: string;
  label: string;
}

/** Items whose label starts with, or has a word starting with, the query. Empty query keeps everything. Starts-with ranks first. */
export function matchPaletteItems<T extends PaletteItem>(items: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const score = (label: string) => {
    const l = label.toLowerCase();
    if (l.startsWith(q)) return 0;
    if (l.split(/\s+/).some((w) => w.startsWith(q))) return 1;
    return l.includes(q) ? 2 : -1;
  };
  return items
    .map((item, i) => ({ item, i, s: score(item.label) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .map((x) => x.item);
}
