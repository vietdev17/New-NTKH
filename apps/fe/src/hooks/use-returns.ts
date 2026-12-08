'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { returnService } from '@/services/return.service';
import type { QueryParams } from '@/types';
import toast from 'react-hot-toast';

export function useMyReturns(params?: QueryParams) {
  return useQuery({
    queryKey: ['returns', 'my', params],
    queryFn: () => returnService.getMyReturns(params),
  });
}

export function useReturns(params?: QueryParams) {
  return useQuery({
    queryKey: ['returns', params],
    queryFn: () => returnService.getAllReturns(params),
  });
}

export function useCreateReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: returnService.createReturn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['returns'] });
      toast.success('Đã gửi yêu cầu đổi trả');
    },
    onError: (e: any) => toast.error(e.message || 'Gửi yêu cầu thất bại'),
  });
}

export function useApproveReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => returnService.approveReturn(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['returns'] });
      toast.success('Đã duyệt yêu cầu đổi trả');
    },
    onError: (e: any) => toast.error(e.message || 'Duyệt thất bại'),
  });
}

export function useRejectReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => returnService.rejectReturn(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['returns'] });
      toast.success('Đã từ chối yêu cầu đổi trả');
    },
    onError: (e: any) => toast.error(e.message || 'Từ chối thất bại'),
  });
}

export function useRefundReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => returnService.refundReturn(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['returns'] });
      toast.success('Đã hoàn tiền');
    },
    onError: (e: any) => toast.error(e.message || 'Hoàn tiền thất bại'),
  });
}
