"use client";
import { usePathname } from "next/navigation";

// Shown next to the logo on Traderverb Connect pages only.
export function ConnectBadge() {
  const path = usePathname() ?? "";
  if (path !== "/connect" && !path.startsWith("/connect/")) return null;
  return <span className="ml-1.5 inline-flex items-center rounded-[7px] border-[1.5px] border-navy px-1.5 py-px text-[11px] font-bold leading-tight text-navy sm:ml-2.5 sm:px-2 sm:text-sm">Connect</span>;
}
