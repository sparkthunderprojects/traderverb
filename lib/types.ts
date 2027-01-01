export type Trader = {
  id: string; owner_id: string; slug: string; business_name: string; trade_slugs: string[];
  description: string; phone: string; email?: string; alerts: boolean; website: string | null; town: string; coverage: string[];
  status: "pending" | "approved" | "rejected" | "suspended";
  checked_id: boolean; checked_insurance: boolean; checked_address: boolean;
  created_at: string; review_count: number; rating: number | null;
};
export type Lead = {
  id: string; trader_id: string | null; customer_id: string | null; trade_slug: string; title: string;
  details: string; outcode: string; name: string; email: string; phone: string; status: "open" | "closed"; created_at: string;
};
export type Review = {
  id: string; trader_id: string; author_id: string; author_name: string; rating: number; body: string;
  trader_reply: string | null; status: "pending" | "published" | "rejected"; created_at: string;
};
