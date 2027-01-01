"use server";
import { redirect } from "next/navigation";
import { billingOn, PLAN_PRICE, stripe } from "./billing";
import { myListing } from "./me";
import { TRADERS_URL } from "./site";
import { field } from "./util";

const back = (q: string) => redirect(`/dashboard/billing?${q}`);

/** Sends the trader to Stripe to pay for a plan. Someone who already pays is sent to manage it instead. */
export async function startCheckout(f: FormData) {
  const plan = field(f, "plan");
  if (!billingOn() || !PLAN_PRICE[plan]) back("err=closed");
  const { sb, user, t } = await myListing("/dashboard/billing");
  const { data: sub } = await sb.rpc("my_subscription");
  if (sub?.[0]?.has_customer && ["active", "trialing", "past_due"].includes(sub[0].status)) return openPortal();
  let url: string | undefined;
  try {
    const s = await stripe("checkout/sessions", {
      mode: "subscription", "line_items[0][price]": process.env[PLAN_PRICE[plan]]!, "line_items[0][quantity]": "1",
      client_reference_id: t.id, customer_email: user.email ?? "", "metadata[plan]": plan, "subscription_data[metadata][trader_id]": t.id,
      allow_promotion_codes: "true", success_url: `${TRADERS_URL}/dashboard/billing?paid=1`, cancel_url: `${TRADERS_URL}/dashboard/billing`,
    });
    url = s.url;
  } catch { back("err=stripe"); }
  if (!url) back("err=stripe");
  redirect(url!);
}

/** Stripe's own page to change card, switch plan, see invoices or cancel. */
export async function openPortal() {
  if (!billingOn()) back("err=closed");
  const { sb } = await myListing("/dashboard/billing");
  const { data: sub } = await sb.rpc("my_subscription");
  const customer = await customerId(sb, sub?.[0]?.has_customer);
  if (!customer) back("err=nosub");
  let url: string | undefined;
  try { url = (await stripe("billing_portal/sessions", { customer: customer!, return_url: `${TRADERS_URL}/dashboard/billing` })).url; } catch { back("err=stripe"); }
  if (!url) back("err=stripe");
  redirect(url!);
}

// The customer id is never readable by the trader, so the portal call asks the database for it through a function that checks ownership.
async function customerId(sb: Awaited<ReturnType<typeof myListing>>["sb"], has: boolean | undefined) {
  if (!has) return null;
  const { data } = await sb.rpc("my_stripe_customer");
  return (data as string | null) ?? null;
}
