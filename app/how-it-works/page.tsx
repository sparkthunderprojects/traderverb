import type { Metadata } from "next";

export const metadata: Metadata = { title: "How Traderverb works", description: "How to find a tradesperson, request quotes and leave reviews on Traderverb.", alternates: { canonical: "/how-it-works" } };

export default function Page() {
  return (
    <div className="wrap prose-page max-w-3xl py-10">
      <h1 className="text-3xl">How Traderverb works</h1>
      <h2>For customers</h2>
      <p>Search by trade and postcode to see approved businesses that say they cover your area. Each profile lists their trades, areas, contact details, reviews and any checks we have recorded. You can send a quote request from a profile, or post one job that matching traders can see. Up to three can accept it, and only they get your contact details. Searching and posting are free for customers.</p>
      <p>You agree the work, price and payment directly with the trader. Get more than one written quote for larger jobs, confirm insurance and any legally required registration yourself, and avoid paying large sums in advance.</p>
      <h2>For traders</h2>
      <p>Create an account and submit a business profile. Once approved, you appear in searches for your trades and postcodes, receive direct requests and see matching posted jobs. You can edit your profile at any time and reply publicly to reviews.</p>
      <h2>About checks</h2>
      <p>A badge means we recorded that specific check for that business. It is not a guarantee of workmanship, and a check can go out of date, so ask to see current documents before work starts.</p>
      <h2>About reviews</h2>
      <p>Reviews need an account, are limited to one per person per business and are checked before they appear. Traders cannot review themselves and cannot edit or remove what customers write.</p>
    </div>
  );
}
