'use client';
import { useState } from 'react';
import { Check, X, RotateCcw, Banknote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DataTable } from '@/components/shared/data-table';
import { StatusBadge } from '@/components/shared/status-badge';
import { PaginationControl } from '@/components/shared/pagination-control';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useReturns, useApproveReturn, useRejectReturn, useRefundReturn } from '@/hooks/use-returns';
import { formatDate, formatPrice } from '@/lib/utils';
import { type ColumnDef } from '@tanstack/react-table';

const STATUS_OPTIONS = [
  { value: 'all', label: 'Tất cả' },
  { value: 'requested', label: 'Chờ duyệt' },
  { value: 'approved', label: 'Đã duyệt' },
  { value: 'rejected', label: 'Từ chối' },
  { value: 'completed', label: 'Đã hoàn tiền' },
];

export default function AdminReturnsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [refundingId, setRefundingId] = useState<string | null>(null);

  const { data, isLoading } = useReturns({ page, limit: 15, status: status === 'all' ? undefined : status });
  const returns = (data as any)?.data || [];
  const meta = (data as any)?.meta;

  const approveMutation = useApproveReturn();
  const rejectMutation = useRejectReturn();
  const refundMutation = useRefundReturn();

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: 'returnNumber',
      header: 'Mã trả hàng',
      cell: ({ row }) => <span className="font-mono font-medium">#{row.original.returnNumber}</span>,
    },
    {
      accessorKey: 'order',
      header: 'Đơn hàng',
      cell: ({ row }) => (
        <span className="font-mono text-sm">#{row.original.orderId?.orderNumber || '—'}</span>
      ),
    },
    {
      accessorKey: 'customer',
      header: 'Khách hàng',
      cell: ({ row }) => <span>{row.original.customerId?.fullName || '—'}</span>,
    },
    {
      accessorKey: 'refundAmount',
      header: 'Hoàn tiền',
      cell: ({ row }) => <span className="font-medium">{row.original.refundAmount ? formatPrice(row.original.refundAmount) : '—'}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Trạng thái',
      cell: ({ row }) => <StatusBadge status={row.original.status} type="return" />,
    },
    {
      accessorKey: 'createdAt',
      header: 'Ngày yêu cầu',
      cell: ({ row }) => <span className="text-gray-500">{formatDate(row.original.createdAt)}</span>,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const r = row.original;
        if (r.status === 'requested') {
          return (
            <div className="flex gap-1">
              <Button
                size="sm" variant="ghost" className="h-8 w-8 p-0 text-success-600"
                title="Duyệt"
                onClick={() => approveMutation.mutate(r._id)}
                disabled={approveMutation.isPending}
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                size="sm" variant="ghost" className="h-8 w-8 p-0 text-danger-500"
                title="Từ chối"
                onClick={() => { setRejectingId(r._id); setRejectReason(''); }}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          );
        }
        if (r.status === 'approved') {
          return (
            <Button
              size="sm" variant="outline" className="h-8 gap-1 text-xs"
              onClick={() => setRefundingId(r._id)}
              disabled={refundMutation.isPending}
            >
              <Banknote className="h-3.5 w-3.5" /> Hoàn tiền
            </Button>
          );
        }
        return null;
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Đổi Trả Hàng</h1>
        <p className="text-sm text-gray-500 mt-0.5">{meta?.total || 0} yêu cầu</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-4">
        <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <DataTable columns={columns} data={returns} isLoading={isLoading} />

      {meta && meta.totalPages > 1 && (
        <PaginationControl currentPage={page} totalPages={meta.totalPages} onPageChange={setPage} />
      )}

      {/* Reject dialog */}
      <Dialog open={!!rejectingId} onOpenChange={(v) => !v && setRejectingId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Từ chối yêu cầu đổi trả</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Lý do từ chối *</Label>
              <Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Nhập lý do..." />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setRejectingId(null)}>Hủy</Button>
              <Button
                variant="destructive"
                disabled={!rejectReason.trim() || rejectMutation.isPending}
                onClick={() => {
                  if (!rejectingId) return;
                  rejectMutation.mutate({ id: rejectingId, reason: rejectReason.trim() }, {
                    onSuccess: () => setRejectingId(null),
                  });
                }}
              >
                {rejectMutation.isPending ? 'Đang xử lý...' : 'Từ chối'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Refund confirm */}
      <ConfirmDialog
        open={!!refundingId}
        onOpenChange={(v) => !v && setRefundingId(null)}
        title="Xác nhận hoàn tiền"
        description="Hệ thống sẽ hoàn lại tồn kho và đánh dấu đơn hàng đã hoàn tiền. Tiếp tục?"
        confirmLabel="Hoàn tiền"
        variant="danger"
        onConfirm={() => refundingId && refundMutation.mutate(refundingId, {
          onSuccess: () => setRefundingId(null),
        })}
        isLoading={refundMutation.isPending}
      />
    </div>
  );
}
