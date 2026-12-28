import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { DATABASES } from '@app/persistence';
import { AdminPageQueryDto } from '../admin-page-query.dto';
import { CreateTaxRuleDto, UpdateTaxRuleDto } from './tax-rule.dto';
import { TaxRule } from './tax-rule.schema';

@Injectable()
export class TaxRulesService {
  constructor(
    @InjectModel(TaxRule.name, DATABASES.catalogCommerce)
    private readonly taxRules: Model<TaxRule>,
  ) {}

  /* ================================================================ */
  /* Used by Checkout                                                  */
  /* ================================================================ */

  /**
   * The rules that are in force right now for this country.
   * (Which ONE rule a product gets is decided in the pricing code.)
   */
  findActive(country: string, now = new Date()) {
    return this.taxRules
      .find({
        status: 'active',
        regionCode: { $in: ['*', country] },
        startsAt: { $lte: now },
        $or: [{ endsAt: { $exists: false } }, { endsAt: null }, { endsAt: { $gt: now } }],
      })
      .lean();
  }

  /* ================================================================ */
  /* Admin                                                             */
  /* ================================================================ */

  async list(query: AdminPageQueryDto) {
    const filter: FilterQuery<TaxRule> = {};
    if (query.status) {
      filter.status = query.status;
    }
    const skip = (query.page - 1) * query.limit;

    const [items, total] = await Promise.all([
      this.taxRules.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit).lean(),
      this.taxRules.countDocuments(filter),
    ]);
    return { items, page: query.page, limit: query.limit, total };
  }

  create(dto: CreateTaxRuleDto) {
    this.assertDates(dto);
    return this.taxRules.create(dto);
  }

  async update(ruleId: string, dto: UpdateTaxRuleDto) {
    const existing = await this.taxRules.findById(ruleId).lean();
    if (!existing) {
      throw new NotFoundException('Tax rule not found');
    }
    this.assertDates({ ...existing, ...dto } as any);

    return this.taxRules.findByIdAndUpdate(ruleId, dto, { new: true }).lean();
  }

  /** "Delete" = switch off. */
  async deactivate(ruleId: string): Promise<void> {
    const result = await this.taxRules.updateOne({ _id: ruleId }, { status: 'inactive' });
    if (result.matchedCount === 0) {
      throw new NotFoundException('Tax rule not found');
    }
  }

  private assertDates(rule: { startsAt: Date; endsAt?: Date }): void {
    if (rule.endsAt && !(new Date(rule.endsAt) > new Date(rule.startsAt))) {
      throw new BadRequestException('endsAt must be after startsAt');
    }
  }
}