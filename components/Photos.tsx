/* eslint-disable @next/next/no-img-element */
export function Photos({ urls, alt }: { urls?: string[]; alt: string }) {
  if (!urls?.length) return null;
  return (
    <div className={urls.length === 1 ? "my-2" : "my-2 grid grid-cols-3 gap-2 sm:grid-cols-4"}>
      {urls.map((u, i) => (
        <a key={u} href={u} target="_blank" rel="noopener">
          <img src={u} alt={`${alt}, photo ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
        </a>
      ))}
    </div>
  );
}
