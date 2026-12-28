import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { InventoryModule } from '../inventory/inventory.module.js';
import { DealsModule } from '../deal/deal.module.js';
import { CheckoutSession, CheckoutSessionSchema } from './schema/checkout.session.schema.js';
import { TaxRule, TaxRuleSchema } from './tax-rules/schema/tax-rules.schema.js';
import { CheckoutController, InternalCheckoutController } from './checkout.controller.js';
import { AdminTaxRulesController } from './tax-rules/tax-rules.controller.js';
import { CheckoutService } from './checkout.service.js';
import { PricingService } from './pricing/pricing.service.js';
import { TaxRulesService } from './tax-rules/tax-rules.service.js';
import { InternalTokenGuard } from '../common/guards/internal-token.guard.js';
import { ProductsModule } from '../product/product.module.js';


/**
 * Checkout: turns the cart into a priced quote and holds the stock.
 *   pricing/    the price calculation (deals, tax, delivery)
 *   tax-rules/  tax rates
 * They are folders of this module, not separate NestJS modules.
 */
@Module({
  imports: [
    InventoryModule, // reserve / commit / release stock
    DealsModule, // live deal prices
    ProductsModule,
    
    MongooseModule.forFeature(
      [
        { name: CheckoutSession.name, schema: CheckoutSessionSchema },
        { name: TaxRule.name, schema: TaxRuleSchema },
        { name: Cart.name, schema: CartSchema },
        { name: Address.name, schema: AddressSchema },
        
        
      ],
    
    ),
  ],
  controllers: [
    CheckoutController,
    InternalCheckoutController,
    AdminTaxRulesController,
    
  ],
  providers: [
    CheckoutService,
    PricingService,
    TaxRulesService,
    InternalTokenGuard,
    
  ],
  exports: [CheckoutService],
})
export class CheckoutModule {}