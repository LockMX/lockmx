import "server-only";
import { isIP } from "node:net";

// The buyer's address, which Shopify asks for on requests made for a buyer
// (spec 007, T6). Source, read 2026-11-27: https://vercel.com/docs/headers/request-headers,
// `x-forwarded-for`, "The public IP address of the client that made the
// request"; Vercel overwrites it and does not forward an address sent from
// outside, "to prevent IP spoofing". Outside Vercel (local runs, the tests)
// it may be missing, and the request goes without it.
export function buyerIp(headers: Headers): string | undefined {
  const first = headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  return isIP(first) === 0 ? undefined : first;
}
