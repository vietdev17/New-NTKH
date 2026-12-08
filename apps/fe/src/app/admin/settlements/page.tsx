'use client';
import { useEffect, useMemo, useState } from 'react';
import { Wallet, Users, ShoppingCart, CheckCircle2, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/shared/data-table';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { StatsCard } from '@/components/admin/stats-card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shipperService } from '@/services/shipper.service';
import { formatPrice, formatDate, getInitials } from '@/lib/utils';
import { type ColumnDef } from '@tanstack/react-table';
import toast from 'react-hot-toast';

export default function AdminSettlementsPage() {
  const queryClient = useQueryClient();
  const [detailShipper, setDetailShipper] = useState<any>(null);
  const [settleAllShipper, setSettleAllShipper] = useState<any>(null);
  const [checkedOrders, setCheckedOrders] = useState<string[]>([]);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['cod-summary'],
    queryFn: shipperService.getCodSummary,
  });

  const { data: orders = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['cod-orders', detailShipper?.shipperId],
    queryFn: () => shipperService.getShipperCodOrders(detailShipper.shipperId),
    enabled: !!detailShipper?.shipperId,
  });

  useEffect(() => {
    setCheckedOrders((orders || []).map((o: any) => o._id));
  }, [orders]);

  const settleMutation = useMutation({
    mutationFn: ({ shipperId, orderIds }: { shipperId: string; orderIds?: string[] }) =>
      shipperService.settleCod(shipperId, orderIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cod-summary'] });
      queryClient.invalidateQueries({ queryKey: ['cod-orders'] });
      toast.success('Đã quyết toán COD');
      setDetailShipper(null);
      setSettleAllShipper(null);
    },
    onError: (e: any) => toast.error(e?.message || 'Quyết toán thất bại'),
  });

  const summary = useMemo(() => {
    const list = (rows as any[]) || [];
    return {
      shipperCount: list.length,
      orderCount: list.reduce((s, r) => s + (r.orderCount || 0), 0),
      totalAmount: list.reduce((s, r) => s + (r.totalAmount || 0), 0),
    };
  }, [rows]);

  const selectedTotal = useMemo(
    () =>
      (orders as any[])
        .filter((o) => checkedOrders.includes(o._id))
        .reduce((s, o) => s + (o.settleAmount || 0), 0),
    [orders, checkedOrders],
  );

  const toggleOrder = (id: string) =>
    setCheckedOrders((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: 'fullName',
      header: 'Shipper',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs bg-info-100 text-info-700">
              {getInitials(row.original.fullName)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-sm">{row.original.fullName}</p>
            <p className="text-xs text-gray-400">{row.original.phone || row.original.email}</p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'orderCount',
      header: 'Đơn chưa đối soát',
      cell: ({ row }) => <span className="font-medium">{row.original.orderCount}</span>,
    },
    {
      accessorKey: 'totalAmount',
      header: 'Tổng tiền cần thu',
      cell: ({ row }) => (
        <span className="font-semibold text-primary-600">{formatPrice(row.original.totalAmount || 0)}</span>
      ),
    },
    {
      accessorKey: 'oldestDeliveredAt',
      header: 'Đơn cũ nhất',
      cell: ({ row }) => (
        <span className="text-gray-500">
          {row.original.oldestDeliveredAt ? formatDate(row.original.oldestDeliveredAt) : '—'}
        </span>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setDetailShipper(row.original)}>
            <Eye className="h-3.5 w-3.5" />
            Chi tiết
          </Button>
          <Button size="sm" className="gap-1.5" onClick={() => setSettleAllShipper(row.original)}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Quyết toán
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Đối Soát COD</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Tiền thu hộ (COD) shipper đã giao nhưng chưa nộp về cửa hàng.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard title="Shipper cần đối soát" value={summary.shipperCount} icon={Users} color="warning" delay={0} />
        <StatsCard title="Đơn chờ đối soát" value={summary.orderCount} icon={ShoppingCart} color="accent" delay={0.05} />
        <StatsCard title="Tổng tiền cần thu" value={formatPrice(summary.totalAmount)} icon={Wallet} color="primary" delay={0.1} />
      </div>

      {isLoading ? (
        <LoadingSpinner className="py-16" />
      ) : (rows as any[]).length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 shadow-card p-10 text-center text-gray-400">
          <CheckCircle2 className="h-10 w-10 mx-auto mb-3 text-success-400" />
          Tất cả COD đã được quyết toán.
        </div>
      ) : (
        <DataTable columns={columns} data={rows as any[]} isLoading={isLoading} />
      )}

      {/* Chi tiet don COD */}
      <Dialog open={!!detailShipper} onOpenChange={(v) => !v && setDetailShipper(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Đơn COD — {detailShipper?.fullName}</DialogTitle>
          </DialogHeader>

          {loadingOrders ? (
            <LoadingSpinner className="py-10" />
          ) : (orders as any[]).length === 0 ? (
            <p className="text-gray-400 text-center py-6">Không có đơn nào cần đối soát.</p>
          ) : (
            <div className="space-y-3 mt-2">
              <div className="flex items-center justify-between text-sm">
                <button
                  type="button"
                  className="text-primary-600 hover:underline"
                  onClick={() =>
                    setCheckedOrders(
                      checkedOrders.length === (orders as any[]).length
                        ? []
                        : (orders as any[]).map((o) => o._id),
                    )
                  }
                >
                  {checkedOrders.length === (orders as any[]).length ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
                </button>
                <span className="text-gray-500">
                  Đã chọn {checkedOrders.length}/{(orders as any[]).length} đơn
                </span>
              </div>

              <div className="border border-gray-100 rounded-xl divide-y divide-gray-100">
                {(orders as any[]).map((o) => (
                  <label key={o._id} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-gray-300"
                      checked={checkedOrders.includes(o._id)}
                      onChange={() => toggleOrder(o._id)}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">#{o.orderNumber}</p>
                      <p className="text-xs text-gray-400">
                        {o.shippingFullName || '—'} · Giao {o.deliveredAt ? formatDate(o.deliveredAt) : '—'}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-primary-600">
                      {formatPrice(o.settleAmount || 0)}
                    </span>
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="text-sm">
                  <span className="text-gray-500">Tổng chọn: </span>
                  <span className="font-bold text-primary-600">{formatPrice(selectedTotal)}</span>
                </div>
                <Button
                  className="gap-2"
                  disabled={settleMutation.isPending || checkedOrders.length === 0}
                  onClick={() =>
                    detailShipper &&
                    settleMutation.mutate({
                      shipperId: detailShipper.shipperId,
                      orderIds: checkedOrders,
                    })
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {settleMutation.isPending ? 'Đang xử lý...' : 'Quyết toán đơn đã chọn'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Quyet toan tat ca cua 1 shipper */}
      <ConfirmDialog
        open={!!settleAllShipper}
        onOpenChange={(v) => !v && setSettleAllShipper(null)}
        title="Quyết toán toàn bộ COD"
        description={`Xác nhận đã nhận ${formatPrice(settleAllShipper?.totalAmount || 0)} từ ${
          settleAllShipper?.fullName || 'shipper'
        } cho ${settleAllShipper?.orderCount || 0} đơn hàng?`}
        confirmLabel="Đã nhận tiền"
        onConfirm={() =>
          settleAllShipper &&
          settleMutation.mutate({ shipperId: settleAllShipper.shipperId })
        }
        isLoading={settleMutation.isPending}
      />
    </div>
  );
}