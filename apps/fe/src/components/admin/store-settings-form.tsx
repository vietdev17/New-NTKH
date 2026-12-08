'use client';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, ArrowUp, ArrowDown, Save, ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ImageUpload } from '@/components/shared/image-upload';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { settingsService, type StoreBanner, type StoreSettings } from '@/services/settings.service';

const EMPTY: StoreSettings = {
  storeName: '',
  hotline: '',
  email: '',
  address: '',
  openingHours: '',
  facebook: '',
  instagram: '',
  zalo: '',
  mapUrl: '',
  description: '',
  banners: [],
};

export function StoreSettingsForm() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<StoreSettings>(EMPTY);

  const { data, isLoading } = useQuery({
    queryKey: ['store-settings'],
    queryFn: settingsService.get,
  });

  useEffect(() => {
    if (data) {
      setForm({
        ...EMPTY,
        ...data,
        banners: data.banners || [],
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      settingsService.update({
        ...form,
        banners: form.banners.map((b, i) => ({ ...b, sort: i })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['store-settings'] });
      toast.success('Đã lưu cài đặt cửa hàng');
    },
    onError: (e: any) => toast.error(e?.message || 'Lưu thất bại'),
  });

  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const updateBanner = (index: number, patch: Partial<StoreBanner>) =>
    setForm((f) => ({
      ...f,
      banners: f.banners.map((b, i) => (i === index ? { ...b, ...patch } : b)),
    }));

  const addBanner = () =>
    setForm((f) => ({
      ...f,
      banners: [...f.banners, { image: '', title: '', subtitle: '', link: '/products', sort: f.banners.length }],
    }));

  const removeBanner = (index: number) =>
    setForm((f) => ({ ...f, banners: f.banners.filter((_, i) => i !== index) }));

  const moveBanner = (index: number, delta: number) =>
    setForm((f) => {
      const target = index + delta;
      if (target < 0 || target >= f.banners.length) return f;
      const banners = [...f.banners];
      [banners[index], banners[target]] = [banners[target], banners[index]];
      return { ...f, banners };
    });

  if (isLoading) return <LoadingSpinner className="py-16" />;

  return (
    <div className="space-y-5 mt-4">
      {/* Thong tin cua hang */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6 space-y-4">
        <div>
          <h3 className="font-semibold">Thông tin cửa hàng</h3>
          <p className="text-sm text-gray-400 mt-0.5">Hiển thị trên trang liên hệ, footer và hóa đơn.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Tên cửa hàng</Label>
            <Input value={form.storeName} onChange={(e) => set('storeName', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Hotline</Label>
            <Input value={form.hotline} onChange={(e) => set('hotline', e.target.value)} placeholder="039 465 5656" />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="Email liên hệ" />
          </div>
          <div className="space-y-1.5">
            <Label>Giờ mở cửa</Label>
            <Input value={form.openingHours} onChange={(e) => set('openingHours', e.target.value)} placeholder="Thứ 2 - Chủ nhật: 7:30 - 20:00" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Địa chỉ</Label>
            <Input value={form.address} onChange={(e) => set('address', e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Facebook</Label>
            <Input value={form.facebook} onChange={(e) => set('facebook', e.target.value)} placeholder="https://facebook.com/..." />
          </div>
          <div className="space-y-1.5">
            <Label>Zalo</Label>
            <Input value={form.zalo} onChange={(e) => set('zalo', e.target.value)} placeholder="https://zalo.me/..." />
          </div>
          <div className="space-y-1.5">
            <Label>Instagram</Label>
            <Input value={form.instagram} onChange={(e) => set('instagram', e.target.value)} placeholder="https://instagram.com/..." />
          </div>
          <div className="space-y-1.5">
            <Label>Google Maps</Label>
            <Input value={form.mapUrl} onChange={(e) => set('mapUrl', e.target.value)} placeholder="https://maps.google.com/..." />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Giới thiệu ngắn</Label>
            <textarea
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-200"
              placeholder="Mô tả ngắn về cửa hàng..."
            />
          </div>
        </div>
      </div>

      {/* Banner trang chu */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-semibold flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-primary-500" />
              Banner trang chủ
            </h3>
            <p className="text-sm text-gray-400 mt-0.5">
              Ảnh banner hiển thị đầu trang chủ. Nếu để trống, hệ thống dùng banner mặc định.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={addBanner} className="gap-2">
            <Plus className="h-4 w-4" />
            Thêm banner
          </Button>
        </div>

        {form.banners.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6 border border-dashed rounded-xl">
            Chưa có banner tùy chỉnh. Trang chủ đang dùng banner mặc định.
          </p>
        ) : (
          <div className="space-y-4">
            {form.banners.map((banner, index) => (
              <div key={index} className="border border-gray-100 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-500">Banner #{index + 1}</span>
                  <div className="flex gap-1">
                    <Button type="button" size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => moveBanner(index, -1)} disabled={index === 0}>
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => moveBanner(index, 1)} disabled={index === form.banners.length - 1}>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" size="sm" variant="ghost" className="h-8 w-8 p-0 text-danger-400" onClick={() => removeBanner(index)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <ImageUpload
                  value={banner.image ? [banner.image] : []}
                  onChange={(urls) => updateBanner(index, { image: urls[0] || '' })}
                  maxFiles={1}
                />

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Tiêu đề</Label>
                    <Input value={banner.title || ''} onChange={(e) => updateBanner(index, { title: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Phụ đề</Label>
                    <Input value={banner.subtitle || ''} onChange={(e) => updateBanner(index, { subtitle: e.target.value })} />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>Liên kết khi bấm</Label>
                    <Input value={banner.link || ''} onChange={(e) => updateBanner(index, { link: e.target.value })} placeholder="/products" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <Button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="gap-2">
          <Save className="h-4 w-4" />
          {saveMutation.isPending ? 'Đang lưu...' : 'Lưu cài đặt'}
        </Button>
      </div>
    </div>
  );
}