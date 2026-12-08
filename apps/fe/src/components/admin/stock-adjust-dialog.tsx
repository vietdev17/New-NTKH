'use client';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PackagePlus, History } from 'lucide-react';
import toast from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { productService } from '@/services/product.service';
import { formatDateTime } from '@/lib/utils';

interface Props {
  product: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ACTION_LABELS: Record<string, string> = {
  import: 'Nhập kho',
  export: 'Xuất kho',
  adjust: 'Điều chỉnh',
};

const ACTION_STYLES: Record<string, string> = {
  import: 'bg-success-100 text-success-700',
  export: 'bg-danger-100 text-danger-700',
  adjust: 'bg-warning-100 text-warning-700',
};

export function StockAdjustDialog({ product, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const variants = product?.variants || [];
  const [sku, setSku] = useState('');
  const [operation, setOperation] = useState<'add' | 'subtract' | 'set'>('add');
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setSku(variants[0]?.sku || '');
      setOperation('add');
      setQuantity('');
      setNote('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, product?._id]);

  const { data: historyData, isLoading: loadingHistory } = useQuery({
    queryKey: ['stock-history', product?._id],
    queryFn: () => productService.getStockHistory(product._id, { limit: 20 }),
    enabled: open && !!product?._id,
  });

  const history = (historyData as any)?.data || [];
  const selectedVariant = variants.find((v: any) => v.sku === sku);

  const mutation = useMutation({
    mutationFn: () =>
      productService.updateStock(product._id, {
        variantSku: sku,
        quantity: Number(quantity),
        operation,
        note: note || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['stock-history', product?._id] });
      toast.success('Đã cập nhật tồn kho');
      setQuantity('');
      setNote('');
    },
    onError: (e: any) => toast.error(e?.message || 'Cập nhật thất bại'),
  });

  const preview =
    selectedVariant && quantity !== ''
      ? operation === 'add'
        ? selectedVariant.stock + Number(quantity)
        : operation === 'subtract'
          ? Math.max(0, selectedVariant.stock - Number(quantity))
          : Number(quantity)
      : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <PackagePlus className="h-5 w-5 text-primary-500" />
            Tồn kho — {product?.name}
          </DialogTitle>
        </DialogHeader>

        {variants.length === 0 ? (
          <p className="text-sm text-gray-500 py-4">Sản phẩm chưa có biến thể để điều chỉnh tồn kho.</p>
        ) : (
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Biến thể</Label>
              <Select value={sku} onValueChange={setSku}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn biến thể" />
                </SelectTrigger>
                <SelectContent>
                  {variants.map((v: any) => (
                    <SelectItem key={v.sku} value={v.sku}>
                      {v.sku} — còn {v.stock}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Thao tác</Label>
                <Select value={operation} onValueChange={(v) => setOperation(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">Nhập thêm</SelectItem>
                    <SelectItem value="subtract">Xuất bớt</SelectItem>
                    <SelectItem value="set">Đặt lại</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Số lượng</Label>
                <Input
                  type="number"
                  min={0}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Ghi chú</Label>
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Lý do điều chỉnh (không bắt buộc)"
                maxLength={300}
              />
            </div>

            {preview !== null && (
              <p className="text-sm text-gray-500">
                Tồn kho sau điều chỉnh:{' '}
                <span className="font-semibold text-primary-600">{preview}</span>
              </p>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Đóng
              </Button>
              <Button
                onClick={() => mutation.mutate()}
                disabled={!sku || quantity === '' || mutation.isPending}
              >
                {mutation.isPending ? 'Đang lưu...' : 'Cập nhật'}
              </Button>
            </div>
          </div>
        )}

        {/* Lich su */}
        <div className="mt-5 border-t border-gray-100 pt-4">
          <h4 className="text-sm font-semibold flex items-center gap-2 mb-3">
            <History className="h-4 w-4 text-gray-400" />
            Lịch sử nhập/xuất
          </h4>
          {loadingHistory ? (
            <LoadingSpinner className="py-6" />
          ) : history.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Chưa có lịch sử điều chỉnh.</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {history.map((h: any) => (
                <div key={h._id} className="flex items-start justify-between gap-3 text-sm border border-gray-100 rounded-lg p-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-[11px] px-1.5 py-0.5 rounded-full font-medium ${ACTION_STYLES[h.action] || 'bg-gray-100 text-gray-600'}`}>
                        {ACTION_LABELS[h.action] || h.action}
                      </span>
                      <span className="text-xs text-gray-400">{h.variantSku}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {h.before} → {h.after}
                      {h.note ? ` · ${h.note}` : ''}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      {h.createdByName || 'Không rõ'} · {formatDateTime(h.createdAt)}
                    </p>
                  </div>
                  <span className={`font-medium shrink-0 ${h.quantity >= 0 ? 'text-success-600' : 'text-danger-500'}`}>
                    {h.quantity > 0 ? `+${h.quantity}` : h.quantity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}