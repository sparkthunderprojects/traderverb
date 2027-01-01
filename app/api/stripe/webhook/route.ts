import { planForPrice, service, verifyStripe } from "@/lib/billing";

type Sub = { id: string; customer: string; status: string; metadata?: { trader_id?: string }; items?: { data?: { price?: { id?: string } }[] } };
type Session = { client_reference_id?: string; customer?: string; subscription?: string; metadata?: { plan?: string } };

const KEEP = new Set(["active", "trialing", "past_due"]); // past_due keeps the plan while Stripe retries the card

export async function POST(req: Request) {
  const raw = await req.text();
  if (!(await verifyStripe(raw, req.headers.get("stripe-signature")))) return new Response("Bad signature", { status: 400 });
  const event = JSON.parse(raw) as { type: string; data: { object: unknown } };
  try {
    if (event.type === "checkout.session.completed") {
      const s = event.data.object as Session;
      const plan = s.metadata?.plan;
      if (s.client_reference_id && s.subscription && (plan === "plus" || plan === "pro")) {
        await service("POST", "trader_subscriptions?on_conflict=trader_id", { trader_id: s.client_reference_id, customer_id: s.customer, subscription_id: s.subscription, status: "active", plan, updated_at: new Date().toISOString() }, "resolution=merge-duplicates");
        await service("PATCH", `traders?id=eq.${encodeURIComponent(s.client_reference_id)}`, { plan });
      }
    } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
      const sub = event.data.object as Sub;
      const rows = (await service("GET", `trader_subscriptions?subscription_id=eq.${encodeURIComponent(sub.id)}&select=trader_id`)) as { trader_id: string }[];
      if (rows.length) {
        const status = event.type === "customer.subscription.deleted" ? "canceled" : sub.status;
        const plan = KEEP.has(status) ? planForPrice(sub.items?.data?.[0]?.price?.id) : "free";
        if (plan) {
          await service("PATCH", `trader_subscriptions?subscription_id=eq.${encodeURIComponent(sub.id)}`, { status, plan, updated_at: new Date().toISOString() });
          await service("PATCH", `traders?id=eq.${rows[0].trader_id}`, { plan });
        }
      }
    }
  } catch {
    return new Response("Could not record that", { status: 500 }); // Stripe retries
  }
  return new Response("ok");
}
