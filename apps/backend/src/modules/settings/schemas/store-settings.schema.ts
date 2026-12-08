import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, HydratedDocument } from 'mongoose';

export interface StoreBanner {
  image?: string;
  title?: string;
  subtitle?: string;
  link?: string;
  sort?: number;
}

@Schema({ timestamps: true, collection: 'store_settings' })
export class StoreSettings extends Document {
  // Singleton key = 'store'
  @Prop({ required: true, unique: true, default: 'store' })
  key: string;

  @Prop({ default: 'Nội Thất Khánh Huyền' })
  storeName: string;

  @Prop({ default: '039 465 5656' })
  hotline: string;

  @Prop({ default: '' })
  email: string;

  @Prop({ default: 'Đồng Xoài, Bình Phước' })
  address: string;

  @Prop({ default: 'Thứ 2 - Chủ nhật: 7:30 - 20:00' })
  openingHours: string;

  @Prop({ default: '' })
  facebook: string;

  @Prop({ default: '' })
  instagram: string;

  @Prop({ default: '' })
  zalo: string;

  @Prop({ default: '' })
  mapUrl: string;

  @Prop({ default: '' })
  description: string;

  // Banner trang chủ (anh + tieu de + lien ket). Rong = dung banner mac dinh.
  @Prop({
    type: [
      {
        image: { type: String, default: '' },
        title: { type: String, default: '' },
        subtitle: { type: String, default: '' },
        link: { type: String, default: '' },
        sort: { type: Number, default: 0 },
      },
    ],
    default: [],
  })
  banners: StoreBanner[];
}

export type StoreSettingsDocument = HydratedDocument<StoreSettings>;

export const StoreSettingsSchema = SchemaFactory.createForClass(StoreSettings);