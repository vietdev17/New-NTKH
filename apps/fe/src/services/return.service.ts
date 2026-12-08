import api from '@/lib/api';
import type { ReturnRequest, QueryParams } from '@/types';

export const returnService = {
  createReturn: async (payload: {
    orderId: string;
    items: { productId: string; variantSku?: string | null; quantity: number; reason: string; note?: string }[];
    customerNote?: string;
    images?: string[];
  }): Promise<ReturnRequest> => {
    const { data } = await api.post('/returns', payload);
    return data;
  },
  getMyReturns: async (params?: QueryParams): Promise<{ data: ReturnRequest[]; meta: any }> => {
    const response = await api.get('/returns/my-returns', { params });
    return { data: response.data, meta: (response as any).meta };
  },
  // Admin
  getAllReturns: async (params?: QueryParams): Promise<{ data: ReturnRequest[]; meta: any }> => {
    const response = await api.get('/returns', { params });
    return { data: response.data, meta: (response as any).meta };
  },
  approveReturn: async (id: string): Promise<ReturnRequest> => {
    const { data } = await api.patch(`/returns/${id}/approve`);
    return data;
  },
  rejectReturn: async (id: string, reason: string): Promise<ReturnRequest> => {
    const { data } = await api.patch(`/returns/${id}/reject`, { reason });
    return data;
  },
  refundReturn: async (id: string): Promise<ReturnRequest> => {
    const { data } = await api.post(`/returns/${id}/refund`);
    return data;
  },
};
