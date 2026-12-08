'use client';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const COLORS = ['#f59e0b', '#3b82f6', '#8b5cf6', '#f97316', '#22c55e', '#ef4444'];

const LABELS: Record<string, string> = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  preparing: 'Đang chuẩn bị',
  waiting_pickup: 'Chờ lấy hàng',
  in_transit: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
  returned: 'Đã trả hàng',
  refunded: 'Đã hoàn tiền',
};

interface OrderStatusChartProps {
  data: { status: string; count: number }[] | Record<string, number>;
}

export function OrderStatusChart({ data }: OrderStatusChartProps) {
  // Convert object to array if needed
  const chartData = Array.isArray(data)
    ? data.map((d) => ({ ...d, name: LABELS[d.status] || d.status }))
    : Object.entries(data).map(([status, count]) => ({ status, count, name: LABELS[status] || status }));

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={90}
          paddingAngle={3}
          dataKey="count"
        >
          {chartData.map((_, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v) => [`${v} đơn`, '']} />
        <Legend
          formatter={(value) => <span className="text-xs text-gray-600">{value}</span>}
          iconSize={10}
          iconType="circle"
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
