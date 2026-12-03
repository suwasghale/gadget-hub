// Pure comparison-list rules, kept free of React so they can be unit tested
// (see frontend/tests/compare.test.mjs, run with `npm test`).

export const MAX_COMPARE_ITEMS = 3;

export type AddResult = "added" | "exists" | "full";

/** Clean a value read from localStorage: strings only, no blanks, no duplicates, max three. */
export function normaliseIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const valid = raw.filter((slug): slug is string => typeof slug === "string" && slug.trim().length > 0);
  return [...new Set(valid)].slice(0, MAX_COMPARE_ITEMS);
}

/** Add a slug if there is room. Never mutates the input list. */
export function addId(ids: string[], slug: string): { ids: string[]; result: AddResult } {
  if (ids.includes(slug)) return { ids, result: "exists" };
  if (ids.length >= MAX_COMPARE_ITEMS) return { ids, result: "full" };
  return { ids: [...ids, slug], result: "added" };
}

export function removeId(ids: string[], slug: string): string[] {
  return ids.filter((item) => item !== slug);
}

/** Union of specification keys across products, sorted, so every product gets the same rows. */
export function specRows(products: { specifications: { key: string }[] }[]): string[] {
  return [...new Set(products.flatMap((p) => p.specifications.map((s) => s.key)))].sort((a, b) => a.localeCompare(b));
}

/** Value for one cell; a missing key is shown honestly instead of as a blank. */
export function specValue(product: { specifications: { key: string; value: string }[] }, key: string): string {
  return product.specifications.find((s) => s.key === key)?.value || "Not provided";
}
