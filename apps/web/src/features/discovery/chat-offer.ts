/**
 * Structured price negotiation carried inside normal chat messages — no schema
 * change needed. A message body may embed a machine token that both clients
 * understand, while still reading naturally in any other client:
 *
 *   "Price offer: Rs 250  [[cc:offer:250]]"
 *   "Agreed: Rs 250  [[cc:accept:250]]"
 *
 * The last accepted amount is the settled seat price; the last un-accepted offer
 * from the *other* person is what you can Accept or counter.
 */

export type ChatOffer =
  | { type: "offer"; pricePkr: number }
  | { type: "accept"; pricePkr: number };

const TOKEN = /\[\[cc:(offer|accept):(\d{1,6})\]\]/;

export function encodeOffer(pricePkr: number): string {
  const rs = Math.max(0, Math.round(pricePkr));
  return `Price offer: Rs ${rs.toLocaleString("en-PK")}  [[cc:offer:${rs}]]`;
}

export function encodeAccept(pricePkr: number): string {
  const rs = Math.max(0, Math.round(pricePkr));
  return `Agreed: Rs ${rs.toLocaleString("en-PK")} 🤝  [[cc:accept:${rs}]]`;
}

export function parseOffer(body: string): ChatOffer | null {
  const m = body.match(TOKEN);
  if (!m) return null;
  const price = Number.parseInt(m[2]!, 10);
  if (!Number.isFinite(price)) return null;
  return { type: m[1] === "accept" ? "accept" : "offer", pricePkr: price };
}

/** Human-readable label with the machine token stripped out. */
export function offerDisplayText(body: string): string {
  return body.replace(TOKEN, "").trim();
}
