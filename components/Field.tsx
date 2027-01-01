import { OPTIONS } from "@/lib/trades";

type P = React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string };
export function Field({ label, ...p }: P) {
  return (<label className="block"><span className="label">{label}</span><input className="input" {...p} /></label>);
}
export function Area({ label, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (<label className="block"><span className="label">{label}</span><textarea className="input" rows={5} {...p} /></label>);
}
/** Type-ahead over every trade and service. */
export function TradeInput({ defaultValue = "", className = "input" }: { defaultValue?: string; className?: string }) {
  return (
    <>
      <input className={className} name="trade" list="trade-list" defaultValue={defaultValue} required aria-label="Trade or job"
        placeholder="What do you need? e.g. Boiler repair" autoComplete="off" maxLength={80} />
      <datalist id="trade-list">{OPTIONS.map((o) => <option key={o.slug} value={o.name} />)}</datalist>
    </>
  );
}
export function TradeField({ defaultValue }: { defaultValue?: string }) {
  return (<label className="block"><span className="label">Trade or job type</span><TradeInput defaultValue={defaultValue} /></label>);
}
/** Hidden field that people never fill in but simple bots do. */
export function Honeypot() {
  return <input type="text" name="company_url" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />;
}
