export type Trader = {
  id: string; owner_id: string; slug: string; business_name: string; trade_slugs: string[];
  description: string; phone: string; email?: string; alerts: boolean; website: string | null; town: string; coverage: string[];
  status: "pending" | "approved" | "rejected" | "suspended";
  checked_id: boolean; checked_insurance: boolean; checked_address: boolean;
  created_at: string; review_count: number; rating: number | null;
  plan: string; featured_until: string | null; featured: boolean;
};
export type Lead = {
  id: string; trader_id: string | null; customer_id: string | null; trade_slug: string; title: string;
  details: string; outcode: string; status: "open" | "closed"; created_at: string; service_id: string | null; preferred_date: string | null;
};
export type Review = {
  id: string; trader_id: string; author_id: string; author_name: string; rating: number; body: string;
  trader_reply: string | null; verified: boolean; status: "pending" | "published" | "rejected"; created_at: string;
};
export type Plan = { id: string; name: string; sort: number; price_pence: number | null; monthly_jobs: number | null; blurb: string };
export type Service = { id: string; trader_id: string; title: string; description: string; price_pence: number };
export type Response = { lead_id: string; trader_id: string; status: "accepted" | "declined"; stage: string; visit_at: string | null };
export type Message = { id: string; sender: "customer" | "trader"; body: string; created_at: string };
export type Doc = { id: string; trader_id: string; kind: string; label: string; path: string; expires_on: string | null; status: "pending" | "approved" | "rejected"; scheme: string | null; reference: string | null; seen_on: string | null };
export type Item = { d: string; q: number; p: number };
export type Quote = { id: string; lead_id: string | null; kind: "quote" | "invoice"; number: number; customer_name: string; items: Item[]; vat_rate: number; notes: string; due_date: string | null; status: string; token: string; created_at: string };
