import { MORE_TRADES, SERVICES } from "./trade-extra";

export type TradeInfo = {
  slug: string; name: string; plural: string; icon: string; blurb: string;
  intro: string; jobs: string[]; checks: string; prepare: string;
};
const t = (slug: string, name: string, plural: string, icon: string, blurb: string, intro: string, jobs: string, checks: string, prepare: string): TradeInfo =>
  ({ slug, name, plural, icon, blurb, intro, jobs: jobs.split("|"), checks, prepare });

const CORE: TradeInfo[] = [
  t("plumber", "Plumber", "plumbers", "🚰", "Leaks, taps, toilets and pipework",
    "A good plumber deals with everything that carries water around your home, from a dripping tap to a full bathroom re-pipe. Small leaks are worth acting on early, because water that escapes under a floor or behind a wall can damage timber, plaster and electrics long before you see a stain. Tell the plumber where the problem is, when it started and whether you have been able to turn the water off.",
    "Fixing leaks and burst pipes|Replacing taps, toilets and cisterns|Installing showers and baths|Unblocking sinks and drains|Moving or adding pipework",
    "Ask whether they carry public liability insurance and whether they have done your type of job before. If the work touches a gas boiler or gas pipe, the person doing it must by law be on the Gas Safe Register.",
    "Find your stop tap before you need it. Take clear photos of the fitting or leak, note the make of any appliance and say whether the property is a flat, since shared pipework can affect how the job is planned."),
  t("electrician", "Electrician", "electricians", "💡", "Wiring, sockets, lighting and fuse boards",
    "Electricians install, test and repair the wiring that keeps your home running safely. Warning signs such as scorched sockets, a burning smell, flickering lights or a breaker that keeps tripping should be checked promptly rather than lived with. Whether you need a single extra socket or a complete rewire, a clear description of the property's age and the problem helps an electrician give a realistic quote.",
    "Adding sockets and light fittings|Replacing a consumer unit|Fault finding and repairs|Electrical safety reports|Outdoor power and EV charger supply",
    "Some domestic electrical work in England and Wales is notifiable under Part P of the Building Regulations. Ask whether they are registered with a competent person scheme and what certificate you will receive when the work is finished.",
    "List every room involved, note where your consumer unit is and say whether you have a recent electrical report. Mention any planned decorating, because cabling is easiest to run before walls are finished."),
  t("gas-engineer", "Gas engineer", "gas engineers", "🔥", "Boilers, heating and gas appliances",
    "Gas engineers service boilers, fit cookers and keep central heating working. Gas work is never a do it yourself job: in the UK anyone working on gas appliances as a business must be registered with Gas Safe. If you smell gas, leave the property, avoid switches and flames, and call the National Gas Emergency Service on 0800 111 999 before contacting any tradesperson.",
    "Annual boiler servicing|Boiler repairs and replacement|Landlord gas safety checks|Radiators and thermostats|Cooker and hob installation",
    "Ask to see the engineer's Gas Safe ID card and check that the back lists the type of appliance you need working on. You can verify the registration number on the Gas Safe Register website.",
    "Write down the boiler make, model and any fault code on its display. Say how old the system is, how many radiators you have and whether you have hot water but no heating, or neither."),
  t("builder", "Builder", "builders", "🧱", "Extensions, renovations and structural work",
    "Builders take on the larger projects that change how a home works: extensions, loft conversions, knocking through walls and complete renovations. These jobs usually involve several trades, permissions and a written schedule, so it pays to spend time on the brief. A good builder will ask questions about access, drawings and budget before offering a figure.",
    "Single and double storey extensions|Loft and garage conversions|Removing or building walls|Brickwork and blockwork|Whole house refurbishment",
    "Ask for recent projects you can see or customers you can speak to. Agree a written contract covering the scope, stage payments, who handles building control and what happens if the work changes.",
    "Gather any drawings, planning decisions and survey reports. Decide what is essential and what would be nice to have, and think about where materials and skips can go while work is under way."),
  t("roofer", "Roofer", "roofers", "🏠", "Tiles, flat roofs, gutters and chimneys",
    "Roofers repair and replace the part of your home that takes the worst of the weather. A slipped tile or failed flashing can let water into the loft for months before it shows on a ceiling. Because roof work happens at height, it needs proper access equipment, and a quote should explain whether scaffolding is included.",
    "Replacing slipped or broken tiles|Flat roof repair and renewal|Lead flashing and chimney work|Gutters, fascias and soffits|Full re-roofing",
    "Confirm they are insured for work at height and ask how they will access the roof. Be cautious of anyone who knocks on the door unprompted to say your roof needs urgent work.",
    "Photograph the damage from the ground or a window, note where any damp appears inside and say roughly how old the roof is. Mention conservatories or extensions that could affect scaffolding."),
  t("painter-decorator", "Painter and decorator", "painters and decorators", "🎨", "Interior and exterior painting, wallpaper",
    "Painters and decorators refresh rooms and protect outside surfaces from the weather. Most of the difference between a finish that lasts and one that peels comes from preparation: filling, sanding, priming and dealing with damp before any colour goes on. A useful quote says what preparation is included and who is supplying the paint.",
    "Painting walls, ceilings and woodwork|Wallpaper hanging and stripping|Exterior masonry and timber painting|Kitchen cabinet painting|Preparing a property for sale or let",
    "Look at photographs of previous work, particularly edges and woodwork. Agree the number of coats, the brand or grade of paint and how furniture and floors will be protected.",
    "Count the rooms, estimate ceiling heights and point out cracks, stains or flaking areas. Decide on colours early if you can, and say whether the property will be empty while the work happens."),
  t("plasterer", "Plasterer", "plasterers", "🪣", "Skimming, boarding and rendering",
    "Plasterers create the smooth, sound surfaces that everything else is decorated onto. Jobs range from patching a damaged ceiling to boarding and skimming a whole extension, or rendering an outside wall. Fresh plaster needs time to dry before painting, so factor that into your schedule and avoid forcing it with strong heat.",
    "Skim coating walls and ceilings|Plasterboarding|Patch repairs after rewiring|Coving and cornice repair|External rendering",
    "Ask how they will deal with any damp or loose background first. Textured coatings in older homes can contain asbestos, so have them tested before anyone sands or removes them.",
    "Measure the walls and ceilings, say what is there now and whether electrics or plumbing still need to be run. Clear the room and cover floors and doorways if you can."),
  t("carpenter", "Carpenter or joiner", "carpenters and joiners", "🪚", "Doors, floors, stairs and fitted storage",
    "Carpenters and joiners work with timber, from hanging a single door to building fitted wardrobes around awkward corners. Some specialise in structural work such as roof timbers and floor joists, while others focus on fine finishing. Say which kind of job you have so the right people respond.",
    "Hanging internal and external doors|Fitted wardrobes, shelves and alcoves|Laminate and timber flooring|Staircase repairs|Skirting and architrave",
    "Ask to see examples of similar joinery, and agree the material, whether solid timber, veneer or painted board, because it affects both the price and how it will wear.",
    "Take measurements and photographs, collect pictures of styles you like and check whether walls are solid or stud, since this changes how heavy units are fixed."),
  t("kitchen-fitter", "Kitchen fitter", "kitchen fitters", "🍳", "Kitchen supply and installation",
    "A kitchen fitter brings units, worktops and appliances together into a room that works. Installation often overlaps with plumbing, electrics, gas, plastering and tiling, so ask exactly which of those the fitter handles and which you need to arrange. Good planning avoids the costly gaps between trades.",
    "Fitting flat pack or supplied kitchens|Worktop replacement|New doors and drawer fronts|Appliance installation|Splashbacks and finishing",
    "Check who will do the gas and electrical connections and what certificates you will get. Ask whether removal and disposal of the old kitchen is included.",
    "Share your plan and appliance list, note the wall and floor condition and say when units will be delivered. Think about where you will cook while the room is out of use."),
  t("bathroom-fitter", "Bathroom fitter", "bathroom fitters", "🛁", "Bathrooms, wet rooms and tiling",
    "Bathroom fitters handle the mix of plumbing, waterproofing, tiling and ventilation that a dependable bathroom needs. The parts you cannot see matter most: a poorly sealed shower can leak for a long time before anyone notices. Ask how wet areas will be waterproofed and how steam will leave the room.",
    "Full bathroom replacement|Walk in showers and wet rooms|Wall and floor tiling|Accessible bathroom adaptations|Extractor fans and towel rails",
    "Ask which electrician they use, since bathrooms have strict electrical rules. Confirm what waterproofing system is included and how long the room will be unusable.",
    "Decide on the layout, say whether you are supplying the suite and mention if this is your only toilet. Moving the toilet or drain position can change the job considerably."),
  t("gardener", "Gardener or landscaper", "gardeners and landscapers", "🌿", "Maintenance, patios, fencing and design",
    "Gardeners keep outdoor spaces healthy, while landscapers reshape them with patios, paths, fencing and planting. Regular maintenance is usually booked by the visit, and landscaping is quoted as a project. Think about how you want to use the space and how much upkeep you can manage before asking for ideas.",
    "Lawn care and hedge trimming|Garden clearance|Patios, paths and decking|Fencing and gates|Planting and garden design",
    "Ask how green waste will be removed and whether that is in the price. Avoid hedge cutting that would disturb nesting birds, which are protected by law.",
    "Give the rough size of the garden, describe access from the street and include photographs. Say whether you want a one off tidy or regular visits."),
  t("tree-surgeon", "Tree surgeon", "tree surgeons", "🌳", "Felling, pruning and stump removal",
    "Tree surgeons prune, reduce and fell trees safely, often close to buildings, roads and power lines. The work calls for training and specialist equipment. Before anything is cut, check whether the tree has a Tree Preservation Order or stands in a conservation area, because permission or notice may be needed from your council.",
    "Crown reduction and thinning|Tree felling and sectional dismantling|Stump grinding|Storm damage clearance|Hedge reduction",
    "Ask for evidence of chainsaw and climbing qualifications and of public liability insurance suited to tree work. A quote should say what happens to the logs and chippings.",
    "Estimate the height, photograph the whole tree and its surroundings, and note any cables, sheds or neighbouring properties underneath it."),
  t("locksmith", "Locksmith", "locksmiths", "🔑", "Lockouts, lock changes and security",
    "Locksmiths get you back in when you are locked out and make your home harder to break into. In an emergency, ask for the call out fee and likely total before they set off. Many lockouts can be solved without destroying the lock, so ask what method they expect to use.",
    "Emergency entry|Changing and upgrading locks|uPVC door mechanism repairs|Window locks|Lock fitting after a move or break in",
    "Expect a locksmith to ask for proof that you are entitled to enter. Check the price includes parts, and ask whether replacement locks meet your home insurer's requirements.",
    "Say what type of door and lock you have, whether the key is lost or broken, and whether anyone vulnerable is inside. A photo of the lock edge helps identify the right part."),
  t("windows-doors", "Window and door installer", "window and door installers", "🪟", "Double glazing, repairs and new doors",
    "Window and door installers replace draughty frames, repair failed seals and fit new entrances. Misted double glazing can often be fixed by changing the sealed unit rather than the whole window, so ask about repair before replacement. Listed buildings and conservation areas may restrict what can be fitted.",
    "Replacement double glazing|Misted glass unit replacement|Front, back and patio doors|Hinge, handle and seal repairs|Conservatory repairs",
    "In England and Wales replacement windows must meet Building Regulations, either through a competent person scheme such as FENSA or through building control. Ask which applies and what guarantee is offered.",
    "Count the openings, give approximate sizes and say what frame material you prefer. Note any upstairs windows needed as an escape route."),
  t("cleaner", "Cleaner", "cleaners", "🧽", "Domestic, deep and end of tenancy cleans",
    "Cleaners cover regular housekeeping, one off deep cleans and end of tenancy work. Be specific about what a finished job looks like, as ovens, carpets, inside windows and limescale are often priced separately. For recurring visits, agree how keys, cancellations and breakages will be handled.",
    "Weekly domestic cleaning|Deep cleans|End of tenancy cleaning|After builders cleaning|Carpet and oven cleaning",
    "Ask about insurance and whether the same person will attend each time. Agree who supplies products and equipment, particularly for delicate surfaces.",
    "List the number of bedrooms and bathrooms, mention pets and say whether parking, hot water and electricity will be available on the day."),
  t("removals", "Removals and clearance", "removal and clearance firms", "🚚", "House moves and waste removal",
    "Removal and clearance firms move your belongings or take away what you no longer want. Moves are priced on volume, distance and access, so an accurate inventory matters. For waste, you have a legal duty to use someone registered to carry it, otherwise you could be held responsible if it is fly tipped.",
    "House and flat moves|Single item delivery|Packing services|House and garage clearance|Garden and builders waste removal",
    "For moves, ask what insurance covers goods in transit. For clearances, ask for the waste carrier registration number and check it on the environment regulator's public register.",
    "List large items, note stairs, lifts and parking at both ends and book early around the end of the month. Photograph waste so it can be quoted accurately."),
];

