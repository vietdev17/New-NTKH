'use client';

import { forwardRef } from 'react';
import { STORE } from '@/lib/store-info';

interface ReceiptItem {
  name: string;
  variantLabel?: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

interface ReceiptCustomer {
  fullName: string;
  phone: string;
  address?: string;
}

interface ReceiptOrder {
  orderNumber: string;
  createdAt: string;
  items: ReceiptItem[];
  subtotal: number;
  discountAmount: number;
  total: number;
  shippingFee?: number;
  paidAmount?: number;
  depositAmount?: number;
  paymentMethod?: string;
  customer?: ReceiptCustomer | null;
  cashReceived?: number;
  changeAmount?: number;
}

interface ReceiptProps {
  order: ReceiptOrder;
  cashierName?: string;
  /** thermal = máy in nhiệt 80mm (mặc định), a4 = khổ A4 / lưu PDF */
  paper?: 'thermal' | 'a4';
}

const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(
  ({ order, cashierName, paper = 'thermal' }, ref) => {
    const fmt = (n: number) =>
      new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        minimumFractionDigits: 0,
      }).format(n);

    const fmtDate = (d: string) => {
      const date = new Date(d);
      return date.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    };

    const isDepositOrder =
      order.paymentMethod === 'deposit' ||
      order.paymentMethod === 'deposit_cash' ||
      order.paymentMethod === 'deposit_bank';

    const pmLabel =
      isDepositOrder
        ? 'Đặt cọc'
        : order.paymentMethod === 'bank_transfer'
        ? 'Chuyển khoản'
        : order.paymentMethod === 'cod'
        ? 'COD'
        : 'Tiền mặt';

    const isA4 = paper === 'a4';

    return (
      <>
        <style
          dangerouslySetInnerHTML={{
            __html: `
              @media print {
                body * { visibility: hidden; }
                .pos-receipt,
                .pos-receipt * { visibility: visible; }
                .pos-receipt {
                  position: absolute;
                  left: 0;
                  top: 0;
                  width: ${isA4 ? '190mm' : '80mm'};
                  margin: ${isA4 ? '0 auto' : '0'};
                }
                @page {
                  size: ${isA4 ? 'A4 portrait' : '80mm auto'};
                  margin: ${isA4 ? '10mm' : '0'};
                }
              }
            `,
          }}
        />
        <div
          ref={ref}
          className="pos-receipt"
          style={{
            width: isA4 ? '190mm' : '80mm',
            fontFamily: "'Courier New', Courier, monospace",
            fontSize: isA4 ? '13px' : '12px',
            lineHeight: '1.4',
            padding: isA4 ? '0' : '4mm',
            color: '#000',
            background: '#fff',
          }}
        >
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '8px' }}>
            <div style={{ fontWeight: 'bold', fontSize: '15px', marginBottom: '4px' }}>
              {STORE.name.toUpperCase()}
            </div>
            <div style={{ fontSize: '10px' }}>{STORE.address}</div>
            <div style={{ fontSize: '10px' }}>SDT: {STORE.phone}</div>
          </div>

          <div style={{ borderTop: '1px dashed #000', margin: '4px 0' }} />

          {/* Order info */}
          <div style={{ marginBottom: '6px' }}>
            <div style={{ fontWeight: 'bold', textAlign: 'center', fontSize: '13px' }}>
              HÓA ĐƠN BÁN HÀNG
            </div>
            <div>Số: {order.orderNumber}</div>
            <div>Ngày: {fmtDate(order.createdAt)}</div>
            {cashierName && <div>Thu ngân: {cashierName}</div>}
            {order.customer && (
              <div>
                KH: {order.customer.fullName} - {order.customer.phone}
              </div>
            )}
            {order.customer?.address && (
              <div style={{ fontSize: '10px' }}>
                ĐC: {order.customer.address}
              </div>
            )}
            <div>TT: {pmLabel}</div>
          </div>

          <div style={{ borderTop: '1px dashed #000', margin: '4px 0' }} />

          {/* Items */}
          <div style={{ marginBottom: '6px' }}>
            {order.items.map((item, idx) => (
              <div key={idx} style={{ marginBottom: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ flex: 1 }}>{item.name}</span>
                  <span>{fmt(item.total)}</span>
                </div>
                {item.variantLabel && (
                  <div style={{ fontSize: '10px', color: '#666', paddingLeft: '8px' }}>
                    {item.variantLabel}
                  </div>
                )}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '10px',
                    color: '#666',
                    paddingLeft: '8px',
                  }}
                >
                  <span>x{item.quantity}</span>
                  <span>{fmt(item.unitPrice)}</span>
                </div>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px dashed #000', margin: '4px 0' }} />

          {/* Totals */}
          <div style={{ marginBottom: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Tạm tính:</span>
              <span>{fmt(order.subtotal)}</span>
            </div>
            {(order.discountAmount ?? 0) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#c00' }}>
                <span>Giảm giá:</span>
                <span>-{fmt(order.discountAmount)}</span>
              </div>
            )}
            {(order.shippingFee ?? 0) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Vận chuyển:</span>
                <span>{fmt(order.shippingFee ?? 0)}</span>
              </div>
            )}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 'bold',
                fontSize: '14px',
                borderTop: '1px dashed #000',
                paddingTop: '4px',
                marginTop: '4px',
              }}
            >
              <span>TỔNG CỘNG:</span>
              <span>{fmt(order.total)}</span>
            </div>
          </div>

          {/* Payment info */}
          {isDepositOrder && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Đã cọc:</span>
                <span style={{ color: '#00a000' }}>
                  {fmt(order.paidAmount || order.depositAmount || 0)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#c00' }}>
                <span>Còn lại (COD):</span>
                <span>
                  {fmt(
                    Math.max(
                      0,
                      order.total -
                        (order.paidAmount || order.depositAmount || 0),
                    ),
                  )}
                </span>
              </div>
            </>
          )}

          {!isDepositOrder && (
            <>
              {order.paymentMethod === 'cash' ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tiền khách đưa:</span>
                    <span>{fmt(order.cashReceived ?? order.paidAmount ?? 0)}</span>
                  </div>
                  {(order.changeAmount ?? 0) > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: '#00a000' }}>
                      <span>Tiền thối:</span>
                      <span>{fmt(order.changeAmount ?? 0)}</span>
                    </div>
                  )}
                </>
              ) : (
                (order.paidAmount ?? 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{pmLabel}:</span>
                    <span>{fmt(order.paidAmount ?? 0)}</span>
                  </div>
                )
              )}
            </>
          )}

          <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

          <div style={{ textAlign: 'center', fontSize: '11px' }}>
            <div>Cảm ơn quý khách!</div>
            <div>Hẹn gặp lại!</div>
            <div style={{ marginTop: '4px', fontSize: '9px' }}>
              {STORE.domain}
            </div>
          </div>
        </div>
      </>
    );
  },
);

Receipt.displayName = 'Receipt';
export { Receipt };
