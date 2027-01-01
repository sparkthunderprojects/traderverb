import type { Trader } from "./types";

export type Tip = { text: string; href: string };

/** What a trader should do next, most urgent first. */
export function tips(t: Trader, n: { unanswered: number; unreplied: number; expiring: number; photos: number; cover: boolean; services: number; documents: number }) {
  const out: Tip[] = [];
  const add = (when: boolean, text: string, href: string) => when && out.push({ text, href });
  add(n.unanswered > 0, `${n.unanswered} job request(s) waiting for your answer`, "#new");
  add(n.expiring > 0, `${n.expiring} document(s) expired or expiring within 30 days`, "/dashboard/documents");
  add(n.unreplied > 0, `${n.unreplied} review(s) without a reply`, "#reviews");
  add(n.photos === 0, "Add photos of your work", "/dashboard/profile");
  add(n.photos > 0 && !n.cover, "Choose a cover image", "/dashboard/profile");
  add(t.description.length < 100, "Write a fuller description of your business (100 characters or more)", "/dashboard/profile");
  add(n.documents === 0, "Upload insurance or a qualification to get checked", "/dashboard/documents");
  add(n.services === 0, "Add a fixed-price service customers can book", "/dashboard/tools");
  return out;
}