const GENERIC_CHECKS = "Ask for recent examples of similar work and proof of public liability insurance, and check any registration or certificate the job requires. Agree in writing what is included, the price and how changes will be handled.";
const GENERIC_PREPARE = "Describe the problem or project, add rough measurements and photographs, and say how soon you need it done. Mention parking, access and anything a visitor should know before arriving.";

export const TRADES: TradeInfo[] = [
  ...CORE,
  ...MORE_TRADES.map(([slug, name, plural, icon, intro]) => ({
    slug, name, plural, icon, intro, blurb: SERVICES[slug].split(";").slice(0, 3).join(", "),
    jobs: [], checks: GENERIC_CHECKS, prepare: GENERIC_PREPARE,
  })),
].sort((a, b) => a.name.localeCompare(b.name));

/** A trade, or one specific service under it. Service slugs are "<trade>--<service>". */
export type TradeOption = { slug: string; name: string; parent?: TradeInfo };

const slugPart = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
export const servicesOf = (slug: string): TradeOption[] => {
  const parent = TRADES.find((x) => x.slug === slug);
  return (SERVICES[slug]?.split(";") ?? []).map((name) => ({ slug: `${slug}--${slugPart(name)}`, name, parent }));
};
export const OPTIONS: TradeOption[] = TRADES.flatMap((x) => [{ slug: x.slug, name: x.name }, ...servicesOf(x.slug)]);

const bySlug = new Map(OPTIONS.map((o) => [o.slug, o]));
const byName = new Map(OPTIONS.map((o) => [o.name.toLowerCase(), o]));

export const tradeBySlug = (slug: string) => TRADES.find((x) => x.slug === slug);
export const optionBySlug = (slug: string) => bySlug.get(slug);
/** Accepts a slug or a typed name. */
export const findTrade = (input: string) => bySlug.get(input.trim()) ?? byName.get(input.trim().toLowerCase());
export const tradeName = (slug: string) => bySlug.get(slug)?.name ?? slug;
/** Profile slugs that should appear for a search: a trade includes its services, a service includes its trade. */
export const relatedSlugs = (o: TradeOption) => (o.parent ? [o.slug, o.parent.slug] : [o.slug, ...servicesOf(o.slug).map((x) => x.slug)]);
/** Same rule as the database policy in migration 0002. */
export const matchesJob = (traderSlugs: string[], job: string) =>
  traderSlugs.some((t) => t === job || job.startsWith(`${t}--`) || t.startsWith(`${job}--`));
export const POPULAR = ["plumber", "electrician", "builder", "roofer", "painter-decorator", "gardener", "gas-engineer", "locksmith"];
