import api from '@/lib/api';

export interface StoreBanner {
  image?: string;
  title?: string;
  subtitle?: string;
  link?: string;
  sort?: number;
}

export interface StoreSettings {
  storeName: string;
  hotline: string;
  email: string;
  address: string;
  openingHours: string;
  facebook: string;
  instagram: string;
  zalo: string;
  mapUrl: string;
  description: string;
  banners: StoreBanner[];
}

export const settingsService = {
  get: async (): Promise<StoreSettings> => {
    const { data } = await api.get('/settings');
    return data;
  },
  update: async (payload: Partial<StoreSettings>): Promise<StoreSettings> => {
    const { data } = await api.patch('/settings', payload);
    return data;
  },
};

// Cac module co the phan quyen cho manager/staff
export const PERMISSION_MODULES: { key: string; label: string }[] = [
  { key: 'orders', label: 'Đơn hàng' },
  { key: 'returns', label: 'Trả hàng' },
  { key: 'products', label: 'Sản phẩm' },
  { key: 'categories', label: 'Danh mục' },
  { key: 'customers', label: 'Khách hàng' },
  { key: 'shippers', label: 'Shipper' },
  { key: 'users', label: 'Nhân viên' },
  { key: 'coupons', label: 'Mã giảm giá' },
  { key: 'reviews', label: 'Đánh giá' },
  { key: 'reports', label: 'Báo cáo' },
  { key: 'settings', label: 'Cài đặt' },
  { key: 'audit', label: 'Nhật ký' },
];
