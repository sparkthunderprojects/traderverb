import type { Metadata } from "next";

export const metadata: Metadata = { title: "About Traderverb", description: "Traderverb helps people find local tradespeople and helps trades businesses be found.", alternates: { canonical: "/about" } };

export default function Page() {
  return (
    <div className="wrap prose-page max-w-3xl py-10">
      <h1 className="text-3xl">About Traderverb</h1>
      <p>Traderverb is a directory and job board for home improvement, repair and maintenance work in the UK. It is built to make two things easier: finding someone local who does the job you need, and letting good trades businesses be found by the people nearby.</p>
      <p>Profiles are written by the businesses themselves and reviewed before they are published. Customer reviews are moderated, and we show badges only for checks that have been completed. Traderverb is not a party to the contract between a customer and a trader.</p>
    </div>
  );
}
