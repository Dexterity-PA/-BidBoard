/** Amounts are integer cents throughout. A blank amount is distinct from a zero. */
export function parseDollars(raw: string): number | null {
  const match = /^\$?\s*((?:\d{1,7}|\d{1,3}(?:,\d{3}){1,2})?)(?:\.(\d{0,2}))?$/.exec(raw.trim());
  if (!match || (!match[1] && !match[2])) return null;
  const dollars = match[1].replaceAll(",", "");
  if (dollars.length > 7) return null;
  return Number(dollars) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

export type Offer = {
  annualCost: number;
  annualAid: number;
  fundedYears: number;
  oneTimeAid: number;
};

export function calculateOffer(offer: Offer, years: number) {
  const yearly = Array.from({ length: years }, (_, index) => {
    const repeating = index < offer.fundedYears ? offer.annualAid : 0;
    const aid = repeating + (index === 0 ? offer.oneTimeAid : 0);
    return Math.max(0, offer.annualCost - aid);
  });

  return {
    yearly,
    total: yearly.reduce((sum, net) => sum + net, 0),
    exceedsCost: offer.annualAid + offer.oneTimeAid > offer.annualCost,
  };
}
