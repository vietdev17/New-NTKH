'use client';
import { useState } from 'react';
import { History, Search, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DataTable } from '@/components/shared/data-table';
import { PaginationControl } from '@/components/shared/pagination-control';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from '@tanstack/react-query';
import { auditService } from '@/services/audit.service';
import { formatDateTime } from '@/lib/utils';
import { type ColumnDef } from '@tanstack/react-table';

const METHOD_STYLES: Record<string, string> = {
  POST: 'bg-success-100 text-success-700',
  PATCH: 'bg-warning-100 text-warning-700',
  PUT: 'bg-info-100 text-info-700',
  DELETE: 'bg-danger-100 text-danger-700',
};

const ENTITY_LABELS: Record<string, string> = {
  orders: 'Đơn hàng',
  products: 'Sản phẩm',
  categories: 'Danh mục',
  customers: 'Khách hàng',
  users: 'Nhân viên',
  coupons: 'Mã giảm giá',
  reviews: 'Đánh giá',
  settings: 'Cài đặt',
  'admin': 'Quản trị',
  shippers: 'Shipper',
  payments: 'Thanh toán',
  notifications: 'Thông báo',
};

export default function AdminAuditLogsPage() {
  const [page, setPage] = useState(1);
  const [email, setEmail] = useState('');
  const [entity, setEntity] = useState('all');
  const [method, setMethod] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [applied, setApplied] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, applied],
    queryFn: () =>
      auditService.getLogs({
        page,
        limit: 20,
        userEmail: applied.email || undefined,
        entity: applied.entity || undefined,
        method: applied.method || undefined,
        from: applied.from || undefined,
        to: applied.to || undefined,
      }),
  });

  const logs = (data as any)?.data || [];
  const meta = (data as any)?.meta;

  const applyFilters = () => {
    setPage(1);
    setApplied({
      email,
      entity: entity === 'all' ? '' : entity,
      method: method === 'all' ? '' : method,
      from,
      to,
    });
  };

  const resetFilters = () => {
    setEmail('');
    setEntity('all');
    setMethod('all');
    setFrom('');
    setTo('');
    setApplied({});
    setPage(1);
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: 'createdAt',
      header: 'Thời gian',
      cell: ({ row }) => (
        <span className="text-xs text-gray-500 whitespace-nowrap">
          {formatDateTime(row.original.createdAt)}
        </span>
      ),
    },
    {
      accessorKey: 'userEmail',
      header: 'Người thực hiện',
      cell: ({ row }) => (
        <div>
          <p className="text-sm font-medium">{row.original.userEmail || '—'}</p>
          <p className="text-xs text-gray-400">{row.original.userRole}</p>
        </div>
      ),
    },
    {
      accessorKey: 'method',
      header: 'Hành động',
      cell: ({ row }) => {
        const item = row.original;
        const entityName = item.entity || '';
        return (
          <div className="flex items-center gap-2">
            <span className={`text-[11px] px-1.5 py-0.5 rounded font-semibold ${METHOD_STYLES[item.method] || 'bg-gray-100 text-gray-600'}`}>
              {item.method}
            </span>
            <span className="text-sm">
              {ENTITY_LABELS[entityName] || entityName || item.path}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: 'path',
      header: 'Chi tiết',
      cell: ({ row }) => (
        <div className="max-w-xs">
          <p className="text-xs font-mono text-gray-600 truncate" title={row.original.path}>
            {row.original.path}
          </p>
          {row.original.entityId && (
            <p className="text-[11px] text-gray-400">ID: {row.original.entityId}</p>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'statusCode',
      header: 'Kết quả',
      cell: ({ row }) => {
        const code = row.original.statusCode || 200;
        return (
          <span className={`text-xs font-medium ${code < 400 ? 'text-success-600' : 'text-danger-500'}`}>
            {code < 400 ? 'Thành công' : `Lỗi ${code}`}
          </span>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <History className="h-6 w-6 text-primary-500" />
        <div>
          <h1 className="text-2xl font-bold">Nhật Ký Hoạt Động</h1>
          <p className="text-sm text-gray-500">Thao tác thay đổi dữ liệu của admin, quản lý và nhân viên.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-4 space-y-3">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1.5">
            <Label>Email người thực hiện</Label>
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
              placeholder="Tìm theo email..."
            />
          </div>
          <div className="space-y-1.5">
            <Label>Module</Label>
            <Select value={entity} onValueChange={setEntity}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                {Object.entries(ENTITY_LABELS)
                  .filter(([key]) => key !== 'admin')
                  .map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Phương thức</Label>
            <Select value={method} onValueChange={setMethod}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="POST">Tạo mới (POST)</SelectItem>
                <SelectItem value="PATCH">Cập nhật (PATCH)</SelectItem>
                <SelectItem value="PUT">Cập nhật (PUT)</SelectItem>
                <SelectItem value="DELETE">Xóa (DELETE)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <Label>Từ ngày</Label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Đến ngày</Label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={resetFilters} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Đặt lại
          </Button>
          <Button onClick={applyFilters} className="gap-2">
            <Search className="h-4 w-4" />
            Lọc
          </Button>
        </div>
      </div>

      <DataTable columns={columns} data={logs} isLoading={isLoading} emptyText="Chưa có hoạt động nào được ghi nhận." />

      {meta && meta.totalPages > 1 && (
        <PaginationControl currentPage={page} totalPages={meta.totalPages} onPageChange={setPage} />
      )}
    </div>
  );
}