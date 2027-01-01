import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of use", description: "The terms for using Traderverb as a customer or a trader.", alternates: { canonical: "/terms" } };

export default function Page() {
  return (
    <div className="wrap prose-page max-w-3xl py-10">
      <h1 className="text-3xl">Terms of use</h1>
      <p><strong>Draft: have these terms reviewed and add your business details before launch.</strong></p>
      <h2>Our role</h2><p>Traderverb introduces customers and independent businesses. We do not carry out, supervise or guarantee any work, and we are not a party to agreements between users.</p>
      <h2>Traders</h2><p>Information in your profile must be accurate. You must hold the insurance, qualifications and registrations your work requires, and use customer details only to respond to their request.</p>
      <h2>Reviews</h2><p>Reviews must describe your own genuine experience. Paid, incentivised, fake or abusive reviews are not allowed, and traders must not offer rewards for them.</p>
      <h2>Accounts</h2><p>We may refuse, suspend or remove accounts and content that break these terms or the law.</p>
    </div>
  );
}
