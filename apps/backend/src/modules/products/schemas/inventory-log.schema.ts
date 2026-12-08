import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument, Types } from 'mongoose';

export enum InventoryAction {
  IMPORT = 'import', // nhap kho
  EXPORT = 'export', // xuat kho
  ADJUST = 'adjust', // dieu chinh ve so luong cu the
}

@Schema({ timestamps: true, collection: 'inventory_logs' })
export class InventoryLog extends Document {
  @Prop({ type: Types.ObjectId, ref: 'Product', required: true })
  productId: Types.ObjectId;

  @Prop({ required: true })
  productName: string;

  @Prop({ required: true })
  variantSku: string;

  @Prop({ type: String, enum: Object.values(InventoryAction), required: true })
  action: string;

  @Prop({ required: true })
  quantity: number; // so luong thay doi (co the am)

  @Prop({ required: true })
  before: number;

  @Prop({ required: true })
  after: number;

  @Prop({ default: '' })
  note: string;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  createdBy?: Types.ObjectId;

  @Prop({ default: '' })
  createdByName: string;
}

export type InventoryLogDocument = HydratedDocument<InventoryLog>;

export const InventoryLogSchema =
  SchemaFactory.createForClass(InventoryLog);

InventoryLogSchema.index({ productId: 1, createdAt: -1 });
InventoryLogSchema.index({ variantSku: 1, createdAt: -1 });