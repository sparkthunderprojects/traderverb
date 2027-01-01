import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact us", description: "How to contact Traderverb about an account, a listing or a review.", alternates: { canonical: "/contact" } };

export default function Page() {
  return (
    <div className="wrap prose-page max-w-3xl py-10">
      <h1 className="text-3xl">Contact us</h1>
      <p>Email <a href="mailto:hello@traderverb.com">hello@traderverb.com</a> about your account, a business listing, a review you believe is unfair or inaccurate, or your personal data.</p>
      <p>Include the business name and the page address so we can find it quickly.</p>
      <p>For a gas smell, call the National Gas Emergency Service on 0800 111 999. For danger to life, call 999.</p>
    </div>
  );
}
