/** "sw18 4ab" -> "SW18". Also accepts a bare outward code. Returns "" if unrecognised. */
export function outcode(input: string): string {
  const s = input.toUpperCase().replace(/\s+/g, "");
  const full = s.match(/^([A-Z]{1,2}[0-9][A-Z0-9]?)[0-9][A-Z]{2}$/);
  if (full) return full[1];
  return /^[A-Z]{1,2}[0-9][A-Z0-9]?$/.test(s) ? s : "";
}
/** Coverage entries may be a district ("SW18") or a whole area ("SW"). */
export function parseCoverage(input: string): string[] {
  const parts = input.split(/[,;\n]+/).map((p) => p.trim().toUpperCase()).filter(Boolean);
  return [...new Set(parts.map((p) => (/^[A-Z]{1,2}$/.test(p) ? p : outcode(p))).filter(Boolean))].slice(0, 60);
}
export const areaOf = (oc: string) => oc.match(/^[A-Z]+/)?.[0] ?? "";
export function slugify(s: string) {
  return s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}
export const field = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
/** Only allow same-site paths as redirect targets. */
export const safeNext = (n: string | undefined | null, fallback = "/account") =>
  n && /^\/(?![\/\\])[\w\-\/?=&%.]*$/.test(n) ? n : fallback;
export const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
