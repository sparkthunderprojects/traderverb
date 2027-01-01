import { headers } from "next/headers";
import { TRADERS_HOST } from "./site";

/** True when the request is for the traders address. */
export async function onTraders() {
  return ((await headers()).get("host") ?? "") === TRADERS_HOST;
}
