import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

@Schema({ collection: 'audit_logs', timestamps: { createdAt: true, updatedAt: false } })
export class AuditLog {
  @Prop({ required: true, index: true })
  actorId!: string;

  @Prop({ type: String, default: '' })
  actorEmail?: string;

  @Prop({
    required: true,
    enum: [
      'Login',
      'Logout',
      'Create',
      'Update',
      'Delete',
      'Webhook',
      'Login Failed',
      'Settings',
      'Withdraw',
    ],
    index: true,
  })
  action!: string;

  @Prop({ required: true, index: true })
  module!: string;

  @Prop({ required: true })
  targetType!: string;

  @Prop({ required: true, index: true })
  targetId!: string;

  @Prop({
    required: true,
    enum: ['Info', 'Warning', 'Error', 'Critical'],
    default: 'Info',
    index: true,
  })
  severity!: string;

  @Prop({ type: String, default: '' })
  details?: string;

  @Prop({ type: String, default: '' })
  ipAddress?: string;

  @Prop({ type: Object, default: {} })
  metadata!: Record<string, any>;

  createdAt?: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ createdAt: -1, module: 1, severity: 1 });