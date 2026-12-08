'use client';
import { motion } from 'framer-motion';
import { DollarSign, ShoppingCart, Package, Banknote, Building2 } from 'lucide-react';
import { StatsCard } from '@/components/admin/stats-card';
import { LoadingSpinner } from '@/components/shared/loading-spinner';
import { useQuery } from '@tanstack/react-query';
import { reportService } from '@/services/report.service';
import { formatPrice, formatDate } from '@/lib/utils';

export default function POSReportsPage() {
  const { data: report, isLoading } = useQuery({
    queryKey: ['pos-today-report'],
    queryFn: () => reportService.getPosReport(),
  });

  const r = report as any;
  const topProducts = r?.topProducts || [];
  const recentOrders = r?.recentOrders || [];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-xl font-bold">Báo Cáo Hôm Nay</h1>
        <p className="text-sm text-gray-500 mt-0.5">Doanh thu bán hàng tại quầy</p>
      </div>

      {isLoading ? (
        <LoadingSpinner className="py-12" />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard title="Doanh thu" value={formatPrice(r?.totalRevenue || 0)} icon={DollarSign} color="primary" delay={0} />
            <StatsCard title="Số đơn" value={r?.totalOrders || 0} icon={ShoppingCart} color="success" delay={0.05} />
            <StatsCard title="Tiền mặt" value={formatPrice(r?.totalCash || 0)} icon={Banknote} color="accent" delay={0.1} />
            <StatsCard title="Chuyển khoản" value={formatPrice(r?.totalBank || 0)} icon={Building2} color="warning" delay={0.15} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Top products */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-xl border border-gray-100 shadow-card p-5"
            >
              <h2 className="font-semibold mb-4">Sản phẩm bán chạy</h2>
              {topProducts.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Chưa có dữ liệu</p>
              ) : (
                <div className="space-y-3">
                  {topProducts.map((p: any, i: number) => (
                    <div key={p._id || i} className="flex items-center gap-3">
                      <span className="h-6 w-6 rounded-full bg-primary-50 text-primary-600 text-xs font-bold flex items-center justify-center shrink-0">
                        {i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium line-clamp-1">{p.productName}</p>
                        <p className="text-xs text-gray-400">Đã bán {p.totalQuantity}</p>
                      </div>
                      <span className="text-sm font-semibold text-primary-600">
                        {formatPrice(p.totalRevenue || 0)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Recent orders */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="bg-white rounded-xl border border-gray-100 shadow-card p-5"
            >
              <h2 className="font-semibold mb-4">Đơn gần đây</h2>
              {recentOrders.length === 0 ? (
                <p className="text-sm text-gray-400 text-center py-6">Chưa có đơn nào hôm nay</p>
              ) : (
                <div className="space-y-2.5">
                  {recentOrders.map((o: any) => (
                    <div key={o._id} className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium font-mono">#{o.orderNumber}</p>
                        <p className="text-xs text-gray-400">
                          {o.customerName || 'Khách lẻ'} · {formatDate(o.createdAt)}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-primary-600 shrink-0">
                        {formatPrice(o.total || 0)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>

          <div className="bg-white rounded-xl border border-gray-100 shadow-card p-5">
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Package className="h-4 w-4" />
              Giá trị đơn trung bình: <strong className="text-gray-800">{formatPrice(r?.averageOrderValue || 0)}</strong>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
