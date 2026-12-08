import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  StoreSettings,
  StoreSettingsDocument,
} from './schemas/store-settings.schema';
import { UpdateStoreSettingsDto } from './dto/update-store-settings.dto';

const DEFAULTS = {
  key: 'store',
  storeName: 'Nội Thất Khánh Huyền',
  hotline: '039 465 5656',
  email: '',
  address: 'Đồng Xoài, Bình Phước',
  openingHours: 'Thứ 2 - Chủ nhật: 7:30 - 20:00',
  facebook: '',
  instagram: '',
  zalo: '',
  mapUrl: '',
  description: '',
  banners: [],
};

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(StoreSettings.name)
    private readonly model: Model<StoreSettingsDocument>,
  ) {}

  async get(): Promise<any> {
    const doc = await this.model.findOne({ key: 'store' }).lean().exec();
    return { ...DEFAULTS, ...(doc || {}) };
  }

  async update(dto: UpdateStoreSettingsDto): Promise<any> {
    const updated = await this.model
      .findOneAndUpdate(
        { key: 'store' },
        { $set: { ...dto, key: 'store' } },
        { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
      )
      .lean()
      .exec();
    return updated;
  }
}