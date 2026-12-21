import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

/**
 * Stock of ONE sellable variant (one row per variant).
 *
 * availableQuantity = free stock, a customer can still buy it
 * reservedQuantity  = held for customers who are in checkout right now
 *                     (StockReservationModule changes this, not the vendor)
 */
@Schema({ collection: 'inventory', timestamps: true })
export class Inventory {
  @Prop({ type: Types.ObjectId, required: true, unique: true })
  variantId: Types.ObjectId;

  // The vendor who owns the variant (so a vendor can list only own stock)
  @Prop({ type: Types.ObjectId, required: true, index: true })
  vendorId: Types.ObjectId;

  @Prop({ default: 0, min: 0 })
  availableQuantity: number;

  @Prop({ default: 0, min: 0 })
  reservedQuantity: number;

  // filled by MongoDB because of { timestamps: true }
  createdAt: Date;
  updatedAt: Date;
}

export const InventorySchema = SchemaFactory.createForClass(Inventory);