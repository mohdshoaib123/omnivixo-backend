import { DELIVERY_FEE, FREE_DELIVERY_ABOVE } from '../checkout.config';

/**
 * The price calculation of a checkout. PURE MATHS: no database, no Nest,
 * so it is easy to test. Everything is a whole number of paise
 * (INR 1 = 100 paise), so there are no floating point errors.
 *
 * Order of the steps:
 *   1. deal price of every line
 *   2. tax on every line
 *   3. delivery fee (free above a limit) and tax on it
 *   4. total
 */

/* ---------------- what goes in ---------------- */

export interface PricingLine {
  productId: string;
  variantId: string;
  vendorId: string;
  categoryId: string;
  name: string;
  sku: string;
  imageUrl?: string;
  listUnitPrice: number; // normal price of ONE unit
  quantity: number;
}

export interface DealPrice {
  dealId: string;
  dealPrice: number; // price of ONE unit after the deal
}

export interface PricingTaxRule {
  categoryId?: string;
  rateBasisPoints: number; // 1800 = 18%
  taxInclusive: boolean;
  appliesTo: 'merchandise' | 'delivery';
  startsAt: Date;
}

export interface PricingInput {
  lines: PricingLine[];
  dealPrices: Map<string, DealPrice>; // productId -> deal
  taxRules: PricingTaxRule[]; // already filtered: active and for the address country
}

/* ---------------- what comes out ---------------- */

export interface PricedLine extends PricingLine {
  unitPrice: number; // after the deal
  dealId?: string;
  lineAmount: number; // unitPrice x quantity
  taxIncluded: number;
  taxAdded: number;
}

export interface PricingBreakdown {
  subtotal: number; // goods after deals
  discount: number; // always 0 for now, kept so the quote format does not change
  taxIncluded: number;
  taxAdded: number;
  tax: number; // taxIncluded + taxAdded
  delivery: number;
  total: number;
  dealSavings: number;
}

export interface PricingResult {
  lines: PricedLine[];
  breakdown: PricingBreakdown;
}

/* ---------------- small helpers ---------------- */

/** numerator / denominator, rounded to the nearest whole number, .5 goes UP. (For numbers >= 0) */
export function roundHalfUp(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

/** The rule for a product: a rule for its category beats a general one; then the newest one. */
function pickMerchandiseRule(categoryId: string, rules: PricingTaxRule[]): PricingTaxRule | undefined {
  const candidates = rules.filter(
    (rule) => rule.appliesTo === 'merchandise' && (!rule.categoryId || rule.categoryId === categoryId),
  );
  return candidates.sort((a, b) => {
    if (!!a.categoryId !== !!b.categoryId) return a.categoryId ? -1 : 1; // specific first
    return b.startsAt.getTime() - a.startsAt.getTime(); // newest first
  })[0];
}

function pickDeliveryRule(rules: PricingTaxRule[]): PricingTaxRule | undefined {
  return rules
    .filter((rule) => rule.appliesTo === 'delivery')
    .sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime())[0];
}

/** Tax on an amount. Inclusive: it is INSIDE the amount. Exclusive: it is ADDED. */
function taxOn(amount: number, rule?: PricingTaxRule): { included: number; added: number } {
  if (!rule || rule.rateBasisPoints === 0 || amount === 0) {
    return { included: 0, added: 0 };
  }
  const rate = rule.rateBasisPoints;
  return rule.taxInclusive
    ? { included: roundHalfUp(amount * rate, 10000 + rate), added: 0 }
    : { included: 0, added: roundHalfUp(amount * rate, 10000) };
}

/* ---------------- the calculation ---------------- */

export function calculatePricing(input: PricingInput): PricingResult {
  const { taxRules } = input;

  /* Step 1: deal prices */
  const lines: PricedLine[] = input.lines.map((line) => {
    const deal = input.dealPrices.get(line.productId);
    const unitPrice = deal ? deal.dealPrice : line.listUnitPrice;
    return {
      ...line,
      unitPrice,
      dealId: deal?.dealId,
      lineAmount: unitPrice * line.quantity,
      taxIncluded: 0,
      taxAdded: 0,
    };
  });

  const subtotal = lines.reduce((sum, line) => sum + line.lineAmount, 0);
  const dealSavings = lines.reduce(
    (sum, line) => sum + (line.listUnitPrice - line.unitPrice) * line.quantity,
    0,
  );

  /* Step 2: tax on every line */
  for (const line of lines) {
    const rule = pickMerchandiseRule(line.categoryId, taxRules);
    const tax = taxOn(line.lineAmount, rule);
    line.taxIncluded = tax.included;
    line.taxAdded = tax.added;
  }

  /* Step 3: delivery (free when the goods are worth enough) */
  const delivery = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
  const deliveryTax = taxOn(delivery, pickDeliveryRule(taxRules)); // 0 unless a delivery tax rule exists

  /* Step 4: totals */
  const taxIncluded = lines.reduce((sum, line) => sum + line.taxIncluded, 0) + deliveryTax.included;
  const taxAdded = lines.reduce((sum, line) => sum + line.taxAdded, 0) + deliveryTax.added;

  return {
    lines,
    breakdown: {
      subtotal,
      discount: 0,
      taxIncluded,
      taxAdded,
      tax: taxIncluded + taxAdded,
      delivery,
      // inclusive tax is already inside the prices, so ONLY the added tax is added
      total: subtotal + taxAdded + delivery,
      dealSavings,
    },
  };
}