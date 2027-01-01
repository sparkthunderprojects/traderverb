export const NEEDED: Record<string, string> = { urgent: "As soon as possible", week: "Within 7 days", fortnight: "Within 14 days", month: "Within a month", flexible: "Flexible" };

export type AgentJob = {
  id: string; title: string; trade_slug: string; outcode: string; town: string; needed: string; description: string; status: string; created_at: string;
  applicants: number; applied: boolean; my_message: string | null; my_price_pence: number | null; chosen_me: boolean; address: string;
};
