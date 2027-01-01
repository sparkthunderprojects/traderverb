import { TRADES } from "@/lib/trades";

type P = React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string };
export function Field({ label, ...p }: P) {
  return (<label className="block"><span className="label">{label}</span><input className="input" {...p} /></label>);
}
export function Area({ label, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (<label className="block"><span className="label">{label}</span><textarea className="input" rows={5} {...p} /></label>);
}
export function TradeSelect({ defaultValue = "", label = "Trade" }: { defaultValue?: string; label?: string }) {
  return (
    <label className="block"><span className="label">{label}</span>
      <select className="input" name="trade" defaultValue={defaultValue} required>
        <option value="" disabled>Choose a trade</option>
        {TRADES.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
      </select>
    </label>
  );
}
/** Hidden field that people never fill in but simple bots do. */
export function Honeypot() {
  return <input type="text" name="company_url" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />;
}
