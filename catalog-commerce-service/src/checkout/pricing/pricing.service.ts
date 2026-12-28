import { Injectable } from '@nestjs/common';
import { DealsService } from '../../deal/deal.service.js';
import { TaxRulesService } from '../tax-rules/tax-rules.service.js';
import { calculatePricing, PricingLine, PricingResult, PricingTaxRule } from './pricing.calculator.js';


@Injectable()
export class PricingService {
  constructor(
    private readonly deals: DealsService,
    private readonly taxRules: TaxRulesService,
  ) {}

  /**
   * The real price of a cart. Collects what the maths needs from the
   * database (live deals and tax rules) and calls the calculator.
   * Nothing here comes from the customer: the lines are read from his cart
   * and the prices from the catalogue.
   */
  async price(args: {
    lines: PricingLine[];
    country: string; // from the delivery address
    now?: Date;
  }): Promise<PricingResult> {
    const now = args.now ?? new Date();

    const [dealPrices, rules] = await Promise.all([
      this.deals.applyDealPrices(
        args.lines.map((line) => ({ productId: line.productId, price: line.listUnitPrice })),
      ),
      this.taxRules.findActive(args.country, now),
    ]);

    const taxRules: PricingTaxRule[] = rules.map((rule) => ({
      categoryId: rule.categoryId ? String(rule.categoryId) : undefined,
      rateBasisPoints: rule.rateBasisPoints,
      taxInclusive: rule.taxInclusive,
      appliesTo: rule.appliesTo,
      startsAt: rule.startsAt,
    }));

    return calculatePricing({ lines: args.lines, dealPrices, taxRules });
  }
}