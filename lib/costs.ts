const G = {
  best: ["Best Builders", "https://www.bestbuilders.co.uk/costs/boiler-replacement-cost-uk"],
  mend: ["Mendorend", "https://mendorend.co.uk/repair-costs-uk/"],
  wtd: ["What's The Damage", "https://whatsthedamage.co.uk/blog/posts/2026-04-01-home-renovation-costs-uk"],
  sums: ["Homesums", "https://www.homesums.co.uk/renovation-costs"],
  ally: ["MyBuildAlly", "https://www.mybuildally.co.uk/blog/tradesperson-day-rates-uk-2026"],
  smith: ["Quotesmith", "https://quotesmith.co.uk/blog/uk-tradesperson-rates-2026.html"],
  charge: ["WhatToCharge", "https://whattocharge.co.uk/trades/"],
} satisfies Record<string, [string, string]>;

/** Typical UK ranges as published by the named guide in 2026. Not quotes. */
export const COSTS = [
  { job: "Combi boiler replacement", range: "£2,000 to £3,500", trade: "gas-engineer", source: G.best },
  { job: "Boiler repair", range: "£150 to £500", trade: "gas-engineer", source: G.mend },
  { job: "Full rewire, 3-bed house", range: "£4,500 to £9,500", trade: "electrician", source: G.sums },
  { job: "New roof, 3-bed house", range: "£6,500 to £14,500", trade: "roofer", source: G.sums },
  { job: "Roof repair", range: "£150 to £600", trade: "roofer", source: G.mend },
  { job: "Full bathroom renovation", range: "£6,000 to £14,000", trade: "bathroom-fitter", source: G.smith },
  { job: "Skim plaster one room", range: "£350 to £600", trade: "plasterer", source: G.ally },
  { job: "Paint one room, walls and ceiling", range: "£300 to £500", trade: "painter-decorator", source: G.ally },
  { job: "Paint inside a 3-bed house", range: "£2,500 to £4,500", trade: "painter-decorator", source: G.smith },
  { job: "Paint outside a 3-bed semi", range: "£1,500 to £3,500", trade: "painter-decorator", source: G.ally },
];
export const DAY_RATES = [
  { trade: "Electrician or plumber (outside London)", range: "£220 to £320", source: G.ally },
  { trade: "Plasterer", range: "£170 to £260", source: G.charge },
  { trade: "Painter and decorator", range: "£160 to £260", source: G.charge },
];
